"""Optional browser smoke test: pip install playwright; playwright install chromium."""
import os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
with tempfile.TemporaryDirectory() as d:
 p=subprocess.Popen([sys.executable,'server.py'],env={**os.environ,'SWARM_STATE_FILE':d+'/state.json'},stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
 try:
  p.stdout.readline(); token=p.stdout.readline().strip().split(': ',1)[1]
  with sync_playwright() as pw:
   browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda dialog:dialog.accept())
   page.goto('http://127.0.0.1:8040');page.wait_for_function("document.getElementById('stats').textContent.length > 0");before=page.locator('#stats').inner_text();page.click('#step');assert page.locator('#stats').inner_text()!=before
   page.click('#theme');assert page.locator('html').evaluate("el=>el.classList.contains('light')");page.click('#theme');page.fill('#sdkToken',token);page.click('#sdkPull');page.wait_for_function("document.getElementById('sdkStatus').textContent.includes('descargado')");page.click('#step');page.click('#sdkPush');page.wait_for_function("document.getElementById('sdkStatus').textContent.includes('guardado')");page.click('#proRun');assert 'baseline' in page.locator('#proResult').inner_text();page.click('#researchRun');assert 'summary' in page.locator('#researchResult').inner_text();assert page.locator('#researchChart polyline').count()==2;page.click('#researchRepeat');assert 'summary' in page.locator('#researchResult').inner_text();page.fill('#cpName','Inicio');page.click('#cpCreate');page.wait_for_function("document.getElementById('cpStatus').textContent.includes('1 de 5')");page.click('#sdkAuto');page.click('#step');page.wait_for_function("document.getElementById('sdkStatus').textContent.includes('Sincronizado')");
   from sdk.client import SwarmClient
   import time
   client=SwarmClient(token);deadline=time.monotonic()+10
   while client.status()['tick']<2 and time.monotonic()<deadline: time.sleep(.2)
   assert client.status()['tick']==2;client.step(1);page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 3')");page.click('#sdkPause');page.click('#cpRestore');page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 1')");page.goto('http://127.0.0.1:8040/game.html');page.wait_for_selector('.person');page.click('#save');page.wait_for_function("document.getElementById('status').textContent.includes('guardada')");page.click('#wait');page.click('#load');assert page.locator('#stats .stat').first.locator('strong').inner_text()=='0';page.goto('http://127.0.0.1:8040');page.wait_for_function("document.getElementById('stats').textContent.length > 0");page.screenshot(path=os.environ.get('SWARM_SCREENSHOT','/tmp/swarm-browser.png'),full_page=False);page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors
   # Browser transport fixture: verify that real UI stages send the prior analyses.
   sent=[]
   page.route('**/api/models',lambda route:route.fulfill(json={'models':['fixture-model']}))
   def council_response(route):
    data=route.request.post_data_json;sent.append(data)
    route.fulfill(json={'text':'Fixture '+data['role'],'truncated':False})
   page.route('**/api/council',council_response)
   page.goto('http://127.0.0.1:8040/council.html');page.wait_for_function("document.getElementById('edition').textContent.includes('DESKTOP')")
   page.click('#example');page.click('#detect');page.wait_for_function("document.getElementById('model').value==='fixture-model'")
   page.click('#start');page.click('#run');page.wait_for_function("document.getElementById('status').textContent.includes('Equipo completado')")
   assert [x['role'] for x in sent]==['research','architect','creative','audit','verify','synthesis'];assert [len(x['previous']) for x in sent]==list(range(6));assert page.locator('#results .result').count()==6
   assert not errors,errors;browser.close();print('OK: Chromium, avance, tema, SDK pull/push, experimento y ancho móvil')
 finally:p.terminate();p.wait(timeout=5);p.stdout.close()
