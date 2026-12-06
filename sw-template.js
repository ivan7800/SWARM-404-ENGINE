/* Cache only the static, explicitly listed app assets; never API calls or user data. */
const PREFIX='swarm404:'+self.registration.scope+':';
const CACHE=PREFIX+'__BUILD_HASH__';
const FILES=__FILES__;
const root=new URL(self.registration.scope);
const urls=new Set(FILES.map(f=>new URL(f,root).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request;if(req.method!=='GET')return;
 const u=new URL(req.url);if(u.origin!==root.origin)return;
 let target=u.href;
 if(req.mode==='navigate'&&u.pathname===root.pathname)target=new URL('index.html',root).href;
 else if(req.mode==='navigate'&&['index.html','game.html','council.html'].some(f=>u.pathname===new URL(f,root).pathname)){u.search='';target=u.href;}
 if(!urls.has(target))return;
 event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(target))||fetch(req)));
});
