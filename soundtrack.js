/* AMP original instrumental: Locked In. */
(() => {
  'use strict';
  const button = document.getElementById('ampSoundtrack');
  if (!button) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) { button.hidden = true; return; }
  const key = 'amp-soundtrack-enabled';
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
  let ctx, track, unlocked = false, starting = false, generation = 0;
  let dataRequest, decoding;
  function fetchTrack() {
    dataRequest ||= fetch('./locked-in.mp3')
      .then(response => {
        if (!response.ok) throw new Error('Soundtrack unavailable');
        return response.arrayBuffer();
      })
      .catch(error => { dataRequest = null; throw error; });
    return dataRequest;
  }
  function decodeTrack() {
    decoding ||= fetchTrack().then(data => ctx.decodeAudioData(data.slice(0)))
      .catch(error => { decoding = null; dataRequest = null; throw error; });
    return decoding;
  }
  if (enabled) void fetchTrack().catch(() => {});
  function reflect() {
    const playing = !!track && ctx?.state === 'running' && !document.hidden;
    const label = playing ? 'Mute soundtrack' : 'Play soundtrack';
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', label);
    button.title = label + ' · Locked In';
  }
  function stop() {
    generation++;
    starting = false;
    if (track) {
      const {source, gain} = track;
      track = null;
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,.015);
      try { source.stop(now + .08); } catch {}
    }
    reflect();
  }
  async function play(fromTap = false) {
    if (!enabled || document.hidden || track || (starting && !fromTap)) return;
    // iPhone may block audible playback until there is a tap inside the app.
    if (!fromTap && !unlocked && ctx?.state !== 'running' && !navigator.userActivation?.isActive &&
        navigator.getAutoplayPolicy?.('audiocontext') !== 'allowed') return;
    const attempt = ++generation;
    starting = true;
    try {
      if (!ctx) {
        ctx = new Audio();
        ctx.addEventListener('statechange', () => {
          if (ctx.state === 'interrupted') stop();
          reflect();
        });
      }
      if (ctx.state !== 'running') await ctx.resume();
      if (attempt !== generation || ctx.state !== 'running' || !enabled || document.hidden || track) return;
      unlocked = true;
      const buffer = await decodeTrack();
      if (attempt !== generation || ctx.state !== 'running' || !enabled || document.hidden || track) return;
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(ctx.destination);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start();
      track = {source, gain};
      gain.gain.setTargetAtTime(.58, ctx.currentTime, .10);
      reflect();
    } catch {
      reflect();
    } finally {
      if (attempt === generation) starting = false;
    }
  }
  button.addEventListener('click', () => {
    const turnOff = !!track && ctx.state === 'running';
    enabled = !turnOff;
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
    if (turnOff) stop();
    else {
      if (track) stop();
      void play(true);
    }
  });
  document.addEventListener('click', event => {
    if (event.isTrusted && !button.contains(event.target)) void play(true);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else void play();
  });
  window.addEventListener('pageshow', () => void play());
  window.addEventListener('pagehide', stop);
  reflect();
  void play();
})();
