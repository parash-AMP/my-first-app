/* AMP soundtrack. Imported audio is stored locally and never uploaded. */
(() => {
  'use strict';
  const button = document.getElementById('ampSoundtrack');
  if (!button) return;
  const player = document.createElement('audio');
  player.hidden = true;
  player.loop = true;
  player.preload = 'metadata';
  player.volume = .58;
  document.body.append(player);
  const key = 'amp-soundtrack-enabled';
  let enabled = true;
  try { enabled = localStorage.getItem(key) !== 'off'; } catch {}
  let loaded = false, pending = false, unlocked = false, generation = 0;
  let customUrl;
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
    loaded = true;
    loadTrack();
    reflect();
    void play();
  });

  function setSession(type) {
    try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {}
  }
  async function validate(file) {
    const Decoder = window.AudioContext || window.webkitAudioContext;
    const data = await file.arrayBuffer();
    if (window.OfflineAudioContext) {
      const decoder = new window.OfflineAudioContext(1, 1, 44100);
      return (await decoder.decodeAudioData(data)).duration;
    }
    if (!Decoder) throw Error('Audio validation unavailable');
    const decoder = new Decoder();
    try { return (await decoder.decodeAudioData(data)).duration; }
    finally { void decoder.close().catch(() => {}); }
  }
  function loadTrack() {
    const previousUrl = customUrl;
    customUrl = custom ? URL.createObjectURL(custom.blob) : undefined;
    player.src = customUrl || './locked-in.mp3';
    if (previousUrl) URL.revokeObjectURL(previousUrl);
  }
  function reflectSettings(message) {
    const label = document.querySelector?.('[data-audio-selection]');
    if (label) label.textContent = message || ('Current: ' + (custom?.name || defaultName));
    const restore = document.querySelector?.('[data-audio-reset]');
    if (restore) restore.disabled = !custom || busy;
    const choose = document.querySelector?.('[data-audio-import]');
    if (choose) choose.disabled = busy;
  }
  function setTrack(record) {
    const resume = pending || !player.paused;
    stop();
    custom = record;
    loadTrack();
    reflect();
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
      const duration = await validate(file);
      if (!Number.isFinite(duration) || duration <= 0 || duration > 240) {
        message = 'Choose a track no longer than 4 minutes. Your current track was kept.';
        return;
      }
      const name = file.name.replace(/\.[^.]+$/, '').trim().slice(0, 100) || 'My soundtrack';
      const record = {name, blob: file.slice(0, file.size, file.type)};
      await audioRecord('put', record);
      setTrack(record);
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
      enabled = true;
    } finally { busy = false; reflectSettings(); }
  }};
  picker?.addEventListener('change', () => {
    const file = picker.files[0];
    picker.value = '';
    void importTrack(file);
  });

  function reflect() {
    const active = pending || (!player.paused && !player.ended && !player.error);
    const playing = active && !document.hidden;
    const label = playing ? 'Mute soundtrack' : 'Play soundtrack';
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', label);
    button.title = label + ' · ' + (custom?.name || defaultName);
  }
  function errorMessage(message) {
    if (typeof toast === 'function') toast(message);
  }
  function stop() {
    ++generation;
    pending = false;
    player.pause();
    setSession('auto');
    reflect();
  }
  async function play(explicit = false, fromGesture = false) {
    if (!enabled || document.hidden || pending || !player.paused) return;
    if (!loaded) {
      if (explicit) errorMessage('Loading your soundtrack. Tap the music note again shortly.');
      return;
    }
    if (!fromGesture && !unlocked && !navigator.userActivation?.isActive &&
        navigator.getAutoplayPolicy?.(player) !== 'allowed') return;
    const attempt = ++generation;
    pending = true;
    setSession('playback');
    try {
      if (player.error) player.load();
      // On iPhone this call must happen in the tap handler, before any await.
      await player.play();
      if (attempt === generation) unlocked = true;
    } catch (error) {
      if (attempt !== generation) return;
      setSession('auto');
      if (explicit) errorMessage(error?.name === 'NotAllowedError'
        ? 'Tap the music note to start the soundtrack.'
        : 'Could not play the soundtrack. Try again, or check your selection in Backup & privacy.');
    } finally {
      if (attempt === generation) {
        pending = false;
        reflect();
      }
    }
  }
  for (const event of ['playing', 'pause', 'ended', 'error']) {
    player.addEventListener(event, reflect);
  }
  button.addEventListener('click', () => {
    const turnOff = pending || (!player.paused && !player.ended && !player.error);
    enabled = !turnOff;
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch {}
    if (turnOff) stop();
    else void play(true, true);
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
    if (event.isTrusted && (!picker || event.target !== picker) && !button.contains(event.target)) void play(false, true);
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
