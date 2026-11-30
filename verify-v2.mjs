import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
const snap=()=>page.evaluate(()=>window.__ion.snapshot());
const wait=ms=>page.waitForTimeout(ms);
async function lookAt(x,z,y){const s=await snap(),dx=x-s.pos[0],dz=z-s.pos[2];const yaw=Math.atan2(-dx,-dz),pitch=y===undefined?0:Math.atan2(y-s.pos[1],Math.hypot(dx,dz));let delta=yaw-s.yaw;delta=Math.atan2(Math.sin(delta),Math.cos(delta));await page.evaluate(({mx,my})=>document.dispatchEvent(new MouseEvent('mousemove',{movementX:mx,movementY:my,buttons:1})),{mx:-delta/.0022,my:-(pitch-s.pitch)/.0022});await wait(85);}
async function walkTowards(x,z){await lookAt(x,z);await page.keyboard.down('w');await wait(420);await page.keyboard.up('w');}
async function tag(s){const d=s.drones.slice().sort((a,b)=>Math.hypot(a.x-s.pos[0],a.z-s.pos[2])-Math.hypot(b.x-s.pos[0],b.z-s.pos[2]))[0];if(d){await lookAt(d.x,d.z,d.y);await page.mouse.click(640,360);await wait(190);}}
try{
await page.goto('http://127.0.0.1:4176/');await page.locator('#start').waitFor({timeout:30000});assert.equal((await snap()).models.length,10);await page.screenshot({path:'screens-v2-menu.png'});await page.locator('#start').click();await wait(1200);assert.equal((await snap()).state,'playing');await page.screenshot({path:'screens-v2-play.png'});console.log('MODEL LOAD, MENU, PLAY',JSON.stringify((await snap()).models));
const deadline=Date.now()+130000;let seen=new Set();while(Date.now()<deadline){let s=await snap();seen.add(s.mission.kind);if(s.state==='upgrade'){console.log('MISSION COMPLETE',s.wave,s.mission.kind,s.score,s.mission.done);if(s.wave>=3)break;await page.locator('#upgrade0').click();await wait(300);continue;}if(s.state==='over')throw Error('Run ended before sector 3');if(s.drones.length){await tag(s);continue;}if(s.mission.kind==='relay'&&s.cells.length){const c=s.cells[0];await walkTowards(c.x,c.z);continue;}if(s.mission.kind==='charge'&&s.mission.done<s.mission.seconds){if(Math.hypot(s.pos[0],s.pos[2])>2.3){await walkTowards(0,0);}else await wait(400);continue;}await wait(150);}
const end=await snap();assert.ok(end.wave>=3&&end.state==='upgrade',JSON.stringify(end));assert.equal(seen.size,3);console.log('ALL THREE MISSION TYPES PASS',end.score);
await page.locator('#upgrade0').click();await page.keyboard.press('Escape');await page.locator('#restart').click();await wait(250);assert.equal((await snap()).wave,1);console.log('RESTART PASS');
const mobile=await browser.newPage({...devices['iPhone 13']});mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto('http://127.0.0.1:4176/');await mobile.locator('#start').tap();await mobile.locator('#touch').waitFor({state:'visible'});await mobile.waitForTimeout(600);await mobile.screenshot({path:'screens-v2-mobile.png'});assert.ok(await mobile.locator('#missionMeter').isVisible());await mobile.locator('#fire').tap();await mobile.waitForTimeout(300);assert.ok(await mobile.evaluate(()=>window.__ion.snapshot().charge<12));console.log('MOBILE START AND PULSE PASS');console.log('ERRORS',JSON.stringify(errors));assert.equal(errors.length,0);
}finally{await browser.close();}

