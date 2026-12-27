export const OFFSETS = Object.freeze([7,3,2,1,0]);
const DAY=86400000;
export function validDay(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const stamp=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===value;
}
export function ukClock(value=new Date()) {
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(value);
  const p=Object.fromEntries(parts.filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
  return {day:p.year+'-'+p.month+'-'+p.day,hour:Number(p.hour),minute:Number(p.minute)};
}
export function upcomingCounts(goals,today=ukClock().day){
  const counts={};
  for(const goal of Array.isArray(goals)?goals:[]){
    if(!goal||goal.archived||!Array.isArray(goal.steps))continue;
    for(const step of goal.steps){if(!step||step.done===true||!validDay(step.due)||step.due<today)continue;counts[step.due]=(counts[step.due]||0)+1;}
  }
  return Object.entries(counts).sort((a,b)=>a[0].localeCompare(b[0])).map(([date,count])=>({date,count}));
}
export function filterDates(rows,today=ukClock().day){
  if(!Array.isArray(rows)||rows.length>730)throw Error('Invalid reminder schedule');
  const seen=new Set();
  return rows.map(r=>{
    if(!r||Object.keys(r).sort().join(',')!=='count,date'||!validDay(r.date)||seen.has(r.date)||!Number.isInteger(r.count)||r.count<1||r.count>1000)throw Error('Invalid reminder date or count');
    seen.add(r.date);return {date:r.date,count:r.count};
  }).filter(r=>r.date>=today);
}
export function dueToday(rows,day) {
  if(!validDay(day))return [];
  const counts=new Map();
  for(const r of rows??[]){if(!validDay(r?.date))continue;const offset=(Date.parse(r.date+'T00:00:00Z')-Date.parse(day+'T00:00:00Z'))/DAY;
    if(OFFSETS.includes(offset))counts.set(offset,(counts.get(offset)||0)+r.count);
  }
  return OFFSETS.map(days=>({days,count:counts.get(days)||0})).filter(x=>x.count>0);
}
export function reminderText(due){const count=due.reduce((n,x)=>n+x.count,0);if(!count)return null;const parts=due.map(x=>x.count+' '+(x.count===1?'checkpoint':'checkpoints')+(x.days===0?' due today':' due in '+x.days+(x.days===1?' day':' days')));return {title:'AMP · Goal reminders',body:parts.join(' · '),count};}
