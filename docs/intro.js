// An optional four-scene opener. No media requests or audio until an explicit click.
(()=>{
  const el=id=>document.getElementById(id);
  const film=el('reel'),stage=el('stage');
  const slides=[
    '<aside>2022 · Python for Data Science</aside><h2>Predicting <span>Legendary</span> Pokémon</h2>',
    '<div class="equal"><div>Slaking<strong>670</strong></div><div>Kyogre<strong>670</strong></div></div><h2>Same total.</h2><p>Only Kyogre is Legendary.</p>',
    '<div class="filmStats" aria-hidden="true">'+[100,100,90,150,140,90].map((v,i)=>'<b style="height:'+v*.6+'px;animation-delay:'+i*.065+'s"></b>').join('')+'</div><h2>Six stats. <span>Five models.</span></h2><p>800 entries across six generations.</p>',
    '<aside>2026 · Back to the notebook</aside><h2>One generation <span>left out.</span></h2><p>That’s the test I gave each model.</p>'
  ];
  let ctx,bus,anim,paused=false,muted=false,elapsed=0,previous=0,scene=-1;
  function sound(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ctx=new Audio();
    bus=ctx.createGain();bus.gain.value=.24;bus.connect(ctx.destination);
    const origin=ctx.currentTime+.025;
    function note(pitch,beat,length,volume,wave){
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      const start=origin+beat*.375,end=start+length*.375;
      osc.type=wave;
      osc.frequency.value=440*2**((pitch-69)/12);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(volume,start+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,end);
      osc.connect(gain);gain.connect(bus);osc.start(start);osc.stop(end+.01);
    }
    // Original eight-bar chip arrangement in D major, 160 BPM.
    const lead=[[74,78,81,83,81,78,76,0],[71,74,78,81,78,76,74,0],
      [67,71,74,78,79,78,74,71],[69,73,76,81,0,76,73,0],
      [74,78,81,86,83,81,78,0],[79,78,74,71,74,78,79,83],
      [81,76,73,69,73,76,81,85],[86,81,78,74,86,0,0,0]];
    lead.forEach((bar,i)=>{
      const root=[50,47,43,45,50,43,45,50][i];
      bar.forEach((pitch,j)=>{if(pitch)note(pitch,i*4+j/2,i===7&&j===4?1.9:.56,.29,'triangle')});
      [0,1,2,3].forEach(j=>{
        if(i===7&&j>2)return;
        note(root+(j===1?7:0),i*4+j,.94,.24,'sine');
        if(i!==7)note(root+24,i*4+j+.5,.24,.046,'square');
      });
    });
    ctx.resume().catch(()=>{});
  }
  function stop(){
    cancelAnimationFrame(anim);
    if(ctx){ctx.close().catch(()=>{});ctx=null}
    bus=null;stage.replaceChildren();
  }
  function tick(now){
    if(!film.open||paused)return;
    elapsed+=Math.max(0,now-previous);previous=now;
    if(elapsed>=12000){film.close();return}
    const next=Math.floor(elapsed/3000);
    if(next!==scene){
      scene=next;
      stage.innerHTML='<span aria-hidden="true" class="spark">✦</span><span aria-hidden="true" class="spark">✧</span><article>'+slides[next]+'</article>';
    }
    el('progress').style.transform='scaleX('+elapsed/12000+')';
    anim=requestAnimationFrame(tick);
  }
  el('watch').onclick=()=>{
    stop();scene=-1;elapsed=0;paused=false;muted=false;
    film.showModal();stage.classList.remove('hold');
    try{sound()}catch{stop()}
    el('muteFilm').disabled=!bus;
    el('muteFilm').textContent=bus?'Mute':'Silent';
    el('pauseFilm').textContent='Pause';
    previous=performance.now();tick(previous);
  };
  function pause(){
    paused=!paused;
    stage.classList.toggle('hold',paused);
    el('pauseFilm').textContent=paused?'Resume':'Pause';
    if(paused){cancelAnimationFrame(anim);ctx?.suspend().catch(()=>{})}
    else{ctx?.resume().catch(()=>{});previous=performance.now();tick(previous)}
  }
  el('pauseFilm').onclick=pause;
  el('muteFilm').onclick=()=>{
    muted=!muted;
    if(bus)bus.gain.setTargetAtTime(muted?0:.24,ctx.currentTime,.01);
    el('muteFilm').textContent=muted?'Unmute':'Mute';
  };
  el('skipFilm').onclick=()=>film.close();
  film.onclose=stop;
  film.querySelector('a').onclick=()=>film.close();
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&film.open&&!paused)pause()});
  window.addEventListener('pagehide',()=>{if(film.open)film.close();stop()});
})();
