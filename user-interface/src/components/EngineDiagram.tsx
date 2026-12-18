import {useCallback,useEffect,useState} from 'react';
import {Platform,Pressable,StyleSheet,Text,View} from 'react-native';
import Svg,{Circle,G,Line} from 'react-native-svg';
import {getDocumentAsync} from 'expo-document-picker';
import {engineMesh,maxBytes,type EngineMesh} from '../diagrams/engine-mesh';
import {loadModel,readAsset,storeModel,type EngineFile} from '../diagrams/engine-file';
import {EnginePart,latestFor} from './EnginePart';
import type {Label,Point} from '../diagrams/engine-labels';
import type {Axis} from '../diagrams/engine-renderer';
import type {Equipment,SavedEntry} from '../maintenance/model';
import {usePreferences} from '../preferences/Preferences';
import {EngineSurface} from './EngineSurface';

export function EngineDiagram({equipment,entries,onSaved}:{equipment:Equipment[];entries:SavedEntry[];onSaved:()=>Promise<void>}){
  const {colors:c}=usePreferences();
  const [axis,setAxis]=useState<Axis>('Free');
  const [selection,setSelection]=useState<{part:string;edit:boolean}|null>(null);
  const [hover,setHover]=useState<{part:string;point:Point}|null>(null);
  const [showLabels,setShowLabels]=useState(true);
  const [labels,setLabels]=useState<Label[]>([]);
  const [stage,setStage]=useState({width:1,height:1});
  const [failed,setFailed]=useState(false);
  const [reset,setReset]=useState<()=>void>(()=>()=>{});
  const ready=useCallback((fn:()=>void)=>{setReset(()=>fn);},[]);
  const fail=useCallback(()=>setFailed(true),[]);
  const [model,setModel]=useState<{file:EngineFile;mesh:EngineMesh;generation:number}|null>(null);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState('');
  const resetView=useCallback(()=>{reset();setAxis('Free');setSelection(null);setHover(null);},[reset]);
  useEffect(()=>{
    let active=true;
    loadModel().then(file=>{
      if(active&&file)setModel({generation:0,file,mesh:engineMesh(file.bytes)});
    }).catch(()=>{if(active)setError('Could not open the saved model. Import it again.');})
      .finally(()=>{if(active)setBusy(false);});
    return ()=>{active=false;};
  },[]);
  async function choose(){
    setBusy(true);setError('');
    try{
      const result=await getDocumentAsync({type:Platform.OS==='web'?'.glb,.stl':'*/*',base64:false});
      if(result.canceled)return;
      const asset=result.assets[0];
      if(!/\.(glb|stl)$/i.test(asset.name)||(asset.size??0)>maxBytes){
        if(Platform.OS==='web')URL.revokeObjectURL(asset.uri);
        throw Error();
      }
      const bytes=await readAsset(asset);
      const mesh=engineMesh(bytes);
      try{await storeModel({name:asset.name,bytes});}
      catch{setError('Could not save the model. Check available storage.');return;}
      setAxis('Free');setSelection(null);setHover(null);setFailed(false);
      setModel({generation:(model?.generation??0)+1,file:{name:asset.name,bytes},mesh});
    }catch{setError('Cannot read this model. Choose an uncompressed GLB or binary STL with up to 250,000 triangles and 32 MiB.');}
    finally{setBusy(false);}
  }
  function resolve(part:string){
    const link=model?.file.links?.find(([name])=>name===part);
    if(link)return equipment.find(e=>e.id===link[1]);
    const matches=equipment.filter(e=>e.name.toLowerCase()===part.toLowerCase()||e.category===part);
    return matches.length===1?matches[0]:undefined;
  }
  const hovered=hover?resolve(hover.part):undefined;
  const latest=latestFor(hovered,entries);
  async function link(item:Equipment){
    if(!selection||!model)return;
    const links=new Map(model.file.links);
    links.set(selection.part,item.id);
    const file={...model.file,links:[...links.entries()]};
    try{await storeModel(file);}
    catch{throw Error('Equipment saved. Could not save the part link. Retry Save changes.');}
    setModel({...model,file});
    await onSaved();
  }
  useEffect(()=>{
    if(Platform.OS!=='web')return;
    const hide=()=>setHover(null);
    window.addEventListener('scroll',hide,true);
    return ()=>window.removeEventListener('scroll',hide,true);
  },[]);
  function control(label:string,press:()=>void,selected=false,key=label){
    return <Pressable key={key} accessibilityRole="button" accessibilityState={{selected}} onPress={press}
      style={[s.control,{backgroundColor:selected?c.soft:c.panel,borderColor:selected?c.accent:c.line}]}>
      <Text style={{fontWeight:'600',color:c.accent}}>{label}</Text>
    </Pressable>;
  }
  return <View style={[s.panel,{backgroundColor:c.panel,borderColor:c.line}]}>
    <Text accessibilityRole="header" style={{fontWeight:'700',fontSize:19,color:c.ink}}>3D engine diagram</Text>
    {error!==''&&<Text accessibilityRole="alert" style={{color:c.amber}}>{error}</Text>}
    {model&&<>
    <Text style={{color:c.muted}}>{model.file.name}</Text>
    <View style={s.stage} onLayout={e=>setStage(e.nativeEvent.layout)}>
      {failed?<Text accessibilityRole="alert" style={{color:'#153b5e'}}>3D rendering unavailable on this device.</Text>:
        <EngineSurface key={model.generation} mesh={model.mesh} axis={axis} labels={showLabels} onLabels={setLabels}
          onHover={(part,point)=>setHover(part?{part,point}:null)}
          onSelect={(part,edit)=>{setHover(null);setSelection({part,edit});}} onReady={ready} onFailure={fail}/>}
      {!failed&&showLabels&&<View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          {labels.map(({part,start,anchor})=>{
            const color=hover?.part===part?'#ad4a00':'#12344b';
            const line={x1:start.x,y1:start.y,x2:anchor.x,y2:anchor.y,strokeLinecap:'round' as const,strokeDasharray:[.1,5]};
            return <G key={part}>
              <Line {...line} stroke="white" strokeWidth={4}/>
              <Line {...line} stroke={color} strokeWidth={2.3}/>
              <Circle cx={anchor.x} cy={anchor.y} r={4} fill={color} stroke="white" strokeWidth={1.5}/>
            </G>;
          })}
        </Svg>
      </View>}
      {!failed&&showLabels&&labels.map(l=><View pointerEvents="none" key={l.part} testID="engine-label"
        style={{position:'absolute',left:l.x-l.width/2,top:l.y-12,width:l.width,height:24,justifyContent:'center',backgroundColor:hover?.part===l.part?'#ad4a00':'#12344b',borderRadius:6,borderColor:'#e6faff',borderWidth:1}}>
        <Text style={{color:'white',fontSize:12,textAlign:'center'}} numberOfLines={1}>{l.part}</Text>
      </View>)}
      {hover&&!selection&&<View pointerEvents="none" accessibilityLabel="Latest equipment service" testID="engine-hover"
        style={[s.panel,{position:'absolute',gap:4,backgroundColor:c.panel,borderColor:c.line,width:Math.min(stage.width,255),
          left:Math.max(0,Math.min(stage.width-255,hover.point.x+10)),top:Math.max(0,Math.min(stage.height-132,hover.point.y+14))}]}>
        <Text style={{fontWeight:'700',color:c.ink}} numberOfLines={1}>{hovered?.name??hover.part}</Text>
        <Text style={{color:c.ink}}>Service date: {latest?.date??'N/A'}</Text>
        <Text style={{color:c.ink}} numberOfLines={3}>Description: {latest?.description??'No service history'}</Text>
      </View>}
    </View>
    {selection&&<EnginePart {...selection} item={resolve(selection.part)} equipment={equipment} entries={entries} onSave={link} close={()=>setSelection(null)}/>}
    {!failed&&<>
      <View style={s.row}>
        {(['Free','X','Y','Z'] as const).map(a=>control(a,()=>setAxis(a),axis===a))}
        {control('Reset',resetView)}
        {control('Labels',()=>setShowLabels(v=>!v),showLabels)}
      </View>
      <Text style={{color:c.muted}}>Drag to rotate. Pinch or scroll to zoom. Pan with two fingers or right-drag. Tap for service or hold to edit.</Text>
    </>}
    </>}
    {!model&&!busy&&<Text style={{color:c.muted}}>Choose a GLB or binary STL file up to 32 MiB.</Text>}
    {busy?<Text style={{color:c.muted}}>Opening model…</Text>:<View style={s.row}>{control(model?'Replace 3D model':'Import 3D model',choose)}</View>}
  </View>;
}
const s=StyleSheet.create({
  panel:{gap:12,borderRadius:14,borderWidth:1,padding:12},
  stage:{width:'100%',height:440,backgroundColor:'#e5eff3',borderRadius:10,overflow:'hidden',justifyContent:'center',alignItems:'center'},
  row:{flexDirection:'row',flexWrap:'wrap',gap:6},
  control:{borderRadius:9,borderWidth:1,minHeight:44,minWidth:44,paddingHorizontal:10,justifyContent:'center',alignItems:'center'},
});
