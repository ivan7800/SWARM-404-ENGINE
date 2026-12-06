import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {demo,Swarm} from './engine.mjs';import {importWorld} from './studio.mjs';import {loadState,persistState} from './persistence.mjs';
for(const key of ['step','snapshot','event','random']){const d=demo().snapshot();d[key]='x';assert.throws(()=>importWorld(JSON.stringify(d)));}
const s=demo();for(const key of ['__proto__','constructor','prototype','toString']){s.remember(s.agents[0],{text:key,tick:0,severity:1});}assert.deepEqual(importWorld(JSON.stringify(s.snapshot())).snapshot(),s.snapshot());
const dir=mkdtempSync(join(tmpdir(),'swarm-final-')),file=join(dir,'state.json');
try{
 persistState(file,s.snapshot(),1,[]);s.step(false);persistState(file,s.snapshot(),2,[]);assert.equal(loadState(file).revision,2);assert.equal(loadState(file+'.bak').revision,1);
 const cp={id:'bad',label:'bad',tick:0,createdAt:'now',state:{}};const broken=join(dir,'bad.json');writeFileSync(broken,JSON.stringify({revision:2,state:s.snapshot(),checkpoints:[cp]}));assert.throws(()=>loadState(broken));
 const env={...process.env,SWARM_STATE_FILE:file};const cli=(...args)=>spawnSync(process.execPath,['maintenance.mjs',...args],{env,encoding:'utf8'});
 assert.equal(cli('backup',join(dir,'manual.json')).status,0);assert.notEqual(cli('backup',join(dir,'manual.json')).status,0);
 writeFileSync(file,'corrupt');assert.notEqual(cli('verify').status,0);assert.notEqual(cli('restore',broken).status,0);assert.equal(readFileSync(file,'utf8'),'corrupt');assert.equal(cli('restore',file+'.bak').status,0);assert.equal(loadState(file).revision,1);
}finally{rmSync(dir,{recursive:true,force:true});}
for(const [n,turns] of [[100,720],[1000,168]]){
 const w=new Swarm(42);for(let i=0;i<n;i++)w.add('Agente '+i,{family:Math.floor(i/4)});const t=performance.now();
 for(let i=0;i<turns;i++){if(i%24===0)w.event('Incidente '+i,.6);w.step(false);}
 assert.equal(w.tick,turns);assert.ok(w.agents.every(a=>Number.isFinite(a.money)&&a.money>=0&&a.hunger>=0&&a.hunger<=1&&a.energy>=0&&a.energy<=1));const raw=JSON.stringify(w.snapshot());assert.deepEqual(importWorld(raw).snapshot(),w.snapshot());const restored=importWorld(raw);w.step(false);restored.step(false);assert.deepEqual(restored.snapshot(),w.snapshot());console.log(`${n} agentes × ${turns} turnos: ${(performance.now()-t).toFixed(0)} ms; ${Buffer.byteLength(raw)} bytes; restauración OK`);
}
console.log('Final Engineering: validación, copias, recuperación y estabilidad OK');
