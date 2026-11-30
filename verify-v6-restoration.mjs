import assert from 'node:assert/strict';
import {chromium,devices} from '@playwright/test';
const browser=await chromium.launch({channel:'msedge',headless:true});
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const errors=[];
async function open(options){
 const page=await browser.newPage(options);
 await page.addInitScript(()=>{window.__ION_QA__=true;if(!localStorage.getItem('ion-rift-v1'))localStorage.setItem('ion-rift-v1',JSON.stringify({settings:{motion:false,quality:'low',volume:0}}));});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
 await page.goto(url);await page.locator('#restoration').waitFor({timeout:30000});return page;
}
const snap=p=>p.evaluate(()=>window.__ion.snapshot());
function check(s){assert.equal(s.drones.length,0);assert.equal(s.remaining,0);assert.equal(s.runMode,'restoration');}
// Axis-aligned paths in the default variant. The third sector detours around
// the observatory instrument and central platform via the east corridor.
const paths=[[[-8,9],[-8,0]],[[0,3],[13,3],[13,8]],[[6,9],[6,-24],[0,-24]]];
async function navigate(p,stage){
 let s=await snap(p);check(s);assert.equal(s.restorationStage,stage);
 const points=paths[stage];
 assert.deepEqual(points.at(-1),[s.restorationTarget.x,s.restorationTarget.z]);
 for(const [x,z] of points){
  for(let i=0;i<200;i++){
   s=await snap(p);check(s);if(s.state==='puzzle')return;
   assert.equal(s.state,'playing');
   const dx=x-s.pos[0],dz=z-s.pos[2];if(Math.hypot(dx,dz)<.35)break;
   const axis=Math.abs(dx)>Math.abs(dz)?0:1,d=axis===0?dx:dz;
   const key=axis===0?(d>0?'d':'a'):(d>0?'s':'w');
   await p.keyboard.down(key);try{await p.waitForTimeout(Math.min(220,Math.max(25,Math.abs(d)*110)));}finally{await p.keyboard.up(key);}
   if(i===199)throw Error(`Navigation stalled at ${JSON.stringify(s.pos)} toward ${x},${z}`);
  }
 }
 await p.waitForFunction(()=>window.__ion.snapshot().state==='puzzle',{},{timeout:5000});
}
async function solve(p,stage){
 let s=await snap(p);check(s);assert.equal(s.state,'puzzle');
 const before=s.profile.researchCareer.credits;
 await p.locator('#puzzle-test').click();s=await snap(p);
 assert.equal(s.state,'puzzle');assert.equal(s.restoration.status,'playing');assert.equal(s.profile.researchCareer.credits,before);assert.match(s.restoration.feedback,/Review the remaining targets/);
 const click=async id=>{await p.locator('#puzzle-'+id).click();const next=await snap(p);check(next);return next;};
 const targets=s.restoration.targets;
 if(stage===0){for(let i=0;i<3;i++)for(let n=0;n<targets[i];n++)await click('turn-'+i);}
 if(stage===1){for(let i=0;i<3;i++)for(let n=0;n<targets[i];n++)await click('add-'+i);}
 if(stage===2){let solution;for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++)if([(a+c)%3,(a+b)%3,(b+c)%3].every((v,i)=>v===targets[i]))solution=[a,b,c];assert.ok(solution);for(let i=0;i<3;i++)for(let n=0;n<solution[i];n++)await click('shift-'+i);}
 s=await snap(p);assert.deepEqual(s.restoration.values,targets);
 s=await click('test');assert.equal(s.state,'over');assert.equal(s.restoration.status,'complete');assert.equal(s.profile.researchCareer.credits,before+50);assert.equal(s.profile.researchCareer.restored.length,stage+1);
 console.log('PASS sector',stage+1,s.arena,'wrong-test recovery, credits',s.profile.researchCareer.credits,'moves',s.restoration.moves);
}
try{
 const p=await open({viewport:{width:960,height:640}});
 await p.locator('#restoration').click();await p.locator('#restoreStart').click();
 for(let stage=0;stage<3;stage++){await navigate(p,stage);await solve(p,stage);if(stage<2)await p.locator('#nextRestoration').click();}
 assert.match(await p.locator('#panel').innerText(),/STATION RESTORED/);
 await p.locator('#career').click();await p.locator('#cosmetic-aurora').click();
 const career=(await snap(p)).profile.researchCareer;
 assert.equal(career.selected,'aurora');assert.equal(career.credits,150);assert.deepEqual(career.restored,['1','5','9']);
 assert.match(await p.locator('#cosmetic-aurora').innerText(),/EQUIPPED/);
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('ion-rift-v1')).researchCareer);assert.deepEqual(saved,career);
 await p.reload();await p.locator('#career').click();assert.deepEqual((await snap(p)).profile.researchCareer,career);assert.match(await p.locator('#cosmetic-aurora').innerText(),/EQUIPPED/);console.log('PASS campaign completion, Aurora, storage and reload');await p.close();
 const m=await open({...devices['iPhone 13']});await m.locator('#restoration').tap();await m.locator('#restoreStart').tap();await m.locator('#touch').waitFor({state:'visible'});check(await snap(m));assert.equal((await snap(m)).state,'playing');console.log('PASS mobile restoration entry');await m.close();
 assert.deepEqual(errors,[]);console.log('PASS no page errors or failed HTTP responses');
}finally{await browser.close();}
