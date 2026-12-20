// An optional four-scene opener. No media requests or audio until an explicit click.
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
    draw(elapsed);
    el('progress').style.transform='scaleX('+elapsed/12000+')';
    anim=requestAnimationFrame(tick);
  }
  el('watch').onclick=()=>{
    el('themePlayer').open=false;
    el('listen').replaceChildren();
    stop();scene=-1;elapsed=0;paused=false;muted=false;
    film.showModal();stage.classList.remove('hold');
    try{sound()}catch{stop()}
    el('muteFilm').disabled=!bus;
    el('muteFilm').textContent=bus?'Mute':'Silent';
    el('pauseFilm').textContent='Pause';
    page();previous=performance.now();tick(previous);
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
  const music=el('themePlayer');
  music.addEventListener('toggle',()=>{
    const holder=el('listen');
    if(!music.open){holder.replaceChildren();return}
    if(holder.firstChild)return;
    const player=document.createElement('iframe');
    player.src='https://open.spotify.com/embed/track/3mNH9BXFcNElEFbgKqmq1J?utm_source=generator';
    player.title='Pokémon Theme by Pokémon on Spotify';
    player.allow='encrypted-media; fullscreen; picture-in-picture';
    player.width='100%';player.height=152;
    holder.append(player);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&film.open&&!paused)pause()});
  window.addEventListener('pagehide',()=>{if(film.open)film.close();stop()});
})();
