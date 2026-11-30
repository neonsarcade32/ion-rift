import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
async function measure(page,label){
 await page.addInitScript(()=>{window.__ION_QA__=true;});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
 const start=Date.now();const response=await page.goto(url);assert.equal(response.status(),200);await page.locator('#start').waitFor();const load=Date.now()-start;
 await page.locator('#start').click();await page.waitForTimeout(500);
 const timing=await page.evaluate(()=>new Promise(resolve=>{const t=[];let last=performance.now();function f(now){t.push(now-last);last=now;if(t.length<120)requestAnimationFrame(f);else{const sorted=[...t].sort((a,b)=>a-b);resolve({fps:Math.round(1000/(t.reduce((a,b)=>a+b,0)/t.length)),p95:Math.round(sorted[113])});}}requestAnimationFrame(f);}));
 const layout=await page.evaluate(()=>({w:innerWidth,h:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,canvas:!!document.querySelector('canvas')}));
 console.log(label,JSON.stringify({loadMs:load,...timing,...layout}));assert.ok(!layout.overflow&&layout.canvas);
 await page.screenshot({path:'screens-v3-quality-'+label+'.png'});
 return page;
}
try{
 for(const [w,h] of [[1366,768],[1920,1080]]){const p=await browser.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errors.push(e.message));await measure(p,w+'x'+h);await p.close();}
 const p=await browser.newPage({...devices['iPhone 13']});p.on('pageerror',e=>errors.push(e.message));await measure(p,'mobile');assert.ok(await p.locator('#touch').isVisible());
 const snap=()=>p.evaluate(()=>window.__ion.snapshot());let a=await snap();
 const cdp=await p.context().newCDPSession(p);
 const b=await p.locator('#stick').boundingBox();const x=b.x+b.width/2,y=b.y+b.height/2;
 async function event(type,pts){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id])=>({x,y,id}))});}
 await event('touchStart',[[x,y,1]]);await event('touchMove',[[x,y-38,1]]);await p.waitForTimeout(550);await event('touchEnd',[]);let next=await snap();assert.ok(next.pos[2]<a.pos[2]-.2);console.log('TOUCH JOYSTICK PASS');
 const pad=await p.locator('#lookpad').boundingBox();const px=pad.x+pad.width*.4,py=pad.y+pad.height*.25;
 await event('touchStart',[[px,py,1]]);await event('touchMove',[[px+45,py-12,1]]);await event('touchEnd',[]);await p.waitForTimeout(150);assert.notEqual((await snap()).yaw,next.yaw);console.log('TOUCH AIM PASS');
 await p.locator('#jump').tap();await p.waitForTimeout(200);assert.ok((await snap()).pos[1]>1.7);console.log('TOUCH JUMP PASS');
 await p.locator('#fire').tap();await p.waitForTimeout(200);assert.ok((await snap()).charge<12);await p.locator('#reload').tap();await p.waitForTimeout(1600);assert.equal((await snap()).charge,12);console.log('TOUCH PULSE/RECHARGE PASS');
 await p.locator('#pauseBtn').tap();await p.locator('#resume').waitFor();await p.locator('#resume').tap();assert.equal((await snap()).state,'playing');console.log('TOUCH PAUSE PASS');
 await p.close();console.log('PAGE ERRORS',JSON.stringify(errors));assert.equal(errors.length,0);
}finally{await browser.close();}
