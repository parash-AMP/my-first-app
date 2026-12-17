const test=require('node:test');
const assert=require('node:assert/strict');
const {create,key}=require('../rota.js');

const link='https://rota.example.test/calendar.ics?token=private';
const calendar=event=>['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','UID:private-id',
 'SUMMARY:Private title','LOCATION:Private place',event,'END:VEVENT','END:VCALENDAR'].join('\r\n');
const feed=calendar('DTSTART:20270112T080000\r\nDTEND:20270112T160000');
const day='2027-01-12';
const original={date:day,start:'08:00',end:'16:00',endDate:day};
function fixture(){
 const store=new Map([['amp-personal-space-v1','untouched']]),writes=[],calls=[];
 const storage=()=>({
  getItem:k=>store.get(k)??null,
  setItem(k,v){writes.push(k);store.set(k,v)},
  removeItem(k){writes.push(k);store.delete(k)}
 });
 let time=Date.UTC(2027,0,10),reply=()=>new Response(feed);
 const open=()=>create({storage,now:()=>time,fetcher:(url,options)=>{
  calls.push({url,options});return reply();
 }});
 return {open,store,writes,calls,reply:fn=>{reply=fn},wait:minutes=>{time+=minutes*60000}};
}

test('preview is read-only, file and pasted shifts merge by start date and stay private',async()=>{
 const h=fixture(),rota=h.open();
 const preview=await rota.preview('paste','Private names\n12/1/2027 20:00–07:00\n13/1/2027 17:00–00:00');
 assert.equal(preview.skipped,1);
 assert.equal(preview.canMerge,false);
 assert.equal(rota.current,null);
 assert.deepEqual(h.writes,[]);
 preview.save();
 assert.equal(rota.onDay('2027-01-13').length,2);
 assert.equal(rota.onDay('2027-01-14').length,0);
 const file=await rota.preview('file',new Blob([feed]));
 assert.equal(file.canMerge,true);
 assert.equal(rota.onDay(day)[0].start,'20:00');
 file.save(true);
 const reopened=h.open();
 assert.deepEqual(reopened.onDay(day),[original]);
 assert.equal(reopened.onDay('2027-01-13').length,1);
 assert.doesNotMatch(h.store.get(key),/private/i);
 await reopened.refresh(true);
 assert.deepEqual(h.calls,[]);
 reopened.clear();
 assert.deepEqual(h.writes,[key,key,key]);
 assert.deepEqual([...h.store],[['amp-personal-space-v1','untouched']]);
});

test('rejects unsafe or oversized inputs before a write and omits credentials on direct feed requests',async()=>{
 const h=fixture(),rota=h.open();
 for(const url of ['http://example.test','https://user:pass@example.test/','javascript:void(0)',link+'#hash','https://example.test/login']){
  await assert.rejects(rota.preview('feed',url),/HTTPS/);
 }
 await assert.rejects(rota.preview('file',{size:1024*1024+1}),/smaller/);
 await assert.rejects(rota.preview('paste','No shifts'));
 assert.deepEqual(h.calls,[]);
 const preview=await rota.preview('feed',link.replace('https:','webcal:'));
 assert.equal(h.calls.length,1);
 const {url,options}=h.calls[0];
 assert.equal(url,link);
 assert.equal(options.credentials,'omit');
 assert.equal(options.cache,'no-store');
 assert.equal(options.redirect,'error');
 assert.equal(options.referrerPolicy,'no-referrer');
 assert.deepEqual(options.headers,{Accept:'text/calendar'});
 assert.deepEqual(h.writes,[]);
 assert.equal(rota.current,null);
 preview.save();
 assert.deepEqual(h.open().current.shifts,[original]);
 assert.doesNotMatch(h.store.get(key),/private-id|title|place/i);
 assert.equal((await rota.preview('paste','14 Jan 2027 08:00-14:00')).canMerge,false);
});

test('refresh throttles, applies changes in place and removes cancelled shifts',async()=>{
 const h=fixture();
 (await h.open().preview('feed',link)).save();
 const rota=h.open();
 h.wait(14);
 await rota.refresh();
 assert.equal(h.calls.length,1);
 h.wait(1);
 h.reply(()=>new Response(feed.replace('T080000','T090000')));
 await rota.refresh();
 assert.deepEqual(rota.current.shifts,[{...original,start:'09:00'}]);
 h.reply(()=>new Response(calendar('STATUS:CANCELLED')));
 await rota.refresh(true);
 assert.deepEqual(h.open().current.shifts,[]);
 assert.equal(h.calls.length,3);
});

test('failed refreshes keep the last good snapshot, report an error and never echo the URL',async()=>{
 const h=fixture(),rota=h.open();
 (await rota.preview('feed',link)).save();
 const good=h.store.get(key);
 for(const reject of [
  ()=>{throw Error(link)},()=>new Response(feed,{status:403}),()=>new Response('<html>Login</html>'),
  ()=>new Response(calendar('DTSTART;VALUE=DATE:20270112')),()=>new Response('x'.repeat(1024*1024+1))
 ]){
  h.reply(reject);
  await rota.refresh(true);
  assert.ok(rota.problem);
  assert.doesNotMatch(rota.problem,/token|private|example\.test/i);
  assert.equal(h.store.get(key),good);
  assert.deepEqual(rota.onDay(day),[original]);
  assert.equal(rota.busy,false);
 }
 h.reply(()=>new Response(feed));
 await rota.refresh(true);
 assert.equal(rota.problem,'');
});

test('an in-flight refresh cannot restore a disconnected feed or overwrite another tab',async()=>{
 for(const erase of [true,false]){
  const h=fixture(),rota=h.open();
  (await rota.preview('feed',link)).save();
  let finish;
  h.reply(()=>new Promise(resolve=>{finish=resolve}));
  const pending=rota.refresh(true);
  assert.equal(rota.busy,true);
  await rota.refresh(true);
  assert.equal(h.calls.length,2);
  if(erase)rota.clear();
  else (await h.open().preview('paste','12 Jan 2027 12:00-20:00')).save();
  finish(new Response(feed));
  await pending;
  assert.equal(rota.busy,false);
  assert.equal(h.open().current?.source,erase?undefined:'paste');
  assert.equal(h.writes.length,2);
 }
});

test('stale reviews and unreadable storage cannot overwrite saved data',async()=>{
 const h=fixture(),rota=h.open();
 (await rota.preview('paste','12 Jan 2027 08:00-16:00')).save();
 const stale=await rota.preview('paste','13 Jan 2027 08:00-16:00');
 rota.clear();
 assert.throws(()=>stale.save(true),/another tab/);
 assert.equal(h.store.has(key),false);
 h.store.set(key,'bad data');
 rota.load();
 assert.ok(rota.problem);
 await assert.rejects(rota.preview('file',new Blob([feed])));
 assert.equal(h.store.get(key),'bad data');
});
