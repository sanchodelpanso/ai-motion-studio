// The TRELLIS.2 runner and mesh library against a fake trellis2mlx (tests/fixtures/fake-trellis.mjs),
// so no weights, GPU time or Apple Silicon are needed.
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { chmod, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deleteMesh, imageType, listMeshes, saveMesh } from '../tools/mesh-store.ts';
import { PRESETS, cancelTrellisJob, runTrellis, startTrellisJob, trellisStatus } from '../tools/trellis.ts';

const FAKE = fileURLToPath(new URL('./fixtures/fake-trellis.mjs', import.meta.url));
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
let root = '', library = '', log = '';
const calls = async () => (await readFile(log, 'utf8')).trim().split('\n').map(l => JSON.parse(l));

before(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'fake-trellis-'));
  await writeFile(path.join(root, 'generate.py'), '# the fake python ignores this file\n');
  await chmod(FAKE, 0o755);
});
after(async () => { await rm(root, { recursive: true, force: true }); });
beforeEach(async () => {
  library = await mkdtemp(path.join(root, 'models-'));
  log = path.join(root, `${Date.now()}-${Math.random()}.ndjson`);
  Object.assign(process.env, { TRELLIS2_MLX_DIR: root, TRELLIS2_MLX_PYTHON: FAKE, FAKE_TRELLIS_LOG: log, FAKE_TRELLIS_MODE: 'ok' });
});

test('runs generate.py in its folder with the preset, reports stages, and files the mesh with its picture', async () => {
  const stages: string[] = [];
  const mesh = await runTrellis({ image: PNG, label: 'A toy robot!', quality: 'draft', seed: 7, dir: library, onStage: s => stages.push(`${s.index}/${s.total} ${s.label}`) });
  const [call] = await calls();
  assert.equal(call.argv[0], 'generate.py');
  assert.equal(call.cwd, await import('node:fs').then(fs => fs.realpathSync(root)));
  assert.equal(call.pythonpath, root);
  assert.equal(call.argv[call.argv.indexOf('--seed') + 1], '7');
  for (const f of PRESETS.draft) assert.ok(call.argv.includes(f), f);
  assert.deepEqual(stages, ['1/7 Sparse Structure', '2/7 LR Shape Latent', '3/7 Decode Shape', '4/7 Mesh Extraction', '5/7 Texture SLat', '6/7 Texture Decode', '7/7 Texture Baking']);

  assert.match(mesh.name, /^a-toy-robot-[a-z0-9]+$/);
  assert.equal(mesh.src, `models/${mesh.name}.glb`);
  assert.equal(mesh.image, `models/${mesh.name}.png`);
  assert.equal(mesh.label, 'A toy robot!');
  assert.deepEqual(mesh.size, [0.6, 1, 0.4]);
  assert.equal(mesh.triangles, 2);
  assert.equal(mesh.source, 'trellis');
  assert.equal(mesh.quality, 'draft');
  assert.deepEqual((await readdir(library)).sort(), [`${mesh.name}.glb`, `${mesh.name}.json`, `${mesh.name}.png`].sort());
  assert.deepEqual(await listMeshes(library), [mesh]);

  await deleteMesh(mesh.name, library);
  assert.deepEqual(await readdir(library), [], 'the GLB, its picture and its sidecar are removed together');
});

test('the cascade preset counts the high-resolution stages too', async () => {
  const totals = new Set<number>();
  await runTrellis({ image: PNG, label: 'x', quality: 'high', dir: library, onStage: s => totals.add(s.total) });
  assert.deepEqual([...totals], [9]);
  const [call] = await calls();
  assert.ok(!call.argv.includes('--no-cascade'));
});

test('a failed build explains the likely cause and leaves nothing behind', async () => {
  process.env.FAKE_TRELLIS_MODE = 'fail';
  await assert.rejects(runTrellis({ image: PNG, label: 'x', quality: 'draft', dir: library }), /exit 1.*DINOv3 image encoder/s);
  assert.deepEqual(await readdir(library), []);
});

test('pictures must be PNG, JPEG or WebP', async () => {
  assert.equal(imageType(PNG), 'image/png');
  assert.equal(imageType(new Uint8Array([0xff, 0xd8, 0xff])), 'image/jpeg');
  await assert.rejects(runTrellis({ image: new TextEncoder().encode('GIF89a'), label: 'x', quality: 'draft', dir: library }), /PNG, JPEG or WebP/);
});

test('stopping a build kills the process', async () => {
  process.env.FAKE_TRELLIS_MODE = 'hang';
  const controller = new AbortController();
  const run = runTrellis({ image: PNG, label: 'x', quality: 'draft', dir: library, signal: controller.signal, onStage: () => controller.abort() });
  await assert.rejects(run, { name: 'AbortError' });
});

test('one background job at a time; its result stays readable after it ends', async () => {
  const job = startTrellisJob({ image: PNG, label: 'lamp', quality: 'standard', dir: library });
  assert.equal(trellisStatus().job?.id, job.id);
  assert.throws(() => startTrellisJob({ image: PNG, label: 'second', quality: 'draft', dir: library }), { status: 409 });
  for (let i = 0; i < 100 && trellisStatus().job; i++) await new Promise(r => setTimeout(r, 30));
  const status = trellisStatus();
  assert.equal(status.job, null);
  assert.equal(status.last?.id, job.id);
  assert.equal(status.last?.mesh?.label, 'lamp');

  process.env.FAKE_TRELLIS_MODE = 'hang';
  const hanging = startTrellisJob({ image: PNG, label: 'stuck', quality: 'draft', dir: library });
  assert.equal(cancelTrellisJob(), true);
  for (let i = 0; i < 100 && trellisStatus().job; i++) await new Promise(r => setTimeout(r, 30));
  assert.deepEqual({ id: trellisStatus().last?.id, error: trellisStatus().last?.error }, { id: hanging.id, error: 'Cancelled.' });
  assert.equal(cancelTrellisJob(), false);
});

test('imports reject files that are not GLB', async () => {
  await assert.rejects(saveMesh({ glb: new TextEncoder().encode('{"asset":{}}'), label: 'x', source: 'import', dir: library }), /Not a GLB/);
  await assert.rejects(deleteMesh('../escape', library), /Invalid mesh name/);
});
