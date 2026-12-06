// Portable data-only exchange with GAME-STUDIO-404. Never executes instructions.
import {parseRepo} from './repo-audit.mjs';
import {normalizeAudit} from './intelligence-memory.mjs';
export const FORMAT='404-ecosystem-v1',MAX_PACKET=262144,MAX_CANDIDATES=25;
const check=(v,m='Paquete 404 inválido')=>{if(!v)throw Error(m);};
const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!v.includes('\0');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/i.test(x);
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function readRequest(raw){
 check(raw?.format===FORMAT&&raw.kind==='review-request'&&raw.source==='GAME-STUDIO-404'&&str(raw.repository,250)&&sha(raw.commit)&&str(raw.project,80)&&str(raw.goal,3500),'Solicitud GAME-STUDIO inválida');
 const repository=parseRepo(raw.repository).full;
 check(/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(raw.project));
 return {format:FORMAT,kind:'review-request',source:'GAME-STUDIO-404',repository,commit:raw.commit.toLowerCase(),project:raw.project,goal:raw.goal.trim()};
}
export function readRequestFile(text){check(typeof text==='string'&&new TextEncoder().encode(text).length<=MAX_PACKET,'Paquete demasiado grande');return readRequest(JSON.parse(text));}
export function makeHandoff(raw,{request=null,conclusion=''}={}){
 const a=normalizeAudit(raw);
 if(request){const q=readRequest(request);check(q.repository.toLowerCase()===a.repository.toLowerCase()&&q.commit===a.commit.toLowerCase(),'La auditoría no corresponde al commit solicitado');}
 check(typeof conclusion==='string'&&conclusion.length<=3000&&!conclusion.includes('\0'),'Conclusión demasiado extensa');
 const candidates=a.findings.slice(0,MAX_CANDIDATES).map(x=>({rule:x.id,level:x.level,path:x.path,line:x.line,title:x.title,fix:x.fix}));
 const packet={format:FORMAT,kind:'audit-handoff',source:'SWARM-404',repository:a.repository,commit:a.commit.toLowerCase(),ruleset:a.ruleset,coverage:{read:a.read.length,eligible:a.eligibleFiles,visible:a.totalBlobs,treePartial:a.treePartial,stopped:a.stopped,errors:a.errors.length,capped:a.findingsCapped,retained:a.findings.length,omitted:a.findings.length-candidates.length},candidates,conclusion:conclusion.trim()};
 check(new TextEncoder().encode(JSON.stringify(packet)).length<=MAX_PACKET,'Paquete demasiado grande');return packet;
}
