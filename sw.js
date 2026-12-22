/* 行事曆：讓網頁可以離線打開。資料不會經過這裡，只快取網頁本身和字型。 */
const V="calendar-c8ca1d81f6";
const FONTS="calendar-fonts";
const SHELL=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./apple-touch-icon.png"];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("calendar-")&&k!==V&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  let u;try{u=new URL(r.url)}catch(_){return}
  if(u.hostname==="api.github.com"||u.hostname.endsWith("githubusercontent.com"))return;
  if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.open(FONTS).then(async c=>{
      const hit=await c.match(r);if(hit)return hit;
      try{const res=await fetch(r);if(res&&(res.ok||res.type==="opaque"))c.put(r,res.clone());return res}catch(_){return Response.error()}
    }));
    return;
  }
  if(u.origin!==self.location.origin)return;
  if(r.mode==="navigate"){
    e.respondWith((async()=>{
      const c=await caches.open(V);
      const cached=await c.match("./index.html");
      const net=fetch(r).then(res=>{if(res&&res.ok&&res.type==="basic")c.put("./index.html",res.clone());return res}).catch(()=>null);
      if(cached){e.waitUntil(net);return cached}
      const res=await net;
      return res||new Response("<!doctype html><meta charset=utf-8><p style='font:16px sans-serif;padding:24px'>目前離線。第一次打開行事曆需要網路，之後就能離線使用。</p>",{status:503,headers:{"Content-Type":"text/html;charset=utf-8"}});
    })());
    return;
  }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{if(res&&res.ok&&res.type==="basic"){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp))}return res})));
});
