/* Worksheet Studio: cache agar alat bisa dibuka tanpa internet. Jaringan diutamakan, cache sebagai cadangan. */
var V='worksheet-studio-v19',F=['./','index.html','/edu-template.js','/edu-template.css','engine.css','app.css','print.css','engine.js','excel.js','print.js','app.js','qr.js','/tools/alur.js','/tools/jalur-prompt.js','/tools/alur.css','manifest.webmanifest'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return Promise.all(F.map(function(f){return c.add(f).catch(function(){})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(r).then(function(res){if(res.ok){var cp=res.clone();caches.open(V).then(function(c){c.put(r,cp)})}return res}).catch(function(){return caches.match(r).then(function(x){return x||caches.match('index.html')})}))});
