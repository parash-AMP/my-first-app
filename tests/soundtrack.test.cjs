const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync(require.resolve('../soundtrack.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
async function launch(muted = false) {
  const store = new Map([['amp-example-data','keep']]);
  if (muted) store.set('amp-soundtrack-enabled', 'off');
  function target() {
    const handlers = {};
    return {addEventListener:(event, fn) => {handlers[event] = fn;},
      fire:(event, detail) => handlers[event]?.(detail)};
  }
  const attrs = {}, stats = {starts:0, stops:0, touched:[]}, navigator = {audioSession:{type:'auto'}};
  const button = {...target(), contains:t => t === button, setAttribute:(key,val) => {attrs[key] = val;}};
  const player = {...target(), paused:true, ended:false,
    async play() {
      stats.touched.push(navigator.audioSession.type);
      if (player.rejection) throw player.rejection;
      player.paused = false;
      stats.starts++;
    },
    pause() { if (!player.paused) stats.stops++; player.paused = true; },
  };
  const document = {...target(), hidden:false, getElementById:() => button,
    createElement:tag => tag === 'audio' ? player : target(), body:{append() {}}};
  const window = target(), toasts = [];
  vm.runInNewContext(code,{window,document,navigator,toast:text=>toasts.push(text),
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});
  await tick();
  return {button,document,attrs,store,stats,window,player,navigator,toasts};
}
test('default loops and first trusted tap starts native audio in playback mode', async () => {
  const s = await launch();
  assert.equal(s.player.src,'./locked-in.mp3');
  assert.equal(s.player.loop,true);
  s.document.fire('click',{isTrusted:false});
  assert.equal(s.stats.starts,0);
  s.document.fire('click',{isTrusted:true});
  assert.equal(s.stats.starts,1,'starts without awaiting outside the tap');
  await tick();
  assert.equal(s.attrs['aria-label'],'Mute soundtrack');
  assert.deepEqual(s.stats.touched,['playback']);
});
test('mute persists; background pauses and resumes without touching AMP data', async () => {
  const s = await launch(true);
  s.document.fire('click',{isTrusted:true});
  assert.equal(s.stats.starts,0);
  s.button.fire('click');
  await tick();
  s.document.hidden = true;
  s.document.fire('visibilitychange');
  assert.equal(s.stats.stops,1);
  assert.equal(s.navigator.audioSession.type,'auto');
  s.document.hidden = false;
  s.document.fire('visibilitychange');
  await tick();
  assert.equal(s.stats.starts,2);
  s.button.fire('click');
  s.document.fire('click',{isTrusted:true});
  await tick();
  assert.equal(s.stats.starts,2);
  assert.equal(s.attrs['aria-pressed'],'false');
  assert.deepEqual([...s.store],[['amp-example-data','keep'],['amp-soundtrack-enabled','off']]);
});
test('failed explicit playback explains the issue and allows a retry',async()=>{
  const s=await launch();
  s.player.rejection=Error('unavailable');
  s.button.fire('click');
  await tick();
  assert.equal(s.attrs['aria-pressed'],'false');
  assert.match(s.toasts[0],/Could not play/);
  s.player.rejection=null;
  s.button.fire('click');
  await tick();
  assert.equal(s.attrs['aria-pressed'],'true');
});
