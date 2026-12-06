"""Parse selected source without executing it. No arbitrary command or file paths."""
import ast, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
MAX_SOURCE=65536
KINDS=('python','toml','js-module','js-script')
def result(status,tool,message,line=None):
    return {'status':status,'tool':tool,'message':message,**({'line':line} if type(line) is int and line>0 else {})}
def python_worker(kind,source):
    if kind=='python':
        try:
            tree=ast.parse(source,filename='<source>',mode='exec')
            compile(tree,'<source>','exec',dont_inherit=True)
            return result('pass','Python AST + compile','Sintaxis y compilación aceptadas; no se ha ejecutado código ni resuelto imports.')
        except SyntaxError as e:return result('fail','Python AST + compile','Error sintáctico o de compilación.',e.lineno)
        except (ValueError,TypeError,RecursionError):return result('error','Python AST + compile','Entrada o complejidad no admitida.')
    if kind=='toml':
        try:import tomllib
        except ImportError:return result('unsupported','tomllib','TOML requiere Python 3.11 o superior.')
        try:tomllib.loads(source);return result('pass','tomllib','Sintaxis TOML aceptada; no valida esquema.')
        except tomllib.TOMLDecodeError:return result('fail','tomllib','Sintaxis TOML rechazada.')
        except (ValueError,RecursionError):return result('error','tomllib','Entrada o complejidad no admitida.')
    return result('unsupported','Parser','Tipo no admitido.')
def check_source(kind,source):
    if kind not in KINDS or not isinstance(source,str) or len(source.encode('utf-8'))>MAX_SOURCE or '\0' in source:raise ValueError('Entrada inválida')
    # Avoid inheriting secrets, preload flags, NODE_OPTIONS or PYTHONPATH.
    env={k:os.environ[k] for k in ('PATH','SystemRoot','WINDIR','TEMP','TMP','LANG','LC_ALL') if k in os.environ}
    try:
        with tempfile.TemporaryDirectory(prefix='swarm-verify-') as tmp:
            if kind in ('python','toml'):
                cmd=[sys.executable,'-I',str(Path(__file__).resolve()),'--worker',kind]
                raw=json.dumps(source,ensure_ascii=True).encode('ascii')
            else:
                exe=shutil.which('node')
                if not exe:return result('unsupported','Node --check','Node.js no instalado.')
                # --check parses stdin without evaluating it. The temporary cwd has no project.
                cmd=[exe,'--check','--input-type='+('module' if kind=='js-module' else 'commonjs')]
                raw=source.encode('utf-8')
            p=subprocess.run(cmd,input=raw,stdout=subprocess.PIPE,stderr=subprocess.PIPE,cwd=tmp,env=env,timeout=8,check=False)
            if kind in ('python','toml'):
                if p.returncode==0 and len(p.stdout)<=2048:return json.loads(p.stdout)
                return result('error','Python parser','Proceso de comprobación no completado.')
            if p.returncode==0:return result('pass','Node --check','Sintaxis aceptada en modo '+('módulo ESM' if kind=='js-module' else 'CommonJS')+'; no se ha ejecutado código ni resuelto imports.')
            if b'SyntaxError:' not in p.stderr:return result('error','Node --check','El comprobador no completó la validación.')
            match=re.search(rb'^\[stdin\]:(\d+)',p.stderr,re.M)
            return result('fail','Node --check','Sintaxis rechazada por Node.',int(match.group(1)) if match else None)
    except (OSError,ValueError,subprocess.TimeoutExpired):return result('error','Parser aislado','Comprobación no completada dentro de los límites.')
if __name__=='__main__':
    if len(sys.argv)!=3 or sys.argv[1]!='--worker' or sys.argv[2] not in ('python','toml'):sys.exit(2)
    raw=sys.stdin.buffer.read(400001)
    if len(raw)>400000:sys.exit(2)
    source=json.loads(raw)
    if not isinstance(source,str) or len(source.encode('utf-8'))>MAX_SOURCE:sys.exit(2)
    print(json.dumps(python_worker(sys.argv[2],source),ensure_ascii=True))
