import test from 'node:test';
import assert from 'node:assert/strict';
import { createArcadeAudio } from '../src/arcade-audio.js';

test('explicit unlock, exploration scheduling, bounded voices and ambient cleanup', async () => {
  const original = globalThis.AudioContext;
  const originalInterval = globalThis.setInterval;
  const originalClear = globalThis.clearInterval;
  const oscillators = [], timers = new Map();
  let contexts = 0, closed = 0, nextTimer = 0, instance, resumes = 0;
  const param = () => ({
    value: 0, setValueAtTime(value) { this.value = value; }, exponentialRampToValueAtTime() {},
    setTargetAtTime(value) { this.value = value; }
  });
  const node = () => ({ connect() {}, disconnect() { this.disconnected = true; } });
  globalThis.AudioContext = class {
    constructor() { contexts++; instance = this; }
    state = 'suspended';
    currentTime = 10;
    destination = {};
    async resume() { resumes++; this.state = 'running'; }
    async close() { this.state = 'closed'; closed++; }
    createGain() { return { ...node(), gain: param() }; }
    createStereoPanner() { return { ...node(), pan: param() }; }
    createOscillator() {
      const osc = { ...node(), frequency: param(), start(t) { this.startAt = t; },
        stop(t) { this.stopAt = t; if (t === undefined) this.cancelled = true; } };
      oscillators.push(osc);
      return osc;
    }
  };
  globalThis.setInterval = callback => { timers.set(++nextTimer, callback); return nextTimer; };
  globalThis.clearInterval = id => timers.delete(id);
  const audio = createArcadeAudio({ music: true });
  try {
    audio.play('routeBeacon');
    audio.setMusic(true);
    assert.equal(contexts, 0);
    assert.equal(timers.size, 0);
    assert.equal(await audio.unlock(), true);
    assert.equal(timers.size, 1);
    assert.equal(oscillators.length, 4);
    assert.ok(oscillators[0].stopAt > 15);
    const ambient = oscillators.slice();
    for (const tick of timers.values()) tick();
    assert.equal(oscillators.length, 5);
    audio.setMusic(false);
    assert.equal(timers.size, 0);
    assert.ok(ambient.every(osc => osc.cancelled && osc.disconnected));
    const before = oscillators.length;
    audio.play('route-beacon', { pan: .4 });
    audio.play('puzzleSuccess');
    audio.play('puzzleInvalid');
    audio.play('restorationComplete');
    assert.equal(oscillators.length - before, 12);
    assert.equal(oscillators[before].startAt, 10);
    assert.equal(oscillators[before + 1].startAt, 10.14);
    oscillators[before].onended();
    assert.ok(oscillators[before].disconnected);
    for (let i = 0; i < 100; i++) audio.play('routeBeacon');
    assert.equal(oscillators.filter(osc => !osc.disconnected).length, 48);
    audio.setVolume(0);
    const mutedCount = oscillators.length;
    audio.play('puzzleSuccess');
    audio.setMusic(true);
    assert.equal(oscillators.length, mutedCount);
    assert.equal(timers.size, 0);
    assert.ok(oscillators.every(osc => osc.disconnected));
    audio.setVolume(.4);
    assert.equal(timers.size, 1);
    assert.equal(oscillators.length, mutedCount + 4);
    audio.setVolume(.5);
    assert.equal(oscillators.length, mutedCount + 4);
    audio.setSector('cargo');
    for (const tick of timers.values()) tick();
    assert.equal(oscillators[mutedCount + 4].frequency.value, 65.41);
    audio.setMusic(false);
    const steps = oscillators.length;
    audio.play('footstep');
    audio.play('footstep');
    assert.equal(oscillators.length, steps + 2);
    instance.currentTime += .25;
    audio.play('footstep');
    audio.play('lift');
    audio.play('terminal');
    assert.equal(oscillators.length, steps + 8);
    instance.state = 'suspended';
    audio.play('terminal');
    assert.equal(oscillators.length, steps + 8);
    await Promise.all([audio.unlock(), audio.unlock()]);
    assert.equal(resumes, 2);
    audio.play('terminal');
    assert.equal(oscillators.length, steps + 10);
    audio.dispose();
    audio.dispose();
    assert.equal(timers.size, 0);
    assert.equal(closed, 1);
    assert.equal(await audio.unlock(), false);
  } finally {
    audio.dispose();
    globalThis.AudioContext = original;
    globalThis.setInterval = originalInterval;
    globalThis.clearInterval = originalClear;
  }
});
