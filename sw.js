/* অফলাইন সার্ভিস ওয়ার্কার: জমা কপি থেকে সাথে সাথে খোলে, পেছনে নতুন সংস্করণ নামায় */
const CACHE='jamalul-ulum-v3';
const FILES=['./','index.html','config.js','manifest.webmanifest','favicon.png','apple-touch-icon.png','logo.jpg','splash.jpg','director.jpg','icon-192.png','icon-512.png','icon-maskable-512.png','sign-muhtamim.png','sign-nazem.png'];
const FONTCSS='https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Tiro+Bangla&family=Amiri+Quran&display=swap';
const STATIC=/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|drive\.google\.com\/thumbnail|lh\d+\.googleusercontent\.com)/;

const keep=async(c,url,opt)=>{try{const r=await fetch(url,opt);if(r.ok){await c.put(url,r.clone());return r}}catch(e){}};

self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await Promise.all(FILES.map(f=>keep(c,f,{cache:'reload'})));
  const css=await keep(c,FONTCSS,{mode:'cors'});
  if(css){const urls=(await css.text()).match(/https:\/\/fonts\.gstatic\.com[^)]+/g)||[];await Promise.all(urls.map(u=>keep(c,u)))}
  await self.skipWaiting();
})()));

self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url),same=u.origin===location.origin;
  if(req.method!=='GET'||!(same||STATIC.test(req.url)))return;   // গুগল সীটের ডাটা এখানে আটকায় না
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),page=req.mode==='navigate';
    const old=await c.match(page?'index.html':req,{ignoreSearch:same});
    const net=fetch(req).then(async r=>{
      if(r.ok||r.type==='opaque')await c.put(page?'index.html':(same?u.origin+u.pathname:req),r.clone());
      return r});
    // রিফ্রেশ বোতাম চাপলে আগে ইন্টারনেট থেকে আনে
    if(req.cache==='reload'||/[?&]r=\d+/.test(u.search))return net.catch(()=>old||Response.error());
    if(old){e.waitUntil(net.catch(()=>{}));return old}
    return net;
  })());
});
