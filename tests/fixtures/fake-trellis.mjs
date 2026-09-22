#!/usr/bin/env node
// Stands in for trellis2mlx's Python in tests: `<this> generate.py --image … --output …` prints the same
// stage banners and writes a small GLB, so no weights or GPU time are needed.
import { appendFileSync, writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const arg = name => argv[argv.indexOf(name) + 1];
if (process.env.FAKE_TRELLIS_LOG) appendFileSync(process.env.FAKE_TRELLIS_LOG, `${JSON.stringify({ argv, cwd: process.cwd(), pythonpath: process.env.PYTHONPATH })}\n`);

const mode = process.env.FAKE_TRELLIS_MODE ?? 'ok';
const say = line => process.stdout.write(`${line}\n`);
say(`  Preprocessing ${arg('--image')}...`);
say('=== Stage 1: Sparse Structure ===');
process.stderr.write('Sampling:  50%|█████     | 3/6 [00:01<00:01]\rSampling: 100%|██████████| 6/6 [00:02<00:00]\n');
if (mode === 'hang') setInterval(() => {}, 1000);
else if (mode === 'fail') {
  say('  MLX DINOv3 failed (weights not found), trying PyTorch...');
  process.stderr.write('RuntimeError: Image feature extraction failed for \'input.png\'.\n');
  process.exit(1);
} else {
  for (const banner of ['Stage 2a: LR Shape Latent', 'Stage 3: Decode Shape', 'Mesh Extraction', 'Stage 4: Texture SLat', 'Stage 5: Texture Decode', 'Stage 6: Texture Baking']) say(`=== ${banner} ===`);
  // A GLB container with only its JSON chunk: bounds come from the accessor min/max.
  let json = JSON.stringify({
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] }],
    accessors: [{ count: 4, min: [-0.3, -0.5, -0.2], max: [0.3, 0.5, 0.2] }, { count: 6 }],
  });
  while (json.length % 4) json += ' ';
  const body = Buffer.from(json);
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + body.length, 8);
  head.writeUInt32LE(body.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  writeFileSync(arg('--output'), Buffer.concat([head, body]));
  say(`\n  Saved: ${arg('--output')} (0.0MB)`);
  say('\nTotal: 1.2s');
}
