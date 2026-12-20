// The chart has its own clock. Music is controlled separately by the listener.
(()=>{
  const el=id=>document.getElementById(id);
  const film=el('reel'),stage=el('stage');
  // Plot the actual held-out comparison, on a common scale.
  const picks=['Slaking','Kyogre'].map(name=>DATA.rows.find(r=>r[1]===name));
  const values=picks.map(r=>r.slice(6,12));
  const ink=['#98284a','#244f8d'];
  const sums=values.map(v=>v.reduce((a,n)=>[...a,a[a.length-1]+n],[0]));
  const X=i=>43+63*i, Y=n=>275-n*.305;
  const names=['Start','HP','Atk','Def','Sp. Atk','Sp. Def','Speed'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let racers,caption;
  function page(){
    const grid=[0,200,400,600].map(n=>'<path d="M40 '+Y(n)+'H436" stroke="#cbc4bb" stroke-dasharray="4 4"/><text x="34" y="'+(Y(n)+5)+'" text-anchor="end">'+n+'</text>').join('');
    const axis=names.map((name,i)=>'<text text-anchor="middle" x="'+X(i)+'" y="300">'+name+'</text>').join('');
    const lanes=ink.map((color,k)=>'<g fill="'+color+'"><text class="key" text-anchor="middle" x="'+(115+k*228)+'" y="34">'+picks[k][1]+' <tspan id="score'+k+'">0</tspan></text>'+
      '<path id="line'+k+'" fill="none" stroke="'+color+'" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" '+(k?'stroke-dasharray="9 6"':'')+'/>'+
      '<g id="dots'+k+'">'+sums[k].map((n,i)=>'<circle cx="'+X(i)+'" cy="'+Y(n)+'" r="4.8" stroke="#fffaf0" stroke-width="1.5"/>').join('')+'</g></g>').join('');
    const pieces=ink.map((color,k)=>'<g id="piece'+k+'" stroke="#fffaf0" stroke-width="2.5" fill="'+color+'">'+(k?
      '<path d="M0-15L15 0 0 15-15 0Z"/><path d="M-6 1q3-6 6-2t6-2" stroke-linecap="round" fill="none"/>':
      '<circle r="13"/><path d="M2-8-5 1H0L-2 8 6-2H1Z" stroke="none" fill="white"/>')+'</g>').join('');
    stage.innerHTML='<div class="sheet"><svg role="img" aria-label="Cumulative base stats. Slaking leads until Kyogre passes it at Special Defense. Both finish at 670." viewBox="0 0 460 338"><path fill="#fbd6de" d="M33 13L196 11 191 39 37 42Z"/><path fill="#d6e8fc" d="M258 11L428 14 423 41 261 39Z"/><g class="axisInk">'+grid+axis+
      '<text x="230" y="326" text-anchor="middle">Cumulative base stats</text></g>'+
      '<path d="M46 48H185" stroke="'+ink[0]+'" stroke-width="3"/><path d="M275 48H411" stroke="'+ink[1]+'" stroke-width="3" stroke-dasharray="9 6"/>'+
      lanes+pieces+'</svg></div><p id="caption"></p>';
    racers=ink.map((_,k)=>({score:el('score'+k),line:el('line'+k),dots:Array.from(el('dots'+k).children),piece:el('piece'+k)}));
    caption=el('caption');
  }
  function draw(t){
    const progress=reduced.matches?6:Math.min(6,Math.max(0,(t-550)/1580));
    const step=Math.floor(progress);
    const f=Math.min(1,(progress-step)*1.35);
    const fraction=f*f*(3-2*f);
    const completed=step+(f===1?1:0);
    const x=X(step+fraction);
    const current=sums.map(s=>s[step]+((s[step+1]??s[step])-s[step])*fraction);
    const offset=Math.max(0,15-Math.abs(current[0]-current[1])*.12);
    racers.forEach((r,k)=>{
      const y=Y(current[k]);
      r.score.textContent=Math.round(current[k]);
      r.line.setAttribute('d','M'+sums[k].slice(0,step+1).map((v,i)=>X(i)+' '+Y(v)).join('L')+'L'+x+' '+y);
      r.dots.forEach((dot,i)=>dot.style.visibility=i<=completed?'visible':'hidden');
      r.piece.setAttribute('transform','translate('+(x+(k?offset:-offset))+' '+y+')');
    });
    if(f>0 && f<1){
      const gap=Math.round(current[0])-Math.round(current[1]);
      caption.textContent=['HP','Attack','Defense','Special Attack','Special Defense','Speed'][step]+' · '+(gap===0?'Even':(gap>0?'Slaking +':'Kyogre +')+Math.abs(gap));
      scene=-1;
    }else if(scene!==completed){
      scene=completed;
      const lead=sums[0][scene]-sums[1][scene];
      caption.textContent=scene===0?'Slaking vs. Kyogre':scene===6?'Tied at 670. Only Kyogre is Legendary.':
        ['','HP','Attack','Defense','Special Attack','Special Defense'][scene]+' · '+(lead>0?'Slaking leads by ':'Kyogre takes the lead by ')+Math.abs(lead)+'.';
    }
  }
  let anim,paused=false,elapsed=0,previous=0,scene=-1;
  function stop(){
    cancelAnimationFrame(anim);
    stage.replaceChildren();
  }
  function tick(now){
    if(!film.open||paused)return;
    elapsed+=Math.max(0,now-previous);previous=now;
    if(elapsed>=12000){film.close();return}
    draw(elapsed);
    el('progress').style.transform='scaleX('+elapsed/12000+')';
    anim=requestAnimationFrame(tick);
  }
  el('watch').onclick=()=>{
    stop();scene=-1;elapsed=0;paused=false;
    film.showModal();stage.classList.remove('hold');
    el('pauseFilm').textContent='Pause';
    page();previous=performance.now();tick(previous);
  };
  function pause(){
    paused=!paused;
    stage.classList.toggle('hold',paused);
    el('pauseFilm').textContent=paused?'Resume':'Pause';
    if(paused){cancelAnimationFrame(anim);}
    else{previous=performance.now();tick(previous)}
  }
  el('pauseFilm').onclick=pause;
  el('skipFilm').onclick=()=>film.close();
  film.onclose=stop;
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&film.open&&!paused)pause()});
  window.addEventListener('pagehide',()=>{if(film.open)film.close();stop()});
})();

