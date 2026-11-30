import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
const url=process.env.ION_URL||'http://127.0.0.1:4176/';
const errors=[];
async function pageFor(options={}){const p=await browser.newPage(options);p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});await p.addInitScript(()=>{window.__ION_QA__=true;});await p.goto(url);await p.locator('#start').waitFor({timeout:30000});return p;}
const snapshot=p=>p.evaluate(()=>window.__ion.snapshot());
try {
 const p=await pageFor({viewport:{width:1280,height:720}});
 await p.locator('#settings').click();await p.locator('#motion').uncheck();await p.locator('#vol').fill('0.5');await p.locator('#back').click();
 await p.locator('#shortRun').click();await p.waitForFunction(()=>window.__ion.snapshot().runMode==='short');assert.equal((await snapshot(p)).arena,'cargo');
 await p.waitForFunction(()=>window.__ion.snapshot().drones.some(d=>d.animation==='warning'),{},{timeout:40000});
 console.log('WARNING ANIMATION PASS');
 await p.waitForFunction(()=>Number(document.querySelector('#hp').textContent)<100&&Number(document.querySelector('#hurt').style.opacity)>0&&document.querySelector('#damageReadout').textContent.includes('SHIELD'),{},{timeout:15000});
 const damage=await p.evaluate(()=>({hp:document.querySelector('#hp').textContent,text:document.querySelector('#damageReadout').textContent,red:document.querySelector('#hurt').style.opacity,direction:document.querySelector('#damageDirection').style.opacity}));
 assert.ok(Number(damage.direction)>0);console.log('RED DAMAGE WITH REDUCED MOTION',damage);await p.screenshot({path:'screens-v3-damage.png'});
 await p.keyboard.press('Escape');await p.locator('#settings').click();await p.locator('#flash').uncheck();await p.locator('#back').click();await p.locator('#restart').click();
 await p.waitForFunction(()=>Number(document.querySelector('#hp').textContent)<100&&Number(document.querySelector('#damageDirection').style.opacity)>0,{},{timeout:45000});
 assert.equal(await p.locator('#hurt').evaluate(e=>e.style.opacity),'0');console.log('NO FLASH ACCESSIBILITY PASS');
 await p.keyboard.press('Escape');await p.locator('#menu').click();await p.locator('#start').click();assert.equal((await snapshot(p)).runMode,'endless');await p.keyboard.press('Escape');await p.locator('#menu').click();await p.close();
 const m=await pageFor({...devices['iPhone 13']});await m.locator('#shortRun').tap();await m.locator('#touch').waitFor({state:'visible'});await m.locator('#fire').tap();await m.waitForFunction(()=>window.__ion.snapshot().charge<12);await m.locator('#pauseBtn').tap();await m.locator('#resume').tap();console.log('MOBILE QUICK SHIFT AND CONTROLS PASS');await m.close();
 assert.deepEqual(errors,[]);console.log('BROWSER ERRORS',errors);
}finally{await browser.close();}
