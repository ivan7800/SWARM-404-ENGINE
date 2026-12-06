"""Run isolated acceptance tests. Stop the app before using this script."""
import argparse, os, shutil, socket, subprocess, sys
from pathlib import Path

def main():
    p=argparse.ArgumentParser(description='SWARM-404: pruebas de aceptación')
    p.add_argument('--browser',action='store_true',help='Incluye Chromium offline, integración y HTTP nativo (Playwright requerido)')
    p.add_argument('--browser-offline',action='store_true',help='Incluye Chromium offline y transporte de prueba, sin navegación HTTP nativa')
    args=p.parse_args();root=Path(__file__).resolve().parent
    if sys.version_info<(3,10) or not shutil.which('node'): print('Necesitas Python 3.10+ y Node.js 22 recomendado.');return 2
    with socket.socket() as sock:
        sock.settimeout(.5)
        if sock.connect_ex(('127.0.0.1',8040))==0: print('Cierra SWARM-404: el puerto 8040 está ocupado. No se modifica la instancia activa.');return 2
    commands=[[shutil.which('node'),f.name] for f in sorted(root.glob('test*.mjs'))]
    commands.extend([[sys.executable,x] for x in ('test-install.py','test-sdk.py','test-recovery.py','test-proxy.py','test-gateway.py','test-verification.py','test-web-build.py')])
    if args.browser or args.browser_offline: commands.extend([[sys.executable,x] for x in ('test-offline-ui.py','test-game-ui.py','test-ui-integration.py','test-web-offline.py')])
    if args.browser: commands.extend([[sys.executable,'test-browser.py'],[sys.executable,'test-web-browser.py'],[sys.executable,'test-pwa-upgrade.py']])
    failures=[]
    for cmd in commands:
        print('\n=== '+cmd[-1]+' ===',flush=True)
        try:
            r=subprocess.run(cmd,cwd=root,timeout=300)
            if r.returncode: failures.append(cmd[-1])
        except (OSError,subprocess.TimeoutExpired) as e: print(e);failures.append(cmd[-1])
    print(f'\n{len(commands)-len(failures)}/{len(commands)} scripts superados.')
    if failures: print('Fallos:',', '.join(failures))
    if not args.browser: print('HTTP nativo en navegador no comprobado en este recorrido.')
    print('La inferencia Ollama real y los accesos directos del SO requieren prueba manual.')
    return int(bool(failures))
if __name__=='__main__': raise SystemExit(main())
