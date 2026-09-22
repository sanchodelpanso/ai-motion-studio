// Drives the MCP server over stdio the way Claude does. The render check needs Chrome;
// set CS_MOTION_SKIP_RENDER=1 to skip it.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { HISTORY_DIR, RENDERS_DIR, ROOT, SCENES_DIR } from '../tools/scene-store.ts';

const NAME = 'zz-mcp-test';
const client = new Client({ name: 'cs-motion-test', version: '1.0.0' });
type Result = { content: { type: string; text?: string; data?: string }[]; isError?: boolean };
const call = (name: string, args: Record<string, unknown> = {}) => client.callTool({ name, arguments: args }) as Promise<Result>;
const textOf = (r: Result) => r.content.filter(c => c.type === 'text').map(c => c.text).join('\n');
const clean = async () => {
  await rm(path.join(SCENES_DIR, `${NAME}.json`), { force: true });
  await rm(path.join(RENDERS_DIR, NAME), { recursive: true, force: true });
  for (const f of await readdir(HISTORY_DIR).catch(() => [])) if (f.startsWith(`${NAME}.`)) await rm(path.join(HISTORY_DIR, f));
};

const scene = {
  version: 1, title: 'MCP test',
  objects: [{ id: 'a', type: 'block', text: '1', position: [-1, 0, 0] }, { id: 'b', type: 'block', text: '2', position: [1, 0, 0] }],
  timeline: [{ do: 'appear', target: ['a', 'b'], stagger: 0.1 }, { do: 'swap', target: ['a', 'b'] }],
};

before(async () => {
  await clean();
  await client.connect(new StdioClientTransport({ command: process.execPath, args: ['--import', 'tsx', 'mcp/server.ts'], cwd: ROOT, stderr: 'ignore' }));
});

after(async () => {
  await client.close();
  await clean();
});

test('exposes the authoring tools and the reference', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(t => t.name).sort(), ['list_meshes', 'list_scenes', 'open_in_studio', 'read_scene', 'render_scene', 'scene_reference', 'validate_scene', 'write_scene']);
  const ref = textOf(await call('scene_reference'));
  assert.match(ref, /### `locker`/);
  assert.match(ref, /### `extrude`/);
  assert.match(ref, /### `lathe`/);
  assert.match(ref, /### `tube`/);
  assert.match(ref, /### `mesh`/);
  assert.match(ref, /## Modeling/);
  assert.match(ref, /\bpivot\b/i);
  assert.match(ref, /Matching a reference image/);
});

test('invalid scenes are explained and never written', async () => {
  const bad = { ...scene, timeline: [{ do: 'swap', target: ['a', 'c'] }, { do: 'hilight', target: 'a' }] };
  const r = await call('write_scene', { name: NAME, scene: bad, preview: false });
  assert.equal(r.isError, true);
  assert.match(textOf(r), /unknown object "c"/);
  assert.match(textOf(r), /Did you mean "highlight"/);
  assert.equal(await readdir(SCENES_DIR).then(f => f.includes(`${NAME}.json`)), false);
});

test('writes, reads back with a timing outline, and backs up on overwrite', async () => {
  const w = await call('write_scene', { name: NAME, scene: JSON.stringify(scene), preview: false });
  assert.equal(w.isError, undefined, textOf(w));
  assert.match(textOf(w), /\[1\] swap a, b/);
  const again = await call('write_scene', { name: NAME, scene, preview: false });
  assert.match(textOf(again), /previous version backed up/);
  const r = await call('read_scene', { name: NAME });
  assert.match(textOf(r), /"\$schema": "\.\/scene\.schema\.json"/);
  assert.match(textOf(r), /0\.60 –\s+1\.50\s+\[1\] swap/);
});

test('renders a storyboard image', { skip: !!process.env.CS_MOTION_SKIP_RENDER, timeout: 90_000 }, async () => {
  const r = await call('render_scene', { name: NAME, count: 4 });
  assert.equal(r.isError, undefined, textOf(r));
  const image = r.content.find(c => c.type === 'image');
  assert.ok(image?.data && image.data.length > 10_000, 'storyboard image returned');
  assert.match(textOf(r), /running: swap a, b/);
});
