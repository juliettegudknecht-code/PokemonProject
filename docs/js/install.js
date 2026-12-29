function showConnection(){
  document.getElementById('offline').hidden=navigator.onLine;
}
showConnection();
window.addEventListener('online',showConnection);
window.addEventListener('offline',showConnection);
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline mode unavailable',error));
}
// Save all the Pokédex artwork so random catches work offline.
let savingArt=false;
async function saveArtwork(){
  if(savingArt||!('caches' in window)||!('serviceWorker' in navigator))return;
  savingArt=true;
  try{
    const scope=new URL('./',location.href).href;
    const cache=await caches.open('pokemon-notebook-'+scope+'-art-1');
    const saved=new Set((await cache.keys()).map(request=>request.url));
    const queue=[...new Set(DATA.rows.map(row=>row[0]))].filter(id=>!featuredArt.has(id))
      .map(id=>new URL(artFile(id),scope).href).filter(url=>!saved.has(url));
    const worker=async()=>{
      while(queue.length&&navigator.onLine)await cache.add(queue.shift()).catch(()=>{});
    };
    await Promise.all(Array.from({length:8},worker));
  }catch(error){console.warn('Artwork not saved for offline use',error)}
  savingArt=false;
}
// Anything missed is picked up on the next visit or when the connection returns.
window.addEventListener('online',saveArtwork);
if(document.readyState==='complete')saveArtwork();
else window.addEventListener('load',saveArtwork);
