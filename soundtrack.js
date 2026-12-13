/* AMP original instrumental: eight-bar pulse, synthesized locally. */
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
  const tau = 2 * Math.PI;
  const hz = note => 440 * 2 ** ((note - 69) / 12);

  function score(context) {
    const rate = 22050, beat = 60 / 112;
    const buffer = context.createBuffer(1, Math.round(32 * beat * rate), rate);
    const out = buffer.getChannelData(0);
    const add = (at, duration, tone) => {
      const start = Math.round(at * beat * rate), samples = Math.round(duration * rate);
      for (let i = 0; i < samples; i++) out[(start + i) % out.length] += tone(i / rate, i / samples);
    };
    const sine = Math.sin;
    const chords = [[45,57,60,64,71],[41,57,60,64,69],[48,55,60,64,67],[43,55,59,62,69]];
    const notes = [2,3,4,3,1,3,4,2];
    let seed = 101;
    const noise = () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
    for (let bar = 0; bar < 8; bar++) {
      const chord = chords[bar % 4], b = bar * 4;
      chord.slice(1,4).forEach(n => {
        const f = tau * hz(n);
        add(b, 4*beat + .22, (t,p) => .048 * Math.min(1,t/.25,(1-p)*8) *
          (sine(f*t) + .35*sine(f*1.003*t) + .09*sine(f*t*2)));
      });
      for (let step = 0; step < 8; step++) {
        const at = b + step / 2, f = tau * hz(chord[notes[step]]);
        const pluck = (t,p) => Math.min(1,t/.009,(1-p)*12) * Math.exp(-5.2*t) *
          (sine(f*t) + .22*sine(2*f*t) + .10*sine(3*f*t));
        add(at,.57,(t,p) => (step % 2 ? .08 : .10) * pluck(t,p));
        add(at+.75,.43,(t,p) => .025 * pluck(t,p));
        if (step === 0 || step === 3 || step === 4 || step === 7) {
          const low = tau * hz(chord[0] - 12);
          add(at,.34,(t,p) => .145*Math.min(1,t/.012,(1-p)*7)*Math.exp(-4*t)*(sine(low*t)+.28*sine(2*low*t)));
        }
        if (step === 0 || step === 4 || (bar % 2 && step === 7)) {
          add(at,.22,(t,p) => .23*Math.min(1,t/.004,(1-p)*8)*Math.exp(-18*t)*
            sine(tau*(46*t+2.8*(1-Math.exp(-45*t)))));
        }
        if (step === 2 || step === 6) add(at,.15,(t,p) => .085*Math.min(1,t/.003,(1-p)*6)*Math.exp(-29*t)*(noise()+.4*sine(tau*177*t)));
        if (step % 2) add(at,.067,(t,p) => .027*Math.min(1,t/.002,(1-p)*6)*Math.exp(-55*t)*noise());
      }
    }
    return buffer;
  }
  let buffer;
  function reflect() {
    const playing = !!track && ctx?.state === 'running' && !document.hidden;
    const label = playing ? 'Mute soundtrack' : 'Play soundtrack';
    button.setAttribute('aria-pressed', String(playing));
    button.setAttribute('aria-label', label);
    button.title = label;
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
      buffer ||= score(ctx);
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(ctx.destination);
      source.onended = () => { source.disconnect(); gain.disconnect(); };
      source.start();
      track = {source, gain};
      gain.gain.setTargetAtTime(.50, ctx.currentTime, .22);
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
