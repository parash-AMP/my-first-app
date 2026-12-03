const test=require('node:test');
const assert=require('node:assert/strict');
const {events}=require('../calendar-sync.js');

test('projects only enabled calendar fields and keeps identities stable across edits',async()=>{
  const app={
    tasks:[{id:'task',title:'Walk',date:'2026-12-03',time:'09:00',duration:20,privateNote:'Keep local'}],
    goals:[{id:'goal',name:'Goal',due:'2026-12-04',steps:[{id:'step',name:'Checkpoint',due:'2026-12-05',note:'Keep local'}]}],
    cases:[{id:'case',title:'Appointment',due:'2026-12-06',history:['Keep local']}],
    habits:[{id:'read',name:'Private habit'}],checks:{'2026-12-03':{read:true,missing:true}},
    profile:{name:'Keep local'}
  };
  const types={tasks:true,goals:true,cases:true,habits:true};
  const result=await events(app,types);
  assert.deepEqual(result.map(event=>event.title),['Walk','Goal','Checkpoint','Appointment','1 AMP habit completed']);
  assert.equal(result[0].duration,20);
  assert.doesNotMatch(JSON.stringify(result),/Keep local|Private habit/);
  assert.equal((await events(app,{tasks:true})).length,1);
  app.tasks[0].title='Updated title';
  assert.equal((await events(app,types))[0].id,result[0].id);
});

test('feed separates read and write permission and replaces deleted entries',async()=>{
  const {default:worker}=await import('../calendar-worker/worker.mjs');
  const read='a'.repeat(64),write='b'.repeat(64),origin='https://parash-amp.github.io';
  const kv=new Map();
  const env={READ_TOKEN:read,WRITE_TOKEN:write,AMP_CALENDAR:{get:async key=>JSON.parse(kv.get(key)||'null'),put:async (key,value)=>kv.set(key,value)}};
  const base='https://example.workers.dev';
  const request=(token,payload)=>new Request(base+'/sync',{method:'PUT',headers:{Origin:origin,Authorization:'Bearer '+token},body:JSON.stringify(payload)});
  const event={id:'c'.repeat(64),title:'Text; with commas, café\nEND:VEVENT',date:'2026-12-03',time:'09:00',duration:20,privateNote:'Keep local'};
  assert.equal((await worker.fetch(request(read,[event]),env)).status,401);
  assert.equal((await worker.fetch(request(write,[{...event,date:'2026-02-30'}]),env)).status,400);
  assert.equal((await worker.fetch(request(write,[event]),env)).status,204);
  assert.equal((await worker.fetch(new Request(base+'/feed/'+write+'.ics'),env)).status,404);
  const readFeed=()=>worker.fetch(new Request(base+'/feed/'+read+'.ics'),env);
  const response=await readFeed();
  assert.match(response.headers.get('Content-Type'),/^text\/calendar/);
  const calendar=await response.text();
  assert.match(calendar,/DTSTART:20261203T090000\r\nDURATION:PT20M/);
  assert.match(calendar,/SUMMARY:Text\\; with commas\\, café\\nEND:VEVENT/);
  assert.doesNotMatch(calendar,/Keep local/);
  assert.equal((await worker.fetch(request(write,[]),env)).status,204);
  assert.doesNotMatch(await (await readFeed()).text(),/BEGIN:VEVENT/);
});
