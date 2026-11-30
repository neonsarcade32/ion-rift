import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const URL='http://127.0.0.1:4177/';
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
const wait=(p,ms)=>p.waitForTimeout(ms);
async function pageFor(options={}){
 const p=await browser.newPage(options);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await p.addInitScript(()=>{window.audioAudit={starts:0,states:[]};const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){window.audioAudit.starts++;window.audioAudit.states.push(this.context.state);return start.apply(this,a)};});
 return p;
}
async function load(p){const t=Date.now();assert.equal((await p.goto(URL)).status(),200);await p.locator('#start').waitFor({timeout:60000});assert.equal(await p.evaluate(()=>typeof window.__ion),'undefined');return Date.now()-t;}
async function sample(p,n=120){return p.evaluate(n=>new Promise(resolve=>{let times=[],last=performance.now();function f(t){times.push(t-last);last=t;if(times.length<n)requestAnimationFrame(f);else{const sorted=[...times].sort((a,b)=>a-b);resolve({fps:Math.round(1000/(times.reduce((a,b)=>a+b)/n)),p95:Math.round(sorted[Math.floor(n*.95)-1])})}}requestAnimationFrame(f)}),n);}
async function memory(c){await c.send('HeapProfiler.collectGarbage');return (await c.send('Runtime.getHeapUsage')).usedSize;}
async function lock(p){await p.waitForFunction(()=>!!document.pointerLockElement);}
async function unlocked(p){await p.waitForFunction(()=>!document.pointerLockElement);}
async function pause(p){await p.keyboard.press('Escape');await p.locator('#resume').waitFor();await unlocked(p);}
async function start(p){await p.locator('#start').click();await lock(p);await p.locator('#hud').waitFor({state:'visible'});}
async function charge(p){return p.locator('#charge').innerText();}
async function recharge(p){await p.keyboard.press('r');await p.waitForFunction(()=>document.querySelector('#charge').textContent==='12 / 12');}
async function touch(c,type,points){await c.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});}
async function layout(p){const r=await p.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect(),hud=b('.bottom');return {scrollX:scrollX,scrollY:scrollY,overflow:document.documentElement.scrollWidth>innerWidth,joystick:b('#stick').bottom>hud.top,buttons:b('.touchbuttons').bottom>hud.top,ratio:document.querySelector('canvas').width/innerWidth}});assert.equal(r.overflow,false);assert.equal(r.joystick,false);assert.equal(r.buttons,false);assert.equal(r.scrollX,0);assert.equal(r.scrollY,0);return r;}
try{
 const d=await pageFor({viewport:{width:1280,height:720}});const c=await d.context().newCDPSession(d);
 console.log('PRODUCTION LOAD MS',await load(d));assert.equal(await d.evaluate(()=>window.audioAudit.starts),0);
 await d.locator('#help').click();await d.locator('#back').click();await start(d);await wait(d,350);
 const audio=await d.evaluate(()=>window.audioAudit);assert.ok(audio.starts>0);assert.ok(audio.states.includes('running'));console.log('AUDIO USER ACTIVATION PASS',audio);
 await d.keyboard.down('w');await d.keyboard.down('Shift');await wait(d,450);await d.keyboard.up('Shift');await d.keyboard.up('w');await d.mouse.move(700,330);await d.keyboard.press('Space');await wait(d,150);await d.mouse.click(640,360);await d.waitForFunction(()=>document.querySelector('#charge').textContent!=='12 / 12');await recharge(d);console.log('DESKTOP INPUT AND RECHARGE PASS');
 console.log('DESKTOP 720P',await sample(d));await d.setViewportSize({width:1920,height:1080});await wait(d,400);console.log('DESKTOP 1080P',await sample(d));
 await pause(d);await d.locator('#settings').click();await d.locator('#vol').fill('0');await d.locator('#back').click();const count=await d.evaluate(()=>window.audioAudit.starts);await d.locator('#resume').click();await lock(d);await d.mouse.click(960,540);await wait(d,250);assert.equal(await d.evaluate(()=>window.audioAudit.starts),count);console.log('MUTE PASS');
 await d.evaluate(()=>document.exitPointerLock());await d.locator('#resume').waitFor();await d.locator('#resume').click();await lock(d);console.log('POINTER LOCK RECOVERY PASS');
 await d.evaluate(()=>window.dispatchEvent(new Event('blur')));await d.locator('#resume').waitFor();await unlocked(d);console.log('BLUR PAUSE PASS (synthetic blur)');
 let heaps=[];for(let i=0;i<7;i++){await d.locator('#restart').click();await lock(d);await wait(d,350);await d.mouse.click(960,540);await pause(d);heaps.push(await memory(c));}console.log('RESTART HEAP BYTES',heaps);
 await d.locator('#resume').click();await lock(d);await d.locator('#retry').waitFor({timeout:90000});await d.locator('#retry').click();await lock(d);await d.waitForFunction(()=>document.querySelector('#hp').textContent==='100');console.log('GAME OVER AND RETRY PASS');
 await d.close();
 const m=await pageFor({...devices['iPhone 13']});const mc=await m.context().newCDPSession(m);await load(m);await m.locator('#start').tap();await m.locator('#touch').waitFor({state:'visible'});console.log('PORTRAIT LAYOUT',await layout(m));
 let b=await m.locator('#stick').boundingBox();let x=b.x+b.width/2,y=b.y+b.height/2;
 await touch(mc,'touchStart',[[x,y,1]]);await touch(mc,'touchMove',[[x,y-32,1]]);await wait(m,300);await touch(mc,'touchEnd',[]);assert.equal(await m.locator('#stick i').evaluate(e=>e.style.transform),'');
 b=await m.locator('#lookpad').boundingBox();x=b.x+b.width*.5;y=b.y+b.height*.25;await touch(mc,'touchStart',[[x,y,1]]);await touch(mc,'touchMove',[[x+36,y-10,1]]);await touch(mc,'touchEnd',[]);
 await m.locator('#jump').tap();await m.locator('#fire').tap();await m.waitForFunction(()=>document.querySelector('#charge').textContent!=='12 / 12');await m.locator('#reload').tap();await m.waitForFunction(()=>document.querySelector('#charge').textContent==='12 / 12');console.log('MOBILE INPUT DISPATCH AND CHARGE PASS',await sample(m,60));
 await m.setViewportSize({width:844,height:390});await wait(m,300);console.log('LANDSCAPE LAYOUT',await layout(m));await m.locator('#pauseBtn').tap();await m.locator('#resume').tap();await m.locator('#hud').waitFor({state:'visible'});await m.close();
 const slow=await pageFor({viewport:{width:1280,height:720}});const sc=await slow.context().newCDPSession(slow);await sc.send('Network.enable');await sc.send('Network.setCacheDisabled',{cacheDisabled:true});await sc.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:187500,uploadThroughput:93750});console.log('THROTTLED COLD LOAD MS',await load(slow));await slow.close();
 console.log('BROWSER ERRORS',JSON.stringify(errors));assert.equal(errors.length,0);
}finally{await browser.close();}

