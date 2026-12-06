// Presentation helpers: no mutation of simulation state.
export function populationSlice(agents,query='',faction='',page=0,size=24){const normalize=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();const q=normalize(query).trim();const all=agents.filter(a=>(!faction||a.faction===faction)&&normalize(`${a.name} ${a.job} ${a.faction} #${a.id}`).includes(q));const pages=Math.max(1,Math.ceil(all.length/size));page=Math.max(0,Math.min(pages-1,Number.isFinite(page)?Math.trunc(page):0));return {items:all.slice(page*size,(page+1)*size),page,pages,total:all.length};}
export function svgElement(parent,tag,attrs={},text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=String(text);parent.append(e);return e;}
export function activate(el,fn){el.addEventListener('click',fn);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}});}
export function knowledgeLayout(graph){const groups=[graph.nodes.filter(n=>n.type==='agent'),graph.nodes.filter(n=>n.type==='event'),graph.nodes.filter(n=>!['agent','event'].includes(n.type))];const height=Math.max(300,...groups.map(g=>g.length*34+50));const coords=new Map();groups.forEach((g,i)=>g.forEach((n,j)=>coords.set(n.id,{x:[80,350,630][i],y:g.length===1?height/2:30+j*(height-60)/Math.max(1,g.length-1)})));return {height,coords};}
export function drawKnowledge(svg,graph,detail){svg.replaceChildren();const {height,coords}=knowledgeLayout(graph);svg.setAttribute('viewBox',`0 0 760 ${height}`);svg.style.aspectRatio=`760 / ${height}`;for(const e of graph.edges){const a=coords.get(e.from),b=coords.get(e.to);if(a&&b)svgElement(svg,'line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#6f8998','stroke-width':1,opacity:.6});}for(const n of graph.nodes){const p=coords.get(n.id);if(!p)continue;const label=String(n.label??n.id);const w=n.type==='agent'?140:230;const g=svgElement(svg,'g',{'data-knowledge-node':n.id,role:'button',tabindex:'0','aria-label':`${n.type}: ${label}`});svgElement(g,'rect',{x:p.x-w/2,y:p.y-13,width:w,height:26,rx:5,fill:n.type==='agent'?'#225c50':n.type==='event'?'#283c50':'#514564',stroke:'#9aafbd','stroke-width':.5});svgElement(g,'text',{x:p.x,y:p.y+4,'text-anchor':'middle',fill:'#f1f5f6','font-size':11},label.length>30?label.slice(0,29)+'…':label);svgElement(g,'title',{},label);activate(g,()=>{detail.textContent=`${label} · ${graph.edges.filter(e=>e.from===n.id||e.to===n.id).map(e=>e.relation).join(', ')||'Sin enlaces'}`;});}detail.textContent=`${graph.nodes.length} nodos · ${graph.edges.length} enlaces. Selecciona un nodo.`;}
export function researchCards(result,container){container.replaceChildren();const titles={fear:'Miedo',energy:'Energía',hunger:'Hambre',wealth:'Economía',cases:'Casos'};for(const [k,m] of Object.entries(result.summary)){const d=document.createElement('div'),b=document.createElement('strong'),caption=document.createElement('span');const fmt=v=>Number(v).toLocaleString('es-ES',{maximumFractionDigits:3});b.textContent=`${m.delta.mean>0?'+':''}${fmt(m.delta.mean)}`;caption.textContent=`Referencia ${fmt(m.baseline.mean)} · Escenario ${fmt(m.scenario.mean)} · DE diferencia ${fmt(m.delta.sd)}`;d.append(titles[k]??k,b,caption);container.append(d);}}

/* Living Worlds: bounded presentation state, no random numbers consumed by the engine. */
export function appendSample(history,tick,values,limit=120){
 const sample={tick,...values};
 if(history.at(-1)?.tick===tick)history[history.length-1]=sample;else history.push(sample);
 if(history.length>limit)history.splice(0,history.length-limit);
 return history;
}
export function chartPoints(history,key){
 const first=history[0]?.tick??0,last=history.at(-1)?.tick??first;
 return history.map(p=>[44+560*(p.tick-first)/Math.max(1,last-first),146-120*Math.max(0,Math.min(1,p[key]))]);
}
export function portrait(parent,agent){
 const id=agent.id,hue=(id*137+34)%360;
 const svg=svgElement(parent,'svg',{viewBox:'0 0 64 64',class:'agent-portrait','aria-hidden':'true'});
 svgElement(svg,'rect',{width:64,height:64,rx:13,fill:'hsl('+hue+' 27% 24%)'});
 svgElement(svg,'circle',{cx:32,cy:29,r:23,fill:'hsl('+hue+' 38% 36%)'});
 const skin=['#e6b18a','#c98e65','#f1c7a2','#9c684d','#dba57e'][id%5];
 const hair=['#291c24','#482e20','#704c35','#b39b74','#303846'][Math.floor(id/3)%5];
 svgElement(svg,'path',{d:'M8 64 Q10 44 24 43 L40 43 Q54 45 56 64Z',fill:agent.faction==='culto'?'#764c81':'hsl('+hue+' 42% 52%)'});
 svgElement(svg,'path',{d:'M27 37H37V46Q32 51 27 46Z',fill:skin});
 svgElement(svg,'rect',{x:18,y:13,width:28,height:31,rx:13,fill:skin});
 svgElement(svg,'path',{d:id%3===0?'M18 29V17Q22 3 39 10Q50 14 46 28L39 18L25 20Z':id%3===1?'M15 27Q10 7 32 7Q52 7 49 29L43 22L20 18Z':'M18 23Q12 8 31 8Q48 7 47 23L32 14Z',fill:hair});
 for(const x of [26,38])svgElement(svg,'circle',{cx:x,cy:28,r:1.6,fill:'#29252b'});
 svgElement(svg,'path',{d:'M29 36Q32 38 35 36',stroke:'#704739','stroke-width':1.3,fill:'none','stroke-linecap':'round'});
 if(agent.job==='medico')svgElement(svg,'path',{d:'M46 50h10m-5-5v10',stroke:'#fff','stroke-width':2});
 if(agent.job==='guardia')svgElement(svg,'path',{d:'M12 48l6 2v7l-6 4-6-4v-7z',fill:'#e5c27b'});
 return svg;
}
export function timelineEntries(events,narrative,filter='',query=''){
 const norm=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const q=norm(query).trim();
 return [...events.map(e=>({...e,kind:'event'})),...narrative.map(e=>({...e,kind:'story'}))]
 .filter(e=>(!filter||e.kind===filter)&&norm(e.text+' '+(e.place??'')).includes(q))
 .sort((a,b)=>b.tick-a.tick).slice(0,80);
}
