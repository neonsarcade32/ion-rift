import assert from 'node:assert/strict';
import {chromium,devices} from '@playwright/test';
const browser=await chromium.launch({channel:'msedge',headless:true});
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const errors=[];
const page=await browser.newPage({viewport:{width:960,height:640}});
const snap=()=>page.evaluate(()=>window.__ion.snapshot());
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{window.__ION_QA__=true;});
try{
 await page.goto(url);
 await page.locator('#expedition').click({timeout:30000});
 await page.locator('#route0-survey').click();
 await page.waitForFunction(()=>window.__ion.snapshot().expedition?.status==='running');
 let s=await snap();
 assert.equal(s.runMode,'expedition');
 assert.equal(s.expedition.routeId,'survey');
 const total=s.expedition.checkpoints.length;
 for(let index=0;index<total;index++){
  const target=s.expedition.checkpoints[index];
  // Cargo survey checkpoints are inside the central unobstructed corridor.
  // Keep initial yaw and use axis-aligned keyboard movement.
  for(let n=0;n<100&&s.expedition.index===index;n++){
   const dx=target.x-s.pos[0],dz=target.z-s.pos[2];
   const xAxis=Math.abs(dx)>Math.abs(dz);
   const delta=xAxis?dx:dz;
   const key=xAxis?(delta>0?'d':'a'):(delta>0?'s':'w');
   await page.keyboard.down(key);
   try{await page.waitForTimeout(Math.min(350,Math.max(40,Math.abs(delta)*105)));}finally{await page.keyboard.up(key);}
   s=await snap();
   assert.equal(s.drones.length,0);
   assert.equal(s.remaining,0);
  }
  assert.equal(s.expedition.index,index+1,JSON.stringify({target,pos:s.pos,expedition:s.expedition}));
  console.log('CHECKPOINT',index+1,JSON.stringify(s.pos),s.expedition.elapsed.toFixed(2));
 }
 assert.equal(s.state,'over');
 assert.equal(s.expedition.status,'complete');
 await page.getByText('NEW PERSONAL BEST',{exact:false}).waitFor();
 const record=s.profile.expeditions['cargo:survey'];
 assert.equal(record.bestTime,s.expedition.elapsed);
 assert.equal(record.medal,s.expedition.medal);
 console.log('COMPLETE',JSON.stringify(record));
 await page.locator('#retry').click();
 await page.waitForFunction(()=>window.__ion.snapshot().state==='playing');
 s=await snap();
 assert.equal(s.expedition.index,0);
 assert.equal(s.expedition.routeId,'survey');
 assert.deepEqual(s.profile.expeditions['cargo:survey'],record);
 await page.keyboard.press('Escape');
 await page.locator('#menu').click();
 await page.reload();
 await page.locator('#expedition').click();
 assert.deepEqual((await snap()).profile.expeditions['cargo:survey'],record);
 assert.ok((await page.locator('#route0-survey').innerText()).includes(record.medal.toUpperCase()));
 console.log('RESTART AND PERSISTENCE PASS');
 await page.close();
 const mobile=await browser.newPage({...devices['iPhone 13']});
 mobile.on('pageerror',e=>errors.push(e.message));
 await mobile.addInitScript(()=>{window.__ION_QA__=true;});
 await mobile.goto(url);
 await mobile.locator('#expedition').tap({timeout:30000});
 await mobile.locator('#route0-survey').tap();
 await mobile.waitForFunction(()=>window.__ion.snapshot().expedition?.status==='running');
 assert.equal(await mobile.evaluate(()=>window.__ion.snapshot().runMode),'expedition');
 await mobile.locator('#stick').waitFor({state:'visible'});
 console.log('MOBILE ROUTE START PASS');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
