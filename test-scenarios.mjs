import assert from 'node:assert/strict';
import {Swarm,demo} from './engine.mjs';
import {template,importWorld} from './studio.mjs';
import {scenarioKinds,scenarioView,interveneScenario,advanceScenario} from './scenarios.mjs';
import {research} from './research.mjs';
for(const kind of scenarioKinds){
 const s=template(kind),initial=s.snapshot(),v=scenarioView(s);
 assert.equal(v.kind,kind);assert.equal(v.resources.length,2);assert.equal(v.actions.length,2);
 for(let i=0;i<48;i++)s.step(false);
 assert.notDeepEqual(s.scenario.resources,initial.scenario.resources);
 assert.deepEqual(importWorld(JSON.stringify(s.snapshot())).snapshot(),s.snapshot());
 const twin=Swarm.restore(initial);for(let i=0;i<48;i++)twin.step(false);assert.deepEqual(s.snapshot(),twin.snapshot());
 for(const action of v.actions){const w=Swarm.restore(initial),budget=w.scenario.budget;interveneScenario(w,action.id);assert.equal(w.scenario.budget,budget-action.cost);assert.equal(w.scenario.lastAction.id,action.id);assert.ok(w.narrative.timeline.length>0);}
 for(const mutate of [x=>x.scenario.kind='invalid',x=>x.scenario.budget=-1,x=>x.scenario.resources.invalid=0,x=>x.scenario.lastAction={id:'bad',tick:0},x=>x.scenario.resources[Object.keys(x.scenario.resources)[0]]=101]){
  const raw=structuredClone(initial);mutate(raw);assert.throws(()=>Swarm.restore(raw));
 }
 const w=Swarm.restore(initial);w.scenario.budget=0;const before=w.snapshot();assert.throws(()=>interveneScenario(w,v.actions[0].id));assert.deepEqual(w.snapshot(),before);
}
const old=demo();assert.equal(scenarioView(old),null);const oldSnapshot=old.snapshot();advanceScenario(old);assert.deepEqual(old.snapshot(),oldSnapshot);assert.deepEqual(Swarm.restore(oldSnapshot).snapshot(),oldSnapshot);assert.equal(scenarioView(template('community')),null);
const oxygen=template('scifi');oxygen.scenario.resources.oxigeno=0;oxygen.scenario.resources.energia=0;const energy=oxygen.agents[0].energy;advanceScenario(oxygen);assert.ok(oxygen.agents[0].energy<energy);
const crisis=template('crisis');crisis.scenario.resources.reservas=0;const before=crisis.snapshot();assert.throws(()=>interveneScenario(crisis,'racion'));assert.deepEqual(crisis.snapshot(),before);
const experiment=research(template('novel').snapshot(),{kind:'novel',hours:4,seeds:[1,2]});assert.equal(experiment.runs.length,2);
console.log('OK: six differentiated scenarios, deterministic restore, legacy, resource effects, interventions, invalid state rejection and research');
