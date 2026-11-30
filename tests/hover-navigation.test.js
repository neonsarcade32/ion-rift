import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceHeight,stepHover} from '../src/hover-navigation.js';
const blocks=[{x:0,z:0,w:4,d:4,h:3}];
test('hover unit ascends before crossing an elevated platform',()=>{
 let p={x:-3,y:1.65,z:0};
 for(let i=0;i<40;i++)p=stepHover(p,{x:0,z:0},4.7,blocks,.05);
 assert.equal(p.x,0);assert.ok(p.y>=4.15);assert.equal(p.floor,3);
});
test('hover unit stays outside deck geometry until vertical clearance exists',()=>{
 const p=stepHover({x:-3,y:1.65,z:0},{x:-1.9,z:0},4.7,blocks,.05);
 assert.equal(p.x,-3);assert.ok(p.y>1.65);assert.equal(p.floor,0);
});
test('ground and stacked surfaces use shared obstacle heights',()=>{
 assert.equal(surfaceHeight(0,0,blocks),3);assert.equal(surfaceHeight(6,0,blocks),0);
 const p=stepHover({x:0,y:4.7,z:0},{x:3,z:0},1.7,blocks,.05);
 assert.equal(p.x,3);assert.equal(p.floor,0);
});
