// A short slideshow of the same still portraits used in the comparison.
(()=>{
  const reel=$('introReel'),photos=$('photos'),music=$('introMusic');
  const pairs=[['Pikachu','Snorlax'],['Mew','Mewtwo'],['Dragonite','Articuno'],['Mew','Pikachu']].map(pair=>pair.map(name=>rows.find(r=>r[1]===name)));
  let timer,slide=0,prepared=false;
  function prepare(){
    if(prepared)return;
    prepared=true;
    photos.innerHTML=pairs.map(pair=>'<div class="duo" hidden>'+pair.map(r=>
      '<figure style="--type-color:'+typeInk[r[2]]+'">'+
      (r[0]===25?'<button type="button" data-pika aria-label="Hear Pikachu say Pika!">'+art(25)+'</button>':art(r[0]))+
      '<figcaption>'+r[1]+'</figcaption></figure>').join('')+'</div>').join('');
    $('reelSteps').innerHTML='<i></i>'.repeat(pairs.length);
  }
  const cry=$('pikaCry');
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-pika]'))return;
    cry.currentTime=0;
    cry.play().catch(()=>{});
  });
  let muted=false;
  function ready(){
    window.dispatchEvent(new CustomEvent('notebookReady',{detail:{muted}}));
  }
  function soundtrack(){
    music.textContent='♫ Sound on';
    music.setAttribute('aria-pressed','false');
    if(muted)return;
    statMusic.welcome(slide-1,()=>{
      music.textContent='Mute ♫';
      music.setAttribute('aria-pressed','true');
    });
  }
  function stop(){
    if(!reel.open)return;
    statMusic.stop();
    clearTimeout(timer);
    reel.close();
    ready();
  }
  function next(){
    if(!reel.open)return;
    if(slide===pairs.length){stop();return}
    Array.from(photos.children).forEach((duo,i)=>{
      duo.hidden=slide!==i;
      $('reelSteps').children[i].classList.toggle('seen',i<=slide);
    });
    slide++;
    soundtrack();
    timer=setTimeout(next,1500);
  }
  function play(){
    prepare();
    slide=0;
    window.dispatchEvent(new Event('quietTheme'));
    reel.showModal();
    next();
  }
  music.hidden=!statMusic.supported;
  music.onclick=()=>{
    muted=music.getAttribute('aria-pressed')==='true';
    if(muted){statMusic.stop();soundtrack()}
    else{
      clearTimeout(timer);
      slide=0;
      next();
    }
  };
  $('playIntro').onclick=play;
  $('skipIntro').onclick=stop;
  reel.oncancel=stop;
  window.addEventListener('hashchange',stop);
  if(document.hidden||!['','#compare'].includes(location.hash)||
     matchMedia('(prefers-reduced-motion: reduce)').matches)return ready();
  prepare();
  // Avoid holding the page up for missing artwork or interrupting a visitor.
  const requestedAt=performance.now();
  let interacted=false;
  const cancel=()=>{interacted=true};
  for(const event of ['pointerdown','keydown','wheel','touchstart'])
    document.addEventListener(event,cancel,{once:true,passive:true});
  const first=Array.from(photos.firstElementChild.querySelectorAll('img'));
  Promise.race([Promise.all(first.map(img=>img.decode())),new Promise(resolve=>setTimeout(resolve,3000))]).then(()=>{
    if(!interacted&&!document.hidden&&performance.now()-requestedAt<3000&&
       !document.querySelector('dialog[open]')&&['','#compare'].includes(location.hash))play();
    else ready();
  }).catch(ready);
})();
