import test from 'node:test';
import assert from 'node:assert/strict';
import { sentencesOut } from '../tools/remove-sentences.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

const doc = {
  id: 'board',
  scenes: [{
    id: 'a', title: 'A scene', start: 0, end: 9,
    narration: [{ id: 'pa', say: 'One.' }, { id: 'pb', say: 'Two.' }, { id: 'pw', pause: 'a beat', seconds: 1 }, { id: 'pc', say: 'Three.' }],
    beats: [[0.5, 'first', { part: 'pa' }], [3, 'second', { part: 'pb', at: 'end' }], [7, 'third', { part: 'pc', at: 'end' }]],
    type: [[3.2, 'TWO', { part: 'pb' }]],
  }],
} as unknown as StoryboardDoc;

test('a sentence taken out leaves the plan, and its cues land at the start of the sentence after it', () => {
  const { change, said } = sentencesOut(doc, ['a__pb']);
  const a = change.a as { narration: { id: string }[]; beats: { says: string; at?: string }[]; type: { says: string; at?: string }[] };
  assert.deepEqual(a.narration.map(n => n.id), ['pa', 'pw', 'pc']);
  assert.deepEqual(a.beats.map(b => [b.says, b.at]), [['pa', undefined], ['pc', undefined], ['pc', 'end']]);
  assert.deepEqual(a.type.map(b => b.says), ['pc']);
  assert.deepEqual(said, ['"Two."']);
});

test('the last sentence taken out sends its cues to the end of the one before', () => {
  const a = sentencesOut(doc, ['a__pc']).change.a as { beats: { says: string; at?: string }[] };
  assert.deepEqual(a.beats.at(-1)!.says, 'pb');
  assert.equal(a.beats.at(-1)!.at, 'end');
});

test('a scene is never left with nothing said, and only sentences go', () => {
  assert.throws(() => sentencesOut(doc, ['a__pa', 'a__pb', 'a__pc']), /nothing said/);
  assert.throws(() => sentencesOut(doc, ['a__pw']), /No sentence/);
  assert.throws(() => sentencesOut(doc, ['b__pa']), /No sentence/);
});
