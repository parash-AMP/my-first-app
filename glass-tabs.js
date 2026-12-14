/* Touch scrub is confined to the mobile tab bar; existing buttons control routes. */
(() => {
  'use strict';
  const bar = document.getElementById('mobileNav');
  if (!bar || !window.PointerEvent) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  let gesture = null, suppressClick = false;
  function tabs() { return Array.from(bar.querySelectorAll('button[data-page]')); }
  function position(clientX) {
    const items = tabs();
    if (items.length < 2) return null;
    const first = items[0].getBoundingClientRect();
    const step = (items[items.length - 1].getBoundingClientRect().left - first.left) / (items.length - 1);
    if (!step) return null;
    const place = Math.max(0, Math.min(items.length - 1, (clientX - first.left - first.width / 2) / step));
    return {place, target:items[Math.round(place)]};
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
    if (!event.isPrimary || event.pointerType === 'mouse' || event.button !== 0 || gesture) return;
    suppressClick = false;
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, dragging:false};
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
  });
  bar.addEventListener('pointerup', event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const endedDrag = gesture.dragging;
    const next = endedDrag ? position(event.clientX) : null;
    if (endedDrag) {
      suppressClick = true;
      if (next && !next.target.classList.contains('active')) next.target.click();
    }
    cleanup();
    // The platform may dispatch a click immediately after pointerup.
    if (endedDrag) setTimeout(() => { suppressClick = false; }, 350);
  });
  for (const eventName of ['pointercancel','lostpointercapture']) bar.addEventListener(eventName, event => {
    if (gesture?.id === event.pointerId && (eventName !== 'lostpointercapture' || event.target === bar)) cleanup();
  });
  bar.addEventListener('click', event => {
    if (suppressClick && event.isTrusted && event.detail !== 0) {
      suppressClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
})();
