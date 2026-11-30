import test from 'node:test';
import assert from 'node:assert/strict';
import { createMission, advanceMission, canCollectCell, missionComplete, planFor } from '../src/encounters.js';
import { completeReplaySector, normalizeReplay, replaySummary } from '../src/replay-progression.js';
import { normalizeSave } from '../src/save-profile.js';
import { ARENA_LAYOUTS, ARENA_BOUNDS } from '../src/arena-layouts.js';

test('ordered recovery permits only the next numbered cell', () => {
  const mission = createMission(7);
  assert.equal(mission.variant, 'sequence');
  for (let i = 0; i < mission.cells; i++) {
    for (let j = 0; j < mission.cells; j++) assert.equal(canCollectCell(mission, j), i === j);
    advanceMission(mission, .1, { cells: 1 });
  }
  assert.equal(missionComplete(mission, 0), true);
  assert.equal(missionComplete(mission, 1), false);
  assert.equal(canCollectCell(mission, mission.cells - 1), false);
  assert.equal(canCollectCell(createMission(2), 2), true);
  assert.equal(canCollectCell(createMission(3), 0), false);
});

test('alignment resets on interruption while ordinary charge accumulates', () => {
  const streak = createMission(8), ordinary = createMission(3);
  for (const mission of [streak, ordinary]) {
    advanceMission(mission, 2, { inZone: true });
    advanceMission(mission, 1, { inZone: false });
  }
  assert.equal(streak.done, 0);
  assert.equal(ordinary.done, 2);
  advanceMission(streak, streak.seconds, { inZone: true });
  advanceMission(streak, 1, { inZone: false });
  assert.equal(streak.done, streak.seconds);
  assert.equal(missionComplete(streak, 0), true);
});

test('later routes vary across cycles and fit every environment', () => {
  const first = Array.from({ length: 6 }, (_, i) => planFor(i + 7));
  const second = Array.from({ length: 6 }, (_, i) => planFor(i + 13));
  assert.notDeepEqual(first.map(p => p.name), second.map(p => p.name));
  assert.deepEqual(new Set(first.map(p => p.variant)), new Set(['sequence', 'streak', 'standard']));
  for (let wave = 7; wave <= 120; wave++) {
    const p = planFor(wave);
    if (p.kind === 'relay') for (const arena of ARENA_LAYOUTS) assert.ok(p.cells <= arena.cellAnchors.length);
  }
});

test('replay milestones survive serialized saves and are awarded only once', () => {
  let replay;
  const earned = [];
  function finish(mode, wave, variant = 'standard') {
    const result = completeReplaySector(replay, { mode, wave, mission: { variant } });
    earned.push(...result.earned.map(g => g.id));
    replay = normalizeReplay(normalizeSave(JSON.parse(JSON.stringify({ replay: result.replay }))).profile.replay);
  }
  for (let i = 1; i <= 12; i++) finish('endless', i, i <= 5 ? 'sequence' : i <= 10 ? 'streak' : 'standard');
  for (let run = 0; run < 3; run++) for (let wave = 1; wave <= 3; wave++) finish('short', wave);
  assert.equal(replay.sectors, 21);
  assert.equal(replay.bestEndless, 12);
  assert.equal(replay.quickShifts, 3);
  assert.equal(replay.routes, 5);
  assert.equal(replay.alignments, 5);
  assert.equal(new Set(earned).size, 6);
  assert.equal(earned.length, 6);
  assert.equal(replaySummary(replay).next, null);
  finish('endless', 1, 'sequence');
  assert.equal(earned.length, 6);
  assert.equal(replay.bestEndless, 12);
  assert.deepEqual(completeReplaySector(replay, { mode: 'short', wave: 4, mission: {} }).replay, replay);
});

test('every arena anchor has a connected ground route from spawn', () => {
  // Conservative integer grid with extra clearance around geometry; no jumping assumed.
  for (const arena of ARENA_LAYOUTS) {
    const passable = (x, z) => Math.abs(x) <= ARENA_BOUNDS.x - 1 && Math.abs(z) <= ARENA_BOUNDS.z - 1 && !arena.obstacles.some(o => Math.abs(x-o.x) <= o.w/2 + 1 && Math.abs(z-o.z) <= o.d/2 + 1);
    const key = (x, z) => `${x},${z}`;
    const [sx, sz] = arena.start.map(Math.round);
    assert.ok(passable(sx, sz), `${arena.id}: spawn`);
    const queue = [[sx, sz]], visited = new Set([key(sx, sz)]);
    for (let i = 0; i < queue.length; i++) {
      const [x, z] = queue[i];
      for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const a = x+dx, b = z+dz, k = key(a,b);
        if (passable(a,b) && !visited.has(k)) { visited.add(k); queue.push([a,b]); }
      }
    }
    for (const anchor of [arena.relay, ...arena.cellAnchors, ...arena.lifts]) assert.ok(visited.has(key(...anchor.map(Math.round))), `${arena.id}: unreachable ${anchor}`);
  }
});
