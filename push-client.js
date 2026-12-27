(function(root){
'use strict';
const KEY='amp-goal-push-v1';
// Set by the authenticated deployment, never guess or accept an arbitrary URL.
const SERVICE_ORIGIN='https://amp-private-push.parash53.workers.dev';
let ready=null, preparation=null, timer=null, syncing=Promise.resolve(), lastFingerprint='';
const pad=x=>String(x).padStart(2,'0');
const isDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(Date.parse(s+'T00:00:00Z')).toISOString().slice(0,10)===s;
function ukDay(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
function scheduleDates(app,today=ukDay()){
 const counts=new Map();
 for(const g of Array.isArray(app?.goals)?app.goals:[]){if(!g||g.archived||!Array.isArray(g.steps))continue;for(const s of g.steps){if(!s||s.done===true||!isDay(s.due)||s.due<today)continue;counts.set(s.due,(counts.get(s.due)||0)+1)}}
 return Array.from(counts).sort((a,b)=>a[0].localeCompare(b[0])).map(([date,count])=>({date,count}));
}
function state(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}}
function persist(v){localStorage.setItem(KEY,JSON.stringify(v))}
const support=()=>Boolean(SERVICE_ORIGIN&&'Notification' in root&&'serviceWorker' in navigator&&'PushManager' in root);
function base64key(s){const raw=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
async function prepare(){
 if(!support())throw Error(SERVICE_ORIGIN?'Use AMP installed on your iPhone Home Screen.':'Notification service is not connected yet.');
 if(ready)return ready;if(preparation)return preparation;
 preparation=(async()=>{const reg=await navigator.serviceWorker.ready;const res=await fetch(SERVICE_ORIGIN+'/config',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});if(!res.ok)throw Error('Notification service unavailable.');const {publicKey}=await res.json();if(typeof publicKey!=='string'||!publicKey)throw Error('Notification service is not configured.');ready={reg,publicKey:base64key(publicKey),subscription:await reg.pushManager.getSubscription()};return ready})().finally(()=>preparation=null);return preparation;
}
async function request(id,token,method,body,path=''){
 const res=await fetch(SERVICE_ORIGIN+'/device/'+id+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'});
 const data=await res.json().catch(()=>({}));if(!res.ok||!data.ok)throw Error(data.error||'Notification service did not confirm the change.');return data;
}
async function enable(token,app){
 if(!ready)throw Error('Notification service is still preparing. Try again.');
 const previous=state(),auth=String(token||previous?.token||'').trim();if(!/^[a-fA-F0-9]{64}$/.test(auth))throw Error('Enter your private pairing key.');
 // subscribe() is invoked directly during the button gesture; iOS presents its native permission prompt.
 const pending=ready.subscription?Promise.resolve(ready.subscription):ready.reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ready.publicKey});
 const sub=await pending;const id=previous?.id||newId();ready.subscription=sub;
 const dates=scheduleDates(app),res=await request(id,auth,'PUT',{subscription:sub.toJSON(),dates});
 persist({id,token:auth,enabled:true,lastSynced:res.updatedAt||new Date().toISOString()});lastFingerprint=JSON.stringify(dates);return true;
}
function sync(getApp,force=false){
 clearTimeout(timer);const cfg=state();if(!cfg?.enabled||!support())return;
 timer=setTimeout(()=>{syncing=syncing.catch(()=>{}).then(async()=>{
  const current=state();if(!current?.enabled)return;
  if(Notification.permission!=='granted'){try{await request(current.id,current.token,'DELETE');persist({...current,enabled:false,error:'Notification permission is disabled.'})}catch{}return}
  const refs=await prepare();const sub=await refs.reg.pushManager.getSubscription();if(!sub)throw Error('Notification subscription is missing.');
  const data=scheduleDates(getApp()),fingerprint=JSON.stringify(data);if(!force&&lastFingerprint===fingerprint)return;
  const res=await request(current.id,current.token,'PUT',{subscription:sub.toJSON(),dates:data});lastFingerprint=fingerprint;
  const latest=state();if(latest?.enabled&&latest.id===current.id)persist({...latest,lastSynced:res.updatedAt||new Date().toISOString(),error:''});
 }).catch(()=>{const latest=state();if(latest?.enabled)persist({...latest,error:'Reminders could not sync. Reopen AMP online to retry.'})})},250);
}
async function disable(){clearTimeout(timer);await syncing.catch(()=>{});const cfg=state();if(cfg?.enabled)await request(cfg.id,cfg.token,'DELETE');const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe();localStorage.removeItem(KEY);ready=null;lastFingerprint='';}
async function testNotification(){const c=state();if(!c?.enabled)throw Error('Enable notifications first.');await request(c.id,c.token,'POST',undefined,'/test');}
function status(){const c=state();return {supported:support(),configured:!!SERVICE_ORIGIN,enabled:c?.enabled===true,ready:!!ready,lastSynced:c?.lastSynced||'',error:c?.error||'',hasPairing:!!c?.token,permission:typeof Notification==='undefined'?'unsupported':Notification.permission}}
root.AMPGoalPush={prepare,enable,sync,disable,testNotification,status,scheduleDates};
})(typeof window==='undefined'?globalThis:window);
