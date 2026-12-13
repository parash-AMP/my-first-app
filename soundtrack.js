/* AMP soundtrack. Imported audio is stored locally and never uploaded. */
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
  const defaultName = 'Locked In';
  const maxBytes = 12 * 1024 * 1024;
  let custom = null, dbRequest, busy = false;
  const picker = document.createElement?.('input');
  if (picker) {
    picker.type = 'file';
    picker.accept = '.mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav';
    picker.hidden = true;
    document.body.append(picker);
  }
  function openAudioDB() {
    dbRequest ||= new Promise((resolve, reject) => {
      const req = window.indexedDB.open('amp-local-audio-v1', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('audio');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch(error => { dbRequest = null; throw error; });
    return dbRequest;
  }
  async function audioRecord(action, record) {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('audio', action === 'get' ? 'readonly' : 'readwrite');
      const store = tx.objectStore('audio'), id = 'soundtrack';
      const req = action === 'get' ? store.get(id) : action === 'put' ? store.put(record, id) : store.delete(id);
      tx.oncomplete = () => resolve(req.result);
      tx.onabort = () => reject(tx.error || Error('Soundtrack storage failed'));
      tx.onerror = () => reject(tx.error || Error('Soundtrack storage failed'));
    });
  }
  const ready = window.indexedDB ? audioRecord('get').then(record => {
    if (record?.blob instanceof Blob && record.blob.size > 0 && record.blob.size <= maxBytes &&
        typeof record.name === 'string') custom = record;
  }).catch(() => {}) : Promise.resolve();
  void ready.then(() => {
    reflect();
    if (enabled && !custom) void fetchTrack().catch(() => {});
  });

  function ensureContext() {
    if (!ctx) {
      ctx = new Audio();
      ctx.addEventListener('statechange', () => {
        if (ctx.state === 'interrupted') stop();
        reflect();
      });
    }
    return ctx;
  }
  function reflectSettings(message) {
    const label = document.querySelector?.('[data-audio-selection]');
    if (label) label.textContent = message || ('Current: ' + (custom?.name || defaultName));
    const restore = document.querySelector?.('[data-audio-reset]');
    if (restore) restore.disabled = !custom || busy;
    const choose = document.querySelector?.('[data-audio-import]');
    if (choose) choose.disabled = busy;
  }
  function setTrack(record, buffer) {
    const resume = !!track;
    custom = record;
    decoding = buffer ? Promise.resolve(buffer) : null;
    stop();
    if (resume) void play();
  }
  async function importTrack(file) {
    if (!file || busy) return;
    if (!/\.(mp3|m4a|wav)$/i.test(file.name) || !file.size || file.size > maxBytes) {
      reflectSettings('Choose an MP3, M4A or WAV file up to 12 MB.');
      return;
    }
    busy = true;
    reflectSettings('Checking soundtrack…');
    let message;
    try {
      await ready;
      const buffer = await ensureContext().decodeAudioData(await file.arrayBuffer());
      if (!buffer.duration || buffer.duration > 240) {
        message = 'Choose a track no longer than 4 minutes. Your current track was kept.';
        return;
      }
      const name = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 100) || 'My soundtrack';
      const record = {name, blob: file.slice(0, file.size, file.type)};
      await audioRecord('put', record);
      setTrack(record, buffer);
      message = 'Saved on this device: ' + name;
    } catch {
      message = 'Could not save or play that file. Your current track was kept.';
    } finally {
      busy = false;
      reflectSettings(message);
    }
  }
  async function resetTrack() {
    await ready;
    if (custom) await audioRecord('delete');
    setTrack(null);
  }
  window.AMPSoundtrack = { async clear() {
    if (busy) throw Error('Wait for the soundtrack change to finish');
    busy = true;
    try {
      await resetTrack();
      try { localStorage.removeItem(key); } catch {}
    } finally { busy = false; reflectSettings(); }
  }};
  picker?.addEventListener('change', () => {
    const file = picker.files[0];
    picker.value = '';
    void importTrack(file);
  });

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
    decoding ||= (custom ? custom.blob.arrayBuffer() : fetchTrack()).then(data => ctx.decodeAudioData(data.slice(0)))
      .catch(error => { decoding = null; dataRequest = null; throw error; });
    return decoding;
  }
  function reflect() {
    const playing = !!track && ctx?.state === 'running' && !document.hidden;
    const label = playing ? 'Mute soundtrack' : 'Play soundtrack';
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', label);
    button.title = label + ' · ' + (custom?.name || defaultName);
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
      ensureContext();
      if (ctx.state !== 'running') await ctx.resume();
      if (attempt !== generation || ctx.state !== 'running' || !enabled || document.hidden || track) return;
      unlocked = true;
      await ready;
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
    if (event.target?.closest?.('[data-audio-import]')) {
      picker?.click();
      return;
    }
    if (event.target?.closest?.('[data-audio-reset]')) {
      if (busy) return;
      busy = true;
      void resetTrack().then(() => {
        busy = false;
        reflectSettings('Restored Locked In.');
      }, () => {
        busy = false;
        reflectSettings('Could not restore Locked In. Your current track was kept.');
      });
      return;
    }
    if (event.target?.closest?.('[data-action="backup"]')) setTimeout(() => void ready.then(() => reflectSettings()), 0);
    if (event.isTrusted && (!picker || event.target !== picker) && !button.contains(event.target)) void play(true);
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
