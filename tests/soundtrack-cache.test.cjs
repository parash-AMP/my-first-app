const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync(require.resolve('../sw.js'),'utf8');
const origin = 'https://example.test';
function dispatch(range, online) {
  const handlers = {}, writes = [];
  vm.runInNewContext(code,{
    self:{addEventListener:(type,fn)=>handlers[type]=fn},
    location:{origin}, URL, Response,
    fetch:async()=>{if(online)return new Response('01',{status:206});throw Error('Offline');},
    caches:{open:async()=>({
      match:async()=>new Response('0123456789',{headers:{'Content-Type':'audio/mpeg'}}),
      put:async (...args)=>writes.push(args),
    })},
  });
  let result;
  handlers.fetch({request:new Request(origin+'/app/locked-in.mp3',{headers:{Range:range}}),respondWith:response=>result=response});
  return {result,writes};
}
test('online audio ranges do not overwrite the installed full file',async()=>{
  const {result,writes}=dispatch('bytes=0-1',true);
  assert.equal((await result).status,206);
  assert.deepEqual(writes,[]);
});
test('offline audio serves bounded, open-ended and suffix byte ranges',async()=>{
  for(const [range,body,header] of [
    ['bytes=0-1','01','bytes 0-1/10'],
    ['bytes=8-','89','bytes 8-9/10'],
    ['bytes=-2','89','bytes 8-9/10'],
  ]) {
    const response=await dispatch(range,false).result;
    assert.equal(response.status,206);
    assert.equal(response.headers.get('Content-Range'),header);
    assert.equal(await response.text(),body);
  }
  const invalid=await dispatch('bytes=10-',false).result;
  assert.equal(invalid.status,416);
  assert.equal(invalid.headers.get('Content-Range'),'bytes */10');
});
