// Sign-in and allowance state for the engine picker: what counts as signed in, when a failure marks a provider
// out of allowance, and the commands the sign-in window runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { limitedNow, noteRun, tracked } from '../tools/provider-health.ts';
import { PROVIDER_IDS, geminiSignedIn, loginCommand, providerStatus } from '../tools/providers.ts';

test('Gemini counts as signed in with a credentials file, an API key or Vertex, and not otherwise', async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'gem-home-'));
  try {
    assert.equal(geminiSignedIn({}, home), false);
    assert.equal(geminiSignedIn({ GEMINI_API_KEY: 'k' }, home), true);
    assert.equal(geminiSignedIn({ GOOGLE_GENAI_USE_VERTEXAI: 'true' }, home), true);
    await mkdir(path.join(home, '.gemini'));
    await writeFile(path.join(home, '.gemini', 'GEMINI.md'), 'notes only');
    assert.equal(geminiSignedIn({}, home), false, 'a GEMINI.md is not a sign-in');
    await mkdir(path.join(home, '.gemini', 'antigravity-cli'));
    await writeFile(path.join(home, '.gemini', 'antigravity-cli', 'antigravity-oauth-token'), 'token');
    assert.equal(geminiSignedIn({}, home), true, "Antigravity's CLI keeps its token here");
    await rm(path.join(home, '.gemini', 'antigravity-cli'), { recursive: true });
    await writeFile(path.join(home, '.gemini', 'oauth_creds.json'), '{}');
    assert.equal(geminiSignedIn({}, home), true);
  } finally { await rm(home, { recursive: true, force: true }); }
});

test('a run that fails on a limit marks the provider until a later run succeeds', async () => {
  noteRun('x', new Error('Claude CLI: You have hit your usage limit'));
  assert.match(limitedNow('x')!.message, /usage limit/);
  assert.equal(limitedNow('x', Date.now() + 31 * 60_000), null, 'the mark lapses');
  await tracked('x', Promise.resolve(1));
  assert.equal(limitedNow('x'), null);
  noteRun('y', new Error('Gemini CLI: Quota exceeded for quota metric'));
  assert.ok(limitedNow('y'));
  noteRun('z', new Error('invalid model'));
  noteRun('w', Object.assign(new Error('Stopped. rate limit'), { name: 'AbortError' }));
  assert.equal(limitedNow('z'), null);
  assert.equal(limitedNow('w'), null, 'a stop is not a limit');
  await assert.rejects(tracked('v', Promise.reject(new Error('429 Too Many Requests'))), /429/);
  assert.ok(limitedNow('v'));
});

test('sign-in commands are fixed per provider, and quote a path with spaces', () => {
  assert.equal(loginCommand('codex').endsWith(' login'), true);
  assert.match(loginCommand('claude'), / auth login$/);
  assert.match(loginCommand('gemini'), /Login with Google/);
  const keep = process.env.CODEX_BIN;
  process.env.CODEX_BIN = "/opt/it's here/codex";
  try { assert.match(loginCommand('codex'), /'\/opt\/it'\\''s here\/codex' login$/); }
  finally { if (keep === undefined) delete process.env.CODEX_BIN; else process.env.CODEX_BIN = keep; }
});

test('a provider whose CLI is missing is reported as missing, with the way to fix it', async () => {
  const keep = { c: process.env.CODEX_BIN, g: process.env.GEMINI_BIN };
  Object.assign(process.env, { CODEX_BIN: '/no/such/codex', GEMINI_BIN: '/no/such/gemini' });
  try {
    // Not the Claude ones: checking them asks the real CLI how much allowance is left.
    const by = { codex: await providerStatus('codex', true), gemini: await providerStatus('gemini', true) };
    assert.equal(by.codex.state, 'missing');
    assert.match(by.codex.detail!, /not found/);
    assert.equal(by.gemini.state, 'missing');
    assert.match(by.gemini.detail!, /not installed/);
    assert.match(by.gemini.command!, /antigravity\.google\/cli\/install\.sh/);
    assert.deepEqual(PROVIDER_IDS, ['codex', 'gemini', 'claude']);
    assert.ok(by.codex.command);
  } finally {
    if (keep.c === undefined) delete process.env.CODEX_BIN; else process.env.CODEX_BIN = keep.c;
    if (keep.g === undefined) delete process.env.GEMINI_BIN; else process.env.GEMINI_BIN = keep.g;
  }
});
