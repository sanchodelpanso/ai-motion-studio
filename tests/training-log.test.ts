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
const { TRAINING_DIR } = await import('../tools/training-log.ts');
const { observedChat, setModelObserver } = await import('../src/agents/telemetry.ts');

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const lines = async () => {
  for (let i = 0; i < 50 && !existsSync(TRAINING_DIR); i++) await sleep(20);
  const files = (await readdir(TRAINING_DIR)).filter(f => f.endsWith('.jsonl'));
  return (await Promise.all(files.map(f => readFile(path.join(TRAINING_DIR, f), 'utf8')))).join('').split('\n').filter(Boolean).map(l => JSON.parse(l));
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
  const [done, stopped] = rows.sort((a, b) => a.started - b.started);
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
