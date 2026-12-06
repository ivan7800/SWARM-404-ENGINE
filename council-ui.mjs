import {workflowSpec,workflowSteps,workflowManifest} from './workflows.mjs';
import {MAX_SOURCE,MAX_REPORT,digest,localCheck,lockCheck,parseSarif,parseJUnit,checkedRemote,recordCheck,recordImport,verificationEvidence} from './verification.mjs';
import {readRequestFile,makeHandoff,MAX_PACKET} from './ecosystem-bridge.mjs';
import {openMemoryStore,makeRecord,exportMemory,readMemory,lexicalSearch,semanticCandidates,rerank,evidenceFrom,compareAudits} from './intelligence-memory.mjs';
import {selectBatch,auditBatch,auditMarkdown,auditEvidence} from './code-audit.mjs';
import {inspectRepo,readBlob,excerpt,inventoryEvidence} from './repo-audit.mjs';
import {webEdition,localKey,configureWeb} from './web-runtime.mjs';
import {MODES,ROLES,MAX_EVIDENCE,MAX_OUTPUT,validateInput,promptFor,manualPrompt,report,normalizeSession,normalizeUsage} from './council.mjs';
const $=id=>document.getElementById(id),el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
let evidence=[],session=null,busy=false,running=false,stop=false,repoData=null,repoPreview=null;
let memoryStore=null,memoryProject=null,memoryRows=[],memorySelected=null,memoryComparison=null;
let bridgeRequest=null;
let verificationRecords=[],verifySource=null,verifyLock=null;
let auditResult=null,auditing=false,auditStopped=false;
let gatewayModels=[],gatewayRemaining=null,gatewayToken='',assignments=new Map();const providerLabels={ollama:'Ollama',openai:'OpenAI',anthropic:'Claude',gemini:'Gemini'};
const key=localKey('swarm404-intelligence-library-v1');
const status=t=>$('status').textContent=t;
const examples={systems:['Incidencia Outlook','Diagnostica la lentitud al abrir archivos PST en Outlook New. Analiza las evidencias, propone comprobaciones no destructivas y alternativas permitidas por política.'],code:['Revisión de código','Audita el código adjunto: errores reproducibles, seguridad, arquitectura, pruebas y prioridades. No afirmes ejecutar pruebas.'],games:['Auditoría de videojuego','Evalúa el diseño y los fragmentos de código adjuntos: jugabilidad, estabilidad, rendimiento, accesibilidad y criterios para publicar.'],writing:['Revisión narrativa','Analiza los fragmentos de manuscrito adjuntos: continuidad, motivación, ritmo, atmósfera y cambios concretos.'],general:['Decisión técnica','Compara las opciones descritas y propone un plan con riesgos, costes, evidencia pendiente y criterios de decisión.']};
for(const role of ROLES.slice(0,3)){const l=el('label',undefined,'role'),c=el('input');c.type='checkbox';c.checked=true;c.value=role.id;l.append(c,document.createTextNode(role.name));$('roleChoices').append(l);}
function input(){return {title:$('title').value,task:$('task').value,mode:$('mode').value,evidence,roles:[...$('roleChoices').querySelectorAll('input:checked')].map(x=>x.value)};}
function loadLibrary(){try{const data=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(data))return [];return data.slice(0,12).filter(x=>typeof x.id==='string'&&typeof x.name==='string');}catch{return [];}}
function library(){const list=loadLibrary(),s=$('library');s.replaceChildren(...list.map(x=>new Option(x.name,x.id)));$('open').disabled=busy||!list.length;$('delete').disabled=busy||!list.length;}
function renderEvidence(){const list=$('evidenceList');list.replaceChildren();evidence.forEach((e,i)=>{const row=el('div',undefined,'entry'),b=el('button','Quitar');b.disabled=!!session||busy;b.onclick=()=>{evidence.splice(i,1);renderEvidence();renderWorkflow();};row.append(el('span','E'+(i+1)+' · '+e.name+' · '+e.text.length+' caracteres'),b);list.append(row);});$('evidenceCount').textContent=evidence.length+'/12 · '+evidence.reduce((n,e)=>n+e.text.length,0)+'/'+MAX_EVIDENCE+' caracteres';}
function appendEvidence(name,text){if(evidence.length>=12||!name.trim()||name.length>180||!text.trim()||evidence.reduce((n,e)=>n+e.text.length,0)+text.length>MAX_EVIDENCE)throw Error('Evidencia vacía o límite alcanzado (12 archivos / 16.000 caracteres).');evidence.push({name,text});renderEvidence();renderWorkflow();}
function setInput(v){$('title').value=v.title;$('task').value=v.task;$('mode').value=v.mode;evidence=v.evidence.map(e=>({...e}));for(const c of $('roleChoices').querySelectorAll('input'))c.checked=v.roles.includes(c.value);$('modeDesc').textContent=MODES[v.mode];renderEvidence();}
function render(){
 const frozen=!!session||busy,complete=session&&session.results.length===session.input.roles.length,role=session?.input.roles[session.results.length],ollama=$('provider').value==='ollama',gateway=$('provider').value==='gateway',automatic=ollama||gateway;
 for(const id of ['title','task','mode','example','addEvidence','evidenceName','evidenceText','files'])$(id).disabled=frozen;
 for(const c of $('roleChoices').querySelectorAll('input'))c.disabled=frozen;
 $('provider').disabled=busy;$('model').disabled=busy;$('detect').disabled=busy||webEdition;$('ollamaPanel').hidden=!ollama;
 $('start').disabled=frozen;$('run').disabled=busy||!session||complete||!automatic||webEdition||(ollama&&!$('model').value)||(gateway&&!gatewayReady());
 $('stop').disabled=!running||stop;$('reset').disabled=busy;$('manual').hidden=!session||complete||automatic;
 for(const id of ['save','markdown','json'])$(id).disabled=!session||busy;
 $('import').disabled=busy;$('accept').disabled=busy||!role||automatic;$('copy').disabled=busy;
 $('engineHint').textContent=webEdition?'Edición web: prepara y registra respuestas manuales. La ejecución automática necesita Desktop.' :gateway?'Cada especialista utiliza su modelo asignado. Los datos pueden pasar entre proveedores.':ollama?'Ejecución secuencial real con el modelo instalado.':'Modo manual: copia el prompt y pega la respuesta. No se llama a ningún modelo automáticamente.';
 $('steps').replaceChildren();$('results').replaceChildren();
 if(session){for(const [i,id] of session.input.roles.entries()){const done=i<session.results.length,current=i===session.results.length,step=el('div',undefined,'step');step.dataset.state=done?'done':current?'active':'pending';step.append(el('strong',ROLES.find(r=>r.id===id).name),el('span',done?'Completado':current?(busy?'Procesando…':'Siguiente'):'Pendiente'));$('steps').append(step);}
 for(const r of session.results){const card=el('article',undefined,'result');card.append(el('h3',ROLES.find(x=>x.id===r.role).name),el('small',r.source),el('pre',r.text));if(r.usage)card.append(el('small',usageText(r.usage)));$('results').append(card);}
 if(role&&!automatic){$('manualTitle').textContent=ROLES.find(r=>r.id===role).name;$('prompt').value=manualPrompt(promptFor(session.input,role,session.results));}
 }
 renderEvidence();library();renderRepoControls();renderGateway();renderUsage();renderAuditControls();renderMemoryControls();renderBridgeControls();renderVerificationControls();renderWorkflow();
}
async function request(path,body,timeout=140000,token=''){if(webEdition)throw Error('Disponible solo en Desktop');const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);try{const r=await fetch(path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:controller.signal,cache:'no-store'});const d=await r.json();if(!r.ok){const e=Error(d.error||'Error HTTP '+r.status);e.cloudRemaining=d.cloudRemaining;throw e;}return d;}finally{clearTimeout(timer);}}
function renderBridgeControls(){
 $('bridgeImport').disabled=busy||!!session;
 $('bridgeDetach').disabled=busy||!!session||!bridgeRequest;
 $('bridgeExport').disabled=busy||!auditResult;
 $('bridgeNote').disabled=busy;
 if(bridgeRequest)$('repoUrl').disabled=true;
 $('bridgeInfo').textContent=bridgeRequest?'Solicitud de '+bridgeRequest.project+' · '+bridgeRequest.repository+' · '+bridgeRequest.commit:'Sin solicitud vinculada.';
}
function clearBridge(){bridgeRequest=null;$('bridgeNote').value='';$('bridgeStatus').textContent='';renderBridgeControls();}
function clearRepository(){repoData=null;clearAudit();clearPreview();$('repoDetails').hidden=true;repoStatus('');}
$('bridgeImport').onchange=async()=>{const file=$('bridgeImport').files[0];if(!file||busy||session)return;busy=true;render();try{
 if(file.size>MAX_PACKET)throw Error('Paquete demasiado grande');const q=readRequestFile(await file.text());
 if((evidence.length||$('task').value.trim()||$('title').value.trim()||repoData)&&!confirm('¿Sustituir el borrador y sus evidencias? Exporta antes lo que quieras conservar.'))return;
 clearRepository();resetVerification();evidence=[];bridgeRequest=q;$('bridgeNote').value='';$('title').value=('Revisión '+q.project).slice(0,100);$('task').value=q.goal;$('mode').value='games';$('mode').onchange();$('repoUrl').value='https://github.com/'+q.repository;
 $('bridgeStatus').textContent='Solicitud importada. Pulsa Examinar repositorio para leer el commit solicitado; no se ha consultado GitHub todavía.';
 }catch(e){$('bridgeStatus').textContent=e.message;}finally{$('bridgeImport').value='';busy=false;render();}};
