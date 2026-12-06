import {compare,modes} from './professional.mjs';
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
export function summarize(a){const avg=mean(a);return {mean:avg,sd:a.length>1?Math.sqrt(a.reduce((s,x)=>s+(x-avg)**2,0)/(a.length-1)):0,min:Math.min(...a),max:Math.max(...a)};}
export function research(snapshot,{kind,hours=24,seeds=[404,405,406]}={}){
 if(!Object.hasOwn(modes,kind)||!Number.isInteger(hours)||hours<1||hours>72||!Array.isArray(seeds)||seeds.length<1||seeds.length>8||new Set(seeds).size!==seeds.length||seeds.some(x=>!Number.isInteger(x)||x<0||x>4294967295)||snapshot.agents.length*hours*seeds.length*2>300000)throw Error('Experimento inválido: 1–8 semillas únicas, 1–72 horas, máximo 300.000 agente-turnos');
 const runs=seeds.map(seed=>compare(snapshot,kind,hours,seed));const keys=Object.keys(runs[0].baseline);
 const aggregate=items=>Object.fromEntries(keys.map(k=>[k,{baseline:summarize(items.map(r=>r.baseline[k])),scenario:summarize(items.map(r=>r.scenario[k])),delta:summarize(items.map(r=>r.scenario[k]-r.baseline[k]))}]));
 return {version:1,kind,hours,seeds:[...seeds],event:runs[0].text,initial:JSON.parse(JSON.stringify(snapshot)),runs,summary:aggregate(runs),timeline:Array.from({length:hours},(_,i)=>({hour:i+1,metrics:aggregate(runs.map(r=>r.rows[i]))})),warning:'Experimento heurístico. Las diferencias y dispersiones describen el modelo, no predicen resultados reales.'};
}
export function researchCSV(r){return ['seed,hour,metric,baseline,scenario,delta',...r.runs.flatMap(run=>run.rows.flatMap(row=>Object.keys(row.baseline).map(k=>[run.seed,row.hour,k,row.baseline[k],row.scenario[k],row.scenario[k]-row.baseline[k]].join(','))))].join('\n');}
