import test from 'node:test';
import assert from 'node:assert/strict';
import { createECDH,randomBytes } from 'node:crypto';
import { buildPushPayload } from '@block65/webcrypto-web-push';
import { ukClock,validDay,upcomingCounts,dueToday,reminderText,filterDates } from './reminder-rules.mjs';
import {subscription} from './worker.mjs';
test('five specified calendar dates, no day 6 or overdue repeat',()=>{
  const counts=[{date:'2027-03-31',count:2}];
  for(const [day,remaining] of [['2027-03-24',7],['2027-03-28',3],['2027-03-29',2],['2027-03-30',1],['2027-03-31',0]])assert.deepEqual(dueToday(counts,day),[{days:remaining,count:2}]);
  assert.deepEqual(dueToday(counts,'2027-03-25'),[]);
  assert.deepEqual(dueToday(counts,'2027-04-01'),[]);
});
test('8am British local time through daylight saving',()=>{
  assert.deepEqual(ukClock(new Date('2027-01-12T08:00:00Z')),{day:'2027-01-12',hour:8,minute:0});
  assert.deepEqual(ukClock(new Date('2027-07-12T07:00:00Z')),{day:'2027-07-12',hour:8,minute:0});
});
test('new and amended goals automatically included; completed or archived excluded; no titles',()=>{
 const goals=[{name:'health private',steps:[{name:'private check',due:'2027-01-08',done:false},{due:'2027-01-08',done:true}]},{archived:true,steps:[{due:'2027-01-06'}]}];
 assert.deepEqual(upcomingCounts(goals,'2027-01-01'),[{date:'2027-01-08',count:1}]);
 goals.push({steps:[{due:'2027-01-08'},{due:'2027-01-05'}]});
 assert.deepEqual(upcomingCounts(goals,'2027-01-01'),[{date:'2027-01-05',count:1},{date:'2027-01-08',count:2}]);
 goals[0].steps[0].done=true;
 assert.deepEqual(upcomingCounts(goals,'2027-01-01'),[{date:'2027-01-05',count:1},{date:'2027-01-08',count:1}]);
 assert.equal(reminderText(dueToday(upcomingCounts(goals,'2027-01-05'),'2027-01-05')).body,'1 checkpoint due in 3 days · 1 checkpoint due today');
 assert.equal(validDay('2027-02-30'),false);
 assert.throws(()=>filterDates([{date:'2027-01-08',count:1,title:'private'}],'2027-01-01'));
});
test('standard encrypted Apple-ready push payload; no actual network delivery',async()=>{
 const browser=createECDH('prime256v1');browser.generateKeys();const vapid=createECDH('prime256v1');vapid.generateKeys();
 const sub=subscription({endpoint:'https://web.push.apple.com/example-test-only',keys:{p256dh:browser.getPublicKey().toString('base64url'),auth:randomBytes(16).toString('base64url')}});
 const payload=await buildPushPayload({data:{title:'AMP',body:'One checkpoint due today'},options:{ttl:900,urgency:'normal'}},sub,{subject:'mailto:developer@example.com',publicKey:vapid.getPublicKey().toString('base64url'),privateKey:vapid.getPrivateKey().toString('base64url')});
 assert.equal(payload.method.toUpperCase(),'POST');assert.equal(new Headers(payload.headers).get('Content-Encoding'),'aes128gcm');
 assert.ok(payload.body.byteLength>0);assert.throws(()=>subscription({...sub,endpoint:'https://not-apple.example/path'}));
});
