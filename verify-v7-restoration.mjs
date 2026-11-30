import assert from 'node:assert/strict';
import { chromium, devices } from '@playwright/test';
import { restorationActions, applyRestorationAction } from './src/restoration.js';
const browser=await chromium.launch({channel:'msedge',headless:true});
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const errors=[];
const snap=p=>p.evaluate(()=>window.__ion.snapshot());
async function open(options){
 const p=await browser.newPage(options);
 await p.addInitScript(()=>{window.__ION_QA__=true;if(!localStorage.getItem('ion-rift-v1'))localStorage.setItem('ion-rift-v1',JSON.stringify({settings:{motion:false,quality:'low',volume:0}}));});
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
 await p.goto(url);await p.locator('#restoration').waitFor({timeout:30000});return p;
}
function check(s){assert.equal(s.runMode,'restoration');assert.equal(s.drones.length,0);assert.equal(s.remaining,0);}
function solution(initial){
 const q=[[initial,[]]],seen=new Set();
 for(let i=0;i<q.length;i++){
  const [s,path]=q[i];if(s.status==='complete')return path;
  const key=JSON.stringify([s.stage,s.values,s.targets]);if(seen.has(key))continue;seen.add(key);
  for(const a of restorationActions(s).filter(a=>!a.disabled))q.push([applyRestorationAction(s,a.id),[...path,a.id]]);
 }
 throw Error('No solution for '+initial.id);
}
// Waypoints selected from the public ground layout; movement stays axis aligned.
const routes=[[[[-8,9],[-8,0]],[[0,3],[13,3],[13,8]],[[6,9],[6,-24],[0,-24]]],[[[8,9],[8,-4]],[[0,-24]],[[6,9],[6,24],[0,24]]]];
async function navigate(p,v,stage){
 let s=await snap(p);check(s);assert.equal(s.restorationStage,stage);assert.equal(s.restoration.variant,v);assert.equal(s.models.length,16);assert.equal(s.restorationTarget.floor,0);assert.equal(s.environmentProgress[stage],0);
 await p.locator('#explorationMap').waitFor({state:'visible'});assert.match(await p.locator('#explorationMap').innerText(),/Ground objective/);
 const points=routes[v][stage];assert.deepEqual(points.at(-1),[s.restorationTarget.x,s.restorationTarget.z]);
 for(const [x,z] of points){
  for(let i=0;i<220;i++){
   s=await snap(p);check(s);if(s.state==='puzzle')return;
   assert.equal(s.state,'playing');const dx=x-s.pos[0],dz=z-s.pos[2];if(Math.hypot(dx,dz)<.35)break;
   const axis=Math.abs(dx)>Math.abs(dz)?0:1,d=axis===0?dx:dz,key=axis===0?(d>0?'d':'a'):(d>0?'s':'w');
   await p.keyboard.down(key);try{await p.waitForTimeout(Math.min(220,Math.max(25,Math.abs(d)*110)));}finally{await p.keyboard.up(key);}
   if(i===219)throw Error(`Navigation stalled v${v} sector ${stage} at ${JSON.stringify(s.pos)} toward ${x},${z}`);
  }
 }
 await p.waitForFunction(()=>window.__ion.snapshot().state==='puzzle',{},{timeout:5000});
}
async function solve(p,v,stage){
 let s=await snap(p);check(s);assert.equal(s.state,'puzzle');const credits=s.profile.researchCareer.credits;
 await p.locator('#puzzle-test').click();s=await snap(p);assert.equal(s.state,'puzzle');assert.equal(s.profile.researchCareer.credits,credits);assert.match(s.restoration.feedback,/Review the remaining targets/);
 const actions=solution(s.restoration);let expected=s.restoration;
 for(const id of actions){expected=applyRestorationAction(expected,id);await p.locator('#puzzle-'+id).click();s=await snap(p);check(s);assert.deepEqual(s.restoration,expected);}
 assert.equal(s.state,'over');assert.equal(s.restoration.status,'complete');assert.equal(s.profile.researchCareer.credits,credits+50);
 if(stage===2)assert.equal(s.restoration.stage,1);
 await p.waitForFunction(stage=>window.__ion.snapshot().environmentProgress[stage]>=.99,stage,{timeout:5000});
 console.log('PASS variant',v,'sector',s.arena,'moves',s.restoration.moves,'credits',s.profile.researchCareer.credits,'effects',(await snap(p)).environmentProgress[stage]);
}
try{
 const p=await open({viewport:{width:960,height:640}});assert.equal((await snap(p)).models.length,16);
 await p.locator('#restoration').click();
 for(let v=0;v<2;v++){
  if(v)await p.locator('#restoreVariant').click();
  await p.locator('#restoreStart').click();
  for(let stage=0;stage<3;stage++){await navigate(p,v,stage);await solve(p,v,stage);if(stage<2)await p.locator('#nextRestoration').click();}
  assert.match(await p.locator('#panel').innerText(),/STATION RESTORED/);
  if(!v)await p.locator('#restorationAgain').click();
 }
 await p.locator('#career').click();const career=(await snap(p)).profile.researchCareer;assert.equal(career.credits,300);assert.equal(career.restored.length,6);
 for(const id of ['aurora','sunrise'])assert.ok(await p.locator('#cosmetic-'+id).isEnabled());
 await p.locator('#cosmetic-aurora').click();const equipped=(await snap(p)).profile.researchCareer;assert.equal(equipped.selected,'aurora');assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('ion-rift-v1')).researchCareer),equipped);
 await p.reload();await p.locator('#career').click();assert.deepEqual((await snap(p)).profile.researchCareer,equipped);assert.match(await p.locator('#cosmetic-aurora').innerText(),/EQUIPPED/);console.log('PASS credits, cosmetics, storage and reload');await p.close();
 const m=await open({...devices['iPhone 13']});await m.locator('#restoration').tap();await m.locator('#restoreStart').tap();await m.locator('#touch').waitFor({state:'visible'});check(await snap(m));assert.ok(await m.locator('#explorationMap').isVisible());console.log('PASS mobile restoration entry and map');await m.close();
 assert.deepEqual(errors,[]);console.log('PASS no page errors or failed HTTP responses');
}finally{await browser.close();}