// Independent Spotify transport, as in the Birthday Bay project.
(()=>{
  const button=document.getElementById('trainerSound');
  const panel=document.getElementById('themePlayer');
  const hint=document.getElementById('musicHint');
  const uri='spotify:track:3mNH9BXFcNElEFbgKqmq1J';
  let player,ready=false,playing=false,requested=false;
  function show(active){
    playing=active;
    button.textContent=active?'Ⅱ Pause theme':'♫ Play theme';
    button.setAttribute('aria-pressed',String(active));
    hint.textContent=active?'Pokémon Theme · Spotify':'If playback doesn’t start, press play in Spotify below.';
  }
  function fallback(){
    if(ready)return;
    hint.textContent='Use the Spotify player below or open the track in Spotify.';
    if(panel.querySelector('iframe'))return;
    const frame=document.createElement('iframe');
    frame.title='Pokémon Theme on Spotify';
    frame.src='https://open.spotify.com/embed/track/3mNH9BXFcNElEFbgKqmq1J';
    frame.allow='encrypted-media; fullscreen; picture-in-picture';
    document.getElementById('listen')?.replaceWith(frame);
    button.textContent='♫ Spotify player';
  }
  button.onclick=()=>{
    panel.hidden=false;
    if(!ready){requested=true;hint.textContent='Loading Spotify…';setTimeout(fallback,3500);return}
    if(playing)player.pause();
    else {show(false);player.play()}
  };
  window.onSpotifyIframeApiReady=api=>{
    const mount=document.getElementById('listen');
    if(!mount)return;
    api.createController(mount,{uri,width:'100%',height:152},controller=>{
      player=controller;
      controller.addListener('ready',()=>{
        if(ready)return;
        ready=true;show(false);
        if(requested)controller.play();
      });
      controller.addListener('playback_started',()=>show(true));
      controller.addListener('playback_update',e=>{
        if(typeof e.data.isPaused==='boolean')show(!e.data.isPaused);
      });
    });
  };
  const script=document.createElement('script');
  script.src='https://open.spotify.com/embed/iframe-api/v1';
  script.async=true;
  script.onerror=fallback;
  document.head.append(script);
})();
