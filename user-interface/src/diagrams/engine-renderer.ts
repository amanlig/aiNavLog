import type { ExpoWebGLRenderingContext } from 'expo-gl';
import {labelInsets,visibleLabels,type Label} from './engine-labels';
import type { EngineMesh } from './engine-mesh';

export type Axis = 'Free'|'X'|'Y'|'Z';
type Rotation = [number,number,number,number];
// Compose unit quaternions about screen axes so dragging stays predictable
// even after turning the model upside down.
function turn([a,b,c,d]:Rotation,x:number,y:number,z:number):Rotation {
  const angle=Math.hypot(x,y,z);
  if(!angle) return [a,b,c,d];
  const s=Math.sin(angle/2)/angle, w=Math.cos(angle/2);
  const q=[w*a+s*(x*d+y*c-z*b),w*b+s*(y*d+z*a-x*c),
    w*c+s*(z*d+x*b-y*a),w*d-s*(x*a+y*b+z*c)];
  const length=Math.hypot(...q);
  return q.map(n=>n/length) as Rotation;
}
const home=turn(turn([0,0,0,1],0,.68,0),.36,0,0);
export function engineRenderer(gl:ExpoWebGLRenderingContext,{parts,vertices}:EngineMesh) {
  const program=gl.createProgram()!;
  function shader(type:number,source:string){
    const stage=gl.createShader(type)!;
    gl.shaderSource(stage,source);
    gl.compileShader(stage);
    if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage)??'Shader failed');
    gl.attachShader(program,stage);
    gl.deleteShader(stage);
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec3 position, normal, color;
    attribute float part;
    uniform vec4 rotation;
    uniform vec2 scale, offset;
    uniform float selected, picking;
    varying vec3 tint;
    vec3 rotate(vec3 p) {
      return p+2.0*cross(rotation.xyz,cross(rotation.xyz,p)+rotation.w*p);
    }
    void main(){
      vec3 p=rotate(position);
      gl_Position=vec4(p.xy*scale+offset,-p.z/4.0,1.0);
      vec3 n=rotate(normal);
      float light=.53+.48*max(0.,dot(n,normalize(vec3(-.5,.8,.55))));
      float shine=.22*pow(max(0.,dot(n,normalize(vec3(-.4,.7,1.6)))),18.);
      vec3 base=abs(part-selected)<.1 ? vec3(1.,.54,.12) : color;
      tint=base*light+shine;
      if(picking>.5) tint=vec3(mod(part+1.,256.),floor((part+1.)/256.),0.)/255.;
    }`);
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec3 tint;
    void main(){gl_FragColor=vec4(tint,1.);}
  `);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Cannot link engine shaders');
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  for(const [i,name] of ['position','normal','color','part'].entries()){
    const index=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,i===3?1:3,gl.FLOAT,false,40,i*12);
  }
  const uniform=(name:string)=>gl.getUniformLocation(program,name);
  const offset=uniform('offset');
  const rotation=uniform('rotation'),scale=uniform('scale'),selected=uniform('selected'),picking=uniform('picking');
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.DITHER);
  let orientation=home;
  let active=-1;
  let zoom=1,panX=0,panY=0,pitch=.36;
  let width=1,height=1;
  let showLabels:((labels:Label[])=>void)|undefined;
  function draw(pick=false,w=gl.drawingBufferWidth,h=gl.drawingBufferHeight){

    if(!w||!h)return;
    gl.viewport(0,0,w,h);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    // Use identical clipping and framing in the color and picking passes.
    const inset=showLabels?labelInsets(width):{x:0,y:0};
    const left=Math.round(inset.x*w/width),top=Math.round(inset.y*h/height);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(left,top,Math.max(0,w-2*left),Math.max(0,h-2*top));
    const size=zoom*Math.min(w-2*left,h-2*top)/3.04;
    gl.uniform2f(offset,2*panX,-2*panY);
    gl.uniform2f(scale,size/w,size/h);
    gl.uniform4f(rotation,...orientation);
    gl.uniform1f(selected,active);
    gl.uniform1f(picking,pick?1:0);
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/10);
    gl.disable(gl.SCISSOR_TEST);
    if(!pick)gl.endFrameEXP();
  }
  // Keep a compact, depth-tested ID map for picking. Pointer motion should
  // never render the entire model or block waiting for a new GPU readback.
  let pixels=new Uint8Array(0),w=0,h=0;
  function render(){
    if(width>1&&height>1){
      w=Math.max(1,Math.min(480,Math.round(width*.65),gl.drawingBufferWidth));
      h=Math.max(1,Math.min(Math.round(height*w/width),gl.drawingBufferHeight));
      if(pixels.length!==w*h*4)pixels=new Uint8Array(w*h*4);
      draw(true,w,h);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      showLabels?.(visibleLabels(pixels,w,h,width,height,parts));
    }
    draw();
  }
  return {
    resize(w:number,h:number){width=w;height=h;render();},
    labels(callback?:typeof showLabels){showLabels=callback;render();},
    navigate(x:number,y:number,dx:number,dy:number,factor:number){
      const next=Math.min(8,Math.max(.35,zoom*factor));
      const ratio=next/zoom;
      panX=panX*ratio+(x/width-.5)*(1-ratio)+dx/width;
      panY=panY*ratio+(y/height-.5)*(1-ratio)+dy/height;
      zoom=next;
      render();
    },
    dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);},

    rotate(axis:Axis,dx:number,dy:number){
      const amount=Math.abs(dx)>Math.abs(dy)?dx:dy;
      if(axis==='Free'){
        // Orbit about the vertical axis before applying the bounded tilt.
        const tilt=Math.max(-Math.PI/2,Math.min(Math.PI/2,pitch+dy));
        orientation=turn(turn(turn(orientation,-pitch,0,0),0,dx,0),tilt,0,0);
        pitch=tilt;
      }else{
        orientation=turn(orientation,axis==='X'?amount:0,axis==='Y'?amount:0,axis==='Z'?-amount:0);
        pitch=0;
      }
      render();
    },
    reset(){orientation=home;pitch=.36;zoom=1;panX=panY=0;active=-1;render();},
    highlight(part:string){active=parts.indexOf(part);draw();},
    pick(x:number,y:number){
      if(x<0||x>=1||y<0||y>=1)return '';
      const index=4*((h-1-Math.floor(y*h))*w+Math.floor(x*w));
      return parts[pixels[index]+256*pixels[index+1]-1]??'';
    },
  };
}
