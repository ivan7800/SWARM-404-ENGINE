"""Per-user installation. Never changes the source or central state directory."""
import os, sys, shutil, subprocess, platform
from pathlib import Path
ROOT=Path(__file__).resolve().parent
WIN=platform.system()=='Windows'
DEST=(Path(os.environ.get('LOCALAPPDATA',str(Path.home()))) if WIN else Path.home()/'.local'/'share')/'SWARM-404'
MARKER='.swarm-install'
def install(dest=DEST,shortcut=True):
    dest=Path(dest).resolve()
    if dest==ROOT: raise ValueError('Ejecuta el instalador desde el ZIP descomprimido, no desde el destino.')
    if dest.exists() and not (dest/MARKER).is_file(): raise ValueError('Destino existente no gestionado; no se sobrescribe.')
    dest.parent.mkdir(parents=True,exist_ok=True)
    stage=dest.with_name(dest.name+'.staging')
    if stage.exists(): raise ValueError('Existe una instalación temporal; revísala antes de continuar.')
    shutil.copytree(ROOT,stage,ignore=shutil.ignore_patterns('__pycache__','.git','.swarm-install','*.pyc','dist'))
    (stage/MARKER).write_text('SWARM-404 RC11\n',encoding='utf-8')
    previous=dest.with_name(dest.name+'.previous')
    if dest.exists():
        if previous.exists():
            if not (previous/MARKER).is_file(): raise ValueError('Copia anterior no gestionada.')
            shutil.rmtree(previous)
        dest.rename(previous)
    try: stage.rename(dest)
    except OSError:
        if previous.exists() and not dest.exists(): previous.rename(dest)
        raise
    if shortcut:
        if WIN:
            env={**os.environ,'SWARM_INSTALL_DIR':str(dest)}
            command="$w=New-Object -ComObject WScript.Shell; $p=Join-Path ([Environment]::GetFolderPath('Desktop')) 'SWARM-404.lnk'; $s=$w.CreateShortcut($p); $s.TargetPath=Join-Path $env:SWARM_INSTALL_DIR 'INICIAR.bat'; $s.WorkingDirectory=$env:SWARM_INSTALL_DIR; $s.Save()"
            subprocess.run(['powershell.exe','-NoProfile','-NonInteractive','-Command',command],env=env,check=True)
        else:
            apps=Path.home()/'.local/share/applications'; apps.mkdir(parents=True,exist_ok=True)
            # Desktop Exec uses its own quoting rules.
            q=lambda x:'"'+str(x).replace('\\','\\\\').replace('"','\\"').replace('`','\\`').replace('$','\\$').replace('%','%%')+'"'
            entry='[Desktop Entry]\nType=Application\nName=SWARM-404 Engine\nExec=sh '+q(dest/'iniciar.sh')+'\nTerminal=true\nCategories=Development;\n'
            (apps/'swarm404.desktop').write_text(entry,encoding='utf-8')
    return dest
if __name__=='__main__':
    try:
        if sys.version_info<(3,10): raise ValueError('Python 3.10+ requerido')
        print('Cierra SWARM-404 antes de actualizar. Instalación por usuario, sin administrador.')
        print('Instalado en:',install());print('Los datos centrales se conservan en ~/.swarm404. Inicia desde el acceso directo.')
    except Exception as e: print('Instalación no completada:',e);raise SystemExit(1)
