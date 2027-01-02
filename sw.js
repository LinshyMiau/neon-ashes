// Network first: updates appear without version bumps. The cache is only the offline fallback.
const CACHE='neon-ashes-v59';
const ASSETS=['/','/manifest.webmanifest','/icon.svg','/styles.css','/js/render-theme.js','/js/district-styles.js','/js/render-theme-dom.js','/js/render-math.js','/js/environment-archetypes.js','/js/district-generation.js','/js/render-camera.js','/js/render-scene.js','/js/draw-lighting.js','/js/draw-textures.js','/js/draw-primitives.js','/js/draw-environment.js','/js/building-kit.js','/js/terrace-house-layout.js','/js/draw-house.js','/js/draw-actors.js','/js/draw-interiors.js','/js/draw-world.js','/js/draw-map.js','/js/draw-crew.js','/js/draw-journal.js','/js/draw-combat.js','/js/draw-event.js','/js/draw-screens.js','/js/config.js','/js/data.js','/js/state.js','/js/events.js','/js/dialog.js','/js/explore.js','/js/battle.js','/js/progression.js','/js/district-schema.js','/js/district-data.js','/js/districts.js','/js/quests.js','/js/initialize.js','/js/menus.js','/js/input.js','/js/main.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
  if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy))}
  return r;
 }).catch(()=>caches.match(e.request)));
});
