// Exercise the actual chart and filter code with lightweight browser stubs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const elements = {};
const get = id => elements[id] ??= {
  value: id==='threshold'?'50':'0', selectedIndex:0, add(){}, setAttribute(){},
  querySelectorAll(){return []}, querySelector(){return {focus(){}}}, focus(){},
  addEventListener(type,fn){this[type]=fn}, dispatchEvent(e){this[e.type]?.()}
};
const context = vm.createContext({document:{
  getElementById:get, addEventListener(){}, querySelectorAll(){return []},
  querySelector(){return get('wrapper')}
},window:{}, location:{hash:''}, Option:function(){},Event,assert});
for(const file of ['data/data','data/extra','data/robustness','data/diagnostics','js/app','js/notes']){
  vm.runInContext(fs.readFileSync('docs/'+file+'.js','utf8'),context);
}
vm.runInContext(`
assert.match($('voteTitle').textContent,/5 of 7 wrong/);
for(let g=0;g<=6;g++)for(let j=0;j<models.length;j++){
  $('who').value=j;$('who').change();
  $('when').value=g;$('when').change();
  for(let k=0;k<4;k++){
    $('matrix').onclick({target:{closest:()=>({dataset:{cell:k}})}});
    const count=metrics[g][j].counts[[3,1,2,0][k]];
    assert.equal(($('matches').innerHTML.match(/data-row/g)||[]).length,count);
  }
  for(const name of ['prPlot','calPlot','calTable','importance']){
    assert.doesNotMatch($(name).innerHTML,/NaN|undefined|Infinity/);
  }
}
$('limit').value=99;$('limit').input();
assert.equal($('threshold').value,99);
$('picks').onclick({target:{closest:()=>({dataset:{row:rows.findIndex(r=>r[1]==='Slaking')}})}});
$('pairLink').onclick();
assert.match($('caseTitle').textContent,/Slaking and Kyogre/);
`,context);
console.log('All 196 matrix counts, plots and comparison link passed.');
