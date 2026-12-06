// Bounded lexical audit. Matches are review candidates, never confirmed vulnerabilities.
export const RULESET='swarm-static-1';
export const MAX_FILES=24,MAX_BYTES=1048576,MAX_FINDINGS=200;
const code=/\.(?:[cm]?js|jsx|tsx?|py|ps1|bat|sh|cs|java|go|rs|rb|php|cpp|c|h|gd|lua|vue|svelte|html)$/i;
const js=/\.(?:[cm]?js|jsx|tsx?|vue|svelte|html)$/i;
const py=/\.py$/i;
const config=/\.(?:json|ya?ml|toml|ini|cfg|xml)$/i;
const severity={high:0,medium:1,low:2,info:3};
const rules=[
 ['SEC-001','high','Posible credencial literal','Revisa y rota cualquier secreto real; usa variables de entorno o un almacén seguro. No copies el valor al informe.',/(?:\b(?:api[_-]?key|access[_-]?token|password|client[_-]?secret)\s*[:=]\s*["'][^"'\s]{12,}["']|\b(?:AKIA[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{30,})\b)/i,p=>code.test(p)||config.test(p)],
 ['SEC-002','high','Evaluación dinámica de código','Comprueba si llega entrada externa. Sustituye la evaluación por un parser o una lista de operaciones permitidas.',/\b(?:eval|exec)\s*\(|\bnew\s+Function\s*\(/,p=>js.test(p)||py.test(p)],
 ['SEC-003','medium','HTML dinámico','Comprueba el origen de los datos; usa textContent o una sanitización apropiada si hay datos externos.',/\b(?:innerHTML|outerHTML)\s*=(?!=)|\binsertAdjacentHTML\s*\(|\bdangerouslySetInnerHTML\b/,p=>js.test(p)],
 ['SEC-004','high','Ejecución de shell','Revisa argumentos y procedencia de datos; evita shell y construye argumentos separados cuando sea posible.',/\bshell\s*=\s*True\b|\bos\.system\s*\(/,p=>py.test(p)],
 ['SEC-005','high','Verificación TLS desactivada','No desactives la validación TLS en producción; configura la CA de confianza.',/\bverify\s*=\s*False\b|\b_unverified_context\b|\brejectUnauthorized\s*:\s*false\b/,p=>js.test(p)||py.test(p)],
 ['SEC-006','medium','CORS comodín','Revisa si el endpoint contiene datos sensibles; limita orígenes cuando corresponda.',/Access-Control-Allow-Origin["']?\s*[,=:]\s*["']\*["']/i,p=>code.test(p)||config.test(p)],
 ['SEC-007','medium','Deserialización Python potencialmente insegura','No deserialices objetos de fuentes no confiables; usa formatos de datos seguros.',/\bpickle\.(?:load|loads)\s*\(|\byaml\.unsafe_load\s*\(/,p=>py.test(p)],
 ['CI-001','medium','Workflow con permisos write-all','Aplica mínimo privilegio y permisos específicos para cada job.',/^\s*permissions\s*:\s*write-all\b/,p=>/^\.github\/workflows\/.*\.ya?ml$/i.test(p)],
 ['CI-002','low','Acción referenciada por rama mutable','Valora fijar las acciones externas a un SHA completo y mantenerlas actualizadas.',/^\s*(?:-\s*)?uses\s*:\s*[^.\s][^\s#]*@(?:main|master|develop|latest)\b/i,p=>/^\.github\/workflows\/.*\.ya?ml$/i.test(p)],
 ['QUAL-001','low','Marcador de trabajo pendiente','Revisa si debe resolverse antes de publicar.',/\b(?:TODO|FIXME|HACK|XXX)\b/,p=>code.test(p)],
 ['QUAL-002','medium','Excepción capturada sin tratamiento visible','Comprueba que se registre o maneje el error y que no se oculte un fallo relevante.',/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/,p=>js.test(p)],
 ['QUAL-003','low','Línea de código muy larga','Considera separar responsabilidades y mejorar legibilidad; puede ser código generado.',/^.{501}/,p=>code.test(p)]
];
const label=x=>String(x).replace(/[\r\n\t]/g,' ').slice(0,500);
export function scanFile(path,text){
 if(typeof path!=='string'||typeof text!=='string'||text.length>65536)throw Error('Archivo fuera de límites.');
 const lines=text.split(/\r?\n/),findings=[];
 const add=(id,level,title,fix,line)=>{if(findings.length<MAX_FINDINGS)findings.push({id,level,title,fix,path:label(path),line});};
 for(const [i,line] of lines.entries())for(const [id,level,title,fix,pattern,applies] of rules)if(applies(path)&&pattern.test(line))add(id,level,title,fix,i+1);
 if(/(^|\/)package\.json$/i.test(path)){
  try{const p=JSON.parse(text);if(!p||typeof p!=='object'||Array.isArray(p))throw Error();for(const section of ['dependencies','devDependencies','optionalDependencies','peerDependencies'])for(const [name,v] of Object.entries(p[section]??{}))if(typeof v==='string'&&(/^(?:\*|latest|next|https?:|git(?:\+|:)|github:)/i.test(v)))add('DEP-001','medium','Dependencia con referencia mutable o externa','Revisa el origen y fija versiones reproducibles. Verifica vulnerabilidades con un analizador específico.',1);}
  catch{add('DEP-002','high','package.json no es un objeto JSON válido','Corrige el manifiesto y valida su sintaxis antes de instalar.',1);}
 }else if(/(^|\/)requirements[^/]*\.txt$/i.test(path)){
  for(const [i,line] of lines.entries())if(/^\s*[A-Za-z0-9_.-]+(?:\[[^\]]+\])?\s*(?:#.*)?$/.test(line))add('DEP-003','low','Dependencia Python sin versión explícita','Considera un archivo de bloqueo reproducible; distingue requisitos de biblioteca y despliegue.',i+1);
 }
 return {path:label(path),lines:lines.length,findings,capped:findings.length===MAX_FINDINGS};
}
function normalizedLines(text){return text.split(/\r?\n/).map((s,i)=>({s:s.trim().replace(/\s+/g,' '),line:i+1})).filter(x=>x.s.length>12&&!/^(?:\/\/|#|\/\*|\*|<!--)/.test(x.s));}
function duplicates(files){
 const seen=new Map(),result=[],pairs=new Set();
 for(const f of files){if(!code.test(f.path))continue;const lines=normalizedLines(f.text);
 for(let i=0;i+5<lines.length;i++){const block=lines.slice(i,i+6),key=block.map(x=>x.s).join('\n');if(key.length<150)continue;
 const prev=seen.get(key);
 if(prev&&prev.path!==f.path){const pair=[prev.path,f.path].sort().join('\0');if(!pairs.has(pair)&&result.length<30){pairs.add(pair);result.push({id:'DUP-001',level:'low',title:'Bloque textual similar en otro archivo',path:label(f.path),line:block[0].line,related:{path:label(prev.path),line:prev.line},fix:'Comprueba si el bloque debe compartirse o si la duplicación es intencional.'});}}
 else if(!prev&&seen.size<20000)seen.set(key,{path:f.path,line:block[0].line});
 }}
 return result;
}
function dependencies(files,repo){
 const paths=new Set(repo?.files?.map(x=>x.path)??files.map(f=>f.path)),read=new Set(files.map(x=>x.path)),edges=[];
 for(const f of files){if(!js.test(f.path))continue;const lines=f.text.split(/\r?\n/);for(const [i,line] of lines.entries()){
  const regex=/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)["'](\.{1,2}\/[^"'\r\n]+)["']/g;
  for(const m of line.matchAll(regex)){const spec=m[1],parts=f.path.split('/').slice(0,-1);let outside=false;for(const p of spec.split('/')){if(p==='.'||!p)continue;if(p==='..'){if(!parts.length){outside=true;break;}parts.pop();}else parts.push(p);}
   const base=parts.join('/'),candidates=[base,...['.js','.mjs','.cjs','.ts','.tsx','.jsx','.json','/index.js','/index.ts','/index.mjs'].map(x=>base+x)];const target=outside?null:candidates.find(x=>paths.has(x));
   if(edges.length<500)edges.push({from:label(f.path),line:i+1,to:label(target??spec),status:target?(read.has(target)?'read':'listed'):'not-listed'});
  }
 }}
 return edges;
}
export function auditSelection(repo,files,attempted=[],errors=[],stopped=false){
 const results=files.map(f=>scanFile(f.path,f.text)),all=results.flatMap(r=>r.findings).concat(duplicates(files));
 all.sort((a,b)=>severity[a.level]-severity[b.level]||a.path.localeCompare(b.path)||a.line-b.line||a.id.localeCompare(b.id));
 const edges=dependencies(files,repo);
 return {format:'swarm-code-audit-v1',ruleset:RULESET,repository:repo.full,commit:repo.commit,branch:repo.branch,treePartial:repo.truncated,totalBlobs:repo.total,eligibleFiles:repo.files.length,attempted:attempted.map(label),read:results.map((r,i)=>({path:r.path,lines:r.lines,bytes:files[i].size})),errors:errors.map(e=>({path:label(e.path),message:label(e.message)})),stopped,findings:all.slice(0,MAX_FINDINGS),findingsCapped:all.length>MAX_FINDINGS||results.some(r=>r.capped),dependencies:edges,dependencyCapReached:edges.length===500,limits:{files:MAX_FILES,bytes:MAX_BYTES},method:'Reglas léxicas, manifiestos JSON, referencias relativas JS y coincidencias textuales de seis líneas normalizadas. No es análisis AST, de flujo de datos, CVE ni ejecución de pruebas. Posibles falsos positivos y negativos; gravedad orientativa. No se incluyen valores de secretos ni código fuente en los hallazgos.'};
}
export function selectBatch(repo,limit=12){
 if(!Number.isInteger(limit)||limit<1||limit>MAX_FILES)throw Error('Límite inválido.');
 const candidates=repo.files.filter(f=>code.test(f.path)||config.test(f.path)||/(^|\/)(?:requirements[^/]*\.txt|Dockerfile|Makefile)$/i.test(f.path));const picked=[];let bytes=0;
 for(const f of candidates){if(picked.length>=limit)break;if(bytes+f.size>MAX_BYTES)continue;picked.push(f);bytes+=f.size;}
 return picked;
}
export async function auditBatch(repo,selection,read,{onProgress=()=>{},isStopped=()=>false}={}){
 if(!Array.isArray(selection)||selection.length<1||selection.length>MAX_FILES||new Set(selection.map(x=>x.path)).size!==selection.length||selection.some(f=>!repo.files.some(x=>x.path===f.path&&x.sha===f.sha&&x.size===f.size))||selection.reduce((n,f)=>n+f.size,0)>MAX_BYTES)throw Error('Selección de auditoría inválida.');
 const files=[],attempted=[],errors=[];let stopped=false;
 for(const f of selection){if(isStopped()){stopped=true;break;}attempted.push(f.path);onProgress({attempted:attempted.length,total:selection.length,path:f.path});try{const text=await read(repo,f);files.push({path:f.path,text,size:f.size});}catch(e){errors.push({path:f.path,message:String(e.message||e)});stopped=true;break;}}
 return auditSelection(repo,files,attempted,errors,stopped);
}
const md=s=>label(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/([\\|*_\[\]#\x60])/g,'\\$1');
export function auditMarkdown(r){
 return ['# SWARM-404 — Auditoría estática','Repositorio: '+md(r.repository)+' · commit '+md(r.commit),'Cobertura: '+r.read.length+' de '+r.eligibleFiles+' candidatos ('+r.totalBlobs+' blobs visibles). Árbol parcial: '+(r.treePartial?'sí':'no')+'. Intentados: '+r.attempted.length+'; errores: '+r.errors.length+'; interrumpido: '+(r.stopped?'sí':'no')+'.','## Método y límites',r.method,r.findingsCapped?'Hallazgos limitados a '+MAX_FINDINGS+'.':'','## Archivos leídos',...r.read.map(x=>'- '+md(x.path)+' · '+x.lines+' líneas · '+x.bytes+' bytes'),'## Plan de corrección para Codex','Trabaja sobre el commit indicado. Verifica cada candidato en contexto antes de editar; no ejecutes código no confiable ni publiques cambios automáticamente.',...r.findings.map(x=>'- ['+x.level.toUpperCase()+'] '+md(x.path)+':'+x.line+' · '+x.id+' · '+md(x.title)+'. '+md(x.fix)+(x.related?' Relacionado: '+md(x.related.path)+':'+x.related.line+'.':'')),'## Referencias relativas JS (heurística)',...r.dependencies.map(x=>'- '+md(x.from)+':'+x.line+' → '+md(x.to)+' ('+x.status+')'),'## Lecturas fallidas',...r.errors.map(x=>'- '+md(x.path)+': '+md(x.message)),'No hay certificación de seguridad ni de calidad. Los archivos no leídos siguen fuera del alcance.'].filter(Boolean).join('\n\n');
}
export function auditEvidence(r){
 const header='Auditoría léxica '+r.ruleset+' · '+r.repository+' · '+r.commit+'\nCobertura: '+r.read.length+'/'+r.eligibleFiles+' candidatos; errores: '+r.errors.length+'; árbol parcial: '+r.treePartial+'; hallazgos retenidos: '+r.findings.length+'; límite alcanzado: '+r.findingsCapped+'.\n'+r.method+'\n';
 let text=header,omitted=0;for(const x of r.findings){const line=x.level+' '+x.id+' '+label(x.path)+':'+x.line+' '+x.title+'\n';if(text.length+line.length>11500){omitted++;continue;}text+=line;}
 return {name:'Auditoría estática · '+r.repository.slice(0,145),text:text+'Candidatos omitidos en este resumen: '+omitted+'. Consulta el informe completo.'};
}
