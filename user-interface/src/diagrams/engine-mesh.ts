import {mat4,vec3} from 'gl-matrix';

export const maxBytes=32*1024*1024;
const maxTriangles=250000;
type Mesh={parts:string[]; vertices:Float32Array};
type Accessor={bufferView:number;byteOffset?:number;componentType:number;count:number;type:string;sparse?:unknown};
type Node3D={name?:string;mesh?:number;children?:number[];matrix?:number[];translation?:number[];rotation?:number[];scale?:number[]};
type Scene={
  asset:{version:string};scene?:number;scenes:{nodes:number[]}[];nodes:Node3D[];
  buffers:{byteLength:number;uri?:string}[];
  bufferViews:{buffer:number;byteLength:number;byteOffset?:number;byteStride?:number}[];
  accessors:Accessor[];
  meshes:{name?:string;primitives:{attributes:{POSITION:number};indices?:number;material?:number;mode?:number}[]}[];
  materials?:{pbrMetallicRoughness?:{baseColorFactor?:number[]}}[];
  extensionsRequired?:string[];
};
function check(ok:unknown):asserts ok {
  if(!ok)throw Error('Invalid or unsupported 3D model.');
}
function integer(n:number){return Number.isSafeInteger(n)&&n>=0;}

// Flatten static triangles once on import. Never resolve external assets or URLs.
function readGLB(bytes:ArrayBuffer,add:(name:string,color:number[],points:vec3[])=>void){
  const data=new DataView(bytes);
  check(data.getUint32(4,true)===2&&data.getUint32(8,true)===bytes.byteLength&&data.getUint32(16,true)===0x4e4f534a);
  const length=data.getUint32(12,true);
  check(length<=4*1024*1024&&length%4===0);
  const scene:Scene=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  const start=28+length;
  check(scene.asset.version==='2.0'&&data.getUint32(start-4,true)===0x004e4942);
  check(scene.buffers.length===1&&!scene.buffers[0].uri&&!scene.extensionsRequired?.length);
  const size=data.getUint32(start-8,true);
  check(start+size<=bytes.byteLength&&scene.buffers[0].byteLength<=size);
  function accessor(id:number,positions:boolean){
    const a=scene.accessors[id],v=scene.bufferViews[a.bufferView];
    check(!a.sparse&&v.buffer===0&&integer(a.count)&&a.count>0);
    check(positions?a.type==='VEC3'&&a.componentType===5126:
      a.type==='SCALAR'&&[5121,5123,5125].includes(a.componentType));
    const width=positions?12:a.componentType===5121?1:a.componentType===5123?2:4;
    const stride=v.byteStride??width, offset=a.byteOffset??0, base=v.byteOffset??0;
    check(integer(stride)&&stride>=width&&integer(offset)&&integer(base)&&integer(v.byteLength));
    check(offset+(a.count-1)*stride+width<=v.byteLength&&base+v.byteLength<=size);
    return {count:a.count,at:(i:number)=>{
      check(integer(i)&&i<a.count);
      const p=start+base+offset+i*stride;
      return positions?p:width===1?data.getUint8(p):width===2?data.getUint16(p,true):data.getUint32(p,true);
    }};
  }
  const visited=new Set<number>();
  function visit(id:number,parent:mat4,depth:number){
    check(depth<128&&!visited.has(id)&&visited.size<10000);
    visited.add(id);
    const node=scene.nodes[id];
    const local=mat4.create();
    if(node.matrix){
      check(node.matrix.length===16);
      mat4.copy(local,node.matrix as mat4);
    }else{
      mat4.fromRotationTranslationScale(local,(node.rotation??[0,0,0,1]) as [number,number,number,number],
        (node.translation??[0,0,0]) as vec3,(node.scale??[1,1,1]) as vec3);
    }
    const world=mat4.multiply(local,parent,local);
    if(node.mesh!==undefined){
      const mesh=scene.meshes[node.mesh];
      for(const primitive of mesh.primitives){
        check((primitive.mode??4)===4);
        const position=accessor(primitive.attributes.POSITION,true);
        const index=primitive.indices===undefined?null:accessor(primitive.indices,false);
        const count=index?.count??position.count;
        check(count%3===0);
        const color=scene.materials?.[primitive.material??-1]?.pbrMetallicRoughness?.baseColorFactor;
        const rgb=color?color.slice(0,3).map(c=>Math.sqrt(c)):[.24,.64,.69];
        check(rgb.length===3&&rgb.every(Number.isFinite));
        const name=node.name||mesh.name||'Engine';
        check(typeof name==='string');
        const points=[vec3.create(),vec3.create(),vec3.create()];
        for(let i=0;i<count;i+=3){
          for(let j=0;j<3;j++){
            const p=position.at(index?index.at(i+j):i+j);
            const v=vec3.set(points[j],data.getFloat32(p,true),data.getFloat32(p+4,true),data.getFloat32(p+8,true));
            vec3.transformMat4(v,v,world);
          }
          add(name,rgb,points);
        }
      }
    }
    for(const child of node.children??[])visit(child,world,depth+1);
  }
  for(const root of scene.scenes[scene.scene??0].nodes)visit(root,mat4.create(),0);
}

