import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1024,height:640}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const snap=()=>page.evaluate(()=>window.__ion.snapshot());
 await page.goto('http://127.0.0.1:4176/');await page.locator('#settings').click();await page.locator('#vol').fill('0');await page.locator('#quality').selectOption('low');await page.locator('#motion').uncheck();await page.locator('#back').click();await page.reload();await page.locator('#settings').click();assert.equal(await page.locator('#vol').inputValue(),'0');assert.equal(await page.locator('#quality').inputValue(),'low');assert.equal(await page.locator('#motion').isChecked(),false);await page.locator('#back').click();console.log('SETTINGS PERSISTENCE PASS');
 await page.locator('#start').click();await page.waitForTimeout(400);let a=await snap();await page.mouse.move(600,320);await page.waitForTimeout(150);let b=await snap();assert.notEqual(a.yaw,b.yaw,'physical mouse movement did not change view');console.log('MOUSE LOOK PASS');
 await page.keyboard.down('Shift');await page.keyboard.down('w');await page.waitForTimeout(400);await page.keyboard.up('w');await page.keyboard.up('Shift');assert.ok(Math.hypot((await snap()).pos[0]-b.pos[0],(await snap()).pos[2]-b.pos[2])>.5);console.log('SPRINT INPUT PASS');
 await page.waitForFunction(()=>window.__ion.snapshot().shield<100,{},{timeout:60000});console.log('SHIELD DAMAGE PASS',(await snap()).shield);await page.locator('#retry').waitFor({timeout:90000});assert.equal((await snap()).state,'over');console.log('GAME OVER PASS');await page.locator('#retry').click();await page.waitForTimeout(250);assert.equal((await snap()).shield,100);assert.equal((await snap()).wave,1);console.log('GAME OVER RESTART PASS');console.log('ERRORS',JSON.stringify(errors));assert.equal(errors.length,0);
}finally{await browser.close();}
