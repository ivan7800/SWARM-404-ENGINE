import assert from 'node:assert/strict';
import {demo,Swarm} from './engine.mjs';
import {importWorld} from './studio.mjs';
import {mysteryDemo,GameSession} from './game-sdk.mjs';
import {persistState,loadState} from './persistence.mjs';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
for(const mutate of [s=>s.agents[0].job='constructor',s=>s.agents[0].faction='?',s=>s.agents[0].position='nonexistent',s=>s.world.custom={'custom-broken':null},s=>s.world.layout={plaza:[1,2,null]},s=>s.agents[0].trust['01']=.5,s=>s.step='bad']){
 const s=demo().snapshot();mutate(s);assert.throws(()=>importWorld(JSON.stringify(s)));assert.throws(()=>Swarm.restore(s));
 const g=mysteryDemo().save();g.world=s;assert.throws(()=>GameSession.restore(g));
}
const world=demo();for(const text of ['',null,'x'.repeat(501)])assert.throws(()=>world.event(text));assert.throws(()=>world.event('Evento',NaN));assert.throws(()=>world.secret(0,'x'.repeat(2001)));assert.equal(world.events.length,0);assert.equal(world.add('Prueba',{job:'constructor'}).job,'vecino');world.step(false);assert.deepEqual(importWorld(JSON.stringify(world.snapshot())).snapshot(),world.snapshot());
const dir=mkdtempSync(join(tmpdir(),'swarm-accept-')),file=join(dir,'state.json');
try{persistState(file,world.snapshot(),1,[]);world.step(false);persistState(file,world.snapshot(),2,[]);const previous=readFileSync(file+'.bak','utf8');writeFileSync(file,'broken');assert.throws(()=>persistState(file,world.snapshot(),3,[]));assert.equal(readFileSync(file+'.bak','utf8'),previous);assert.equal(loadState(file+'.bak').revision,1);}finally{rmSync(dir,{recursive:true,force:true});}
console.log('Acceptance: 7 malformed snapshots rejected at 3 entry points; event/secret validation; corrupt state preserves backup');
