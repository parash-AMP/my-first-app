(() => {
  'use strict';
  const pages=new Set(['home','property','discipline','admin','goals']);
  const key=page=>'amp-section-order-v1:'+page;
  const blocks=root=>Array.from(root.children).filter(el=>el.classList.contains('amp-order-block'));
  const ids=root=>blocks(root).map(el=>el.dataset.ampOrder);
  let editPage=null, editStart='', exitEditor=null, drag=null, frame=0;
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
  function moveHeld(d){
    const box=d.section.getBoundingClientRect();
    const layoutTop=box.top-d.translate;
    d.translate=d.y-d.offset-layoutTop;
    d.section.style.setProperty('--amp-section-y',d.translate+'px');
  }
  function slide(d){
    const {root,section,direction}=d;
    if(!direction)return;
    const other=direction<0?section.previousElementSibling:section.nextElementSibling;
    if(!other?.classList.contains('amp-order-block'))return;
    const rect=other.getBoundingClientRect();
    const edge=direction<0?rect.bottom-Math.min(48,rect.height*.4):rect.top+Math.min(48,rect.height*.4);
    if(direction<0?d.y<edge:d.y>edge){
      const scrollY=window.scrollY;
      root.insertBefore(section,direction<0?other:other.nextSibling);
      if(scrollY!==window.scrollY)window.scrollTo({top:scrollY,behavior:'instant'});
      arrows(root);
    }
  }
  function tick(){
    frame=0;
    const d=drag;
    if(!d?.active||!d.root.isConnected)return;
    const nav=document.getElementById('mobileNav')?.getBoundingClientRect();
    const top=84,bottom=(nav?.height?Math.min(window.innerHeight,nav.top):window.innerHeight)-54;
    const dy=d.direction<0&&d.y<top?-Math.min(20,4+(top-d.y)*.19):
      d.direction>0&&d.y>bottom?Math.min(20,4+(d.y-bottom)*.19):0;
    if(dy)window.scrollBy({top:dy,behavior:'instant'});
    slide(d);moveHeld(d);
    frame=requestAnimationFrame(tick);
  }
  function finish(commit){
    const d=drag;if(!d)return;
    drag=null;
    window.clearTimeout(d.timer);
    cancelAnimationFrame(frame);frame=0;
    d.section.classList.remove('amp-order-lifted');
    d.section.style.removeProperty('--amp-section-y');
    if(d.kind==='pointer'&&d.root.hasPointerCapture?.(d.id))d.root.releasePointerCapture(d.id);
    if(!d.active||!d.root.isConnected)return;
    d.root.classList.remove('amp-order-dragging');
    if(!commit){apply(d.root,d.original);arrows(d.root);announce(d.root,'Move cancelled.');d.refresh();return}
    if(ids(d.root).join('|')!==d.original.join('|'))save(d.root,d.page,d.original,d.section);
    else announce(d.root,'Section order unchanged.');
    d.refresh();
  }
  function eligible(root,target){
    if(!(target instanceof Element))return null;
    const section=target.closest('[data-amp-order]');
    if(!section||section.parentElement!==root)return null;
    if(target.closest('.amp-order-hold'))return section;
    if(target.closest('a,button,input,textarea,select,label,summary,[role="button"],[contenteditable],.amp-order-controls,.scroll-x'))return null;
    return section;
  }
  function start(root,page,section,kind,id,x,y,setEditing,refresh,fromHandle){
    if(drag)return;
    const d={root,page,section,kind,id,x,y,startX:x,startY:y,direction:0,translate:0,original:ids(root),refresh,active:false};
    drag=d;
    if(kind==='pointer'){try{root.setPointerCapture(id)}catch{drag=null;return}}
    d.timer=window.setTimeout(()=>{
      if(drag!==d||!root.isConnected)return;
      const box=d.section.getBoundingClientRect();
      const first=Array.from(d.section.children).find(el=>!el.classList.contains('amp-order-controls'));
      const priorTop=box.height?box.top:first?.getBoundingClientRect().top;
      if(editPage!==page)setEditing(true);
      d.offset=y-(Number.isFinite(priorTop)?priorTop:d.section.getBoundingClientRect().top);
      d.active=true;
      d.section.classList.add('amp-order-lifted');root.classList.add('amp-order-dragging');
      window.getSelection()?.removeAllRanges();
      moveHeld(d);
      announce(root,'Holding '+d.section.dataset.orderLabel+'. Slide up or down.');
      frame=requestAnimationFrame(tick);
    },fromHandle?(kind==='pointer'?140:240):420);
  }
  function movement(x,y){
    const d=drag;if(!d)return;
    if(!d.active&&Math.hypot(x-d.startX,y-d.startY)>12){finish(false);return;}
    if(Math.abs(y-d.y)>1)d.direction=Math.sign(y-d.y);
    d.x=x;d.y=y;
  }
  function mount(root,page){
    if(!root||!pages.has(page))return;
    const group=blocks(root);
    if(group.length<2){editPage=null;editStart='';exitEditor=null;return;}
    if(editPage!==page){editPage=null;editStart='';}
    apply(root,stored(page));
    const toolbar=document.createElement('div');toolbar.className='amp-order-toolbar';
    const live=document.createElement('span');live.className='amp-order-status';live.setAttribute('role','status');
    const done=makeButton('Done','outline-btn amp-order-done',()=>setEditing(false));
    done.hidden=true;
    toolbar.append(done,live);
    root.insertBefore(toolbar,blocks(root)[0]);
    function setEditing(on){
      if(on){
        if(editPage!==page)editStart=ids(root).join('|');
        editPage=page;
        exitEditor={root,close:()=>setEditing(false)};
      }else{
        editPage=null;editStart='';exitEditor=null;
      }
      root.classList.toggle('amp-order-editing',on);
      done.hidden=!on||ids(root).join('|')===editStart;
      arrows(root);
    }
    function refresh(){
      if(editPage!==page)return;
      const changed=ids(root).join('|')!==editStart;
      done.hidden=!changed;
      if(!changed)setEditing(false);
    }
    for(const section of group){
      const label=section.dataset.orderLabel;
      const row=document.createElement('div');row.className='amp-order-controls';
      const hold=makeButton('⠿  '+label,'amp-order-hold',null,'Hold and slide '+label);
      const up=makeButton('↑','amp-order-up',()=>{nudge(root,page,section,-1,up);refresh()},'Move '+label+' up');
      const down=makeButton('↓','amp-order-down',()=>{nudge(root,page,section,1,down);refresh()},'Move '+label+' down');
      hold.addEventListener('contextmenu',event=>event.preventDefault());
      hold.addEventListener('keydown',event=>{
        if(event.key==='ArrowUp'||event.key==='ArrowDown'){
          event.preventDefault();nudge(root,page,section,event.key==='ArrowUp'?-1:1,hold);refresh();
        }
      });
      const lead=section.querySelector('h2,h3')||section.firstElementChild;
      if(lead&&!lead.matches('button,a,input,select,textarea,[tabindex]')){lead.tabIndex=0;lead.setAttribute('aria-keyshortcuts','Alt+ArrowUp Alt+ArrowDown');}
      row.append(hold,up,down);section.prepend(row);
    }
    let quiet=null;
    function release(commit){
      if(drag?.active)quiet={until:Date.now()+320,x:drag.x,y:drag.y};
      finish(commit);
    }
    root.addEventListener('contextmenu',event=>{if(eligible(root,event.target))event.preventDefault();});
    root.addEventListener('click',event=>{
      if(event.detail!==0&&quiet&&Date.now()<quiet.until&&Math.hypot(event.clientX-quiet.x,event.clientY-quiet.y)<22){
        quiet=null;event.preventDefault();event.stopImmediatePropagation();
      }
    },true);
    root.addEventListener('pointerdown',event=>{
      if(event.pointerType==='touch'||event.isPrimary===false||event.button!==0)return;
      const section=eligible(root,event.target);
      if(section)start(root,page,section,'pointer',event.pointerId,event.clientX,event.clientY,setEditing,refresh,!!event.target.closest('.amp-order-hold'));
    });
    root.addEventListener('pointermove',event=>{
      if(drag?.root===root&&drag.kind==='pointer'&&drag.id===event.pointerId)movement(event.clientX,event.clientY);
    });
    root.addEventListener('pointerup',event=>{
      if(drag?.root===root&&drag.kind==='pointer'&&drag.id===event.pointerId){
        if(drag.active){drag.y=event.clientY;slide(drag);}
        release(true);
      }
    });
    for(const type of ['pointercancel','lostpointercapture'])root.addEventListener(type,event=>{
      if(drag?.root===root&&drag.kind==='pointer'&&drag.id===event.pointerId)release(false);
    });
    root.addEventListener('touchstart',event=>{
      if(event.touches.length!==1){if(drag?.root===root)release(false);return;}
      const section=eligible(root,event.target),t=event.changedTouches[0];
      if(section&&t)start(root,page,section,'touch',t.identifier,t.clientX,t.clientY,setEditing,refresh,!!event.target.closest('.amp-order-hold'));
    },{passive:true});
    root.addEventListener('touchmove',event=>{
      if(drag?.root!==root||drag.kind!=='touch')return;
      const t=Array.from(event.touches).find(x=>x.identifier===drag.id);
      if(!t||event.touches.length!==1){release(false);return;}
      if(drag.active){
        if(!event.cancelable){release(false);return;}
        event.preventDefault();
      }
      movement(t.clientX,t.clientY);
    },{passive:false});
    root.addEventListener('touchend',event=>{
      if(drag?.root!==root||drag.kind!=='touch')return;
      const t=Array.from(event.changedTouches).find(x=>x.identifier===drag.id);
      if(!t)return;
      if(drag.active){if(event.cancelable)event.preventDefault();drag.y=t.clientY;slide(drag);}
      release(true);
    },{passive:false});
    root.addEventListener('touchcancel',()=>{if(drag?.root===root&&drag.kind==='touch')release(false);});
    root.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&editPage===page){event.preventDefault();finish(false);setEditing(false);return;}
      if(event.altKey&&(event.key==='ArrowUp'||event.key==='ArrowDown')){
        const section=eligible(root,event.target);if(!section)return;
        event.preventDefault();if(editPage!==page)setEditing(true);
        nudge(root,page,section,event.key==='ArrowUp'?-1:1,event.target);refresh();
      }
    });
    setEditing(editPage===page);
  }
  document.addEventListener('click',event=>{
    const open=exitEditor;
    if(!open||drag||!(event.target instanceof Element))return;
    if(!open.root.contains(event.target)||!event.target.closest('[data-amp-order], .amp-order-toolbar'))open.close();
  },true);
  // Lock accidental gestures in the Home Screen app, not browser tabs or system Zoom.
  if(window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true){
    document.documentElement.classList.add('amp-standalone-no-zoom');
    const stopZoom=event=>{if(event.cancelable)event.preventDefault();};
    for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,stopZoom,{passive:false});
    document.addEventListener('touchstart',event=>{if(event.touches.length>1)stopZoom(event);},{passive:false});
  }
  window.addEventListener('blur',()=>finish(false));
  window.addEventListener('pagehide',()=>finish(false));
  window.AMPSectionOrder=Object.freeze({mount,preview,beforeRender:()=>{finish(false);exitEditor=null}});
})();