/* Cache only the static, explicitly listed app assets; never API calls or user data. */
const PREFIX='swarm404:'+self.registration.scope+':';
const BUILD='__BUILD_HASH__';
const CACHE=PREFIX+BUILD;
const FILES=__FILES__;
const root=new URL(self.registration.scope);
const urls=new Set(FILES.map(f=>new URL(f,root).href));
const hashes=__ASSET_HASHES__;
async function installVerified(){
 const cache=await caches.open(CACHE);
 try{
  // Fetch a version-specific URL, but store under the canonical offline key.
  // Never activate a partially downloaded or mixed-version artifact.
  for(const name of FILES){
   const canonical=new URL(name,root),versioned=new URL(canonical);
   versioned.searchParams.set('swarm-build',CACHE.slice(PREFIX.length));
   const response=await fetch(versioned,{cache:'no-store',credentials:'same-origin',redirect:'error'});
   if(!response.ok)throw Error('Asset unavailable');
   const bytes=await response.arrayBuffer();
   const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(actual!==hashes[name])throw Error('Asset version mismatch');
   // Strip upstream URL, Vary and encoding metadata; cache only verified decoded bytes.
   const headers=new Headers({'Content-Type':response.headers.get('Content-Type')||'application/octet-stream','X-Swarm-Build':BUILD,'Cache-Control':'no-store'});
   await cache.put(canonical.href,new Response(bytes,{status:200,headers}));
  }
 }catch(e){await caches.delete(CACHE);throw e;}
}
self.addEventListener('install',event=>event.waitUntil(installVerified()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data?.type==='swarm-build-info'&&event.ports[0])event.ports[0].postMessage({build:BUILD,cache:CACHE});});
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const u=new URL(req.url);if(u.origin!==root.origin)return;
 let target=u.href;
 if(req.mode==='navigate'&&u.pathname===root.pathname)target=new URL('index.html',root).href;
 else if(req.mode==='navigate'&&['index.html','game.html','council.html'].some(f=>u.pathname===new URL(f,root).pathname)){u.search='';target=u.href;}
 if(!urls.has(target))return;
 event.respondWith(caches.match(target,{cacheName:CACHE}).then(response=>response||new Response('SWARM: recurso de esta versión no disponible. Reinstala la PWA o limpia su caché.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
});
