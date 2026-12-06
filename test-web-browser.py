"""Real browser, static HTTP under a repository subpath, offline service worker and persistent state."""
import os, threading, functools
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from tempfile import TemporaryDirectory
import shutil
from playwright.sync_api import sync_playwright
from build_web import build
with TemporaryDirectory() as tmp:
    shutil.copytree(build(),Path(tmp)/'SWARM-404-ENGINE')
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=tmp));threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        base=f'http://127.0.0.1:{server.server_port}/SWARM-404-ENGINE/'
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox']);ctx=browser.new_context(viewport={'width':1440,'height':1000});page=ctx.new_page();errors=[];api=[];page.on('pageerror',lambda e:errors.append(str(e)));ctx.on('request',lambda r:api.append(r.url) if '/api/' in r.url else None);page.on('dialog',lambda d:d.accept())
            page.goto(base);page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 0')");assert page.locator('#editionLabel').inner_text()=='WEB ENGINE';assert page.locator('#sdkPush').is_disabled();assert page.locator('#docAI').is_disabled();assert page.locator('#models').is_disabled()
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            for palette in ('light','cyber','forest','amber','ocean','dark'):
                page.select_option('#palette',palette);assert page.locator('html').get_attribute('data-palette')==palette
            for style in ('solid','terminal','glass'):
                page.select_option('#surfaceStyle',style);assert page.locator('html').get_attribute('data-surface')==style
            page.select_option('#motionStyle','reduced');page.select_option('#palette','ocean');page.reload();page.wait_for_function("document.documentElement.dataset.palette === 'ocean'");assert page.locator('#palette').input_value()=='ocean';assert page.locator('#motionStyle').input_value()=='reduced'
            assert page.locator('#agents .agent-portrait').count()==12
            assert page.locator('#map .resident-dot').count()==12
            page.click('#showResidents');assert page.locator('#map .resident-dot').count()==0
            page.click('#showResidents');assert page.locator('#map .resident-dot').count()==12
            page.click('#mapEdit');node=page.locator('#map [data-place="plaza"]');node.focus();page.keyboard.press('ArrowRight');assert page.locator('#placeX').input_value()=='51'
            page.click('#mapUndo');assert page.locator('#placeX').input_value()=='50'
            node=page.locator('#map [data-place="plaza"]');node.scroll_into_view_if_needed()
            start=page.evaluate("()=>{const p=new DOMPoint(50,48).matrixTransform(document.querySelector('#map').getScreenCTM());return {x:p.x,y:p.y,scale:document.querySelector('#map').getScreenCTM().a}}")
            page.mouse.move(start['x'],start['y']);page.mouse.down();page.mouse.move(start['x']+3*start['scale'],start['y'],steps=5);page.mouse.up()
            assert page.locator('#placeX').input_value()=='53'
            page.click('#mapUndo');assert page.locator('#placeX').input_value()=='50';page.click('#mapEdit')
            page.fill('#event','Campanas RC13');page.click('#inject');page.fill('#timelineSearch','campanas rc13');assert page.locator('#visualTimeline .timeline-entry').count()==1;page.locator('#visualTimeline .timeline-entry').click();assert 'Campanas RC13' in page.locator('#timelineDetail').inner_text();page.fill('#timelineSearch','')
            page.click('#step');assert page.locator('#liveChart polyline').count()==3;assert page.locator('#chartCount').inner_text()=='2 muestras'
            page.locator('[data-series="fear"]').uncheck();assert page.locator('#liveChart [data-metric="fear"]').count()==0;page.locator('[data-series="fear"]').check()
            page.click('#save');page.reload();page.click('#load');assert 'Turno 1' in page.locator('#stats').inner_text()
            page.select_option('#template','scifi');page.click('#applyTemplate');assert '24' in page.locator('#stats').inner_text();assert page.locator('#scenarioTitle').inner_text()=='Colonia espacial';assert page.locator('#scenarioResources .scenario-resource').count()==2;page.locator('[data-scenario-action="recarga"]').click();assert '85 / 100' in page.locator('#scenarioBudget').inner_text();assert 'Recargar oxígeno' in page.locator('#scenarioStatus').inner_text();page.click('#run');assert page.locator('#chartCount').inner_text()=='21 muestras';page.click('#researchRun');assert page.locator('#researchSummary > div').count()==5
            page.click('#reportWorld');assert 'Informe de inteligencia' in page.locator('#reportContent').inner_text();assert page.locator('#reportContent .risk-alto,#reportContent .risk-medio,#reportContent .risk-bajo').count()==6
            with page.expect_download() as downloaded: page.click('#reportJSON')
            import json
            report=json.loads(downloaded.value.path().read_text(encoding='utf-8'));assert report['format']=='swarm404-intelligence-report';assert report['tick']==20;assert 'agents' not in report
            page.click('#reportComparison');assert 'Informe comparativo' in page.locator('#reportContent').inner_text();assert page.locator('#reportContent .report-value').count()==5
            with page.expect_download() as downloaded: page.click('#reportMarkdown')
            assert 'Informe comparativo' in downloaded.value.path().read_text(encoding='utf-8')
            page.evaluate("window.print=()=>{window.printReportOnly=document.body.classList.contains('printing-report')}")
            page.click('#reportPrint');assert page.evaluate('window.printReportOnly');assert not page.evaluate("document.body.classList.contains('printing-report')")

            page.evaluate('scrollTo(0,0)');page.screenshot(path=os.environ.get('SWARM_WEB_SCREENSHOT','/tmp/swarm-web.png'));page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            ctx.set_offline(True);page.reload();page.wait_for_function("document.getElementById('stats').textContent.includes('Turno 0')");page.click('#load');assert 'Turno 1' in page.locator('#stats').inner_text();page.locator('a[href="./game.html"]').first.click();page.wait_for_selector('.person');assert page.locator('#palette').input_value()=='ocean';assert page.locator('#model').is_disabled();page.click('#wait');page.click('#save');page.reload();page.click('#load');assert page.locator('#stats .stat').first.locator('strong').inner_text()=='1';page.locator('a[href="./index.html"]').click();page.wait_for_selector('#agents .agent');assert not errors,errors;assert not api,api;ctx.close()
            # Separate native context for real IndexedDB, no legacy storage fixtures.
            ctx=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True)
            page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
            page.goto(base);page.wait_for_function("!document.getElementById('projectCreate').disabled")
            page.fill('#projectName','Mundo A');page.fill('#projectDescription','Primer mundo');page.click('#projectCreate')
            page.wait_for_function("document.getElementById('projectActive').textContent==='Activo: Mundo A' && !document.getElementById('projectSave').disabled")
            a=page.locator('#projectSelected').input_value()
            page.click('#step');page.wait_for_function("document.getElementById('projectSaveInfo').textContent.includes('turno 1')",timeout=12000)
            page.click('#projectDuplicate');page.wait_for_function("document.getElementById('projectCounter').textContent==='2 / 30' && !document.getElementById('projectOpen').disabled")
            b=page.locator('#projectSelected').input_value();assert a!=b
            page.click('#step');page.click('#projectSave');page.wait_for_function("document.getElementById('projectSaveInfo').textContent.includes('turno 2') && !document.getElementById('projectSave').disabled")
            page.select_option('#projectSelected',b);page.click('#projectOpen')
            page.wait_for_function("document.getElementById('projectActive').textContent.includes('(copia)') && !document.getElementById('projectSave').disabled")
            assert 'Turno 1' in page.locator('#stats').inner_text()
            page.select_option('#projectSelected',a);page.click('#projectRecover')
            page.wait_for_function("document.getElementById('projectStatus').textContent.includes('Copia anterior recuperada') && !document.getElementById('projectOpen').disabled")
            page.click('#projectOpen');page.wait_for_function("document.getElementById('projectActive').textContent==='Activo: Mundo A' && !document.getElementById('projectSave').disabled")
            assert 'Turno 1' in page.locator('#stats').inner_text()
            page.fill('#projectName','Mundo recuperado');page.click('#projectRename')
            page.wait_for_function("document.getElementById('projectActive').textContent==='Activo: Mundo recuperado' && !document.getElementById('projectExport').disabled")
            with page.expect_download() as downloaded: page.click('#projectExport')
            path=downloaded.value.path()
            page.wait_for_function("document.getElementById('projectStatus').textContent.includes('Proyecto exportado') && !document.getElementById('projectImport').disabled")
            page.locator('#projectImport').set_input_files(str(path));page.wait_for_function("document.getElementById('projectCounter').textContent==='3 / 30' && !document.getElementById('projectDelete').disabled")
            imported=page.locator('#projectSelected').input_value();assert imported not in (a,b)
            page.click('#projectDelete');page.wait_for_function("document.getElementById('projectCounter').textContent==='2 / 30' && !document.getElementById('projectRefresh').disabled")
            # Two pages open the same revision; a stale writer must not overwrite the new state.
            other=ctx.new_page();other.on('dialog',lambda d:d.accept());other.on('pageerror',lambda e:errors.append(str(e)));other.goto(base)
            other.wait_for_function("!document.getElementById('projectCreate').disabled")
            other.select_option('#projectSelected',a);other.click('#projectOpen')
            other.wait_for_function("document.getElementById('projectActive').textContent==='Activo: Mundo recuperado' && !document.getElementById('projectSave').disabled")
            other.locator('#projectAuto').uncheck();page.locator('#projectAuto').uncheck()
            other.click('#step');other.click('#projectSave');other.wait_for_function("document.getElementById('projectSaveInfo').textContent.includes('turno 2') && !document.getElementById('projectSave').disabled")
            page.click('#run');page.click('#projectSave');page.wait_for_function("document.getElementById('projectSaveInfo').textContent.includes('conflicto') && !document.getElementById('projectClose').disabled")
            page.click('#projectClose');page.wait_for_function("document.getElementById('projectActive').textContent==='Sesión libre'")
            assert 'Turno 21' in page.locator('#stats').inner_text()
            other.close();page.wait_for_function('navigator.serviceWorker.controller !== null')
            ctx.set_offline(True);page.reload();page.wait_for_function("!document.getElementById('projectCreate').disabled");page.select_option('#projectSelected',a);page.click('#projectOpen')
            page.wait_for_function("document.getElementById('projectActive').textContent==='Activo: Mundo recuperado' && !document.getElementById('projectSave').disabled")
            assert 'Turno 2' in page.locator('#stats').inner_text()
            page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert not errors,errors;ctx.close()
            # Fresh context for guided creation, focus layout, search and persisted language.
            ctx=browser.new_context(viewport={'width':1440,'height':1000});page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
            page.goto(base);page.wait_for_function("!document.getElementById('projectCreate').disabled")
            page.keyboard.press('Control+k');assert page.locator('#uxSearch').is_visible();page.fill('#uxQuery','ines')
            page.locator('#uxResults [data-result-type="agent"]').first.click();assert page.locator('#editId').input_value()=='2';assert not page.locator('#uxSearch').is_visible()
            page.select_option('#uxLayout','focus');assert page.locator('#studio').is_visible();assert not page.locator('#dashboard').is_visible()
            page.click('#uxWizardOpen');assert page.locator('#uxWizard').is_visible();page.click('#uxNext');assert page.locator('#uxWizardStatus').inner_text()
            page.fill('#uxName','Mundo guiado');page.fill('#uxDescription','Prueba RC17');page.click('#uxNext');page.select_option('#uxKind','custom');page.fill('#uxCount','35');page.fill('#uxSeed','42');page.fill('#uxPrefix','NPC');page.click('#uxNext');assert '35' in page.locator('#uxPreview').inner_text()
            page.click('#uxNext');page.wait_for_function("!document.getElementById('uxWizard').open && document.getElementById('projectActive').textContent==='Activo: Mundo guiado'")
            assert '35 agentes' in page.locator('#stats').inner_text();assert page.locator('#dashboard').is_visible()
            page.click('#uxNoticeOpen');assert page.locator('#uxNotices').is_visible();assert 'Proyecto creado' in page.locator('#uxNoticeList').inner_text();page.click('#uxNoticeClear');assert 'No hay avisos' in page.locator('#uxNoticeList').inner_text();page.keyboard.press('Escape')
            page.select_option('#uxLanguage','en');assert 'Reports' in page.locator('.sidebar nav a[href="#reports"]').inner_text();assert page.locator('#step').inner_text()=='Advance turn';assert page.locator('#reportWorld').inner_text()=='Analyze current world';page.click('#uxHelpOpen');assert page.locator('#uxHelpTitle').inner_text()=='Help center';page.click('#uxGuideNext');assert '2 / 5' in page.locator('#uxGuideProgress').inner_text();page.click('#uxGuideGo')
            assert page.locator('#dashboard').is_visible();page.reload();page.wait_for_function("document.getElementById('uxLanguage').value==='en' && document.documentElement.dataset.uxLayout==='focus'")
            page.click('#uxHelpOpen');assert '2 / 5' in page.locator('#uxGuideProgress').inner_text();page.keyboard.press('Escape')
            page.select_option('#uxLanguage','es');assert page.locator('#step').inner_text()=='Avanzar turno';page.select_option('#uxLayout','all');assert page.locator('#projects').is_visible();assert page.locator('#dashboard').is_visible()
            page.set_viewport_size({'width':390,'height':844});page.click('#uxSearchOpen');assert page.locator('#uxSearch').is_visible();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');page.keyboard.press('Escape')
            # Intelligence Studio: a real manual workflow, local snapshots and offline reopen.
            page.goto(base+'council.html');page.wait_for_function("document.getElementById('edition').textContent.includes('WEB')")
            assert page.locator('#provider option[value="ollama"]').is_disabled();assert page.locator('#provider option[value="gateway"]').is_disabled()
            # Public GitHub API fixture: verify repository evidence selection in the actual browser.
            import base64
            code='const x = 1;\nconsole.log(x);\n';sha='a'*40;tree_sha='b'*40;blob_sha='c'*40
            calls=[]
            def github_fixture(route):
                url=route.request.url;calls.append(url)
                if url.endswith('/repos/demo/project'):data={'private':False,'default_branch':'main'}
                elif url.endswith('/commits/main') or url.endswith('/commits/'+sha):data={'sha':sha,'commit':{'tree':{'sha':tree_sha}}}
                elif '/git/trees/' in url:data={'truncated':False,'tree':[{'type':'blob','mode':'100644','sha':blob_sha,'size':len(code.encode()),'path':'main.js'},{'type':'blob','mode':'100644','sha':blob_sha,'size':len(code.encode()),'path':'.env'}]}
                elif '/git/blobs/' in url:data={'sha':blob_sha,'size':len(code.encode()),'encoding':'base64','content':base64.b64encode(code.encode()).decode()}
                else:raise AssertionError(url)
                route.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
            page.route('https://api.github.com/**',github_fixture)
            page.fill('#repoUrl','https://github.com/demo/project');page.click('#repoInspect');page.wait_for_function("document.getElementById('repoSummary').textContent.includes('demo/project')")
            assert page.locator('#repoFile option').count()==1
            page.click('#repoInventory');page.click('#repoRead');page.wait_for_function("document.getElementById('repoPreview').textContent.includes('console.log')")
            page.fill('#repoFirst','2');page.fill('#repoLast','2');page.click('#repoAdd');assert '2/12' in page.locator('#evidenceCount').inner_text();assert len(calls)==4
            page.click('#auditRun');page.wait_for_function("document.getElementById('auditStatus').textContent.includes('Auditoría terminada')")
            assert '1 de 1' in page.locator('#auditCoverage').inner_text();assert len(calls)==5
            assert 'Sin candidatos' in page.locator('#auditFindings').inner_text()
            with page.expect_download() as downloaded: page.click('#auditJSON')
            import json
            audit=json.loads(downloaded.value.path().read_text(encoding='utf-8'));assert audit['commit']==sha;assert len(audit['read'])==1;assert audit['findings']==[]
            with page.expect_download() as downloaded: page.click('#auditMD')
            assert 'Plan de corrección para Codex' in downloaded.value.path().read_text(encoding='utf-8')
            page.click('#auditEvidence');assert '3/12' in page.locator('#evidenceCount').inner_text()
            page.wait_for_function("!document.getElementById('memCreate').disabled")
            page.fill('#memName','Proyecto RC5');page.click('#memCreate');page.wait_for_function("document.getElementById('memStatus').textContent.includes('creado')")
            page.click('#memSaveAudit');page.wait_for_function("document.getElementById('memStatus').textContent.includes('archivado')")
            # Change the API fixture to another commit and content, then archive the comparable scan.
            sha='d'*40;code='const x = 1;\n// TODO comprobar conexión\n'
            page.click('#repoInspect');page.wait_for_function("document.getElementById('repoSummary').textContent.includes('dddddddd')")
            page.click('#auditRun');page.wait_for_function("document.getElementById('auditStatus').textContent.includes('Auditoría terminada')")
            page.click('#memSaveAudit');page.wait_for_function("document.getElementById('memBefore').options.length===3")
            page.click('#memCompare');assert '1 archivos comunes' in page.locator('#memCompareSummary').inner_text();assert 'Más candidatos' in page.locator('#memCompareRows').inner_text()
            with page.expect_download() as downloaded: page.click('#memCompareExport')
            comparison=json.loads(downloaded.value.path().read_text(encoding='utf-8'));assert comparison['before']=='a'*40 and comparison['after']=='d'*40;assert comparison['rows'][0]['status']=='more'
            page.fill('#memTitle','Decisión de conexión');page.fill('#memText','Comprobar el proxy antes de cambiar la configuración.');page.click('#memSaveNote');page.wait_for_function("document.getElementById('memStatus').textContent.includes('archivado')")
            page.fill('#memQuery','conexion');page.click('#memSearch');page.wait_for_function("document.getElementById('memSearchMode').textContent.includes('léxica')")
            page.locator('#memResults button').filter(has_text='Decisión de conexión').click();page.click('#memAttach');assert '4/12' in page.locator('#evidenceCount').inner_text()


            page.select_option('#mode','code');page.click('#example');page.fill('#evidenceName','main.js');page.fill('#evidenceText','const x=1;');page.click('#addEvidence');page.click('#start')
            assert page.locator('#steps .step').count()==6
            assert 'E1' in page.locator('#prompt').input_value();assert 'a'*40 in page.locator('#prompt').input_value();assert '2: console.log(x);' in page.locator('#prompt').input_value()
            for i in range(6):
                page.fill('#answer',f'Respuesta de prueba {i}');page.click('#accept')
            assert page.locator('#results .result').count()==6;assert not page.locator('#manual').is_visible()
            page.click('#save');assert 'guardada' in page.locator('#status').inner_text()
            page.click('#memSaveSession');page.wait_for_function("document.getElementById('memStatus').textContent.includes('archivado')")
            with page.expect_download() as downloaded: page.click('#memExport')
            memory_backup=downloaded.value.path().read_text(encoding='utf-8');assert len(json.loads(memory_backup)['project']['records'])==4
            page.click('#reset');page.click('#open');assert page.locator('#results .result').count()==6
            page.wait_for_function('navigator.serviceWorker.controller !== null')
            ctx.set_offline(True);page.reload();page.wait_for_function("document.getElementById('edition').textContent.includes('WEB')");page.click('#open')
            assert page.locator('#results .result').count()==6;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.wait_for_function("document.getElementById('memProject').selectedOptions[0].textContent.includes('Proyecto RC5')")
            assert page.locator('#memResults button').count()==4
            page.locator('#memResults button').filter(has_text='Decisión de conexión').click();assert 'proxy' in page.locator('#memPreview').inner_text()
            page.locator('#memImport').set_input_files({'name':'memory.json','mimeType':'application/json','buffer':memory_backup.encode('utf-8')})
            page.wait_for_function("document.getElementById('memStatus').textContent.includes('independiente')")
            assert page.locator('#memProject option').count()==3
            page.click('#memDeleteProject');page.wait_for_function("document.getElementById('memStatus').textContent.includes('eliminado')")
            assert page.locator('#memProject option').count()==2
            # Import a Game Studio request without automatic network access, then pin its commit.
            ctx.set_offline(False);page.click('#reset')
            req={'format':'404-ecosystem-v1','kind':'review-request','source':'GAME-STUDIO-404','repository':'demo/project','commit':sha,'project':'Demo','goal':'Revisar el código del juego'}
            before_calls=len(calls)
            page.locator('#bridgeImport').set_input_files({'name':'request.json','mimeType':'application/json','buffer':json.dumps(req).encode()})
            page.wait_for_function("document.getElementById('bridgeStatus').textContent.includes('Solicitud importada')")
            assert len(calls)==before_calls;assert page.locator('#repoUrl').is_disabled();assert page.locator('#task').input_value()==req['goal']
            page.click('#repoInspect');page.wait_for_function("document.getElementById('repoSummary').textContent.includes('commit fijado')")
            assert calls[-2].endswith('/commits/'+sha)
            page.click('#auditRun');page.wait_for_function("document.getElementById('auditStatus').textContent.includes('Auditoría terminada')")
            page.fill('#bridgeNote','Revisar antes de editar')
            with page.expect_download() as downloaded: page.click('#bridgeExport')
            handoff=json.loads(downloaded.value.path().read_text(encoding='utf-8'));assert handoff['commit']==sha;assert handoff['repository']=='demo/project';assert handoff['kind']=='audit-handoff';assert handoff['conclusion']=='Revisar antes de editar'
            assert handoff['candidates'][0]['rule']=='QUAL-001'
            page.click('#bridgeDetach');assert not page.locator('#repoUrl').is_disabled();assert page.locator('#bridgeExport').is_disabled()
            # Real browser parsing, external report import and evidence provenance.
            page.locator('#verifyFile').set_input_files({'name':'config.json','mimeType':'application/json','buffer':b'{"x":1}'})
            page.wait_for_function("document.getElementById('verifySource').textContent.includes('config.json')")
            page.click('#verifyRun');page.wait_for_function("document.getElementById('verifyStatus').textContent.includes('pass')")
            page.locator('#verifyFile').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"x":}'})
            page.wait_for_function("document.getElementById('verifySource').textContent.includes('invalid.json')")
            page.click('#verifyRun');page.wait_for_function("document.getElementById('verifyStatus').textContent.includes('fail')")
            assert page.locator('#verifyKind option[value="python"]').is_disabled()
            page.select_option('#verifyReportKind','junit')
            xml=b'<testsuite tests="99"><testcase name="ok"/><testcase name="fail"><failure>secret details</failure></testcase><testcase name="skip"><skipped/></testcase><testcase name="error"><error/></testcase></testsuite>'
            page.locator('#verifyReportFile').set_input_files({'name':'junit.xml','mimeType':'application/xml','buffer':xml})
            page.wait_for_function("document.getElementById('verifyResults').textContent.includes('total 4')")
            page.select_option('#verifyReportKind','sarif')
            sarif={'version':'2.1.0','runs':[{'tool':{'driver':{'name':'Fixture'}},'results':[{'ruleId':'R1','level':'error','message':{'text':'secret details'}}]}]}
            page.locator('#verifyReportFile').set_input_files({'name':'analysis.sarif','mimeType':'application/json','buffer':json.dumps(sarif).encode()})
            page.wait_for_function("document.getElementById('verifyResults').children.length===4")
            with page.expect_download() as downloaded:page.click('#verifyExport')
            bundle=json.loads(downloaded.value.path().read_text(encoding='utf-8'));assert len(bundle['records'])==4;assert bundle['records'][2]['result']['counts']=={'passed':1,'failed':1,'errors':1,'skipped':1}
            assert 'secret details' not in json.dumps(bundle);assert all(len(r['sha256'])==64 for r in bundle['records'])
            page.click('#verifyAttach');assert 'Verificaciones técnicas' in page.locator('#evidenceList').inner_text()
            page.click('#verifyClear');assert page.locator('#verifyResults article').count()==0
            # Guided foreground workflows: no model calls or release actions.
            page.select_option('#wfKind','systems');page.click('#wfApply')
            assert page.locator('#mode').input_value()=='systems'
            assert page.locator('#wfRun').is_disabled()
            page.select_option('#wfKind','game');page.click('#wfApply')
            page.fill('#repoUrl','demo/project');before_calls=len(calls)
            page.click('#wfRun');page.wait_for_function("document.getElementById('wfStatus').textContent.includes('Auditoría disponible')")
            assert len(calls)==before_calls+4
            assert 'Auditoría estática' in page.locator('#wfSteps').inner_text()
            with page.expect_download() as downloaded:page.click('#wfExport')
            workflow=json.loads(downloaded.value.path().read_text(encoding='utf-8'));assert workflow['workflow']=='game';assert workflow['commit']==sha;assert workflow['completedRoles']==0
            assert workflow['steps'][-1]['state']=='manual'
            # Focused workspace changes visibility, not draft state.
            title=page.locator('#title').input_value()
            page.select_option('#workspaceView','task')
            assert page.locator('#work-task').is_visible();assert not page.locator('#work-repository').is_visible()
            page.locator('[data-work-link="repository"]').click()
            assert page.locator('#work-repository').is_visible();assert not page.locator('#work-task').is_visible()
            page.select_option('#workspaceView','all');assert page.locator('#title').input_value()==title
            assert page.locator('#work-execution').is_visible();assert page.locator('#work-export').is_visible()
            page.set_viewport_size({'width':390,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert not errors,errors;browser.close()
            print('OK: native browser nested path, PWA offline reload, game navigation, persistent saves, mobile, zero API calls; IndexedDB projects, autosave, clone, recovery, rename, export/import, delete, revision conflict, offline reopen; guided world creation, global search, focus view, help, notices and saved language preferences')
    finally:server.shutdown();server.server_close()
