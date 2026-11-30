import test from 'node:test';
import assert from 'node:assert/strict';
import {restorationPuzzles,createRestoration,restorationActions,restorationBoard,applyRestorationAction} from '../src/restoration.js';

// Explore all reachable board states with the public actions. Proves every
// authored variant can be completed without relying on private solution logic.
function solve(initial){
 const keyOf=s=>JSON.stringify([s.stage,s.values]);
 const queue=[initial],seen=new Set([keyOf(initial)]);
 for(let i=0;i<queue.length;i++){
  const state=queue[i];
  for(const action of restorationActions(state)){
   if(action.disabled)continue;
   const next=applyRestorationAction(state,action.id),key=keyOf(next);
   if(next.status==='complete')return next;
   if(!seen.has(key)){seen.add(key);queue.push(next);}
  }
 }
 throw Error('Unsolvable '+initial.id+' variant '+initial.variant);
}
test('all twelve puzzle variants are solvable via public controls',()=>{
 for(const {id} of restorationPuzzles()){
  const targets=new Set();
  for(let v=0;v<4;v++){
   const state=createRestoration(id,v);
   targets.add(JSON.stringify(state.targets));
   assert.ok(restorationBoard(state).length>=3);
   const solved=solve(state);
   assert.ok(solved.moves>=3);
   assert.equal(solved.status,'complete');
   assert.ok(restorationActions(solved).every(a=>a.disabled));
   assert.equal(applyRestorationAction(solved,'test'),solved);
  }
  assert.equal(targets.size,4);
 }
});
test('incorrect tests are recoverable and adjustments leave earlier states intact',()=>{
 const initial=createRestoration('circuit');
 const wrong=applyRestorationAction(initial,'test');
 assert.equal(wrong.status,'playing');
 assert.match(wrong.feedback,/Review the remaining targets/);
 const next=applyRestorationAction(wrong,'turn-0');
 assert.deepEqual(initial.values,[0,0,0]);
 assert.equal(next.values[0],1);
 assert.equal(next.values[1],1);
 assert.equal(next.moves,2);
 assert.equal(solve(next).status,'complete');
});
test('budget never permits overspending or negative allocations',()=>{
 let state=createRestoration('budget');
 assert.deepEqual(applyRestorationAction(state,'remove-0').values,[0,0,0]);
 for(let i=0;i<5;i++)state=applyRestorationAction(state,'add-0');
 for(let i=0;i<4;i++)state=applyRestorationAction(state,'add-1');
 assert.equal(state.values.reduce((a,b)=>a+b),9);
 assert.ok(restorationActions(state).find(a=>a.id==='add-2').disabled);
 assert.deepEqual(applyRestorationAction(state,'add-2').values,state.values);
 state=applyRestorationAction(state,'remove-0');
 assert.equal(restorationActions(state).find(a=>a.id==='add-2').disabled,false);
 assert.equal(solve(state).status,'complete');
});
test('signal controls link adjacent channels and wrap',()=>{
 const initial=createRestoration('signal');
 let state=applyRestorationAction(initial,'shift-2');
 assert.deepEqual(state.values,[1,0,1]);
 state=applyRestorationAction(state,'shift-2');
 state=applyRestorationAction(state,'shift-2');
 assert.deepEqual(state.values,[0,0,0]);
 assert.deepEqual(createRestoration('signal',4),initial);
 assert.throws(()=>createRestoration('unknown'),RangeError);
 assert.throws(()=>createRestoration('signal',-1),RangeError);
});
test('meeting minimum demand alone does not restore hydroponics',()=>{
 let s=createRestoration('budget');
 for(let i=0;i<3;i++)for(let n=0;n<s.targets[i];n++)s=applyRestorationAction(s,'add-'+i);
 assert.equal(applyRestorationAction(s,'test').status,'playing');
 const solved=solve(s);
 assert.ok(solved.values.every((v,i)=>v>=s.targets[i]));
 assert.ok(solved.budget-solved.values.reduce((a,b)=>a+b)>=2);
 assert.ok(solved.values.reduce((a,v,i)=>a+v*s.weights[i],0)>=s.requiredOutput);
});
test('first signal reference advances calibration without awarding completion',()=>{
 let s=createRestoration('signal');
 for(const id of ['shift-0','shift-1'])s=applyRestorationAction(s,id);
 assert.deepEqual(s.values,s.targets);
 s=applyRestorationAction(s,'test');
 assert.equal(s.stage,1);
 assert.equal(s.status,'playing');
 assert.notDeepEqual(s.values,s.targets);
 assert.equal(solve(s).status,'complete');
});
