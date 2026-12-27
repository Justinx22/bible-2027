// Keeps the page, fonts and Tamil text on the device so it opens offline.
const SHELL='bible-shell-fdc207c2',TEXT='bible-tamil-1';
const FILES=['./','manifest.webmanifest','icon-192.png','config.js?v=f6bff18a','supabase.js?v=f6bff18a','cloud.js?v=f6bff18a','facts.json?v=e80e99fd','fonts/alegreya.woff2','fonts/sans-400.woff2','fonts/sans-700.woff2','fonts/tamil.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('bible-')&&n!==SHELL&&n!==TEXT).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const text=/\/(tamil|en|mean|mean-ta)\//.test(u.pathname);
  e.respondWith((async()=>{
    const c=await caches.open(text?TEXT:SHELL);
    // The page itself is refreshed when online; everything else comes from the device first.
    if(e.request.mode==='navigate'&&!/\/(index\.html)?$/.test(u.pathname))return fetch(e.request);
    if(e.request.mode==='navigate'){try{const r=await fetch(e.request.url,{cache:'no-cache'});if(r.ok)c.put('./',r.clone());return r}catch(_){return await c.match('./')||Response.error()}}
    const hit=await c.match(e.request);if(hit)return hit;
    const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r;
  })());
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch(_){}
  e.waitUntil(self.registration.showNotification(d.title||'Bible in 2027',{body:d.body||'Your reading for today is ready.',tag:d.tag,renotify:!!d.tag,icon:'icon-192.png',badge:'icon-192.png'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>{const c=w.find(x=>x.url.startsWith(self.registration.scope));return c?c.focus():self.clients.openWindow(self.registration.scope)}));
});
