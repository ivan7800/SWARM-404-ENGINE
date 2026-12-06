import assert from 'node:assert/strict';
import {populationSlice,knowledgeLayout} from './premium.mjs';
import {demo} from './engine.mjs';
import {knowledgeGraph} from './deep-memory.mjs';
const world=demo();for(let i=12;i<1000;i++)world.add(`Habitante ${i}`);const before=JSON.stringify(world.snapshot());
assert.equal(populationSlice(world.agents,'', '',0).items.length,24);assert.equal(populationSlice(world.agents,'','',999).items.length,16);assert.equal(populationSlice(world.agents,'INÉS').items[0].name,'Inés');assert.equal(populationSlice(world.agents,'','culto').total,3);assert.equal(populationSlice(world.agents,'no existe','',99).page,0);assert.equal(populationSlice(world.agents,'no existe').total,0);assert.equal(JSON.stringify(world.snapshot()),before);
world.event('Campanas en el bosque',.7,'plaza');const g=knowledgeGraph(world.agents[0]);const {height,coords}=knowledgeLayout(g);assert.equal(coords.size,g.nodes.length);for(const n of coords.values()){assert(n.x>=0&&n.x<=760&&n.y>=0&&n.y<=height)}for(const e of g.edges){assert(coords.has(e.from)&&coords.has(e.to))}console.log('OK: búsqueda con acentos, facciones, 1000 agentes, paginación, grafo y ausencia de mutaciones');
