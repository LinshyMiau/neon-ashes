import os, sys
src = next((f for f in ('src_src_index.html', 'index.html') if os.path.exists(f)), None)
if not src: sys.exit(0)
L = open(src, encoding='utf-8').read().split('\n')
if "(()=>{'use strict';" not in L: sys.exit(0)
a, b = L.index('<style>'), L.index('</style>')
c, d = L.index('<script>'), L.index('</script>')
js = L[c+1:d]
while not js[-1].strip(): js.pop()
assert js[-1] == '})();' and len(js) > 620
js = [''] + js[1:-1]
parts = [('config',1),('data',31),('state',80),('draw-world',124),('draw-screens',237),('dialog',408),('explore',433),('battle',448),('menus',496),('input',543),('main',627)]
os.makedirs('js', exist_ok=True)
for i, (n, s) in enumerate(parts):
    e = parts[i+1][1]-1 if i+1 < len(parts) else len(js)
    open(f'js/{n}.js', 'w', encoding='utf-8').write("'use strict';\n" + '\n'.join(js[s-1:e]).lstrip('\n') + '\n')
tags = [f'<script src="/js/{n}.js"></script>' for n, _ in parts]
html = L[:a] + ['<link rel="stylesheet" href="/styles.css">'] + L[b+1:c] + tags + L[d+1:]
open('styles.css', 'w', encoding='utf-8').write('\n'.join(L[a+1:b]) + '\n')
assets = ['/', '/manifest.webmanifest', '/icon.svg', '/styles.css'] + [f'/js/{n}.js' for n, _ in parts]
sw = """const CACHE='neon-ashes-shell-v12';const ASSETS=[%s];self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}return r}).catch(()=>cached)))})
""" % ','.join(f"'{x}'" for x in assets)
open('sw.js', 'w', encoding='utf-8').write(sw)
open('index.html', 'w', encoding='utf-8').write('\n'.join(html))
if src != 'index.html': os.remove(src)
