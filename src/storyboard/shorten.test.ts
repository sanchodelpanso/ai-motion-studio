import test from 'node:test';
import assert from 'node:assert/strict';
import { readShortenReply, shortenBudget, shortenRequest, type ShortenLine } from './shorten.ts';

const line = (o: Partial<ShortenLine> = {}): ShortenLine => ({ id: 'f1', findings: ['f1'], scene: 's1', part: 'p1', title: 'Scene', say: 'A sentence that runs long.', limit: 40, seconds: 6, asked: 4, keep: [], ...o });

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

test('a commented sentence is sent with its notes and its scene\'s passage, and no limit when it was not dragged shorter', () => {
  const req = JSON.parse(shortenRequest('Video', [line({ limit: undefined, asked: undefined, notes: ['Nvidia is said too often'], passage: 'Nvidia sells chips. Nvidia wins.' })]));
  assert.deepEqual(req.lines[0].notes, ['Nvidia is said too often']);
  assert.equal(req.lines[0].passage, 'Nvidia sells chips. Nvidia wins.');
  assert.equal('limit' in req.lines[0], false);
  // A shortened one without comments carries no passage.
  assert.equal('passage' in JSON.parse(shortenRequest('Video', [line({ passage: 'x' })])).lines[0], false);
});

test('the reply must have a sentence for every line asked', () => {
  const lines = [line(), line({ id: 'f2' })];
  const got = readShortenReply({ lines: [{ id: 'f1', say: '  Short  one. ' }, { id: 'f2', say: 'Two.' }] }, lines);
  assert.equal(got.get('f1'), 'Short one.');
  assert.throws(() => readShortenReply({ lines: [{ id: 'f1', say: 'x' }] }, lines), /no usable sentence/);
  assert.throws(() => readShortenReply({}, lines), /no lines/);
});
