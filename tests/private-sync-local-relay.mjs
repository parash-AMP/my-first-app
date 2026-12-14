// Test adapter for the real worker and its SQL, with Node's SQLite instead of Cloudflare's runtime.
import {createServer} from 'node:http';
import {timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {Readable} from 'node:stream';
import worker,{AmpSnapshots} from '../sync-relay/worker.mjs';
crypto.subtle.timingSafeEqual=(a,b)=>timingSafeEqual(Buffer.from(a),Buffer.from(b));
const database=new DatabaseSync(':memory:');
const storage={
 sql:{exec(statement,...args){
  const prepared=database.prepare(statement);
  if(/^SELECT/i.test(statement))return prepared.all(...args).map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,v instanceof Uint8Array?v.slice().buffer:v])));
  prepared.run(...args);return [];
 }},
 transactionSync(fn){
  database.exec('BEGIN IMMEDIATE');
  try{const result=fn();database.exec('COMMIT');return result;}
  catch(e){database.exec('ROLLBACK');throw e;}
 }
};
const state=new AmpSnapshots({storage});
const env={AMP_ORIGIN:'http://127.0.0.1:8794',AMP_RELAY_TOKEN:'b'.repeat(64),SNAPSHOTS:{idFromName:id=>id,get:()=>state}};
createServer(async(req,res)=>{
 try{
  const method=req.method;
  const incoming=new Request('http://127.0.0.1:8795'+req.url,{method,headers:req.headers,...(method==='PUT'?{body:Readable.toWeb(req),duplex:'half'}:{})});
  const out=await worker.fetch(incoming,env);
  res.writeHead(out.status,Object.fromEntries(out.headers));
  res.end(method==='HEAD'?undefined:Buffer.from(await out.arrayBuffer()));
 }catch(err){console.error(err);res.writeHead(500);res.end();}
}).listen(8795,'127.0.0.1');
