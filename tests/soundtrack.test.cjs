const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync(require.resolve('../soundtrack.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
function launch(muted = false) {
  const store = new Map([['amp-example-data','keep']]);
  if (muted) store.set('amp-soundtrack-enabled', 'off');
  function target() {
    const handlers = {};
    return {addEventListener:(event, fn) => {handlers[event] = fn;},
      fire:(event, detail) => handlers[event]?.(detail)};
  }
  const attrs = {};
  const button = {...target(), contains:t => t === button, setAttribute:(key,val) => {attrs[key] = val;}};
  const document = {...target(), hidden:false, getElementById:() => button};
  const stats = {contexts:0, starts:0, stops:0};
  class Audio {
    constructor() { stats.contexts++; this.state = 'suspended'; }
    addEventListener() {}
    async resume() { this.state = 'running'; }
    createBuffer(c, length) {
      stats.buffer = new Float32Array(length);
      return {getChannelData:() => stats.buffer};
    }
    createBufferSource() {
      return {connect:gain=>gain, disconnect(){}, start(){stats.starts++;},stop(){stats.stops++;}};
    }
    createGain() {
      return {connect(){}, disconnect(){}, gain:{setTargetAtTime(){},cancelScheduledValues(){}}};
    }
  }
  const window = {...target(),AudioContext: Audio};
  vm.runInNewContext(code,{window,document,navigator:{},localStorage:{getItem:k => store.get(k),setItem:(k,v)=>store.set(k,v)}});
  return {button, document, attrs, store, stats, window};
}
test('blocked startup waits for a real tap; the original loop is audible and has headroom', async () => {
  const s = launch();
  assert.equal(s.stats.contexts, 0);
  s.document.fire('click',{isTrusted:false});
  assert.equal(s.stats.contexts, 0);
  s.document.fire('click',{isTrusted:true});
  await tick();
  assert.equal(s.stats.starts, 1);
  assert.equal(s.attrs['aria-label'], 'Mute soundtrack');
  const peak = s.stats.buffer.reduce((v,a)=>Math.max(v,Math.abs(a)),0);
  assert.ok(peak > .2 && peak < 1, peak);
  assert.ok(Math.abs(s.stats.buffer.at(-1)-s.stats.buffer[0]) < .03);
  s.document.fire('click',{isTrusted:true});
  await tick();
  assert.equal(s.stats.starts, 1);
});
test('mute persists and only changes the soundtrack setting; background pauses and resumes', async () => {
  const s = launch(true);
  s.document.fire('click',{isTrusted:true});
  assert.equal(s.stats.contexts, 0);
  s.button.fire('click');
  await tick();
  assert.equal(s.stats.starts, 1);
  s.document.hidden = true;
  s.document.fire('visibilitychange');
  assert.equal(s.stats.stops, 1);
  s.document.hidden = false;
  s.document.fire('visibilitychange');
  await tick();
  assert.equal(s.stats.starts, 2);
  s.button.fire('click');
  s.document.fire('click',{isTrusted:true});
  await tick();
  assert.equal(s.stats.starts, 2);
  assert.equal(s.attrs['aria-pressed'], 'false');
  assert.deepEqual([...s.store],[['amp-example-data','keep'],['amp-soundtrack-enabled','off']]);
});
