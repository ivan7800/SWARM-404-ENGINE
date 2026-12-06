import {Swarm} from './engine.mjs';
import {metrics} from './studio.mjs';
import {mapNodes} from './world.mjs';
import {scenarioView} from './scenarios.mjs';
const pct=x=>Math.round(x*100);
const rounded=x=>Math.round(x*10000)/10000;
const metricLabels={fear:'Miedo',energy:'Energía',hunger:'Hambre',wealth:'Monedas totales',cases:'Casos abiertos'};
const resourceRisk={cordura:'low',influencia:'high',tesoro:'low',legitimidad:'low',oxigeno:'low',energia:'low',servicios:'low',empleo:'low',reservas:'low',refugios:'low',tension:'high',cohesion:'low'};
const limit=10;
const byValue=(a,b)=>b.value-a.value||a.id-b.id;
export function analyzeWorld(snapshot){
 const s=Swarm.restore(snapshot),m=metrics(s),n=s.agents.length,map=mapNodes(s),scenario=scenarioView(s);
 const risks=[],add=(id,label,value,detail)=>{value=Math.max(0,Math.min(100,Math.round(value)));risks.push({id,label,value,level:value>=70?'alto':value>=40?'medio':'bajo',detail});};
 add('fear','Miedo medio',pct(m.fear),'Media del miedo de la población.');
 add('hunger','Hambre media',pct(m.hunger),'Media de la necesidad de alimento.');
 add('energy','Fatiga media',n?pct(1-m.energy):0,'100 menos la energía media porcentual.');
 add('threat','Amenaza global',pct(s.threat),'Indicador de amenaza del motor.');
 if(scenario)for(const r of scenario.resources)add(r.id,r.label,resourceRisk[r.id]==='high'?r.value:100-r.value,resourceRisk[r.id]==='high'?'Índice alto implica mayor riesgo.':'100 menos el índice del recurso.');
 risks.sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id));
 const links=s.agents.map(a=>({id:a.id,name:a.name,positive:0,negative:0,strength:0,value:0}));
 const pairs=new Map();let totalLinks=0,strongPositive=0,strongNegative=0;
 for(const a of s.agents)for(const [id,t] of Object.entries(a.trust)){
  const b=Number(id);if(b===a.id||!links[b])continue;totalLinks++;
  if(t>0){links[b].strength+=t;if(t>=.5){links[b].positive++;strongPositive++;}}
  if(t<=-.5){links[b].negative++;strongNegative++;const key=Math.min(a.id,b)+':'+Math.max(a.id,b);const row=pairs.get(key)??{a:Math.min(a.id,b),b:Math.max(a.id,b),value:0,directions:0};row.value=Math.max(row.value,Math.abs(t));row.directions++;pairs.set(key,row);}
 }
 for(const a of links){a.value=rounded(100*a.strength/Math.max(1,n-1));delete a.strength;}
 const influential=links.filter(a=>a.value>0).sort(byValue).slice(0,limit);
 const conflicts=[...pairs.values()].sort((a,b)=>b.value-a.value||a.a-b.a||a.b-b.b).slice(0,limit).map(p=>({...p,names:[s.agents[p.a].name,s.agents[p.b].name]}));
 const locations=Object.entries(map.nodes).map(([id,node])=>({id,name:node[2],risk:pct(s.world.hazards[id]??0),occupants:0}));
 const lookup=new Map(locations.map(x=>[x.id,x]));for(const a of s.agents){const p=lookup.get(a.position);if(p)p.occupants++;}
 const hotspots=locations.filter(p=>p.risk>0).sort((a,b)=>b.risk-a.risk||b.occupants-a.occupants||a.id.localeCompare(b.id)).slice(0,limit);
 const open=s.narrative.cases.filter(c=>c.status==='open'),urgent=open.filter(c=>c.deadline-s.tick<=12).length;
 const findings=[];
 if(!n)findings.push('No hay habitantes: los promedios poblacionales no son interpretables.');
 else if(risks[0]?.value>=70)findings.push('Prioridad de revisión: '+risks[0].label+' ('+risks[0].value+'/100).');
 else findings.push('Ningún índice evaluado alcanza el umbral alto de 70/100.');
 if(influential.length)findings.push('Mayor puntuación de confianza positiva recibida: '+influential[0].name+'. No implica influencia causal.');
 if(pairs.size)findings.push(pairs.size+' pares con al menos un vínculo de desconfianza fuerte (≤ −0,5).');
 if(hotspots.length)findings.push('Mayor peligro localizado: '+hotspots[0].name+' ('+hotspots[0].risk+'%).');
 if(urgent)findings.push(urgent+' casos abiertos vencen en 12 turnos o menos.');
 return {format:'swarm404-intelligence-report',version:1,tick:s.tick,population:n,scenario:scenario?.title??'Reglas clásicas',metrics:m,risks,influential,conflicts,hotspots,network:{totalLinks,strongPositive,strongNegative,conflictPairs:pairs.size},cases:{open:open.length,urgent},findings,method:'Riesgos: bajo 0–39, medio 40–69, alto 70–100. Influencia: suma de confianza positiva recibida / máximo de vecinos posibles × 100. Conflicto: par con confianza dirigida ≤ −0,5; magnitud máxima del par. Top 10 por categoría. Los indicadores describen una simulación heurística, no son probabilidades ni predicciones.'};
}
export function analyzeComparison(batch){
 if(!batch||batch.version!==1||!Array.isArray(batch.seeds)||batch.seeds.length<1||batch.seeds.length>8||!Number.isInteger(batch.hours)||batch.hours<1||batch.hours>72||!batch.summary)throw Error('Ejecuta un lote válido de Research Lab.');
 const rows=Object.entries(metricLabels).map(([id,label])=>{
  const x=batch.summary[id];
  if(!x||!['baseline','scenario','delta'].every(k=>x[k]&&['mean','sd','min','max'].every(v=>Number.isFinite(x[k][v]))&&x[k].sd>=0&&x[k].min<=x[k].max))throw Error('Resumen de investigación inválido.');
  const scale=['fear','energy','hunger'].includes(id)?100:1;
  return {id,label,unit:scale===100?'pp':id==='wealth'?'monedas':'casos',baseline:rounded(x.baseline.mean*scale),scenario:rounded(x.scenario.mean*scale),delta:rounded(x.delta.mean*scale),sd:rounded(x.delta.sd*scale),min:rounded(x.delta.min*scale),max:rounded(x.delta.max*scale)};
 });
 return {format:'swarm404-comparison-report',version:1,kind:String(batch.kind??''),event:String(batch.event??''),hours:batch.hours,seeds:[...batch.seeds],rows,findings:rows.map(r=>r.label+': diferencia media '+(r.delta>0?'+':'')+r.delta+' '+r.unit+'; '+(r.min<0&&r.max>0?'la dirección cambia entre semillas.':r.min===0&&r.max===0?'sin diferencias observadas.':'rango observado '+r.min+' a '+r.max+'.')),method:'Diferencias finales emparejadas entre escenario y referencia por semilla. DE muestral de las diferencias; no es un intervalo de confianza. pp = puntos porcentuales. Los resultados no demuestran causalidad en el mundo real.'};
}
const md=v=>String(v??'').replace(/[\r\n]+/g,' ').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/([\\`*_[\]{}|])/g,'\\$1');
export function reportMarkdown(r){
 const table=(headers,rows)=>['| '+headers.join(' | ')+' |','| '+headers.map(()=> '---').join(' | ')+' |',...rows.map(row=>'| '+row.map(md).join(' | ')+' |')].join('\n');
 if(r.format==='swarm404-comparison-report')return ['# SWARM-404 — Informe comparativo','Experimento: '+md(r.event),'Horizonte: '+r.hours+' turnos · semillas: '+r.seeds.join(', '),table(['Métrica','Referencia','Escenario','Diferencia','DE','Rango'],r.rows.map(x=>[x.label,x.baseline,x.scenario,x.delta+' '+x.unit,x.sd,x.min+' a '+x.max])),...r.findings.map(x=>'- '+md(x)),'## Metodología',md(r.method)].join('\n\n');
 return ['# SWARM-404 — Informe de inteligencia','Turno '+r.tick+' · '+r.population+' habitantes · '+md(r.scenario),'## Hallazgos',...r.findings.map(x=>'- '+md(x)),'## Riesgos',table(['Indicador','Índice','Nivel'],r.risks.map(x=>[x.label,x.value,x.level])),'## Confianza recibida',table(['Habitante','Índice','Vínculos fuertes positivos'],r.influential.map(x=>[x.name,x.value,x.positive])),'## Conflictos',table(['Pareja','Intensidad','Direcciones'],r.conflicts.map(x=>[x.names.join(' / '),x.value,x.directions])),'## Lugares de riesgo',table(['Lugar','Riesgo %','Habitantes'],r.hotspots.map(x=>[x.name,x.risk,x.occupants])),'Casos abiertos: '+r.cases.open+' · próximos a vencer: '+r.cases.urgent,'## Metodología',md(r.method)].join('\n\n');
}
