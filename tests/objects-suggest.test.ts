// The model's last pass over a look's objects: it is shown only what the scan and the marks leave, and what it says
// goes into the marks as suggestions, nothing merged.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';

const BOARD = 'why-arr-3-is-instant-but-finding-42-is-n', LOOK = 'suggest01';
let data: string;
const PILL = (name: string, w: number) => `function ${name}(c, x, y, t) { c.fillStyle = '#EEE'; c.beginPath(); c.roundRect(x, y, ${w}, 24, 12); c.fill(); c.fillStyle = '#222'; c.font = '600 15px Inter'; c.fillText(t, x + 8, y + 16); c.fillText(t, x + 9, y + 16); c.fillText(t, x + 10, y + 16); c.fill(); }`;

// The same kind of pill written apart: other calls in another order, so no family joins it to alpha.
const BETA = `function beta(c, x, y, label) { const w = c.measureText(label).width + 20; c.save(); c.translate(x, y); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.roundRect(0, 0, w, 28, 14); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#111'; c.font = '700 13px Inter'; c.fillText(label, w / 2, 19); c.globalAlpha = .4; c.fillRect(2, 24, w - 4, 2); c.restore(); }`;

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'suggest-'));
  await mkdir(path.join(data, 'storyboards'), { recursive: true });
  await cp(path.join(import.meta.dirname, '..', 'storyboards', `${BOARD}.json`), path.join(data, 'storyboards', `${BOARD}.json`));
  process.env.CS_MOTION_DATA = data;
  const store = await import('../tools/storyboard-store.ts');
  const doc = await store.readStoryboard(BOARD), base = doc.looks2d![0], [a, b] = doc.scenes.map(s => s.id);
  await store.updateStoryboard(BOARD, d => ({ ...d!, looks2d: [...d!.looks2d!, { ...base, id: LOOK, name: 'Suggest test', library: { look: 'suggest-test', version: 'v1' }, shared: {},
    scenes: {
      [a]: { code: `${PILL('alpha', 80)}\nfunction draw(c, s, d) { alpha(c, 10, 10, 'A'); c.fillRect(0, 0, 4, 4); }`, hash: 'h', at: 1 },
      [b]: { code: `${BETA}\nfunction draw(c, s, d) { beta(c, 10, 10, 'B'); }`, hash: 'h', at: 1 },
    } }] }));
});
after(() => rm(data, { recursive: true, force: true }));

test('the model sees only what is left, and its groups and names are kept as suggestions', async () => {
  const { runScan } = await import('../tools/objects/scan.ts');
  const { startSuggestJob } = await import('../tools/objects/suggest.ts');
  const { readMarks } = await import('../tools/objects/marks.ts');
  const { objectsJobStatus } = await import('../tools/objects/runs.ts');
  await runScan(BOARD, LOOK);
  const asked: string[] = [];
  const client: ChatClient = { async chat(r: ChatRequest): Promise<ChatResult> {
    const prompt = String(r.messages.at(-1)!.content);
    asked.push(prompt);
    const content = /"groups"/.test(prompt) ? JSON.stringify({ groups: [{ name: 'labelPill', means: 'a label pill', members: ['v1', 'v2'], joins: '' }, { name: 'alone', means: 'x', members: ['v1'], joins: '' }] })
      : JSON.stringify({ inline: [{ scene: 'nope', lines: [1, 1], name: 'x', means: 'y' }] });
    return { content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost: 0 };
  } };
  await startSuggestJob(BOARD, { look: LOOK, engine: 'claude', model: 'test' }, client);
  for (let k = 0; k < 500 && objectsJobStatus(BOARD).job; k++) await new Promise(r => setTimeout(r, 10));
  assert.equal(objectsJobStatus(BOARD).last?.ok, true, objectsJobStatus(BOARD).last?.error ?? "");
  // Both pills were left over (no family joins alpha and beta: their names differ and their code is short).
  assert.match(asked[0], /alpha/);
  assert.match(asked[0], /beta/);
  const marks = await readMarks(BOARD, LOOK);
  // One group of two; a group of one that joins nothing is dropped; inline in a scene not shown is dropped.
  assert.deepEqual(marks.groups.map(g => [g.name, g.status, g.from, g.members.length]), [['labelPill', 'suggested', 'model', 2]]);
  assert.deepEqual(marks.inline, []);
});
