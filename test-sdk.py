import os,subprocess,sys,unittest,json,tempfile
from urllib.request import urlopen,Request
from urllib.error import HTTPError
from sdk.client import SwarmClient
class SDKTest(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.temp=tempfile.TemporaryDirectory(); cls.p=subprocess.Popen([sys.executable,'server.py'],env={**os.environ,'SWARM_STATE_FILE':cls.temp.name+'/state.json'},stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
  cls.p.stdout.readline(); token=cls.p.stdout.readline().strip().split(': ',1)[1]; cls.client=SwarmClient(token);cls.token=token
 @classmethod
 def tearDownClass(cls): cls.p.terminate();cls.p.wait(timeout=5);cls.p.stdout.close();cls.temp.cleanup()
 def test_integration(self):
  s=self.client; start=s.status()['tick'];self.assertEqual(len(s.agents()),12);self.assertNotIn('secrets',s.agent(0));self.assertIn('nodes',s.world());self.assertEqual(s.step(3)['tick'],start+3);self.assertEqual(s.event('Prueba',.5,'bosque')['place'],'bosque')
  for path,body in [('step',{'count':25}),('event',{'text':'x','severity':2,'place':None})]:
   with self.assertRaises(HTTPError) as e:s.request(path,body)
   self.assertEqual(e.exception.code,400)
  env={**os.environ,'SWARM_TOKEN':self.token}; subprocess.run(['node','examples/game.mjs'],env=env,check=True,stdout=subprocess.DEVNULL);self.assertEqual(s.status()['tick'],start+9)
 def test_research_checkpoints(self):
  s=self.client; rev=s.request('revision')['revision']; snap=s.request('snapshot'); cp=s.request('checkpoint',{'revision':rev,'label':'QA'})
  self.assertEqual(s.request('checkpoints')[0]['id'],cp['id']);s.step(1)
  with self.assertRaises(HTTPError): s.request('restore',{'revision':rev,'id':cp['id']})
  current=s.request('revision')['revision']; restored=s.request('restore',{'revision':current,'id':cp['id']});self.assertEqual(restored['state'],snap['state'])
  r=s.request('research',{'kind':'game','hours':3,'seeds':[1,2]});self.assertEqual(len(r['runs']),2);self.assertEqual(s.request('revision')['revision'],restored['revision'])
  s.request('deleteCheckpoint',{'revision':restored['revision'],'id':cp['id']});self.assertEqual(s.request('checkpoints'),[])
 def test_security_and_studio(self):
  for headers in ({},{'Authorization':'Bearer '+self.token,'Origin':'https://example.com'},{'Authorization':'Bearer '+self.token,'Host':'evil.test'}):
   with self.assertRaises(HTTPError) as e:urlopen(Request('http://127.0.0.1:8040/api/v1/status',headers=headers),timeout=5)
   self.assertEqual(e.exception.code,403)
  for path in ('studio.mjs','game.html','game.css','game-ui.mjs','game-sdk.mjs'):
   with urlopen('http://127.0.0.1:8040/'+path,timeout=5) as r:self.assertEqual(r.status,200)
 def test_adversarial_framing(self):
  import http.client
  for headers in ([('Content-Length','11'),('Content-Length','11')],[('Content-Length','11'),('Transfer-Encoding','chunked')]):
   conn=http.client.HTTPConnection('127.0.0.1',8040,timeout=5)
   conn.putrequest('POST','/api/v1/step');conn.putheader('Authorization','Bearer '+self.token);conn.putheader('Content-Type','application/json')
   for k,v in headers:conn.putheader(k,v)
   conn.endheaders(b'{"count":1}');r=conn.getresponse();self.assertEqual(r.status,400);r.read();conn.close()
  conn=http.client.HTTPConnection('127.0.0.1',8040,timeout=5);conn.request('HEAD','/server.py');r=conn.getresponse();self.assertEqual(r.status,403);self.assertEqual(r.read(),b'');conn.close()
if __name__=='__main__':unittest.main()
