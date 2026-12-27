self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json();}catch(_){}
e.waitUntil(self.registration.showNotification(d.title||'وسام سمارت',{body:d.body||'',tag:'n'+(d.id||''),icon:'icon-192.png',badge:'icon-192.png',lang:'ar',dir:'rtl'}));});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL('./#/alerts',self.registration.scope).href;
e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{const c=l[0];return c?c.focus().then(w=>w.navigate?w.navigate(u):w).catch(()=>self.clients.openWindow(u)):self.clients.openWindow(u);}));});
