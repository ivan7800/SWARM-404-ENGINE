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
            page.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();}")
            page.wait_for_function("async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r.waiting;}",timeout=30000)
            assert 'UPDATE-QA' not in page.title()
            identity="async worker=>await new Promise((resolve,reject)=>{const channel=new MessageChannel();const timer=setTimeout(()=>reject(Error('No build reply')),4000);channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data);};worker.postMessage({type:'swarm-build-info'},[channel.port2]);})"
            assert page.evaluate('async()=>('+identity+')(navigator.serviceWorker.controller)')['build']==old_hash
            assert page.evaluate('async()=>('+identity+')((await navigator.serviceWorker.getRegistration()).waiting)')['build']==new_hash
            # Keep an uncontrolled observer and close the original tab entirely.
            # Navigation in the same tab can retain an old client in Chromium's BFCache.
            observer=ctx.new_page();observer.goto(url.rsplit('/SWARM-404-ENGINE/',1)[0]+'/')
            page.close()
            observer.wait_for_function("async scope=>{const r=await navigator.serviceWorker.getRegistration(scope);return r?.active?.state==='activated'&&!r.waiting&&!r.installing;}",arg=url,timeout=30000)
            new_cache=old.replace(old_hash,new_hash)
            observer.wait_for_function("async names=>{const k=await caches.keys();return k.includes(names[0])&&!k.includes(names[1]);}",arg=[new_cache,old],timeout=30000)
            cached=observer.evaluate("async ([name,path])=>{const r=await caches.match(path,{cacheName:name});return r?await r.text():'';}",[new_cache,url+'index.html'])
            assert 'UPDATE-QA</title>' in cached, 'Updated cache did not contain the new document'
            page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
            active=observer.evaluate('async scope=>('+identity+')((await navigator.serviceWorker.getRegistration(scope)).active)',url)
            assert active['build']==new_hash,active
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
