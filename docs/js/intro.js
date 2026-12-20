// A short slideshow of the same still portraits used in the comparison.
(()=>{
  const reel=$('introReel'),photos=$('photos'),music=$('trainerSound');
  const pairs=[4,2,1,0].map(i=>cases[i].slice(0,2).map(name=>rows.find(r=>r[1]===name)));
  let timer,slide=0,prepared=false;
  function prepare(){
    if(prepared)return;
    prepared=true;
    photos.innerHTML=pairs.map(pair=>'<div class="duo" hidden>'+pair.map(r=>
      '<figure style="--type-color:'+typeInk[r[2]]+'">'+art(r[0])+
      '<figcaption><small>'+number(r)+'</small>'+r[1]+'</figcaption></figure>').join('')+'</div>').join('');
    $('reelSteps').innerHTML='<i></i>'.repeat(pairs.length);
  }
  function stop(){
    clearTimeout(timer);
    if(reel.open)reel.close();
  }
  function next(){
    if(!reel.open)return;
    if(slide===pairs.length){stop();return}
    Array.from(photos.children).forEach((duo,i)=>{
      duo.hidden=slide!==i;
      $('reelSteps').children[i].classList.toggle('seen',i<=slide);
    });
    slide++;
    timer=setTimeout(next,1500);
  }
  function play(){
    prepare();
    slide=0;
    reel.showModal();
    next();
  }
  function syncMusic(){
    $('introMusic').textContent=music.textContent;
    $('introMusic').hidden=!navigator.onLine;
  }
  new MutationObserver(syncMusic).observe(music,{childList:true});
  syncMusic();
  $('introMusic').onclick=()=>music.click();
  $('playIntro').onclick=play;
  $('skipIntro').onclick=stop;
  reel.oncancel=stop;
  window.addEventListener('hashchange',stop);
  if(!navigator.onLine||document.hidden||!['','#compare'].includes(location.hash)||
     matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  prepare();
  // Avoid holding the page up for missing artwork or interrupting a visitor.
  const requestedAt=performance.now();
  let interacted=false;
  const cancel=()=>{interacted=true};
  for(const event of ['pointerdown','keydown','wheel','touchstart'])
    document.addEventListener(event,cancel,{once:true,passive:true});
  const first=Array.from(photos.firstElementChild.querySelectorAll('img'));
  Promise.all(first.map(img=>img.decode())).then(()=>{
    if(!interacted&&!document.hidden&&performance.now()-requestedAt<3000&&
       !document.querySelector('dialog[open]')&&['','#compare'].includes(location.hash))play();
  }).catch(()=>{});
})();
