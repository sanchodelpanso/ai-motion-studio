// Mixes stretches of the board exactly as the export does and prints their loudness, whole and per bus; --save writes WAVs.
//   node --import tsx scripts/ai-music/sim/mix-check.ts 208-212 245-251 [--save <dir>]
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { resolveProgram } from '../../../src/editor/program.ts';
import { mixProgram, type Stereo } from '../../../tools/mixdown.ts';
const B = 'ai-music-explained-sim', R = path.resolve(import.meta.dirname, '../../..') + '/';
const args = process.argv.slice(2), at = args.indexOf('--save'), save = at >= 0 ? args.splice(at, 2)[1] : null;
const read = async (f: string) => JSON.parse(await readFile(R + f, 'utf8'));
const program = resolveProgram(await read(`storyboards/${B}.json`), { voice: await read(`renders/voice/${B}/manifest.json`), sound: await read(`renders/sound/${B}/manifest.json`) });
const dirs = { voice: R + `renders/voice/${B}`, sound: R + `renders/sound/${B}` };
const db = (m: Stereo) => { let s = 0, p = 0; for (const c of [m.left, m.right]) for (const v of c) { s += v * v; p = Math.max(p, Math.abs(v)); } return `${(10 * Math.log10(s / (2 * m.left.length) + 1e-12)).toFixed(1)} dB (peak ${(20 * Math.log10(p + 1e-9)).toFixed(1)})`; };
console.log('buses', JSON.stringify(program.buses), 'duration', program.duration);
for (const a of args) {
  const [from, to] = a.split('-').map(Number);
  const all = await mixProgram(program, dirs, { from, to });
  console.log(`${a}: all ${db(all)} · voice ${db(await mixProgram(program, dirs, { from, to, on: { music: false, effects: false } }))} · music ${db(await mixProgram(program, dirs, { from, to, on: { voice: false, effects: false } }))}`);
  if (save) {
    const n = all.left.length, buf = Buffer.alloc(44 + n * 4);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
    buf.writeUInt32LE(all.rate, 24); buf.writeUInt32LE(all.rate * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
    const s16 = (v: number) => Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
    for (let i = 0; i < n; i++) { buf.writeInt16LE(s16(all.left[i]), 44 + i * 4); buf.writeInt16LE(s16(all.right[i]), 46 + i * 4); }
    await writeFile(path.join(save, `mix-${a}.wav`), buf);
  }
}
