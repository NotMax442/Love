const CACHE = 'chess-stockfish18-offline-v1';
const CORE = ['./chess.html','./stockfish-18-lite-single.js','./stockfish-18-lite-single.wasm'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('chess-stockfish18-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e => {
  if(e.request.method!=='GET') return;
  const u=new URL(e.request.url);
  if(u.origin!==self.location.origin) return;
  const isCore=CORE.some(p=>new URL(p,self.location.href).href===u.href);
  if(!isCore) return;
  e.respondWith(caches.open(CACHE).then(async c=>{
    const cached=await c.match(e.request);
    if(cached) return cached;
    const response=await fetch(e.request);
    if(response.ok) await c.put(e.request,response.clone());
    return response;
  }));
});
