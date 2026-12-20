function showConnection(){
  document.getElementById('offline').hidden=navigator.onLine;
}
showConnection();
window.addEventListener('online',showConnection);
window.addEventListener('offline',showConnection);
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline mode unavailable',error));
}
