// Keeps the page, fonts and Tamil text on the device so it opens offline.
const SHELL='bible-shell-25362681',TEXT='bible-tamil-1';
const FILES=['./','manifest.webmanifest','icon-192.png','fonts/alegreya.woff2','fonts/sans-400.woff2','fonts/sans-700.woff2','fonts/tamil.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('bible-')&&n!==SHELL&&n!==TEXT).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const text=u.pathname.includes('/tamil/');
  e.respondWith((async()=>{
    const c=await caches.open(text?TEXT:SHELL);
    // The page itself is refreshed when online; everything else comes from the device first.
    if(e.request.mode==='navigate'){try{const r=await fetch(e.request);if(r.ok)c.put('./',r.clone());return r}catch(_){return await c.match('./')||Response.error()}}
    const hit=await c.match(e.request);if(hit)return hit;
    const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r;
  })());
});
