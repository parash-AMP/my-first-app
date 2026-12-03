(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.AMPCalendarSync=factory();
})(globalThis,function(){
 const validDate=value=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const date=new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;
 };
 async function events(app,types){
  const projected=[];
  const add=(identity,title,date,details={})=>{
   if(validDate(date)&&typeof title==='string'&&title.trim())projected.push({identity,title:title.trim().slice(0,200),date,...details});
  };
  if(types.tasks){
   for(const task of app.tasks||[]){
    if(typeof task.id==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(task.time)&&Number.isInteger(task.duration)&&task.duration>=0&&task.duration<=1440){
     add(['task',task.id],task.title,task.date,{time:task.time,duration:task.duration||30});
    }
   }
  }
  if(types.goals){
   for(const goal of app.goals||[]){
    if(goal.archived)continue;
    add(['goal',goal.id],goal.name,goal.due);
    for(const step of goal.steps||[])add(['step',goal.id,step.id],step.name,step.due);
   }
  }
  if(types.cases){
   for(const entry of app.cases||[])if(entry.status!=='archived')add(['case',entry.id],entry.title,entry.due);
  }
  if(types.habits){
   const habits=new Set((app.habits||[]).map(habit=>habit.id));
   for(const [date,checks] of Object.entries(app.checks||{})){
    const done=Object.entries(checks||{}).filter(([id,checked])=>habits.has(id)&&checked===true).length;
    if(done)add(['habits',date],done+' AMP habit'+(done===1?'':'s')+' completed',date);
   }
  }
  const encoder=new TextEncoder();
  return Promise.all(projected.map(async ({identity,...event})=>{
   const digest=await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify(identity)));
   return {id:Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join(''),...event};
  }));
 }
 return {events};
});
