import {MaintenanceDate} from './MaintenanceDate';
import {useState} from 'react';
import {Modal,Platform,Pressable,ScrollView,StyleSheet,Text,TextInput,useWindowDimensions,View} from 'react-native';
import {router} from 'expo-router';
import {command,addEquipment} from '../maintenance/client';
import {newId,recordSystem,validDate,type Equipment,type SavedEntry} from '../maintenance/model';
import {usePreferences} from '../preferences/Preferences';
import {useVisibleViewport} from '../diagrams/use-visible-viewport';

export function latestFor(item:Equipment|undefined,entries:SavedEntry[]){
  if(!item)return;
  return entries.filter(e=>e.equipmentId===item.id&&recordSystem(e,item)==='engine')
    .sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt||b.id.localeCompare(a.id))[0];
}

const fields=[
  ['category','Equipment type',80],['make','Make',120],['model','Model',120],
  ['serialNumber','Serial number',120],['manufacturedDate','Date manufactured',10],
  ['installedDate','Date installed',10],
] as const;

type Props={
  part:string;edit:boolean;item?:Equipment;equipment:Equipment[];entries:SavedEntry[];
  onSave:(item:Equipment)=>Promise<void>;close:()=>void;
};
export function EnginePart({part,edit,item,equipment,entries,onSave,close}:Props){
  const {colors:c}=usePreferences();
  const size=useWindowDimensions();
  const viewport=useVisibleViewport(size.width,size.height);
  const [editing,setEditing]=useState(edit);
  const [original,setOriginal]=useState(item);
  const blank=():Equipment=>({name:part.slice(0,120),id:newId(),system:'engine'});
  const [draft,setDraft]=useState<Equipment>(()=>item??blank());
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const latest=latestFor(item,entries);
  const dismiss=()=>{if(!busy)close();};
  async function save(){
    if(!draft.name.trim()){setError('Enter an equipment name.');return;}
    if([draft.installedDate,draft.manufacturedDate].some(date=>date&&!validDate(date))){
      setError('Enter a valid date as YYYY-MM-DD.');return;
    }
    setBusy(true);setError('');
    try{
      if(original)await command({op:'edit_engine_equipment',original,equipment:draft});
      else await addEquipment(draft);
      await onSave(draft);
      close();
    }catch(e){setError(e instanceof Error?e.message:'Could not save changes.');}
    finally{setBusy(false);}
  }
  function button(label:string,press:()=>void,selected=false,key=label){
    return <Pressable key={key} accessibilityRole="button" disabled={busy} accessibilityState={{selected}}
      onPress={press} style={[s.button,{backgroundColor:selected?c.soft:c.panel,borderColor:c.line}]}>
      <Text style={{fontWeight:'600',color:c.accent}}>{label}</Text>
    </Pressable>;
  }
  function input(key:keyof Equipment,label:string,maxLength:number){
    return <View key={key} style={{gap:6}}>
      <Text style={{color:c.ink}}>{label}</Text>
      <TextInput accessibilityLabel={label} value={draft[key]??''} editable={!busy} maxLength={maxLength}
        onChangeText={value=>setDraft(old=>({...old,[key]:value}))}
        style={[s.button,{color:c.ink,borderColor:c.line,fontSize:16,backgroundColor:c.panel}]}/>
    </View>;
  }
  return <Modal transparent visible animationType="none" onRequestClose={dismiss}>
    <View style={[s.backdrop,Platform.OS==='web'&&{position:'absolute',...viewport}]}>
      <View accessibilityViewIsModal style={[s.dialog,{backgroundColor:c.background,maxHeight:viewport.height-24}]}>
        <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
          <Text accessibilityRole="header" numberOfLines={2} style={{flex:1,color:c.ink,fontWeight:'700',fontSize:18}}>{editing?'Equipment details':part}</Text>
          {editing&&button(busy?'Saving…':'Save changes',save)}
          <Pressable accessibilityRole="button" accessibilityLabel="Close equipment details" onPress={dismiss}
            style={[s.button,{borderColor:c.line}]}><Text style={{fontSize:20,color:c.accent}}>×</Text></Pressable>
        </View>
        {!!error&&<Text accessibilityRole="alert" style={{color:c.amber}}>{error}</Text>}
        <ScrollView keyboardShouldPersistTaps="handled" style={{flexShrink:1}} contentContainerStyle={{gap:12}}>
          {editing?<>
            <Text style={{color:c.muted}}>Equipment for {part}</Text>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
              {equipment.map(e=>button(e.name,()=>{setOriginal(e);setDraft(e);},original?.id===e.id,e.id))}
              {button('New equipment',()=>{setOriginal(undefined);setDraft(blank());},!original)}
            </View>
            {!original&&input('name','Equipment name',120)}
            {fields.map(([key,label,max])=>
              key==='manufacturedDate'||key==='installedDate'
                ? <MaintenanceDate key={key} label={label} disabled={busy} value={draft[key]}
                    onChange={value=>setDraft(old=>({...old,[key]:value}))}/>
                : input(key,label,max))}
          </>:<>
            {item&&<Text style={{color:c.ink,fontWeight:'700'}}>{item.name}</Text>}
            {item&&fields.map(([key,label])=><Text key={key} style={{color:c.ink}}>{label}: {item[key]||'N/A'}</Text>)}
            <Text style={{color:c.ink}}>Service date: {latest?.date??'N/A'}</Text>
            <Text style={{color:c.ink}}>Description: {latest?.description??'No service history'}</Text>
            {button('Edit equipment details',()=>setEditing(true))}
            {item&&button('View service history',()=>{close();router.push({pathname:'/mech/service-history',params:{equipmentId:item.id}});})}
          </>}
        </ScrollView>
      </View>
    </View>
  </Modal>;
}
const s=StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'rgba(0,0,0,.65)',padding:12,justifyContent:'center',alignItems:'center'},
  dialog:{width:'100%',maxWidth:680,borderRadius:14,padding:14,gap:12,flexShrink:1},
  button:{minHeight:44,minWidth:44,borderRadius:9,borderWidth:1,justifyContent:'center',alignItems:'center',padding:10},
});
