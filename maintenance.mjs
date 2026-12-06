// Run only with the server stopped. Validate before copying or replacing anything.
import {loadState} from './persistence.mjs';
import {copyFileSync,renameSync,existsSync,mkdirSync,constants} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {homedir} from 'node:os';
const file=resolve(process.env.SWARM_STATE_FILE??`${homedir()}/.swarm404/state.json`);
const [op,arg]=process.argv.slice(2);
try{
 if(op==='verify'){const d=loadState(arg?resolve(arg):file);console.log(`OK: revisión ${d.revision}, turno ${d.state.tick}, ${d.checkpoints.length} puntos`);}
 else if(op==='backup'){if(!arg)throw Error('Indica destino nuevo');const dest=resolve(arg);loadState(file);copyFileSync(file,dest,constants.COPYFILE_EXCL);console.log('Copia validada: '+dest);}
 else if(op==='restore'){if(!arg)throw Error('Indica copia a restaurar');const src=resolve(arg);if(src===file)throw Error('Origen y destino idénticos');loadState(src);mkdirSync(dirname(file),{recursive:true,mode:0o700});const tmp=file+'.restore-'+process.pid;copyFileSync(src,tmp,constants.COPYFILE_EXCL);if(existsSync(file))copyFileSync(file,file+'.pre-restore-'+Date.now(),constants.COPYFILE_EXCL);renameSync(tmp,file);console.log('Restauración completada: '+file);}
 else throw Error('Uso: node maintenance.mjs verify [archivo] | backup destino | restore origen (servidor detenido)');
}catch(e){console.error(e.message);process.exitCode=1;}
