import {Swarm} from './engine.mjs';
import {addPlace,importWorld} from './studio.mjs';
const clean=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=n;
const jobs=['agricultor','comerciante','medico','guardia','artesano','vecino'];
export function extractDocument(text){
 if(!clean(text,200000))throw Error('Documento vacío o demasiado largo');
 const d={agents:[],places:[],organizations:[],events:[],relations:[]};
 const seen=new Set();
 for(const [i,line] of text.split(/\r?\n/).entries()){
  const m=line.match(/^\s*(?:[-*]\s*)?(Personaje|Lugar|Organizaci[oó]n|Suceso|Relaci[oó]n)\s*:\s*(.+)$/i);if(!m)continue;
  const type=m[1].toLowerCase(),v=m[2].trim(),source=i+1;
  if(type==='personaje'){const [name,job='vecino']=v.split('|').map(x=>x.trim());if(!seen.has(name)&&d.agents.length<100&&clean(name,80)){seen.add(name);d.agents.push({name,job:jobs.includes(job)?job:'vecino',source});}}
  else if(type==='lugar'&&d.places.length<50&&clean(v,60))d.places.push({name:v,source});
  else if(type.startsWith('organiz')&&d.organizations.length<50&&clean(v,80))d.organizations.push({name:v,source});
  else if(type==='suceso'&&d.events.length<50&&clean(v,500))d.events.push({text:v,source});
  else if(type.startsWith('relaci')&&d.relations.length<100){const [from,to,trust]=v.split('|').map(x=>x.trim());if(from&&to&&trust!==undefined&&trust!==''&&Number.isFinite(Number(trust)))d.relations.push({from,to,trust:Number(trust),source});}
 }
 return d;
}
export function buildDocumentWorld(d,seed=404){
 if(!d||typeof d!=='object'||!Number.isInteger(seed))throw Error('Propuesta inválida');
 for(const [k,max] of Object.entries({agents:100,places:50,organizations:50,events:50,relations:100}))if(!Array.isArray(d[k])||d[k].length>max)throw Error('Lista inválida: '+k);
 if(!d.agents.length)throw Error('Añade al menos un personaje');
 const source=x=>Number.isSafeInteger(x.source)&&x.source>0&&x.source<=200001;
 const s=new Swarm(seed),ids=new Map();
 for(const a of d.agents){if(!a||!clean(a.name,80)||ids.has(a.name.trim())||!jobs.includes(a.job)||!source(a))throw Error('Personaje inválido');ids.set(a.name.trim(),s.add(a.name.trim(),{job:a.job}).id);}
 for(const [i,p] of d.places.entries()){if(!p||!clean(p.name,60)||!source(p))throw Error('Lugar inválido');addPlace(s,'custom-doc-'+i,p.name,10+(i%5)*20,110+Math.floor(i/5)*20,'plaza');}
 for(const o of d.organizations)if(!o||!clean(o.name,80)||!source(o))throw Error('Organización inválida');
 for(const r of d.relations){if(!r||!ids.has(r.from)||!ids.has(r.to)||r.from===r.to||!Number.isFinite(r.trust)||Math.abs(r.trust)>1||!source(r))throw Error('Relación inválida');s.agents[ids.get(r.from)].trust[ids.get(r.to)]=r.trust;}
 // Source events are background notes, not automatically witnessed facts.
 for(const e of d.events)if(!e||!clean(e.text,500)||!source(e))throw Error('Suceso inválido');
 s.documentSources=JSON.parse(JSON.stringify(Object.fromEntries(['agents','places','organizations','events','relations'].map(k=>[k,d[k].map(x=>Object.fromEntries(Object.entries(x).filter(([key])=>['name','job','source','text','from','to','trust'].includes(key))))]))));
 return importWorld(JSON.stringify(s.snapshot()));
}
