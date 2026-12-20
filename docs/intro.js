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
