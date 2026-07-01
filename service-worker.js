const CACHE_NAME="sentinela-operacional-v2.0.0";
const ASSETS=[
  "./","./index.html","./manifest.webmanifest","./css/styles.css",
  "./js/db.js","./js/rules.js","./js/local-ai.js","./js/app.js",
  "./data/base-procedimentos.json","./data/base-juridica.json",
  "./icons/icon-192.png","./icons/icon-512.png"
];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET")return;
  event.respondWith(caches.match(event.request).then(cached=>{
    if(cached)return cached;
    return fetch(event.request).then(response=>{
      const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy)).catch(()=>{});
      return response;
    }).catch(()=>event.request.mode==="navigate"?caches.match("./index.html"):new Response("Recurso indisponível offline.",{status:503}));
  }));
});