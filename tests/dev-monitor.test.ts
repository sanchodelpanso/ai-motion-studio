import assert from 'node:assert/strict';
import { test } from 'node:test';
import http from 'node:http';
import { once } from 'node:events';
import { ModelMonitor, modelMonitor, streamModels } from '../tools/dev-monitor.ts';
import { modelContext, requestModelContext } from '../tools/model-context.ts';
import { readBody } from '../tools/vite-claude.ts';
import { observedChat, setModelObserver } from '../src/agents/telemetry.ts';
import type { ChatResult } from '../src/agents/ollama.ts';

test('model observation preserves callbacks, return values, partial text, errors and bounded history', async () => {
  const monitor = new ModelMonitor();
  setModelObserver((engine, model, input) => monitor.start(engine, model, input));
  try {
    let tokens = '', thoughts = '';
    const result: ChatResult = { content: 'answer', evalCount: 2, evalSeconds: 1, loadSeconds: 0, totalSeconds: 1 };
    await modelContext.run({ source: 'test', board: 'arrays' }, async () => {
      assert.equal(await observedChat('test', {
        model: 'fake', messages: [{ role: 'user', content: 'prompt', images: ['secret-image'] }],
        onToken: delta => { tokens += delta; }, onThinking: delta => { thoughts += delta; },
      }, async req => {
        req.onThinking?.('consider', 'consider'); req.onToken?.('answer', 'answer');
        const active = monitor.snapshot()[0];
        assert.equal(active.state, 'running'); assert.equal(active.board, 'arrays');
        assert.equal(active.output, 'answer'); assert.equal(active.thinking, 'consider');
        assert.ok(!active.input.includes('secret-image')); assert.ok(active.input.includes('1 images'));
        return result;
      }), result);
    });
    assert.equal(tokens, 'answer'); assert.equal(thoughts, 'consider');
    assert.equal(monitor.snapshot()[0].state, 'completed');
    const failure = Object.assign(new Error('Stopped.'), { name: 'AbortError' });
    await assert.rejects(observedChat('test', { model: 'fake', messages: [] }, async req => {
      req.onToken?.('partial', 'partial'); throw failure;
    }), failure);
    assert.equal(monitor.snapshot()[0].state, 'stopped');
    assert.equal(monitor.snapshot()[0].output, 'partial');
    const active = monitor.start('test', 'long-running', []);
    active.append('output', 'x '.repeat(100_000));
    assert.ok(monitor.snapshot()[0].output.length < 64_100);
    for (let i = 0; i < 40; i++) monitor.start('test', `done-${i}`, []).finish();
    assert.equal(monitor.snapshot().filter(r => r.state === 'completed').length, 30);
    assert.ok(monitor.snapshot().some(r => r.model === 'long-running'));
  } finally { setModelObserver(undefined); }
});

test('SSE scopes calls and jobs, streams updates, replays on reconnect, and request context follows async body reads', async () => {
  const mine = modelMonitor.start('test', 'mine', [], { source: 'test', board: 'scope-one' });
  const other = modelMonitor.start('test', 'other', [], { source: 'test', board: 'scope-two' });
  const server = http.createServer((req, res) => {
    if (req.url?.startsWith('/api/dev/events')) return streamModels(req, res, async () => [
      { id: 'one', title: 'One', board: 'scope-one', kind: 'request' },
      { id: 'two', title: 'Two', board: 'scope-two', kind: 'request' },
    ]);
    modelContext.run(requestModelContext(req.method!, req.url!), async () => {
      await readBody(req);
      await new Promise(resolve => setTimeout(resolve, 5));
      res.end(JSON.stringify(modelContext.getStore()));
    });
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const controller = new AbortController();
  try {
    const response = await fetch(`${base}/api/dev/events?board=scope-one`, { signal: controller.signal });
    assert.equal(response.headers.get('content-type'), 'text/event-stream');
    const reader = response.body!.getReader(), decoder = new TextDecoder();
    let buffer = '';
    async function nextFrame() {
      for (;;) {
        const end = buffer.indexOf('\n\n');
        if (end >= 0) {
          const frame = buffer.slice(0, end); buffer = buffer.slice(end + 2);
          if (frame.startsWith('data: ')) return JSON.parse(frame.slice(6));
        } else {
          const part = await reader.read(); assert.ok(!part.done); buffer += decoder.decode(part.value, { stream: true });
        }
      }
    }
    const first = await nextFrame();
    assert.deepEqual(first.runs.map((r: { model: string }) => r.model), ['mine']);
    mine.append('output', 'live output');
    let frame = await nextFrame();
    if (!frame.runs.length) frame = await nextFrame();
    assert.equal(frame.runs[0].output, 'live output');
    assert.ok(frame.jobs.every((j: { board: string }) => j.board === 'scope-one'));
    await reader.cancel();
    const reconnect = await fetch(`${base}/api/dev/events?board=scope-one`, { signal: controller.signal });
    const replay = reconnect.body!.getReader();
    assert.match(decoder.decode((await replay.read()).value), /live output/); await replay.cancel();
    const contexts = await Promise.all(['scope-one', 'scope-two'].map(board => fetch(`${base}/api/shots/build`, {
      method: 'POST', body: JSON.stringify({ board }),
    }).then(r => r.json())));
    assert.deepEqual(contexts.map(c => c.board), ['scope-one', 'scope-two']);
    assert.equal(requestModelContext('POST', '/api/storyboards/arrays/tags/generate').board, 'arrays');
    assert.equal((await fetch(`${base}/api/dev/events`, { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
  } finally {
    controller.abort(); mine.finish(); other.finish(); server.closeAllConnections();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
