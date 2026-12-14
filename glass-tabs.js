/* Touch scrub is confined to the mobile tab bar; existing buttons control routes. */
(() => {
  'use strict';
  const bar = document.getElementById('mobileNav');
  if (!bar || !window.PointerEvent) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let gesture = null, suppressClick = null;
  function tabs() { return Array.from(bar.querySelectorAll('button[data-page]')); }
  const main = document.getElementById('main');
  const topbar = document.querySelector('.topbar');
  let deck = null, panels, settleTimer, frame = 0, alignFooter = false;
  function clearDeck() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(settleTimer);
    deck?.remove();
    deck = null;
    panels = null;
    main?.removeAttribute('data-glass-cover');
  }
  function pinCurrent(panel, top) {
    const live = main.querySelector('.page');
    if (!live) return;
    const copy = live.cloneNode(true);
    const offset = live.getBoundingClientRect().top - top;
    // Keep the outgoing page exactly where it was scrolled to.
    copy.style.transform = 'translate3d(0,' + offset + 'px,0)';
    panel.append(copy);
  }
  function footerIsInView() {
    const r = document.getElementById('wealthRibbon')?.getBoundingClientRect();
    return !!r?.height && r.top >= (topbar?.getBoundingClientRect().bottom ?? 0) &&
      r.bottom <= bar.getBoundingClientRect().top + 2;
  }
  function makePanel(index, original) {
    if (panels.has(index)) return;
    const item = tabs()[index];
    if (!item) return;
    const panel = document.createElement('div');
    panel.className = 'glass-page-panel';
    panel.style.setProperty('--panel-index',String(index));
    if (index === original) pinCurrent(panel, deck.getBoundingClientRect().top);
    else {
      const page = document.createElement('div');
      page.className = 'page';
      page.innerHTML = window.AMPGlassPreview(item.dataset.page);
      panel.append(page);
    }
    // Preview controls aren't active and must never share IDs with real controls.
    for (const el of panel.querySelectorAll('[id]')) {
      el.setAttribute('data-glass-preview-id',el.id);
      el.removeAttribute('id');
    }
    deck.append(panel);
    if(alignFooter && index !== original){
      const page=panel.firstElementChild;
      if(page) page.style.transform='translate3d(0,'+Math.min(0,deck.clientHeight-page.offsetHeight)+'px,0)';
    }
    panels.set(index,panel);
  }
  function showDeck(place, original) {
    if (reduce.matches || !main || !topbar || !window.AMPGlassPreview) return;
    if (!deck) {
      const bounds = main.getBoundingClientRect(), top = topbar.getBoundingClientRect().bottom;
      deck = document.createElement('div');
      deck.className = 'glass-page-deck';
      deck.inert = true;
      deck.setAttribute('aria-hidden','true');
      deck.style.setProperty('--glass-top',top + 'px');
      deck.style.setProperty('--glass-left',bounds.left + 'px');
      deck.style.setProperty('--glass-width',bounds.width + 'px');
      deck.style.setProperty('--glass-inset', getComputedStyle(main).paddingLeft);
      try {
        main.after(deck);
        panels = new Map();
        makePanel(original,original);
        main.setAttribute('data-glass-cover','');
      } catch {clearDeck();return;}
    }
    try {
      makePanel(Math.floor(place),original);
      makePanel(Math.ceil(place),original);
      deck.style.setProperty('--glass-place',String(place));
    } catch {clearDeck();}
  }
  function scheduleDeck(place,original) {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {frame = 0;showDeck(place,original);});
  }
  function settleDeck(index,original) {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!deck) return;
    if (reduce.matches) {clearDeck();return;}
    try {makePanel(index,original);} catch {clearDeck();return;}
    deck.setAttribute('data-settling','');
    deck.style.setProperty('--glass-place',String(index));
    settleTimer = setTimeout(clearDeck,235);
  }
  function position(clientX) {
    const items = tabs();
    if (items.length < 2) return null;
    const first = items[0].getBoundingClientRect();
    const step = (items[items.length - 1].getBoundingClientRect().left - first.left) / (items.length - 1);
    if (!step) return null;
    const place = Math.max(0, Math.min(items.length - 1, (clientX - first.left - first.width / 2) / step));
    return {place,index:Math.round(place),target:items[Math.round(place)]};
  }
  function cleanup() {
    const finished = gesture;
    gesture = null;
    bar.removeAttribute('data-scrubbing');
    bar.style.removeProperty('--glass-scrub');
    bar.style.removeProperty('--glass-spread');
    bar.querySelector('[data-glass-hover]')?.removeAttribute('data-glass-hover');
    if (finished && bar.hasPointerCapture(finished.id)) bar.releasePointerCapture(finished.id);
    return finished;
  }
  bar.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = null;
    if (event.pointerType === 'mouse' || gesture) return;
    clearDeck();
    alignFooter = footerIsInView();
    const original = Math.max(0,tabs().findIndex(item => item.classList.contains('active')));
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, dragging:false,original};
  });
  bar.addEventListener('pointermove', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {cleanup();return;}
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      gesture.dragging = true;
      bar.setPointerCapture(event.pointerId);
      bar.setAttribute('data-scrubbing','');
    }
    const next = position(event.clientX);
    if (!next) return;
    bar.style.setProperty('--glass-scrub',String(reduce.matches ? Math.round(next.place) : next.place));
    if (!reduce.matches) bar.style.setProperty('--glass-spread','1.06');
    bar.querySelector('[data-glass-hover]')?.removeAttribute('data-glass-hover');
    next.target.setAttribute('data-glass-hover','');
    scheduleDeck(next.place,gesture.original);
  });
  bar.addEventListener('pointerup', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const endedDrag = gesture.dragging, original = gesture.original;
    const next = endedDrag ? position(event.clientX) : null;
    cleanup();
    if (endedDrag) {
      suppressClick = {x:event.clientX,y:event.clientY};
      if (next && next.index !== original) next.target.click();
      const actual = Math.max(0,tabs().findIndex(item => item.classList.contains('active')));
      if (actual !== original && (deck || alignFooter)) window.scrollTo({top:alignFooter?(document.scrollingElement?.scrollHeight||0):0,behavior:'instant'});
      if (next && next.index !== original && actual === original) clearDeck();
      else settleDeck(actual,original);
    }
    // The platform may dispatch a click immediately after pointerup.
    const trail = suppressClick;
    if (endedDrag) setTimeout(() => { if (suppressClick === trail) suppressClick = null; }, 350);
  });
  for (const eventName of ['pointercancel','lostpointercapture']) bar.addEventListener(eventName, event => {
    if (gesture?.id === event.pointerId && (eventName !== 'lostpointercapture' || event.target === bar)) {
      const original = gesture.original;
      cleanup();
      settleDeck(original,original);
    }
  });
  window.addEventListener('resize', () => {cleanup();clearDeck();});
  window.addEventListener('pagehide', () => {cleanup();clearDeck();});
  reduce.addEventListener?.('change',clearDeck);
  bar.addEventListener('click', event => {
    if (suppressClick && event.isTrusted && event.detail !== 0 &&
        Math.hypot(event.clientX-suppressClick.x,event.clientY-suppressClick.y) < 22) {
      suppressClick = null;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
})();
