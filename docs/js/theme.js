// Keep one Spotify controller alive across the notebook tabs.
(()=>{
  const get=id=>document.getElementById(id);
  const button=get('trainerSound'), panel=get('themePlayer'), dock=get('audioDock');
  const hint=get('musicHint'), track='3mNH9BXFcNElEFbgKqmq1J';
  let player, ready=false, state='idle', pending=false, timer, generation=0;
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
    if(next==='playing')automatic=false;
    button.textContent=get('dockToggle').textContent=labels[next];
    button.setAttribute('aria-pressed',String(next==='playing'));
    button.setAttribute('aria-expanded',String(!panel.hidden));
    hint.textContent=messages[next];
    place();
  }
  let automatic=false;
  function fallback(){
    if(ready||panel.hidden)return;
    if(automatic){close();return}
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
      clearTimeout(timer);pending=false;show(automatic?'idle':'manual');
    }
  }
  function setup(api){
    const mount=get('listen'), ticket=generation;
    if(!mount)return;
    api.createController(mount,{uri:'spotify:track:'+track,width:'100%',height:80},controller=>{
      if(ticket!==generation)return;
      player=controller;
      controller.addListener('ready',()=>{
        if(ticket!==generation||ready)return;
        ready=true;
        if(pending&&!panel.hidden)start();
        else if(!panel.hidden)show('idle');
      });
      controller.addListener('playback_update',e=>{
        if(ticket!==generation)return;
        const d=e.data;
        if(typeof d.isPaused!=='boolean')return;
        if(panel.hidden)return;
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
    if(!wasDocked&&!automatic)button.focus({preventScroll:true});
  }
  function toggle(){
    if(state==='manual'){panel.querySelector('a').click();return}
    if(pending){close();return}
    panel.hidden=false;
    if(unavailable){fallback();return}
    if(!ready){
      pending=true;show('loading');
      timer=setTimeout(fallback,4500);
      loadSpotify();
    }else if(state==='playing'){
      player.pause();show('paused');
    }else start();
  }
  button.onclick=get('dockToggle').onclick=()=>{automatic=false;toggle()};
  get('closeMusic').onclick=get('dockClose').onclick=close;
  window.addEventListener('hashchange',place);
  let requested=false;
  function loadSpotify(){
    if(apiRef){setup(apiRef);return}
    if(requested)return;
    requested=true;
    window.onSpotifyIframeApiReady=api=>{
      apiRef=api;
      if(pending&&!panel.hidden)setup(api);
    };
    const script=document.createElement('script');
    script.src='https://open.spotify.com/embed/iframe-api/v1';
    script.async=true;
    script.onerror=()=>{requested=false;unavailable=!automatic;fallback()};
    document.head.append(script);
  }
  show('idle');
  window.addEventListener('quietTheme',()=>{
    if(state==='playing'){player.pause();show('paused')}
    else if(!panel.hidden){automatic=true;close();automatic=false}
  });
  window.addEventListener('notebookReady',event=>{
    if(navigator.onLine&&state==='idle'&&panel.hidden&&!event.detail.muted){
      automatic=true;
      toggle();
    }
  },{once:true});
})();
