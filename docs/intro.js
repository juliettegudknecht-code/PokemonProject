// The chart has its own clock. Music is controlled separately by the listener.
(()=>{
  const el=id=>document.getElementById(id);
  const film=el('reel'),stage=el('stage');
  // Plot the actual held-out comparison, on a common scale.
  const picks=['Slaking','Kyogre'].map(name=>DATA.rows.find(r=>r[1]===name));
  const values=picks.map(r=>r.slice(6,12));
  const sum=v=>v.reduce((a,b)=>a+b,0);
  const xy=(i,v)=>{
    const angle=i*Math.PI/3-Math.PI/2;
    return [230+Math.cos(angle)*v*.66,183+Math.sin(angle)*v*.66].map(x=>+x.toFixed(2));
  };
  const path=v=>'M'+v.map((n,i)=>xy(i,n).join(' ')).join('L')+'Z';
  const grid=[40,80,120,160].map(v=>'<path d="'+path(Array(6).fill(v))+'"/>').join('');
  const axis=DATA.stats.map((label,i)=>{
    const [x,y]=xy(i,160), [tx,ty]=xy(i,194);
    return '<path d="M230 183L'+x+' '+y+'"/><text x="'+tx+'" y="'+(ty+5)+'" text-anchor="'+(i%3===0?'middle':i<3?'start':'end')+'">'+label+'</text>';
  }).join('');
  const ink=['#b32f56','#295b9d'];
  const lines=values.map((v,k)=>'<g fill="'+ink[k]+'"><path class="trace" pathLength="1" d="'+path(v)+'" stroke="'+ink[k]+'" stroke-width="3.4" stroke-linejoin="round" fill-opacity=".12"/>'+
    v.map((n,i)=>'<circle class="point p'+k+'" cx="'+xy(i,n)[0]+'" cy="'+xy(i,n)[1]+'" r="4"/>').join('')+'</g>').join('');
  const legend=picks.map((r,k)=>'<text x="'+(112+k*236)+'" y="29" fill="'+ink[k]+'" text-anchor="middle" class="key">'+r[1]+' · '+sum(values[k])+'</text>').join('');
  function page(){
    stage.innerHTML='<div class="sheet"><svg role="img" aria-label="Slaking and Kyogre each have 670 points. Their Special Defense stats are 65 and 140." viewBox="0 0 460 337">'+
      '<g class="spokes" fill="none" stroke="#c8bdae" stroke-width="1.1">'+grid+axis+'</g>'+legend+lines+
      '<g class="pencil" fill="none" stroke="#845129" stroke-width="2.3" stroke-linecap="round"><path pathLength="1" d="M127 256Q130 268 61 262Q39 257 57 246Q94 232 125 248 M97 270q20 21 43 9m-10-3 12 2-7 9"/></g></svg></div>'+
      '<p id="caption"></p>';
  }
  const captions=['2022 · My original class project','Same total. Different strengths.',
    'Special Defense · '+values[0][4]+' vs. '+values[1][4],
    '2026 · Only two models got both right at 50%.'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(t){
    const reveal=(start,duration)=>reduced.matches?1:Math.max(0,Math.min(1,(t-start)/duration));
    stage.querySelectorAll('.trace').forEach((p,k)=>{
      const progress=reveal(450+2850*k,2250);
      p.style.strokeDashoffset=1-progress;
      p.style.fillOpacity=progress*.13;
      stage.querySelectorAll('.p'+k).forEach((dot,i)=>dot.style.opacity=progress>i/6?1:0);
    });
    stage.querySelector('.pencil path').style.strokeDashoffset=1-reveal(6000,850);
    const next=Math.floor(t/3000);
    if(next!==scene){scene=next;el('caption').textContent=captions[next]}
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
