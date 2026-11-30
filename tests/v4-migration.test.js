import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateReplay, completeReplaySector } from '../src/replay-progression.js';

test('legacy completion counts migrate without guessing completed Endless sectors', () => {
  const legacy={clears:15,shortClears:3,bestWave:99,endlessBestWave:99};
  const replay=migrateReplay(undefined,legacy);
  assert.equal(replay.sectors,15);
  assert.equal(replay.quickShifts,3);
  assert.equal(replay.bestEndless,0);
  assert.deepEqual(replay.milestones,['first-shift','field-research','quick-return']);
  const next=completeReplaySector(replay,{mode:'endless',wave:1,mission:{variant:'standard'}}).replay;
  assert.equal(next.sectors,16);
  assert.deepEqual(migrateReplay(JSON.parse(JSON.stringify(next)),legacy),next);
});
