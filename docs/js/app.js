'use strict';
const $ = id => document.getElementById(id);
const {models, stats, rows, metrics, audit} = DATA;
const gens = ['All generations','I','II','III','IV','V','VI'];
const pct = n => Number.isFinite(n) ? (100*n).toFixed(1)+'%' : '—';
const total = r => r.slice(6,12).reduce((a,b)=>a+b);
const truth = r => r[5] ? 'Legendary' : 'Not Legendary';
const number = r => '#'+String(r[0]).padStart(4,'0');
const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const missing = new Set([660,676,678,681,682,683,685,687,688,694,695,703,709,720,721]);
const featuredArt=new Set([25,143,144,149,150,151,289,382]);
function art(id) {
  if(featuredArt.has(id))return '<img class="sprite" alt="" src="assets/featured/'+id+'.svg">';
  return '<img class="sprite" alt="" src="'+base+(missing.has(id)?id+'.png':'other/dream-world/'+id+'.svg')+'">';
}
document.addEventListener('error', e=>{
  const img=e.target;
  if(img.tagName!=='IMG')return;
  if(img.src.endsWith('.svg') && img.src.startsWith(base)) img.src=base+img.src.split('/').pop().replace('.svg','.png');
  else img.hidden=true;
},true);
function table(headers, values){
  return '<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+
    '</tr></thead><tbody>'+values.map(v=>'<tr>'+v.map((c,i)=>'<td data-label="'+headers[i]+'">'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function fill(id,labels) {
  labels.forEach((l,i)=>$(id).add(new Option(l,i)));
}
const types=['All types',...Array.from(new Set(rows.flatMap(r=>r.slice(2,4)).filter(Boolean))).sort()];
fill('type',types);
for(const id of ['gen','fold'])fill(id,gens);
for(const id of ['classifier','diagnostic']){fill(id,models);$(id).value=2}
for(const id of ['left','right']){

  $(id).value=rows.findIndex(r=>r[1]===(id==='left'?'Slaking':'Kyogre'));
}
const cutoff=()=>Number($('threshold').value)/100;
const call=s=>s>=cutoff()?'Legendary':'Not Legendary';
const cases = [
  ['Slaking','Kyogre','Slaking and Kyogre','Both have 670 points. Only Kyogre is Legendary!'],
  ['Dragonite','Articuno','Dragonite and Articuno', 'Dragonite leads by 20 points. Articuno is the Legendary!'],
  ['Mew','Mewtwo','Mew and Mewtwo', 'Mew has 100 in every stat!'],
  ['Salamence','Latias','Salamence and Latias', 'Another tie at 600!'],
  ['Pikachu','Snorlax','Pikachu and Snorlax', 'Pikachu has triple Snorlax’s Speed!']
];
let active=0, picking='left';
function feature(delta){
  catchHistory=[];
  active=(active+delta+cases.length)%cases.length;
  ['left','right'].forEach((key,i)=>$(key).value=rows.findIndex(r=>r[1]===cases[active][i]));
  compare();
}
$('nextPair').onclick=()=>feature(1);
$('previousPair').onclick=()=>feature(-1);
const typeInk={Normal:'#eee6da',Fire:'#ffccaa',Water:'#b6dbff',Grass:'#bde6b6',Electric:'#ffe387',
  Ice:'#beefee',Fighting:'#ffbdb4',Poison:'#e3c3f3',Ground:'#f0ce9f',Flying:'#d3dafe',Psychic:'#ffbddb',
  Bug:'#e1ec9f',Rock:'#e0d0a9',Ghost:'#d6c9f3',Dragon:'#c6c2ff',Dark:'#d4cbd0',Steel:'#d0dde2',Fairy:'#ffd7ed'};
function tags(r){
  return '<span class="types">'+r.slice(2,4).filter(Boolean).map(t=>'<span style="background:'+typeInk[t]+'">'+t+'</span>').join('')+'</span>';
}
let pickStatus='all';
$('pickStatus').onclick=e=>{
  const btn=e.target.closest('[data-status]');
  if(!btn)return;
  pickStatus=btn.dataset.status;
  renderOptions();
};
function renderOptions(){
  const q=$('query').value.trim().toLowerCase();
  const options=rows.map((r,i)=>[r,i]).filter(([r])=>r[1].toLowerCase().includes(q)||(number(r).includes(q)||('#'+String(r[0]).padStart(3,'0')).includes(q)));
  $('pickStatus').querySelectorAll('button').forEach(btn=>
    btn.setAttribute('aria-pressed',btn.dataset.status===pickStatus));
  $('options').innerHTML=[1,0].map(status=>{
    if(pickStatus!=='all'&&Number(pickStatus)!==status)return '';
    const group=options.filter(([r])=>r[5]===status);
    if(!group.length)return '';
    const label=truth(group[0][0]);
    return '<div role="group" aria-label="'+label+'"><h3>'+label+' · '+group.length+'</h3>'+
      group.map(([r,i])=>'<button data-choice="'+i+'">'+(options.length<=24?art(r[0]):'')+'<small>'+number(r)+'</small> '+r[1]+'</button>').join('')+'</div>';
  }).join('')||'<p>No matches. Try another name or filter.</p>';
  $('options').scrollTop=0;
}
$('query').oninput=renderOptions;
$('query').onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing)return;
  const matches=$('options').querySelectorAll('[data-choice]');
  if(matches.length===1)matches[0].click();
};
$('close').onclick=()=>$('chooser').close();
$('pair').onclick=e=>{
  const stat=e.target.closest('[data-stat]');
  if(stat){annotate(+stat.dataset.stat);return}
  const btn=e.target.closest('[data-side]');
  if(!btn)return;
  picking=btn.dataset.side;
  $('pickTitle').textContent='Swap out '+rows[$(picking).value][1]+'?';
  $('query').value='';
  pickStatus='all';
  renderOptions();
  $('chooser').showModal();
  $('query').focus();
};
$('options').onclick=e=>{
  const btn=e.target.closest('[data-choice]');
  if(!btn)return;
  catchHistory=[];
  const other=picking==='left'?'right':'left';
  if($(other).value===btn.dataset.choice)$(other).value=$(picking).value;
  $(picking).value=btn.dataset.choice;
  $('chooser').close();
  compare();
  document.querySelector('[data-side="'+picking+'"]').focus({preventScroll:true});
};
function annotate(k){
  const labels=['HP','Attack','Defense','Special Attack','Special Defense','Speed'];
  const a=rows[$('left').value], b=rows[$('right').value];
  const share=r=>rows.filter(other=>other[k+6]<r[k+6]).length;
  document.querySelectorAll('[data-stat]').forEach(btn=>btn.setAttribute('aria-pressed',+btn.dataset.stat===k));
  $('statNote').innerHTML='<strong>'+labels[k]+'</strong> · '+a[1]+' outranks '+share(a)+' of 800 entries. '+b[1]+' outranks '+share(b)+'. <small>Ties don’t count.</small>';
}
let catchHistory=[];
$('undoCatch').onclick=()=>{
  const previous=catchHistory.pop();
  if(!previous)return;
  $('left').value=previous.left;
  compare();
  if(!catchHistory.length)$('randomPick').focus({preventScroll:true});
};
$('randomPick').onclick=()=>{
  const previous=rows[$('left').value], other=rows[$('right').value];
  // Keep the reference fixed. Avoid repeating the same species artwork.
  const eligible=rows.filter(r=>r[0]!==previous[0] && r[0]!==other[0]);
  const pick=eligible[Math.floor(Math.random()*eligible.length)];
  const next=String(rows.indexOf(pick));
  catchHistory.push({left:$('left').value,right:$('right').value,next});
  $('left').value=next;
  compare();
};
function compare(){

  const pair=[$('left'),$('right')].map(el=>rows[el.value]);
  const [a,b]=pair;
  const index=cases.findIndex(c=>c[0]===a[1]&&c[1]===b[1]);
  if(index>=0)active=index;
  $('caseTitle').textContent=index<0?a[1]+' and '+b[1]:cases[index][2];
  $('step').textContent=index<0?'Pairs':(index+1)+' / '+cases.length;
  const difference=total(a)-total(b);
  $('prompt').textContent=index>=0?cases[index][3]:difference
    ?(difference>0?a:b)[1]+' has '+Math.abs(difference)+' more '+(Math.abs(difference)===1?'point':'points')+' overall.'
    :'A tie! Both have '+total(a)+' points.';
  const last=catchHistory.at(-1);
  if(last&&(last.next!==$('left').value||last.right!==$('right').value))catchHistory=[];
  $('undoCatch').hidden=!catchHistory.length;
  if(catchHistory.length){
    $('undoCatch').title='Bring back '+rows[last.left][1];
    const best=Math.max(...a.slice(6,12));
    const high=stats.filter((_,i)=>a[i+6]===best);
    $('prompt').textContent='You caught '+a[1]+'! '+(high.length===6?'All stats':high.join(' / '))+' · '+best;
  }
  const bar=v=>'<i><b style="width:'+v/255*100+'%"></b></i>';
  const portrait=(r,side)=>'<button class="portrait '+side+'" style="--type-color:'+typeInk[r[2]]+'" data-side="'+side+'" aria-label="Change '+r[1]+'"><span class="serial">'+number(r)+' · GEN '+gens[r[4]]+'</span>'+art(r[0])+'<strong>'+r[1]+'</strong>'+tags(r)+'<small>'+(r[5]?'✦ ':'')+truth(r)+'</small><span class="change">Change</span></button>';
  $('pair').innerHTML=portrait(a,'left')+'<div class="stats"><div class="totals'+(difference===0?' tied':'')+'"><b>'+total(a)+'</b>Total<b>'+total(b)+'</b></div>'+
    stats.map((s,i)=>'<button class="bar" data-stat="'+i+'" aria-pressed="false">'+a[i+6]+bar(a[i+6])+'<span>'+s+'</span>'+bar(b[i+6])+b[i+6]+'</button>').join('')+
    '</div>'+portrait(b,'right');
  $('statNote').textContent='Tap a stat to see rankings.';
  const gap=stats.map((_,i)=>a[6+i]-b[6+i]);
  const diff=Math.max(...gap.map(Math.abs)),k=gap.findIndex(v=>Math.abs(v)===diff);
  const hits=models.filter((_,i)=>pair.every(r=>Number(r[i+12]>=cutoff())===r[5]));
  const gapNote=index>=0?'':diff?(gap[k]>0?a[1]:b[1])+' leads by '+diff+' in '+stats[k]+'. ':'Identical stats! ';
  $('observation').textContent=gapNote+hits.length+' of '+models.length+' models got both right.';
  $('predictions').innerHTML=table(['Model',a[1],b[1]],models.map((m,i)=>[m,...pair.map(r=>
    pct(r[12+i])+' · '+call(r[12+i]))]));
  $('current').textContent=pct(cutoff());
}
const examples=['Slaking','Kyogre'].map(name=>rows.find(row=>row[1]===name));
$('resetCut').onclick=()=>{
  $('threshold').value=50;
  $('threshold').dispatchEvent(new Event('input'));
};
function scoreExamples(){
  let correct=0;
  $('modelGuide').querySelectorAll('summary').forEach((line,i)=>{
    if(examples.every(r=>Number(r[12+i]>=cutoff())===r[5]))correct++;
    line.querySelectorAll('.guess').forEach((cell,j)=>{
      const r=examples[j],score=r[12+i],picked=score>=cutoff();
      cell.classList.toggle('picked',picked);
      cell.textContent=pct(score);
      cell.setAttribute('aria-label',r[1]+', '+pct(score)+', '+call(score));
    });
  });
  $('pairOutcome').textContent=correct+' of '+models.length+' models got both right at '+$('threshold').value+'%.';
}
function results(){
  scoreExamples();
  const g=+$('fold').value, sample=rows.filter(r=>!g||r[4]===g);
  const n=sample.reduce((s,r)=>s+r[5],0);
  $('pct').textContent=pct(cutoff());
  $('summary').textContent=n+' Legendary entries out of '+sample.length+' ('+pct(n/sample.length)+')';
  $('counts').innerHTML=table(['Model','Found','Missed','False alarms'],models.map((m,i)=>{
    const picks=sample.filter(r=>r[12+i]>=cutoff());
    const found=picks.filter(r=>r[5]).length;
    return [m,found,n-found,picks.length-found];
  }));
  $('metrics').innerHTML=table(['Model','AP','ROC AUC','Found','False alarms','Precision','Recall','Accuracy'],models.map((m,i)=>{
    const pos=sample.filter(r=>r[12+i]>=cutoff()),tp=pos.filter(r=>r[5]).length,fp=pos.length-tp;
    const d=metrics[g][i];
    return [m,pct(d.ap),pct(d.auc),tp+' / '+n,fp,pct(tp/pos.length),pct(tp/n),pct((tp+sample.length-n-fp)/sample.length)];
  }));
  const j=+$('diagnostic').value;
  $('audit').innerHTML=table(['Gen','Legendary share','Training AP','Inner AP','Test AP','Settings'],audit.filter(a=>a.model===j).map(a=>{
    const d=metrics[a.gen][j],c=d.counts;
    return [gens[a.gen],pct((c[2]+c[3])/c.reduce((x,y)=>x+y)),pct(a.train),pct(a.inner),pct(d.ap),
      Object.entries(a.params).map(([k,v])=>k.split('__').pop().replaceAll('_',' ')+' = '+(v??'unlimited')).join(', ')];
  }));
}
let page=0, filtered=[];
const size=15;
function browse(){
  const q=$('search').value.toLowerCase().trim(),g=+$('gen').value,t=types[$('type').value],j=12+Number($('classifier').value);
  filtered=rows.filter(r=>{
    const y=!!r[5],p=r[j]>=cutoff();
    return (!q||r[1].toLowerCase().includes(q)||(number(r).includes(q)||('#'+String(r[0]).padStart(3,'0')).includes(q)))&&(!g||r[4]===g)&&
      (t===types[0]||r.slice(2,4).includes(t))&&[true,y,!y,p!==y,p&&!y,!p&&y][$('status').selectedIndex];
  });
  const cmp=[null,(a,b)=>b[j]-a[j],(a,b)=>a[j]-b[j],(a,b)=>total(b)-total(a)][$('sort').selectedIndex];
  if(cmp)filtered.sort(cmp);
  const pages=Math.ceil(filtered.length/size);
  $('count').textContent=filtered.length+' entries · '+pct(cutoff())+' cutoff';
  $('table').innerHTML=filtered.length?table(['Pokémon','Gen','Type','Total','Label','Score','Prediction'],filtered.slice(size*page,size*(page+1)).map(r=>[
    '<button data-index="'+rows.indexOf(r)+'">'+art(r[0])+number(r)+' '+r[1]+'</button>',gens[r[4]],[r[2],r[3]].filter(Boolean).join(' / '),total(r),truth(r),pct(r[j]),call(r[j])
  ])):'<p>No matches. Try a different name or reset the filters.</p>';
  $('page').textContent=pages?(page+1)+' / '+pages:'';
  $('prev').disabled=page===0;
  $('next').disabled=page+1>=pages;
  $('download').disabled=!pages;
}
function route(){
  const tab=['compare','fooled','results','models','explore','methods'].find(t=>location.hash==='#'+t)||'compare';
  document.querySelectorAll('section').forEach(el=>el.hidden=el.id!==tab);
  document.querySelectorAll('.tabs a').forEach(a=>a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(location.hash&&location.hash!=='#main')window.scrollTo(0,0);
}
window.onhashchange=route;
$('left').onchange=$('right').onchange=compare;
$('fold').onchange=$('diagnostic').onchange=results;
$('threshold').oninput=()=>{page=0;results();compare();browse()};
document.querySelector('.filters').oninput=()=>{page=0;browse()};
$('table').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  catchHistory=[];
  if($('right').value===btn.dataset.index)$('right').value=$('left').value;
  $('left').value=btn.dataset.index;compare();location.hash='compare';
};
function reset(){
  document.querySelectorAll('.filters select').forEach(el=>el.selectedIndex=0);
  $('classifier').value=2;$('search').value='';page=0;
}
$('reset').onclick=()=>{reset();browse()};
$('mistakes').onclick=()=>{reset();$('gen').value=$('fold').value;$('classifier').value=$('diagnostic').value;$('status').selectedIndex=3;browse()};
for(const id of ['prev','next'])$(id).onclick=()=>{page+=id==='prev'?-1:1;browse();$('count').scrollIntoView()};
$('download').onclick=()=>{
  const j=+$('classifier').value;
  const lines=[['Number','Name','Type 1','Type 2','Generation','Legendary',...stats,'Total','Model','Score','Cutoff','Prediction'],
    ...filtered.map(r=>[...r.slice(0,12),total(r),models[j],r[12+j],cutoff(),call(r[12+j])])];
  const csv=lines.map(l=>l.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));
  a.download='pokemon-predictions.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
compare();results();browse();route();

$('robustness').innerHTML=table(['Model','Pooled AP','Mean by generation','Species-weighted AP'],
  ROBUSTNESS.map(r=>[r.model,pct(r.pooled),pct(r.generation),pct(r.species)]));

function forecast(index){
  const f=EXTRA.forward[index];
  $('bygen').innerHTML=EXTRA.forward.map((d,i)=>'<button aria-pressed="'+(i===index)+'" data-test="'+i+'">Gen '+gens[d.gen]+'</button>').join('');
  $('forecast').innerHTML='<p>Trained on I–'+gens[f.gen-1]+' · Tested on '+f.n+' entries including '+f.positives+' Legendaries</p>'+
    f.scores.map((s,i)=>'<div class="forecastRow"><span>'+models[i]+'</span><i><b style="width:'+s*100+'%"></b></i><strong>'+pct(s)+'</strong></div>').join('');
}
$('bygen').onclick=e=>{
  const btn=e.target.closest('[data-test]');
  if(!btn)return;
  forecast(+btn.dataset.test);
  $('bygen').querySelector('[aria-pressed=true]').focus({preventScroll:true});
};
forecast(0);
const points=x=>Math.abs(x)<.0005?'≈0.0':(x>0?'+':'−')+Math.abs(x*100).toFixed(1);
const position=x=>50+100*x/.6;
$('intervals').innerHTML=EXTRA.differences.map(([est,lo,hi],i)=>
  '<div class="range"><div><strong>'+models[i+1]+'</strong><span>'+points(est)+' ('+points(lo)+' to '+points(hi)+')</span></div>'+
  '<i aria-hidden="true"><b style="left:'+position(lo)+'%;width:'+(position(hi)-position(lo))+'%"></b><u style="left:'+position(est)+'%"></u></i></div>').join('')+
  '<div class="axis"><span>−30</span><span>0</span><span>+30</span></div>';

// Baseline means from the archived run at 99429be. See analysis/compare_trees.py.
const previousTrees = [[.78275,.57790],[.91691,.74146]];
$('pruning').innerHTML=table(['Model','Training AP','Test AP','Gap (points)'],
  previousTrees.flatMap(([oldTrain,oldTest],i)=>{
    const j=i+3;
    const fits=audit.filter(a=>a.model===j);
    const train=fits.reduce((sum,a)=>sum+a.train,0)/fits.length;
    const row=(label,a,b)=>[label,pct(a),pct(b),((a-b)*100).toFixed(1)];
    return [row(models[j]+' (before)',oldTrain,oldTest),
      row(models[j]+' (now)',train,ROBUSTNESS[j].generation)];
  }));

// The overview of results always uses all entries at the original 50% cutoff.
$('mainResults').innerHTML=table(['Model','Found','Missed','False alarms'],
  models.map((label,j)=>{
    const m=metrics[0][j];
    return [label,m.counts[3],m.counts[2],m.counts[1]];
  }));
