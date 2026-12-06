import os, subprocess, sys, tempfile, unittest
from pathlib import Path
from sdk.client import SwarmClient
class RecoveryTest(unittest.TestCase):
 def test_restart(self):
  with tempfile.TemporaryDirectory() as d:
   state=Path(d)/'state.json';env={**os.environ,'SWARM_STATE_FILE':str(state)}
   def run(fn):
    p=subprocess.Popen([sys.executable,'server.py'],env=env,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
    try:
     self.assertIn('SWARM-404:',p.stdout.readline());token=p.stdout.readline().strip().split(': ',1)[1];return fn(SwarmClient(token))
    finally: p.terminate();p.wait(timeout=5);p.stdout.close()
   def first(c):
    c.step(3);c.checkpoint(c.revision()['revision'],'Antes');c.step(2);return c.snapshot()
   original=run(first)
   self.assertTrue(state.with_suffix('.json.bak').is_file());self.assertEqual(run(lambda c:c.snapshot()),original)
   self.assertEqual(run(lambda c:c.checkpoints())[0]['label'],'Antes')
if __name__=='__main__':unittest.main()
