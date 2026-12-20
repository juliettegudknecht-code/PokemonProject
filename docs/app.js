'use strict';
const $ = id => document.getElementById(id);
const {models, stats, rows, metrics, audit} = DATA;
const gens = ['All generations','I','II','III','IV','V','VI'];
const pct = n => Number.isFinite(n) ? (100*n).toFixed(1)+'%' : '—';
const total = r => r.slice(6,12).reduce((a,b)=>a+b);
const truth = r => r[5] ? 'Legendary' : 'Not Legendary';
const number = r => '#'+String(r[0]).padStart(3,'0');
const base = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const missing = new Set([660,676,678,681,682,683,685,687,688,694,695,703,709,720,721]);
function art(id) {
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
  fill(id,rows.map(r=>number(r)+' '+r[1]));
  $(id).value=rows.findIndex(r=>r[1]===(id==='left'?'Slaking':'Mewtwo'));
}
const cutoff=()=>Number($('threshold').value)/100;
const call=s=>s>=cutoff()?'Legendary':'Not Legendary';
function compare(){
  drawParty();
  const pair=[$('left'),$('right')].map(el=>rows[el.value]);
  const [a,b]=pair;
  const bar=v=>'<i><b style="width:'+v/255*100+'%"></b></i>';
  $('pair').innerHTML='<div class="pairhead">'+pair.map(r=>
    '<div>'+art(r[0])+'<strong>'+r[1]+'</strong><small>'+[r[2],r[3]].filter(Boolean).join(' / ')+' · '+truth(r)+'</small><br>'+total(r)+' total</div>').join('')+
    '</div>'+stats.map((s,i)=>'<div class="bar">'+a[i+6]+bar(a[i+6])+'<span>'+s+'</span>'+bar(b[i+6])+b[i+6]+'</div>').join('');
  $('predictions').innerHTML=table(['Model',a[1],b[1]],models.map((m,i)=>[m,...pair.map(r=>
    pct(r[12+i])+' · '+call(r[12+i]))]));
  $('current').textContent=pct(cutoff());
}
function results(){
  const g=+$('fold').value, sample=rows.filter(r=>!g||r[4]===g);
  const n=sample.reduce((s,r)=>s+r[5],0);
  $('pct').textContent=pct(cutoff());
  $('summary').textContent=n+' Legendary entries out of '+sample.length+' ('+pct(n/sample.length)+')';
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
    return (!q||r[1].toLowerCase().includes(q)||number(r).includes(q))&&(!g||r[4]===g)&&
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
  const tab=['compare','models','explore','methods'].find(t=>location.hash==='#'+t)||'compare';
  document.querySelectorAll('section').forEach(el=>el.hidden=el.id!==tab);
  document.querySelectorAll('.tabs a').forEach(a=>a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(location.hash)document.querySelector('.tabs').scrollIntoView();
}
window.onhashchange=route;
$('left').onchange=$('right').onchange=compare;
$('fold').onchange=$('diagnostic').onchange=results;
$('threshold').oninput=()=>{page=0;results();compare();browse()};
document.querySelector('.filters').oninput=()=>{page=0;browse()};
$('table').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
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
let party=[];
try {
  const ids=JSON.parse(localStorage.getItem('jg-pokemon-party')||'[]');
  party=[...new Set(ids.filter(i=>Number.isInteger(i)&&rows[i]))].slice(0,6);
} catch { /* Session-only if browser storage is unavailable. */ }
function drawParty(){
  $('savedTitle').textContent='My party · '+party.length+' / 6';
  for(const side of ['left','right']){
    const i=+$(side).value,btn=$(side==='left'?'saveLeft':'saveRight');
    const saved=party.includes(i);
    btn.disabled=!saved&&party.length===6;
    btn.textContent=(saved?'★ Remove ':btn.disabled?'Party full · ':'☆ Save ')+rows[i][1];
    btn.onclick=()=>toggle(i);
  }
  $('cards').innerHTML=party.map(i=>{
    const r=rows[i];
    return '<div><button data-pick="'+i+'">'+number(r)+art(r[0])+'<strong>'+r[1]+'</strong><br>'+total(r)+' pts</button><button data-remove="'+i+'" aria-label="Remove '+r[1]+'">Remove</button></div>';
  }).join('');
}
function toggle(i){
  if(party.includes(i))party=party.filter(k=>k!==i);
  else if(party.length<6){party.push(i);$('collection').open=true}
  try{localStorage.setItem('jg-pokemon-party',JSON.stringify(party))}catch{}
  drawParty();
}
$('cards').onclick=e=>{
  const btn=e.target.closest('button');
  if(!btn)return;
  if(btn.dataset.remove!==undefined)return toggle(+btn.dataset.remove);
  if($('right').value===btn.dataset.pick)$('right').value=$('left').value;
  $('left').value=btn.dataset.pick;compare();$('left').focus();
};
compare();results();browse();route();
