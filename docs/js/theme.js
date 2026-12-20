// Keep one Spotify controller alive across the notebook tabs.
(()=>{
  const get=id=>document.getElementById(id);
  const button=get('trainerSound'), panel=get('themePlayer'), dock=get('audioDock');
  const hint=get('musicHint'), track='3mNH9BXFcNElEFbgKqmq1J';
  let player, ready=false, state='idle', pending=false, timer, generation=0;
  // Ask once on a visible visit. Leave Play available until Spotify confirms.
  let autoRequested=false;
  function rememberPause(paused){
    try{sessionStorage.setItem('pokemon-theme-paused',paused?'yes':'no')}catch{}
  }
  function autoplay(){
    if(generation||window.self!==window.top||document.hidden)return;
    try{if(sessionStorage.getItem('pokemon-theme-paused')==='yes')return}catch{}
    autoRequested=true;
    try{player.play()?.catch?.(()=>{autoRequested=false})}catch{autoRequested=false}
  }
  const labels={idle:'♫ Play theme',loading:'Cancel loading',starting:'Cancel playback',
    playing:'Ⅱ Pause theme',paused:'▶ Resume theme',ended:'↻ Replay theme',manual:'Open Spotify ↗'};
  const messages={idle:'Tap play in Spotify below if the song doesn’t start.',
    loading:'Loading Spotify…',starting:'Starting Pokémon Theme…',playing:'Playing · Pokémon Theme',
    paused:'Paused · Pokémon Theme',ended:'Playback finished · Pokémon Theme',
    manual:'Use Spotify’s controls below or open the track in Spotify.'};
  function place(){
    dock.hidden=panel.hidden||!get('compare').hidden;
  }
  function show(next){
    state=next;
    button.textContent=get('dockToggle').textContent=labels[next];
    button.setAttribute('aria-pressed',String(next==='playing'));
    button.setAttribute('aria-expanded',String(!panel.hidden));
    hint.textContent=messages[next];
    place();
  }
  function fallback(){
    if(ready||panel.hidden)return;
    pending=false;clearTimeout(timer);
    const mount=get('listen');
    if(mount&&!panel.querySelector('iframe')){
      const frame=document.createElement('iframe');
      frame.title='Pokémon Theme on Spotify';
      frame.src='https://open.spotify.com/embed/track/'+track;
      frame.allow='encrypted-media; fullscreen; picture-in-picture';
      mount.replaceWith(frame);
    }
    show('manual');
  }
  function start(){
    const replay=state==='ended', resume=state==='paused';
    pending=true;
    show('starting');
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(!pending)return;
      pending=false;
      show('idle');
    },3500);
    try{
      // Call in the tap handler whenever possible for mobile browsers.
      if(replay)player.restart();
      else if(resume&&typeof player.resume==='function')player.resume();
      else player.play();
    }catch{
      clearTimeout(timer);pending=false;show('manual');
    }
  }
  function setup(api){
    const mount=get('listen'), ticket=generation;
    if(!mount)return;
    api.createController(mount,{uri:'spotify:track:'+track,width:'100%',height:152},controller=>{
      if(ticket!==generation)return;
      player=controller;
      controller.addListener('ready',()=>{
        if(ticket!==generation||ready)return;
        ready=true;
        if(pending&&!panel.hidden)start();
        else if(!panel.hidden)show('idle');
        else autoplay();
      });
      controller.addListener('playback_update',e=>{
        if(ticket!==generation)return;
        const d=e.data;
        if(typeof d.isPaused!=='boolean')return;
        if(panel.hidden){
          if(!autoRequested||d.isPaused||d.isBuffering)return;
          autoRequested=false;
          panel.hidden=false;
        }
        if(state==='playing'&&d.isPaused&&!d.isBuffering)rememberPause(true);
        if(state!=='playing'&&!d.isPaused&&!d.isBuffering)rememberPause(false);
        if(pending&&d.isPaused)return;
        if(d.isBuffering&&pending)return;
        pending=false;clearTimeout(timer);
        if(!d.isPaused)show('playing');
        else if(d.duration>0&&d.position>=d.duration-250)show('ended');
        else if(d.position>0||state==='playing'||state==='paused')show('paused');
      });
    });
  }
  let apiRef, unavailable=false;
  function close(){
    rememberPause(true);autoRequested=false;
    pending=false;clearTimeout(timer);
    const wasDocked=!dock.hidden;
    generation++;ready=false;
    try{player?.pause();player?.destroy()}catch{}
    player=null;
    panel.querySelector('iframe')?.remove();
    panel.hidden=true;show('idle');
    if(!get('listen')){
      const mount=document.createElement('div');
      mount.id='listen';hint.after(mount);
    }
    if(apiRef)setup(apiRef);
    if(!wasDocked)button.focus({preventScroll:true});
  }
  function toggle(){
    autoRequested=false;
    if(state==='manual'){panel.querySelector('a').click();return}
    if(pending){close();return}
    panel.hidden=false;
    if(unavailable){fallback();return}
    if(!ready){
      pending=true;show('loading');
      timer=setTimeout(fallback,4500);
    }else if(state==='playing'){
      rememberPause(true);player.pause();show('paused');
    }else start();
  }
  button.onclick=get('dockToggle').onclick=toggle;
  get('closeMusic').onclick=get('dockClose').onclick=close;
  window.addEventListener('hashchange',place);
  window.onSpotifyIframeApiReady=api=>{apiRef=api;setup(api)};
  const script=document.createElement('script');
  script.src='https://open.spotify.com/embed/iframe-api/v1';
  script.async=true;
  script.onerror=()=>{unavailable=true;fallback()};
  document.head.append(script);
  show('idle');
})();
