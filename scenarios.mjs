// Deterministic scenario layer. No external dependencies, no new RNG consumption.
const clamp=(x,min=0,max=100)=>Math.max(min,Math.min(max,x));
const definitions={
 village:{title:'Terror cósmico',description:'La exposición a amenazas deteriora la cordura; el descanso y la atención clínica favorecen la recuperación.',resources:{cordura:[86,'Cordura'],influencia:[18,'Influencia del culto']},actions:{ritual:{label:'Investigar el fenómeno',cost:5},refugio:{label:'Organizar refugios',cost:8}}},
 fantasy:{title:'Reino medieval',description:'El trabajo artesanal y el comercio sostienen el tesoro; los guardias protegen la estabilidad, y las crisis erosionan la legitimidad.',resources:{tesoro:[65,'Tesoro'],legitimidad:[76,'Legitimidad']},actions:{mercado:{label:'Financiar una feria',cost:12},guardia:{label:'Reforzar la guardia',cost:15}}},
 scifi:{title:'Colonia espacial',description:'La población consume oxígeno y energía. Los técnicos sostienen el suministro; la escasez afecta a la energía y al miedo.',resources:{oxigeno:[82,'Oxígeno'],energia:[85,'Energía de la colonia']},actions:{recarga:{label:'Recargar oxígeno',cost:15},reparacion:{label:'Reparar generadores',cost:10}}},
 city:{title:'Ciudad moderna',description:'El empleo efectivo y los servicios públicos sostienen el bienestar; las interrupciones y el desempleo lo deterioran.',resources:{servicios:[78,'Servicios'],empleo:[72,'Empleo efectivo']},actions:{servicio:{label:'Invertir en servicios',cost:20},empleos:{label:'Impulsar empleo',cost:15}}},
 crisis:{title:'Supervivencia',description:'Las reservas y la protección de refugios limitan el hambre y el miedo. Los agricultores reponen suministros; las amenazas degradan la protección.',resources:{reservas:[65,'Reservas'],refugios:[60,'Protección de refugios']},actions:{racion:{label:'Distribuir raciones',cost:12},proteger:{label:'Reforzar refugios',cost:10}}},
 novel:{title:'Creación literaria',description:'Las tensiones, vínculos y casos abiertos generan presión narrativa. La cohesión amortigua los conflictos y facilita la reconciliación.',resources:{tension:[30,'Tensión narrativa'],cohesion:[70,'Cohesión']},actions:{conflicto:{label:'Introducir un conflicto',cost:4},conciliar:{label:'Propiciar reconciliación',cost:5}}}
};
export const scenarioKinds=Object.freeze(Object.keys(definitions));
export function scenarioDefinition(kind){if(!Object.hasOwn(definitions,kind))throw Error('Escenario desconocido');return definitions[kind];}
export function attachScenario(s,kind){const def=scenarioDefinition(kind);s.scenario={kind,version:1,resources:Object.fromEntries(Object.entries(def.resources).map(([k,v])=>[k,v[0]])),budget:100,lastAction:null};return s;}
export function validateScenario(value,tick){
 if(!value||typeof value!=='object'||Array.isArray(value)||!scenarioKinds.includes(value.kind)||value.version!==1)throw Error('Estado inválido: escenario');
 const def=scenarioDefinition(value.kind),keys=Object.keys(def.resources);
 if(Object.keys(value).some(k=>!['kind','version','resources','budget','lastAction'].includes(k))||!value.resources||typeof value.resources!=='object'||Array.isArray(value.resources)||Object.keys(value.resources).length!==keys.length||keys.some(k=>!Object.hasOwn(value.resources,k)||!Number.isFinite(value.resources[k])||value.resources[k]<0||value.resources[k]>100)||!Number.isFinite(value.budget)||value.budget<0||value.budget>100)throw Error('Estado inválido: recursos del escenario');
 const a=value.lastAction;if(a!==null&&(!a||typeof a!=='object'||Array.isArray(a)||!Object.hasOwn(def.actions,a.id)||!Number.isSafeInteger(a.tick)||a.tick<0||a.tick>tick||Object.keys(a).some(k=>!['id','tick'].includes(k))))throw Error('Estado inválido: intervención del escenario');
}
function fraction(s,fn){return s.agents.reduce((n,a)=>n+(fn(a)?1:0),0)/Math.max(1,s.agents.length);}
function adjust(a,k,n){a[k]=clamp(a[k]+n,0,1);}
export function advanceScenario(s){
 const sc=s.scenario;if(!sc)return;const r=sc.resources,n=s.agents.length;if(!n)return;
 const working=job=>fraction(s,a=>a.job===job&&a.action==='trabaja');
 const work=fraction(s,a=>a.action==='trabaja'),rest=fraction(s,a=>a.action==='descansa');
 const fear=s.agents.reduce((v,a)=>v+a.fear,0)/n,threat=s.threat;
 const food=s.market.food/Math.max(1,n);
 switch(sc.kind){
 case 'village':{
  const cult=fraction(s,a=>a.faction==='culto'&&a.position==='iglesia');
  r.cordura=clamp(r.cordura+rest*.8+working('medico')*2-fear*1.1-threat*1.2);
  r.influencia=clamp(r.influencia+cult*3+threat*.5-working('guardia')*1.4-.08);
  for(const a of s.agents){adjust(a,'fear',(1-r.cordura/100)*.018*(1-a.courage)+(a.faction==='civil'?r.influencia/100*.008:0));}
  break;}
 case 'fantasy':
  r.tesoro=clamp(r.tesoro+working('artesano')*2.5+working('comerciante')*3-.25-threat*.4);
  r.legitimidad=clamp(r.legitimidad+working('guardia')*2+(r.tesoro/100-.5)*.8-threat*1.1);
  for(const a of s.agents)if(a.action==='trabaja'){a.money=clamp(a.money+(r.legitimidad>=60?1:0)-(r.tesoro<15?1:0),0,Number.MAX_SAFE_INTEGER);}
  break;
 case 'scifi':
  r.oxigeno=clamp(r.oxigeno-0.65-Math.min(1.5,n/100)*.4+working('artesano')*5+working('agricultor')*2);
  r.energia=clamp(r.energia-.8+working('artesano')*6+work*.3);
  for(const a of s.agents){if(r.oxigeno<35){adjust(a,'fear',(35-r.oxigeno)/100*.12);adjust(a,'energy',-(35-r.oxigeno)/100*.16);}if(r.energia<30)adjust(a,'energy',-(30-r.energia)/100*.08);}
  break;
 case 'city':
  r.empleo=clamp(r.empleo+(work*100-r.empleo)*.035*(s.tick%24>=8&&s.tick%24<16?1:.15));
  r.servicios=clamp(r.servicios+working('medico')*3+working('artesano')*2-.25-threat*.8);
  for(const a of s.agents){if(r.servicios<50)adjust(a,'energy',-(50-r.servicios)/100*.045);if(a.action==='trabaja'&&r.empleo>=65)a.money=clamp(a.money+1,0,Number.MAX_SAFE_INTEGER);}
  break;
 case 'crisis':
  r.reservas=clamp(r.reservas-.75+working('agricultor')*5+Math.min(food,3)*.1-threat*.35);
  r.refugios=clamp(r.refugios+working('artesano')*2+working('guardia')*1.5-.18-threat*.75);
  for(const a of s.agents){if(r.reservas<40)adjust(a,'hunger',(40-r.reservas)/100*.08);if(r.refugios<50)adjust(a,'fear',(50-r.refugios)/100*.04*(1-a.courage));}
  break;
 case 'novel':{
  const cases=s.narrative.cases.filter(c=>c.status==='open').length;
  const social=fraction(s,a=>a.action==='socializa'||a.action==='escucha rumor');
  r.tension=clamp(r.tension+fear*.6+cases*.28+threat*.8-social*.8-.16);
  r.cohesion=clamp(r.cohesion+social*1.1-rest*.05-r.tension/100*.35-threat*.4);
  for(const a of s.agents){adjust(a,'fear',r.tension/100*.014-r.cohesion/100*.012);}
  break;}
 }
 sc.budget=clamp(sc.budget+(work*.55+.08));
}
export function interveneScenario(s,id){
 const sc=s.scenario;if(!sc)throw Error('Este mundo utiliza las reglas clásicas');
 const def=scenarioDefinition(sc.kind);if(!Object.hasOwn(def.actions,id))throw Error('Intervención no válida para este escenario');
 const action=def.actions[id];if(sc.budget<action.cost)throw Error('Presupuesto insuficiente');
 const r=sc.resources;
 switch(id){
 case 'ritual':r.influencia=clamp(r.influencia-18);r.cordura=clamp(r.cordura-4);break;
 case 'refugio':r.cordura=clamp(r.cordura+16);for(const a of s.agents)adjust(a,'fear',-.08);break;
 case 'mercado':r.tesoro=clamp(r.tesoro+20);s.market.food=clamp(s.market.food+20,0,Number.MAX_SAFE_INTEGER);break;
 case 'guardia':r.legitimidad=clamp(r.legitimidad+18);s.threat=clamp(s.threat-.12,0,1);break;
 case 'recarga':r.oxigeno=clamp(r.oxigeno+30);break;
 case 'reparacion':r.energia=clamp(r.energia+25);break;
 case 'servicio':r.servicios=clamp(r.servicios+25);break;
 case 'empleos':r.empleo=clamp(r.empleo+18);break;
 case 'racion':if(r.reservas<12)throw Error('Reservas insuficientes');r.reservas=clamp(r.reservas-12);for(const a of s.agents)adjust(a,'hunger',-.12);break;
 case 'proteger':r.refugios=clamp(r.refugios+22);break;
 case 'conflicto':r.tension=clamp(r.tension+18);r.cohesion=clamp(r.cohesion-8);s.event('Surge un conflicto narrativo',.35,null);break;
 case 'conciliar':r.cohesion=clamp(r.cohesion+20);r.tension=clamp(r.tension-12);break;
 }
 sc.budget=clamp(sc.budget-action.cost);sc.lastAction={id,tick:s.tick};
 s.narrative.timeline.push({tick:s.tick,caseId:null,text:'Intervención: '+action.label});if(s.narrative.timeline.length>1000)s.narrative.timeline.shift();
 return action.label;
}
export function scenarioView(s){if(!s.scenario)return null;const sc=s.scenario,def=scenarioDefinition(sc.kind);return {kind:sc.kind,title:def.title,description:def.description,budget:sc.budget,resources:Object.entries(def.resources).map(([id,v])=>({id,label:v[1],value:sc.resources[id]})),actions:Object.entries(def.actions).map(([id,a])=>({id,...a})),lastAction:sc.lastAction};}
