"""Chromium DOM + actual loopback API via a test-only Python HTTP transport.
This deliberately does not exercise native browser HTTP, browser-origin enforcement,
or persistent browser storage. test-browser.py covers those on an unrestricted machine.
"""
import os,re,sys,subprocess,tempfile,json,time
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from playwright.sync_api import sync_playwright
from sdk.client import SwarmClient
root=Path(__file__).resolve().parent
html=(root/'index.html').read_text(encoding='utf-8');markup,source=html.split('<script type="module">',1);source=source.split('</script>',1)[0]
markup=re.sub(r'<link\b[^>]*href="studio\.css"[^>]*>',lambda _: '<style>'+ (root/'studio.css').read_text(encoding='utf-8')+'</style>',markup,count=1)+'</body></html>'
pattern=re.compile(r'''(from\s*)["']\./([\w-]+\.mjs)["']''')
with tempfile.TemporaryDirectory() as d:
    p=subprocess.Popen([sys.executable,'server.py'],cwd=root,env={**os.environ,'SWARM_STATE_FILE':d+'/state.json'},stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
    try:
        assert 'SWARM-404:' in p.stdout.readline();token=p.stdout.readline().strip().split(': ',1)[1];client=SwarmClient(token)
        def http(path,method,headers,body):
            if not isinstance(path,str) or not path.startswith('/api/'): raise ValueError('Ruta fuera del adaptador de prueba')
            headers={**headers,'Origin':'http://127.0.0.1:8040'}
            req=Request('http://127.0.0.1:8040'+path,method=method,headers=headers,data=body.encode() if body is not None else None)
            try:
                with urlopen(req,timeout=10) as r: return {'status':r.status,'text':r.read().decode()}
            except HTTPError as r: return {'status':r.code,'text':r.read().decode()}
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda dialog:dialog.accept());page.set_content(markup)
            page.expose_function('swarmTestHttp',http)
            page.evaluate('''() => {window.fetch = async (path,options={})=>{const r=await window.swarmTestHttp(String(path),options.method||'GET',Object.fromEntries(new Headers(options.headers||{})),options.body??null);return new Response(r.text,{status:r.status,headers:{'Content-Type':'application/json'}})}}''')
            cache={}
            def module(name):
                if name not in cache:
                    text=pattern.sub(lambda m:m[1]+repr(module(m[2])),(root/name).read_text(encoding='utf-8'));cache[name]=page.evaluate('(text)=>URL.createObjectURL(new Blob([text],{type:"text/javascript"}))',text)
                return cache[name]
            page.add_script_tag(content=pattern.sub(lambda m:m[1]+repr(module(m[2])),source),type='module')
            page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 0')")
            page.fill('#sdkToken',token);page.click('#sdkPull');page.wait_for_function("document.getElementById('sdkStatus').textContent.includes('descargado')")
            page.click('#step');page.click('#sdkPush');page.wait_for_function("document.getElementById('sdkStatus').textContent.includes('guardado')");assert client.status()['tick']==1
            page.fill('#cpName','Inicio');page.click('#cpCreate');page.wait_for_function("document.getElementById('cpStatus').textContent.includes('1 de 5')");assert len(client.checkpoints())==1
            page.click('#sdkAuto');page.click('#step');deadline=time.monotonic()+12
            while client.status()['tick']<2 and time.monotonic()<deadline: page.wait_for_timeout(200)
            assert client.status()['tick']==2;page.wait_for_function("document.getElementById('sdkStatus').textContent.includes('Sincronizado')")
            client.step(1);page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 3')")
            page.click('#sdkPause');page.click('#cpRestore');page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 1')");assert client.status()['tick']==1
            # Both sides change before enabling auto sync; neither can overwrite the other.
            page.click('#step');client.event('Conflicto de revisión',.3,'plaza');page.click('#sdkAuto');page.wait_for_function("document.getElementById('sdkStatus').textContent.includes('Conflicto')");assert client.status()['tick']==1;assert 'Turno 2' in page.locator('#stats').inner_text();assert not errors,errors
            browser.close();print('OK: Chromium DOM + real API through test adapter: pull, push, checkpoint, auto push/pull, restore, conflict')
    finally:p.terminate();p.wait(timeout=5);p.stdout.close()
