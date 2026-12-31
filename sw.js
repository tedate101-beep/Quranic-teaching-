const V='mq-shell-v34',SHELL=['./','index.html','progress.html','tajweed.html','certificate.js','reminders.js','honor.js','theme.js','fonts/fonts.css','honor.html','halaqa.html','privacy.html','manifest.json','certificates.html','verify.html','certificates.js','certlib.js','whatsnew.js','icon-512.png','qrcode.min.js','jsbarcode.min.js','logo-cert.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('mq-shell')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin===location.origin){
  /* الأول من الكاش فورًا والتحديث في الخلفية — سرعة وبدون استهلاك نت */
  e.respondWith(caches.open(V).then(async ch=>{
    const hit=await ch.match(r);
    const net=fetch(r).then(x=>{if(x&&x.ok)ch.put(r,x.clone());return x}).catch(()=>null);
    if(hit)return hit;
    const x=await net;
    return x||new Response('',{status:504,statusText:'offline'});
  }));
 }
 else if(/fonts\.(googleapis|gstatic)|cdnjs|www\.gstatic\.com/.test(u.host)){e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{const c=x.clone();caches.open(V).then(ch=>ch.put(r,c));return x})))}});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window'}).then(l=>l.length?l[0].focus():clients.openWindow('./index.html')))});
