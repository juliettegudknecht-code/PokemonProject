(()=>{
  const dialog=$('reader'), pages=$('pages'), jump=$('jump');
  const keywords=new Set('if elif else for in import from as assert return def and or not None True False lambda while is'.split(' '));
  function element(parent,tag,value,cls){
    const el=document.createElement(tag);
    el.textContent=value;
    if(cls)el.className=cls;
    parent.append(el);
    return el;
  }
  function highlight(code,src){
    const re=/(#.*|"""[^]*?"""|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\b\w+\b)/g;
    let end=0;
    for(const match of src.matchAll(re)){
      const token=match[0];
      const cls=token.startsWith('#')?'comment':/^['"]/.test(token)?'string':keywords.has(token)?'keyword':'';
      if(!cls)continue;
      code.append(src.slice(end,match.index));
      element(code,'span',token,cls);
      end=match.index+token.length;
    }
    code.append(src.slice(end));
  }
  function render(){
    const version=Number($('edition').value);
    $('sourceFile').href='https://github.com/juliettegudknecht-code/PokemonProject/blob/main/'+
      (version?'JulietteGudknecht_final_project.ipynb':'analysis/analysis.py');
    pages.replaceChildren();
    jump.replaceChildren(new Option('Jump to section',''));
    element(pages,'p',version?'My original code cells from Python for Data Science. I shortened the CSV path. The full write-up and plots are on GitHub.':'My 2026 Python script, split into cells. The saved results are at the bottom.','intro');
    notebookCells[version].forEach(([title,note,src],i)=>{
      const cell=element(pages,'div','','readerCell');
      if(title){
        jump.add(new Option(title,i));
        element(cell,'h3',title);
      }
      if(note)element(cell,'p',note);
      const tools=element(cell,'div','','cellTools');
      element(tools,'span','In ['+(i+1)+']');
      const copy=element(tools,'button','Copy');
      copy.setAttribute('aria-label','Copy cell '+(i+1));
      const pre=element(cell,'pre','');
      pre.tabIndex=0;
      const code=element(pre,'code','');
      highlight(code,src.trimEnd());
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(src);copy.textContent='Copied!'}
        catch{
          const range=document.createRange();
          range.selectNodeContents(code);
          getSelection().removeAllRanges();
          getSelection().addRange(range);
          copy.textContent='Selected';
        }
        setTimeout(()=>copy.textContent='Copy',1400);
      };
    });
    if(!version){
      element(pages,'h3','Saved results at 50%');
      const out=element(pages,'div','','scroll');
      out.innerHTML=table(['Model','Found','Missed','False alarms'],models.map((name,i)=>{
        const c=metrics[0][i].counts;
        return [name,c[3],c[2],c[1]];
      }));
      jump.add(new Option('Saved results','end'));
    }
    pages.scrollTop=0;
  }
  jump.onchange=()=>{
    if(jump.value==='end')pages.scrollTop=pages.scrollHeight;
    else if(!jump.value)pages.scrollTop=0;
    else pages.scrollTop=pages.querySelectorAll('.readerCell')[+jump.value].offsetTop;
  };
  $('edition').onchange=render;
  $('viewCode').onclick=()=>{
    dialog.showModal();
    render();
  };
  $('exitCode').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  };
})();
