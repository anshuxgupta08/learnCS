/* Service worker: app shell cached for offline use. Bump CACHE on every deploy. */
const CACHE='lwa-v2',SHELL=['./','index.html','manifest.webmanifest','assets/css/style.css','assets/js/db.js','assets/js/app.js','data/domains.json','data/resources.json','data/roadmaps.json','assets/images/icon.svg','assets/images/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>clients.claim()))});
/* Stale-while-revalidate for everything (same-origin files, fonts, icons CDN). */
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true});
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r}).catch(()=>hit);
  return hit||net}))});