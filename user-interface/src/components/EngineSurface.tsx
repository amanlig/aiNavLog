import {GLView} from 'expo-gl';
import {StyleSheet,View,type GestureResponderEvent} from 'react-native';
import {useEngineControls,type SurfaceProps} from './useEngineControls';

function points(e:GestureResponderEvent){
  return e.nativeEvent.touches.map(t=>({id:Number(t.identifier),x:t.locationX,y:t.locationY}));
}
export function EngineSurface(props:SurfaceProps){
  const {init,resize,start,move,finish,cancel}=useEngineControls(props);
  return <View style={StyleSheet.absoluteFill} testID="engine-surface"
    onLayout={({nativeEvent:{layout}})=>requestAnimationFrame(()=>resize(layout.width,layout.height))}
    onStartShouldSetResponder={()=>true}
    onResponderStart={e=>start(points(e),true)}
    onResponderTerminationRequest={()=>false}
    onResponderTerminate={cancel}
    onResponderMove={e=>move(points(e))}
    onResponderEnd={e=>{if(e.nativeEvent.touches.length)start(points(e),false,'pan');}}
    onResponderRelease={finish}>
    <GLView msaaSamples={0} pointerEvents="none" style={StyleSheet.absoluteFill} onContextCreate={init}/>
  </View>;
}
