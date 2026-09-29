// The Blender session, the MCP tools over it and the build job, against tests/fixtures/fake-blender.mjs,
// so no Blender install, GPU time or minutes of modeling are needed.
import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { chmod, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { BlenderSession, blenderStatus, liveBlenderStatus } from '../tools/blender.ts';
import { LIVE_SYSTEM } from '../tools/blender-agent.ts';
import { BLENDER_MCP, LIVE_BLENDER_MCP } from '../tools/cli-agent.ts';
import { listMeshes } from '../tools/mesh-store.ts';
import { MODELS_DIR } from '../tools/mesh-store.ts';
import { ROOT } from '../tools/scene-store.ts';

const FAKE = fileURLToPath(new URL('./fixtures/fake-blender.mjs', import.meta.url));
let log = '';

interface Reply { ok: boolean; error?: string; [k: string]: unknown }
type Content = { type: string; text?: string; data?: string };
const textOf = (r: { content: Content[] }) => r.content.filter(c => c.type === 'text').map(c => c.text ?? '').join('\n');

before(async () => { await chmod(FAKE, 0o755); });
beforeEach(async () => {
  log = path.join(await mkdtemp(path.join(os.tmpdir(), 'fake-blender-')), 'calls.ndjson');
  Object.assign(process.env, { BLENDER_BIN: FAKE, FAKE_BLENDER_MODE: 'ok', FAKE_BLENDER_LOG: log });
  delete process.env.FAKE_BLENDER_VERSION;
});
afterEach(() => { delete process.env.FAKE_BLENDER_MODE; });

test('reports Blender as ready, and says what to install when it is not', async () => {
  const ok = await blenderStatus();
  assert.equal(ok.ready, true);
  assert.equal(ok.version, '5.2.2');
  assert.deepEqual(ok.problems, []);

  process.env.BLENDER_BIN = path.join(ROOT, 'no-such-blender');
  const missing = await blenderStatus();
  assert.equal(missing.ready, false);
  assert.match(missing.problems[0].message, /not installed/);
  assert.equal(missing.problems[0].fix, 'brew install --cask blender');

  process.env.BLENDER_BIN = FAKE;
  process.env.FAKE_BLENDER_VERSION = '3.6';
  const old = await blenderStatus();
  assert.equal(old.ready, false);
  assert.match(old.problems[0].message, /too old/);
});

test('the live transport says what the user has to do, since it cannot start their Blender', async () => {
  // Nothing is listening on the addon's port in a test run, which is exactly the case worth explaining.
  process.env.BLENDER_MCP_PORT = '9';
  const status = await liveBlenderStatus();
  delete process.env.BLENDER_MCP_PORT;
  assert.equal(status.ready, false);
  const said = status.problems.map(p => p.message).join(' ');
  assert.match(said, /Nothing is listening on 127\.0\.0\.1:9/);
  assert.match(said, /Preferences > Add-ons/);

  // Both transports are the same server with the same tools; only the Blender behind it differs.
  assert.deepEqual(LIVE_BLENDER_MCP.tools, BLENDER_MCP.tools);
  assert.deepEqual(LIVE_BLENDER_MCP.env, { CS_MOTION_BLENDER_TRANSPORT: 'live' });
  assert.ok(BLENDER_MCP.tools.includes('blender_export'));
  assert.equal(BLENDER_MCP.env, undefined);

  // What changes is the standing order not to touch the user's own scene.
  assert.match(LIVE_SYSTEM, /scene of your own named "CS Motion"/);
  assert.match(LIVE_SYSTEM, /Never delete anything you did not create/);
  assert.match(LIVE_SYSTEM, /select_set/, 'only the model\'s own objects may be exported');
});

test('a session runs ops in order and ignores Blender\'s own chatter on stdout', async () => {
  const session = new BlenderSession();
  assert.equal(await session.start(), '5.2.2');
  try {
    assert.equal((await session.request('reset') as Reply).ok, true);
    const ran = await session.request('script', { code: 'bpy.ops.mesh.primitive_cube_add()' }) as Reply;
    assert.equal(ran.ok, true);
    assert.match(String(ran.stdout), /^ran \d+ chars$/);
    const info = await session.request('info') as Reply;
    assert.equal((info.actions as { name: string }[])[0].name, 'Spin');
  } finally { session.close(); }
  const [call] = (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l));
  assert.deepEqual(call.argv, ['--background', '--factory-startup', '--python', path.join(ROOT, 'tools', 'blender', 'bridge.py')]);
});

test('a script error comes back as a readable failure, not a thrown session', async () => {
  const session = new BlenderSession();
  try {
    const bad = await session.request('script', { code: 'boom()' }) as Reply;
    assert.equal(bad.ok, false);
    assert.match(String(bad.error), /NameError: boom/);
    // The session survives it, so the model can fix the script and carry on.
    assert.equal((await session.request('reset') as Reply).ok, true);
  } finally { session.close(); }
});

