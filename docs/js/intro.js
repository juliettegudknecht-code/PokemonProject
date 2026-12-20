// A short slideshow of the same still portraits used in the comparison.
(()=>{
  const reel=$('introReel'),photos=$('photos'),music=$('introMusic');
  const story=[
    [25,'Pikachu','I tested 7 machine learning models on 800 Pokédex entries!','click me!','#ffdf74','#fff0ba'],
    [149,'Dragonite','Can you guess which one’s Legendary?','Dragonite?','#ffb378','#ffe8cf'],
    [144,'Articuno','Or is it Articuno?','Your guess?','#a9e1f8','#d8f4ff'],
    [144,'Articuno','It’s Articuno!','★ Legendary ★','#ffe088','#eee3ff']
  ];
  let timer,slide=0,prepared=false,paused=false;
  function prepare(){
    if(prepared)return;
    prepared=true;
    photos.innerHTML=story.map(([id,name,caption,label,color,paper],i)=>
      '<div class="snapshot" style="--sun:'+color+';--paper:'+paper+'" hidden>'+
      '<p>'+caption+'</p><figure>'+
      (id===25?'<button type="button" data-pika aria-label="click me! Hear Pikachu say Pika Pika!">'+art(id)+'</button>':art(id))+
      '<figcaption>'+name+'</figcaption><span class="scribble"'+(id===25?' data-pika':'')+'>'+label+'</span>'+
      '</figure></div>').join('');
    $('reelSteps').innerHTML='<i></i>'.repeat(story.length);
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
    if(slide===story.length){stop();return}
    Array.from(photos.children).forEach((frame,i)=>{
      frame.hidden=slide!==i;
      $('reelSteps').children[i].classList.toggle('seen',i<=slide);
    });
    slide++;
    soundtrack();
    timer=setTimeout(next,slide===1?2600:1650);
  }
  function play(){
    prepare();
    slide=0;
    paused=false;
    $('holdIntro').textContent='Pause';
    window.dispatchEvent(new Event('quietTheme'));
    reel.showModal();
    next();
  }
  $('holdIntro').onclick=()=>{
    paused=!paused;
    $('holdIntro').textContent=paused?'Resume':'Pause';
    if(paused){clearTimeout(timer);statMusic.stop()}
    else{slide--;next()}
  };
  music.hidden=!statMusic.supported;
  music.onclick=()=>{
    muted=music.getAttribute('aria-pressed')==='true';
    if(muted){statMusic.stop();soundtrack()}
    else{
      clearTimeout(timer);
      paused=false;
      $('holdIntro').textContent='Pause';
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
  const first=Array.from(photos.querySelectorAll('img'));
  Promise.race([Promise.all(first.map(img=>img.decode())),new Promise(resolve=>setTimeout(resolve,3000))]).then(()=>{
    if(!interacted&&!document.hidden&&performance.now()-requestedAt<3000&&
       !document.querySelector('dialog[open]')&&['','#compare'].includes(location.hash))play();
    else ready();
  }).catch(ready);
})();
