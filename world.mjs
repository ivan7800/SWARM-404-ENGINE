export const places={plaza:[50,48,'Plaza'],mercado:[33,48,'Mercado'],granja:[12,23,'Granja'],clinica:[72,48,'Clínica'],taller:[33,72,'Taller'],iglesia:[72,23,'Iglesia'],bosque:[90,8,'Bosque'],taberna:[50,72,'Taberna']};
const edges=[['plaza','mercado'],['plaza','clinica'],['plaza','taberna'],['mercado','granja'],['mercado','taller'],['taller','taberna'],['clinica','iglesia'],['iglesia','bosque']];
export function mapNodes(s){const nodes=Object.fromEntries(Object.entries(places).map(([k,v])=>[k,[...v]]));const links=edges.map(x=>[...x]);const homes=[...new Set(s.agents.map(home))];homes.forEach((h,i)=>{const col=i%8,row=Math.floor(i/8);nodes[h]=[8+col*12,86+row*9,`Casa ${i+1}`];links.push([h,'taberna']);});for(const [id,c] of Object.entries(s.world?.custom??{})){if(/^custom-[a-z0-9-]{1,40}$/.test(id)&&Array.isArray(c.node)){nodes[id]=c.node;links.push([id,c.connect]);}}for(const [id,n] of Object.entries(s.world?.layout??{}))if(Object.hasOwn(nodes,id))nodes[id]=n;return {nodes,links};}
export function home(a){return a.family==null?`home-a${a.id}`:`home-f${a.family}`;}
export function route(map,from,to){if(!Object.hasOwn(map.nodes,from)||!Object.hasOwn(map.nodes,to))return [];const adj=new Map();for(const [a,b] of map.links){if(!adj.has(a))adj.set(a,[]);if(!adj.has(b))adj.set(b,[]);adj.get(a).push(b);adj.get(b).push(a);}const q=[[from]],seen=new Set([from]);while(q.length){const p=q.shift(),last=p.at(-1);if(last===to)return p;for(const n of adj.get(last)??[]){if(n!==null&&!seen.has(n)){seen.add(n);q.push([...p,n]);}}}return [];}
export function initWorld(s){s.world??={weather:'despejado',hazards:{}};s.world.hazards??={};for(const a of s.agents){a.position??=a.location==='casa'?home(a):Object.hasOwn(places,a.location)?a.location:'plaza';a.destination??=a.position;}return s;}
export function advanceWeather(s){if(s.tick%6===0){const options=['despejado','nublado','lluvia','niebla'];s.world.weather=options[Math.floor(s.random()*options.length)];}for(const k of Object.keys(s.world.hazards)){s.world.hazards[k]*=.94;if(s.world.hazards[k]<.02)delete s.world.hazards[k];}}
export function move(s,a,target,map){const to=target==='casa'?home(a):target;a.destination=to;map.routes??=new Map();const key=JSON.stringify([a.position,to]);if(!map.routes.has(key))map.routes.set(key,route(map,a.position,to));const path=map.routes.get(key);if(path.length>1){if(!(['lluvia','niebla'].includes(s.world.weather)&&s.random()<.25))a.position=path[1];}const danger=s.world.hazards[a.position]??0;a.fear=Math.min(1,a.fear+danger*(1-a.courage)*.15);return a.position===to;}

/* Validate the whole graph in one pass, including dangling links and isolated components. */
export function validateMap(s){
 const m=mapNodes(s),ids=Object.keys(m.nodes),adj=new Map(ids.map(id=>[id,[]]));
 for(const [a,b] of m.links){if(!adj.has(a)||!adj.has(b)||a===b)throw Error('Mapa inválido: conexión');adj.get(a).push(b);adj.get(b).push(a);}
 const seen=new Set(['plaza']),queue=['plaza'];for(let i=0;i<queue.length;i++)for(const id of adj.get(queue[i]))if(!seen.has(id)){seen.add(id);queue.push(id);}
 if(seen.size!==ids.length)throw Error('Mapa inválido: ubicación aislada');
 for(const a of s.agents)if(!adj.has(a.position)||!adj.has(a.destination))throw Error('Posición inválida');
 for(const id of Object.keys(s.world.hazards))if(!adj.has(id))throw Error('Mapa inválido: peligro sin ubicación');
 for(const c of s.narrative.cases)if(!adj.has(c.place))throw Error('Mapa inválido: caso sin ubicación');
 return m;
}
