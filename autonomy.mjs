// Bounded utility planning. Model advice is optional, never executable code.
const goals=['alimentarse','recuperarse','seguridad','trabajar','socializar','vigilar'];
export function candidates(s,a,work,map){const hour=s.tick%24, risk=s.world.hazards[a.position]??0;const home='casa';const safe=['plaza','taberna','bosque'].sort((x,y)=>(s.world.hazards[x]??0)-(s.world.hazards[y]??0));return [
 ['alimentarse','come',home,a.food>0||(a.money>=s.market.price&&s.market.food>0)?a.hunger*1.6:-1],
 ['recuperarse','descansa',home,(1-a.energy)*1.1+(hour<7||hour>=22?.65:0)],
 ['seguridad','se refugia',home,a.fear*1.25+risk*.4],
 ['trabajar','trabaja',work,(hour>=8&&hour<16?.85:.05)+(a.money<10?.25:0)],
 ['socializar','socializa',safe[0],.25+a.sociability*.4],
 ['vigilar','vigila','iglesia',a.faction==='culto'?.7:-1]
 ].map(([goal,action,target,score])=>({goal,action,target,score:score-(target!=='casa'?(s.world.hazards[target]??0)*(1-a.courage):0)}));}
export function plan(s,a,work,map){const list=candidates(s,a,work,map);const emergency=a.hunger>.8&&list[0].score>=0?list[0]:a.energy<.15?list[1]:a.fear>.85?list[2]:null;const advice=a.advice;const best=emergency??list.reduce((best,c)=>{const weight=x=>x.score+(x.score>=0&&advice?.until>=s.tick&&advice.goal===x.goal?.18:0)+(x.score>=0&&a.goal?.goal===x.goal&&a.action==='en camino'?.08:0);return weight(c)>weight(best)?c:best;});a.goal={goal:best.goal,target:best.target,since:a.goal?.goal===best.goal?a.goal.since:s.tick,reason:emergency?'necesidad crítica':'utilidad contextual'};return best;}
export function acceptAdvice(s,id,goal){const a=s.agents[id];if(!a||!goals.includes(goal))throw Error('Objetivo inválido');a.advice={goal,until:s.tick+6};return a.advice;}
export async function suggest(s,id,model,{fetcher=globalThis.fetch}={}){const a=s.agents[id];if(!a||!model)throw Error('Agente o modelo inválido');const tick=s.tick;const r=await fetcher('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),body:JSON.stringify({model,context:{job:a.job,faction:a.faction,hunger:a.hunger,energy:a.energy,fear:a.fear},message:'Selecciona exactamente una palabra de esta lista, sin explicación: '+goals.join(', '),history:[]})});if(!r.ok)throw Error('Modelo no disponible');const d=await r.json();const goal=typeof d.text==='string'?d.text.trim().toLowerCase():'';if(!goals.includes(goal)||s.tick!==tick||s.agents[id]!==a)throw Error('Consejo inválido o estado cambiado');return acceptAdvice(s,id,goal);}
