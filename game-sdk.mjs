// In-process game adapter. No network or third-party dependency is required.
import {Swarm,demo} from './engine.mjs';
import {mapNodes,route} from './world.mjs';
import {importWorld} from './studio.mjs';
import {converse} from './intelligence.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const requireThat=(condition,message)=>{if(!condition)throw Error(message);};
export class GameSession {
 constructor(world=demo(),player={position:'plaza',food:3}){
  requireThat(world instanceof Swarm,'Motor inválido');
  requireThat(Object.hasOwn(mapNodes(world).nodes,player.position)&&Number.isSafeInteger(player.food)&&player.food>=0&&player.food<=100,'Jugador inválido');
  this.world=world;this.player={position:player.position,food:player.food};
 }
 nearby(){return this.world.agents.filter(a=>a.position===this.player.position).map(a=>a.id);}
 agent(id){const a=this.world.agents.find(a=>a.id===id);requireThat(a&&a.position===this.player.position,'El habitante no está aquí');return a;}
 view(){const s=this.world,map=mapNodes(s);return clone({tick:s.tick,weather:s.world.weather,player:this.player,map,hazards:s.world.hazards,agents:s.agents.map(({id,name,position,destination,action,job,fear})=>({id,name,position,destination,action,job,fear})),cases:s.narrative.cases.map(({id,kind,place,subject,status,deadline,clues,ending})=>({id,kind,place,subject,status,deadline,clues:clues.length,witnesses:clues.map(c=>c.agent),confidence:clues.reduce((n,c)=>n+c.confidence,0),ending})),events:s.events.slice(-20).map(({tick,text,place})=>({tick,text,place}))});}
 travel(to){const path=route(mapNodes(this.world),this.player.position,to);requireThat(path.length===2,'El destino debe ser un lugar conectado directamente');this.player.position=to;this.world.step(false);return this.view();}
 wait(hours=1){requireThat(Number.isInteger(hours)&&hours>=1&&hours<=24,'Espera de 1–24 horas');for(let i=0;i<hours;i++)this.world.step(false);return this.view();}
 gift(id){const a=this.agent(id);requireThat(this.player.food>0,'No te quedan provisiones');this.player.food--;a.food++;this.world.remember(a,{tick:this.world.tick,text:'El viajero me dio una provisión.',severity:.3,place:a.position});return this.view();}
 talk(id,question='¿Qué sabes?',options={}){this.agent(id);return converse(this.world,id,question,options);}
 report(){this.world.event('El viajero alerta de un peligro en '+mapNodes(this.world).nodes[this.player.position][2],.6,this.player.position);return this.view();}
 openCase(kind='conflict'){return clone(this.world.startCase(kind,this.player.position));}
 interview(caseId,id){this.agent(id);return clone(this.world.investigate(caseId,id));}
 resolve(caseId,decision){const c=this.world.narrative.cases.find(c=>c.id===caseId);requireThat(c&&c.place===this.player.position,'Debes estar en el lugar del caso');return clone(this.world.resolveCase(caseId,decision));}
 save(){return {format:'swarm-game-1',player:clone(this.player),world:this.world.snapshot()};}
 static restore(data){requireThat(data?.format==='swarm-game-1'&&data.player,'Partida de juego inválida');return new GameSession(importWorld(JSON.stringify(data.world)),data.player);}
}
export function mysteryDemo(){const g=new GameSession();g.openCase('conflict');return g;}
// Renderer-independent normalized-to-world mapping; Three.js objects are injected by callers.
export function positions3D(view,{scale=1}={}){requireThat(Number.isFinite(scale)&&scale>0,'Escala inválida');return view.agents.flatMap(a=>{const p=view.map.nodes[a.position];return p?[{id:a.id,x:p[0]*scale,y:0,z:p[1]*scale}]:[]});}
export function syncThree(view,objects,{scale=1}={}){for(const p of positions3D(view,{scale})){const obj=objects.get(p.id);if(obj?.position?.set)obj.position.set(p.x,p.y,p.z);}}
