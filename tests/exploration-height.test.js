import test from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_LAYOUTS} from '../src/arena-layouts.js';
import {reachesStation,restorationStation} from '../src/exploration-height.js';
test('terminal interaction uses floor elevation as well as horizontal distance',()=>{
 const t={x:2,z:3,floor:3.2};
 assert.equal(reachesStation({x:2,y:1.7,z:3},t),false);
 assert.equal(reachesStation({x:2,y:4.9,z:3},t),true);
 assert.equal(reachesStation({x:2,y:6,z:3},t),false);
 assert.equal(reachesStation({x:4,y:4.9,z:3},t),false);
});
test('advanced variants select existing deck surfaces',()=>{
 for(const [i,layout] of ARENA_LAYOUTS.entries()){
  for(const variant of [0,1,2,3]){
   const t=restorationStation(layout,i,variant);
   assert.equal(t.elevated,variant>=2);
   assert.equal(reachesStation({x:t.x,y:t.floor+1.7,z:t.z},t),true);
  }
 }
});
