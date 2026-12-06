import json,re,hashlib
from pathlib import Path
from build_web import build,FILES
out=build();assert set(p.name for p in out.iterdir())==set(FILES)|{'sw.js','.nojekyll'}
for f in out.glob('*.mjs'):
    for name in re.findall(r'''from\s*["']\./([\w-]+\.mjs)["']''',f.read_text(encoding='utf-8')):assert (out/name).is_file(),name
for f in out.glob('*.html'):
    text=f.read_text(encoding='utf-8');assert 'data-edition="web"' in text;assert not re.search(r'(href|src)="/(?!/)',text)
    for name in re.findall(r'''from\s*["']\./([\w-]+\.mjs)["']''',text):assert (out/name).is_file(),name
m=json.loads((out/'manifest.webmanifest').read_text(encoding='utf-8'));assert m['scope']=='./';assert (out/m['start_url']).is_file()
for i in m['icons']:assert (out/i['src']).is_file()
assert '__BUILD_HASH__' not in (out/'sw.js').read_text(encoding='utf-8');assert '__FILES__' not in (out/'sw.js').read_text(encoding='utf-8')
sw=(out/'sw.js').read_text(encoding='utf-8');assert '__ASSET_HASHES__' not in sw
hashes=json.loads(re.search(r'const hashes=(\{[^\n]+\});',sw).group(1));assert hashes=={n:hashlib.sha256((out/n).read_bytes()).hexdigest() for n in FILES}
print('OK: static allowlist, relative paths, manifest, complete dependency graph, no server or private files')
