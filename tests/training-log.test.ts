// The training log (tools/training-log.ts): a durable monitor keeps each call whole, its pictures as files beside it;
// a monitor that is only watching (the tests', a browser's) writes nothing.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { test } from 'node:test';

process.env.CS_MOTION_DATA = await mkdtemp(path.join(os.tmpdir(), 'training-'));
const { ModelMonitor } = await import('../tools/dev-monitor.ts');
const { modelContext } = await import('../tools/model-context.ts');
const { TRAINING_DIR, OUTCOMES_FILE, codeHash, recordOutcome } = await import('../tools/training-log.ts');
const { codeSamples, eventsFromLogs } = await import('../tools/training-export.ts');
const { observedChat, setModelObserver } = await import('../src/agents/telemetry.ts');

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const lines = async () => {
  for (let i = 0; i < 50 && !existsSync(TRAINING_DIR); i++) await sleep(20);
  const files = (await readdir(TRAINING_DIR)).filter(f => f.endsWith('.jsonl'));
  // Whole lines only: a record still being appended has no newline yet.
  return (await Promise.all(files.map(f => readFile(path.join(TRAINING_DIR, f), 'utf8')))).flatMap(t => t.split('\n').slice(0, -1)).map(l => JSON.parse(l));
};

test('a watching monitor keeps no training record', async () => {
  const monitor = new ModelMonitor();
  monitor.start('test', 'fake', []).finish({});
  await sleep(50);
  assert.equal(existsSync(TRAINING_DIR), false);
});

test('a durable monitor keeps every call whole, its pictures saved once as files', async () => {
  const monitor = new ModelMonitor();
  monitor.enablePersistence();
  setModelObserver((engine, model, input) => monitor.start(engine, model, input));
  const long = 'x'.repeat(100_000);
  const messages = [{ role: 'user' as const, content: 'draw it', images: [PNG] }];
  try {
    await modelContext.run({ source: 'test', board: 'arrays' }, () => observedChat('test', { model: 'fake', messages }, async req => {
      req.onThinking?.('consider', 'consider'); req.onToken?.(long, long);
      messages.push({ role: 'user', content: 'added after it was sent', images: [] });
      return { content: long, evalCount: 2, evalSeconds: 1, loadSeconds: 0, totalSeconds: 1, cost: 0.01 };
    }));
    await assert.rejects(observedChat('test', { model: 'fake', messages: [{ role: 'user', content: 'again', images: [PNG] }] }, async () => {
      throw Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    }));
  } finally { setModelObserver(undefined); }
  let rows = await lines();
  for (let i = 0; i < 50 && rows.length < 2; i++) { await sleep(20); rows = await lines(); }
  // Both start within the same millisecond: told apart by how they ended.
  const done = rows.find(r => r.state === 'completed'), stopped = rows.find(r => r.state === 'stopped');
  assert.equal(done.state, 'completed'); assert.equal(done.board, 'arrays'); assert.equal(done.source, 'test');
  assert.equal(done.output.length, 100_000); assert.equal(done.thinking, 'consider'); assert.equal(done.result.cost, 0.01);
  assert.equal(done.input.messages.length, 1);
  const [image] = done.input.messages[0].images;
  assert.match(image, /^images\/[a-f0-9]{24}\.png$/);
  assert.deepEqual(await readFile(path.join(TRAINING_DIR, image)), Buffer.from(PNG, 'base64'));
  assert.equal(stopped.state, 'stopped'); assert.equal(stopped.error, 'Stopped.');
  assert.equal(stopped.input.messages[0].images[0], image);
  assert.equal((await readdir(path.join(TRAINING_DIR, 'images'))).length, 1);
});

const JPEG = `/9j/${'A'.repeat(200)}`;
const sketchCall = (id: string, input: Record<string, unknown>) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name: 'mcp__studio__sketch', input }] } });
const answer = (id: string, text: string, image?: string, error = false) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, ...(error && { is_error: true }), content: [{ type: 'text', text }, ...(image ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } }] : [])] }] } });

