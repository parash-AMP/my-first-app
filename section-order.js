(() => {
  'use strict';
  const pages=new Set(['home','property','discipline','admin','goals']);
  const key=page=>'amp-section-order-v1:'+page;
  const blocks=root=>Array.from(root.children).filter(el=>el.classList.contains('amp-order-block'));
  const ids=root=>blocks(root).map(el=>el.dataset.ampOrder);
  let editPage=null, drag=null, frame=0;
  function stored(page){
    if(!pages.has(page))return [];
    try{const value=JSON.parse(window.localStorage.getItem(key(page))||'[]');return Array.isArray(value)?value.filter(x=>typeof x==='string').slice(0,30):[]}catch{return []}
  }
  function apply(root,order){
    const group=blocks(root);
    if(group.length<2)return;
    const pivot=group.at(-1).nextSibling;
    const byId=new Map(group.map(el=>[el.dataset.ampOrder,el]));
    const sorted=[];
    for(const id of order)if(byId.has(id)){sorted.push(byId.get(id));byId.delete(id)}
    sorted.push(...byId.values());
    if(sorted.every((el,i)=>el===group[i]))return;
    for(const el of sorted)root.insertBefore(el,pivot);
  }
  function preview(markup,page){
    const template=document.createElement('template');
    template.innerHTML=markup;
    apply(template.content,stored(page));
    return template.innerHTML;
  }
  function makeButton(label,cls,onClick,aria){
    const button=document.createElement('button');
    button.type='button';button.className=cls;button.textContent=label;
    if(aria)button.setAttribute('aria-label',aria);
    if(onClick)button.addEventListener('click',onClick);
    return button;
  }
  function announce(root,message){
    const live=root.querySelector('.amp-order-status');
    if(live)live.textContent=message;
  }
  function arrows(root){
    const list=blocks(root);
    list.forEach((el,i)=>{
      el.querySelector('.amp-order-up').disabled=i===0;
      el.querySelector('.amp-order-down').disabled=i===list.length-1;
    });
  }
  function save(root,page,original,section){
    try {window.localStorage.setItem(key(page),JSON.stringify(ids(root)));}
    catch{apply(root,original);arrows(root);announce(root,'This device could not save your layout. The old order was restored.');return}
    arrows(root);
    if(section)announce(root,section.dataset.orderLabel+' moved to position '+(blocks(root).indexOf(section)+1)+' of '+blocks(root).length+'.');
  }
  function nudge(root,page,section,delta,focus){
    if(editPage!==page||drag)return;
    const list=blocks(root),i=list.indexOf(section),other=list[i+delta];
    if(i<0||!other)return;
    const original=ids(root);
    root.insertBefore(section,delta<0?other:other.nextSibling);
    save(root,page,original,section);
    (focus?.disabled?section.querySelector('.amp-order-hold'):focus)?.focus({preventScroll:true});
  }
  function slide(d){
    const root=d.root, section=d.section;
    const hold=section.querySelector('.amp-order-hold');
    const current=hold.getBoundingClientRect();
    const delta=d.y-(current.top+current.height*.5)-d.offset;
    if(Math.abs(delta)<4||Math.sign(delta)!==d.direction)return;
    const other=delta<0?section.previousElementSibling:section.nextElementSibling;
    if(!other?.classList.contains('amp-order-block'))return;
    const r=other.getBoundingClientRect();
    const edge=delta<0?r.bottom-Math.min(44,r.height*.45):r.top+Math.min(44,r.height*.45);
    if(delta<0? d.y<edge:d.y>edge){
      const scrollY=window.scrollY;
      root.insertBefore(section,delta<0?other:other.nextSibling);
      if(window.scrollY!==scrollY)window.scrollTo(0,scrollY);
      arrows(root);
    }
  }
  function tick(){
    frame=0;
    const d=drag;
    if(!d?.active||!d.root.isConnected)return;
    const top=78;
    const bottom=Math.min(window.innerHeight,document.getElementById('mobileNav')?.getBoundingClientRect().top||window.innerHeight)-62;
    const dy=d.y<top? -Math.min(19,4+(top-d.y)*.20):d.y>bottom?Math.min(19,4+(d.y-bottom)*.20):0;
    if(dy){const before=window.scrollY;window.scrollBy(0,dy);if(before!==window.scrollY)d.direction=Math.sign(dy);}
    slide(d);
    if(d.ghost)d.ghost.style.top=Math.max(52,Math.min(window.innerHeight-45,d.y))+'px';
    frame=requestAnimationFrame(tick);
  }
  function finish(commit){
    const d=drag;if(!d)return;
    drag=null;
    window.clearTimeout(d.timer);
    cancelAnimationFrame(frame);frame=0;
    d.ghost?.remove();d.section.classList.remove('amp-order-lifted');
    if(d.root.hasPointerCapture?.(d.id))d.root.releasePointerCapture(d.id);
    if(!d.active||!d.root.isConnected)return;
    d.root.classList.remove('amp-order-dragging');
    if(!commit){apply(d.root,d.original);arrows(d.root);announce(d.root,'Move cancelled.');return}
    if(ids(d.root).join('|')!==d.original.join('|'))save(d.root,d.page,d.original,d.section);
    else announce(d.root,'Section order unchanged.');
  }
  function start(event,root,page,section){
    if(drag||event.button!==0||event.isPrimary===false||editPage!==page)return;
    const box=event.currentTarget.getBoundingClientRect();
    const d={root,page,section,id:event.pointerId,x:event.clientX,y:event.clientY,initialY:event.clientY,direction:0,offset:event.clientY-box.top-box.height*.5,original:ids(root),active:false};
    drag=d;
    try {root.setPointerCapture(event.pointerId)}catch{drag=null;return}
    d.timer=window.setTimeout(()=>{
      if(drag!==d||!root.isConnected)return;
      d.active=true;
      d.section.classList.add('amp-order-lifted');root.classList.add('amp-order-dragging');
      const ghost=document.createElement('div');
      ghost.className='amp-order-ghost';ghost.textContent=d.section.dataset.orderLabel;
      ghost.setAttribute('aria-hidden','true');ghost.style.top=d.y+'px';
      document.body.append(ghost);d.ghost=ghost;
      announce(root,'Holding '+d.section.dataset.orderLabel+'. Slide up or down.');
      frame=requestAnimationFrame(tick);
    },event.pointerType==='mouse'?140:240);
  }
  function mount(root,page){
    if(!root||!pages.has(page))return;
    const group=blocks(root);
    if(group.length<2){editPage=null;return;}
    if(editPage!==page)editPage=null;
    const defaults=ids(root);
    apply(root,stored(page));
    const toolbar=document.createElement('div');
    toolbar.className='amp-order-toolbar';
    const instructions=document.createElement('span');instructions.className='amp-order-instructions';instructions.textContent='Hold a handle and slide, or use the up and down buttons.';
    const live=document.createElement('span');live.className='amp-order-status sr-only';live.setAttribute('role','status');
    const toggle=makeButton('Arrange sections','outline-btn mini-btn',()=>setEditing(editPage!==page));
    const reset=makeButton('Reset order','outline-btn mini-btn',()=>{
      finish(false);
      try{window.localStorage.removeItem(key(page));apply(root,defaults);arrows(root);announce(root,'Default order restored for this page.');}
      catch{announce(root,'This device could not reset the layout.')}
    });
    toolbar.append(toggle,reset,instructions,live);
    root.insertBefore(toolbar,blocks(root)[0]);
    function setEditing(on){
      if(!on)finish(false);
      editPage=on?page:null;
      root.classList.toggle('amp-order-editing',on);
      toggle.textContent=on?'Done':'Arrange sections';
      toggle.setAttribute('aria-pressed',String(on));
      reset.hidden=instructions.hidden=!on;
      arrows(root);
    }
    for(const section of group){
      const label=section.dataset.orderLabel;
      const row=document.createElement('div');row.className='amp-order-controls';
      const hold=makeButton('⠿  '+label,'amp-order-hold',null,'Hold and slide '+label);
      const up=makeButton('↑','amp-order-up',()=>nudge(root,page,section,-1,up),'Move '+label+' up');
      const down=makeButton('↓','amp-order-down',()=>nudge(root,page,section,1,down),'Move '+label+' down');
      hold.addEventListener('contextmenu',event=>event.preventDefault());
      hold.addEventListener('pointerdown',event=>start(event,root,page,section));
      hold.addEventListener('keydown',event=>{
        if(event.key==='ArrowUp'||event.key==='ArrowDown'){
          event.preventDefault();nudge(root,page,section,event.key==='ArrowUp'?-1:1,hold);
        }
      });
      row.append(hold,up,down);section.prepend(row);
    }
    root.addEventListener('pointermove',event=>{
      if(drag?.root!==root||drag.id!==event.pointerId)return;
      if(Math.abs(event.clientY-drag.y)>1)drag.direction=Math.sign(event.clientY-drag.y);
      drag.y=event.clientY;drag.x=event.clientX;
      if(!drag.active&&Math.abs(drag.y-drag.initialY)>18)finish(false);
    });
    root.addEventListener('pointerup',event=>{if(drag?.root===root&&drag.id===event.pointerId){drag.y=event.clientY;if(drag.active)slide(drag);finish(true)}});
    for(const type of ['pointercancel','lostpointercapture'])root.addEventListener(type,event=>{if(drag?.root===root&&drag.id===event.pointerId)finish(false)});
    root.addEventListener('keydown',event=>{if(event.key==='Escape'&&drag){event.preventDefault();finish(false)}});
    setEditing(editPage===page);
  }
  window.addEventListener('blur',()=>finish(false));
  window.addEventListener('pagehide',()=>finish(false));
  window.AMPSectionOrder=Object.freeze({mount,preview,beforeRender:()=>finish(false)});
})();