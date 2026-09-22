import { test } from 'node:test';
import assert from 'node:assert/strict';
import { address, createProject, duration, sample, sceneStart, validateProject } from './model.ts';

test('timeline has exact boundaries and clamps seeks', () => {
  const p = createProject();
  assert.equal(duration(p), 63);
  assert.equal(sample(p, 9.999).id, 'lockers');
  assert.equal(sample(p, 10).id, 'indices');
  assert.equal(sample(p, -100).time, 0);
  assert.equal(sample(p, 100).progress, 1);
  assert.equal(sample(p, NaN).time, 0);
  p.scenes[0].duration = 15;
  assert.equal(duration(p), 68);
  assert.equal(sceneStart(p, 1), 15);
});

test('addresses and direct reads follow the configured model', () => {
  const p = createProject();
  assert.equal(address(p, 2), 1008);
  const read = sample(p, sceneStart(p, 3) + 7);
  assert.equal(read.target, 42);
  assert.equal(read.resultVisible, true);
  assert.deepEqual(read.values, p.values);
});

test('search visits the first match and counts actual comparisons', () => {
  const p = createProject();
  const start = sceneStart(p, 4);
  assert.equal(sample(p, start).comparisons, 0);
  assert.equal(sample(p, start + 3).comparisons, 1);
  assert.equal(sample(p, start + 11).comparisons, 3);
  assert.equal(sample(p, start + 11).found, true);
  p.values = [42, 7, 42, 11, 26];
  const frame = sample(p, start + 11);
  assert.equal(frame.comparisons, 1);
  assert.equal(frame.activeIndex, 0);
  assert.equal(frame.matchIndex, 0);
});

test('writing changes only the selected value and seeking restores it', () => {
  const p = createProject();
  const start = sceneStart(p, 5);
  assert.deepEqual(sample(p, start + 9).values, [18, 7, 99, 11, 26]);
  assert.deepEqual(sample(p, start + 1).values, [18, 7, 42, 11, 26]);
  assert.deepEqual(p.values, [18, 7, 42, 11, 26]);
  p.focusIndex = 0;
  p.replacement = -1;
  assert.deepEqual(sample(p, start + 9).values, [-1, 7, 42, 11, 26]);
});

test('project import validates ranges and preserves only the public schema', () => {
  const p = createProject();
  assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p))), p);
  for (const invalid of [null, {}, { ...p, values: [1, 2] }, { ...p, focusIndex: 5 },
    { ...p, values: [1, 2, 1.5] }, { ...p, baseAddress: 1001 }, { ...p, replacement: Infinity },
    { ...p, version: 2 }, { ...p, scenes: p.scenes.slice(1) },
    { ...p, scenes: p.scenes.map(s => ({ ...s, duration: NaN })) },
    { ...p, scenes: p.scenes.map(s => ({ ...s, note: 'x'.repeat(1201) })) }]) {
    assert.throws(() => validateProject(invalid));
  }
  assert.deepEqual(validateProject({ ...p, untrustedField: 'ignored' }), p);
});
