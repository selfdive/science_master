const PREFIX = 'science-master-offline-';
// Every release (including question-only edits) MUST change this identifier.
const RELEASE = '3.4.1-20261214-r1';
const CACHE = PREFIX + RELEASE;
const url = p => new URL(p,self.registration.scope).href;
const CORE = ['./index.html','./style.css','./manifest.json'].map(url);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  try {
    const responses=await Promise.all(CORE.map(u=>fetch(new Request(u,{cache:'reload'}))));
    if(responses.some(r=>!r.ok)) throw Error('Incomplete release');
    // Protect against a partially published GitHub Pages deployment.
    if(!(await responses[0].clone().text()).includes("const APP_VERSION = 'v3.4.1-offline")) throw Error('Version mismatch');
    await Promise.all(CORE.map((u,i)=>c.put(u,responses[i])));
    try {await c.add(new Request(url('./icon.png'),{cache:'reload'}));} catch (_) {}
  } catch(e) {await caches.delete(CACHE);throw e;}
  // Do NOT skipWaiting automatically: an existing study session may be active.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Keep the immediately preceding cache for legacy open documents.
  const old=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE);
  for(const k of old.slice(0,-1)) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const c=await caches.open(CACHE);
    return (await c.match(r.mode==='navigate'?url('./index.html'):r,{ignoreSearch:true}))||fetch(r);
  })());
});
self.addEventListener('message',event=>{
  const port=event.ports[0]; if(!port)return;
  if(event.data==='check-offline') event.waitUntil((async()=>{
    const c=await caches.open(CACHE);port.postMessage((await Promise.all(CORE.map(u=>c.match(u)))).every(Boolean)?'ready':'missing');
  })());
  if(event.data==='activate-if-alone') event.waitUntil((async()=>{
    const clients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(self.registration.scope));
    if(clients.length!==1||clients[0].id!==event.source?.id){port.postMessage('deferred');return;}
    port.postMessage('activating');await self.skipWaiting();
  })());
});
