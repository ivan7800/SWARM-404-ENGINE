// Real parser checks, bounded report ingestion and clear provenance. No code execution.
export const MAX_SOURCE=65536,MAX_REPORT=524288,MAX_ITEMS=200;
const enc=new TextEncoder();
const ensure=(ok,msg='Datos inválidos')=>{if(!ok)throw Error(msg);};
const clean=(s,max=500)=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,max);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const safeInt=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
export async function digest(text){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(text))),v=>v.toString(16).padStart(2,'0')).join('');}
function bounded(text,max){ensure(typeof text==='string'&&enc.encode(text).length<=max,'Archivo demasiado grande');}
export function localCheck(text,kind){
 bounded(text,MAX_SOURCE);
 if(kind==='json'){
  try{JSON.parse(text);return {status:'pass',tool:'JSON.parse',message:'Sintaxis JSON aceptada; no valida esquema ni claves duplicadas.'};}
  catch{return {status:'fail',tool:'JSON.parse',message:'Sintaxis JSON rechazada.'};}
 }
 throw Error('Comprobación web no admitida');
}
export function lockCheck(manifest,lock){
 bounded(manifest,MAX_SOURCE);bounded(lock,MAX_SOURCE);
 let p,l;try{p=JSON.parse(manifest);l=JSON.parse(lock);}catch{return {status:'fail',tool:'npm manifest/lock consistency',message:'JSON inválido en manifiesto o lockfile.'};}
 if(!obj(p)||!obj(l)||![2,3].includes(l.lockfileVersion)||!obj(l.packages)||!obj(l.packages['']))return {status:'unsupported',tool:'npm manifest/lock consistency',message:'Requiere package-lock v2/v3 con packages[""].'};
 const root=l.packages[''],differences=[];
 for(const field of ['dependencies','devDependencies','optionalDependencies','peerDependencies']){
  const a=p[field]??{},b=root[field]??{};
  if(!obj(a)||!obj(b)||[...Object.values(a),...Object.values(b)].some(v=>typeof v!=='string'))return {status:'fail',tool:'npm manifest/lock consistency',message:'Declaraciones de dependencias no válidas.'};
  for(const name of new Set([...Object.keys(a),...Object.keys(b)]))if(a[name]!==b[name]||Object.hasOwn(a,name)!==Object.hasOwn(b,name))differences.push(field+' · '+clean(name,180));
 }
 return {status:differences.length?'fail':'pass',tool:'npm manifest/lock consistency',message:differences.length?'Declaraciones de raíz diferentes ('+differences.length+').':'Declaraciones de raíz coinciden. No valida resolución, instalación, integridad ni CVE.',details:differences.slice(0,MAX_ITEMS),capped:differences.length>MAX_ITEMS};
}
export function parseSarif(text){
 bounded(text,MAX_REPORT);const raw=JSON.parse(text);
 ensure(raw?.version==='2.1.0'&&Array.isArray(raw.runs)&&raw.runs.length<=40,'SARIF 2.1.0 no válido o fuera de límites');
 let total=0;const items=[],levels={error:0,warning:0,note:0,none:0,unknown:0},tools=[];
 for(const run of raw.runs){
  ensure(obj(run)&&obj(run.tool?.driver)&&typeof run.tool.driver.name==='string'&&Array.isArray(run.results??[]),'Run SARIF inválido');
  const tool=clean(run.tool.driver.name,120);tools.push(tool);
  for(const x of run.results??[]){
   ensure(obj(x),'Resultado SARIF inválido');total++;ensure(total<=20000,'Demasiados resultados SARIF');
   const level=Object.hasOwn(levels,x.level)?x.level:'unknown';levels[level]++;
   const loc=x.locations?.[0]?.physicalLocation;const line=loc?.region?.startLine;
   if(items.length<MAX_ITEMS)items.push({tool,rule:clean(x.ruleId,120),level,path:clean(loc?.artifactLocation?.uri,500),line:safeInt(line)&&line>0?line:null});
  }
 }
 return {kind:'sarif',tools:[...new Set(tools)],total,levels,items,capped:total>MAX_ITEMS,message:'Resultados declarados por el informe; no se ha ejecutado ni autenticado el analizador. No se incluyen mensajes originales.'};
}
export function parseJUnit(text,Parser=globalThis.DOMParser){
 bounded(text,MAX_REPORT);ensure(!/<!DOCTYPE|<!ENTITY/i.test(text),'DTD y entidades externas no admitidas');ensure(Parser,'Parser XML no disponible');
 const doc=new Parser().parseFromString(text,'application/xml');
 ensure(!doc.querySelector('parsererror')&&['testsuite','testsuites'].includes(doc.documentElement?.localName),'JUnit XML no válido');
 const cases=[...doc.getElementsByTagNameNS('*','testcase')];ensure(cases.length<=20000,'Demasiados casos JUnit');
 const counts={passed:0,failed:0,errors:0,skipped:0},items=[];
 for(const c of cases){const children=[...c.children].map(x=>x.localName);const state=children.includes('error')?'errors':children.includes('failure')?'failed':children.includes('skipped')?'skipped':'passed';counts[state]++;if(state!=='passed'&&items.length<MAX_ITEMS)items.push({name:clean(c.getAttribute('name'),180),className:clean(c.getAttribute('classname'),180),state});}
 return {kind:'junit',total:cases.length,counts,items,capped:counts.failed+counts.errors+counts.skipped>MAX_ITEMS,message:cases.length?'Recuento de elementos testcase del XML importado, no ejecución ni autenticación de pruebas.':'No se localizaron elementos testcase; no se infiere aprobación.'};
}
export function checkedRemote(raw){
 ensure(obj(raw)&&['pass','fail','unsupported','error'].includes(raw.status)&&typeof raw.tool==='string'&&typeof raw.message==='string','Respuesta de verificación inválida');
 return {status:raw.status,tool:clean(raw.tool,160),message:clean(raw.message,500),...(safeInt(raw.line)&&raw.line>0?{line:raw.line}:{})};
}
export async function recordCheck(source,kind,text,result,extra={}){
 bounded(text,MAX_SOURCE);return {format:'swarm-verification-v1',type:'parser-check',source:clean(source,500),kind,sha256:await digest(text),...extra,result};
}
export async function recordImport(name,text,result,commit=''){
 bounded(text,MAX_REPORT);ensure(!commit||/^[a-f0-9]{40}$/i.test(commit),'Commit declarado inválido');
 return {format:'swarm-verification-v1',type:'external-report',source:clean(name,500),sha256:await digest(text),declaredCommit:commit||null,result};
}
export function verificationEvidence(records){
 const lines=['Verificaciones técnicas SWARM-404. El hash identifica el texto UTF-8 procesado, no autentica origen. Las comprobaciones de parser se limitan al contenido seleccionado; los informes importados son declaraciones externas, no pruebas ejecutadas por SWARM.'];
 for(const r of records){const v=r.result;lines.push(r.type==='parser-check'?'PARSER · '+r.source+' · '+r.kind+' · '+v.tool+' · '+v.status+(v.line?' · línea '+v.line:'')+' · '+v.message+' · SHA256 '+r.sha256+(r.commit?' · commit '+r.commit:'')+(r.lockSha256?' · lock SHA256 '+r.lockSha256:''):'INFORME DECLARADO · '+r.source+' · '+v.kind+' · '+v.total+' resultados · '+JSON.stringify(v.counts??v.levels)+' · SHA256 '+r.sha256+' · commit declarado '+(r.declaredCommit??'no aportado'));}
 const text=lines.join('\n');return {name:'Verificaciones técnicas · '+records.length,text:text.slice(0,11000)+(text.length>11000?'\n[Resumen limitado]':'')};
}
