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
  window.addEventListener('blur',()=>finish(false));
  window.addEventListener('pagehide',()=>finish(false));
  window.AMPSectionOrder=Object.freeze({mount,preview,beforeRender:()=>{finish(false);exitEditor=null}});
})();