// Đổi nội dung web thì đổi VERSION để máy người dùng nhận bản mới
const VERSION='ulq-bb55db79-logo',FILES=["./", "index.html", "manifest.json", "logo.png", "icon-192.png", "icon-512.png", "maskable-192.png", "maskable-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ulq-')&&x!==VERSION).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