test('a hung script times out and takes the session down instead of stalling forever', async () => {
  process.env.FAKE_BLENDER_MODE = 'hang';
  const session = new BlenderSession({ timeout: 400 });
  try {
    await assert.rejects(session.request('script', { code: 'while True: pass' }), /did not answer "script" within/);
    assert.equal(session.running, false);
  } finally { session.close(); }
});

test('a Blender that dies on startup rejects with its last words', async () => {
  process.env.FAKE_BLENDER_MODE = 'crash';
  const session = new BlenderSession();
  await assert.rejects(session.start(), /Blender exited/);
  session.close();
});

// ---- the MCP server over that session ----

function connect() {
  const client = new Client({ name: 'blender-test', version: '0.0.1' });
  const transport = new StdioClientTransport({
    command: process.execPath, args: ['--import', 'tsx', 'mcp/blender-server.ts'], cwd: ROOT, stderr: 'ignore',
    env: { ...process.env, BLENDER_BIN: FAKE, FAKE_BLENDER_MODE: process.env.FAKE_BLENDER_MODE ?? 'ok' } as Record<string, string>,
  });
  return { client, connected: client.connect(transport) };
}

test('the MCP server offers the building tools and the guide', async () => {
  const { client, connected } = connect();
  await connected;
  try {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map(t => t.name).sort(),
      ['blender_export', 'blender_open', 'blender_reference', 'blender_references', 'blender_render', 'blender_reset', 'blender_scene', 'blender_script']);
    const guide = textOf(await client.callTool({ name: 'blender_reference', arguments: {} }) as { content: Content[] });
    assert.match(guide, /Blender 5\.2\.2 is ready/);
    assert.match(guide, /Z-up/);
    assert.match(guide, /facing -Y/);
  } finally { await client.close(); }
});

test('the scene is described with its real sizes and the actions that become clips', async () => {
  const { client, connected } = connect();
  await connected;
  try {
    await client.callTool({ name: 'blender_reset', arguments: {} });
    const said = textOf(await client.callTool({ name: 'blender_scene', arguments: {} }) as { content: Content[] });
    assert.match(said, /body \(mesh\): size \[1, 1, 1\.6\]/);
    assert.match(said, /"Spin": frames 1-48 \(1\.96 s at 24 fps\), on body/);
    assert.match(said, /these become the GLB's clips/);
  } finally { await client.close(); }
});

test('renders come back as images the model can look at', async () => {
  const { client, connected } = connect();
  await connected;
  try {
    const r = await client.callTool({ name: 'blender_render', arguments: { angles: [0, 35], frame: 24 } }) as { content: Content[] };
    assert.equal(r.content.filter(c => c.type === 'image').length, 2);
    assert.match(textOf(r), /Rendered 2 view\(s\) at 0°, 35°, frame 24/);
  } finally { await client.close(); }
});

test('exporting files the model in the library with its clips, and a long label is shortened not refused', async () => {
  const { client, connected } = connect();
  await connected;
  const before = new Set((await listMeshes()).map(m => m.name));
  let made = '';
  try {
    const label = `a very elaborate ${'long '.repeat(30)}label`;
    const said = textOf(await client.callTool({ name: 'blender_export', arguments: { label } }) as { content: Content[] });
    assert.match(said, /Exported models\/.+\.glb/);
    assert.match(said, /It carries 1 clip\(s\): "Spin" \(2 s\)/);
    assert.match(said, /"do": "play"/);
    const fresh = (await listMeshes()).filter(m => !before.has(m.name));
    assert.equal(fresh.length, 1);
    made = fresh[0].name;
    assert.equal(fresh[0].source, 'blender');
    assert.deepEqual(fresh[0].clips, [{ name: 'Spin', duration: 2 }]);
    assert.equal(fresh[0].label.length, 80);
  } finally {
    await client.close();
    if (made) await rm(path.join(MODELS_DIR, `${made}.glb`), { force: true }).then(() => rm(path.join(MODELS_DIR, `${made}.json`), { force: true }));
  }
});

// ---- the background job ----

test('one build at a time, and its events stay readable after it ends', async () => {
  const { cancelBuildJob, buildJobStatus, startBuildJob } = await import('../tools/blender-job.ts');
  const idle = await buildJobStatus();
  assert.equal(idle.ready, true);
  assert.equal(idle.job, null);

  // No engine is reachable in tests, so the run fails fast; the job bookkeeping is what matters here.
  const job = startBuildJob({ prompt: 'a cube', engine: 'ollama', model: 'nothing-installed' });
  assert.equal(job.prompt, 'a cube');
  assert.equal(job.transport, 'headless', 'headless is the default transport');
  assert.throws(() => startBuildJob({ prompt: 'another', engine: 'ollama', model: 'x' }), /already being built/);

  for (let i = 0; i < 100 && !(await buildJobStatus()).last; i++) await new Promise(r => setTimeout(r, 50));
  const done = await buildJobStatus();
  assert.equal(done.last?.id, job.id);
  assert.ok(done.last?.error, 'the failure is reported');
  // The finished job is still there, so a page that polls late still gets the log.
  assert.equal(done.job?.id, job.id);
  assert.equal(cancelBuildJob(), false);
});
