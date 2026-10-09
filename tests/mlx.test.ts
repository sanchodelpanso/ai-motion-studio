import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mlxChat } from '../src/agents/mlx.ts';

test('Qwen effort steers thinking without reducing the answer allowance or changing other models', async () => {
  const original = globalThis.fetch;
  const requests: Record<string, unknown>[] = [];
  globalThis.fetch = async (_url, init) => {
    requests.push(JSON.parse(String(init?.body)));
    return new Response('data: {"choices":[{"delta":{"reasoning_content":"Short check"}}]}\n\ndata: {"choices":[{"delta":{"content":"Complete answer"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n');
  };
  const req = { model: 'mlx:lmstudio-community/Qwen3.8-27B-MLX-8bit', messages: [{ role: 'user' as const, content: 'A scene' }], numPredict: 2000 };
  try {
    const result = await mlxChat('http://test', { ...req, reasoningEffort: 'low' });
    assert.equal(result.content, 'Complete answer'); assert.equal(result.thinking, 'Short check');
    assert.equal(requests[0].reasoning_effort, 'low');
    assert.equal(requests[0].enable_thinking, true);
    assert.equal(requests[0].thinking_budget, 6000);
    assert.equal(requests[0].max_tokens, 8000);
    await mlxChat('http://test', req);
    assert.equal(requests[1].reasoning_effort, 'medium');
    await mlxChat('http://test', { ...req, reasoningEffort: 'xhigh' });
    assert.equal(requests[2].reasoning_effort, 'xhigh');
    await mlxChat('http://test', { ...req, think: false, reasoningEffort: 'low' });
    assert.equal(requests[3].reasoning_effort, undefined); assert.equal(requests[3].max_tokens, 2000);
    await mlxChat('http://test', { ...req, model: 'mlx:mlx-community/Qwen3-VL-30B-A3B-Instruct-8bit', reasoningEffort: 'low' });
    assert.equal(requests[4].reasoning_effort, undefined);
  } finally { globalThis.fetch = original; }
});
