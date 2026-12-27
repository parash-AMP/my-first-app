import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {upcomingCounts} from './reminder-rules.mjs';
test('client derives every current incomplete checkpoint and strips private data',()=>{
 const context=vm.createContext({Intl,Date,Map,Array,JSON,globalThis:{}});
 vm.runInContext(fs.readFileSync('../push-client.js','utf8'),context);
 const goals=[{name:'private',steps:[{due:'2027-01-12',done:false,name:'private'},{due:'2027-01-13',done:true}]},{steps:[{due:'2027-01-12'}]},{archived:true,steps:[{due:'2027-01-15'}]}];
 const p=context.globalThis.AMPGoalPush;
 assert.deepEqual(JSON.parse(JSON.stringify(p.scheduleDates({goals},'2027-01-01'))),upcomingCounts(goals,'2027-01-01'));
 goals.push({name:'new goal',steps:[{due:'2027-03-02',done:false}]});
 assert.deepEqual(JSON.parse(JSON.stringify(p.scheduleDates({goals},'2027-01-01'))),upcomingCounts(goals,'2027-01-01'));
 goals[0].steps[0].done=true;
 assert.deepEqual(JSON.parse(JSON.stringify(p.scheduleDates({goals},'2027-01-01'))),upcomingCounts(goals,'2027-01-01'));
});
test('draft app wires saving, importing, restoring and reconnecting to sync; service worker shows notifications',()=>{
 const app=fs.readFileSync('../app.js','utf8'),sw=fs.readFileSync('../sw.js','utf8'),ix=fs.readFileSync('../index.html','utf8');
 assert.ok(app.includes('scheduleCalendar();scheduleGoalPush();return true'));
 assert.ok(app.includes('app=next;scheduleGoalPush()'));
 assert.ok(app.includes('scheduleCalendar();scheduleGoalPush(true)'));
 assert.ok(app.includes("window.addEventListener('online',()=>scheduleGoalPush(true))"));
 assert.ok(app.includes('goalPushTest'));
 assert.ok(sw.includes("self.addEventListener('push'"));
 assert.ok(sw.includes('showNotification'));
 assert.ok(ix.includes('push-client.js'));
 assert.ok(fs.readFileSync('../push-client.js','utf8').includes("const SERVICE_ORIGIN='';"));
});
