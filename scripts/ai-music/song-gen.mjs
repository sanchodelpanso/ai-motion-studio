// The AI-music video's running example: one three-minute instrumental from the nine-word prompt, made locally with
// Stable Audio 3 Medium (MLX). Two prompt sets, several seeds each:
//   exact: the nine words exactly as the video shows them typed (the honest take, if it sounds good)
//   rich:  the nine words plus a description of the instruments and form (a fallback if "exact" comes out vague)
// Files go to renders/sound/ai-music/gen/<set>-<seed>.wav; an existing file is kept, so a rerun only makes what is missing.
//   node scripts/ai-music/song-gen.mjs [set …]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..', '..'), OUT = path.join(ROOT, 'renders', 'sound', 'ai-music', 'gen');
const SA3 = process.env.STABLE_AUDIO_DIR ? path.join(process.env.STABLE_AUDIO_DIR, 'sa3')
  : path.join(os.homedir(), 'Library', 'Application Support', 'Explanation Motion Studio', 'tools', 'stable-audio-3', 'optimized', 'mlx', 'sa3');
export const PROMPT = 'an eighties synthpop sea shanty about losing the Wi-Fi';
const NEG = 'vocals, singing, speech, choir, lo-fi, distorted, clipping, muffled';
export const JOBS = [
  { name: 'exact', seconds: 180, seeds: [1, 2, 3, 4], prompt: PROMPT },
  { name: 'rich', seconds: 180, seeds: [11, 12, 13, 14], prompt: `${PROMPT[0].toUpperCase()}${PROMPT.slice(1)}: a swaying sea shanty melody on accordion and fiddle over bright 1980s analog synths, gated-reverb drums, a punchy synth bass and stomping claps, a catchy hook that comes back as a chorus, verse and chorus, major key, 112 BPM. Instrumental only, no vocals.` },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(OUT, { recursive: true });
  const only = process.argv.slice(2);
  for (const j of JOBS.filter(j => !only.length || only.includes(j.name))) for (const seed of j.seeds) {
    const file = path.join(OUT, `${j.name}-${seed}.wav`);
    if (existsSync(file)) continue;
    const t = Date.now(), tmp = `${file}.tmp.wav`;
    const args = ['--prompt', j.prompt, '--negative-prompt', NEG, '--dit', 'medium', '--decoder', 'same-l', '--seconds', String(j.seconds), '--seed', String(seed), '--out', tmp];
    const r = spawnSync(SA3, args, { cwd: path.dirname(SA3), encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    if (r.status !== 0 || !existsSync(tmp)) { console.error(`${j.name}-${seed}: failed\n${(r.stderr || '').slice(-1500)}`); continue; }
    renameSync(tmp, file);
    console.log(`${j.name}-${seed}: ${((Date.now() - t) / 1000).toFixed(1)} s → ${path.relative(ROOT, file)}`);
  }
}
