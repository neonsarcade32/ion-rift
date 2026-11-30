import assert from 'node:assert/strict';
import { chromium, devices } from '@playwright/test';
const url = process.env.ION_URL || 'http://127.0.0.1:4176/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const key = 'ion-rift-v1';
const errors = [], failures = [];
async function scenario(name, seed, options, run) {
  const context = await browser.newContext(options);
  try {
    await context.addInitScript(({ key, seed }) => {
      window.__ION_QA__ = true;
      if (!sessionStorage.getItem('v4-test-seeded')) {
        localStorage.setItem(key, seed);
        sessionStorage.setItem('v4-test-seeded', '1');
      }
    }, { key, seed });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    page.on('response', r => { if (r.status() >= 400) errors.push(`${name}: ${r.status()} ${r.url()}`); });
    await page.goto(url);
    await page.locator('#start').waitFor({ timeout: 30000 });
    await run(page);
    console.log('PASS', name);
  } catch (error) { failures.push(name); console.error('FAIL', name, error.message); }
  finally { await context.close(); }
}
const snap = page => page.evaluate(() => window.__ion.snapshot());
const stored = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const desktop = { viewport: { width: 1280, height: 720 } };
try {
  await scenario('malformed JSON recovery and reload', '{broken', desktop, async page => {
    assert.equal((await snap(page)).profile.best, 0);
    await page.locator('#settings').click();
    await page.locator('#vol').fill('0.2');
    assert.equal((await stored(page)).settings.volume, .2);
    await page.reload();
    await page.locator('#settings').click();
    assert.equal(await page.locator('#vol').inputValue(), '0.2');
  });
  const marker = '<span id="unexpected-test-markup">unexpected</span>';
  await scenario('malformed fields and inert markup', JSON.stringify({ best: marker, bestWave: -1, achievements: [marker], settings: { volume: marker, quality: marker }, replay: { version: 1, milestones: [marker] } }), desktop, async page => {
    assert.equal((await snap(page)).profile.best, 0);
    assert.equal(await page.locator('#unexpected-test-markup').count(), 0);
    assert.equal(await page.locator('#panel').getByText(marker, { exact: true }).count(), 0);
    await page.locator('#settings').click();
    assert.equal(await page.locator('#vol').inputValue(), '0.35');
    assert.equal(await page.locator('#quality').inputValue(), 'high');
    assert.equal(await page.locator('#unexpected-test-markup').count(), 0);
  });
  await scenario('legacy migration and persistence', JSON.stringify({ best: 4200, bestWave: 15, clears: 12, shortClears: 3, settings: { volume: .5 } }), desktop, async page => {
    const profile = (await snap(page)).profile;
    assert.equal(profile.endlessBest, 4200);
    assert.equal(profile.replay.sectors, 12);
    assert.equal(profile.replay.quickShifts, 3);
    assert.equal(profile.replay.bestEndless, 0);
    assert.deepEqual(profile.replay.milestones, ['first-shift','field-research','quick-return']);
    assert.match(await page.locator('#replayGoals').innerText(), /3\/6/);
    await page.locator('#settings').click();
    await page.locator('#vol').fill('0.25');
    assert.deepEqual((await stored(page)).replay, profile.replay);
    await page.reload();
    await page.locator('#start').waitFor();
    assert.deepEqual((await snap(page)).profile.replay, profile.replay);
  });
  await scenario('keyboard settings navigation', '{}', desktop, async page => {
    assert.equal(await page.evaluate(() => document.activeElement.id), 'start');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'settings');
    await page.keyboard.press('Enter');
    for (const id of ['vol','music','sens','quality','motion','flash','back']) {
      assert.equal(await page.evaluate(() => document.activeElement.id), id);
      if (id !== 'back') await page.keyboard.press('Tab');
    }
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'start');
  });
  for (const [name, viewport] of [['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]) {
    await scenario(`mobile ${name} controls`, '{}', {...devices['iPhone 13'], viewport, screen:viewport}, async page => {
      await page.locator('#start').tap();
      await page.locator('#touch').waitFor({state:'visible'});
      const progress = page.getByRole('progressbar',{name:'Mission progress'});
      assert.ok(await progress.isVisible());
      assert.ok(Number(await progress.getAttribute('aria-valuenow')) >= 0);
      for (const label of ['Pause game','Recharge gadget','Switch gadget','Jump','Activate energy gadget']) {
        const button = page.getByRole('button',{name:label,exact:true});
        assert.ok(await button.isVisible(), label);
        const b = await button.boundingBox();
        assert.ok(b.x >= 0 && b.y >= 0 && b.x+b.width <= viewport.width+1 && b.y+b.height <= viewport.height+1, `${label} out of viewport`);
        assert.ok(b.width >= 44 && b.height >= 44, `${label} target ${b.width}x${b.height}`);
      }
      await page.getByRole('button',{name:'Pause game'}).tap();
      await page.locator('#settings').tap();
      await page.locator('#back').scrollIntoViewIfNeeded();
      await page.locator('#back').tap();
      assert.ok(await page.locator('#resume').isVisible());
    });
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(failures, []);
} finally { await browser.close(); }
