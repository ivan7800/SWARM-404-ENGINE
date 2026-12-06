// Bounded GOAP over abstract resource conditions; execution uses actual world movement.
export const objectives=['provisiones','reserva','cooperacion'];
const actions=[
 {id:'trabajar',cost:2,requires:[],adds:['dinero']},
 {id:'comprar',cost:1,requires:['dinero','mercado'],adds:['comida']},
 {id:'ahorrar',cost:3,requires:[],adds:['reserva']},
 {id:'ayudar',cost:1,requires:['comida','aliado'],adds:['cooperacion']}
];
export function searchPlan(initial,goal){const q=[{facts:new Set(initial),steps:[],cost:0}],seen=new Set();while(q.length){q.sort((a,b)=>a.cost-b.cost);const n=q.shift(),key=[...n.facts].sort().join('|');if(seen.has(key))continue;seen.add(key);if(n.facts.has(goal))return n.steps;for(const a of actions){if(a.requires.every(x=>n.facts.has(x))&&a.adds.some(x=>!n.facts.has(x)))q.push({facts:new Set([...n.facts,...a.adds]),steps:[...n.steps,a.id],cost:n.cost+a.cost});}}return null;}
export function assignStrategy(s,id,objective){const a=s.agents[id];if(!a||!objectives.includes(objective))throw Error('Estrategia inválida');return a.strategy={objective,status:'active',since:s.tick,steps:[],reason:'asignada'};}
function ally(s,a){return s.agents.find(b=>b!==a&&(a.trust[b.id]??0)>=.3&&b.hunger>.45);}
export function strategyAction(s,a,work){const st=a.strategy;if(!st||st.status!=='active')return null;const price=s.market.price,b=st.objective==='cooperacion'?ally(s,a):null;const facts=[];if(a.money>=price)facts.push('dinero');if(s.market.food>0)facts.push('mercado');if(a.food>=(st.objective==='provisiones'?3:1))facts.push('comida');if(a.money>=30)facts.push('reserva');if(b)facts.push('aliado');const goal=st.objective==='provisiones'?'comida':st.objective;const steps=searchPlan(facts,goal);st.steps=steps??[];if(steps===null){st.reason='recursos o aliado no disponible';return null;}if(!steps.length){st.status='done';st.reason='objetivo alcanzado';return null;}const action=steps[0],target=action==='comprar'?'mercado':action==='ayudar'?b.position:work;if((s.world.hazards[target]??0)>.65){st.reason='destino peligroso';return null;}st.reason='plan activo';return {action:action==='comprar'?'compra provisiones':action==='ayudar'?'comparte provisiones':'trabaja',target};}
export function executeStrategy(s,a){if(a.action==='compra provisiones'&&a.position==='mercado'&&a.money>=s.market.price&&s.market.food>0){a.money-=s.market.price;s.market.food--;a.food++;}if(a.action==='comparte provisiones'&&a.food>0){const b=ally(s,a);if(b&&b.position===a.position){a.food--;b.food++;a.strategy.status='done';a.strategy.reason='provisiones entregadas';}}}
