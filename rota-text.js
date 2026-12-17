(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.AMPRotaText=factory();
})(globalThis,function(){
 // Require an explicit year. Dates are local calendar days, even across DST.
 const datePattern=/\b(?:(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})([./-])(\d{1,2})\5(\d{4})|(\d{1,2})(?:st|nd|rd|th)?[\s-]+([a-z]{3,9})[.,]?[\s-]+(\d{4}))\b/gi;
 const months='january february march april may june july august september october november december'.split(' ');
 const clockPattern=/\b(?:(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?m\b\.?|(\d{1,2})[:.](\d{2})\b|(\d{2})(\d{2})\b)/gi;
 const inactive=/\b(?:cancelled|canceled|deleted|removed|unassigned|declined|off|rest day|leave|holiday|sick|available|vacant|open shift)\b/i;
 const pad=value=>String(value).padStart(2,'0');

 function dayOf(match){
  const name=match[9]?.toLowerCase().replace(/^sept$/,'sep');
  const month=match[2]||match[6]||months.findIndex(m=>name===m||name===m.slice(0,3))+1;
  const date=[match[1]||match[7]||match[10],pad(month),pad(match[3]||match[4]||match[8])].join('-');
  const ms=Date.parse(date+'T00:00:00Z');
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===date?date:null;
 }

 function clock(match){
  let hour=Number(match[1]||match[4]||match[6]);
  const minute=Number(match[2]||match[5]||match[7]||0);
  if(match[3]){
   if(hour<1||hour>12)return null;
   hour=hour%12+(match[3].toLowerCase()==='p'?12:0);
  }
  return hour<24&&minute<60?pad(hour)+':'+pad(minute):null;
 }

 function parse(input){
  if(typeof input!=='string')throw Error('Paste your shift dates and times as text.');
  if(input.length>128*1024)throw Error('Paste a smaller section of your rota.');
  const lines=input.split(/[\r\n\u2028\u2029]+/).map(line=>line.trim()).filter(Boolean);
  const records=new Map();
  let skipped=lines.length;
  for(let i=0;i<lines.length;i++){
   const line=lines[i];
   const [match,extra]=line.matchAll(datePattern);
   if(!match||extra||inactive.test(line)||line.slice(0,match.index).match(clockPattern))continue;
   const date=dayOf(match);
   if(!date)continue;
   let tail=line.slice(match.index+match[0].length);
   let times=[...tail.matchAll(clockPattern)],last=i;
   // A copied table can put each cell on its own line. Never carry a
   // date past another date or unrelated text to fill a missing clock.
   while(times.length<2&&last+1<lines.length){
    const next=lines[last+1];
    const firstClock=next.search(clockPattern);
    if(firstClock<0||/\d/.test(next.slice(0,firstClock))||next.match(datePattern)||inactive.test(next))break;
    tail+=' '+next;
    times=[...tail.matchAll(clockPattern)];
    last++;
   }
   if(times.length!==2)continue;
   const [a,b]=times;
   const gap=tail.slice(a.index+a[0].length,b.index);
   if(!/^(?:\s+|\s*(?:[-–—−,;|]|to|until)\s*)$/i.test(gap))continue;
   if(!!a[3]!==!!b[3]||/\d[:.]$/.test(tail.slice(0,a.index))||/^[:.]\d/.test(tail.slice(b.index+b[0].length)))continue;
   const start=clock(a),end=clock(b);
   if(!start||!end||start===end)continue;
   const endDate=end>start?date:new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10);
   if(endDate<date)continue;
   records.set(date+start+end,{date,start,end,endDate});
   skipped-=last-i+1;
   i=last;
  }
  return {shifts:[...records.keys()].sort().map(key=>records.get(key)),skipped};
 }
 return {parse};
});
