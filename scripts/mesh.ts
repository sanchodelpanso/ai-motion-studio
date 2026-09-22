// The mesh library from the terminal: build a textured mesh from a picture with TRELLIS.2, or add a GLB.
//   npm run mesh -- photo.png [--label "a toy robot"] [--quality draft|standard|high] [--seed 42]
//   npm run mesh -- --import model.glb [--label "a toy robot"]
//   npm run mesh -- --list
// Then animate one: npm run generate -- "hops in and spins" --mesh <name>
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { TRELLIS_QUALITIES, type MeshFile, type TrellisQuality } from '../src/generator/trellis.ts';
import { listMeshes, saveMesh } from '../tools/mesh-store.ts';
import { runTrellis, trellisProblems } from '../tools/trellis.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const bytes = (b: Buffer) => new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
const describe = (m: MeshFile) => `${m.name}  "${m.label}"  ${m.src}  size [${m.size.join(', ')}]  ${m.triangles} triangles  ${m.source}${m.seconds ? ` in ${m.seconds}s` : ''}`;

async function main() {
  if (args.includes('--list')) {
    const meshes = await listMeshes();
    console.log(meshes.length ? meshes.map(describe).join('\n') : 'No meshes yet in scenes/models/.');
    return 0;
  }
  const glb = flag('--import');
  if (glb) {
    const mesh = await saveMesh({ glb: bytes(await readFile(glb)), label: flag('--label') ?? path.basename(glb).replace(/\.glb$/i, '').replace(/[-_]+/g, ' '), source: 'import' });
    console.log(`Added ${describe(mesh)}\nAnimate it: npm run generate -- "hops in and spins" --mesh ${mesh.name}`);
    return 0;
  }
  const picture = positional[0];
  if (!picture) {
    console.log('Usage: npm run mesh -- <picture> [--label "what it is"] [--quality draft|standard|high] [--seed n]\n       npm run mesh -- --import <file.glb> [--label "what it is"]\n       npm run mesh -- --list');
    return 1;
  }
  const problems = trellisProblems();
  if (problems.length) {
    for (const p of problems) console.error(`✗ ${p.message}${p.fix ? `\n  ${p.fix}` : ''}${p.link ? `\n  ${p.link}` : ''}`);
    return 1;
  }
  const quality = (flag('--quality') ?? 'standard') as TrellisQuality;
  if (!TRELLIS_QUALITIES.some(q => q.id === quality)) { console.error(`--quality must be one of ${TRELLIS_QUALITIES.map(q => q.id).join(', ')}`); return 1; }
  const label = flag('--label') ?? path.basename(picture).replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ');
  const started = Date.now();
  const elapsed = () => `${Math.round((Date.now() - started) / 1000)}s`;
  console.log(`TRELLIS.2 (${quality}) is building "${label}" from ${picture}…`);
  const mesh = await runTrellis({
    image: bytes(await readFile(picture)), label, quality, seed: flag('--seed') ? Number(flag('--seed')) : undefined,
    onStage: s => console.log(`  [${s.index || '?'}/${s.total}] ${s.label}  (${elapsed()})`),
  });
  console.log(`Saved ${describe(mesh)}\nAnimate it: npm run generate -- "hops in and spins" --mesh ${mesh.name}`);
  return 0;
}

main().then(code => process.exit(code), e => { console.error((e as Error).message); process.exit(1); });
