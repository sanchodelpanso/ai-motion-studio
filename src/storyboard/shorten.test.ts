import test from 'node:test';
import assert from 'node:assert/strict';
import { readShortenReply, shortenBudget, shortenRequest, type ShortenLine } from './shorten.ts';

const line = (o: Partial<ShortenLine> = {}): ShortenLine => ({ id: 'f1', scene: 's1', part: 'p1', title: 'Scene', say: 'A sentence that runs long.', limit: 40, seconds: 6, asked: 4, keep: [], ...o });

test('the budget comes from the clip\'s own pace: two thirds of the time is about two thirds of the characters', () => {
  const say = 'Normally, a crash that size takes a scandal or a collapsed quarter.';
  const clip = { text: say, seconds: 3.471 };
  const full = shortenBudget(say, clip, 3.471), two = shortenBudget(say, clip, 3.471 * 2 / 3);
  assert.equal(full, Math.floor(say.length * .95));
  assert.ok(Math.abs(two - say.length * 2 / 3 * .95) <= 1, `${two}`);
});

test('a year spoken as words counts at its spoken length', () => {
  const say = 'On January 27th, 2025, a single line snapped.';
  const clip = { text: 'On January 27th, two thousand twenty-five, a single line snapped.', seconds: 4 };
  // the same time allows fewer written characters than spoken ones, since "2025," is said as 24 characters
  assert.ok(shortenBudget(say, clip, 4) < clip.text.length * .95);
  assert.ok(shortenBudget(say, clip, 4) >= say.length * .9);
});

test('the model is given each line with its limit, its neighbours and the words it keeps; a second try carries the first', () => {
  const req = JSON.parse(shortenRequest('Video', [line({ before: 'Before.', after: 'After.', keep: ['market [snapped.]'] }), line({ id: 'f2', tried: { say: 'Shorter.', seconds: 5 } })]));
  assert.equal(req.video, 'Video');
  assert.deepEqual(req.lines[0], { id: 'f1', scene: 'Scene', before: 'Before.', text: 'A sentence that runs long.', after: 'After.', limit: 40, keep: ['market [snapped.]'] });
  assert.equal(req.lines[1].tried, 'Shorter.');
  assert.equal(req.lines[1].mustRun, '4 s');
});

test('the reply must have a sentence for every line asked', () => {
  const lines = [line(), line({ id: 'f2' })];
  const got = readShortenReply({ lines: [{ id: 'f1', say: '  Short  one. ' }, { id: 'f2', say: 'Two.' }] }, lines);
  assert.equal(got.get('f1'), 'Short one.');
  assert.throws(() => readShortenReply({ lines: [{ id: 'f1', say: 'x' }] }, lines), /no usable sentence/);
  assert.throws(() => readShortenReply({}, lines), /no lines/);
});

test('the whole narration: sentences within two of a comment may change, across scenes', async () => {
  const { editableAround } = await import('./shorten.ts');
  const order = ['a__1', 'a__2', 'b__1', 'b__2', 'b__3', 'c__1'];
  assert.deepEqual([...editableAround(order, new Set(['a__2']))].sort(), ['a__1', 'a__2', 'b__1', 'b__2']);
});

test('the reply is held to editable sentences, and never takes out every sentence of a scene', async () => {
  const { readNarrationReply } = await import('./shorten.ts');
  const scenes = [{ id: 'a', title: 'A', lines: [{ id: 'a__1', say: 'One.', editable: true }, { id: 'a__2', say: 'Two.', editable: true, notes: ['merge with one'] }] },
    { id: 'b', title: 'B', lines: [{ id: 'b__1', say: 'Three.' }] }];
  const got = readNarrationReply({ changes: [{ id: 'a__1', say: 'One and two.' }, { id: 'a__2', remove: true }, { id: 'b__1', say: 'Nope.' }], notes: [{ id: 'a__2', done: 'Merged into the one before.' }] }, scenes);
  assert.deepEqual([...got.say], [['a__1', 'One and two.']]);
  assert.deepEqual([...got.remove], ['a__2']);
  assert.deepEqual(got.refused, ['b__1']);
  assert.equal(got.done.get('a__2'), 'Merged into the one before.');
  const all = readNarrationReply({ changes: [{ id: 'a__1', remove: true }, { id: 'a__2', remove: true }] }, scenes);
  assert.deepEqual([...all.remove], ['a__2']);
  assert.throws(() => readNarrationReply({}, scenes), /no changes/);
});
