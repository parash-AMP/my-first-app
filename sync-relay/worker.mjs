// The private relay holds only a version and opaque ciphertext.
const LIMIT=48*1024*1024, CHUNK=256*1024;
const HEX=/^[\da-f]{64}$/;
const encoder=new TextEncoder();
async function authorized(header,key){
  if(!HEX.test(key??'')||!header?.startsWith('Bearer '))return false;
  const input=header.slice(7);
  if(!HEX.test(input))return false;
  const hash=s=>crypto.subtle.digest('SHA-256',encoder.encode(s));
  return crypto.subtle.timingSafeEqual(await hash(input),await hash(key));
}
export default {async fetch(req,env){
  const url=new URL(req.url), origin=req.headers.get('Origin');
  if(url.pathname!=='/snapshot'||url.search)return new Response(null,{status:404});
  if(!env.AMP_ORIGIN||origin!==env.AMP_ORIGIN)return new Response(null,{status:403});
  const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, HEAD, PUT, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type, X-AMP-Base, X-AMP-Version','Access-Control-Expose-Headers':'X-AMP-Version','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
  if(req.method==='OPTIONS')return new Response(null,{headers,status:204});
  if(!['GET','HEAD','PUT'].includes(req.method))return new Response(null,{headers,status:405});
  if(!(await authorized(req.headers.get('Authorization'),env.AMP_RELAY_TOKEN)))return new Response(null,{headers,status:401});
  const result=await env.SNAPSHOTS.get(env.SNAPSHOTS.idFromName('private-owner')).fetch(req);
  const safe=new Headers(result.headers);
  for(const [key,value] of Object.entries(headers))safe.set(key,value);
  return new Response(result.body,{status:result.status,headers:safe});
}};
async function readBody(req){
  const advertised=req.headers.get('Content-Length');
  if(advertised!==null&&(!/^\d+$/.test(advertised)||Number(advertised)>LIMIT))return null;
  if(!req.body)return null;
  const reader=req.body.getReader(), parts=[];let size=0;
  while(true){
    const part=await reader.read();if(part.done)break;size+=part.value.length;
    if(size>LIMIT){await reader.cancel();return null;}parts.push(part.value);
  }
  const bytes=new Uint8Array(size);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.length;}return bytes;
}
export class AmpSnapshots {
  constructor(ctx){
    this.storage=ctx.storage;this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY, version TEXT NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS blocks (n INTEGER PRIMARY KEY, data BLOB NOT NULL)');
  }
  version(){return [...this.sql.exec('SELECT version FROM snapshots WHERE id=1')][0]?.version??null;}
  async fetch(req){
    const answer=(status,version,body=null)=>new Response(body,{status,headers:version?{'X-AMP-Version':version,'Content-Type':'application/octet-stream'}:undefined});
    if(req.method==='GET'||req.method==='HEAD'){
      const current=this.version();if(!current)return answer(404);
      if(req.method==='HEAD')return answer(200,current);
      const parts=[...this.sql.exec('SELECT data FROM blocks ORDER BY n')].map(p=>p.data);
      return answer(200,current,new Blob(parts));
    }
    if(req.method!=='PUT')return answer(405);
    const base=req.headers.get('X-AMP-Base'), next=req.headers.get('X-AMP-Version');
    if(!HEX.test(next??'')||(base!=='none'&&!HEX.test(base??''))||base===next||req.headers.get('Content-Type')!=='application/octet-stream')return answer(400);
    const value=await readBody(req);
    if(!value||value.length<29)return answer(413);
    return this.storage.transactionSync(()=>{
      if((this.version()??'none')!==base)return answer(409);
      this.sql.exec('DELETE FROM blocks');
      for(let i=0;i<value.length;i+=CHUNK)this.sql.exec('INSERT INTO blocks (n,data) VALUES (?,?)',i/CHUNK,value.slice(i,i+CHUNK).buffer);
      this.sql.exec('INSERT OR REPLACE INTO snapshots (id,version) VALUES (1,?)',next);
      return answer(200,next);
    });
  }
}
