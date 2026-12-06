import tempfile,unittest
from pathlib import Path
from instalar import install,MARKER,ROOT,VERSION
from unittest.mock import patch
import shutil, instalar
class InstallerTest(unittest.TestCase):
 def test_install_upgrade(self):
  with tempfile.TemporaryDirectory() as d:
   dest=Path(d)/'app con espacios';install(dest,False);self.assertTrue((dest/'engine.mjs').is_file());self.assertTrue((dest/MARKER).exists());(dest/'custom.txt').write_text('preservar versión anterior');install(dest,False);self.assertTrue((dest.with_name(dest.name+'.previous')/'custom.txt').is_file())
 def test_explicit_payload(self):
  with tempfile.TemporaryDirectory() as d:
   source=Path(d)/'source';source.mkdir()
   names=(ROOT/'install-files.txt').read_text(encoding='utf-8').splitlines()
   for name in names:
    p=source/name;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/name,p)
   (source/'.env').write_text('FAKE_TEST_SECRET=not-a-real-secret',encoding='utf-8')
   (source/'private-notes.txt').write_text('private fixture',encoding='utf-8')
   with patch.object(instalar,'ROOT',source.resolve()):
    dest=Path(d)/'installed';install(dest,False)
    self.assertEqual({p.relative_to(dest).as_posix() for p in dest.rglob('*') if p.is_file()},set(names)|{MARKER})
    self.assertIn(VERSION,(dest/MARKER).read_text(encoding='utf-8'))
    with self.assertRaises(ValueError):install(source/'child',False)
    with self.assertRaises(ValueError):install(Path(d),False)
    (source/'install-files.txt').write_text('engine.mjs\n../private.txt\n',encoding='utf-8')
    with self.assertRaises(ValueError):install(Path(d)/'bad',False)
 def test_refuse_unmanaged(self):
  with tempfile.TemporaryDirectory() as d:
   dest=Path(d)/'app';dest.mkdir();(dest/'original.txt').write_text('original');
   with self.assertRaises(ValueError): install(dest,False)
   self.assertEqual((dest/'original.txt').read_text(),'original')
if __name__=='__main__':unittest.main()
