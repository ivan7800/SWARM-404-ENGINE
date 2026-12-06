// Read-only public GitHub evidence collector. No credentials, execution or arbitrary URL requests.
const API='https://api.github.com';
const shaPattern=/^[0-9a-f]{40}$/i;
export const MAX_BLOB=65536,MAX_TREE=20000000;
export function parseRepo(value){
 const raw=String(value??'').trim();
 const m=/^(?:https:\/\/github\.com\/)?([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))\/([A-Za-z0-9_.-]{1,100})\/?$/.exec(raw);
 if(!m)throw Error('Introduce https://github.com/propietario/repositorio o propietario/repositorio.');
 const name=m[2].replace(/\.git$/i,'');
 if(!name||name==='.'||name==='..')throw Error('Repositorio inválido.');
 return {owner:m[1],name,full:m[1]+'/'+name};
}
export function eligible(entry){
 if(!entry||entry.type!=='blob'||!['100644','100755'].includes(entry.mode)||!shaPattern.test(entry.sha)||!Number.isSafeInteger(entry.size)||entry.size<1||entry.size>MAX_BLOB||typeof entry.path!=='string'||entry.path.length>500)return false;
 const p=entry.path.toLowerCase(),parts=p.split('/'),base=parts.at(-1);
 if(parts.some(x=>!x||x==='.'||x==='..'||['node_modules','vendor','.git','dist','build','.venv','coverage'].includes(x))||/(^|[.\-_])(secret|secrets|credentials|private[-_]?key|id_rsa|id_ed25519|token|password)([.\-_]|$)/i.test(base)||base.startsWith('.env')||/\.(pem|key|p12|pfx|lockb|map|min\.js)$/.test(base))return false;
 return /^(readme|license|licence|copying|notice|makefile|dockerfile|agents|changelog)(\.|$)/.test(base)||/\.(md|txt|js|mjs|cjs|ts|tsx|jsx|py|ps1|bat|sh|json|yaml|yml|toml|ini|cfg|html|css|xml|sql|cs|java|go|rs|rb|php|cpp|c|h|gd|lua|vue|svelte)$/.test(base);
}
export function priority(entry){
 const p=entry.path.toLowerCase(),base=p.split('/').at(-1);
 if(/^readme(\.|$)/.test(base)&&!p.includes('/'))return 0;
 if(/^(package\.json|pyproject\.toml|requirements\.txt|cargo\.toml|go\.mod|dockerfile|agents\.md)$/.test(base))return 1;
 if(p.startsWith('.github/workflows/'))return 2;
 if(/(^|\/)(server|main|index|app|engine|game|auth|api|security)\.(py|js|mjs|ts|html|cs|go|rs)$/.test(p))return 3;
 if(/(^|\/)(test|tests|spec)(\/|[-_.])/.test(p))return 4;
 return p.includes('/')?6:5;
}
export function inventory(tree){
 if(!tree||!Array.isArray(tree.tree)||typeof tree.truncated!=='boolean'||tree.tree.length>150000)throw Error('Árbol de GitHub inválido o demasiado grande.');
 const files=tree.tree.filter(eligible).map(({path,sha,size,mode,type})=>({path,sha,size,mode,type})).sort((a,b)=>priority(a)-priority(b)||a.path.localeCompare(b.path));
 return {files,total:tree.tree.filter(x=>x?.type==='blob').length,truncated:tree.truncated};
}
export function observations(tree,inv){
 const paths=tree.tree.filter(x=>x?.type==='blob').map(x=>String(x.path).toLowerCase());
 const checks=[['README en raíz',paths.some(p=>/^readme(\.|$)/.test(p))],['Archivo de licencia en raíz',paths.some(p=>/^(license|licence|copying)(\.|$)/.test(p))],['Workflow GitHub Actions',paths.some(p=>/^\.github\/workflows\/[^/]+\.ya?ml$/.test(p))],['Archivos con nombre/ruta de prueba',paths.some(p=>/(^|\/)(tests?|spec)(\/|[-_.])|\.test\.|\.spec\./.test(p))],['Lockfile reconocido',paths.some(p=>/(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|poetry\.lock|uv\.lock|cargo\.lock|pipfile\.lock|composer\.lock)$/.test(p))]];
 return checks.map(([label,found])=>label+': '+(found?'localizado':inv.truncated?'no visible (árbol parcial)':'no localizado por nombre')+'.');
}
async function github(path,fetcher,limit=MAX_TREE){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
 try{
 const r=await fetcher(API+path,{method:'GET',headers:{Accept:'application/vnd.github+json'},credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
 if(!r.ok){const remaining=r.headers.get('x-ratelimit-remaining');throw Error(r.status===403||r.status===429?'GitHub rechazó la petición o agotó la cuota pública'+(remaining==='0'?' (límite alcanzado)':'')+'.':r.status===404?'Repositorio o archivo no accesible públicamente.':'GitHub HTTP '+r.status);}
 if(!r.body?.getReader)throw Error('Respuesta de GitHub no legible');
 const reader=r.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,text='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit)throw Error('Respuesta de GitHub demasiado grande');text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}finally{await reader.cancel().catch(()=>{});}
 return JSON.parse(text);
 }finally{clearTimeout(timer);}
}
export async function inspectRepo(value,fetcher=fetch,pinnedCommit=null){
 if(pinnedCommit!==null&&!shaPattern.test(pinnedCommit))throw Error('Commit solicitado inválido');
 const repo=parseRepo(value),base='/repos/'+encodeURIComponent(repo.owner)+'/'+encodeURIComponent(repo.name);
 const meta=await github(base,fetcher,1000000);
 if(meta.private!==false||typeof meta.default_branch!=='string'||!meta.default_branch||meta.default_branch.length>250)throw Error('Solo repositorios públicos con rama predeterminada.');
 const commit=await github(base+'/commits/'+encodeURIComponent(pinnedCommit??meta.default_branch),fetcher,2000000);
 if((pinnedCommit!==null&&commit.sha?.toLowerCase()!==pinnedCommit.toLowerCase())||!shaPattern.test(commit.sha)||!shaPattern.test(commit.commit?.tree?.sha))throw Error('No se pudo fijar el commit.');
 const tree=await github(base+'/git/trees/'+commit.commit.tree.sha+'?recursive=1',fetcher),inv=inventory(tree);
 return {...repo,branch:pinnedCommit?'commit fijado':meta.default_branch,commit:commit.sha,treeSha:commit.commit.tree.sha,...inv,observations:observations(tree,inv)};
}
export async function readBlob(repo,entry,fetcher=fetch){
 if(!eligible(entry)||!repo.files.some(f=>f.path===entry.path&&f.sha===entry.sha))throw Error('Archivo fuera del inventario permitido.');
 const parsed=parseRepo(repo.full),data=await github('/repos/'+encodeURIComponent(parsed.owner)+'/'+encodeURIComponent(parsed.name)+'/git/blobs/'+entry.sha,fetcher,200000);
 if(data.sha!==entry.sha||data.encoding!=='base64'||data.size!==entry.size||typeof data.content!=='string')throw Error('Blob inválido.');
 const bytes=Uint8Array.from(atob(data.content.replace(/\s/g,'')),c=>c.charCodeAt(0));
 if(bytes.length!==entry.size)throw Error('Tamaño de blob no coincide.');
 const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(text.includes('\u0000'))throw Error('Contenido binario rechazado.');
 return text;
}
export function excerpt(repo,entry,text,first,last){
 const lines=text.split(/\r?\n/);if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||last<first||last>lines.length)throw Error('Rango de líneas inválido.');
 const body=lines.slice(first-1,last).map((l,i)=>(first+i)+': '+l).join('\n');
 if(body.length>14000)throw Error('Fragmento demasiado largo. Reduce el rango.');
 const source='GitHub público: '+repo.full+'\nCommit: '+repo.commit+'\nRuta: '+entry.path+'\nLíneas '+first+'–'+last+' de '+lines.length+'\nBlob: '+entry.sha+'\n---\n';
 return {name:('GitHub · '+entry.path+' · L'+first+'–'+last).slice(0,180),text:source+body};
}
export function inventoryEvidence(repo){
 return {name:'GitHub · inventario '+repo.full.slice(0,145),text:'Repositorio público: '+repo.full+'\nRama: '+repo.branch+'\nCommit: '+repo.commit+'\nÁrbol: '+repo.treeSha+'\nArchivos blob visibles: '+repo.total+'; candidatos de texto: '+repo.files.length+'; árbol parcial: '+(repo.truncated?'sí':'no')+'\nObservaciones por nombre/ruta, no por contenido:\n'+repo.observations.join('\n')+'\nLa ausencia por nombre no prueba ausencia de funcionalidad. No se han ejecutado pruebas ni leído todos los archivos.'};
}
