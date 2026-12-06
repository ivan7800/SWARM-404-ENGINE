import {importWorld} from './studio.mjs';
export const PROJECT_LIMIT=30, STATE_LIMIT=5000000;
export function projectName(value){if(typeof value!=='string'||!value.trim()||value.trim().length>80)throw Error('Nombre de proyecto: de 1 a 80 caracteres');return value.trim();}
export function projectDescription(value=''){if(typeof value!=='string'||value.length>500)throw Error('Descripción: máximo 500 caracteres');return value.trim();}
export function checkedState(raw){if(typeof raw!=='string'||raw.length>STATE_LIMIT)throw Error('Estado demasiado grande (máx. 5 millones de caracteres)');return importWorld(raw);}
export function readProject(raw){if(typeof raw!=='string'||raw.length>STATE_LIMIT+4000)throw Error('Archivo demasiado grande');const p=JSON.parse(raw);if(p?.format!=='swarm404-project'||p.version!==1)throw Error('Formato de proyecto no válido');const name=projectName(p.name),description=projectDescription(p.description??'');const state=JSON.stringify(p.state);checkedState(state);return {name,description,state};}
export function exportProject(record){checkedState(record.state);return JSON.stringify({format:'swarm404-project',version:1,name:projectName(record.name),description:projectDescription(record.description),state:JSON.parse(record.state)});}
function request(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function openProjectStore(namespace){
 const db=await new Promise((resolve,reject)=>{let r;try{r=indexedDB.open(namespace,1);}catch(e){reject(e);return;}r.onupgradeneeded=()=>{r.result.createObjectStore('projects',{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Biblioteca bloqueada por otra pestaña'));});
 db.onversionchange=()=>db.close();
 async function transaction(mode,work){const tx=db.transaction('projects',mode),store=tx.objectStore('projects');const done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??Error('Operación cancelada'));tx.onerror=()=>reject(tx.error??Error('Error de almacenamiento'));});try{const result=await work(store);await done;return result;}catch(e){try{tx.abort();}catch{}await done.catch(()=>{});throw e;}}
 const get=id=>transaction('readonly',store=>request(store.get(id)));
 function guard(record,revision){if(!record||record.revision!==revision)throw Error('Conflicto: el proyecto cambió en otra pestaña. Exporta tu trabajo antes de volver a abrirlo.');}
 return {
  list:()=>transaction('readonly',store=>new Promise((resolve,reject)=>{const items=[],r=store.openCursor();r.onerror=()=>reject(r.error);r.onsuccess=()=>{const cursor=r.result;if(!cursor){resolve(items.sort((a,b)=>b.updated-a.updated));return;}const {state,previous,...meta}=cursor.value;items.push({...meta,hasPrevious:typeof previous==='string'});cursor.continue();};})),
  get,
  create:async(name,description,state)=>{name=projectName(name);description=projectDescription(description);const w=checkedState(state),now=Date.now();const rec={id:crypto.randomUUID(),name,description,state,previous:null,revision:1,created:now,updated:now,tick:w.tick,agents:w.agents.length};return transaction('readwrite',async store=>{if(await request(store.count())>=PROJECT_LIMIT)throw Error('Biblioteca llena (30 proyectos). Exporta antes de eliminar.');await request(store.add(rec));return rec;});},
  save:async(id,revision,state,metadata=null)=>{const w=checkedState(state);return transaction('readwrite',async store=>{const old=await request(store.get(id));guard(old,revision);const name=metadata?projectName(metadata.name):old.name,description=metadata?projectDescription(metadata.description):old.description;if(old.state===state&&old.name===name&&old.description===description)return old;const next={...old,name,description,state,previous:old.state===state?old.previous:old.state,revision:old.revision+1,updated:Date.now(),tick:w.tick,agents:w.agents.length};await request(store.put(next));return next;});},
  remove:(id,revision)=>transaction('readwrite',async store=>{guard(await request(store.get(id)),revision);await request(store.delete(id));}),
 };
}
