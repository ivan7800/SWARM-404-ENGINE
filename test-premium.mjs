import assert from 'node:assert/strict';
import {populationSlice,knowledgeLayout,appendSample,chartPoints,timelineEntries} from './premium.mjs';
import {demo} from './engine.mjs';
import {knowledgeGraph} from './deep-memory.mjs';
const world=demo();for(let i=12;i<1000;i++)world.add(`Habitante ${i}`);const before=JSON.stringify(world.snapshot());
assert.equal(populationSlice(world.agents,'', '',0).items.length,24);assert.equal(populationSlice(world.agents,'','',999).items.length,16);assert.equal(populationSlice(world.agents,'INÉS').items[0].name,'Inés');assert.equal(populationSlice(world.agents,'','culto').total,3);assert.equal(populationSlice(world.agents,'no existe','',99).page,0);assert.equal(populationSlice(world.agents,'no existe').total,0);assert.equal(JSON.stringify(world.snapshot()),before);
world.event('Campanas en el bosque',.7,'plaza');const g=knowledgeGraph(world.agents[0]);const {height,coords}=knowledgeLayout(g);assert.equal(coords.size,g.nodes.length);for(const n of coords.values()){assert(n.x>=0&&n.x<=760&&n.y>=0&&n.y<=height)}for(const e of g.edges){assert(coords.has(e.from)&&coords.has(e.to))}console.log('OK: búsqueda con acentos, facciones, 1000 agentes, paginación, grafo y ausencia de mutaciones');

const hist=[];for(let i=0;i<150;i++)appendSample(hist,i,{fear:i/150,energy:.5,hunger:.2});assert.equal(hist.length,120);assert.equal(hist[0].tick,30);appendSample(hist,149,{fear:.4,energy:.5,hunger:.2});assert.equal(hist.length,120);assert.equal(hist.at(-1).fear,.4);const pts=chartPoints(hist,'fear');assert.equal(pts[0][0],44);assert.equal(pts.at(-1)[0],604);assert.equal(pts.at(-1)[1],98);assert.equal(timelineEntries([{tick:1,text:'Señal',place:'bosque'}],[{tick:2,text:'Caso abierto'}],'','senal')[0].tick,1);assert.equal(timelineEntries([],Array.from({length:90},(_,tick)=>({tick,text:'Caso'})),'story').length,80);
console.log('OK: 120 muestras, actualización sin duplicados, escala temporal, filtro y límite de cronología');
