// Independent project memory. Stored data is untrusted; no network or model calls in this module.
import {normalizeSession} from './council.mjs';
import {parseRepo} from './repo-audit.mjs';
export const LIMITS=Object.freeze({projects:20,records:60,recordBytes:500000,projectBytes:5000000});
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const check=(v,msg='Memoria inválida')=>{if(!v)throw Error(msg);};
const string=(v,max,min=1)=>typeof v==='string'&&v.length>=min&&v.length<=max;
const integer=(v,min=0,max=1e9)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/i.test(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(x);
const bytes=x=>new TextEncoder().encode(JSON.stringify(x)).length;
const list=(x,max)=>Array.isArray(x)&&x.length<=max;
const path=x=>string(x,500);
const bool=x=>typeof x==='boolean';
export function normalizeAudit(r){
 check(object(r)&&r.format==='swarm-code-audit-v1'&&string(r.ruleset,80)&&string(r.repository,250)&&sha(r.commit)&&string(r.branch,250)&&bool(r.treePartial)&&integer(r.totalBlobs)&&integer(r.eligibleFiles,0,r.totalBlobs)&&list(r.read,24)&&list(r.attempted,24)&&list(r.errors,24)&&bool(r.stopped)&&list(r.findings,200)&&bool(r.findingsCapped),'Informe de auditoría inválido');
 const repository=parseRepo(r.repository).full;
 const read=r.read.map(x=>{check(object(x)&&path(x.path)&&integer(x.lines,1)&&integer(x.bytes,1,65536)&&(x.sha===undefined||sha(x.sha)));return {path:x.path,lines:x.lines,bytes:x.bytes,...(x.sha?{sha:x.sha}:{})};});
 const readPaths=new Set(read.map(x=>x.path));check(readPaths.size===read.length&&read.length<=r.eligibleFiles&&r.attempted.every(path)&&new Set(r.attempted).size===r.attempted.length&&read.every(x=>r.attempted.includes(x.path)));
 const findings=r.findings.map(x=>{check(object(x)&&string(x.id,80)&&['high','medium','low','info'].includes(x.level)&&string(x.title,250)&&string(x.fix,1000)&&readPaths.has(x.path)&&integer(x.line,1,read.find(f=>f.path===x.path).lines));let related;if(x.related!==undefined){check(object(x.related)&&readPaths.has(x.related.path)&&integer(x.related.line,1,read.find(f=>f.path===x.related.path).lines));related={path:x.related.path,line:x.related.line};}return {id:x.id,level:x.level,title:x.title,fix:x.fix,path:x.path,line:x.line,...(related?{related}:{})};});
 const errors=r.errors.map(e=>{check(object(e)&&path(e.path)&&string(e.message,500,0)&&r.attempted.includes(e.path));return {path:e.path,message:e.message};});
 return {format:r.format,ruleset:r.ruleset,repository,commit:r.commit,branch:r.branch,treePartial:r.treePartial,totalBlobs:r.totalBlobs,eligibleFiles:r.eligibleFiles,attempted:[...r.attempted],read,errors,stopped:r.stopped,findings,findingsCapped:r.findingsCapped};
}
export function normalizeRecord(raw){
 check(object(raw)&&id(raw.id)&&string(raw.title,180)&&raw.title.trim()&&integer(raw.created,0,8640000000000000)&&['audit','session','document','decision'].includes(raw.kind),'Registro inválido');
 let data;
 if(raw.kind==='audit')data=normalizeAudit(raw.data);
 else if(raw.kind==='session')data=normalizeSession(raw.data);
 else {check(object(raw.data)&&string(raw.data.text,16000)&&raw.data.text.trim(),'Texto de 1–16.000 caracteres');data={text:raw.data.text};}
 const record={id:raw.id,title:raw.title.trim(),created:raw.created,kind:raw.kind,data};check(bytes(record)<=LIMITS.recordBytes,'Registro demasiado grande');return record;
}
export function makeRecord(kind,title,data){return normalizeRecord({id:crypto.randomUUID(),title,created:Date.now(),kind,data});}
export function normalizeProject(raw){
 check(object(raw)&&id(raw.id)&&string(raw.name,100)&&raw.name.trim()&&integer(raw.created,0,8640000000000000)&&integer(raw.updated,raw.created,8640000000000000)&&list(raw.records,LIMITS.records),'Proyecto de memoria inválido');
 const records=raw.records.map(normalizeRecord);check(new Set(records.map(r=>r.id)).size===records.length,'Registros duplicados');
 const project={id:raw.id,name:raw.name.trim(),created:raw.created,updated:raw.updated,records};check(bytes(project)<=LIMITS.projectBytes,'Proyecto demasiado grande (5 MB)');return project;
}
export function exportMemory(project){return JSON.stringify({format:'swarm-intelligence-memory-v1',project:normalizeProject(project)},null,2);}
export function readMemory(text){check(typeof text==='string'&&text.length<=LIMITS.projectBytes*2,'Archivo demasiado grande');const raw=JSON.parse(text);check(raw?.format==='swarm-intelligence-memory-v1','Formato de memoria inválido');return normalizeProject(raw.project);}
function req(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function openMemoryStore(namespace){
 const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(namespace,1);r.onupgradeneeded=()=>r.result.createObjectStore('projects',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Biblioteca bloqueada'));});
 db.onversionchange=()=>db.close();
 async function tx(mode,fn){const t=db.transaction('projects',mode),s=t.objectStore('projects');const done=new Promise((resolve,reject)=>{t.oncomplete=resolve;t.onabort=()=>reject(t.error??Error('Operación cancelada'));t.onerror=()=>reject(t.error??Error('Error de memoria'));});try{const value=await fn(s);await done;return value;}catch(e){try{t.abort();}catch{}await done.catch(()=>{});throw e;}}
 const get=pid=>tx('readonly',async s=>{const r=await req(s.get(pid));check(r,'Proyecto no encontrado');return normalizeProject(r);});
 const create=async(name,records=[])=>{const now=Date.now(),p=normalizeProject({id:crypto.randomUUID(),name,created:now,updated:now,records});return tx('readwrite',async s=>{check(await req(s.count())<LIMITS.projects,'Biblioteca llena (20 proyectos)');await req(s.add(p));return p;});};
 return {get,create,list:()=>tx('readonly',s=>new Promise((resolve,reject)=>{const rows=[],r=s.openCursor();r.onerror=()=>reject(r.error);r.onsuccess=()=>{const c=r.result;if(!c){resolve(rows.sort((a,b)=>b.updated-a.updated||a.name.localeCompare(b.name)));return;}const p=c.value;rows.push({id:p.id,name:p.name,updated:p.updated,count:p.records.length});c.continue();};})),
 append:(pid,record)=>tx('readwrite',async s=>{const old=await req(s.get(pid));check(old,'Proyecto no encontrado');const p=normalizeProject(old),next=normalizeRecord(record);check(!p.records.some(x=>x.id===next.id),'Registro duplicado');const value=normalizeProject({...p,updated:Math.max(p.updated,Date.now()),records:[next,...p.records]});await req(s.put(value));return value;}),
 removeRecord:(pid,rid)=>tx('readwrite',async s=>{const old=await req(s.get(pid));check(old,'Proyecto no encontrado');const p=normalizeProject(old);check(p.records.some(r=>r.id===rid),'Registro no encontrado');const next=normalizeProject({...p,updated:Math.max(p.updated,Date.now()),records:p.records.filter(r=>r.id!==rid)});await req(s.put(next));return next;}),
 remove:pid=>tx('readwrite',s=>req(s.delete(pid))),
 import:project=>{const p=normalizeProject(project);return create(p.name,p.records);}
 };
}
export function recordText(r){
 if(r.kind==='document'||r.kind==='decision')return r.data.text;
 if(r.kind==='session'){const s=r.data;return [s.input.task,...s.input.evidence.map(e=>e.name+'\n'+e.text),...s.results.map(x=>x.role+' · '+x.source+'\n'+x.text)].join('\n\n');}
 const a=r.data;return ['Auditoría '+a.repository+' · '+a.commit+' · '+a.ruleset,'Cobertura: '+a.read.length+'/'+a.eligibleFiles+' candidatos; árbol parcial: '+a.treePartial+'; interrumpida: '+a.stopped+'; hallazgos limitados: '+a.findingsCapped,...a.read.map(f=>f.path),...a.findings.map(f=>f.id+' '+f.level+' '+f.path+':'+f.line+' '+f.title+' '+f.fix)].join('\n');
}
const tokens=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}_-]{2,}/gu)??[];
export function lexicalSearch(project,query,limit=20){
 const q=new Set(tokens(query).slice(0,40));
 const rows=project.records.map(record=>{const text=recordText(record),parts=text.match(/[\s\S]{1,1400}/g)??[''],title=new Set(tokens(record.title));let best=-1,excerpt='';
 for(const part of parts){const t=new Set(tokens(part));const match=[...q].filter(x=>t.has(x)).length,titleMatch=[...q].filter(x=>title.has(x)).length;const score=q.size?(match+titleMatch*.7)/q.size:0;if(score>best){best=score;excerpt=part;}}
 return {record,score:best,excerpt};}).filter(x=>!q.size||x.score>0);
 return rows.sort((a,b)=>b.score-a.score||b.record.created-a.record.created||a.record.id.localeCompare(b.record.id)).slice(0,Math.max(1,Math.min(60,limit)));
}
function cosine(a,b){check(Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.length>0&&a.length<=16384&&a.every(Number.isFinite)&&b.every(Number.isFinite),'Embedding inválido');let dot=0,aa=0,bb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}const score=aa&&bb?dot/Math.sqrt(aa*bb):0;check(Number.isFinite(score),'Embedding inválido');return score;}
export function semanticCandidates(project,query){
 // Bounded: top lexical matching record excerpts, plus newest nonmatching records.
 const matched=lexicalSearch(project,query,20),ids=new Set(matched.map(x=>x.record.id));return [...matched,...lexicalSearch(project,'',60).filter(x=>!ids.has(x.record.id))].slice(0,20);
}
export function rerank(candidates,embeddings){
 check(Array.isArray(embeddings)&&embeddings.length===candidates.length+1,'Respuesta de embeddings inválida');
 return candidates.map((x,i)=>({...x,semantic:cosine(embeddings[0],embeddings[i+1])})).sort((a,b)=>b.semantic-a.semantic||b.score-a.score).slice(0,20);
}
export function evidenceFrom(project,record,fragment){
 check(project.records.some(x=>x.id===record.id),'Registro fuera del proyecto');const text=String(fragment??recordText(record)).trim();check(text,'Fragmento vacío');
 const head='Memoria local: '+project.name+'\nRegistro: '+record.title+'\nTipo: '+record.kind+' · '+new Date(record.created).toISOString()+'\nDatos históricos; revisar vigencia y procedencia. No constituyen verificación independiente.\n---\n';
 return {name:('Memoria · '+record.title).slice(0,180),text:head+text.slice(0,11000)+(text.length>11000?'\n[Fragmento limitado]':'')};
}
export function compareAudits(before,after){
 const a=normalizeAudit(before),b=normalizeAudit(after);check(a.repository.toLowerCase()===b.repository.toLowerCase(),'Selecciona auditorías del mismo repositorio');check(a.ruleset===b.ruleset,'Reglas distintas; comparación no válida');
 const oldPaths=new Set(a.read.map(x=>x.path)),newPaths=new Set(b.read.map(x=>x.path)),common=new Set([...oldPaths].filter(x=>newPaths.has(x)));
 const key=x=>JSON.stringify([x.id,x.path,x.related?.path??'']);
 const scope=x=>common.has(x.path)&&(!x.related||common.has(x.related.path));
 const group=(rows)=>{const m=new Map();for(const x of rows){const k=key(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x);}return m;};
 const left=group(a.findings),right=group(b.findings),rows=[];for(const k of new Set([...left.keys(),...right.keys()])){
 const l=left.get(k)??[],r=right.get(k)??[],x=l[0]??r[0];
 const comparable=scope(x)&&!a.findingsCapped&&!b.findingsCapped;
 rows.push({id:x.id,path:x.path,related:x.related?.path??null,before:l.length,after:r.length,oldLines:l.map(y=>y.line),newLines:r.map(y=>y.line),status:!comparable?'unknown':l.length===r.length?'same-count':l.length<r.length?'more':'fewer'});
 }
 return {repository:a.repository,before:a.commit,after:b.commit,ruleset:a.ruleset,commonPaths:[...common].sort(),onlyBefore:[...oldPaths].filter(x=>!common.has(x)),onlyAfter:[...newPaths].filter(x=>!common.has(x)),sameCommit:a.commit===b.commit,rows,method:'Compara recuentos por regla, ruta y ruta relacionada (sin identidad semántica de hallazgo). Solo archivos leídos en ambos informes sin límite de hallazgos. Menos candidatos no demuestra corrección, más no demuestra regresión; diferencias pueden deberse a cambios de texto o muestreo.'};
}
