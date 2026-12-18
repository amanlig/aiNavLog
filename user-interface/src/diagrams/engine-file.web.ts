import type {DocumentPickerAsset} from 'expo-document-picker';
import type {EngineFile} from './engine-file';

export async function readAsset(asset:DocumentPickerAsset){
  try{return await asset.file!.arrayBuffer();}
  finally{URL.revokeObjectURL(asset.uri);}
}
function transaction(value?:EngineFile){
  return new Promise<EngineFile|null>((resolve,reject)=>{
    const open=indexedDB.open('ainavlog-engine',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('models');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction('models',value?'readwrite':'readonly');
      const store=tx.objectStore('models');
      const request=value?store.put(value,'current'):store.get('current');
      tx.oncomplete=()=>resolve(value?null:request.result??null);
      tx.onabort=()=>reject(tx.error);
      db.close();
    };
  });
}
export const loadModel=()=>transaction();
export const storeModel=(model:EngineFile)=>transaction(model);
