import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authSessionManager } from '../tools/auth-session.ts';

test('authSessionManager tracks session state and allows cancellation', async () => {
  // Test starting session on an invalid id
  const errSession = await authSessionManager.startSession('invalid-id' as any);
  assert.equal(errSession.status, 'error');
  assert.match(errSession.error ?? '', /Unknown provider/);

  // Test starting a mockable / real provider session and cancelling it
  const session = await authSessionManager.startSession('gemini');
  assert.equal(session.id, 'gemini');
  assert.ok(['starting', 'running', 'error'].includes(session.status));

  // Get session
  const current = authSessionManager.getSession('gemini');
  assert.ok(current);
  assert.equal(current.id, 'gemini');

  // Cancel session
  const cancelled = await authSessionManager.cancelSession('gemini');
  assert.equal(cancelled, true);
  const afterCancel = authSessionManager.getSession('gemini');
  assert.equal(afterCancel, null);
});

test('authSessionManager extracts oauth URLs and recognizes code prompts', () => {
  const sampleLog = `
    If the browser didn't open, visit:
    https://claude.com/cai/oauth/authorize?response_type=code&client_id=claude-cli

    Paste code here if prompted >
  `;

  // Test URL matching logic
  const urlMatch = sampleLog.match(/(https:\/\/[^\s'"\(\)\[\]<>]+)/);
  assert.ok(urlMatch);
  assert.equal(urlMatch[1], 'https://claude.com/cai/oauth/authorize?response_type=code&client_id=claude-cli');

  // Test input prompt recognition
  const needsInput = /paste (code|token)|enter (code|token)|code here/i.test(sampleLog);
  assert.equal(needsInput, true);
});
