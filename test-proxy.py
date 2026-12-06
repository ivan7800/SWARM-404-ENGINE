"""Exercise the local HTTP proxy with a simulated Ollama service; no model downloads."""
import json, os, shutil, subprocess, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError

class FakeOllama(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,data):
        raw=json.dumps(data).encode();self.send_response(200);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
    def do_GET(self):
        if self.path=='/api/tags': self.reply({'models':[{'name':'fake-test'},{'name':'redirect-test'}]})
        else: self.reply({'message':{'content':'REDIRECT_FOLLOWED'}})
    def do_POST(self):
        d=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        if d['model']=='redirect-test':
            self.send_response(303);self.send_header('Location','/forbidden-redirect');self.end_headers();return
        assert d['model']=='fake-test'
        if self.path=='/api/embed': self.reply({'embeddings':[[1.0,0.0] for _ in d['input']]})
        elif self.path=='/api/chat': self.reply({'message':{'content':json.dumps({'agents':[{'name':'Elena','job':'vecino','source':1}],'places':[],'organizations':[],'events':[],'relations':[]}) if d.get('format')=='json' else 'Respuesta ficticia'}})
        else: self.send_error(404)

def sample_pdf():
    # Minimal valid one-page PDF test fixture, ASCII text, generated entirely offline.
    stream=b'BT /F1 14 Tf 50 700 Td (Personaje: Elena) Tj ET'
    objects=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',b'<< /Length '+str(len(stream)).encode()+b' >>\nstream\n'+stream+b'\nendstream']
    out=b'%PDF-1.4\n';offsets=[]
    for i,obj in enumerate(objects,1): offsets.append(len(out));out+=f'{i} 0 obj\n'.encode()+obj+b'\nendobj\n'
    xref=len(out);out+=b'xref\n0 6\n0000000000 65535 f \n'+b''.join(f'{x:010} 00000 n \n'.encode() for x in offsets)
    return out+f'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode()

class ProxyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fake=ThreadingHTTPServer(('127.0.0.1',0),FakeOllama);cls.thread=threading.Thread(target=cls.fake.serve_forever,daemon=True);cls.thread.start();cls.temp=tempfile.TemporaryDirectory()
        code="import server; server.BASE="+repr(f'http://127.0.0.1:{cls.fake.server_port}')+"; s=server.ThreadingHTTPServer(('127.0.0.1',8040),server.Handler); print(server.TOKEN,flush=True); server.cloud_gateway.transport=lambda url,headers,body:{'status':'completed','output':[{'type':'message','content':[{'type':'output_text','text':'Cloud fixture'}]}],'usage':{'input_tokens':42,'output_tokens':7,'total_tokens':49}}; s.serve_forever()"
        cls.proc=subprocess.Popen([sys.executable,'-c',code],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,env={**os.environ,'SWARM_STATE_FILE':cls.temp.name+'/state.json','SWARM_ENABLE_CLOUD':'1','OPENAI_API_KEY':'fixture-only','SWARM_OPENAI_MODELS':'gpt-fixture','SWARM_CLOUD_CALL_LIMIT':'1','ANTHROPIC_API_KEY':'','GEMINI_API_KEY':''})
        cls.token=cls.proc.stdout.readline().strip()
        if not cls.token: raise RuntimeError('No se pudo iniciar servidor de prueba')
    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate();cls.proc.wait(timeout=5);cls.proc.stdout.close();cls.fake.shutdown();cls.fake.server_close();cls.thread.join(timeout=5);cls.temp.cleanup()
    def request(self,path,body=None,content_type='application/json',origin='http://127.0.0.1:8040',token=None):
        data=body if isinstance(body,bytes) else None if body is None else json.dumps(body).encode()
        req=Request('http://127.0.0.1:8040/api/'+path,data=data,headers={'Content-Type':content_type,'Origin':origin,**({'Authorization':'Bearer '+token} if token else {})})
        with urlopen(req,timeout=10) as r: return json.load(r)
    def test_verify_source(self):
        self.assertEqual(self.request('verify',{'kind':'python','source':'x = 1'})['status'],'pass')
        self.assertEqual(self.request('verify',{'kind':'python','source':'x ='})['status'],'fail')
        self.assertEqual(self.request('verify',{'kind':'js-module','source':'export const x=1'})['status'],'pass')
        for data,origin,code in [({'kind':'shell','source':'echo x'},'http://127.0.0.1:8040',400),({'kind':'python','source':'x'*65537},'http://127.0.0.1:8040',400),({'kind':'python','source':'x','path':'/tmp/test'},'http://127.0.0.1:8040',400),({'kind':'python','source':'x=1'},'https://example.com',403)]:
            with self.assertRaises(HTTPError) as e:self.request('verify',data,origin=origin)
            self.assertEqual(e.exception.code,code)
    def test_chat_embedding_extraction(self):
        self.assertEqual(self.request('models')['models'],['fake-test','redirect-test'])
        self.assertEqual(self.request('chat',{'model':'fake-test','message':'Hola','context':{},'history':[]})['text'],'Respuesta ficticia')
        self.assertEqual(self.request('embed',{'model':'fake-test','input':['a','b']})['embeddings'],[[1.,0.],[1.,0.]])
        self.assertEqual(self.request('document/extract',{'model':'fake-test','text':'Personaje: Elena'})['proposal']['agents'][0]['name'],'Elena')
    def test_legacy_cloud_suffix_rejected(self):
        for path,body in [('chat',{'model':'fixture:cloud','message':'Hola','context':{},'history':[]}),('document/extract',{'model':'fixture-cloud','text':'Texto'}),('embed',{'model':'fixture:cloud','input':['Texto']})]:
            with self.assertRaises(HTTPError) as e: self.request(path,body)
            self.assertEqual(e.exception.code,400)
    def test_council(self):
        body={'model':'fake-test','role':'audit','mode':'code','task':'Revisar código','evidence':[{'id':'E1','name':'main.js','text':'const x=1;'}],'previous':[{'role':'research','text':'E1 declara x'}]}
        self.assertEqual(self.request('council',body),{'text':'Respuesta ficticia','truncated':False})
        for patch in [{'role':'unknown'},{'previous':[{'role':'synthesis','text':'x'}]},{'evidence':[{'id':'E2','name':'x','text':'x'}]},{'model':'fake:cloud'},{'task':'x'*4001}]:
            with self.assertRaises(HTTPError) as e: self.request('council',{**body,**patch})
            self.assertEqual(e.exception.code,400)
        with self.assertRaises(HTTPError) as e: self.request('council',body,origin='https://example.com')
        self.assertEqual(e.exception.code,403)
        with self.assertRaises(HTTPError) as e: self.request('council',{**body,'model':'redirect-test'})
        self.assertEqual(e.exception.code,503)
    def test_cloud_authorization_and_budget(self):
        with self.assertRaises(HTTPError) as e: self.request('gateway')
        self.assertEqual(e.exception.code,403)
        cfg=self.request('gateway',token=self.token)
        self.assertEqual(cfg['providers'],[{'id':'openai','label':'OpenAI','models':['gpt-fixture']}])
        self.assertNotIn('fixture-only',str(cfg));self.assertEqual(cfg['cloudRemaining'],1)
        body={'provider':'openai','model':'gpt-fixture','role':'research','mode':'code','task':'Review','evidence':[],'previous':[],'cloudConsent':True}
        for payload,token,origin,status in [(body,None,'http://127.0.0.1:8040',403),({**body,'cloudConsent':False},self.token,'http://127.0.0.1:8040',403),(body,self.token,'https://example.com',403),({**body,'model':'not-allowed'},self.token,'http://127.0.0.1:8040',400)]:
            with self.assertRaises(HTTPError) as e: self.request('council',payload,token=token,origin=origin)
            self.assertEqual(e.exception.code,status)
        r=self.request('council',body,token=self.token)
        self.assertEqual(r['text'],'Cloud fixture');self.assertEqual(r['usage']['total'],49);self.assertEqual(r['cloudRemaining'],0)
        with self.assertRaises(HTTPError) as e: self.request('council',body,token=self.token)
        self.assertEqual(e.exception.code,429)
    def test_no_redirect(self):
        with self.assertRaises(HTTPError) as e:
            self.request('chat',{'model':'redirect-test','message':'Hola','context':{}})
        self.assertEqual(e.exception.code,503)
    def test_rejection(self):
        for path,body,origin,status in [('embed',{'model':'not-installed','input':['a']},'http://127.0.0.1:8040',400),('chat',{'model':'fake-test'},'http://127.0.0.1:8040',400),('embed',{'model':'fake-test','input':['a']},'https://example.com',403)]:
            with self.assertRaises(HTTPError) as e: self.request(path,body,origin=origin)
            self.assertEqual(e.exception.code,status)
    @unittest.skipUnless(shutil.which('pdftotext'),'Poppler no instalado')
    def test_real_pdf(self):
        self.assertIn('Personaje: Elena',self.request('document/pdf',sample_pdf(),'application/pdf')['text'])
        with self.assertRaises(HTTPError) as e: self.request('document/pdf',b'not a PDF','application/pdf')
        self.assertEqual(e.exception.code,400)
if __name__=='__main__': unittest.main()
