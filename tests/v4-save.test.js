import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSave } from '../src/save-profile.js';

test('legacy records migrate without discarding existing achievements or preferences', () => {
  const { profile, settings } = normalizeSave({ best: 900, bestWave: 8, clears: 12, achievements: ['First signal'], settings: { volume: .5, motion: false } });
  assert.equal(profile.endlessBest, 900);
  assert.equal(profile.endlessBestWave, 8);
  assert.equal(profile.clears, 12);
  assert.deepEqual(profile.achievements, ['First signal']);
  assert.equal(profile.shortBest, 0);
  assert.equal(profile.shortBestTime, null);
  assert.equal(settings.volume, .5);
  assert.equal(settings.motion, false);
});

test('explicit zero records and independent mode records are preserved', () => {
  const { profile } = normalizeSave({ best: 500, bestWave: 9, endlessBest: 0, endlessBestWave: 0, shortBest: 500, shortClears: 2, shortBestTime: 32.5 });
  assert.equal(profile.endlessBest, 0);
  assert.equal(profile.endlessBestWave, 0);
  assert.equal(profile.shortBest, 500);
  assert.equal(profile.shortClears, 2);
  assert.equal(profile.shortBestTime, 32.5);
});

test('malformed storage values cannot corrupt numeric records or settings', () => {
  for (const input of [null, [], 'bad', 42]) {
    const { profile, settings } = normalizeSave(input, false);
    assert.equal(profile.best, 0);
    assert.deepEqual(profile.achievements, []);
    assert.equal(settings.motion, false);
  }
  const { profile, settings } = normalizeSave({ best: -1, bestWave: '7', shortBestTime: Infinity, achievements: ['A', 'A', 2, '', null], settings: { volume: 9, sensitivity: -1, quality: 'bad', music: 'true' } });
  assert.equal(profile.best, 0);
  assert.equal(profile.bestWave, 0);
  assert.equal(profile.shortBestTime, null);
  assert.deepEqual(profile.achievements, ['A']);
  assert.equal(settings.volume, 1);
  assert.equal(settings.sensitivity, .3);
  assert.equal(settings.quality, 'high');
  assert.equal(settings.music, false);
});
