import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_LAYOUTS, getArenaLayout, validateArenaLayout } from '../src/arena-layouts.js';
import { planFor } from '../src/encounters.js';

test('every authored environment has valid geometry and distinct identity', () => {
  assert.ok(ARENA_LAYOUTS.length >= 3);
  assert.equal(new Set(ARENA_LAYOUTS.map(a => a.id)).size, ARENA_LAYOUTS.length);
  for (const layout of ARENA_LAYOUTS) assert.deepEqual(validateArenaLayout(layout), [], layout.id);
});

test('environment lookup wraps consistently through later cycles', () => {
  for (let i = 0; i < ARENA_LAYOUTS.length * 10; i++) {
    assert.equal(getArenaLayout(i).id, ARENA_LAYOUTS[i % ARENA_LAYOUTS.length].id);
  }
  assert.equal(getArenaLayout(-1).id, ARENA_LAYOUTS.at(-1).id);
});

test('later mission plans remain finite and have valid rewards', () => {
  for (const wave of [1, 3, 6, 7, 12, 30, 60, 120]) {
    const p = planFor(wave);
    assert.ok(Number.isFinite(p.bonus) && p.bonus > 0, `wave ${wave} reward`);
    assert.ok(Number.isFinite(p.interval) && p.interval > 0, `wave ${wave} interval`);
    assert.ok(Number.isInteger(p.count) && p.count > 0, `wave ${wave} count`);
  }
});