test('an agent\'s events are kept with the pictures its tools answered with, as files', async () => {
  const monitor = new ModelMonitor();
  monitor.enablePersistence();
  const live = monitor.start('claude', 'agent', { system: 's', prompt: 'draw it' }, { source: 'Chat · arrays', board: 'arrays' });
  live.event?.(sketchCall('t1', { board: 'arrays', title: 'A', code: 'function draw(c, s, d) {}' }));
  live.event?.(answer('t1', 'Drawn and saved as asset a-1 of @board:arrays', JPEG));
  live.append('logs', 'the same, as text');
  live.finish({ text: 'done' });
  let rows: any[] = [];
  for (let i = 0; i < 50 && !rows.some(r => r.model === 'agent'); i++) { await sleep(20); rows = await lines(); }
  const row = rows.find(r => r.model === 'agent');
  assert.equal(row.logs, undefined);
  const picture = row.events[1].message.content[0].content[1].source.data;
  assert.match(picture, /^images\/[a-f0-9]{24}\.jpg$/);
  assert.deepEqual(await readFile(path.join(TRAINING_DIR, picture)), Buffer.from(JPEG, 'base64'));
});

test('code samples: each drawing call with its pictures, and what became of it', async () => {
  const record = (id: string, events: unknown[]) => ({ v: 1 as const, id, engine: 'claude', model: 'm', source: 'Chat', board: 'arrays', started: Date.now(), finished: Date.now(), state: 'completed' as const, input: { prompt: 'sketch scene 8' }, thinking: '', output: '', events });
  const first = 'function draw(c, s, d) { /* one */ }', second = 'function draw(c, s, d) { /* two */ }';
  const samples = codeSamples([
    record('r1', [sketchCall('t1', { board: 'arrays', title: 'A', code: first }), answer('t1', 'Drawn and saved as asset a-1 of @board:arrays', 'images/one.jpg')]),
    record('r2', [
      sketchCall('t2', { board: 'arrays', title: 'A', code: 'broken', replace: 'a-1' }), answer('t2', 'It did not draw: x is not defined', undefined, true),
      sketchCall('t3', { board: 'arrays', title: 'A', code: second, replace: 'a-1' }), answer('t3', 'Drawn', 'images/two.jpg'),
    ]),
  ], [{ at: 1, kind: 'sketch', verdict: 'approved', board: 'arrays', code: codeHash(`${second}\n`) }]);
  assert.deepEqual(samples.map(s => [s.code === first ? 'first' : s.code === second ? 'second' : 'broken', s.verdict, s.images, s.asset]), [
    ['first', 'replaced', ['images/one.jpg'], 'a-1'], ['broken', 'failed', [], 'a-1'], ['second', 'approved', ['images/two.jpg'], 'a-1'],
  ]);
  assert.equal(samples[0].prompt, 'sketch scene 8'); assert.equal(samples[0].args.title, 'A'); assert.equal(samples[1].error, 'It did not draw: x is not defined');
  // A record from before events were kept: its text log.
  const logs = `\n[2026-10-20T18:00:00.000Z]\n${JSON.stringify(sketchCall('t9', { code: first }), null, 2)}\n{"partial": 1}\n[2026-10-20T18:00:01.000Z]\n${JSON.stringify(answer('t9', 'Drawn and saved as asset a-9'), null, 2)}\n`;
  assert.equal(eventsFromLogs(logs).length, 2);
  await recordOutcome({ kind: 'sketch', verdict: 'undone', board: 'arrays', code: first });
  const [outcome] = (await readFile(OUTCOMES_FILE(), 'utf8')).trim().split('\n').map(l => JSON.parse(l));
  assert.equal(outcome.code, codeHash(first)); assert.equal(outcome.verdict, 'undone');
});
