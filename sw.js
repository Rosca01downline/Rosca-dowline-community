const CACHE="rosca-pwa-v208-taptap-false-start-penalty";
const ASSETS=["./","./index.html","./styles.css","./app.js","./snake-game.js","./tap-tap.js","./rescue-game.js","./prisoner-escape.js","./manifest.webmanifest","./icons/rosca-logo.svg","./images/rosca-splash-1.jpg","./images/ariary-10000-loading.webp","./icons/ludo-icon.svg","./bajaj-terrain.js","./bajaj-game.js","./fanorina-fito.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET" || new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(r=>{
    const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r;
  }).catch(()=>caches.match("./index.html"))));
});
