(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./rota-ical.js'),require('./rota-text.js'));
 else root.AMPWorkRota=factory(root.AMPRotaICal,root.AMPRotaText);
})(globalThis,function(ical,text){
 'use strict';
 const key='amp-work-rota-v1', interval=15*60*1000, maxBytes=1024*1024;
 const validClock=/^([01]\d|2[0-3]):[0-5]\d$/;
 const unreadable='AMP could not read your saved rota. It has been left untouched.';
 const tooLarge='Choose a smaller calendar (up to 1 MB and 2,000 shifts).';
 function validDay(day){
  if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const date=new Date(day+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===day;
 }
 function validShift(s){
  if(!s||!validDay(s.date)||!validDay(s.endDate)||typeof s.start!=='string'||typeof s.end!=='string'
   ||!validClock.test(s.start)||!validClock.test(s.end))return false;
  const days=(Date.parse(s.endDate)-Date.parse(s.date))/86400000;
  return days===0?s.start<s.end:days===1&&s.end<=s.start;
 }
 function normaliseLink(value){
  const invalid='Enter a private HTTPS or webcal subscription link for your own shifts.';
  let url;
  try{url=new URL(value.trim().replace(/^webcal:\/\//i,'https://'))}catch{throw Error(invalid)}
  if(url.protocol!=='https:'||url.username||url.password||url.hash||url.href.length>4096
    ||url.origin===globalThis.location?.origin||url.pathname.toLowerCase().endsWith('/login'))throw Error(invalid);
  return url.href;
 }

 // Fetch only a link explicitly provided by the owner. Never attach site
 // cookies or pass the link to a public calendar proxy.
 async function readFeed(link,fetcher){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const response=await fetcher(link,{signal:controller.signal,credentials:'omit',cache:'no-store',
    redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'text/calendar'}});
   if(response.status!==200||!response.body)throw Error();
   const reader=response.body.getReader(),decoder=new TextDecoder();
   let bytes=0,body='';
   while(true){
    const {done,value}=await reader.read();
    if(done)break;
    bytes+=value.byteLength;
    if(bytes>maxBytes){controller.abort();throw Error(tooLarge)}
    body+=decoder.decode(value,{stream:true});
   }
   return body+decoder.decode();
  }catch(error){
   if(error.message===tooLarge)throw error;
   throw Error('AMP couldn’t read this calendar. Check your connection and link. If the provider blocks access, paste your shifts or use a calendar file.');
  }finally{clearTimeout(timer)}
 }

 function create({storage=()=>localStorage,fetcher=(...args)=>fetch(...args),now=()=>Date.now()}={}){
  let raw=null,current=null,problem='',busy=false,lastTry=0;
  function load(){
   current=null;problem='';lastTry=0;
   try{
    raw=storage().getItem(key);
    if(raw===null)return;
    const data=JSON.parse(raw);
    if(!Array.isArray(data.shifts)||data.shifts.length>2000||!data.shifts.every(validShift)
     ||!Number.isSafeInteger(data.updated)||!Number.isFinite(new Date(data.updated).getTime())
     ||!['paste','file','feed'].includes(data.source)
     ||(data.source==='feed'&&normaliseLink(data.link)!==data.link))throw Error();
    current=data;
   }catch{problem=unreadable}
  }
  load();

  function persist(previous,next){
   let stored;
   try{stored=storage().getItem(key)}catch{throw Error('Browser storage is unavailable.')}
   if(previous!==stored||raw!==stored){
    load();
    throw Error('Your rota changed in another tab. Reopen Work rota and try again.');
   }
   const encoded=next===null?null:JSON.stringify(next);
   try{
    if(next===null)storage().removeItem(key);
    else storage().setItem(key,encoded);
   }catch{throw Error('Couldn’t update your rota. Check browser storage and try again.')}
   raw=encoded;current=next;problem='';lastTry=0;
  }

  function parseCalendar(body){
   const result=ical.parse(body);
   if(!result.shifts.length&&result.skipped)throw Error('This calendar contains no timed shifts. Check the source.');
   return result;
  }
  // Review happens before storing a new source or replacing any local dates.
  async function preview(source,input){
   if(problem&&!current)throw Error(problem);
   const previous=raw,existing=current;
   let result,link;
   if(source==='paste')result=text.parse(input);
   else if(source==='file'){
    if(!input?.size)throw Error('Choose a calendar file containing your shifts.');
    if(input.size>maxBytes)throw Error(tooLarge);
    result=parseCalendar(await input.text());
   }else if(source==='feed'){
    link=normaliseLink(input);
    result=parseCalendar(await readFeed(link,fetcher));
   }else throw Error('Choose how to add your shifts.');
   if(!result.shifts.length)throw Error('No shifts found. Include a full date and start and end times for each shift.');
   if(result.shifts.length>2000)throw Error(tooLarge);
   const canMerge=existing&&existing.source!=='feed'&&source!=='feed';
   return {shifts:result.shifts,skipped:result.skipped,canMerge:!!canMerge,save(merge=false){
    let shifts=result.shifts;
    if(merge&&canMerge){
     const days=new Set(shifts.map(s=>s.date));
     shifts=shifts.concat(existing.shifts.filter(s=>!days.has(s.date)))
      .sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
    }
    if(shifts.length>2000)throw Error(tooLarge);
    persist(previous,{source,link,shifts,updated:now()});
   }};
  }

  async function refresh(force=false){
   if(!current||current.source!=='feed'||busy)return;
   const elapsed=now()-Math.max(lastTry,current.updated);
   if(!force&&elapsed>=0&&elapsed<interval)return;
   const previous=raw,link=current.link;
   busy=true;lastTry=now();
   try{
    const {shifts}=parseCalendar(await readFeed(link,fetcher));
    if(raw!==previous)return;
    persist(previous,{source:'feed',link,shifts,updated:now()});
   }catch(error){
    if(raw!==previous)return;
    problem=error.message;
   }finally{busy=false}
   return true;
  }
  return {
   load,preview,refresh,clear:()=>persist(raw,null),
   get current(){return current},
   get problem(){return problem},
   get busy(){return busy},
   onDay:day=>current?.shifts.filter(s=>s.date===day||(s.endDate===day&&s.end!=='00:00'))||[]
  };
 }
 return {create,key};
});
