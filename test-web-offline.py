"""Web edition DOM test with blob modules, no native navigation or persistent storage claims."""
import os,re
from playwright.sync_api import sync_playwright
from build_web import build
root=build();pattern=re.compile(r'''(from\s*)["']\./([\w-]+\.mjs)["']''')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
    def mount(name,css,entry=None):
        page.goto('about:blank');html=(root/name).read_text(encoding='utf-8');html=re.sub(r'<link\b[^>]*href="'+re.escape(css)+r'"[^>]*>',lambda _: '<style>'+ (root/css).read_text(encoding='utf-8')+'</style>',html,count=1);html=re.sub(r'<link\b[^>]*(?:manifest|icon)[^>]*>','',html)
        if entry:html=re.sub(r'<script type="module" src="'+entry+r'"></script>','',html);source='import '+repr(entry)+';'
        else:html,source=html.split('<script type="module">',1);source=source.split('</script>',1)[0];html+='</body></html>'
        page.set_content(html);page.evaluate("document.documentElement.dataset.edition='web';window.apiRequests=[];window.fetch=(...args)=>{apiRequests.push(String(args[0]));return Promise.reject(Error('Unexpected network'));};const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))}})")
        cache={}
        def module(n):
            if n not in cache:
                code=pattern.sub(lambda m:m[1]+repr(module(m[2])),(root/n).read_text(encoding='utf-8'));cache[n]=page.evaluate('(text)=>URL.createObjectURL(new Blob([text],{type:"text/javascript"}))',code)
            return cache[n]
        if entry:source='import '+repr(module(entry))+';'
        else:source=pattern.sub(lambda m:m[1]+repr(module(m[2])),source)
        page.add_script_tag(content=source,type='module')
    mount('index.html','studio.css');page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 0')");assert page.locator('#editionLabel').inner_text()=='WEB ENGINE';assert page.locator('#sdkPush').is_disabled();assert page.locator('#docAI').is_disabled();assert page.locator('#models').is_disabled()
    page.click('#step');page.click('#save');page.click('#step');page.click('#load');assert 'Turno 1' in page.locator('#stats').inner_text()
    page.select_option('#template','scifi');page.click('#applyTemplate');assert page.locator('#agents .agent').count()==24;page.click('#run');page.click('#researchRun');assert page.locator('#researchSummary > div').count()==5
    page.locator('details summary').first.click();page.fill('#worldCount','35');page.fill('#worldPrefix','NPC');page.click('#createWorld');assert '35 habitantes' in page.locator('#agentPage').inner_text();page.fill('#question','¿Qué sabes?');page.click('#ask');page.wait_for_function("document.getElementById('aiStatus').textContent.includes('heurístico')");page.fill('#memoryQuery','bosque');page.click('#memorySearch');page.wait_for_function("document.getElementById('memoryResult').textContent.includes('léxico')");assert page.evaluate('apiRequests.length')==0
    page.evaluate('scrollTo(0,0)');page.screenshot(path=os.environ.get('SWARM_WEB_SCREENSHOT','/tmp/swarm-web.png'));page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');page.screenshot(path='/tmp/swarm-web-mobile.png')
    mount('game.html','game.css','game-ui.mjs');page.wait_for_selector('.person');assert page.locator('#model').is_disabled();page.get_by_role('button',name='Hablar',exact=True).first.click();page.wait_for_function("document.getElementById('dialogue').textContent.includes('[heurístico]')");page.click('#wait');page.click('#save');page.click('#wait');page.click('#load');assert page.locator('#stats .stat').first.locator('strong').inner_text()=='1';assert page.evaluate('apiRequests.length')==0;assert not errors,errors;browser.close();print('OK: web DOM, custom world, save/load with mocked storage, research, game, mobile, zero API calls')
