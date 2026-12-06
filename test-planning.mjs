import assert from 'node:assert/strict';
import {searchPlan,assignStrategy,strategyAction,executeStrategy} from './planning.mjs';
import {Swarm} from './engine.mjs';import {importWorld} from './studio.mjs';
assert.deepEqual(searchPlan(['mercado'],'comida'),['trabajar','comprar']);assert.equal(searchPlan([],'comida'),null);
const s=new Swarm(42),a=s.add('A',{job:'comerciante'}),b=s.add('B');a.food=0;a.money=0;a.position='mercado';assignStrategy(s,0,'provisiones');assert.equal(strategyAction(s,a,'mercado').action,'trabaja');s.step(false);assert.ok(a.money>0);s.step(false);assert.ok(a.food>0);s.world.hazards.mercado=1;assert.equal(strategyAction(s,a,'mercado'),null);delete s.world.hazards.mercado;
a.energy=.01;s.step(false);assert.equal(a.goal.goal,'recuperarse');a.energy=1;a.hunger=0;a.fear=0;a.food=3;strategyAction(s,a,'mercado');assert.equal(a.strategy.status,'done');
a.trust[1]=.8;b.hunger=.7;a.position=b.position='plaza';assignStrategy(s,0,'cooperacion');a.action=strategyAction(s,a,'mercado').action;const before=b.food;executeStrategy(s,a);assert.equal(b.food,before+1);assert.equal(a.strategy.status,'done');
assignStrategy(s,0,'reserva');const copy=importWorld(JSON.stringify(s.snapshot()));for(let i=0;i<48;i++){s.step(false);copy.step(false);}assert.deepEqual(s.snapshot(),copy.snapshot());const bad=s.snapshot();bad.agents[0].strategy.steps=['invalid'];assert.throws(()=>importWorld(JSON.stringify(bad)));console.log('OK: GOAP, ejecución, peligro, emergencia, cooperación, persistencia y validación');
