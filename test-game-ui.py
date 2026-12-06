"""Chromium smoke test of the actual game UI, using offline blob modules.
Does not validate HTTP navigation or browser storage persistence."""
import os,re
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
pattern=re.compile(r'''(from\s*)["']\./([\w-]+\.mjs)["']''')
html=(root/'game.html').read_text(encoding='utf-8').replace('<link rel="stylesheet" href="game.css">','<style>'+ (root/'game.css').read_text(encoding='utf-8')+'</style>').replace('<script type="module" src="game-ui.mjs"></script>','')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda dialog:dialog.accept());page.set_content(html)
    cache={}
    def module(name):
        if name not in cache:
            text=pattern.sub(lambda m:m[1]+repr(module(m[2])),(root/name).read_text(encoding='utf-8'))
            cache[name]=page.evaluate('(text)=>URL.createObjectURL(new Blob([text],{type:"text/javascript"}))',text)
        return cache[name]
    page.add_script_tag(content='import '+repr(module('game-ui.mjs'))+';',type='module');page.wait_for_selector('.person')
    assert page.locator('.person').count()==12
    page.get_by_role('button',name='Hablar',exact=True).first.click();page.wait_for_function("document.getElementById('dialogue').textContent.includes('[heurístico]')")
    page.get_by_role('button',name='Dar comida',exact=True).first.click();assert '2' in page.locator('#stats .stat').nth(2).inner_text()
    page.get_by_role('button',name='Indicio #1',exact=True).nth(0).click();page.get_by_role('button',name='Indicio #1',exact=True).nth(1).click()
    page.get_by_role('button',name='Conciliar',exact=True).click();assert 'Cerrado: Conciliación' in page.locator('#cases').inner_text()
    page.get_by_role('button',name='Mercado',exact=True).click();assert page.locator('#location').inner_text()=='Mercado';page.click('#wait');assert page.locator('#stats .stat').first.locator('strong').inner_text()=='2'
    page.click('#reset');assert page.locator('#location').inner_text()=='Plaza';assert page.locator('.person').count()==12
    page.screenshot(path=os.environ.get('SWARM_GAME_SCREENSHOT','/tmp/swarm-rc8-game.png'),full_page=True)
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');assert not errors,errors;browser.close();print('OK: Chromium offline game UI, talk, gifts, investigation, resolution, movement, wait, reset, mobile width')
