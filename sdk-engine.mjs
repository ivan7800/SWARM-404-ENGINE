import {demo,Swarm} from './engine.mjs';
import {metrics} from './studio.mjs';
import {mapNodes} from './world.mjs';
import {createInterface} from 'node:readline';
import {loadState,persistState} from './persistence.mjs';
import {importWorld} from './studio.mjs';
import {compare} from './professional.mjs';
import {research} from './research.mjs';
import {randomUUID} from 'node:crypto';
const file=process.env.SWARM_STATE_FILE;let s=demo(), revision=0, checkpoints=[];
if(file){try{const d=loadState(file);s=d.state;revision=d.revision;checkpoints=d.checkpoints;}catch(e){if(e.code!=='ENOENT')throw e;}}
function persist(){if(file)persistState(file,s.snapshot(),revision,checkpoints);}


const agent=id=>{if(!Number.isInteger(id)||!s.agents[id])throw Error('Agente inexistente');return s.agents[id]};
function execute(req){const {op,id,count,text,severity,place}=req;
 if(['replace','restore','checkpoint','deleteCheckpoint'].includes(op)&&req.revision!==revision)throw Error('Conflicto de revisión: descarga el estado actual');
 switch(op){
 case 'snapshot':return {revision,state:s.snapshot()};
 case 'replace':s=importWorld(JSON.stringify(req.state));return {revision:revision+1};
 case 'revision':return {revision};
 case 'checkpoints':return checkpoints.map(({state,...meta})=>meta);
 case 'checkpoint':{if(typeof req.label!=='string'||!req.label.trim()||req.label.length>80||checkpoints.length>=5)throw Error('Nombre inválido o máximo de 5 puntos; elimina uno antes');const state=s.snapshot();if(JSON.stringify(state).length>5000000)throw Error('Estado demasiado grande');const c={id:randomUUID(),label:req.label.trim(),tick:s.tick,createdAt:new Date().toISOString(),state};checkpoints=[...checkpoints,c];return {revision:revision+1,id:c.id};}
 case 'restore':{const c=checkpoints.find(c=>c.id===id);if(!c)throw Error('Punto inexistente');s=importWorld(JSON.stringify(c.state));return {revision:revision+1,state:s.snapshot()};}
 case 'deleteCheckpoint':{if(!checkpoints.some(c=>c.id===id))throw Error('Punto inexistente');checkpoints=checkpoints.filter(c=>c.id!==id);return {revision:revision+1};}
 case 'research':return research(s.snapshot(),req);
 case 'compare':return compare(s.snapshot(),req.kind,req.hours,req.seed);
 case 'status':return {tick:s.tick,agents:s.agents.length,metrics:metrics(s)};
 case 'agents':return s.agents.map(({id,name,position,action,job,faction})=>({id,name,position,action,job,faction}));
 case 'agent':{const {secrets,...a}=agent(id);return a;}
 case 'world':return mapNodes(s);
 case 'step':if(!Number.isInteger(count)||count<1||count>24)throw Error('count debe ser 1–24');for(let i=0;i<count;i++)s.step(false);return {tick:s.tick,metrics:metrics(s)};
 case 'event':if(typeof text!=='string'||!text.trim()||text.length>500||!Number.isFinite(severity)||severity<0||severity>1||!(place===null||typeof place==='string'))throw Error('Evento inválido');s.event(text.trim(),severity,place);return s.events.at(-1);
 default:throw Error('Operación desconocida');
 }
}
for await(const line of createInterface({input:process.stdin,crlfDelay:Infinity})){try{const req=JSON.parse(line),before=s.snapshot(),old=revision,oldCheckpoints=checkpoints;try{const data=execute(req);if(['step','event','replace','checkpoint','restore','deleteCheckpoint'].includes(req.op)){revision++;persist();}console.log(JSON.stringify({ok:true,data}));}catch(e){s=Swarm.restore(before);revision=old;checkpoints=oldCheckpoints;throw e;}}catch(e){console.log(JSON.stringify({ok:false,error:e.message}));}}
