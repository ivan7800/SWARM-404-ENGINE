"""Native Chromium PWA upgrade, scoped caches and persisted project state."""
import functools,threading,shutil,re,os,hashlib
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
from build_web import build
class NoCache(SimpleHTTPRequestHandler):
    def do_GET(self):
        # Never let file modification timestamps produce 304s in this versioned fixture.
        for header in ('If-Modified-Since','If-None-Match'):
            if header in self.headers:del self.headers[header]
        return super().do_GET()
    def end_headers(self):
        self.send_header('Cache-Control','no-store');super().end_headers()
with TemporaryDirectory() as tmp:
    root=Path(tmp)/'SWARM-404-ENGINE';shutil.copytree(build(),root)
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(NoCache,directory=tmp))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        url=f'http://127.0.0.1:{server.server_port}/SWARM-404-ENGINE/'
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
            ctx=browser.new_context();page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url);page.wait_for_function('navigator.serviceWorker.controller !== null')
            page.wait_for_function("!document.getElementById('projectCreate').disabled")
            page.fill('#projectName','PWA regression');page.click('#projectCreate')
            page.wait_for_function("document.getElementById('projectActive').textContent==='Activo: PWA regression' && !document.getElementById('projectSave').disabled")
            page.click('#step');page.click('#projectSave')
            page.wait_for_function("document.getElementById('projectSaveInfo').textContent.includes('turno 1') && !document.getElementById('projectSave').disabled")
            page.click('#projectClose');page.wait_for_function("document.getElementById('projectActive').textContent==='Sesión libre'")
            old=page.evaluate("async()=>{await caches.open('unrelated-app-test');return (await caches.keys()).find(k=>k.startsWith('swarm404:'));}")
            assert old
            sw=root/'sw.js';source=sw.read_text(encoding='utf-8')
            old_hash=re.search(r"const BUILD='([0-9a-f]{16})'",source).group(1)
            new_hash=hashlib.sha256((old_hash+'-upgrade-fixture').encode()).hexdigest()[:16]
            assert new_hash!=old_hash
            html=root/'index.html';old_digest=hashlib.sha256(html.read_bytes()).hexdigest()
            html.write_text(html.read_text(encoding='utf-8').replace('</title>',' · UPDATE-QA</title>',1),encoding='utf-8')
            new_digest=hashlib.sha256(html.read_bytes()).hexdigest();assert old_digest!=new_digest and old_digest in source
            sw.write_text(source.replace(old_hash,new_hash).replace(old_digest,new_digest),encoding='utf-8')
            identity="async worker=>await new Promise((resolve,reject)=>{if(!worker){resolve(null);return;}const channel=new MessageChannel();const timer=setTimeout(()=>reject(Error('No build reply')),2000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data);};worker.postMessage({type:'swarm-build-info'},[channel.port2]);})"
            # Inspect real worker versions within a single browser operation. Async
            # wait_for_function predicates can race a registration's state transitions.
            wait_identity="""async ({scope,slot,build,identity})=>{
              const identify=identity,deadline=Date.now()+30000;
              let last=null;
              while(Date.now()<deadline){
                const r=await navigator.serviceWorker.getRegistration(scope);
                const worker=slot==='controller'?navigator.serviceWorker.controller:r?.[slot];
                if(worker){
                  try{last=await identify(worker);if(last?.build===build)return last;}catch(e){last=String(e);}
                }
                await new Promise(resolve=>setTimeout(resolve,100));
              }
              throw Error('Expected '+slot+' '+build+'; observed '+JSON.stringify(last));
            }"""
            # Construct the function in Python, not by evaluating arbitrary app data.
            wait_identity=wait_identity.replace('const identify=identity,','const identify=('+identity+'),')
            assert page.evaluate('async()=>('+identity+')(navigator.serviceWorker.controller)')['build']==old_hash
            page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();}")
            page.evaluate(wait_identity,{'scope':url,'slot':'waiting','build':new_hash})
            assert 'UPDATE-QA' not in page.title()
            assert page.evaluate('async()=>('+identity+')(navigator.serviceWorker.controller)')['build']==old_hash
            # Close every controlled page while keeping an out-of-scope observer.
            observer=ctx.new_page();observer.goto(url.rsplit('/SWARM-404-ENGINE/',1)[0]+'/')
            page.close()
            active=observer.evaluate(wait_identity,{'scope':url,'slot':'active','build':new_hash})
            assert active['build']==new_hash,active
            new_cache=old.replace(old_hash,new_hash)
            assert active['cache']==new_cache
            observer.evaluate("""async ([newName,oldName])=>{
                const deadline=Date.now()+30000;
                while(Date.now()<deadline){
                  const keys=await caches.keys();
                  if(keys.includes(newName)&&!keys.includes(oldName))return;
                  await new Promise(resolve=>setTimeout(resolve,100));
                }
                throw Error('Cache retirement incomplete: '+JSON.stringify(await caches.keys()));
            }""",[new_cache,old])
            cached=observer.evaluate("async ([name,path])=>{const r=await caches.match(path,{cacheName:name});return r?await r.text():'';}",[new_cache,url+'index.html'])
            assert 'UPDATE-QA</title>' in cached, 'Updated cache did not contain the new document'
            page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
            response=page.goto(url+'?upgrade='+new_hash)
            print('Navigation response:',response.status,response.headers.get('x-swarm-build'),flush=True)
            assert response.headers.get('x-swarm-build')==new_hash, (response.status,response.headers)
            try:
                page.wait_for_function("navigator.serviceWorker.controller?.state==='activated' && document.title.includes('UPDATE-QA') && !document.getElementById('projectCreate').disabled")
            except Exception:
                print('PWA diagnostics:',page.url,page.title(),page.evaluate("({controller:navigator.serviceWorker.controller?.state,caches:undefined,projectCreate:document.getElementById('projectCreate')?.disabled})"),page.evaluate('caches.keys()'),errors,flush=True)
                raise
            observer.close()
            assert page.evaluate('async()=>('+identity+')(navigator.serviceWorker.controller)')['build']==new_hash
            assert old not in page.evaluate('caches.keys()')
            assert 'unrelated-app-test' in page.evaluate('caches.keys()')
            page.click('#projectOpen');page.wait_for_function("document.getElementById('projectActive').textContent==='Activo: PWA regression' && !document.getElementById('projectSave').disabled")
            assert 'Turno 1' in page.locator('#stats').inner_text()
            ctx.set_offline(True);page.reload();page.wait_for_function("document.title.includes('UPDATE-QA') && !document.getElementById('projectCreate').disabled")
            page.click('#projectOpen');page.wait_for_function("document.getElementById('projectActive').textContent==='Activo: PWA regression' && !document.getElementById('projectSave').disabled")
            assert 'Turno 1' in page.locator('#stats').inner_text()
            assert not errors,errors;browser.close()
            print('RC18: native PWA update, old cache retired, unrelated cache preserved, offline project state retained')
    finally:server.shutdown();server.server_close()
