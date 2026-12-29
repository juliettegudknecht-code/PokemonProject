const files=[
  "./",
  "assets/pika.mp3?v=voice2",
  "assets/featured/25.svg",
  "assets/featured/143.svg",
  "assets/featured/144.svg",
  "assets/featured/149.svg",
  "assets/featured/150.svg",
  "assets/featured/151.svg",
  "assets/featured/289.svg",
  "assets/featured/382.svg",
  "assets/dex.css?v=dex1",
  "js/stats-music.js?v=short1",
  "js/intro.js?v=hint1",
  "assets/reader.css",
  "data/code.js?v=seven1",
  "js/reader.js?v=dex1",
  "privacy.html",
  "terms.html",
  "fonts/itim-400.woff2",
  "fonts/nunito-400.woff2",
  "assets/style.css?v=aligned1",
  "data/data.js?v=seven1",
  "data/extra.js?v=seven1",
  "data/robustness.js?v=seven1",
  "js/app.js?v=dex3",
  "assets/theme.css?v=music13",
  "js/theme.js?v=mixtape1",
  "assets/charts.css?v=matte1",
  "js/charts.js?v=seven1",
  "assets/policies.css?v=matte1",
  "assets/notes.css?v=outline1",
  "data/diagnostics.js?v=seven1",
  "js/notes.js?v=paper1",
  "assets/notebook.css?v=models4",
  "manifest.webmanifest",
  "assets/icon-180.png",
  "assets/icon-192.png",
  "js/install.js?v=dex1",
  "fonts/nunito-700.woff2",
  "fonts/caveat-600.woff2",
  "assets/icon-512.png"
];
const prefix='pokemon-notebook-'+self.registration.scope;
const version=prefix+'-18';
// js/install.js fills this one. It outlives site updates so the artwork isn't downloaded again.
const artCache=prefix+'-art-1';
const artFolder=new URL('assets/dex/',self.registration.scope).pathname;
const urls=new Set(files.map(file=>new URL(file,self.registration.scope).pathname));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(version).catch(()=>null).then(cache=>cache?.addAll(files)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith(prefix)&&key!==version&&key!==artCache)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  if(url.href.split('?')[0]===self.registration.scope+'index.html')url.pathname=new URL(self.registration.scope).pathname;
  if(url.pathname.startsWith(artFolder)){
    event.respondWith((async()=>{
      try{
        const saved=await (await caches.open(artCache)).match(url.href);
        if(saved)return saved;
      }catch{}
      return fetch(request);
    })());
    return;
  }
  if(!urls.has(url.pathname))return;
  const key=request.mode==="navigate"?url.origin+url.pathname:url.href;
  // Cache storage may be unavailable even when the network works.
  const network=fetch(request);
  event.waitUntil(network.then(async response=>{
    if(response.status===200){
      const copy=response.clone();
      const cache=await caches.open(version);
      await cache.put(key,copy);
    }
  }).catch(()=>{}));
  event.respondWith((async()=>{
    let response;
    try{
      response=await network;
      if(response.status<500)return response;
    }catch{}
    try{
      const cache=await caches.open(version);
      const saved=await cache.match(key)||await cache.match(key,{ignoreSearch:true});
      if(saved)return saved;
    }catch{}
    if(response)return response;
    if(request.mode==="navigate")return fetch(request,{cache:'reload'});
    return Response.error();
  })());
});
