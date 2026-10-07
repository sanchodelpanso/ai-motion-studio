import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readVisualReview, reviewMoments, visualReviewPrompt, visualSource } from '../src/storyboard/animatic-review.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

const doc = {
  scenes: [{ id: 'one', title: 'One', start: 0, end: 10, narration: [{ id: 'm1', say: 'Buy ten shares.' }] }],
  looks2d: [{ id: 'ink1', style: 'const P = {};', notes: 'Clear type', scenes: { one: { code: 'function draw() {}', at: 1, hash: 'plan' } } }],
} as unknown as StoryboardDoc;

test('visual reviews are invalidated by drawing, style, narration or direction changes', () => {
  const first = visualSource(doc, 'ink1', 'one').hash;
  for (const change of [
    (d: StoryboardDoc) => { d.looks2d![0].scenes.one.code += ' // changed'; },
    (d: StoryboardDoc) => { d.looks2d![0].style += ' // changed'; },
    (d: StoryboardDoc) => { d.scenes[0].title = 'Different intention'; },
    (d: StoryboardDoc) => { d.looks2d![0].notes = 'Different direction'; },
  ]) { const copy = structuredClone(doc); change(copy); assert.notEqual(visualSource(copy, 'ink1', 'one').hash, first); }
  const copy = structuredClone(doc); copy.looks2d![0].scenes.one.at++;
  assert.equal(visualSource(copy, 'ink1', 'one').hash, first);
  assert.throws(() => visualSource(doc, 'ink1', 'missing'), /no rendered/);
});

test('sample times stay inside the scene and the prompt discloses review limitations', () => {
  const moments = reviewMoments(10);
  assert.equal(moments.length, 8);
  assert.ok(moments.every(t => t >= 0 && t < 10));
  const prompt = visualReviewPrompt(visualSource(doc, 'ink1', 'one'), moments);
  assert.match(prompt, /Do not claim to have watched continuous motion or heard audio/);
  assert.match(prompt, /Buy ten shares/);
  assert.match(prompt, /function draw/);
});

test('review results reject malformed issues and timestamps instead of presenting them as findings', () => {
  assert.deepEqual(readVisualReview({ summary: 'Clear at sampled moments.', issues: [] }, 10).issues, []);
  const issue = { severity: 'must', at: 4, problem: 'Label is clipped.', fix: 'Move the label inside the frame.' };
  assert.equal(readVisualReview({ summary: 'One issue.', issues: [issue] }, 10).issues.length, 1);
  for (const patch of [{ at: -1 }, { at: 10 }, { at: NaN }, { severity: 'critical' }, { fix: '' }]) {
    assert.throws(() => readVisualReview({ summary: 'One issue.', issues: [{ ...issue, ...patch }] }, 10));
  }
  assert.throws(() => readVisualReview(null, 10));
});

test('a background review saves findings, preserves the storyboard, and rejects stale captures', async t => {
  const { readStoryboard, STORYBOARDS_DIR } = await import('../tools/storyboard-store.ts');
  const { startVisualReview, visualReviewStatus, cancelVisualReview } = await import('../tools/animatic-review.ts');
  const { NodeCodexClient } = await import('../tools/codex-cli.ts');
  const { writeFile, readFile, rm } = await import('node:fs/promises');
  const { RENDERS_DIR } = await import('../tools/scene-store.ts');
  const board = `visual-review-test-${Date.now()}`;
  const fixture = await readStoryboard('arrays');
  fixture.id = board;
  const id = fixture.scenes[0].id;
  fixture.looks2d = [{ id: 'ink1', name: 'Ink', notes: '', refs: [], style: 'const P = {};', scenes: { [id]: { code: 'function draw() {}', at: 1, hash: 'original' } }, at: 1, engine: 'claude', model: 'opus' }];
  const file = `${STORYBOARDS_DIR}/${board}.json`, original = JSON.stringify(fixture);
  await writeFile(file, original);
  t.after(async () => { await rm(file, { force: true }); await rm(`${RENDERS_DIR}/review/${board}`, { force: true, recursive: true }); });
  let received = 0;
  t.mock.method(NodeCodexClient.prototype, 'chat', async (request: { messages: { images?: string[] }[] }) => {
    received += request.messages[0].images?.length ?? 0;
    return { content: JSON.stringify({ summary: 'No evidenced issues.', issues: [] }) };
  });
  const current = await readStoryboard(board);
  const sample = { id, hash: visualSource(current, 'ink1', id).hash, at: [0, 1], frames: ['data:image/png;base64,AAAA', 'data:image/png;base64,AAAA'] };
  const request = { look: 'ink1', model: 'default', effort: 'medium', scenes: [sample] };
  await assert.rejects(startVisualReview(board, { ...request, scenes: [{ ...sample, hash: 'old' }] }), /changed/);
  await startVisualReview(board, request);
  let status = await visualReviewStatus(board);
  for (let i = 0; status.job && i < 100; i++) { await new Promise(r => setTimeout(r, 10)); status = await visualReviewStatus(board); }
  assert.equal(status.job, null);
  assert.equal(status.last?.done, 1);
  assert.equal(status.reviews[0]?.scene, id);
  assert.equal(received, 2);
  assert.equal(await readFile(file, 'utf8'), original);
  t.mock.method(NodeCodexClient.prototype, 'chat', async () => { throw new Error('Mock model failure'); });
  await startVisualReview(board, request);
  for (let i = 0; (await visualReviewStatus(board)).job && i < 100; i++) await new Promise(r => setTimeout(r, 10));
  assert.match((await visualReviewStatus(board)).last!.failed[0].error, /Mock model failure/);
  t.mock.method(NodeCodexClient.prototype, 'chat', (req: { signal: AbortSignal }) => new Promise((_, reject) => {
    req.signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
  }));
  await startVisualReview(board, request);
  await assert.rejects(startVisualReview(board, request), /already running/);
  cancelVisualReview(board);
  for (let i = 0; (await visualReviewStatus(board)).job && i < 100; i++) await new Promise(r => setTimeout(r, 10));
  assert.equal((await visualReviewStatus(board)).last?.phase, 'Stopped');
  assert.equal((await visualReviewStatus(board)).reviews.length, 1);

});
