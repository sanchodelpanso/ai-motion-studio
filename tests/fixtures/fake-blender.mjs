#!/usr/bin/env node
// Stands in for Blender in tests: answers `--version`, and in `--background --python <bridge>` mode speaks
// the bridge's line protocol, so the session, the MCP server and the build job can be tested without
// starting a real Blender. FAKE_BLENDER_MODE picks the behaviour to exercise.
import { appendFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const argv = process.argv.slice(2);
const mode = process.env.FAKE_BLENDER_MODE ?? 'ok';
const SENTINEL = '##CSMOTION##';
const say = payload => process.stdout.write(SENTINEL + JSON.stringify(payload) + '\n');
// Blender talks a lot on its own; every reply has to survive being surrounded by it.
const noise = line => process.stdout.write(`${line}\n`);

if (argv.includes('--version')) {
  process.stdout.write(`Blender ${process.env.FAKE_BLENDER_VERSION ?? '5.2.2'} LTS\n\tbuild date: 2026-09-15\n`);
  process.exit(0);
}
if (mode === 'missing') process.exit(127);
if (process.env.FAKE_BLENDER_LOG) appendFileSync(process.env.FAKE_BLENDER_LOG, `${JSON.stringify({ argv, cwd: process.cwd() })}\n`);

noise('Read prefs: /Users/someone/Library/Application Support/Blender/5.2/config/userpref.blend');
noise('Metal API: Apple M4 Max');
if (mode === 'crash') process.exit(1);
say({ id: 0, ok: true, ready: true, blender: process.env.FAKE_BLENDER_VERSION ?? '5.2.2' });

// A GLB with one animation, so the export path is exercised all the way through glbInfo.
function glb(withClip) {
  let json = JSON.stringify({
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
    accessors: [{ count: 4, min: [-0.5, 0, -0.5], max: [0.5, 1.6, 0.5] }, { count: 6 }, { count: 2, min: [0], max: [2] }],
    ...(withClip && { animations: [{ name: 'Spin', samplers: [{ input: 2 }], channels: [] }] }),
  });
  while (json.length % 4) json += ' ';
  const body = Buffer.from(json);
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + body.length, 8);
  head.writeUInt32LE(body.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  return Buffer.concat([head, body]);
}

const scene = () => ({
  objects: [{ name: 'body', type: 'MESH', location: [0, 0, 0.8], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [1, 1, 1.6], parent: null, visible: true, faces: 6, materials: ['shell'] }],
  actions: [{ name: 'Spin', frameStart: 1, frameEnd: 48, users: ['body'], fcurves: 3 }],
  frameStart: 1, frameEnd: 48, fps: 24, engine: 'BLENDER_EEVEE', totalVertices: 8, totalFaces: 6,
  bounds: { min: [-0.5, -0.5, 0], max: [0.5, 0.5, 1.6], size: [1, 1, 1.6], center: [0, 0, 0.8] },
});

const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

createInterface({ input: process.stdin }).on('line', line => {
  if (!line.trim()) return;
  const req = JSON.parse(line);
  noise('Info: doing something Blender-ish');
  if (mode === 'hang' && req.op === 'script') return;
  switch (req.op) {
    case 'reset': return say({ id: req.id, ok: true });
    case 'info': return say({ id: req.id, ok: true, ...scene() });
    case 'script':
      return say(/boom/.test(req.code ?? '')
        ? { id: req.id, ok: false, error: 'Traceback (most recent call last):\nNameError: boom' }
        : { id: req.id, ok: true, stdout: `ran ${String(req.code ?? '').length} chars`, stderr: '' });
    case 'render':
      return say({ id: req.id, ok: true, engine: 'BLENDER_EEVEE', frame: req.frame ?? 1,
        images: (req.angles ?? [35]).map(a => ({ azimuth: a, data: PIXEL })) });
    case 'import':
      return say({ id: req.id, ok: true, imported: ['model'], actions: [], scene: scene() });
    case 'export':
      writeFileSync(req.path, glb(req.animation !== false));
      return say({ id: req.id, ok: true, path: req.path, bytes: 1, scene: scene() });
    default:
      return say({ id: req.id, ok: false, error: `Unknown op ${req.op}` });
  }
});
