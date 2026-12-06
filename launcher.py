"""Start Studio after checking dependencies; no automatic downloads."""
import shutil, sys, subprocess
from pathlib import Path
if sys.version_info < (3, 10):
    raise SystemExit('Se necesita Python 3.10 o posterior.')
if not shutil.which('node'):
    print('AVISO: Node.js no disponible. Studio funciona; SDK y mantenimiento central no.')
else:
    print('Node.js:', subprocess.check_output(['node','--version'],text=True).strip(),flush=True)
if not shutil.which('pdftotext'): print('AVISO: Poppler no disponible; importa TXT/MD/JSON.')
print('Cierra esta consola o pulsa Ctrl+C para detener el servidor.',flush=True)
try:
    raise SystemExit(subprocess.call([sys.executable,str(Path(__file__).with_name('server.py')),'--open-browser']))
except KeyboardInterrupt: pass
