"""Build static Pages artifact; never copy server, secrets, or user data."""
from pathlib import Path
import hashlib, json, shutil
ROOT=Path(__file__).resolve().parent
FILES=('index.html','game.html','studio.css','game.css','engine.mjs','memory.mjs','intelligence.mjs','world.mjs','narrative.mjs','studio.mjs','professional.mjs','validation.mjs','autonomy.mjs','deep-memory.mjs','documents.mjs','planning.mjs','research.mjs','synchronization.mjs','premium.mjs','projects.mjs','scenarios.mjs','reports.mjs','experience.mjs','council.mjs','repo-audit.mjs','code-audit.mjs','intelligence-memory.mjs','ecosystem-bridge.mjs','verification.mjs','workflows.mjs','council.html','council-ui.mjs','council.css','game-ui.mjs','game-sdk.mjs','web-runtime.mjs','icon-192.png','icon-512.png','manifest.webmanifest')
def build():
    out=ROOT/'dist'/'web';out.mkdir(parents=True,exist_ok=True)
    for child in out.iterdir():
        if child.is_file():child.unlink()
        else:raise RuntimeError('Unexpected directory in dist/web; remove manually')
    for name in FILES:
        src=ROOT/name;dst=out/name
        if name.endswith('.html'):
            text=src.read_text(encoding='utf-8').replace('<html lang="es">','<html lang="es" data-edition="web">',1).replace('</head>','<meta name="theme-color" content="#101c22"><link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon-192.png"><link rel="apple-touch-icon" href="./icon-192.png"></head>',1)
            assert 'data-edition="web"' in text
            dst.write_text(text,encoding='utf-8')
        else:shutil.copyfile(src,dst)
    digest=hashlib.sha256(b''.join((out/n).read_bytes() for n in FILES)+(ROOT/'sw-template.js').read_bytes()).hexdigest()[:16]
    template=(ROOT/'sw-template.js').read_text(encoding='utf-8')
    hashes={n:hashlib.sha256((out/n).read_bytes()).hexdigest() for n in FILES}
    (out/'sw.js').write_text(template.replace('__BUILD_HASH__',digest).replace('__FILES__',json.dumps(FILES)).replace('__ASSET_HASHES__',json.dumps(hashes)),encoding='utf-8')
    (out/'.nojekyll').touch();return out
if __name__=='__main__':print(build())
