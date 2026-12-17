const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(require.resolve('../app.js'),'utf8').split('function habitRoleName')[1].split('function dayChecks')[0];
const run=vm.runInNewContext('function habitRoleName'+code+';updateProudHabit');
const h=(id,name)=>({id,name});
const habits=[h('journal','Journal'),h('portfolio','IBMS Portfolio'),h('gym','Gym'),h('w','2-hour walk'),h('p','Proud Uses of Time'),h('screen','Screen')];
const apply=(state,id,items=habits)=>run(items,state.values,state.flag,id);
const empty={values:{},flag:null};
const flow=(...ids)=>ids.reduce((s,id)=>apply(s,id),empty);
for(const [label,movement] of [['gym','gym'],['walk','w']]){
 test(label+' completes the automatic tick only with journal and portfolio',()=>{
  assert.equal(flow('journal',movement).values.p,undefined);
  const day=flow('journal',movement,'portfolio');
  assert.equal(day.values.p,true);
  assert.equal(day.flag.mode,'auto');
  assert.equal(apply(day,movement).values.p,undefined);
  assert.equal(apply(day,'screen').values.p,true);
 });
}
test('a manual tick stays on when another tick is removed',()=>{
 const day=flow('p','journal','portfolio','gym','gym');
 assert.equal(day.values.p,true);
 assert.equal(day.flag,null);
});
test('automatic tick remains if either movement option is still checked',()=>{
 assert.equal(flow('journal','portfolio','gym','w','gym').values.p,true);
});
test('manual unchecking prevents the same day from rechecking itself',()=>{
 const day=flow('journal','portfolio','gym','p','w');
 assert.equal(day.values.p,undefined);
 assert.equal(day.flag.mode,'off');
 assert.equal(apply(day,'p').values.p,true);
});
test('does not add a habit when this custom tracker is absent',()=>{
 const day=apply({values:{journal:true,gym:true},flag:null},'portfolio',habits.filter(x=>x.id!=='p'));
 assert.deepEqual(Object.keys(day.values).sort(),['gym','journal','portfolio']);
});
