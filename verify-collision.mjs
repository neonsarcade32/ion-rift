import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:650},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4176/');await page.locator('#settings').click();assert.equal(await page.locator('#motion').isChecked(),false);await page.locator('#quality').selectOption('low');await page.locator('#vol').fill('0');await page.locator('#back').click();console.log('REDUCED MOTION DEFAULT PASS');
 await page.locator('#start').click();await page.waitForTimeout(300);const snap=()=>page.evaluate(()=>window.__ion.snapshot());
 await page.keyboard.down('w');await page.waitForTimeout(5500);await page.keyboard.up('w');let s=await snap();assert.equal(s.state,'playing');assert.ok(s.pos[2]>=-18.56&&s.pos[2]<-17.5,JSON.stringify(s.pos));console.log('OBSTACLE COLLISION PASS',s.pos);
 await page.keyboard.down('d');await page.waitForTimeout(5600);await page.keyboard.up('d');s=await snap();assert.ok(s.pos[0]<=34.06,JSON.stringify(s.pos));assert.ok(s.pos[0]>32,JSON.stringify(s.pos));console.log('ARENA BOUNDARY PASS',s.pos);
 await page.keyboard.down('d');await page.waitForTimeout(400);await page.keyboard.up('d');const b=await snap();assert.ok(Math.abs(b.pos[0]-s.pos[0])<.4);console.log('BOUNDARY REPEATED INPUT PASS');
 await page.keyboard.press('Escape');await page.locator('#resume').waitFor();console.log('ERRORS',JSON.stringify(errors));assert.equal(errors.length,0);
}finally{await browser.close();}
