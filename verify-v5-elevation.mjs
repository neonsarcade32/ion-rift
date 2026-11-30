import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const browser = await chromium.launch({channel:'msedge',headless:true});
const url = process.env.ION_URL || 'http://127.0.0.1:4176/';
const page = await browser.newPage({viewport:{width:960,height:640}});
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => {
  window.__ION_QA__ = true;
  localStorage.setItem('ion-rift-v1', JSON.stringify({settings:{motion:false,quality:'low',volume:0}}));
});
const snap = () => page.evaluate(() => window.__ion.snapshot());
const wait = ms => page.waitForTimeout(ms);
let hoverSamples = 0, cellSamples = 0, peak = 0;
function observe(s) {
  peak = Math.max(peak,s.pos[1]);
  for (const d of s.drones) {
    assert.ok(Number.isFinite(d.y) && Number.isFinite(d.floor));
    assert.ok(d.y > d.floor, 'hover visual intersects floor');
    assert.ok(Math.abs(d.markerY-d.floor-.04)<.08, 'marker detached from floor');
    hoverSamples++;
  }
  for (const c of s.cells) {
    assert.ok(Number.isFinite(c.visualY) && c.visualY >= 0 && c.visualY < .5, 'ground cell visual height');
    cellSamples++;
  }
}
async function step(keys, ms) {
  for (const key of keys) await page.keyboard.down(key);
  try { await wait(ms); } finally { for (const key of keys) await page.keyboard.up(key); }
  const s = await snap(); observe(s); return s;
}
try {
  await page.goto(url);
  await page.locator('#start').waitFor({timeout:30000});
  await page.locator('#start').click();
  await page.waitForFunction(() => window.__ion.snapshot().state==='playing');
  let s = await snap();
  const lift = s.layout.lifts.find(([x,z]) => x>0 && Math.abs(z-2)<.1);
  assert.ok(lift,'expected cargo lift near starting corridor');
  const platform = s.layout.obstacles.find(o => o.x>lift[0] && Math.abs(o.z-lift[1])<o.d/2);
  assert.ok(platform,'adjacent cargo platform');
  // Keep the initial camera orientation; use ordinary keyboard movement only.
  for (let i=0;i<80 && Math.abs(s.pos[2]-lift[1])>.3;i++) {
    s = await step([s.pos[2]>lift[1]?'w':'s'], Math.min(100,Math.max(30,Math.abs(s.pos[2]-lift[1])*100)));
  }
  assert.ok(Math.abs(s.pos[2]-lift[1])<.5,'aligned with lift corridor');
  for (let i=0;i<120 && !s.liftCooldown;i++) {
    s = await step(['d'],80);
  }
  assert.ok(s.liftCooldown>0,'lift activated by walking');
  for(let i=0;i<100 && (s.pos[0]<platform.x-.4 || !s.grounded);i++) {
    s=await step(s.pos[0]<platform.x-.4?['d']:[],70);
  }
  assert.ok(peak>platform.h+1.7,'lift raised player above deck');
  assert.ok(s.grounded && Math.abs(s.pos[1]-(platform.h+1.7))<.08 && Math.abs(s.pos[0]-platform.x)<platform.w/2 && Math.abs(s.pos[2]-platform.z)<platform.d/2, `player did not land on platform: ${JSON.stringify(s.pos)}`);
  assert.ok(hoverSamples>0,'no hover visuals observed');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({groundedOnPlatform:true,peak,position:s.pos,platformHeight:platform.h,hoverSamples,cellSamples}));
  if(!cellSamples) console.log('LIMITATION: no ground objective cells present in initial sector; no cell height assertion executed.');
} finally {await browser.close();}
