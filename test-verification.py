import json, os, shutil, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import verification as v

class VerificationTests(unittest.TestCase):
    def test_python(self):
        self.assertEqual(v.check_source('python','x = 1')['status'],'pass')
        r=v.check_source('python','x =\n');self.assertEqual(r['status'],'fail');self.assertEqual(r['line'],1)
        self.assertEqual(v.check_source('python','return 1')['status'],'fail')
    def test_toml(self):
        r=v.check_source('toml','[project]\nname = "fixture"')
        self.assertIn(r['status'],('pass','unsupported'))
        if r['status']=='pass':self.assertEqual(v.check_source('toml','x = [')['status'],'fail')
    def test_javascript(self):
        if not shutil.which('node'):self.skipTest('Node unavailable')
        self.assertEqual(v.check_source('js-module','export const x = 1;')['status'],'pass')
        self.assertEqual(v.check_source('js-module','const x = ;')['status'],'fail')
        self.assertEqual(v.check_source('js-script','module.exports = 1;')['status'],'pass')
        self.assertEqual(v.check_source('js-script','export const x = 1;')['status'],'fail')
    def test_no_execution(self):
        with tempfile.TemporaryDirectory() as tmp:
            marker=Path(tmp)/'must-not-exist'
            source='from pathlib import Path\nPath('+repr(str(marker))+').write_text("executed")'
            self.assertEqual(v.check_source('python',source)['status'],'pass')
            self.assertFalse(marker.exists())
            if shutil.which('node'):
                js='require("node:fs").writeFileSync('+json.dumps(str(marker))+',"executed");'
                with patch.dict(os.environ,{'NODE_OPTIONS':'--require=nonexistent-malicious-module'}):
                    self.assertEqual(v.check_source('js-script',js)['status'],'pass')
                self.assertFalse(marker.exists())
    def test_invalid_input(self):
        for kind,source in [('shell','echo x'),('python','a'*65537),('python','\0')]:
            with self.assertRaises(ValueError):v.check_source(kind,source)
if __name__=='__main__':unittest.main()
