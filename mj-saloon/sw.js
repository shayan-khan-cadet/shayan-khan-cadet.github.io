const C='mj-salon-v46';
const ASSETS=['./','index.html','admin/','admin/index.html','gift/','gift/index.html','manifest.json','menu-manifest.json','img/male-480.webp?v=33','img/female-480.webp?v=33','img/logo-256.webp?v=33','img/icon-192.png?v=33','img/icon-512.png?v=33','img/icon-maskable-512.png?v=33'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.allSettled(ASSETS.map(a=>c.add(a)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||e.request.url.includes('/api/')||e.request.url.includes('app-version.json'))return;
 const url=new URL(e.request.url);
 const isImg=/\.(jpg|jpeg|png|webp)$/.test(url.pathname);
 if(isImg){
  // Versioned image URLs (?v=33): cache-first is safe, a version bump = new URL = fresh pic.
  // Unversioned images: network-first so a replaced file never stays stale.
  if(url.searchParams.has('v')){
   e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})));
  }else{
   e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
  }
  return;
 }
 // HTML/pages: network-first, cache only as offline fallback.
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
