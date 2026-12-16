const CACHE="ella-shell-v3-brand";self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(["/offline.html","/icons/brand-192.png","/icons/brand-512.png"])).then(()=>self.skipWaiting())));self.addEventListener("activate",e=>e.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(k=>k.startsWith("ella-shell-")&&k!==CACHE).map(k=>caches.delete(k)));if(self.registration.navigationPreload)await self.registration.navigationPreload.enable();await self.clients.claim()})()));self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==self.location.origin)return;if(r.mode==="navigate"){e.respondWith((async()=>{try{return await e.preloadResponse||await fetch(r)}catch{return await caches.match("/offline.html")||new Response("You are offline",{status:503})}})());return}if(!u.pathname.startsWith("/_next/static/")&&!u.pathname.startsWith("/icons/"))return;e.respondWith((async()=>{const c=await caches.open(CACHE),hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok){await c.put(r,res.clone());const keys=await c.keys();if(keys.length>100)await Promise.all(keys.filter(k=>k.url.includes("/_next/static/")).slice(0,keys.length-100).map(k=>c.delete(k)))}return res})())})
// Phone push notifications: show the alert, and open its page when tapped.
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {body: e.data && e.data.text()}; }
  e.waitUntil(self.registration.showNotification(d.title || "Ella", {
    body: d.body || "You have a new update in Ella.",
    icon: "/icons/brand-192.png",
    badge: "/icons/brand-192.png",
    data: {url: typeof d.url === "string" && d.url.startsWith("/") && !d.url.startsWith("//") ? d.url : "/notifications"},
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || "/notifications", self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin && "navigate" in w) { await w.focus(); return w.navigate(url); }
    }
    return self.clients.openWindow(url);
  })());
});
