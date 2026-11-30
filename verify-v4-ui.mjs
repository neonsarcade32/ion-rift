import assert from 'node:assert/strict';
import { chromium, devices } from '@playwright/test';

const url = process.env.ION_URL || 'http://127.0.0.1:4176/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
const snapshot = page => page.evaluate(() => window.__ion.snapshot());

async function open(options) {
  const page = await browser.newPage(options);
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.addInitScript(() => {
    window.__ION_QA__ = true;
    window.audioProbe = { starts: 0, running: 0 };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.audioProbe.starts++;
      if (this.context.state === 'running') window.audioProbe.running++;
      return start.apply(this, args);
    };
    if (!localStorage.getItem('ion-rift-v1')) {
      localStorage.setItem('ion-rift-v1', JSON.stringify({ best: 1234, bestWave: 7, clears: 8, achievements: ['First signal'], settings: { volume: .5, motion: false } }));
    }
  });
  await page.goto(url);
  await page.locator('#start').waitFor({ timeout: 30000 });
  return page;
}

try {
  const desktop = await open({ viewport: { width: 1280, height: 720 } });
  const old = (await snapshot(desktop)).profile;
  assert.equal(old.best, 1234);
  assert.equal(old.endlessBest, 1234);
  assert.equal(old.endlessBestWave, 7);
  assert.equal(await desktop.evaluate(() => window.audioProbe.starts), 0);
  await desktop.locator('#settings').click();
  assert.ok(await desktop.getByRole('slider', { name: /sound volume/i }).isVisible());
  assert.ok(await desktop.getByRole('checkbox', { name: /ambient music/i }).isVisible());
  await desktop.locator('#music').check();
  await desktop.locator('#back').click();
  await desktop.locator('#shortRun').click();
  await desktop.waitForFunction(() => window.__ion.snapshot().state === 'playing');
  await desktop.waitForFunction(() => window.audioProbe.running > 0);
  assert.equal((await snapshot(desktop)).runMode, 'short');
  await desktop.keyboard.press('Escape');
  await desktop.locator('#settings').click();
  await desktop.locator('#vol').fill('0');
  await desktop.locator('#back').click();
  await desktop.locator('#resume').click();
  const count = await desktop.evaluate(() => window.audioProbe.starts);
  await desktop.waitForTimeout(1000);
  assert.equal(await desktop.evaluate(() => window.audioProbe.starts), count);
  await desktop.keyboard.press('Escape');
  await desktop.locator('#menu').click();
  await desktop.reload();
  await desktop.locator('#start').waitFor();
  const restored = (await snapshot(desktop)).profile;
  assert.equal(restored.endlessBest, old.endlessBest);
  assert.equal(restored.endlessBestWave, old.endlessBestWave);
  await desktop.locator('#settings').click();
  assert.equal(await desktop.locator('#vol').inputValue(), '0');
  assert.equal(await desktop.locator('#music').isChecked(), true);
  await desktop.close();

  const mobile = await open({ ...devices['iPhone 13'] });
  await mobile.locator('#start').tap();
  await mobile.locator('#touch').waitFor({ state: 'visible' });
  assert.ok(await mobile.getByRole('button', { name: /recharge gadget/i }).isVisible());
  assert.ok(await mobile.getByRole('button', { name: /switch gadget/i }).isVisible());
  assert.ok(await mobile.getByRole('progressbar').isVisible());
  assert.equal((await snapshot(mobile)).runMode, 'endless');
  await mobile.locator('#pauseBtn').tap();
  assert.ok(await mobile.locator('#resume').isVisible());
  await mobile.locator('#menu').tap();
  await mobile.locator('#shortRun').tap();
  assert.equal((await snapshot(mobile)).runMode, 'short');
  await mobile.close();
  assert.deepEqual(errors, []);
  console.log('Legacy save, mode entry, accessible settings, audio scheduling/mute, reload and mobile navigation PASS');
} finally {
  await browser.close();
}
