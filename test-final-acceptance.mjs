import assert from 'node:assert/strict';
import {Swarm,demo} from './engine.mjs';
import {template,createWorld,importWorld} from './studio.mjs';
import {GameSession,mysteryDemo} from './game-sdk.mjs';
import {attachScenario,scenarioKinds,scenarioView,interveneScenario} from './scenarios.mjs';
import {analyzeWorld} from './reports.mjs';
import {readProject,exportProject} from './projects.mjs';
const world=demo();const c=world.startCase('conflict','plaza');world.investigate(c.id,world.agents.find(a=>a.id!==c.subject).id);
const valid=world.snapshot();
const invalid=[
 d=>delete d.agents[0].fear,
 d=>d.agents[0].memory=[{tick:0,text:'x',severity:1,origin:{bad:1}}],
 d=>d.narrative.timeline=[null],
 d=>d.narrative.timeline=[{tick:999,text:'future'}],
 d=>d.narrative.cases[0].kind='invalid',
 d=>d.narrative.cases[0].subject=.5,
 d=>d.narrative.cases[0].place='missing',
 d=>d.narrative.cases.push(structuredClone(d.narrative.cases[0])),
 d=>d.narrative.cases[0].clues.push(structuredClone(d.narrative.cases[0].clues[0])),
 d=>d.narrative.cases[0].clues[0].agent=d.narrative.cases[0].subject,
 d=>d.narrative.alliances['1:999']='alliance',
 d=>d.world.hazards.missing=.9,
 d=>d.world.custom={'custom-a':{node:[10,10,'A'],connect:'missing'}},
 d=>d.world.custom={'custom-a':{node:[10,10,'A'],connect:'custom-b'},'custom-b':{node:[20,20,'B'],connect:'custom-a'}}
];
for(const mutate of invalid){const bad=structuredClone(valid);mutate(bad);assert.throws(()=>Swarm.restore(bad));assert.throws(()=>importWorld(JSON.stringify(bad)));assert.throws(()=>GameSession.restore({format:'swarm-game-1',player:{position:'plaza',food:3},world:bad}));assert.throws(()=>readProject(JSON.stringify({format:'swarm404-project',version:1,name:'X',state:bad})));}
console.log('RC18: '+invalid.length+' malformed states rejected at engine, Studio, game and project entry points');
for(const kind of scenarioKinds){
 const s=template(kind);const t=performance.now();
 for(let i=0;i<240;i++){if(i%48===0)s.event('Incidente '+i,.4,'plaza');if(i%72===0){const a=scenarioView(s).actions[0];if(s.scenario.budget>=a.cost&&!(a.id==='racion'&&s.scenario.resources.reservas<12))interveneScenario(s,a.id);}s.step(false);}
 const raw=JSON.stringify(s.snapshot()),restored=importWorld(raw);
 assert.deepEqual(restored.snapshot(),s.snapshot());s.step(false);restored.step(false);assert.deepEqual(restored.snapshot(),s.snapshot());
 const report=analyzeWorld(s.snapshot());assert.equal(report.population,s.agents.length);assert.equal(report.tick,s.tick);
 const project=readProject(exportProject({name:kind,description:'QA',state:raw}));assert.equal(project.state,raw);
 console.log('RC18 scenario '+kind+': 240 turns, '+Math.round(performance.now()-t)+' ms, '+Buffer.byteLength(raw)+' bytes, restore and reports OK');
}
for(const [count,turns] of [[100,720],[500,168],[1000,168]]){
 const s=attachScenario(createWorld({count,seed:42,prefix:'NPC'}),'scifi'),start=performance.now();
 for(let i=0;i<turns;i++){if(i%48===0)s.event('Prueba '+i,.35,'plaza');s.step(false);}
 const raw=JSON.stringify(s.snapshot());const restored=importWorld(raw);assert.deepEqual(restored.snapshot(),s.snapshot());s.step(false);restored.step(false);assert.deepEqual(restored.snapshot(),s.snapshot());assert.ok(s.agents.every(a=>Number.isFinite(a.fear)&&a.energy>=0&&a.energy<=1));
 console.log('RC18 stress: '+count+' agents × '+turns+' turns: '+Math.round(performance.now()-start)+' ms; '+Buffer.byteLength(raw)+' bytes; deterministic restore OK');
}
