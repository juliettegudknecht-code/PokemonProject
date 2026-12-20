// A major-pentatonic music box. Each ten points move up one scale step.
const statMusic=(()=>{
  const Audio=window.AudioContext||window.webkitAudioContext;
  let ctx,bus,session=0;
  const notes=[0,2,4,7,9];
  function pitch(stat){
    const step=Math.floor(stat/10);
    return 48+12*Math.floor(step/5)+notes[step%5];
  }
  function stop(){
    session++;
    if(!bus)return;
    const dest=bus;
    bus=null;
    dest.gain.setTargetAtTime(0,ctx.currentTime,.009);
    setTimeout(()=>dest.disconnect(),60);
  }
  function tone(midi,when,duration,level,type='sine'){
    const osc=ctx.createOscillator(), envelope=ctx.createGain();
    osc.type=type;
    osc.frequency.value=440*2**((midi-69)/12);
    envelope.gain.setValueAtTime(0,when);
    envelope.gain.linearRampToValueAtTime(level,when+.009);
    envelope.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(envelope).connect(bus);
    osc.start(when);
    osc.stop(when+duration+.01);
  }
  function play(pair,beat,backing,onStart){
    stop();
    const id=session;
    try{
      ctx??=new Audio();
      const begin=()=>{
        if(id!==session||ctx.state!=='running')return;
        bus=ctx.createGain();
        bus.connect(ctx.destination);
        const start=ctx.currentTime+.02;
        pair.forEach((row,side)=>{
          const t=start+side*6*beat;
          if(backing){
            tone(36+side*7,t,.65,.14,'triangle');
            tone(55+side*2,t+beat*3,.36,.055);
          }
          row.slice(6,12).forEach((stat,i)=>{
            const time=t+i*beat, key=pitch(stat);
            tone(key,time,beat*2.8,.135,side?'triangle':'sine');
            tone(key+12,time,beat*1.4,.032);
          });
        });
        onStart();
      };
      if(ctx.state==='running')begin();
      else ctx.resume().then(begin).catch(()=>{});
    }catch{ /* Sound is optional on browsers without Web Audio. */ }
  }
  return {play,stop,supported:!!Audio};
})();

(()=>{
  const button=$('hearPair'),note=$('musicNote');
  let playing=false,clock;
  button.hidden=!statMusic.supported;
  function reset(){
    if(!playing)return;
    playing=false;
    clearInterval(clock);
    statMusic.stop();
    button.textContent='♫ Hear their stats';
    note.textContent='Six stats, six notes each! Higher stats play higher notes.';
    document.querySelectorAll('.sounding').forEach(el=>el.classList.remove('sounding'));
  }
  button.onclick=()=>{
    if(playing){reset();return}
    window.dispatchEvent(new Event('quietTheme'));
    const pair=[rows[+$('left').value],rows[+$('right').value]];
    playing=true;
    button.textContent='Stop ♫';
    note.textContent='Tap again if sound is unavailable.';
    statMusic.play(pair,.3,false,()=>{
      let step=0;
      function mark(){
        if(step===12){reset();return}
        const side=Math.floor(step/6),index=step%6;
        const row=pair[side];
        note.textContent=row[1]+' · '+stats[index]+' '+row[6+index];
        document.querySelectorAll('#pair .bar').forEach((el,k)=>el.classList.toggle('sounding',k===index));
        document.querySelectorAll('#pair .portrait').forEach((el,k)=>el.classList.toggle('sounding',k===side));
        step++;
      }
      mark();
      clock=setInterval(mark,300);
    });
  };
  new MutationObserver(reset).observe($('pair'),{childList:true});
  window.addEventListener('hashchange',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  for(const id of ['playIntro','trainerSound','viewCode','pair'])$(id).addEventListener('click',reset);
})();
