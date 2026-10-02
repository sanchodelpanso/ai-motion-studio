// Drives the MCP server over stdio the way Claude does. The render check needs Chrome;
// set CS_MOTION_SKIP_RENDER=1 to skip it.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { HISTORY_DIR, RENDERS_DIR, ROOT, SCENES_DIR } from '../tools/scene-store.ts';
import { imageSize } from '../tools/image-store.ts';
import { QUADRANTS } from './support/png.ts';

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
  assert.deepEqual(tools.map(t => t.name).sort(), ['list_images', 'list_meshes', 'list_scenes', 'open_in_studio', 'patch_scene', 'read_scene', 'render_scene', 'scene_reference', 'validate_scene', 'write_scene']);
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

test('a large scene reads as a map, and its parts can be asked for whole', async () => {
  const objects = [{ id: 'wall', type: 'group' }, ...Array.from({ length: 400 }, (_, i) => ({ id: `t${i}`, type: 'block', parent: 'wall', text: String(i), color: '#8a8a8a', size: [1, 1, 0.3], position: [i % 20, Math.floor(i / 20), 0], radius: 0.07, textSize: 0.34, font: 'mono' }))];
  const big = { version: 1, title: 'Wall', objects, timeline: [{ do: 'appear', target: objects.slice(1).map(o => o.id), stagger: 0.01 }, { do: 'camera', aperture: 0.5, focus: 't5' }] };
  assert.equal((await call('write_scene', { name: NAME, scene: big, preview: false })).isError, undefined);
  const map = textOf(await call('read_scene', { name: NAME }));
  assert.match(map, /too large to show whole, so this is its map/);
  assert.match(map, /^t5 · block · in wall · position \[5,0,0\] · size \[1,1,0\.3\] · radius 0\.07 · text "5" · color "#8a8a8a" · \+ textSize, font$/m);
  assert.match(map, /^\[0\] \{"do":"appear","target":\["t0","t1","t2","t3","t4","t5","…\+394 more"\]/m);
  assert.ok(map.length < 60_000);
  const parts = textOf(await call('read_scene', { name: NAME, ids: ['t5', 'wall', 'zz'], steps: [1] }));
  assert.match(parts, /"id":"t5","type":"block"/);
  assert.match(parts, /children of those: t0, t1/);
  assert.match(parts, /\[1\] \{"do":"camera","aperture":0\.5,"focus":"t5"\}/);
  assert.match(parts, /no object with id "zz"/);
  assert.ok(textOf(await call('read_scene', { name: NAME, whole: true })).startsWith('{'));
});

test('pictures are listed with their sizes, and a scene naming a missing one is warned about', async () => {
  const file = path.join(SCENES_DIR, 'refs', `${NAME}-quadrants.png`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, QUADRANTS);
  try {
    assert.match(textOf(await call('list_images')), new RegExp(`refs/${NAME}-quadrants\\.png: 2 × 2 px \\(height/width 1\\.000\\)`));
    const pictured = { version: 1, title: 'Pictures', objects: [
      { id: 'here', type: 'image', src: `refs/${NAME}-quadrants.png` },
      { id: 'gone', type: 'mosaic', src: 'refs/zz-not-there.png' },
    ], timeline: [] };
    const saved = textOf(await call('write_scene', { name: NAME, scene: pictured, preview: false }));
    assert.match(saved, /Warning: "refs\/zz-not-there\.png" is not in scenes\//);
    assert.doesNotMatch(saved, /quadrants\.png" is not/);
  } finally {
    await rm(file, { force: true });
  }
});

test('picture sizes are read from PNG, JPEG and WebP headers', () => {
  assert.deepEqual(imageSize(QUADRANTS), { width: 2, height: 2 });
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, 0x01, 0xe0, 0x02, 0x80, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(imageSize(jpeg), { width: 640, height: 480 });
  const webp = Buffer.alloc(32); webp.write('RIFF', 0); webp.write('WEBPVP8X', 8); webp.writeUIntLE(1919, 24, 3); webp.writeUIntLE(1079, 27, 3);
  assert.deepEqual(imageSize(webp), { width: 1920, height: 1080 });
  assert.equal(imageSize(Buffer.from('not a picture at all, just text here')), null);
});