$('bridgeDetach').onclick=()=>{if(busy||session||!bridgeRequest)return;if(!confirm('¿Desvincular el commit y limpiar el inventario actual? Se conservan las evidencias históricas ya añadidas.'))return;clearBridge();clearRepository();render();$('bridgeStatus').textContent='Solicitud desvinculada.';};
$('bridgeExport').onclick=()=>{if(busy||!auditResult)return;try{const packet=makeHandoff(auditResult,{request:bridgeRequest,conclusion:$('bridgeNote').value});if(!confirm('¿Exportar candidatos y nota revisada? No incluye código fuente, pero comprueba que la nota y rutas no contengan información sensible.'))return;download(JSON.stringify(packet,null,2),'application/json','swarm-game-studio-handoff.json');$('bridgeStatus').textContent='Paquete para Game Studio exportado.';}catch(e){$('bridgeStatus').textContent=e.message;}};
function verifyStatus(t){$('verifyStatus').textContent=t;}
function renderVerificationControls(){
 const frozen=!!session||busy,kind=$('verifyKind').value;
 for(const id of ['verifyKind','verifyFile','verifyLock','verifyReportKind','verifyCommit','verifyReportFile'])$(id).disabled=frozen;
 $('verifyRepo').disabled=frozen||!repoPreview||!repoData;
 $('verifyRun').disabled=frozen||!verifySource||verificationRecords.length>=20||(kind==='lock'&&!verifyLock)||(webEdition&&!['json','lock'].includes(kind));
 $('verifyLockBox').hidden=kind!=='lock';
 $('verifyAttach').disabled=frozen||!verificationRecords.length;
 $('verifyExport').disabled=busy||!verificationRecords.length;
 $('verifyClear').disabled=busy||!verificationRecords.length;
 $('verifySource').textContent=verifySource?verifySource.name+(verifySource.commit?' · commit '+verifySource.commit:''):'Sin archivo seleccionado.';
 $('verifyLockName').textContent=verifyLock?.name??'Sin lockfile.';
}
function drawVerification(){
 const root=$('verifyResults');root.replaceChildren();
 for(const r of verificationRecords){const card=el('article',undefined,'audit-finding'),v=r.result;
 const parser=r.type==='parser-check';card.dataset.level=parser&&v.status==='fail'?'high':'low';
 card.append(el('h4',parser?({pass:'PARSER · Aceptado',fail:'PARSER · Rechazado',unsupported:'PARSER · No compatible',error:'PARSER · No completado'}[v.status]):'INFORME EXTERNO · Declarado'),el('p',r.source+' · '+(parser?v.tool:v.kind),'muted'),el('p',v.message),el('small','SHA-256 texto: '+r.sha256));
 if(v.line)card.append(el('p','Línea '+v.line));if(r.commit)card.append(el('p','Commit '+r.commit));if(r.lockSha256)card.append(el('p','Lock SHA-256 '+r.lockSha256));if(r.declaredCommit)card.append(el('p','Commit declarado (no autenticado): '+r.declaredCommit));
 if(v.details?.length)card.append(el('p',v.details.slice(0,20).join(' · ')+(v.details.length>20?' · consulta JSON':'')));
 if(!parser)card.append(el('p',JSON.stringify(v.counts??v.levels)+' · total '+v.total+(v.capped?' · detalle limitado':'')));
 root.append(card);
 }
 renderVerificationControls();renderWorkflow();
}
function resetVerification(){verificationRecords=[];verifySource=null;verifyLock=null;$('verifyCommit').value='';verifyStatus('');drawVerification();}
async function readVerifyFile(f,max){if(!f||f.size>max)throw Error('Archivo demasiado grande o no seleccionado');return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await f.arrayBuffer());}
async function loadVerifyFile(id,assign){
 const f=$(id).files[0];if(!f||busy||session)return;busy=true;render();
 try{const source=await readVerifyFile(f,MAX_SOURCE);assign({name:f.name,text:source});verifyStatus('Archivo cargado; todavía no se ha verificado.');}
 catch(e){assign(null);verifyStatus(e.message);}finally{$(id).value='';busy=false;render();}
}
$('verifyFile').onchange=()=>loadVerifyFile('verifyFile',v=>verifySource=v);
$('verifyLock').onchange=()=>loadVerifyFile('verifyLock',v=>verifyLock=v);
$('verifyKind').onchange=renderVerificationControls;
$('verifyRepo').onclick=()=>{if(busy||session||!repoPreview||!repoData)return;verifySource={name:repoData.full+'/'+repoPreview.entry.path,text:repoPreview.text,commit:repoData.commit,blob:repoPreview.entry.sha};verifyStatus('Archivo completo del inventario seleccionado.');renderVerificationControls();};
$('verifyRun').onclick=async()=>{if(busy||session||!verifySource||verificationRecords.length>=20)return;const kind=$('verifyKind').value,source=verifySource;
 if(webEdition&&!['json','lock'].includes(kind)){verifyStatus('Este parser requiere Desktop.');return;}
 busy=true;render();try{let v,extra={...(source.commit?{commit:source.commit,blob:source.blob}:{})};
 if(kind==='json')v=localCheck(source.text,kind);
 else if(kind==='lock'){if(!verifyLock)throw Error('Selecciona el lockfile');v=lockCheck(source.text,verifyLock.text);extra={...extra,lockSource:verifyLock.name,lockSha256:await digest(verifyLock.text)};}
 else{if(!confirm('¿Enviar este texto al comprobador local de sintaxis? No se ejecutará ni se enviará a una IA.'))return;v=checkedRemote(await request('/api/verify',{kind,source:source.text},15000));}
 verificationRecords.push(await recordCheck(source.name,kind,source.text,v,extra));drawVerification();verifyStatus('Comprobación registrada: '+v.status+'.');
 }catch(e){verifyStatus(e.message);}finally{busy=false;render();}
};
$('verifyReportFile').onchange=async()=>{const f=$('verifyReportFile').files[0];if(!f||busy||session)return;busy=true;render();try{
 if(verificationRecords.length>=20)throw Error('Límite de 20 registros; exporta antes de limpiar.');
 const text=await readVerifyFile(f,MAX_REPORT),kind=$('verifyReportKind').value,v=kind==='junit'?parseJUnit(text):parseSarif(text);
 verificationRecords.push(await recordImport(f.name,text,v,$('verifyCommit').value.trim()));drawVerification();verifyStatus('Informe declarado importado, sin autenticar.');
 }catch(e){verifyStatus(e.message);}finally{$('verifyReportFile').value='';busy=false;render();}
};
$('verifyAttach').onclick=()=>{if(busy||session||!verificationRecords.length)return;try{const e=verificationEvidence(verificationRecords);appendEvidence(e.name,e.text);verifyStatus('Resumen añadido a evidencias.');}catch(e){verifyStatus(e.message);}};
$('verifyExport').onclick=()=>{if(!busy&&verificationRecords.length)download(JSON.stringify({format:'swarm-verification-bundle-v1',records:verificationRecords},null,2),'application/json','swarm-verification.json');};
$('verifyClear').onclick=()=>{if(!busy&&confirm('¿Limpiar comprobaciones? Conserva antes un informe si lo necesitas.'))resetVerification();};
if(webEdition)for(const option of $('verifyKind').options)if(!['json','lock'].includes(option.value))option.disabled=true;
function wfState(){
 return {defined:!!$('title').value.trim()&&!!$('task').value.trim(),inventory:!!repoData,audit:!!auditResult,auditPartial:!!auditResult&&(auditResult.stopped||auditResult.errors.length>0||auditResult.treePartial||auditResult.findingsCapped||auditResult.read.length<auditResult.eligibleFiles),evidence:evidence.length,verifications:verificationRecords.length,teamStarted:!!session,teamComplete:!!session&&session.results.length===session.input.roles.length,completedRoles:session?.results.length??0,repository:repoData?.full,commit:repoData?.commit};
}
function renderWorkflow(){
 const kind=$('wfKind').value,spec=workflowSpec(kind),state=wfState();
 $('wfKind').disabled=busy||!!session;$('wfApply').disabled=busy||!!session;$('wfRun').disabled=busy||!!session||!spec.repository||!$('repoUrl').value.trim();$('wfExport').disabled=busy;
 const labels={ready:'Disponible',partial:'Parcial',pending:'Pendiente',optional:'Opcional',manual:'Revisión manual'};
 $('wfSteps').replaceChildren(...workflowSteps(kind,state).map(x=>{const box=el('div',undefined,'step');box.dataset.state=x.state==='ready'?'done':x.state==='partial'?'active':'pending';box.append(el('strong',x.label),el('small',labels[x.state]));return box;}));
}
for(const id of ['wfKind','title','task'])$(id).addEventListener('input',renderWorkflow);
$('repoUrl').addEventListener('input',()=>{if(!busy&&!session&&repoData){clearRepository();repoStatus('URL modificada. Examina el nuevo repositorio; las evidencias históricas se conservan.');}render();});
$('wfApply').onclick=()=>{if(busy||session)return;const spec=workflowSpec($('wfKind').value);if(($('title').value.trim()||$('task').value.trim())&&!confirm('¿Sustituir título y objetivo? Las evidencias se conservan.'))return;$('title').value=spec.title;$('task').value=spec.goal;$('mode').value=spec.mode;$('mode').onchange();$('wfStatus').textContent='Objetivo preparado. Revisa y adapta la tarea.';renderWorkflow();};
$('wfRun').onclick=async()=>{
 if(busy||session||!workflowSpec($('wfKind').value).repository)return;
 const url=$('repoUrl').value.trim();
 if(!url||!confirm('¿Consultar GitHub y auditar un lote prioritario de hasta '+$('auditLimit').value+' archivos? No se enviará información a IA ni se ejecutará código.'))return;
 $('wfStatus').textContent='Consultando inventario…';
 await inspectCurrentRepo();
 if(!repoData){$('wfStatus').textContent='No se pudo leer el inventario; consulta el error de GitHub.';return;}
 $('wfStatus').textContent='Auditando el commit fijado…';
 await runCurrentAudit(true);
 if(!auditResult){$('wfStatus').textContent='No se obtuvo una auditoría; consulta el módulo de auditoría.';return;}
 $('wfStatus').textContent='Auditoría disponible. Revisa los hallazgos antes de añadir evidencias al equipo.';
 renderWorkflow();
};
$('wfExport').onclick=()=>{if(!busy)download(JSON.stringify(workflowManifest($('wfKind').value,wfState()),null,2),'application/json','swarm-workflow-status.json');};
function repoStatus(t){$('repoStatus').textContent=t;}
function renderRepoControls(){
 const frozen=!!session||busy;
 for(const id of ['repoUrl','repoInspect','repoFilter','repoFile','repoFirst','repoLast'])$(id).disabled=frozen;
 $('repoInventory').disabled=frozen||!repoData;
 $('repoRead').disabled=frozen||!repoData||!$('repoFile').value;
 $('repoAdd').disabled=frozen||!repoPreview||repoPreview.entry.path!==$('repoFile').value;
}
function clearPreview(){repoPreview=null;$('repoPreviewBox').hidden=true;$('repoPreview').textContent='';renderRepoControls();}
function renderRepoFiles(){
 const q=$('repoFilter').value.toLowerCase(),matched=repoData?.files.filter(f=>f.path.toLowerCase().includes(q))??[],select=$('repoFile'),previous=select.value;
 select.replaceChildren(...matched.slice(0,200).map(f=>new Option(f.path+' · '+f.size+' B',f.path)));
 if(matched.slice(0,200).some(f=>f.path===previous))select.value=previous;else if(matched.length)select.selectedIndex=0;
 $('repoFileCount').textContent=matched.length+' coincidencias · hasta 200 visibles; utiliza el filtro.';
 if(repoPreview&&repoPreview.entry.path!==select.value)clearPreview();renderRepoControls();
}
$('repoFilter').oninput=renderRepoFiles;
$('repoFile').onchange=clearPreview;
async function inspectCurrentRepo(){
 if(busy||session)return;busy=true;repoData=null;clearAudit();clearPreview();$('repoDetails').hidden=true;render();repoStatus('Consultando inventario público de GitHub…');
 try{repoData=await inspectRepo($('repoUrl').value,fetch,bridgeRequest?.commit??null);$('repoSummary').textContent=repoData.full+' · '+repoData.branch+' · commit '+repoData.commit+' · '+repoData.total+' blobs visibles · '+repoData.files.length+' archivos candidatos'+(repoData.truncated?' · ÁRBOL PARCIAL':'');$('repoChecks').replaceChildren(...repoData.observations.map(t=>el('li',t)));$('repoFilter').value='';$('repoDetails').hidden=false;renderRepoFiles();repoStatus('Inventario leído. Selecciona archivos; aún no se ha enviado nada a una IA.');}catch(e){repoStatus('No se pudo examinar: '+e.message);}finally{busy=false;render();}
}
$('repoInspect').onclick=inspectCurrentRepo;
$('repoRead').onclick=async()=>{
 if(busy||session||!repoData)return;const entry=repoData.files.find(f=>f.path===$('repoFile').value);if(!entry)return;
 busy=true;clearPreview();render();repoStatus('Leyendo blob fijado al commit…');
 try{const text=await readBlob(repoData,entry);const lines=text.split(/\r?\n/);repoPreview={entry,text};$('repoSource').textContent=entry.path+' · '+lines.length+' líneas · '+repoData.commit;$('repoFirst').max=lines.length;$('repoLast').max=lines.length;$('repoFirst').value=1;$('repoLast').value=Math.min(80,lines.length);$('repoPreviewBox').hidden=false;drawExcerpt();repoStatus('Archivo leído. Revisa el rango antes de añadirlo.');}catch(e){repoStatus('No se pudo leer: '+e.message);}finally{busy=false;render();}
};
function renderAuditControls(){
 const frozen=!!session||busy;
 $('auditLimit').disabled=frozen;$('auditRun').disabled=frozen||!repoData;$('auditStop').disabled=!auditing||auditStopped;
 $('auditEvidence').disabled=frozen||!auditResult;$('auditMD').disabled=busy||!auditResult;$('auditJSON').disabled=busy||!auditResult;
}
function clearAudit(){auditResult=null;$('auditOutput').hidden=true;$('auditStatus').textContent='';$('auditFindings').replaceChildren();renderAuditControls();}
function drawAudit(){
 const r=auditResult;if(!r)return;
 $('auditOutput').hidden=false;
 $('auditCoverage').textContent=r.read.length+' de '+r.eligibleFiles+' candidatos de texto · '+r.totalBlobs+' blobs visibles · '+r.attempted.length+' intentos · '+r.errors.length+' errores'+(r.treePartial?' · árbol parcial':'')+(r.stopped?' · interrumpido':'')+(r.findingsCapped?' · hallazgos limitados':'');
 $('auditCounts').replaceChildren(...['high','medium','low'].map((level,i)=>{const box=el('div');box.append(el('small',['Alta','Media','Baja'][i]),el('strong',String(r.findings.filter(x=>x.level===level).length)));return box;}));
 const level=$('auditSeverity').value,root=$('auditFindings');root.replaceChildren();
 const matches=r.findings.filter(x=>level==='all'||x.level===level);
 if(!matches.length)root.append(el('p','Sin candidatos para este filtro. Esto no demuestra ausencia de errores.','muted'));
 for(const x of matches){const card=el('article',undefined,'audit-finding');card.dataset.level=x.level;card.append(el('h4',x.id+' · '+x.title),el('p',x.path+':'+x.line,'muted'),el('p',x.fix));if(x.related)card.append(el('p','Relacionado: '+x.related.path+':'+x.related.line,'muted'));root.append(card);}
 const architecture=$('auditArchitecture');architecture.replaceChildren(el('h4','Archivos leídos'));
 for(const x of r.read)architecture.append(el('p',x.path+' · '+x.lines+' líneas · '+x.bytes+' B'));
 architecture.append(el('h4','Referencias relativas JS (heurística)'));
 for(const x of r.dependencies)architecture.append(el('p',x.from+':'+x.line+' → '+x.to+' · '+({read:'leído',listed:'listado', 'not-listed':'no localizado entre candidatos'}[x.status])));
 if(r.dependencyCapReached)architecture.append(el('p','Referencias limitadas a 500.'));
 for(const x of r.errors)architecture.append(el('p','Error en '+x.path+': '+x.message));
 architecture.append(el('p',r.method,'muted'));renderAuditControls();
}
$('auditSeverity').onchange=drawAudit;
async function runCurrentAudit(preconfirmed=false){if(busy||session||!repoData)return;const batch=selectBatch(repoData,Number($('auditLimit').value));if(!batch.length){$('auditStatus').textContent='No hay archivos candidatos para las reglas actuales.';return;}
 if(!preconfirmed&&!confirm('¿Leer hasta '+batch.length+' archivos públicos del commit seleccionado? Se consumirán solicitudes GitHub. No se enviará código a ninguna IA.'))return;
 clearAudit();busy=true;auditing=true;auditStopped=false;render();
 try{auditResult=await auditBatch(repoData,batch,readBlob,{onProgress:p=>{$('auditStatus').textContent=p.attempted+'/'+p.total+' · '+p.path;},isStopped:()=>auditStopped});drawAudit();$('auditStatus').textContent=auditResult.stopped?'Auditoría parcial. Consulta errores y cobertura.':'Auditoría terminada. Verifica los candidatos en contexto.';}catch(e){$('auditStatus').textContent=e.message;}finally{busy=false;auditing=false;auditStopped=false;render();}
}
$('auditRun').onclick=()=>runCurrentAudit();
$('auditStop').onclick=()=>{auditStopped=true;$('auditStatus').textContent='Se detendrá tras la lectura actual.';renderAuditControls();};
$('auditEvidence').onclick=()=>{if(!auditResult||busy||session)return;try{const e=auditEvidence(auditResult);appendEvidence(e.name,e.text);$('auditStatus').textContent='Resumen añadido a evidencias. No incluye valores de secretos.';}catch(e){$('auditStatus').textContent=e.message;}};
$('auditMD').onclick=()=>{if(auditResult&&!busy)download(auditMarkdown(auditResult),'text/markdown','swarm-code-audit.md');};
$('auditJSON').onclick=()=>{if(auditResult&&!busy)download(JSON.stringify(auditResult,null,2),'application/json','swarm-code-audit.json');};
function selectedExcerpt(){if(!repoData||!repoPreview)throw Error('Lee primero un archivo.');return excerpt(repoData,repoPreview.entry,repoPreview.text,Number($('repoFirst').value),Number($('repoLast').value));}
function drawExcerpt(){try{$('repoPreview').textContent=selectedExcerpt().text;}catch(e){$('repoPreview').textContent=e.message;}}
$('repoFirst').oninput=$('repoLast').oninput=drawExcerpt;
$('repoInventory').onclick=()=>{try{if(session||busy||!repoData)return;const e=inventoryEvidence(repoData);appendEvidence(e.name,e.text);repoStatus('Inventario añadido.');}catch(e){repoStatus(e.message);}};
$('repoAdd').onclick=()=>{try{if(session||busy)return;const e=selectedExcerpt();appendEvidence(e.name,e.text);repoStatus('Fragmento añadido con ruta, commit y líneas.');}catch(e){repoStatus(e.message);}};
$('mode').onchange=()=>{$('modeDesc').textContent=MODES[$('mode').value];};
$('example').onclick=()=>{const [title,task]=examples[$('mode').value];$('title').value=title;$('task').value=task;};
$('addEvidence').onclick=()=>{try{appendEvidence($('evidenceName').value.trim(),$('evidenceText').value);$('evidenceName').value='';$('evidenceText').value='';status('Evidencia añadida.');}catch(e){status(e.message);}};
$('files').onchange=async()=>{if(session||busy)return;busy=true;const files=[...$('files').files];render();try{for(const f of files){if(f.name.toLowerCase().endsWith('.pdf')){if(webEdition)throw Error('PDF requiere Desktop con Poppler; convierte a TXT antes de importar.');if(f.size>2000000)throw Error('PDF superior a 2 MB.');const r=await fetch('/api/document/pdf',{method:'POST',headers:{'Content-Type':'application/pdf'},body:f});const d=await r.json();if(!r.ok)throw Error(d.error);appendEvidence(f.name,d.text);}else{if(f.size>64000)throw Error('Archivo superior a 64 KB: '+f.name);const t=await f.text();if(t.includes('\u0000'))throw Error('Archivo binario no admitido');appendEvidence(f.name,t);}}status('Evidencias importadas.');}catch(e){status(e.message);}finally{$('files').value='';busy=false;render();}};
function modelKey(m){return JSON.stringify([m.provider,m.model]);}
function selectedModel(key){return gatewayModels.find(m=>modelKey(m)===key);}
function remainingRoles(){return session?session.input.roles.slice(session.results.length):ROLES.map(r=>r.id);}
function gatewayReady(){if(!gatewayToken||!gatewayModels.length)return false;const models=remainingRoles().map(r=>selectedModel(assignments.get(r)));if(models.some(m=>!m))return false;const cloud=models.filter(m=>m.provider!=='ollama').length;return !cloud||($('cloudConsent').checked&&Number.isInteger(gatewayRemaining)&&cloud<=gatewayRemaining);}
function renderGateway(){
 const gateway=$('provider').value==='gateway';$('gatewayPanel').hidden=!gateway;
 for(const id of ['gatewayToken','gatewayDetect','gatewayDefault','gatewayApply','cloudConsent'])$(id).disabled=busy;
 $('gatewayApply').disabled=busy||!gatewayModels.length;
 const def=$('gatewayDefault'),prev=def.value,opts=()=>gatewayModels.map(m=>new Option(providerLabels[m.provider]+' · '+m.model,modelKey(m)));
 def.replaceChildren(...opts());if(selectedModel(prev))def.value=prev;
 const root=$('gatewayRoles');root.replaceChildren();
 for(const role of remainingRoles()){const label=el('label',ROLES.find(r=>r.id===role).name),select=el('select');select.dataset.gatewayRole=role;select.setAttribute('aria-label',ROLES.find(r=>r.id===role).name);select.append(new Option('Selecciona modelo',''),...opts());select.value=assignments.get(role)??'';select.disabled=busy;select.onchange=()=>{assignments.set(role,select.value);$('run').disabled=busy||!session||session.results.length===session.input.roles.length||!gatewayReady();};label.append(select);root.append(label);}
}
function usageText(usage){return Object.entries(usage).map(([k,v])=>({input:'Entrada',output:'Salida',total:'Total informado',cacheRead:'Caché leída',cacheWrite:'Caché escrita',reasoning:'Razonamiento'}[k]||k)+': '+v.toLocaleString('es-ES')).join(' · ');}
function renderUsage(){const root=$('usageRows');root.replaceChildren();if(gatewayRemaining!==null)root.append(el('p','Solicitudes cloud disponibles en el proceso: '+gatewayRemaining));
 const rows=session?.results.filter(r=>r.usage)??[];if(!rows.length)root.append(el('p','Todavía no hay consumo comunicado.','muted'));
 for(const r of rows)root.append(el('p',ROLES.find(x=>x.id===r.role).name+' · '+r.source+' · '+usageText(r.usage),'muted'));
}
$('gatewayToken').oninput=()=>{gatewayToken='';gatewayModels=[];gatewayRemaining=null;assignments.clear();$('cloudConsent').checked=false;render();};
$('gatewayDetect').onclick=async()=>{if(busy||webEdition)return;const token=$('gatewayToken').value.trim();if(!token){$('gatewayStatus').textContent='Introduce el token SDK de la terminal local.';return;}busy=true;render();try{const info=await request('/api/gateway',undefined,15000,token);if(!Array.isArray(info.providers)||!Number.isInteger(info.cloudRemaining))throw Error('Configuración inválida');let models=[];for(const p of info.providers){if(['openai','anthropic','gemini'].includes(p.id)&&Array.isArray(p.models))for(const model of p.models)if(typeof model==='string')models.push({provider:p.id,model});}
 try{const local=await request('/api/models',undefined,15000);for(const model of local.models??[])if(typeof model==='string'&&!/(:cloud|-cloud)$/i.test(model))models.push({provider:'ollama',model});}catch{}
 gatewayToken=token;gatewayModels=models;gatewayRemaining=info.cloudRemaining;assignments.clear();$('cloudConsent').checked=false;$('gatewayStatus').textContent=models.length+' modelos disponibles · '+gatewayRemaining+' solicitudes cloud restantes.';}catch(e){gatewayToken='';gatewayModels=[];gatewayRemaining=null;assignments.clear();$('gatewayStatus').textContent=e.message;}finally{busy=false;render();}};
