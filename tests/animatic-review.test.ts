import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_AREAS, REVIEW_CHECKS, coldReadPrompt, readColdRead, readVisualReview, reviewMoments, visualReviewPrompt, visualSource } from '../src/storyboard/animatic-review.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';

/** Every specialist's check, passed, as a reply gives them. */
const checks = REVIEW_AREAS.flatMap(area => REVIEW_CHECKS[area].map(c => ({ area, check: c.check, ok: true, note: 'Seen at 0 s.' })));
/** A first-time viewer's cold read, as a reply gives it. */
const cold = { understood: 'Someone buys shares.', problem: 'How many to buy.', questions: ['Why ten?'], lost: [{ at: 4, why: 'The chart is not mentioned.' }] };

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

test('sample times stay inside the scene; the cold read is blind to the plan and the reveal judges against it', () => {
  const moments = reviewMoments(10);
  assert.equal(moments.length, 8);
  assert.ok(moments.every(t => t >= 0 && t < 10));
  const plan = { ...doc, scenes: [{ ...doc.scenes[0], purpose: 'Show why buying in bulk saves money.' }] } as StoryboardDoc;
  const source = visualSource(plan, 'ink1', 'one');
  // The viewer hears the narration at its seconds, and sees nothing of the plan, the direction or the code.
  const watch = coldReadPrompt(source, moments, plan);
  assert.match(watch, /0\.0–10\.0 s: "Buy ten shares\."/);
  assert.match(watch, /first scene/);
  for (const hidden of [/bulk saves money/, /function draw/, /Clear type/]) assert.doesNotMatch(watch, hidden);
  const prompt = visualReviewPrompt(source, moments, plan);
  assert.match(prompt, /Do not claim to have watched continuous motion or heard audio/);
  assert.match(prompt, /bulk saves money/);
  assert.match(prompt, /Clear type/);
  assert.match(prompt, /not against a plan/);
  assert.match(prompt, /THE ART DIRECTOR judges how it looks/);
  assert.match(prompt, /THE EDUCATOR judges what the viewer gets/);
  for (const area of REVIEW_AREAS) for (const c of REVIEW_CHECKS[area]) assert.ok(prompt.includes(`- ${c.check}: `), c.check);
});

test('a cold read needs what the viewer took away and the problem; stray moments are dropped', () => {
  assert.deepEqual(readColdRead(cold, 10), cold);
  assert.deepEqual(readColdRead({ ...cold, lost: [{ at: 12, why: 'Late.' }, { at: 2, why: '' }] }, 10).lost, []);
  assert.throws(() => readColdRead({ ...cold, understood: ' ' }, 10), /understood/);
  assert.throws(() => readColdRead({ understood: 'Something.' }, 10), /problem/);
  assert.throws(() => readColdRead(null, 10));
});

test('review results reject malformed issues and timestamps instead of presenting them as findings', () => {
  assert.deepEqual(readVisualReview({ summary: 'Clear at sampled moments.', issues: [], checks }, 10).issues, []);
  const issue = { severity: 'must', at: 4, problem: 'Label is clipped.', fix: 'Move the label inside the frame.', area: 'visuals' };
  const read = readVisualReview({ summary: 'One issue.', issues: [issue], checks }, 10);
  assert.equal(read.issues[0].area, 'visuals');
  assert.equal(read.checks!.length, checks.length);
  // An unknown lens is dropped, not kept.
  assert.equal(readVisualReview({ summary: 'One issue.', issues: [{ ...issue, area: 'mood' }], checks }, 10).issues[0].area, undefined);
  for (const patch of [{ at: -1 }, { at: 10 }, { at: NaN }, { severity: 'critical' }, { fix: '' }]) {
    assert.throws(() => readVisualReview({ summary: 'One issue.', issues: [{ ...issue, ...patch }], checks }, 10));
  }
  // Every check of both specialists is answered, with a note.
  assert.throws(() => readVisualReview({ summary: 'Clear.', issues: [] }, 10), /The checks need "In its look"/);
  assert.throws(() => readVisualReview({ summary: 'Clear.', issues: [], checks: checks.slice(1) }, 10), /In its look/);
  assert.throws(() => readVisualReview({ summary: 'Clear.', issues: [], checks: checks.map((c, i) => i ? c : { ...c, note: '' }) }, 10));
  assert.throws(() => readVisualReview(null, 10));
});

test('a background review saves findings, preserves the storyboard, and rejects stale captures', async t => {
  const { readStoryboard, STORYBOARDS_DIR } = await import('../tools/storyboard-store.ts');
  const { startVisualReview, visualReviewStatus, cancelVisualReview } = await import('../tools/animatic-review.ts');
  const { NodeCodexClient } = await import('../tools/codex-cli.ts');
  const { NodeClaudeClient } = await import('../tools/claude-cli.ts');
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
    return { content: JSON.stringify(request.messages.length === 1 ? cold : { summary: 'No evidenced issues.', issues: [], checks }) };
  });
  const current = await readStoryboard(board);
  const sample = { id, hash: visualSource(current, 'ink1', id).hash, at: [0, 1], frames: ['data:image/png;base64,AAAA', 'data:image/png;base64,AAAA'] };
  const request = { look: 'ink1', engine: 'codex', model: 'default', effort: 'medium', scenes: [sample] };
  await assert.rejects(startVisualReview(board, { ...request, scenes: [{ ...sample, hash: 'old' }] }), /changed/);
  await startVisualReview(board, request);
  let status = await visualReviewStatus(board);
  for (let i = 0; status.job && i < 100; i++) { await new Promise(r => setTimeout(r, 10)); status = await visualReviewStatus(board); }
  assert.equal(status.job, null);
  assert.equal(status.last?.done, 1);
  assert.equal(status.reviews[0]?.scene, id);
  // Both passes see the frames: the cold read, then the reveal.
  assert.equal(received, 4);
  assert.deepEqual(status.reviews[0]?.cold, cold);
  assert.equal(status.reviews[0]?.engine, 'codex');
  assert.equal(await readFile(file, 'utf8'), original);

  // Any engine reviews: on Claude, a reply without the checklist is sent back once with why, then used.
  const asked: string[] = [];
  t.mock.method(NodeClaudeClient.prototype, 'chat', async (req: { messages: { role: string; content: string }[] }) => {
    asked.push(req.messages.at(-1)!.content);
    return { content: JSON.stringify(asked.length === 1 ? cold : asked.length === 2 ? { summary: 'Fine.', issues: [] } : { summary: 'Fine, checked.', issues: [], checks }) };
  });
  await startVisualReview(board, { ...request, engine: 'claude', model: 'opus' });
  for (let i = 0; (await visualReviewStatus(board)).job && i < 100; i++) await new Promise(r => setTimeout(r, 10));
  status = await visualReviewStatus(board);
  assert.equal(asked.length, 3);
  assert.match(asked[2], /could not be used: The checks need/);
  assert.equal(status.reviews[0].engine, 'claude');
  assert.equal(status.reviews[0].summary, 'Fine, checked.');
  await assert.rejects(startVisualReview(board, { ...request, engine: 'gpt' }), /engine and model/);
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
  assert.equal((await visualReviewStatus(board)).reviews.length, 2);

});
