/* Opt-in, client-encrypted snapshot sync. No credentials or network activity by default. */
(function(root, build){
  const api=build(root);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AMPPrivateSync=api;
})(globalThis,function(env){
  'use strict';
  const text=new TextEncoder(), decode=new TextDecoder('utf-8',{fatal:true});
  const limit=48*1024*1024, token=/^[\da-f]{64}$/;
  const bytesToHex=bytes=>Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
  const hexToBytes=value=>Uint8Array.from(value.match(/../g),n=>parseInt(n,16));
  const random=()=>bytesToHex(env.crypto.getRandomValues(new Uint8Array(32)));
  const aad=text.encode('AMP private sync snapshot v1');
  function config(value){
    if(!value||!token.test(value.access)||!token.test(value.key))throw Error('Invalid pairing details.');
    const url=new URL(value.origin);
    if(url.protocol!=='https:'||url.username||url.password||url.port||url.pathname!=='/'||url.search||url.hash)throw Error('Enter only the HTTPS address of your private relay.');
    return {origin:url.origin,access:value.access,key:value.key};
  }
  function pairing(c){const v=config(c);return 'AMP1 '+v.origin+' '+v.access+' '+v.key;}
  function parsePairing(value){const [format,origin,access,key,...extra]=String(value).trim().split(/\s+/);if(format!=='AMP1'||extra.length)throw Error('Invalid AMP pairing details.');return config({origin,access,key});}
  function sort(value){
    if(Array.isArray(value))return value.map(sort);
    if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,sort(value[k])]));
    return value;
  }
  function contents(payload){const {exportedAt,...rest}=payload;return sort(rest);}
  const encode=payload=>text.encode(JSON.stringify(contents(payload)));
  async function fingerprint(payload){return bytesToHex(new Uint8Array(await env.crypto.subtle.digest('SHA-256',encode(payload))));}
  const importKey=(key,use)=>env.crypto.subtle.importKey('raw',hexToBytes(key),'AES-GCM',false,[use]);
  async function seal(payload,key){
    const plaintext=encode(payload);
    if(plaintext.byteLength>limit-28)throw Error('This backup exceeds the private sync size limit. Your local copy is safe.');
    const iv=env.crypto.getRandomValues(new Uint8Array(12));
    const cipher=await env.crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},await importKey(key,'encrypt'),plaintext);
    const out=new Uint8Array(12+cipher.byteLength);out.set(iv);out.set(new Uint8Array(cipher),12);return out;
  }
  async function open(data,key){
    const bytes=new Uint8Array(data);
    if(bytes.length<29||bytes.length>limit)throw Error('Invalid encrypted backup.');
    try{
      const plain=await env.crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12),additionalData:aad},await importKey(key,'decrypt'),bytes.subarray(12));
      return {...JSON.parse(decode.decode(plain)),exportedAt:new Date().toISOString()};
    }catch{throw Error('Cannot decrypt the shared copy. Check your pairing details.');}
  }
  function plan(localHash,seen,remote){
    if(remote===null)return seen?'missing':'unpaired';
    if(!seen)return 'join';
    const dirty=localHash!==seen.hash, advanced=remote!==seen.id;
    return dirty?(advanced?'conflict':'push'):(advanced?'pull':'current');
  }
  function transport(settings,fetcher=env.fetch.bind(env)){
    const c=config(settings);
    async function send(method,headers={},body){
      const response=await fetcher(c.origin+'/snapshot',{signal:AbortSignal.timeout(20000),method,headers:{Authorization:'Bearer '+c.access,...headers},body,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
      if(response.status===404)return null;
      if(response.status===409)throw Error('The other device saved first. No data was replaced. Check sync again.');
      if(response.status===401||response.status===403)throw Error('The relay did not accept the connection. Check the address and access key.');
      if(!response.ok)throw Error('Private sync is unavailable. Your local copy is safe.');
      const version=response.headers.get('X-AMP-Version');
      if(!token.test(version))throw Error('Private relay did not return a valid version.');
      return {version,body:method==='GET'?await response.arrayBuffer():null};
    }
    return {stat:async()=>(await send('HEAD'))?.version??null,get:()=>send('GET'),put:async(before,data)=>{
      const id=random(),written=await send('PUT',{'Content-Type':'application/octet-stream','X-AMP-Base':before||'none','X-AMP-Version':id},data);
      if(written?.version!==id)throw Error('Write could not be verified. Your local copy is safe.');return id;
    }};
  }
  return {config,pairing,parsePairing,fingerprint,seal,open,random,limit,plan,transport};
});
