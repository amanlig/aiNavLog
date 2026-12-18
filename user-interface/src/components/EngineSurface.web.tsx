import {useEffect,useRef} from 'react';
import type {ExpoWebGLRenderingContext} from 'expo-gl';
import {useEngineControls,type SurfaceProps} from './useEngineControls';

export function EngineSurface(props:SurfaceProps){
  const canvas=useRef<HTMLCanvasElement>(null);
  const pointers=useRef(new Map<number,{id:number;x:number;y:number}>());
  const {init,resize,start,move,finish,cancel,hover,wheel}=useEngineControls(props);
  const {onFailure}=props;
  useEffect(()=>{
    const element=canvas.current!;
    const gl=element.getContext('webgl2',{antialias:false});
    if(!gl){onFailure();return;}
    function layout(){
      const ratio=Math.min(Math.max(1.5,devicePixelRatio),2);
      element.width=Math.round(element.clientWidth*ratio);
      element.height=Math.round(element.clientHeight*ratio);
      resize(element.clientWidth,element.clientHeight);
    }
    function zoom(event:WheelEvent){
      event.preventDefault();
      const rect=element.getBoundingClientRect();
      wheel({x:event.clientX-rect.left,y:event.clientY-rect.top},
        event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?rect.height:1));
    }
    const context=gl as ExpoWebGLRenderingContext;
    context.endFrameEXP=()=>{};
    layout();
    init(context);
    const observer=new ResizeObserver(layout);
    observer.observe(element);
    // Pointer-up opens a modal. Do not let a synthesized click hit a
    // newly mounted modal action at the same screen coordinates.
    const suppressClick=(event:TouchEvent)=>event.preventDefault();
    element.addEventListener('touchend',suppressClick,{passive:false});
    element.addEventListener('wheel',zoom,{passive:false});
    element.addEventListener('webglcontextlost',onFailure);
    return ()=>{
      observer.disconnect();
      element.removeEventListener('touchend',suppressClick);
      element.removeEventListener('wheel',zoom);
      element.removeEventListener('webglcontextlost',onFailure);
    };
  },[init,resize,onFailure,wheel]);
  function point(e:React.PointerEvent<HTMLCanvasElement>){
    const rect=e.currentTarget.getBoundingClientRect();
    return {id:e.pointerId,x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  function abort(){pointers.current.clear();cancel();}
  return <canvas ref={canvas} data-testid="engine-surface" aria-label="3D marine engine"
    style={{width:'100%',height:'100%',touchAction:'none',cursor:'grab'}}
    onContextMenu={e=>e.preventDefault()}
    onPointerDown={e=>{
      if(e.button>2)return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      pointers.current.set(e.pointerId,point(e));
      start([...pointers.current.values()],e.pointerType==='touch',
        e.button===1?'zoom':e.button===2||e.shiftKey||e.ctrlKey||e.metaKey?'pan':'tap');
    }}
    onPointerMove={e=>{
      if(!pointers.current.has(e.pointerId)){
        if(e.pointerType==='mouse'&&!e.buttons)hover(point(e));
        return;
      }
      pointers.current.set(e.pointerId,point(e));
      move([...pointers.current.values()]);
    }}
    onPointerLeave={e=>props.onHover('',point(e))}
    onLostPointerCapture={e=>{if(pointers.current.has(e.pointerId))abort();}}
    onPointerCancel={abort}
    onPointerUp={e=>{
      if(!pointers.current.delete(e.pointerId))return;
      if(pointers.current.size)start([...pointers.current.values()],false,'pan');
      else finish();
    }}/>;
}
