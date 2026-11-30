import test from 'node:test';
import assert from 'node:assert/strict';
import {projectPoint} from '../src/exploration-map.js';
test('map projects boundaries and center consistently',()=>{
 assert.deepEqual(projectPoint(0,0),[80,73]);
 assert.deepEqual(projectPoint(-34.5,-31.5),[6,6]);
 assert.deepEqual(projectPoint(34.5,31.5),[154,140]);
});
