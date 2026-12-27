import { buildPushPayload } from '@block65/webcrypto-web-push';
import { ukClock,filterDates,dueToday,reminderText } from './reminder-rules.mjs';
const ORIGIN='https://parash-amp.github.io';
const ID=/^[0-9a-f]{32}$/;
const headers={'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'GET, PUT, DELETE, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Vary':'Origin'};
const reply=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers});
async function authorised(req,env){
  const token=req.headers.get('Authorization')?.match(/^Bearer ([A-Fa-f0-9]{64})$/)?.[1];
  if(!token||!env.PAIRING_TOKEN||env.PAIRING_TOKEN.length!==64)return false;
  const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)),b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(env.PAIRING_TOKEN));let diff=0;const x=new Uint8Array(a),y=new Uint8Array(b);for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;
}
function subscription(input){
  if(!input||typeof input.endpoint!=='string'||input.endpoint.length>3072)throw Error('Invalid push subscription');
  const url=new URL(input.endpoint);
  if(url.protocol!=='https:'||url.port||url.username||url.password||url.hash||!(/^([a-z0-9-]+\.)*push\.apple\.com$/i.test(url.hostname)))throw Error('Only iPhone/iPad Apple push endpoints are accepted');
  const k=input.keys;
  if(!k||typeof k.p256dh!=='string'||typeof k.auth!=='string'||!(/^[A-Za-z0-9_-]{87}$/.test(k.p256dh))||!(/^[A-Za-z0-9_-]{22}$/.test(k.auth)))throw Error('Invalid push encryption keys');
  return {endpoint:url.href,expirationTime:null,keys:{p256dh:k.p256dh,auth:k.auth}};
}
async function push(env,sub,message){
  const payload=await buildPushPayload({data:message,options:{ttl:900,urgency:'normal'}},sub,{subject:env.VAPID_SUBJECT,publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY});
  return fetch(sub.endpoint,{...payload,redirect:'error'});
}
async function scheduled(env,now=new Date()){
  const local=ukClock(now);if(local.hour!==8)return 0;
  const candidates=await env.DB.prepare('SELECT id, subscription, dates, revision FROM devices WHERE enabled=1 AND (last_sent IS NULL OR last_sent<>?) LIMIT 3').bind(local.day).all();
  let count=0;
  for(const candidate of candidates.results??[]){
    let sub, message;
    try{sub=subscription(JSON.parse(candidate.subscription));message=reminderText(dueToday(filterDates(JSON.parse(candidate.dates),local.day),local.day));}catch{continue}
    if(!message)continue;
    // Claim once, with the exact revision used to calculate the pending dates.
    // An ambiguous send is never repeated, avoiding duplicate morning alerts.
    const claim=await env.DB.prepare('UPDATE devices SET last_sent=? WHERE id=? AND enabled=1 AND revision=? AND (last_sent IS NULL OR last_sent<>?)').bind(local.day,candidate.id,candidate.revision,local.day).run();
    if(!claim.meta?.changes)continue;
    try{
      const res=await push(env,sub,message);
      if(res.status===404||res.status===410)await env.DB.prepare('DELETE FROM devices WHERE id=?').bind(candidate.id).run();
      else if(res.ok)count++;
      else console.warn('Push provider rejected delivery',res.status);
    }catch{console.warn('Push delivery failed; no sensitive data logged')}
  }
  return count;
}
export default {
  async fetch(req,env){
    if(req.headers.get('Origin')!==ORIGIN)return new Response('Not found',{status:404});
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
    const path=new URL(req.url).pathname;
    if(path==='/config'&&req.method==='GET')return reply({publicKey:env.VAPID_PUBLIC_KEY||null});
    if(!await authorised(req,env))return reply({error:'Pairing not authorised'},401);
    const route=/^\/device\/([0-9a-f]{32})(\/test)?$/.exec(path);
    if(!route||!ID.test(route[1]))return reply({error:'Not found'},404);
    const id=route[1];
    try{
      if(req.method==='PUT'&&!route[2]){
        const raw=await req.text();if(raw.length>50000)return reply({error:'Request too large'},413);const input=JSON.parse(raw);
        const sub=subscription(input.subscription),dates=filterDates(input.dates);
        const stored=await env.DB.prepare('SELECT id FROM devices WHERE id=?').bind(id).first();
        const total=await env.DB.prepare('SELECT COUNT(*) AS count FROM devices').first();
        if(!stored&&Number(total?.count||0)>=3)return reply({error:'Device limit reached'},409);
        await env.DB.prepare('INSERT INTO devices(id, subscription, dates, enabled, revision) VALUES(?,?,?,1,1) ON CONFLICT(id) DO UPDATE SET subscription=excluded.subscription, dates=excluded.dates, enabled=1, revision=devices.revision+1').bind(id,JSON.stringify(sub),JSON.stringify(dates)).run();
        return reply({ok:true,updatedAt:new Date().toISOString()});
      }
      if(req.method==='DELETE'&&!route[2]){await env.DB.prepare('DELETE FROM devices WHERE id=?').bind(id).run();return reply({ok:true});}
      if(req.method==='POST'&&route[2]){
        const now=Date.now();const r=await env.DB.prepare('UPDATE devices SET last_test=? WHERE id=? AND enabled=1 AND (last_test IS NULL OR last_test<?) RETURNING subscription').bind(now,id,now-60000).first();
        if(!r)return reply({error:'Not enabled or test rate limited'},409);
        const res=await push(env,subscription(JSON.parse(r.subscription)),{title:'AMP',body:'Your goal reminders are working.'});
        if(!res.ok)return reply({error:'Push provider did not accept the test'},502);
        return reply({ok:true});
      }
      return reply({error:'Not found'},404);
    }catch{return reply({error:'Could not process reminder request'},400);}
  },
  async scheduled(controller,env,ctx){ctx.waitUntil(scheduled(env,new Date(controller.scheduledTime)));}
};
export {scheduled,subscription};
