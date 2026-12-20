(()=>{
  function drawExternal(){
    const gen=+$('newGen').value, alternate=$('newRule').value==='f1';
    const results=EXTERNAL.metrics[gen];
    const lines=results.map((m,i)=>{
      const [,fp,fn,tp]=m.counts;
      const [found,falseAlarms]=alternate?EXTERNAL.exploratory[gen][i]:[tp,fp];
      const total=tp+fn;
      return {name:models[i],cut:alternate?EXTERNAL.cutoffs[i]:50,
        found,missed:total-found,falseAlarms,ap:pct(m.ap)};
    });
    $('newStars').innerHTML=lines.map(r=>
      '<div><span>'+r.name+'</span><span aria-hidden="true">'+
      '<b>★</b>'.repeat(r.found)+'<i>○</i>'.repeat(r.missed)+'</span><strong>'+r.found+' / '+(r.found+r.missed)+'</strong></div>').join('');
    $('newTable').innerHTML=table(['Model','Cutoff','Found','Missed','False alarms','AP'],
      lines.map(r=>[r.name,r.cut+'%',r.found,r.missed,r.falseAlarms,r.ap]));
    const r=lines[1];
    $('newSummary').textContent='At '+r.cut+'%, six-stat logistic regression found '+r.found+
      ', missed '+r.missed+' and made '+r.falseAlarms+' false alarm'+(r.falseAlarms===1?'':'s')+'.';
  }
  $('newGen').onchange=$('newRule').onchange=drawExternal;
  drawExternal();
})();