$('gatewayApply').onclick=()=>{if(busy)return;const key=$('gatewayDefault').value;if(selectedModel(key)){for(const role of remainingRoles())assignments.set(role,key);render();}};
$('cloudConsent').onchange=()=>{render();};
$('provider').onchange=()=>{render();};
$('detect').onclick=async()=>{busy=true;render();try{const d=await request('/api/models',undefined,15000);const names=d.models.filter(x=>typeof x==='string'&&!/(:cloud|-cloud)$/i.test(x));$('model').replaceChildren(...names.map(x=>new Option(x,x)));status(names.length?'Modelos disponibles.':'No se detectaron modelos locales.');}catch(e){status('Ollama no disponible: '+e.message);}finally{busy=false;render();}};
$('start').onclick=()=>{try{session={format:'swarm-intelligence-v1',input:validateInput(input()),results:[]};$('answer').value='';status('Equipo preparado. Revisa las evidencias antes de ejecutar.');render();}catch(e){status(e.message);}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('prompt').value);status('Prompt copiado.');}catch{$('prompt').focus();$('prompt').select();status('Seleccionado: usa Ctrl+C o Cmd+C.');}};
$('accept').onclick=()=>{if(!session||busy)return;const text=$('answer').value.trim(),role=session.input.roles[session.results.length];if(!role||!text||text.length>MAX_OUTPUT){status('Introduce una respuesta de hasta 5000 caracteres.');return;}session.results.push({role,text,source:'Respuesta manual aportada por el usuario (origen no comprobado)'});$('answer').value='';status('Respuesta registrada.');render();};
$('run').onclick=async()=>{if(!session||busy||webEdition)return;const gateway=$('provider').value==='gateway',ollama=$('provider').value==='ollama';if(!gateway&&!ollama)return;
 const plan=remainingRoles().map(role=>({role,...(gateway?selectedModel(assignments.get(role)):{provider:'ollama',model:$('model').value})}));
 if(gateway&&!gatewayReady()||plan.some(m=>!m.model))return;
 const cloud=plan.filter(m=>m.provider!=='ollama');const summary=[...new Set(cloud.map(m=>providerLabels[m.provider]))].join(', ');
 if(!confirm(cloud.length?'¿Enviar la tarea, evidencias y respuestas previas a '+summary+'? Hasta '+cloud.length+' solicitudes cloud, con posibles cargos.':'¿Enviar la tarea y evidencias a Ollama configurado?'))return;
 busy=true;running=true;stop=false;render();try{for(const m of plan){if(stop)break;const role=m.role;status('Ejecutando '+ROLES.find(r=>r.id===role).name+' · '+providerLabels[m.provider]+'…');const r=await request('/api/council',{model:m.model,...promptFor(session.input,role,session.results),...(gateway?{provider:m.provider,cloudConsent:m.provider!=='ollama'}:{})},140000,gateway?gatewayToken:'');if(typeof r.text!=='string'||!r.text.trim()||r.text.length>MAX_OUTPUT)throw Error('Respuesta inválida');if(Number.isInteger(r.cloudRemaining))gatewayRemaining=r.cloudRemaining;const usage=normalizeUsage(r.usage);session.results.push({role,text:r.text,source:providerLabels[m.provider]+' · '+m.model+(r.truncated?' · respuesta limitada':''),...(usage?{usage}:{})});render();}status(stop?'Detenido. Puedes reanudar o exportar.':'Equipo completado. Revisa las conclusiones.');}catch(e){if(Number.isInteger(e.cloudRemaining))gatewayRemaining=e.cloudRemaining;status('Análisis interrumpido: '+e.message+' · Conservados los resultados anteriores.');}finally{busy=false;running=false;stop=false;render();}};
