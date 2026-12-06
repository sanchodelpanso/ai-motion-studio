// The recut's sound, made locally with Stable Audio 3 (MLX): a music bed per act (two takes each, picked by
// scripts/buffett2/music-cues.mjs's measures), the ambiences (storm wind, the trading floor, room tone) and the one-shot
// hits the cut asks for (docs/buffett2/plan.md, "Sound"). Files go to renders/sound/<board>/gen/ (an existing file is
// kept, so a rerun only makes what is missing); music-cues.mjs and sfx.mjs put them in the board.
//   node scripts/buffett2/sound-gen.mjs [name …]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BOARD = 'buffett-legal-loophole';
const ROOT = path.resolve(import.meta.dirname, '..', '..'), OUT = path.join(ROOT, 'renders', 'sound', BOARD, 'gen');
const SA3 = process.env.STABLE_AUDIO_DIR ? path.join(process.env.STABLE_AUDIO_DIR, 'sa3')
  : path.join(os.homedir(), 'Library', 'Application Support', 'Explanation Motion Studio', 'tools', 'stable-audio-3', 'optimized', 'mlx', 'sa3');
const UNDER = 'Instrumental only, no vocals. Even dynamics, sits quietly under narration';
const DOC = 'Cinematic investigative documentary underscore for a gripping finance video essay';
const NEG = 'vocals, singing, speech, choir, lo-fi, distorted, clipping';
export const JOBS = [
  // the beds: open (tense pulse), loophole (the driving groove), catch (the dark cello drone), pivot (the bright beat),
  // slow (the heartbeat build), printer (the grounded pulse), end (warm piano)
  { name: 'open', dit: 'medium', seconds: 60, seeds: [11, 12], prompt: `${DOC}: low tense pulsing analog synth, subtle ticking clock percussion, deep sub bass, sparse dark piano notes, minor key, suspenseful and curious, 92 BPM, no big drums. ${UNDER}` },
  { name: 'loophole', dit: 'medium', seconds: 110, seeds: [21, 22], prompt: `${DOC}: an investigative driving groove, plucked upright bass ostinato, pizzicato strings, crisp tight percussion with rimshots, shaker and ticking hi-hats, clever and sly like a heist, minor key, 104 BPM, steady energy. ${UNDER}` },
  { name: 'catch', dit: 'medium', seconds: 60, seeds: [31, 32], prompt: `${DOC}: dark tense cello drone, sustained low cello notes over a sub-bass rumble, slow ominous swells, no beat, no melody, minor key, brooding danger, a storm coming. ${UNDER}` },
  { name: 'pivot', dit: 'medium', seconds: 50, seeds: [41, 42], prompt: `${DOC}: a crisp energetic optimistic beat, bright plucked synth and pizzicato strings, tight punchy percussion, warm bass, major key, confident forward motion, 108 BPM. ${UNDER}` },
  { name: 'slow', dit: 'medium', seconds: 45, seeds: [51, 52], prompt: `${DOC}: a minimalist rising synth arpeggio over a soft heartbeat kick drum, slowly building tension, patient and hypnotic, layers gathering, 72 BPM. ${UNDER}` },
  { name: 'printer', dit: 'medium', seconds: 50, seeds: [61, 62], prompt: `${DOC}: a clean grounded pulse, steady soft kick and warm round bass, gentle muted piano chords, calm and resolved after the storm, major key, 86 BPM. ${UNDER}` },
  { name: 'end', dit: 'medium', seconds: 30, seeds: [71, 72], prompt: `${DOC}: warm understated solo felt piano, tender slow major-key chords, soft strings swelling gently underneath, emotional and resonant, 66 BPM. ${UNDER}` },
  // the last note: one chord, struck once and held
  { name: 'chord', dit: 'medium', seconds: 10, seeds: [81, 82], prompt: 'A single warm felt piano chord in C major, struck once at the very start and held with the sustain pedal, ringing out with soft natural reverb and a long slow decay, nothing else, no rhythm, no melody. Solo piano, close and intimate.' },
  // the ambiences
  { name: 'wind', dit: 'medium', seconds: 30, seeds: [91], prompt: 'Field recording of a distant hurricane: low howling wind, gusts, heavy rain on a far roof, deep low rumble, dark and ominous, no music, no voices.' },
  { name: 'floor', dit: 'medium', seconds: 14, seeds: [101], prompt: 'Field recording of a busy 1980s stock exchange trading floor: a crowd of traders shouting over each other, ringing telephones, ticker tape machines clattering fast, chaotic and loud, no music.' },
  { name: 'ticker', dit: 'sm-sfx', seconds: 6, seeds: [111], prompt: 'Old mechanical stock ticker tape machine clattering fast, paper tape rattling, close up, no music.' },
  { name: 'room', dit: 'medium', seconds: 16, seeds: [121], prompt: 'Quiet room tone of a small wood-panelled office: faint air, a very soft low hum, almost silent, no music, no voices.' },
  // the hits
  { name: 'riser', dit: 'sm-sfx', seconds: 4, seeds: [131, 132], prompt: 'A quick tense cinematic reverse swell riser building over two seconds and stopping dead, dark, no music.' },
  { name: 'drop', dit: 'sm-sfx', seconds: 4, seeds: [141, 142], prompt: 'A deep cinematic sub bass drop boom, one hit, long low tail, trailer impact.' },
  { name: 'thump', dit: 'sm-sfx', seconds: 4, seeds: [151, 152], prompt: 'A sharp deep bass thump, one short punchy low hit, dry.' },
  { name: 'tear', dit: 'sm-sfx', seconds: 4, seeds: [161, 162], prompt: 'A single sheet of paper torn quickly in one rip, close up, dry.' },
  { name: 'snap', dit: 'sm-sfx', seconds: 4, seeds: [171, 172, 173], prompt: 'A single crisp banknote snapped taut between two hands, one short paper snap, close up, dry.' },
  { name: 'burst', dit: 'sm-sfx', seconds: 4, seeds: [181, 182], prompt: 'A heavy water pipe bursting open: a deep metal clank then a rushing gush of water draining fast.' },
  { name: 'looms', dit: 'sm-sfx', seconds: 6, seeds: [191, 192], prompt: 'Loud old industrial textile looms clacking in a mill hall, fast rhythmic wooden and metal shuttle clatter, no music.' },
  { name: 'clang', dit: 'sm-sfx', seconds: 4, seeds: [201, 202], prompt: 'A heavy metallic thud: a steel factory door slammed shut, one deep resonant clang with a short echo.' },
  { name: 'stamp', dit: 'sm-sfx', seconds: 4, seeds: [211, 212], prompt: 'A single heavy rubber stamp slammed down on paper on a wooden desk, one dry thud.' },
  // the films whose own track is a narrator or nothing (scripts/buffett2/sfx.mjs plays the rest with their own sound)
  { name: 'traffic', dit: 'medium', seconds: 12, seeds: [221, 222], prompt: 'Field recording of 1950s street traffic at a crossroads seen from a roadside bank: old cars and trucks driving past one after another, engines rumbling, tyres on the road, no horns, no music, no voices.' },
  { name: 'crash', dit: 'sm-sfx', seconds: 4, seeds: [231, 232], prompt: 'A car slamming head-on into a concrete barrier: one violent crunch of metal and breaking glass, a short tail of falling debris, no music.' },
  { name: 'bottles', dit: 'sm-sfx', seconds: 6, seeds: [241, 242], prompt: 'A busy glass bottling line in a factory: rows of glass bottles clinking against each other on a conveyor, a capping machine thumping, rhythmic, no music, no voices.' },
  { name: 'wrapper', dit: 'sm-sfx', seconds: 6, seeds: [251, 252], prompt: 'A chocolate factory wrapping line: conveyor belt hum, a fast rhythmic mechanical clicking wrapper machine, crinkling foil, steady, no music, no voices.' },
];

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(OUT, { recursive: true });
  const only = process.argv.slice(2);
  for (const j of JOBS.filter(j => !only.length || only.includes(j.name))) for (const seed of j.seeds) {
    const file = path.join(OUT, `${j.name}-${seed}.wav`);
    if (existsSync(file)) continue;
    const t = Date.now(), tmp = `${file}.tmp.wav`;
    const args = ['--prompt', j.prompt, '--negative-prompt', NEG, '--dit', j.dit, '--decoder', j.dit === 'medium' ? 'same-l' : 'same-s', '--seconds', String(j.seconds), '--seed', String(seed), '--out', tmp];
    const r = spawnSync(SA3, args, { cwd: path.dirname(SA3), encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    if (r.status || !existsSync(tmp)) { console.error(`${j.name}-${seed} failed: ${(r.stderr || '').trim().split('\n').slice(-4).join(' · ')}`); continue; }
    renameSync(tmp, file);
    console.log(`${j.name}-${seed}: ${j.seconds} s in ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }
}
