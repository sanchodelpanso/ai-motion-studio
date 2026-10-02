#!/usr/bin/env node
// Stands in for Blender in tests: answers `--version`, and in `--background --python <bridge>` mode speaks
// the bridge's line protocol, so the session, the MCP server and the build job can be tested without
// starting a real Blender. FAKE_BLENDER_MODE picks the behaviour to exercise.
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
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
const record = entry => { if (process.env.FAKE_BLENDER_LOG) appendFileSync(process.env.FAKE_BLENDER_LOG, `${JSON.stringify(entry)}\n`); };
record({ argv, cwd: process.cwd() });

// A 16 × 16 grey JPEG, real enough for ffmpeg to encode a preview from.
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYyLjExLjEwMAD/2wBDAAgUFBcUFxsbGxsbGyAeICEhISAgICAhISEkJCQqKiokJCQhISQkKCgqKi4vLisrKisvLzIyMjw8OTlGRkhWVmf/xABKAAEAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAAAAAAAAAAAAAAABEAEAAAAAAAAAAAAAAAAAAAAAEQEAAAAAAAAAAAAAAAAAAAAA/8AAEQgAEAAQAwEiAAIRAAMRAP/aAAwDAQACEQMRAD8AAAP/2Q==', 'base64');

// `blender -b shot.blend --python-expr <setup> -a`: the command-line render of a shot. The setup carries the
// frame count and the output folder as JSON; each frame is "Saved" the way Blender reports it.
if (argv.includes('-a')) {
  const expr = argv[argv.indexOf('--python-expr') + 1] ?? '';
  const settings = JSON.parse(JSON.parse(/json\.loads\((".*?")\)\n/.exec(expr)[1]));
  noise(`Read blend: "${argv[argv.indexOf('-b') + 2]}"`);
  // A shot with nothing to render: the setup prints its marker and raises, and --python-exit-code ends Blender.
  if (mode === 'render-empty') {
    noise(/print\("([^"]+)"/.exec(expr)[1]);
    process.exit(Number(argv[argv.indexOf('--python-exit-code') + 1]));
  }
  // A shot of a sequence renders its range of the timeline, and Blender names each frame by its number there.
  const frames = mode === 'render-short' ? settings.frames - 1 : settings.frames, first = settings.first ?? 1;
  for (let f = first; f < first + frames; f++) {
    const file = `${settings.out}${String(f).padStart(4, '0')}.${settings.ext}`;
    writeFileSync(file, JPEG);
    noise(`00:00.0${f}  render           | Fra: ${f} | Rendering 16 / 16 samples`);
    noise(`00:00.0${f}  render           | Saved: '${file}'`);
  }
  if (mode === 'render-short') noise('00:00.99  render           | Error: Cannot render, no camera');
  process.exit(0);
}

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

/** What the open shot adds to the scene info, once one is open. */
let shot = {};

const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

createInterface({ input: process.stdin }).on('line', line => {
  if (!line.trim()) return;
  const req = JSON.parse(line);
  noise('Info: doing something Blender-ish');
  if (mode === 'hang' && req.op === 'script') return;
  record({ op: req.op, ...(req.path && { path: req.path }), ...(req.fresh !== undefined && { fresh: req.fresh }), ...(req.frames !== undefined && { frames: req.frames }), ...(req.shots && { shots: req.shots.length }) });
  switch (req.op) {
    case 'reset': return say({ id: req.id, ok: true });
    case 'shot_open': {
      const existing = existsSync(req.path) && !req.fresh;
      shot = { frameEnd: req.frames, fps: req.fps, camera: 'Shot Camera', resolution: [req.width, req.height], physics: [], file: req.path,
        // A sequence: a marker on each shot's first frame; the first shot has a camera bound to it.
        markers: (req.shots ?? []).map((s, i) => ({ name: `${String(s.n).padStart(2, '0')} ${s.id}`, frame: s.start, camera: i === 0 ? 'Cam 01' : null })) };
      return say({ id: req.id, ok: true, existing, ...scene(), ...shot, file: existing ? req.path : '' });
    }
    case 'save':
      mkdirSync(path.dirname(req.path), { recursive: true });
      writeFileSync(req.path, `fake blend ${Date.now()}`);
      return say({ id: req.id, ok: true, path: req.path, bytes: 20 });
    case 'view':
      return say({ id: req.id, ok: true, engine: req.engine ?? 'BLENDER_EEVEE', images: (req.frames ?? [1]).map(frame => ({ frame, data: PIXEL })) });
    case 'bake':
      return say({ id: req.id, ok: true, physics: [{ object: null, type: 'RIGID_BODY', baked: true }], frames: [1, 48], seconds: 0.2 });
    case 'info': {
      // A crowded shot: a grid of pixel blocks, each with its own pop-in action.
      const crowd = mode === 'crowd' ? Array.from({ length: 48 }, (_, i) => `px_r${String(Math.floor(i / 8)).padStart(2, '0')}_c${String(i % 8).padStart(2, '0')}`) : [];
      const info = { ...scene(), ...shot };
      return say({ id: req.id, ok: true, ...info,
        objects: [...info.objects, ...crowd.map((name, i) => ({ name, type: 'MESH', location: [i % 8, 0, Math.floor(i / 8)], rotation: [0, 0, 0], scale: [1, 1, 1], dimensions: [0.9, 0.9, 0.9], parent: null, visible: true, faces: 6, materials: ['clay'] }))],
        actions: [...info.actions, ...crowd.map(name => ({ name: `${name}Action`, frameStart: 1, frameEnd: 151, users: [name], fcurves: 3 }))] });
    }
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
