// UX helpers. Presentation-only search and wizard validation.
export const sections=Object.freeze([
 ['projects','Proyectos','Projects','biblioteca guardar duplicar recuperar','library save clone recovery'],
 ['dashboard','Simulación','Simulation','turno crear mundo plantilla','turn world template'],
 ['world','Mapa','Map','ubicaciones rutas habitantes','locations routes residents'],
 ['population','Habitantes','Residents','personajes población npc','characters population npc'],
 ['studio','Editores','Editors','personajes lugares atributos','characters places attributes'],
 ['social','Relaciones','Relationships','confianza grafo','trust network'],
 ['planning','Estrategias','Strategies','objetivos planificación','goals planning'],
 ['knowledge','Memoria','Memory','recuerdos conocimiento','memories knowledge'],
 ['chat','Conversaciones','Conversations','hablar inteligencia ollama','chat intelligence ollama'],
 ['narrative','Narrativa','Narrative','casos investigación historia','cases investigation story'],
 ['documents','Documentos','Documents','importar texto pdf','import text pdf'],
 ['research','Investigación','Research','experimento comparar semillas','experiment compare seeds'],
 ['reports','Informes','Reports','riesgo análisis exportar pdf','risk analysis export pdf'],
 ['sync','Sincronización','Synchronization','api copias restaurar','api backup restore'],
 ['events','Registro','Timeline','acontecimientos cronología','events chronology']
]);
const norm=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function searchWorkspace(query,{agents=[],projects=[],lang='es'}={}){
 const q=norm(query).trim().slice(0,200),all=sections.map(([id,es,en,k1,k2])=>({type:'section',id,label:lang==='en'?en:es,search:es+' '+en+' '+k1+' '+k2}));
 if(q){for(const a of agents)all.push({type:'agent',id:a.id,label:a.name,search:a.name+' '+a.job+' '+a.faction+' #'+a.id});for(const p of projects)all.push({type:'project',id:p.id,label:p.name,search:p.name+' '+p.description});}
 const result=all.filter(x=>!q||q.split(/\s+/).every(t=>norm(x.search).includes(t))).sort((a,b)=>{if(!q)return 0;const score=x=>norm(x.label)===q?0:norm(x.label).startsWith(q)?1:norm(x.label).includes(q)?2:3;return score(a)-score(b);}).slice(0,30);
 return result.map(({search,...x})=>x);
}
export function wizardSpec(v){
 const name=String(v.name??'').trim(),description=String(v.description??'').trim(),kind=String(v.kind??'');
 if(!name||name.length>80||description.length>500)throw Error('Nombre de 1–80 caracteres; descripción de hasta 500.');
 if(!['current','village','community','crisis','fantasy','scifi','city','novel','custom'].includes(kind))throw Error('Plantilla no válida.');
 const result={name,description,kind};
 if(kind==='custom'){const count=Number(v.count),seed=Number(v.seed),prefix=String(v.prefix??'').trim();if(String(v.count??'').trim()===''||String(v.seed??'').trim()===''||!Number.isInteger(count)||count<1||count>1000||!Number.isInteger(seed)||seed<0||seed>4294967295||!prefix||prefix.length>60)throw Error('Población 1–1000, semilla 0–4294967295 y prefijo de 1–60 caracteres.');Object.assign(result,{count,seed,prefix});}
 return result;
}
export function appendNotice(list,notice,max=40){if(!notice.text||list[0]?.text===notice.text&&list[0]?.source===notice.source)return list;return [notice,...list].slice(0,max);}
