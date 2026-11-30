import test from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_LAYOUTS,ARENA_BOUNDS} from '../src/arena-layouts.js';
import {restorationStation,reachesStation} from '../src/exploration-height.js';
import {createFieldCommissioning,advanceFieldCommissioning,fieldCommissioningTargets,normalizeFieldRecords,recordFieldCommissioning,FIELD_EYE_HEIGHT} from '../src/field-commissioning.js';

const visit=(state,task)=>advanceFieldCommissioning(state,{x:task.x,y:task.y+FIELD_EYE_HEIGHT,z:task.z});

test('all twelve sector variants use distinct, accessible ground landmarks',()=>{
 for(const layout of ARENA_LAYOUTS){
  const passable=(x,z)=>Math.abs(x)<=ARENA_BOUNDS.x-1&&Math.abs(z)<=ARENA_BOUNDS.z-1&&!layout.obstacles.some(o=>Math.abs(x-o.x)<=o.w/2+1&&Math.abs(z-o.z)<=o.d/2+1);
  const start=layout.start.map(Math.round),queue=[start],seen=new Set([start.join(',')]);
  assert.ok(passable(...start));
  for(let i=0;i<queue.length;i++){
   const [x,z]=queue[i];
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const p=[x+dx,z+dz],key=p.join(',');
    if(passable(...p)&&!seen.has(key)){seen.add(key);queue.push(p);}
   }
  }
  const routes=new Set();
  for(let variant=0;variant<4;variant++){
   const state=createFieldCommissioning(layout,variant);
   const terminal=restorationStation(layout,ARENA_LAYOUTS.indexOf(layout),variant);
   assert.equal(state.tasks.length,2);
   assert.notEqual(state.tasks[0].id,state.tasks[1].id);
   routes.add(state.tasks.map(t=>[t.x,t.z]).flat().join(','));
   for(const t of state.tasks){
    assert.equal(t.y,0);
    assert.ok(Math.hypot(t.x-terminal.x,t.z-terminal.z)>3.25,layout.id+':'+variant+' '+t.label);
    assert.equal(reachesStation({x:t.x,y:1.7,z:t.z},terminal),false);
    assert.ok(layout.cellAnchors.some(([x,z])=>x===t.x&&z===t.z));
    assert.ok(seen.has([Math.round(t.x),Math.round(t.z)].join(',')),layout.id+' '+t.label);
   }
  }
  assert.equal(routes.size,4);
 }
});

test('either visit order completes each variant and duplicate visits do not count',()=>{
 for(const layout of ARENA_LAYOUTS)for(let v=0;v<4;v++)for(const order of [[0,1],[1,0]]){
  const initial=createFieldCommissioning(layout,v);
  const first=visit(initial,initial.tasks[order[0]]);
  assert.equal(first.status,'active');
  assert.equal(fieldCommissioningTargets(first).length,1);
  assert.equal(visit(first,initial.tasks[order[0]]),first);
  assert.equal(initial.tasks.every(t=>!t.visited),true);
  const last=visit(first,initial.tasks[order[1]]);
  assert.equal(last.status,'complete');
  assert.equal(fieldCommissioningTargets(last).length,0);
  assert.equal(visit(last,last.tasks[0]),last);
 }
});

test('height and proximity gates prevent overhead or distant observation',()=>{
 for(const layout of ARENA_LAYOUTS)for(let v=0;v<4;v++){
  const s=createFieldCommissioning(layout,v),t=s.tasks[0];
  for(const p of [{x:t.x,y:3,z:t.z},{x:t.x,y:0,z:t.z},{x:t.x+2,y:1.7,z:t.z},{x:t.x,y:NaN,z:t.z},{x:t.x,z:t.z}]){
   assert.equal(advanceFieldCommissioning(s,p),s);
  }
  assert.equal(advanceFieldCommissioning(s,{x:t.x+.5,y:2,z:t.z}).tasks[0].visited,true);
 }
});

test('only restored, fully observed variants earn unique persistent distinctions',()=>{
 let records=normalizeFieldRecords(undefined);
 for(const layout of ARENA_LAYOUTS)for(let v=0;v<4;v++){
  const s=createFieldCommissioning(layout,v),partial=visit(s,s.tasks[0]),complete=visit(partial,s.tasks[1]);
  assert.equal(recordFieldCommissioning(records,partial,{restored:true}).firstClear,false);
  assert.equal(recordFieldCommissioning(records,complete).firstClear,false);
  const result=recordFieldCommissioning(records,complete,{restored:true});
  assert.equal(result.firstClear,true);
  records=normalizeFieldRecords(JSON.parse(JSON.stringify(result.records)));
  assert.equal(recordFieldCommissioning(records,complete,{restored:true}).firstClear,false);
 }
 assert.equal(records.cleared.length,12);
 assert.deepEqual(normalizeFieldRecords({cleared:['cargo:0','cargo:0','unknown:2','garden:9']}),{version:1,cleared:['cargo:0']});
});
