import {useCallback,useEffect,useLayoutEffect,useRef} from 'react';
import {type Axis,engineRenderer} from '../diagrams/engine-renderer';
import {labelAt,type Label,type Point} from '../diagrams/engine-labels';
import type {EngineMesh} from '../diagrams/engine-mesh';
import type {ExpoWebGLRenderingContext} from 'expo-gl';

export type SurfaceProps={
  mesh:EngineMesh;
  axis:Axis;
  onSelect:(part:string,edit:boolean)=>void;
  onHover:(part:string,point:Point)=>void;
  labels:boolean;
  onLabels:(labels:Label[])=>void;
  onReady:(reset:()=>void)=>void;
  onFailure:()=>void;
};
type Contact=Point&{id:number};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const middle=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});

export function useEngineControls(props:SurfaceProps){
  const current=useRef(props);
  const scene=useRef<ReturnType<typeof engineRenderer>|null>(null);
  const size=useRef({width:1,height:1});
  const labels=useRef<Label[]>([]);
  const contacts=useRef<Contact[]>([]);
  const action=useRef<'tap'|'rotate'|'pan'|'zoom'|'held'>('tap');
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const updateLabels=useCallback((items:Label[])=>{
    labels.current=items;
    current.current.onLabels(items);
  },[]);
  useLayoutEffect(()=>{current.current=props;});
  useEffect(()=>{
    if(!props.labels)updateLabels([]);
    scene.current?.labels(props.labels?updateLabels:undefined);
  },[props.labels,updateLabels]);
  const init=useCallback((gl:ExpoWebGLRenderingContext)=>{
    try{
      const renderer=engineRenderer(gl,current.current.mesh);
      scene.current=renderer;
      renderer.resize(size.current.width,size.current.height);
      renderer.labels(current.current.labels?updateLabels:undefined);
      current.current.onReady(renderer.reset);
    }catch{current.current.onFailure();}
  },[updateLabels]);
  const resize=useCallback((width:number,height:number)=>{
    if(width<=0||height<=0)return;
    size.current={width,height};
    scene.current?.resize(width,height);
  },[]);
  const cancel=useCallback(()=>{
    clearTimeout(timer.current);
    contacts.current=[];
  },[]);
  useEffect(()=>()=>{cancel();scene.current?.dispose();scene.current=null;},[cancel]);
  function pick(p:Point){
    return labelAt(labels.current,p)??scene.current?.pick(p.x/size.current.width,p.y/size.current.height)??'';
  }
  function select(p:Point,edit:boolean){
    const name=pick(p);
    scene.current?.highlight(name);
    if(name)props.onSelect(name,edit);
  }
  function start(points:Contact[],touch:boolean,mode:'tap'|'pan'|'zoom'='tap'){
    clearTimeout(timer.current);
    contacts.current=points;
    props.onHover('',points[0]);
    action.current=points.length>1?'pan':mode;
    if(touch&&points.length===1){
      timer.current=setTimeout(()=>{
        action.current='held';
        select(points[0],true);
      },550);
    }
  }
  function move(points:Contact[]){
    const prev=contacts.current;
    if(!prev.length||action.current==='held')return;
    const ordered=prev.map(p=>points.find(q=>p.id===q.id));
    if(points.length!==prev.length||ordered.some(p=>!p)){
      start(points,false,'pan');
      return;
    }
    const a=ordered[0]!,b=ordered[1];
    if(action.current==='tap'){
      if(distance(a,prev[0])<5)return;
      clearTimeout(timer.current);
      action.current='rotate';
    }
    const from=b?middle(prev[0],prev[1]):prev[0],to=b?middle(a,b):a;
    const dx=to.x-from.x,dy=to.y-from.y;
    if(b){
      const ratio=Math.max(1,distance(a,b))/Math.max(1,distance(prev[0],prev[1]));
      scene.current?.navigate(from.x,from.y,dx,dy,ratio);
    }else if(action.current==='zoom'){
      scene.current?.navigate(from.x,from.y,0,0,Math.exp(-dy*.01));
    }else if(action.current==='pan'){
      scene.current?.navigate(from.x,from.y,dx,dy,1);
    }else scene.current?.rotate(props.axis,dx*.012,dy*.012);
    contacts.current=points;
  }
  function finish(){
    const p=contacts.current[0];
    cancel();
    if(p&&action.current==='tap')select(p,false);
  }
  const wheel=useCallback((p:Point,delta:number)=>{
    current.current.onHover('',p);
    scene.current?.navigate(p.x,p.y,0,0,Math.exp(-delta*.0015));
  },[]);
  function hover(p:Point){props.onHover(pick(p),p);}
  return {init,resize,start,move,finish,cancel,hover,wheel};
}
