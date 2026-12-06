import tempfile,unittest
from pathlib import Path
from instalar import install,MARKER
class InstallerTest(unittest.TestCase):
 def test_install_upgrade(self):
  with tempfile.TemporaryDirectory() as d:
   dest=Path(d)/'app con espacios';install(dest,False);self.assertTrue((dest/'engine.mjs').is_file());self.assertTrue((dest/MARKER).exists());(dest/'custom.txt').write_text('preservar versión anterior');install(dest,False);self.assertTrue((dest.with_name(dest.name+'.previous')/'custom.txt').is_file())
 def test_refuse_unmanaged(self):
  with tempfile.TemporaryDirectory() as d:
   dest=Path(d)/'app';dest.mkdir();(dest/'original.txt').write_text('original');
   with self.assertRaises(ValueError): install(dest,False)
   self.assertEqual((dest/'original.txt').read_text(),'original')
if __name__=='__main__':unittest.main()
