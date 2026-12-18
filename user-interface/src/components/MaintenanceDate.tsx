import {useState} from 'react';
import {Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {localDate, validDate} from '../maintenance/model';
import {usePreferences} from '../preferences/Preferences';

const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const weekdays = ['Su','Mo','Tu','We','Th','Fr','Sa'];
type Props = {label:string; value?:string; onChange:(date:string)=>void; disabled:boolean; required?:boolean};

export function MaintenanceDate({label,value='',onChange,disabled,required}:Props) {
  const {colors:c} = usePreferences();
  const [mode,setMode] = useState<'days'|'months'|'years'|null>(null);
  const [cursor,setCursor] = useState({year:1900,month:0});
  const {year,month} = cursor;
  function open() {
    Keyboard.dismiss();
    const [y,m] = (validDate(value) ? value : localDate()).split('-').map(Number);
    setCursor({year:y,month:m-1});
    setMode('days');
  }
  function choose(date:string) {
    setMode(null);
    onChange(date);
  }
  function button(text:string,press:()=>void,name=text,selected=false,blocked=false) {
    return <Pressable accessibilityRole="button" accessibilityLabel={name} disabled={blocked}
      accessibilityState={{selected,disabled:blocked}} onPress={press}
      style={[s.button,{backgroundColor:selected?c.soft:c.panel,opacity:blocked?.35:1}]}>
      <Text style={{color:c.accent,fontWeight:selected?'800':'600',fontSize:16}}>{text}</Text>
    </Pressable>;
  }
  function calendar() {
    const years = mode==='years';
    const start = 1900+Math.floor((year-1900)/12)*12;
    const step = years?144:mode==='months'?12:1;
    const shift = (direction:number) => {
      const next = new Date(year,month+direction*step,1);
      setCursor({year:next.getFullYear(),month:next.getMonth()});
    };
    const unit = years?'12 years':mode==='months'?'year':'month';
    const first = new Date(year,month,1).getDay();
    const count = new Date(year,month+1,0).getDate();
    return <>
      <View style={s.row}>
        {button('‹',()=>shift(-1),'Previous '+unit,false,years?start===1900:year===1900&&(mode==='months'||month===0))}
        {years?<Text style={{color:c.ink}}>{start} – {start+11}</Text>:<>
          {mode==='days'&&button(months[month],()=>setMode('months'),'Choose month')}
          {button(String(year),()=>setMode('years'),'Choose year')}
        </>}
        {button('›',()=>shift(1),'Next '+unit,false,years?start+12>9999:year===9999&&(mode==='months'||month===11))}
      </View>
      {mode==='days'?<>
        <View style={s.row}>{weekdays.map(day=><Text key={day} style={{flex:1,textAlign:'center',color:c.muted}}>{day}</Text>)}</View>
        {Array.from({length:Math.ceil((first+count)/7)},(_,week)=>
          <View key={week} style={s.row}>{weekdays.map((key,i)=>{
            const day = week*7+i-first+1;
            const date = localDate(new Date(year,month,day));
            return <View key={key} style={{flex:1}}>{day>=1&&day<=count&&
              button(String(day),()=>choose(date),date,date===value)}</View>;
          })}</View>)}
      </>:<View style={{flexDirection:'row',flexWrap:'wrap'}}>
        {months.map((name,i)=><View key={name} style={{width:'33.33%'}}>
          {years?button(String(start+i),()=>{setCursor({year:start+i,month});setMode('months');},String(start+i),year===start+i)
            :button(name.slice(0,3),()=>{setCursor({year,month:i});setMode('days');},name,month===i)}
        </View>)}
      </View>}
    </>;
  }
  return <View style={{gap:6}}>
    <Text style={{color:c.ink,fontWeight:'600'}}>{label}{required?' *':''}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{text:value||'Select date'}}
      disabled={disabled} onPress={open} style={[s.row,s.field,{borderColor:c.line,backgroundColor:c.background}]}>
      <Text style={{fontSize:16,color:value?c.ink:c.muted}}>{value||'Select date'}</Text>
      <Text style={{color:c.accent}}>Calendar</Text>
    </Pressable>
    {mode&&<Modal transparent visible onRequestClose={()=>setMode(null)}>
      <View style={s.backdrop}>
        <ScrollView style={[s.dialog,{backgroundColor:c.panel}]} contentContainerStyle={{padding:12,gap:6}}>
          <Text accessibilityRole="header" style={{fontWeight:'700',color:c.ink,fontSize:18}}>{label}</Text>
          {calendar()}
          <View style={s.row}>
            {button('Cancel',()=>setMode(null))}
            {!required&&!!value&&button('Clear',()=>choose(''))}
            {button('Today',()=>choose(localDate()))}
          </View>
        </ScrollView>
      </View>
    </Modal>}
  </View>;
}
const s = StyleSheet.create({
  backdrop:{flex:1,alignItems:'center',justifyContent:'center',padding:10,backgroundColor:'rgba(0,0,0,.65)'},
  dialog:{width:'100%',maxWidth:390,maxHeight:'90%',flexGrow:0,borderRadius:14},
  row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  field:{minHeight:46,padding:10,borderWidth:1,borderRadius:9},
  button:{minHeight:44,paddingHorizontal:6,justifyContent:'center',alignItems:'center',borderRadius:9},
});
