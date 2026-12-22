// The board's whole export mix (voice, music, demos, effects) as a WAV, by the app's own mixer: to lay on an export that has the
// voice only (scripts/export-video.ts does not ask for music).   node --import tsx scripts/ai-music/sim/full-mix.ts out.wav
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { resolveProgram } from '../../../src/editor/program.ts';
import * as mixdown from '../../../tools/mixdown.ts';
const B = 'ai-music-explained-sim', R = path.resolve(import.meta.dirname, '../../..') + '/';
const read = async (f: string) => JSON.parse(await readFile(R + f, 'utf8'));
const program = resolveProgram(await read(`storyboards/${B}.json`), { voice: await read(`renders/voice/${B}/manifest.json`), sound: await read(`renders/sound/${B}/manifest.json`) });
const m = await mixdown.mixProgram(program, { voice: R + `renders/voice/${B}`, sound: R + `renders/sound/${B}` }, { from: 0, to: program.duration, on: { voice: true, music: true, effects: true }, voiceLevel: 1 } as never);
const n = m.left.length, data = new Float32Array(n * 2); for (let i = 0; i < n; i++) { data[i * 2] = m.left[i]; data[i * 2 + 1] = m.right[i]; }
await writeFile(process.argv[2], Buffer.from(data.buffer)); console.log(n / m.rate, 's at', m.rate);
