/* Sidekick hors ligne : la page vient du réseau si elle répond vite, sinon du téléphone. Les sons ne sont téléchargés qu'une fois. */
const C='sidekick-1',HOME=new URL('./',self.registration.scope).href,FIXE=['familjen.woff2','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png','icon-512.png'];
const enCours=new Map();
/* un seul téléchargement par fichier, même demandé deux fois en même temps */
const charge=async(u,frais)=>{const c=await caches.open(C),r=await c.match(u);if(r&&!frais)return r;if(!enCours.has(u))enCours.set(u,(async()=>{try{const f=await fetch(u,{cache:'no-cache'});if(f.ok)await c.put(u,f.clone());return f}finally{enCours.delete(u)}})());return(await enCours.get(u)).clone()};
const sons=html=>[...new Set(html.match(/(?:drums|atmos)\.js\?v=\w+/g)||[])].map(f=>new URL(f,HOME).href);
/* la page gardée n'est remplacée que lorsque ses sons sont là : hors ligne, tout est toujours assorti */
const range=async rep=>{const html=await rep.clone().text(),l=sons(html);if(!l.length)throw 0;for(const u of l)if(!(await charge(u)).ok)throw 0;const c=await caches.open(C);await c.put(HOME,rep);for(const q of await c.keys())if(/(?:drums|atmos)\.js/.test(q.url)&&!l.includes(q.url))await c.delete(q)};
const page=()=>fetch(HOME,{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{await Promise.all(FIXE.map(f=>charge(new URL(f,HOME).href,true)));await range(await page())})())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('sidekick-')&&k!==C)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!u.href.startsWith(HOME))return;
  if(q.mode==='navigate'){const net=page();e.waitUntil(net.then(r=>range(r.clone())).catch(()=>{}));
    e.respondWith((async()=>{const garde=await(await caches.open(C)).match(HOME);if(!garde)return net;return Promise.race([net.then(r=>r.clone()).catch(()=>garde),new Promise(f=>setTimeout(()=>f(garde),1500))])})());return}
  if(u.pathname.endsWith('/sw.js'))return;
  e.respondWith(charge(u.href))});