export function engineMesh(bytes:ArrayBuffer):Mesh{
  check(bytes.byteLength>=28&&bytes.byteLength<=maxBytes);
  const view=new DataView(bytes);
  const glb=view.getUint32(0,true)===0x46546c67;
  const parts:string[]=[],ids=new Map<string,number>();
  const min=vec3.fromValues(Infinity,Infinity,Infinity),max=vec3.negate(vec3.create(),min);
  const normal=vec3.create(),edge=vec3.create();
  let vertices=new Float32Array(30000),used=0,triangles=0;
  function add(name:string,color:number[],points:vec3[]){
    check(++triangles<=maxTriangles);
    const [a,b,c]=points;
    vec3.cross(normal,vec3.subtract(normal,b,a),vec3.subtract(edge,c,a));
    const length=vec3.length(normal);
    check(Number.isFinite(length));
    if(!length)return;
    vec3.scale(normal,normal,1/length);
    if(!ids.has(name)){
      ids.set(name,parts.length);
      parts.push(name);
    }
    if(used===vertices.length){
      const next=new Float32Array(Math.min(used*2,maxTriangles*30));
      next.set(vertices);
      vertices=next;
    }
    for(const p of points){
      vec3.min(min,min,p);
      vec3.max(max,max,p);
      vertices.set(p,used);
      vertices.set(normal,used+3);
      vertices.set(color,used+6);
      vertices[used+9]=ids.get(name)!;
      used+=10;
    }
  }
  if(glb)readGLB(bytes,add);
  else{
    const count=view.getUint32(80,true);
    check(bytes.byteLength===84+count*50&&count<=maxTriangles);
    const points=[vec3.create(),vec3.create(),vec3.create()];
    for(let i=0;i<count;i++){
      let p=96+i*50;
      for(const v of points)for(let j=0;j<3;j++,p+=4)v[j]=view.getFloat32(p,true);
      add('Engine',[.24,.64,.69],points);
    }
  }
  check(used>0);
  const center=vec3.lerp(vec3.create(),min,max,.5);
  let radius=0;
  for(let i=0;i<used;i+=10){
    for(let j=0;j<3;j++)vertices[i+j]-=center[j];
    radius=Math.max(radius,Math.hypot(vertices[i],vertices[i+1],vertices[i+2]));
  }
  check(Number.isFinite(radius)&&radius>0);
  for(let i=0;i<used;i+=10)for(let j=0;j<3;j++)vertices[i+j]*=2.85/radius;
  return {parts,vertices:vertices.subarray(0,used)};
}
export type EngineMesh=Mesh;
