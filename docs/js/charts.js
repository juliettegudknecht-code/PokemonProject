// Charts use the same exported scores and controls as the tables.
(()=>{
  const ink='#593657', berry='#a22b62', violet='#6050a5';
  const text=(x,y,s,anchor='middle',color=ink)=>
    `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}">${s}</text>`;
  const svg=(height,content,description)=>
    `<svg viewBox="0 0 340 ${height}" role="img" aria-label="${description}">${content}</svg>`;
  const star=(x,y)=>`<path transform="translate(${x},${y})" d="M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8" fill="#ffda72" stroke="${berry}" stroke-width="1.6"/>`;
  const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="4" fill="#ece4ff" stroke="${violet}" stroke-width="2"/>`;
  function forwardLine(){
    const j=+$('trendModel').value;
    const x=i=>63+i*80, y=v=>177-150*v;
    let plot='',alt=[];
    for(const v of [0,.25,.5,.75,1]){
      plot+=text(39,y(v)+5,v*100+'%','end')+
        `<path d="M45 ${y(v)}H327" stroke="#c3b8cd" stroke-dasharray="3 3"/>`;
    }
    for(const m of [0,j]){
      const pts=EXTRA.forward.map((f,i)=>[x(i),y(f.scores[m])]);
      plot+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${m?berry:violet}" stroke-width="2.5" stroke-dasharray="${m?'none':'5 4'}"/>`;
      plot+=pts.map(([a,b])=>m?star(a,b):dot(a,b)).join('');
    }
    EXTRA.forward.forEach((f,i)=>{
      plot+=text(x(i),200,gens[f.gen])+text(x(i),y(f.scores[j])+(f.scores[j]<f.scores[0]?21:-11),pct(f.scores[j]),'middle',berry);
      alt.push('Gen '+gens[f.gen]+', '+models[j]+' '+pct(f.scores[j])+', total only '+pct(f.scores[0]));
    });
    $('trend').innerHTML=svg(208,plot,alt.join('. '));
  }
  for(let i=1;i<models.length;i++)$('trendModel').add(new Option(models[i],i));
  $('trendModel').value=2;
  $('trendModel').onchange=forwardLine;
  forwardLine();

  function found(){
    const g=+$('fold').value;
    const cohort=rows.filter(r=>!g||r[4]===g);
    const known=cohort.filter(r=>r[5]);
    let plot='',alt=[];
    models.forEach((name,j)=>{
      const hits=known.filter(r=>r[j+12]>=cutoff()).length;
      const fp=cohort.filter(r=>!r[5]&&r[j+12]>=cutoff()).length;
      const y=18+46*j;
      plot+=text(4,y,name,'start')+text(336,y,hits+' / '+known.length+' · '+fp+' false','end',berry);
      for(let i=0;i<known.length;i++){
        const x=6+i*5.1;
        plot+=i<hits?`<rect x="${x-2}" y="${y+7}" width="3.6" height="13" rx="1.8" fill="#d84c84" transform="rotate(6 ${x} ${y+14})"/>`:
          `<circle cx="${x}" cy="${y+14}" r="1.85" fill="#9581b2"/>`;
      }
      alt.push(name+' found '+hits+' of '+known.length+' with '+fp+' false positives');
    });
    $('foundPlot').innerHTML=svg(46*models.length,plot,alt.join('. '));
  }
  function gaps(){
    const x=v=>6+328*v;
    let plot='',alt=[];
    models.forEach((name,j)=>{
      const folds=audit.filter(a=>a.model===j);
      const train=folds.reduce((s,a)=>s+a.train,0)/folds.length;
      const test=ROBUSTNESS[j].generation;
      const y=18+46*j;
      plot+=text(4,y,name,'start')+text(336,y,pct(train)+' → '+pct(test),'end')+
        `<path d="M6 ${y+15}H334" stroke="#ebdceb" stroke-width="3"/><path d="M${x(train)} ${y+15}H${x(test)}" stroke="#b582b8" stroke-width="5"/>`+
        dot(x(train),y+15)+star(x(test),y+15);
      alt.push(name+' training '+pct(train)+', test '+pct(test));
    });
    $('gapPlot').innerHTML=svg(46*models.length+18,plot+text(6,46*models.length+15,'0%','start')+text(170,46*models.length+15,'50%')+text(334,46*models.length+15,'100%','end'),alt.join('. '));
  }
  $('fold').addEventListener('change',found);
  $('threshold').addEventListener('input',found);
  found();
  gaps();
})();
