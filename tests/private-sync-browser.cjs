// Run with Playwright + @sparticuz/chromium in NODE_PATH, and a test relay on port 8795.
const {chromium,devices}=require('playwright-core');
const pkg=require('@sparticuz/chromium'), provision=pkg.default||pkg;
const assert=require('node:assert/strict'), {spawn}=require('node:child_process');
const relay='https://amp-relay.example/snapshot', local='http://127.0.0.1:8795/snapshot';
const start='http://127.0.0.1:8794',testKey='b'.repeat(64);
const server=spawn('python',['-m','http.server','8794','--bind','127.0.0.1'],{stdio:'ignore'});
let requests=0;
const headers={'Access-Control-Allow-Origin':start,'Access-Control-Allow-Methods':'GET,HEAD,PUT,OPTIONS','Access-Control-Allow-Headers':'Authorization,Content-Type,X-AMP-Base,X-AMP-Version','Access-Control-Expose-Headers':'X-AMP-Version'};
async function page(browser,which){
 const context=await browser.newContext({...which,serviceWorkers:'block'});
 const p=await context.newPage();p.setDefaultTimeout(10000);
 p.on('dialog',dialog=>void dialog.accept());
 p.on('pageerror',error=>console.error('Page exception:',error));
 await context.route(relay,async route=>{
   requests++;const req=route.request();
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   const h=await req.allHeaders(), forwarded={origin:start,authorization:h.authorization??''};
   for(const key of ['content-type','x-amp-base','x-amp-version'])if(h[key])forwarded[key]=h[key];
   const response=await fetch(local,{method:req.method(),headers:forwarded,body:req.postDataBuffer()??undefined});
   return route.fulfill({status:response.status,headers:{...headers,...Object.fromEntries(response.headers)},body:Buffer.from(await response.arrayBuffer())});
 });
 await p.goto(start+'/');
 return p;
}
async function settings(p){
 await p.getByRole('button',{name:'Backup and settings'}).click();
 await p.getByRole('button',{name:'Private device sync',exact:true}).click();
}
async function add(p,title){
 await p.locator('[data-action="addPlannerTask"]').click();
 await p.locator('[name=taskTitle]').fill(title);await p.locator('[name=taskTime]').fill('14:00');
 await p.getByRole('button',{name:'Add task',exact:true}).click();
 await p.locator('.planner-task-title').getByText(title,{exact:true}).waitFor();
}
async function manual(p,outcome){
 await settings(p);await p.getByRole('button',{name:'Sync now',exact:true}).click();
 await p.waitForFunction(outcome=>document.querySelector('#deviceSyncStatus')?.textContent.includes(outcome),outcome);
 await p.getByRole('button',{name:'Close',exact:true}).click();
}
(async()=>{
 const browser=await chromium.launch({executablePath:await provision.executablePath(),args:provision.args});
 try {
  const phone=await page(browser,devices['iPhone 13']);
  assert.equal(requests,0,'no relay calls before opt-in');
  await add(phone,'Synthetic phone task');assert.equal(requests,0);
  const wrong=await fetch(local,{headers:{Origin:start}});assert.equal(wrong.status,401);
  await settings(phone);
  await phone.getByRole('button',{name:'Start from this device'}).click();
  await phone.locator('[name=syncOrigin]').fill('https://amp-relay.example');
  await phone.locator('[name=syncAccess]').fill(testKey);
  await phone.getByRole('button',{name:'Encrypt and start sync'}).click();
  await phone.getByRole('button',{name:'Show pairing code'}).waitFor();
  const pair=await phone.evaluate(()=>AMPPrivateSync.pairing(JSON.parse(localStorage.getItem('amp-private-device-sync-v1')).settings));
  await phone.getByRole('button',{name:'Close',exact:true}).click();
  const mac=await page(browser,{viewport:{width:1200,height:800}});
  await settings(mac);await mac.getByRole('button',{name:'Join from another device'}).click();
  await mac.locator('[name=syncPair]').fill(pair);
  await mac.getByRole('button',{name:'Connect and bring data over'}).click();
  await mac.getByRole('button',{name:'Show pairing code'}).waitFor();
  await mac.getByRole('button',{name:'Close',exact:true}).click();
  await mac.locator('.planner-task-title').getByText('Synthetic phone task',{exact:true}).waitFor();
  await add(mac,'Synthetic Mac task');
  await manual(mac,'synced');await manual(phone,'Updated');
  await phone.locator('.planner-task-title').getByText('Synthetic Mac task',{exact:true}).waitFor();
  await add(phone,'Second phone task');
  await manual(phone,'synced');await manual(mac,'Updated');
  await mac.locator('.planner-task-title').getByText('Second phone task',{exact:true}).waitFor();
  // Isolate both devices during edits and make their arrival order explicit.
  await phone.context().setOffline(true);await mac.context().setOffline(true);
  await add(phone,'Phone offline edit');await add(mac,'Mac offline edit');
  await phone.context().setOffline(false);await manual(phone,'synced');
  await mac.context().setOffline(false);await manual(mac,'Both devices changed');
  await mac.locator('.planner-task-title').getByText('Mac offline edit',{exact:true}).waitFor();
  assert.equal(await mac.locator('.planner-task-title').getByText('Phone offline edit',{exact:true}).count(),0);
  const stored=Buffer.from(await (await fetch(local,{headers:{Origin:start,Authorization:'Bearer '+testKey}})).arrayBuffer());
  assert.ok(!stored.includes(Buffer.from('Phone offline edit')));
  console.log('Sample iPhone-to-Mac copy, edits both ways, conflict preservation, opt-in and encrypted relay verified.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.kill());
