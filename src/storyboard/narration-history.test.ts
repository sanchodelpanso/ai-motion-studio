import test from 'node:test';
import assert from 'node:assert/strict';
import { compareLines, compareWords, narrationVersions, putBackLine } from './narration-history.ts';
import type { NarrationItem, RevisionLog, StoryScene } from './types.ts';

const v1: NarrationItem[] = [{ id: 'pa', say: 'One free model shook a chip maker.' }, { id: 'pb', say: 'Its name comes later.' }, { id: 'pc', say: 'The clue is in what it sells.' }];
const v2: NarrationItem[] = [{ id: 'pa', say: 'One free model shook the biggest chip maker.' }, { id: 'pc', say: 'The clue is in what it sells.' }, { id: 'pd', say: 'Watch the chip.' }];
const log: RevisionLog = {
  board: 'b',
  revisions: [
    { n: 0, parent: null, at: 1, author: 'plan', scenes: [], changes: [], plan: [{ id: 's', narration: v1 } as StoryScene] },
    { n: 1, parent: 0, at: 2, author: 'creator', scenes: ['other'], changes: [{ scene: 'other', field: 'narration', before: [], after: [] }] },
    { n: 2, parent: 1, at: 3, author: 'creator', note: 'tighter', scenes: ['s'], changes: [{ scene: 's', field: 'narration', before: v1, after: v2 }] },
  ],
};

test('versions: the plan as written, then each revision that changed the scene, ending on the narration now', () => {
  const vs = narrationVersions(log, 's', v2);
  assert.deepEqual(vs.map(v => v.n), [0, 2]);
  assert.equal(vs[1].note, 'tighter');
  // A save made around the log still shows as the last version.
  const edited = [...v2, { id: 'pe', say: 'More.' }];
  assert.deepEqual(narrationVersions(log, 's', edited).map(v => v.n), [0, 2, -1]);
});

test('lines: matched by id, a removed line standing where it was', () => {
  assert.deepEqual(compareLines(v1, v2).map(r => [r.kind, r.id]), [['changed', 'pa'], ['removed', 'pb'], ['same', 'pc'], ['added', 'pd']]);
});

test('words: what a change took out and put in', () => {
  const w = compareWords('shook a chip maker.', 'shook the biggest chip maker.');
  assert.deepEqual(w.before.filter(p => p.kind === 'gone').map(p => p.text.trim()), ['a']);
  assert.equal(w.after.filter(p => p.kind === 'new').map(p => p.text).join(''), 'the biggest ');
});

test('put back: a changed line takes its old words, a removed one returns after the line it followed', () => {
  assert.equal((putBackLine(v2, v1, 'pa')![0] as { say: string }).say, 'One free model shook a chip maker.');
  assert.deepEqual(putBackLine(v2, v1, 'pb')!.map(n => n.id), ['pa', 'pb', 'pc', 'pd']);
  assert.equal(putBackLine(v2, v1, 'pc'), null);
  // A line from before parts had ids gets one when it comes back.
  const back = putBackLine(v2, [{ id: 'old0', say: 'Old words.' }], 'old0')!;
  assert.match(back[0].id, /^p[a-z0-9]+$/);
});
