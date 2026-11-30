import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
const url='http://127.0.0.1:4176/';
async function open(options){const p=await browser.newPage(options);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});return p;}
const snap=p=>p.evaluate(()=>window.__ion.snapshot());
try{
 const p=await open({viewport:{width:1280,height:720}});
 await p.addInitScript(()=>{window.audioAudit={starts:0,running:0};const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.audioAudit.starts++;if(this.context.state==='running')window.audioAudit.running++;return start.apply(this,args)};if(!localStorage.getItem('ion-rift-v1'))localStorage.setItem('ion-rift-v1',JSON.stringify({best:1234,bestWave:5,clears:5,achievements:['First signal'],settings:{volume:.5,motion:false}}));});
 await p.goto(url);await p.locator('#start').waitFor();assert.equal((await snap(p)).profile.best,1234);assert.equal(await p.evaluate(()=>window.audioAudit.starts),0);
 await p.locator('#settings').click();await p.locator('#music').check();await p.locator('#back').click();await p.locator('#start').click();await p.waitForFunction(()=>!!document.pointerLockElement);await p.waitForFunction(()=>window.audioAudit.running>0);console.log('AUDIO START AND LEGACY SAVE PASS');
 const a=await snap(p);await p.keyboard.down('w');await p.waitForTimeout(400);await p.keyboard.up('w');const b=await snap(p);assert.ok(Math.hypot(a.pos[0]-b.pos[0],a.pos[2]-b.pos[2])>.5);await p.mouse.move(700,350);await p.waitForTimeout(100);assert.notEqual((await snap(p)).yaw,b.yaw);console.log('DESKTOP MOVEMENT AND LOOK PASS');
 for(const [key,name] of [['2','ARC'],['3','NOVA'],['1','PULSE']]){await p.keyboard.press(key);await p.waitForFunction(n=>document.querySelector('#toolname').textContent===n,name);}console.log('GADGET SWITCH UI PASS');
 await p.keyboard.press('Escape');await p.locator('#settings').click();await p.locator('#vol').fill('0');await p.locator('#back').click();await p.locator('#resume').click();await p.waitForTimeout(200);const before=await p.evaluate(()=>window.audioAudit.starts);await p.waitForTimeout(900);assert.equal(await p.evaluate(()=>window.audioAudit.starts),before);console.log('MUTE WITH MUSIC ENABLED PASS');
 await p.keyboard.press('Escape');await p.locator('#menu').click();await p.reload();await p.locator('#settings').click();assert.equal(await p.locator('#vol').inputValue(),'0');assert.equal(await p.locator('#music').isChecked(),true);assert.equal((await snap(p)).profile.best,1234);console.log('SETTINGS RELOAD PASS');await p.close();
 const m=await open({...devices['iPhone 13']});await m.goto(url);await m.locator('#start').tap();await m.locator('#touch').waitFor({state:'visible'});const c=await m.context().newCDPSession(m);async function touch(type,points){await c.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});}
 const s=await snap(m);let r=await m.locator('#stick').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;await touch('touchStart',[[x,y,1]]);await touch('touchMove',[[x,y-32,1]]);await m.waitForTimeout(450);await touch('touchEnd',[]);const t=await snap(m);assert.ok(t.pos[2]<s.pos[2]-.2);r=await m.locator('#lookpad').boundingBox();x=r.x+r.width*.5;y=r.y+r.height*.3;await touch('touchStart',[[x,y,1]]);await touch('touchMove',[[x+40,y-8,1]]);await touch('touchEnd',[]);assert.notEqual((await snap(m)).yaw,t.yaw);await m.locator('#jump').tap();await m.waitForTimeout(150);assert.ok((await snap(m)).pos[1]>1.7);await m.locator('#pauseBtn').tap();await m.locator('#resume').tap();console.log('MOBILE MOVE LOOK JUMP PAUSE PASS');await m.close();
 console.log('ERRORS',JSON.stringify(errors));assert.deepEqual(errors,[]);
}finally{await browser.close();}
