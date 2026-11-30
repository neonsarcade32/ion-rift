import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_LAYOUTS } from '../src/arena-layouts.js';
import { expeditionRoutes,createExpedition,advanceExpedition,expeditionTarget,recordExpedition,normalizeExpeditionRecords } from '../src/expedition.js';

test('each arena offers distinct short and long circuits using existing landmarks',()=>{
 for(const layout of ARENA_LAYOUTS){
  const [survey,frontier]=expeditionRoutes(layout);
  assert.equal(survey.checkpoints.length,4);
  assert.equal(frontier.checkpoints.length,5);
  assert.notDeepEqual(survey.checkpoints[0],frontier.checkpoints[0]);
  for(const route of [survey,frontier]){
   const landmarks=[...layout.cellAnchors,layout.relay];
   for(const c of route.checkpoints)assert.ok(landmarks.some(([x,z])=>x===c.x&&z===c.z));
   assert.deepEqual([route.checkpoints.at(-1).x,route.checkpoints.at(-1).z],layout.relay);
   assert.ok(route.medals.gold<route.medals.silver&&route.medals.silver<route.medals.bronze);
  }
 }
 assert.throws(()=>createExpedition(ARENA_LAYOUTS[0],'unknown'),RangeError);
});

test('only the active beacon advances the clocked route, one per frame',()=>{
 const original=createExpedition(ARENA_LAYOUTS[0]);
 let state=advanceExpedition(original,2,original.checkpoints[1]);
 assert.equal(state.index,0);
 assert.equal(state.elapsed,2);
 assert.equal(original.elapsed,0);
 assert.equal(advanceExpedition(original,1,{...original.checkpoints[0],y:5}).index,0);
 assert.equal(advanceExpedition(state,0,expeditionTarget(state)),state);
 assert.equal(advanceExpedition(state,NaN,expeditionTarget(state)),state);
 while(expeditionTarget(state))state=advanceExpedition(state,2,expeditionTarget(state));
 assert.equal(state.status,'complete');
 assert.equal(state.elapsed,10);
 assert.equal(state.medal,'gold');
 assert.equal(advanceExpedition(state,10,{x:0,z:0}),state);
});

function finish(layout,id,time){
 let s=createExpedition(layout,id);
 const dt=time/s.checkpoints.length;
 while(expeditionTarget(s))s=advanceExpedition(s,dt,expeditionTarget(s));
 return s;
}

test('medal thresholds are inclusive and late finishes still complete',()=>{
 const a=ARENA_LAYOUTS[0];
 for(const [time,medal] of [[24,'gold'],[25,'silver'],[36,'silver'],[37,'bronze'],[55,'bronze'],[56,'complete']]){
  assert.equal(finish(a,'survey',time).medal,medal);
 }
});

test('personal bests persist independently by arena and route',()=>{
 const a=ARENA_LAYOUTS[0],b=ARENA_LAYOUTS[1];
 let result=recordExpedition(null,finish(a,'survey',40));
 assert.equal(result.improved,true);
 const saved=JSON.parse(JSON.stringify(result.records));
 result=recordExpedition(saved,finish(a,'survey',44));
 assert.equal(result.improved,false);
 assert.deepEqual(result.records,saved);
 result=recordExpedition(saved,finish(a,'survey',20));
 assert.equal(result.improved,true);
 assert.deepEqual(result.records[a.id+':survey'],{bestTime:20,medal:'gold'});
 result=recordExpedition(result.records,finish(a,'frontier',40));
 result=recordExpedition(result.records,finish(b,'survey',20));
 assert.equal(Object.keys(result.records).length,3);
 assert.deepEqual(recordExpedition(result.records,createExpedition(a)).records,result.records);
 assert.deepEqual(normalizeExpeditionRecords({'cargo:survey':{bestTime:-1,medal:'gold'},'bad':{bestTime:1,medal:'gold'}}),{});
});
