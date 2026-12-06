"""DOM smoke test of the actual UI and modules without HTTP; requires Playwright.
Uses temporary blob modules in an empty document, not a local server. HTTP integration
and persisted browser storage are tested separately by test-browser.py.
"""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
html=(root/'index.html').read_text(encoding='utf-8')
markup,source=html.split('<script type="module">',1);source=source.split('</script>',1)[0]
markup=re.sub(r'<link\b[^>]*href="studio\.css"[^>]*>',lambda _: '<style>'+ (root/'studio.css').read_text(encoding='utf-8')+'</style>',markup,count=1)+'</body></html>'
pattern=re.compile(r'''(from\s*)["']\./([\w-]+\.mjs)["']''')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda dialog:dialog.accept());page.set_content(markup)
    cache={}
    def module(name):
        if name not in cache:
            text=pattern.sub(lambda m:m[1]+repr(module(m[2])),(root/name).read_text(encoding='utf-8'))
            cache[name]=page.evaluate('(text)=>URL.createObjectURL(new Blob([text],{type:"text/javascript"}))',text)
        return cache[name]
    source=pattern.sub(lambda m:m[1]+repr(module(m[2])),source)
    page.add_script_tag(content=source,type='module');page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 0')")
    page.click('#step');assert 'Turno 1' in page.locator('#stats').inner_text();page.click('#theme');assert page.locator('html').evaluate("el=>el.classList.contains('light')");page.click('#theme')
    page.fill('#agentSearch','Ines');assert page.locator('#agents .agent').count()==1;page.click('#agents .agent button');assert page.locator('#editName').input_value()=='Inés';page.fill('#agentSearch','');assert page.locator('#agents .agent').count()==12
    page.select_option('#mapPlace','bosque');assert 'Bosque' in page.locator('#mapDetail').inner_text();page.select_option('#mapZoom','2');assert page.locator('#map').evaluate("el=>el.style.width")=='200%';page.select_option('#mapZoom','1');page.locator('#map .map-node').first.focus();page.keyboard.press('Enter');assert 'Plaza' in page.locator('#mapDetail').inner_text()
    page.select_option('#eventPlace','plaza');page.fill('#event','Campanas');page.click('#inject');page.select_option('#editId','0');page.click('#memoryGraph');assert page.locator('#knowledgeGraph [data-knowledge-node]').count()>=1;page.locator('#knowledgeGraph [data-knowledge-node]').first.click();assert 'Elena' in page.locator('#knowledgeDetail').inner_text()
    page.click('#strategyAssign');assert 'provisiones' in page.locator('#strategyResult').inner_text();page.click('#researchRun');assert page.locator('#researchSummary > div').count()==5;assert page.locator('#researchChart polyline').count()==2
    page.evaluate('window.scrollTo(0,0)');page.screenshot(path=os.environ.get('SWARM_SCREENSHOT','/tmp/swarm-rc7-desktop.png'))
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');page.screenshot(path='/tmp/swarm-rc7-mobile.png');assert not errors,errors;browser.close();print('OK: offline Chromium DOM, motor, temas, búsqueda, mapa y teclado, grafo, estrategia, investigación y ancho móvil')
