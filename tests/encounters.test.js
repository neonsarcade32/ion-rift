import assert from 'node:assert/strict';
import {planFor,createMission,advanceMission,missionComplete,missionProgress} from '../src/encounters.js';
assert.equal(planFor(1).kind,'sweep');
assert.equal(planFor(2).kind,'relay');
assert.equal(planFor(3).kind,'charge');
assert.equal(planFor(60).count<=24,true);
const relay=createMission(2);advanceMission(relay,1,{cells:2});assert.equal(missionComplete(relay,0),false);advanceMission(relay,1,{cells:1});assert.equal(missionComplete(relay,1),false);assert.equal(missionComplete(relay,0),true);assert.equal(missionProgress(relay,0),1);
const charge=createMission(3);advanceMission(charge,9,{inZone:false});assert.equal(charge.done,0);advanceMission(charge,9,{inZone:true});assert.equal(missionComplete(charge,0),true);
assert.throws(()=>planFor(0),RangeError);console.log('Authored mission progression, objective caps, completion rules PASS');

