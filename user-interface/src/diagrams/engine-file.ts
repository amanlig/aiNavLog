import {File,Paths} from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {DocumentPickerAsset} from 'expo-document-picker';

type Metadata={name:string;links?:[string,string][]};
export type EngineFile=Metadata&{bytes:ArrayBuffer};
const key='engine-model-v1';
const file=(slot:number)=>new File(Paths.document,`engine-model-${slot}.bin`);
async function current():Promise<{slot:number;links?:[string,string][];name:string}|null>{
  const value=await AsyncStorage.getItem(key);
  return value?JSON.parse(value):null;
}
export async function readAsset(asset:DocumentPickerAsset){
  return new File(asset.uri).arrayBuffer();
}
export async function loadModel():Promise<EngineFile|null>{
  const model=await current();
  return model?{name:model.name,links:model.links,bytes:await file(model.slot).arrayBuffer()}:null;
}
export async function storeModel({name,bytes,links}:EngineFile){
  // Switch slots only after the new file has been written completely.
  const previous=await current();
  const slot=previous?.slot===1?0:1;
  const target=file(slot);
  target.create({overwrite:true});
  target.write(new Uint8Array(bytes));
  await AsyncStorage.setItem(key,JSON.stringify({name,slot,links}));
}
