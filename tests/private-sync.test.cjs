const test=require('node:test');
const assert=require('node:assert/strict');
const sync=require('../private-sync.js');
const settings={origin:'https://relay.example',key:'aa'.repeat(32),access:'bb'.repeat(32)};
const sample={format:'amp-backup-v3',exportedAt:'2026-12-13',app:{tasks:[{id:'one',title:'Synthetic private task'}]}};
test('pairing round-trips without embedding credentials in URL; insecure relay rejected',()=>{
 assert.deepEqual(sync.parsePairing(sync.pairing(settings)),settings);
 for(const origin of ['http://relay.example','https://x@y.example','https://relay.example/path','https://relay.example/?secret=x'])assert.throws(()=>sync.config({...settings,origin}));
});
test('snapshots are encrypted with fresh IVs, tamper proof, and omit changing export timestamp from fingerprint',async()=>{
 const a=await sync.seal(sample,settings.key),b=await sync.seal(sample,settings.key);
 assert.notDeepEqual(a,b);assert.ok(!Buffer.from(a).includes(Buffer.from(sample.app.tasks[0].title)));
 assert.deepEqual((await sync.open(a,settings.key)).app,sample.app);
 assert.equal(await sync.fingerprint(sample),await sync.fingerprint({...sample,exportedAt:'later'}));
 await assert.rejects(sync.open(a,settings.access),/Cannot decrypt/);
 a[16]^=1;await assert.rejects(sync.open(a,settings.key),/Cannot decrypt/);
});
test('new devices never silently replace shared data; diverged work signals conflict',()=>{
 const seen={id:'a',hash:'base'};
 for(const [caseArgs,expected] of [
  [['changed',seen,'a'],'push'],[['base',seen,'b'],'pull'],[['changed',seen,'b'],'conflict'],
  [['base',seen,'a'],'current'],[['changed',seen,null],'missing'],[['base',null,'a'],'join'],[['base',null,null],'unpaired']
 ])assert.equal(sync.plan(...caseArgs),expected);
});
test('transport rejects concurrent stale writer and sends only ciphertext',async()=>{
 let current=null,data=null;
 const fetch=async(url,o)=>{
  assert.equal(url,'https://relay.example/snapshot');assert.equal(o.headers.Authorization,'Bearer '+settings.access);assert.equal(o.credentials,'omit');
  if(o.method==='PUT'){
   if(o.headers['X-AMP-Base']!==(current??'none'))return new Response(null,{status:409});
   data=o.body;current=o.headers['X-AMP-Version'];assert.ok(data instanceof Uint8Array);
  }
  return current?new Response(o.method==='GET'?data:null,{headers:{'X-AMP-Version':current}}):new Response(null,{status:404});
 };
 const a=sync.transport(settings,fetch),b=sync.transport(settings,fetch);
 assert.equal(await a.stat(),null);
 const first=await a.put(null,await sync.seal(sample,settings.key));
 assert.equal(await b.stat(),first);
 const changed={...sample,app:{tasks:[]}};
 const second=await b.put(first,await sync.seal(changed,settings.key));
 await assert.rejects(a.put(first,await sync.seal(sample,settings.key)),/other device saved first/);
 const incoming=await a.get();assert.equal(incoming.version,second);assert.deepEqual((await sync.open(incoming.body,settings.key)).app,changed.app);
});
