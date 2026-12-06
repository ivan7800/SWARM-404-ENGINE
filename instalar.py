"""Per-user installation. Never changes the source or central state directory."""
import os, sys, shutil, subprocess, platform
from pathlib import Path
ROOT=Path(__file__).resolve().parent
VERSION='2.0 RC9 — Final Acceptance'
WIN=platform.system()=='Windows'
DEST=(Path(os.environ.get('LOCALAPPDATA',str(Path.home()))) if WIN else Path.home()/'.local'/'share')/'SWARM-404'
MARKER='.swarm-install'
def install(dest=DEST,shortcut=True):
    dest=Path(dest)
    if dest.is_symlink(): raise ValueError('Destino enlazado no permitido.')
    dest=dest.resolve()
    if dest==ROOT or ROOT in dest.parents or dest in ROOT.parents: raise ValueError('El destino debe estar fuera del directorio de origen y no contenerlo.')
    if dest.exists() and not (dest/MARKER).is_file(): raise ValueError('Destino existente no gestionado; no se sobrescribe.')
    dest.parent.mkdir(parents=True,exist_ok=True)
    stage=dest.with_name(dest.name+'.staging')
    if stage.exists() or stage.is_symlink(): raise ValueError('Existe una instalación temporal; revísala antes de continuar.')
    # Only explicitly distributed files, never arbitrary user files or symlinks.
    entries=(ROOT/'install-files.txt').read_text(encoding='utf-8').splitlines()
    if not entries or len(entries)!=len(set(entries)): raise ValueError('Inventario inválido')
    for name in entries:
        rel=Path(name)
        if not name or rel.is_absolute() or '..' in rel.parts or '\\' in name or ':' in name: raise ValueError('Ruta de inventario inválida')
        src=ROOT/rel
        if not src.is_file() or any((ROOT/Path(*rel.parts[:i])).is_symlink() for i in range(1,len(rel.parts)+1)) or not src.resolve().is_relative_to(ROOT): raise ValueError('Archivo de distribución inválido: '+name)
    previous=dest.with_name(dest.name+'.previous')
    if dest.exists() and (previous.exists() or previous.is_symlink()) and (previous.is_symlink() or not (previous/MARKER).is_file()): raise ValueError('Copia anterior no gestionada.')
    stage.mkdir()
    try:
        for name in entries:
            target=stage/name;target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copy2(ROOT/name,target)
        (stage/MARKER).write_text('SWARM-404 '+VERSION+'\n',encoding='utf-8')
    except Exception:
        shutil.rmtree(stage);raise
    previous=dest.with_name(dest.name+'.previous')
    if dest.exists():
        if previous.exists() or previous.is_symlink():
            if previous.is_symlink() or not (previous/MARKER).is_file(): raise ValueError('Copia anterior no gestionada.')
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
