'use strict';
(()=>{
  const picks = [
    ['Articuno','Dragonite','Dragonite has 20 more base stat points, but Articuno is the Legendary. At 50%, only XGBoost got both right.'],
    ['Mega Garchomp','Mewtwo','With 170 Attack and 700 points overall, Mega Garchomp even outscored Mewtwo on the total. The picture shows regular Garchomp.'],
    ['Slaking','Kyogre','Slaking and Kyogre each have 670 points. A model that only sees the total has to give them the same score in this test.'],
    ['Kyogre','Slaking','Kyogre has 75 more Special Defense points than Slaking. At 50%, nearest neighbors picked Kyogre and passed over Slaking.'],
    ['Jirachi','Mew','Jirachi and Mew both have 100 in every stat. My class file gives them opposite labels. Their scores can differ because they were tested in different generations.']
  ];
  const names=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'];
  const byName=name=>rows.findIndex(r=>r[1]===name);
  let current=byName('Articuno'), group=2;
  const groups=['Correct picks','False alarms','Missed Legendaries','Correct passes'];
  const classify=(r,j)=>(r[12+j]>=cutoff()?0:2)+(r[5]?0:1);
  const pickButtons=$('picks');
  pickButtons.innerHTML=picks.map(([name])=>'<button data-row="'+byName(name)+'">'+art(rows[byName(name)][0])+name+'</button>').join('');
  function featureRow(){
    const r=rows[current], story=picks.find(p=>p[0]===r[1]);
    pickButtons.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.row===current));
    const ref=story?story[1]:r[5]?'Slaking':'Kyogre';
    $('story').innerHTML=art(r[0])+'<h3>'+r[1]+'</h3><b>'+truth(r)+' · '+total(r)+' pts</b><p>'+
      (story?story[2]:names.map((s,k)=>s+' '+r[6+k]).join(' · '))+'</p><a href="#compare" id="pairLink">Compare with '+ref+' →</a>';
    $('pairLink').onclick=()=>{
      catchHistory=[];$('left').value=current;$('right').value=byName(ref);compare();
    };
    const wrong=models.filter((_,j)=>Number(r[12+j]>=cutoff())!==r[5]).length;
    $('voteTitle').textContent=wrong+' of '+models.length+' wrong at '+Math.round(cutoff()*100)+'%';
    $('votes').innerHTML=models.map((name,j)=>{
      const score=r[12+j], miss=Number(score>=cutoff())!==r[5];
      return '<div class="'+(miss?'oops':'')+'"><span>'+name+'</span><b>'+pct(score)+'</b><span>'+(miss?'✗ ':'✓ ')+call(score)+'</span></div>';
    }).join('');
    const w=DIAG.weights[r[4]-1];
    const effects=w.slope.map((s,i)=>s*(r[6+i]-w.mean[i]));
    const k=effects.map(Math.abs).indexOf(Math.max(...effects.map(Math.abs)));
    $('why').textContent='In the six-stat logistic model, '+names[k]+' had the biggest effect for '+r[1]+'. Its value of '+r[6+k]+' pushed the score '+(effects[k]>0?'up':'down')+' compared with using the training average for that stat ('+w.mean[k].toFixed(1)+').';
  }
  function choose(e){
    const b=e.target.closest('[data-row]');
    if(!b)return;
    current=+b.dataset.row;featureRow();
    if(e.currentTarget===$('matches'))$('story').focus();
  }
  $('story').tabIndex=-1;
  pickButtons.onclick=$('matches').onclick=choose;
  function matrix(sample,j){
    const cells=groups.map((_,i)=>sample.filter(r=>classify(r,j)===i));
    $('matrix').innerHTML=groups.map((label,i)=>'<button data-cell="'+i+'" aria-pressed="'+(i===group)+'">'+label+'<strong>'+cells[i].length+'</strong></button>').join('');
    $('tally').textContent=groups[group]+' · '+cells[group].length+' entries';
    $('matches').innerHTML=cells[group].map(r=>'<button data-row="'+rows.indexOf(r)+'">'+r[1]+' · '+pct(r[12+j])+'</button>').join('')||'No entries here. Try another square.';
    $('matches').scrollTop=0;
  }
  function importance(j,g){
    const folds=DIAG.importance[j];
    const drop=names.map((label,k)=>({label,v:100*(g?folds[g-1][k]:folds.reduce((a,b)=>a+b[k],0)/6)})).sort((a,b)=>b.v-a.v);
    const largest=Math.max(...drop.map(d=>Math.abs(d.v)),.01);
    $('importance').innerHTML=drop.map(({label,v})=>'<div><span>'+label+'</span><i><b class="'+(v<0?'negative':'')+'" style="width:'+Math.abs(v)*100/largest+'%"></b></i><span>'+v.toFixed(1)+' pts</span></div>').join('');
  }
  function axes(xlabel,ylabel,marks,desc){
    const ticks=[0,.5,1].map(t=>'<text x="'+(42+260*t)+'" y="186">'+100*t+'%</text><text x="19" y="'+(168-136*t)+'">'+100*t+'%</text>').join('');
    return '<svg role="img" aria-label="'+desc+'" viewBox="0 0 338 216"><g fill="#562642" text-anchor="middle">'+ticks+
      '<text x="172" y="210">'+xlabel+'</text><text x="172" y="17">'+ylabel+'</text></g><path d="M42 28V164H302" fill="none" stroke="#87536e"/>'+marks+'</svg>';
  }
  function curves(sample,j){
    const ranked=sample.map(r=>[r[12+j],r[5]]).sort((a,b)=>b[0]-a[0]);
    const positives=ranked.reduce((n,r)=>n+r[1],0);
    let path='M42 28', tp=0, picked=0, hits=0;
    ranked.forEach(([s,y],i)=>{
      tp+=y;
      if(s>=cutoff()){picked++;hits+=y}
      if(ranked[i+1]?.[0]!==s)path+='V'+(164-136*tp/(i+1))+'H'+(42+260*tp/positives);
    });
    const p=hits/picked, recall=hits/positives;
    const caption=picked?'Precision '+pct(p)+' · Recall '+pct(recall):'No picks. Recall is zero. There are no picks to check for precision.';
    $('prRead').textContent=caption;
    $('prPlot').innerHTML=axes('Recall','Precision','<path stroke="#ad3266" stroke-width="2.5" fill="none" d="'+path+'"/>'+
      (picked?'<circle cx="'+(42+260*recall)+'" cy="'+(164-136*p)+'" r="5" fill="#ffdb74" stroke="#792450" stroke-width="2"/>':''),caption);
    const bins=Array.from({length:5},()=>({n:0,s:0,y:0}));
    let brier=0,avg=0;
    for(const [s,y] of ranked){
      const b=bins[Math.min(4,Math.floor(s*5))];b.n++;b.s+=s;b.y+=y;brier+=(s-y)**2;avg+=s;
    }
    const dots=bins.filter(b=>b.n).map(b=>'<circle cx="'+(42+260*b.s/b.n)+'" cy="'+(164-136*b.y/b.n)+'" r="'+(3+8*Math.sqrt(b.n/ranked.length))+'" fill="#e697c5" stroke="#703562"/>').join('');
    const note='Average score '+pct(avg/ranked.length)+' · Actual Legendary share '+pct(positives/ranked.length)+'. Brier score '+(brier/ranked.length).toFixed(3)+' (average squared error, lower is better).';
    $('calPlot').innerHTML=axes('Average score','Actual Legendary share','<path d="M42 164L302 28" stroke="#845ca7" stroke-dasharray="5 4"/>'+dots,note);
    $('calRead').textContent=note;
    $('calTable').innerHTML=table(['Score range','Entries','Average score','Actual Legendary share'],bins.map((b,i)=>[20*i+'% to '+(i===4?'':'under ')+(i+1)*20+'%',b.n,pct(b.s/b.n),pct(b.y/b.n)]));
  }
  fill('who',models);fill('when',gens);
  function refresh(){
    const g=+$('fold').value,j=+$('diagnostic').value;
    $('who').value=j;$('when').value=g;$('limit').value=$('threshold').value;
    $('at').textContent=$('limit').value+'%';
    const sample=rows.filter(r=>!g||r[4]===g);
    featureRow();matrix(sample,j);importance(j,g);curves(sample,j);
  }
  $('matrix').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    group=+b.dataset.cell;refresh();$('matrix').querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };
  for(const [id,source,event] of [['who','diagnostic','change'],['when','fold','change'],['limit','threshold','input']]){
    $(id).addEventListener(event,()=>{$(source).value=$(id).value;$(source).dispatchEvent(new Event(event))});
    $(source).addEventListener(event,refresh);
  }
  refresh();
})();
