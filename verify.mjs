import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const snap=()=>page.evaluate(()=>window.__ion.snapshot());
const wait=ms=>page.waitForTimeout(ms);
try{
await page.goto('http://127.0.0.1:4176/');
await page.locator('#start').waitFor();
await page.locator('#settings').click();
await page.locator('#vol').fill('0');
await page.locator('#back').click();
await page.locator('#start').click();
await wait(500);
let s=await snap();assert.equal(s.state,'playing');
console.log('START',s.state,'pointerLock',await page.evaluate(()=>!!document.pointerLockElement));
await page.keyboard.down('w');await wait(350);await page.keyboard.up('w');
let b=await snap();assert.ok(b.pos[2]<s.pos[2]-.15);console.log('MOVEMENT',s.pos,b.pos);
await page.keyboard.press('Space');await wait(180);assert.ok((await snap()).pos[1]>1.8);console.log('JUMP PASS');
await page.mouse.click(640,360);await wait(150);assert.ok((await snap()).charge<12);await page.keyboard.press('r');await wait(1600);assert.equal((await snap()).charge,12);console.log('PULSE / RECHARGE PASS');
await page.keyboard.press('Escape');await page.locator('#resume').waitFor();assert.equal((await snap()).state,'paused');assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false);await page.locator('#resume').click();await wait(250);assert.equal((await snap()).state,'playing');console.log('PAUSE / RESUME PASS');
const deadline=Date.now()+120000;let maxWave=1,changed=false,novaStart=null,arcStart=null,arcScored=false;
while(Date.now()<deadline){
 s=await snap();
 if(s.state==='upgrade'){console.log('UPGRADE',s.wave,s.score);await page.locator('#upgrade0').click();await wait(220);continue;}
 if(s.state==='over'){console.log('GAME OVER',s.wave,s.score);break;}
 if(s.wave>maxWave){maxWave=s.wave;console.log('WAVE',maxWave,'GADGET',s.selected);if(s.selected===1&&arcStart===null)arcStart=s.score;if(s.selected===2&&novaStart===null)novaStart=s.score;}
 if(s.selected===1&&arcStart!==null&&s.score>arcStart)arcScored=true;
 if(s.wave>=5&&novaStart!==null&&s.score>novaStart&&s.selected===2){console.log('NOVA SCORE INCREASE',novaStart,s.score);break;}
 if(s.drones.length&&s.state==='playing'){
 const d=s.drones.slice().sort((a,b)=>Math.hypot(a.x-s.pos[0],a.z-s.pos[2])-Math.hypot(b.x-s.pos[0],b.z-s.pos[2]))[0];
 const dx=d.x-s.pos[0],dz=d.z-s.pos[2],dy=d.y-s.pos[1];
 let yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));let delta=yaw-s.yaw;delta=Math.atan2(Math.sin(delta),Math.cos(delta));
 await page.evaluate(({mx,my})=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:mx,movementY:my,buttons:1})),{mx:-delta/.0022,my:-(pitch-s.pitch)/.0022});
 await wait(100);await page.mouse.click(640,360);await wait(180);
 if((await snap()).score>s.score)changed=true;
 }else await wait(160);
}
s=await snap();assert.ok(changed,'no score increase');assert.ok(maxWave>=5,'no wave 5 progression');assert.ok(arcScored,'arc never scored');assert.ok(novaStart!==null&&s.score>novaStart,'nova never scored');console.log('PROGRESSION',JSON.stringify({maxWave,score:s.score,shield:s.shield,unlocked:s.unlocked,badges:s.profile.achievements}));
if(s.state==='playing'){await page.keyboard.press('Escape');await page.locator('#restart').click();await wait(200);}else if(s.state==='over'){await page.locator('#retry').click();await wait(200);}else if(s.state==='upgrade'){await page.locator('#upgrade0').click();await page.keyboard.press('Escape');await page.locator('#restart').click();}
assert.equal((await snap()).wave,1);console.log('RESTART PASS');
await page.reload();await page.locator('#start').waitFor();assert.ok((await snap()).profile.best>0);console.log('PERSISTENCE PASS');
const mobile=await browser.newPage({...devices['iPhone 13']});mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto('http://127.0.0.1:4176/');await mobile.locator('#start').tap();await mobile.locator('#touch').waitFor({state:'visible'});await mobile.locator('#fire').tap();await mobile.waitForTimeout(200);assert.ok(await mobile.evaluate(()=>window.__ion.snapshot().charge<12));console.log('MOBILE PULSE PASS');await mobile.close();
console.log('BROWSER ERRORS',JSON.stringify(errors));assert.equal(errors.length,0);
}finally{await browser.close();}