$('stop').onclick=()=>{stop=true;status('Se detendrá cuando termine el agente actual.');render();};
$('reset').onclick=()=>{if(busy)return;if(session&&!confirm('¿Cerrar esta tarea? Guarda o exporta antes si quieres conservarla.'))return;session=null;evidence=[];resetVerification();clearBridge();repoData=null;clearAudit();clearPreview();$('repoDetails').hidden=true;$('repoUrl').value='';repoStatus('');$('title').value='';$('task').value='';$('answer').value='';status('Nueva tarea.');render();};
function memStatus(t){$('memStatus').textContent=t;}
function renderMemoryControls(){
 const available=!!memoryStore,active=!!memoryProject;
 $('memDetails').hidden=!active;$('memSemanticPanel').hidden=webEdition;
 for(const id of ['memProject','memRefresh','memName','memCreate','memImport'])$(id).disabled=busy||!available;
 for(const id of ['memExport','memDeleteProject','memKind','memTitle','memText','memSaveNote','memQuery','memSearch','memBefore','memAfter'])$(id).disabled=busy||!active;
 $('memSaveAudit').disabled=busy||!active||!auditResult;$('memSaveSession').disabled=busy||!active||!session;
 $('memDetect').disabled=busy||webEdition||!active;$('memModel').disabled=busy||webEdition;
 $('memSemantic').disabled=busy||webEdition||!active||!$('memModel').value;
 $('memAttach').disabled=busy||!!session||!memorySelected;
 $('memRestore').disabled=busy||memorySelected?.record.kind!=='session';
 $('memDeleteRecord').disabled=busy||!memorySelected;
 $('memCompare').disabled=busy||!active||!$('memBefore').value||!$('memAfter').value||$('memBefore').value===$('memAfter').value;
 $('memCompareExport').disabled=busy||!memoryComparison;$('memCompareAttach').disabled=busy||!!session||!memoryComparison;
 for(const b of $('memResults').querySelectorAll('button'))b.disabled=busy;
}
async function memoryAction(fn){if(busy||!memoryStore)return;busy=true;render();try{await fn();}catch(e){memStatus(e.message||String(e));}finally{busy=false;render();}}
function memClearSelection(){memorySelected=null;$('memPreviewBox').hidden=true;$('memPreview').textContent='';}
function memClearComparison(){memoryComparison=null;$('memComparison').hidden=true;$('memCompareRows').replaceChildren();}
function memDrawRows(rows,mode){
 memoryRows=rows;memClearSelection();$('memSearchMode').textContent=mode+' · '+rows.length+' registros';
 const root=$('memResults');root.replaceChildren();
 if(!rows.length)root.append(el('p','Sin coincidencias.','muted'));
 const kinds={audit:'Auditoría',session:'Sesión',document:'Documento',decision:'Decisión'};
 for(const row of rows){const b=el('button',undefined,'memory-result');b.type='button';b.dataset.memoryId=row.record.id;b.setAttribute('aria-pressed','false');b.append(el('strong',row.record.title),el('small',kinds[row.record.kind]+' · '+new Date(row.record.created).toLocaleString('es-ES')));b.onclick=()=>{memorySelected=row;for(const button of root.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button===b));$('memSource').textContent=memoryProject.name+' · '+row.record.title+' · '+kinds[row.record.kind];$('memPreview').textContent=row.excerpt;$('memPreviewBox').hidden=false;renderMemoryControls();};root.append(b);}
 renderMemoryControls();
}
function memDrawProject(p){
 memoryProject=p;memClearComparison();memClearSelection();$('memQuery').value='';
 const audits=p?.records.filter(x=>x.kind==='audit')??[];
 for(const id of ['memBefore','memAfter'])$(id).replaceChildren(new Option('Selecciona auditoría',''),...audits.map(x=>new Option(x.title+' · '+x.data.commit.slice(0,8),x.id)));
 if(audits.length>=2){$('memBefore').value=audits[1].id;$('memAfter').value=audits[0].id;}
 memDrawRows(p?lexicalSearch(p,'',60):[],'Historial local');renderMemoryControls();
}
async function memReload(preferred=memoryProject?.id){
 const rows=await memoryStore.list();const select=$('memProject');select.replaceChildren(new Option('Selecciona proyecto',''),...rows.map(p=>new Option(p.name+' · '+p.count,p.id)));
 const pid=rows.some(x=>x.id===preferred)?preferred:rows[0]?.id;
 if(pid)select.value=pid;
 memDrawProject(pid?await memoryStore.get(pid):null);
 try{localStorage.setItem(localKey('swarm404-memory-selected'),pid??'');}catch{}
}
$('memRefresh').onclick=()=>memoryAction(async()=>{await memReload();memStatus('Biblioteca actualizada.');});
$('memProject').onchange=()=>{const pid=$('memProject').value;memoryAction(async()=>{memDrawProject(pid?await memoryStore.get(pid):null);try{localStorage.setItem(localKey('swarm404-memory-selected'),pid);}catch{}memStatus('Proyecto seleccionado.');});};
$('memCreate').onclick=()=>memoryAction(async()=>{const p=await memoryStore.create($('memName').value.trim());$('memName').value='';await memReload(p.id);memStatus('Proyecto de memoria creado.');});
$('memExport').onclick=()=>memoryAction(async()=>{if(!memoryProject)return;const p=await memoryStore.get(memoryProject.id);download(exportMemory(p),'application/json','swarm-memory-project.json');memStatus('Copia de proyecto preparada.');});
$('memDeleteProject').onclick=()=>memoryAction(async()=>{if(!memoryProject||!confirm('¿Eliminar este proyecto de memoria y todos sus registros? Exporta antes una copia.'))return;await memoryStore.remove(memoryProject.id);await memReload();memStatus('Proyecto eliminado.');});
$('memImport').onchange=()=>{const file=$('memImport').files[0];if(!file)return;memoryAction(async()=>{try{if(file.size>10000000)throw Error('Copia demasiado grande');const p=await memoryStore.import(readMemory(await file.text()));await memReload(p.id);memStatus('Copia importada como proyecto independiente.');}finally{$('memImport').value='';}});};
async function memAppend(kind,title,data){if(!memoryProject)throw Error('Selecciona un proyecto');const p=await memoryStore.append(memoryProject.id,makeRecord(kind,title,data));await memReload(p.id);memStatus('Registro archivado en '+p.name+'.');}
$('memSaveAudit').onclick=()=>memoryAction(async()=>{if(auditResult)await memAppend('audit',('Auditoría '+auditResult.repository+' · '+auditResult.commit.slice(0,8)).slice(0,180),auditResult);});
$('memSaveSession').onclick=()=>memoryAction(async()=>{if(session)await memAppend('session',session.input.title,session);});
$('memSaveNote').onclick=()=>memoryAction(async()=>{await memAppend($('memKind').value,$('memTitle').value,{text:$('memText').value});$('memTitle').value='';$('memText').value='';});
$('memSearch').onclick=()=>memoryAction(async()=>{const p=await memoryStore.get(memoryProject.id);memoryProject=p;memClearComparison();memDrawRows(lexicalSearch(p,$('memQuery').value,60),'Búsqueda léxica');});
$('memQuery').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('memSearch').click();}};
$('memDetect').onclick=()=>memoryAction(async()=>{const r=await request('/api/models',undefined,15000);const names=(r.models??[]).filter(x=>typeof x==='string'&&!/(:cloud|-cloud)$/i.test(x));$('memModel').replaceChildren(...names.map(x=>new Option(x,x)));memStatus(names.length?'Selecciona un modelo de embeddings instalado.':'No se detectaron modelos locales.');});
$('memSemantic').onclick=()=>memoryAction(async()=>{const query=$('memQuery').value.trim(),model=$('memModel').value;if(!query||!model)throw Error('Indica consulta y modelo de embeddings');if(!confirm('¿Enviar consulta y hasta 20 fragmentos al Ollama configurado? Revisa que el modelo sea local.'))return;const p=await memoryStore.get(memoryProject.id),candidates=semanticCandidates(p,query);memoryProject=p;memClearComparison();if(!candidates.length){memDrawRows([],'Sin registros');return;}const r=await request('/api/embed',{model,input:[query,...candidates.map(x=>(x.record.title+'\n'+x.excerpt).slice(0,2000))]},45000);memDrawRows(rerank(candidates,r.embeddings),'Reordenación semántica local · '+model);memStatus('Embeddings recibidos. La relevancia es aproximada.');});
$('memAttach').onclick=()=>{if(busy||session||!memorySelected||!memoryProject)return;try{const e=evidenceFrom(memoryProject,memorySelected.record,memorySelected.excerpt);appendEvidence(e.name,e.text);memStatus('Fragmento añadido explícitamente a evidencias.');}catch(e){memStatus(e.message);}};
$('memRestore').onclick=()=>{if(busy||memorySelected?.record.kind!=='session')return;try{restore(memorySelected.record.data);}catch(e){memStatus(e.message);}};
$('memDeleteRecord').onclick=()=>memoryAction(async()=>{if(!memorySelected||!confirm('¿Eliminar este registro archivado?'))return;const p=await memoryStore.removeRecord(memoryProject.id,memorySelected.record.id);await memReload(p.id);memStatus('Registro eliminado.');});
$('memBefore').onchange=$('memAfter').onchange=()=>{memClearComparison();renderMemoryControls();};
function memComparisonText(r){return ['Comparación histórica · '+r.repository,'Referencia: '+r.before,'Comparación: '+r.after,'Archivos leídos en ambos: '+r.commonPaths.length+'; solo referencia: '+r.onlyBefore.length+'; solo comparación: '+r.onlyAfter.length,r.method,...r.rows.map(x=>x.status+' '+x.id+' '+x.path+' '+x.before+' → '+x.after)].join('\n');}
$('memCompare').onclick=()=>{if(busy||!memoryProject)return;try{const a=memoryProject.records.find(x=>x.id===$('memBefore').value),b=memoryProject.records.find(x=>x.id===$('memAfter').value);if(!a||!b||a.id===b.id)throw Error('Selecciona dos auditorías');const r=compareAudits(a.data,b.data);memoryComparison=r;$('memComparison').hidden=false;const counts=['fewer','more','same-count','unknown'].map(k=>r.rows.filter(x=>x.status===k).length);$('memCompareSummary').textContent=r.before.slice(0,8)+' → '+r.after.slice(0,8)+' · '+r.commonPaths.length+' archivos comunes · '+counts[0]+' grupos con menos candidatos · '+counts[1]+' con más · '+counts[2]+' igual recuento · '+counts[3]+' no comparables'+(r.sameCommit?' · mismo commit':'');const root=$('memCompareRows');root.replaceChildren(el('p',r.method,'muted'));for(const x of r.rows){const box=el('div',undefined,'audit-finding');box.append(el('strong',x.id+' · '+x.path),el('p',({fewer:'Menos candidatos',more:'Más candidatos','same-count':'Igual recuento',unknown:'No comparable'}[x.status])+' · '+x.before+' → '+x.after),el('small','Líneas antes: '+(x.oldLines.join(', ')||'—')+' · después: '+(x.newLines.join(', ')||'—')));root.append(box);}renderMemoryControls();}catch(e){memClearComparison();memStatus(e.message);renderMemoryControls();}};
$('memCompareExport').onclick=()=>{if(memoryComparison&&!busy)download(JSON.stringify(memoryComparison,null,2),'application/json','swarm-audit-comparison.json');};
$('memCompareAttach').onclick=()=>{if(busy||session||!memoryComparison)return;try{const text=memComparisonText(memoryComparison);appendEvidence('Comparación histórica · '+memoryComparison.repository.slice(0,140),text.slice(0,11000)+(text.length>11000?'\n[Resumen limitado]':''));memStatus('Comparación añadida a evidencias.');}catch(e){memStatus(e.message);}};
async function initMemory(){try{memoryStore=await openMemoryStore(localKey('swarm404-intelligence-memory-v1'));let selected;try{selected=localStorage.getItem(localKey('swarm404-memory-selected'));}catch{}await memReload(selected);memStatus('Memoria local disponible.');}catch(e){memoryStore=null;memStatus('Memoria no disponible: '+e.message);}finally{renderMemoryControls();}}
function download(raw,type,name){const u=URL.createObjectURL(new Blob([raw],{type})),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('markdown').onclick=()=>{if(session)download(report(session.input,session.results),'text/markdown','swarm-intelligence.md');};
$('json').onclick=()=>{if(session)download(JSON.stringify(session,null,2),'application/json','swarm-intelligence.json');};
$('save').onclick=()=>{try{if(!session||busy)return;const list=loadLibrary();if(list.length>=12)throw Error('Biblioteca llena (12 copias). Exporta antes de eliminar.');list.unshift({id:crypto.randomUUID(),name:session.input.title+' · '+new Date().toLocaleString('es-ES'),session:normalizeSession(session)});localStorage.setItem(key,JSON.stringify(list));status('Copia local guardada.');library();}catch(e){status('No se guardó: '+e.message);}};
function restore(raw){const next=normalizeSession(raw);if(session&&!confirm('¿Sustituir la sesión abierta? Guarda o exporta antes si quieres conservarla.'))return;clearBridge();clearRepository();resetVerification();session=next;setInput(next.input);$('answer').value='';status('Sesión recuperada.');render();}
$('open').onclick=()=>{try{const x=loadLibrary().find(x=>x.id===$('library').value);if(x)restore(x.session);}catch(e){status(e.message);}};
$('delete').onclick=()=>{try{if(confirm('¿Eliminar esta copia local?')){localStorage.setItem(key,JSON.stringify(loadLibrary().filter(x=>x.id!==$('library').value)));library();status('Copia eliminada.');}}catch(e){status(e.message);}};
$('import').onchange=async()=>{const f=$('import').files[0];if(!f||busy)return;busy=true;render();try{if(f.size>300000)throw Error('Sesión demasiado grande');restore(JSON.parse(await f.text()));}catch(e){status(e.message);}finally{$('import').value='';busy=false;render();}};
$('edition').textContent=webEdition?'WEB · MODO MANUAL':'DESKTOP · OLLAMA / MANUAL';if(webEdition)for(const id of ['ollama','gateway'])$('provider').querySelector('[value='+id+']').disabled=true;
if(!webEdition)$('provider').value='ollama';
function workspaceView(value){
 const groups=[...document.querySelectorAll('[data-workspace]')];if(value!=='all'&&!groups.some(x=>x.dataset.workspace===value))value='all';
 $('workspaceView').value=value;
 for(const x of groups)x.hidden=value!=='all'&&x.dataset.workspace!==value;
 for(const p of document.querySelectorAll('[data-work-panel]'))p.hidden=![...p.querySelectorAll('[data-workspace]')].some(x=>!x.hidden);
 $('workspaceLayout').classList.toggle('workspace-focus',value!=='all');
 $('workspaceHint').textContent=value==='all'?'Vista completa. Elige una sección para concentrarte en ella.':'Vista enfocada. El resto del trabajo se conserva; vuelve a Completa cuando quieras.';
}
$('workspaceView').onchange=()=>workspaceView($('workspaceView').value);
for(const a of document.querySelectorAll('[data-work-link]'))a.addEventListener('click',()=>{if($('workspaceView').value!=='all')workspaceView(a.dataset.workLink);});
$('mode').onchange();render();configureWeb();initMemory();workspaceView('all');
