const V='ponto-v14', N='14', F=['./','index.html','app.js?v=14','manifest.json','icon-192.png','icon-512.png'];
// só instala se index.html e app.js forem desta mesma versão; senão a instalação falha e o app continua na versão anterior
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(V);
  for(const u of F){
    const r=await fetch(new Request(u,{cache:'reload'}));
    if(!r.ok)throw new Error(u);
    if(u==='./'||u==='index.html'){if(!(await r.clone().text()).includes(`data-v="${N}"`))throw new Error('index.html desatualizado')}
    if(u.startsWith('app.js')){if(!(await r.clone().text()).includes(`APP_V=${N}`))throw new Error('app.js desatualizado')}
    await c.put(u,r);
  }
  await self.skipWaiting();
})().catch(async err=>{await caches.delete(V);throw err})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('ponto-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.open(V).then(c=>c.match(e.request)).then(r=>r||fetch(e.request))));
