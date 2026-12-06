// Single local SDK worker. Keep the previous committed state, never silently reset.
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync,statSync,openSync,fsyncSync,closeSync,unlinkSync} from 'node:fs';
import {dirname} from 'node:path';
import {importWorld} from './studio.mjs';
const MAX=64*1024*1024;
export function loadState(file){
 if(statSync(file).size>MAX)throw Error('Archivo central demasiado grande');
 const d=JSON.parse(readFileSync(file,'utf8'));
 if(!Number.isSafeInteger(d.revision)||d.revision<0||!Array.isArray(d.checkpoints)||d.checkpoints.length>5)throw Error('Estado persistido inválido');
 const ids=new Set();for(const c of d.checkpoints){if(!c||typeof c.id!=='string'||ids.has(c.id)||typeof c.label!=='string'||c.label.length>80||!Number.isSafeInteger(c.tick)||typeof c.createdAt!=='string')throw Error('Punto de restauración inválido');ids.add(c.id);importWorld(JSON.stringify(c.state));}
 return {state:importWorld(JSON.stringify(d.state)),revision:d.revision,checkpoints:d.checkpoints};
}
function atomic(file,text){const tmp=file+'.tmp';let fd;try{fd=openSync(tmp,'w',0o600);writeFileSync(fd,text);fsyncSync(fd);closeSync(fd);fd=undefined;renameSync(tmp,file);}finally{if(fd!==undefined)closeSync(fd);if(existsSync(tmp))unlinkSync(tmp);}}
export function persistState(file,state,revision,checkpoints){
 const snapshot=JSON.stringify(state);importWorld(snapshot);const raw=JSON.stringify({revision,state,checkpoints});if(Buffer.byteLength(raw)>MAX)throw Error('Límite de almacenamiento central');
 mkdirSync(dirname(file),{recursive:true,mode:0o700});
 if(existsSync(file)){loadState(file);const old=readFileSync(file);atomic(file+'.bak',old);}
 atomic(file,raw);
}
