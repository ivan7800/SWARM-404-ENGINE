import {validateScenario} from './scenarios.mjs';
// Validate untrusted save data before restoration. Legacy optional fields are allowed.
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const num=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(x)&&x>=min&&x<=max;
const integer=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&num(x,min,max);
const str=(x,max=1000)=>typeof x==='string'&&x.length<=max;
const arr=(x,max)=>Array.isArray(x)&&x.length<=max;
const check=(v,msg)=>{if(!v)throw Error('Estado inválido: '+msg)};
export function validateState(d){
 check(obj(d)&&arr(d.agents,1000)&&arr(d.events,1000)&&Number.isSafeInteger(d.tick)&&num(d.tick)&&Number.isInteger(d.seed)&&num(d.seed,0,4294967295),'cabecera');
 check(Object.keys(d).every(k=>['seed','tick','agents','events','threat','market','version','autonomous','world','narrative','documentSources','scenario'].includes(k)),'campos del motor');
 const walk=(x,depth=0)=>{check(depth<=16,'profundidad');if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){check(!['__proto__','constructor','prototype'].includes(k),'clave reservada');walk(v,depth+1);}};walk(d);
 if(d.scenario!==undefined)validateScenario(d.scenario,d.tick);
 const event=e=>obj(e)&&str(e.text)&&num(e.severity,0,1)&&Number.isSafeInteger(e.tick)&&num(e.tick,0,d.tick)&&(e.place==null||str(e.place,100));
 check(d.events.every(event),'eventos');
 if(d.autonomous!==undefined)check(typeof d.autonomous==='boolean','autonomía');
 if(d.market!==undefined)check(obj(d.market)&&num(d.market.food)&&num(d.market.price,1,8),'mercado');
 if(d.threat!==undefined)check(num(d.threat,0,1),'amenaza');
 for(const [i,a] of d.agents.entries()){
  check(obj(a)&&a.id===i&&str(a.name,80)&&a.name.trim()&&obj(a.trust)&&arr(a.memory,100),'agente');
  for(const k of ['fear','courage','sociability'])check(num(a[k],0,1),k);
  for(const k of ['honesty','hunger','energy'])if(a[k]!==undefined)check(num(a[k],0,1),k);
  for(const k of ['money','food'])if(a[k]!==undefined)check(num(a[k]),k);
  check(Object.entries(a.trust).every(([k,v])=>/^(0|[1-9]\d*)$/.test(k)&&Number(k)<d.agents.length&&num(v,-1,1)),'relaciones');
  check(a.family==null||num(a.family)||str(a.family,40),'familia');
  if(a.job!==undefined)check(['agricultor','comerciante','medico','guardia','artesano','vecino'].includes(a.job),'profesión');
  if(a.faction!==undefined)check(['civil','culto'].includes(a.faction),'facción');
  for(const k of ['position','destination','location','action','job','faction'])if(a[k]!==undefined)check(str(a[k],100),k);
  for(const k of ['memory','longTerm'])if(a[k]!==undefined)check(arr(a[k],100)&&a[k].every(m=>event(m)&&(m.confidence===undefined||num(m.confidence,0,1))&&(m.lastSeen===undefined||num(m.lastSeen,0,d.tick))&&(m.claim===undefined||str(m.claim,1000))&&(m.origin===undefined||str(m.origin,100))),'memoria');
  if(a.strategy!==undefined){const t=a.strategy;check(obj(t)&&['provisiones','reserva','cooperacion'].includes(t.objective)&&['active','done'].includes(t.status)&&num(t.since,0,d.tick)&&arr(t.steps,4)&&t.steps.every(x=>['trabajar','comprar','ahorrar','ayudar'].includes(x))&&str(t.reason,100),'estrategia');}
  if(a.goal!==undefined)check(obj(a.goal)&&str(a.goal.goal,40)&&str(a.goal.target,100)&&num(a.goal.since,0,d.tick)&&str(a.goal.reason,100),'objetivo');
  if(a.advice!==undefined)check(obj(a.advice)&&['alimentarse','recuperarse','seguridad','trabajar','socializar','vigilar'].includes(a.advice.goal)&&num(a.advice.until,0,d.tick+6),'consejo');
  if(a.secrets!==undefined)check(arr(a.secrets,50)&&a.secrets.every(x=>str(x,2000)),'secretos');
  if(a.beliefs!==undefined)check(obj(a.beliefs)&&Object.keys(a.beliefs).length<=200&&Object.values(a.beliefs).every(b=>obj(b)&&num(b.confidence,0,1)&&num(b.tick,0,d.tick)&&str(b.source,100)),'creencias');
 }
 if(d.world!==undefined){const w=d.world;check(obj(w)&&obj(w.hazards)&&Object.values(w.hazards).every(x=>num(x,0,1))&&['despejado','nublado','lluvia','niebla'].includes(w.weather),'mundo');const node=n=>arr(n,3)&&n.length===3&&num(n[0],0,100)&&num(n[1],0,10000)&&str(n[2],100)&&n[2].trim();
  if(w.custom!==undefined)check(obj(w.custom)&&Object.keys(w.custom).length<=2000&&Object.entries(w.custom).every(([id,c])=>/^custom-[a-z0-9-]{1,40}$/.test(id)&&obj(c)&&node(c.node)&&str(c.connect,100)),'ubicaciones personalizadas');
  if(w.layout!==undefined)check(obj(w.layout)&&Object.keys(w.layout).length<=2000&&Object.values(w.layout).every(node),'diseño del mapa');}
 if(d.narrative!==undefined){
  const n=d.narrative;check(obj(n)&&arr(n.cases,1000)&&arr(n.timeline,1000)&&obj(n.alliances)&&integer(n.nextId,1),'narrativa');
  const ids=new Set(),openSubjects=new Set();let open=0;
  for(const c of n.cases){
   check(obj(c)&&integer(c.id,1,n.nextId-1)&&!ids.has(c.id)&&integer(c.subject,0,d.agents.length-1)&&['disappearance','conflict'].includes(c.kind)&&['open','closed'].includes(c.status)&&str(c.place,100)&&c.place.length>0&&integer(c.opened,0,d.tick)&&integer(c.deadline,c.opened)&&arr(c.clues,1000),'caso');ids.add(c.id);
   if(c.status==='open'){check(c.ending==null&&!openSubjects.has(c.subject)&&c.deadline>d.tick,'caso abierto');openSubjects.add(c.subject);open++;}
   else check(integer(c.closed,c.opened,d.tick)&&['reconcile','accuse','abandon'].includes(c.ending),'caso cerrado');
   const witnesses=new Set();for(const x of c.clues){check(obj(x)&&integer(x.agent,0,d.agents.length-1)&&x.agent!==c.subject&&!witnesses.has(x.agent)&&num(x.confidence,0,1)&&integer(x.tick,c.opened,c.status==='closed'?c.closed:d.tick),'indicio');witnesses.add(x.agent);}
  }
  check(open<=8,'casos activos');
  check(n.timeline.every(e=>obj(e)&&integer(e.tick,0,d.tick)&&str(e.text,1000)&&(e.caseId==null||integer(e.caseId,1,n.nextId-1))),'cronología');
  check(Object.entries(n.alliances).every(([k,v])=>{const m=/^(0|[1-9]\d*):(0|[1-9]\d*)$/.exec(k);return m&&Number(m[1])<d.agents.length&&Number(m[2])<d.agents.length&&['alliance','hostility'].includes(v); }),'alianzas');
 }
}
