import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
async function prepare(options){
 const p=await browser.newPage(options);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await p.goto('http://127.0.0.1:4176/');await p.locator('#start').waitFor({timeout:30000});return p;
}
const snap=p=>p.evaluate(()=>window.__ion.snapshot());
try{
 const p=await prepare({viewport:{width:1280,height:720}});
 assert.equal((await snap(p)).models.length,10);
 await p.screenshot({path:'screens-art-menu.png'});
 await p.locator('#settings').click();await p.locator('#quality').selectOption('low');await p.locator('#back').click();
 assert.equal((await snap(p)).stationVisible,false);
 await p.locator('#settings').click();await p.locator('#quality').selectOption('high');await p.locator('#back').click();
 assert.equal((await snap(p)).stationVisible,true);
 await p.locator('#start').click();await p.waitForTimeout(700);
 const gpu=await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');if(!gl)return 'unavailable';const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);});
 const frames=await p.evaluate(()=>new Promise(resolve=>{let t=performance.now(),n=0;function next(now){if(++n>=30)resolve(Math.round(n*1000/(now-t)));else requestAnimationFrame(next)}requestAnimationFrame(next)}));
 const stats=await snap(p);assert.equal(stats.scannerScale,.84);console.log('DESKTOP',JSON.stringify({gpu,fps:frames,render:stats.renderInfo,scale:stats.scannerScale}));await p.close();
 const mobile=await prepare({...devices['iPhone 13']});await mobile.locator('#start').tap();await mobile.waitForTimeout(250);
 assert.equal((await snap(mobile)).scannerScale,.63);assert.ok(await mobile.locator('#touch').isVisible());
 await mobile.setViewportSize({width:844,height:390});await mobile.waitForTimeout(300);await mobile.screenshot({path:'screens-art-landscape.png'});
 assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const overlap=await mobile.evaluate(()=>{const a=document.querySelector('#stick').getBoundingClientRect(),b=document.querySelector('.touchbuttons').getBoundingClientRect(),h=document.querySelector('.bottom').getBoundingClientRect();return {joystick:a.bottom>h.top,buttons:b.bottom>h.top}});assert.deepEqual(overlap,{joystick:false,buttons:false});
 console.log('MOBILE SCANNER SCALE, LANDSCAPE AND TOUCH PASS');await mobile.close();
 console.log('BROWSER ERRORS',JSON.stringify(errors));assert.equal(errors.length,0);
}finally{await browser.close();}

