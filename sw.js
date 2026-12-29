// Network first: updates appear without version bumps. The cache is only the offline fallback.
const CACHE='neon-ashes-v13';
const ASSETS=['/','/manifest.webmanifest','/icon.svg','/styles.css',...'config data state draw-world draw-screens dialog explore battle menus input main'.split(' ').map(n=>`/js/${n}.js`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
  if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}
  return r;
 }).catch(()=>caches.match(e.request)));
});
