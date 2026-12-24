const C="polaris-selector-v3.7.1-sec",F=["./","index.html","app.css","app.js","engine.js","vision.js","reader.js","manifest.webmanifest","icon.svg","icon-512.png","../assets/archivo-var.woff2","../assets/SpaceMono-Regular.ttf","../assets/SpaceMono-Bold.ttf"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:"reload"})))).catch(()=>{}));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("polaris-selector-v")&&x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
/* always ask the server first (skipping the browser cache), fall back to the saved copy offline */
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 const req=e.request.mode==="navigate"?new Request(u.href,{cache:"no-cache",credentials:"same-origin"}):new Request(e.request,{cache:"no-cache"});
 e.respondWith(fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:e.request.mode==="navigate"})))});
