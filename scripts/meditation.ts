// A guided-meditation video from a script: one still image, music made by Stable Audio 3, a voice from VoiceStudio.
//   npm run meditation -- voices                         the voice profiles saved in VoiceStudio
//   npm run meditation -- preview <voice> [--model m]    speak the first lines in one voice (to choose)
//   npm run meditation -- music [id,id] [--seed 1]       the music sections and the singing bowl (Stable Audio 3, local)
//   npm run meditation -- voice <voice> [--model m] [--speed 0.85]   speak every line (one voice per folder)
//   npm run meditation -- mix <voice>                    timeline, mix and the MP4 (image + audio)
// Everything is written to renders/meditation/<name>/ (--name, default inner-dialogue); the script is
// meditation/<name>/script.txt (format at its top).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { decodeWav, encodeWav, mixClips, type Pcm } from '../tools/wav.ts';
import { speakStudio, studioCatalog } from '../tools/voice-voicestudio.ts';
import { ROOT } from '../tools/paths.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const [step, ...rest] = positional;
const name = flag('--name') ?? 'inner-dialogue';
const SRC = path.join(ROOT, 'meditation', name), OUT = path.join(ROOT, 'renders', 'meditation', name);
const SA = process.env.STABLE_AUDIO_DIR ?? path.join(os.homedir(), 'Library', 'Application Support', 'Explanation Motion Studio', 'tools', 'stable-audio-3', 'optimized', 'mlx');

// ---- the script ----

interface Clip { n: number; id: string; text: string; part: string; pause: number; chime: boolean }
async function readScript(): Promise<Clip[]> {
  const clips: Clip[] = []; let part = '';
  for (const raw of (await readFile(path.join(SRC, 'script.txt'), 'utf8')).split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const p = /^# part (\S+)/.exec(line);
    if (p) { part = p[1]; continue; }
    if (line.startsWith('#')) continue;
    const pause = /^@(\d+(?:\.\d+)?)$/.exec(line);
    if (pause) { clips[clips.length - 1].pause += Number(pause[1]); continue; }
    const n = clips.length + 1;
    clips.push({ n, id: String(n).padStart(3, '0'), text: line, part, pause: 0, chime: part === '4' && /^Sat Chit Ananda\.$/.test(line) });
  }
  return clips;
}

// ---- the music: one section per part, crossfaded at the part's first line ----

const BASE = 'Instrumental only, no vocals, no drums, no percussion, beatless, no melody that repeats sharply, seamless loop.';
const SECTIONS: { id: string; part: string; seconds: number; prompt: string }[] = [
  { id: 'm1', part: '1', seconds: 200, prompt: `Slow ambient meditation pad with a gentle tanpura drone, warm, soft, spacious, very calm, 60 bpm feel. ${BASE}` },
  { id: 'm2', part: '2', seconds: 300, prompt: `Slow ambient pads with a subtle harmonic shift, steady meditative warmth, soft felt piano notes far apart, tanpura drone, calm and grounded. ${BASE}` },
  { id: 'm2b', part: '2b', seconds: 300, prompt: `Deeper reflective ambient pads, low warm tones, slow evolving, tanpura drone, soft felt piano, introspective and quiet. ${BASE}` },
  { id: 'm3', part: '3', seconds: 220, prompt: `Warm expansive low swell with gentle shimmer, slowly rising and falling pads, quiet strength, tanpura drone underneath, meditative. ${BASE}` },
  { id: 'm4', part: '4', seconds: 380, prompt: `A spacious serene drone, almost no melody, very sparse, deep calm, faint shimmering overtones, room for a voice, meditation. ${BASE}` },
  { id: 'm5', part: '5', seconds: 160, prompt: `Gently warming ambient pads returning with soft light and a tanpura drone, graceful and peaceful, slowly fading away. ${BASE}` },
];
const BOWL = 'A single soft tibetan singing bowl strike, warm and pure, long resonant decay, clean isolated one-shot, no music, no speech.';

function sa3(prompt: string, dit: string, decoder: string, seconds: number, seed: number, out: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(path.join(SA, 'sa3'), ['--prompt', prompt, '--dit', dit, '--decoder', decoder, '--seconds', String(seconds), '--seed', String(seed), '--out', out],
      { cwd: SA, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    let err = '';
    child.stderr.setEncoding('utf8').on('data', (c: string) => { err = (err + c).slice(-3000); });
    child.on('close', code => code === 0 && existsSync(out) ? resolve() : reject(new Error(`Stable Audio failed (${code}): ${err.split('\n').slice(-4).join(' ')}`)));
  });
}

async function music() {
  const only = rest[0] ? rest[0].split(',') : null, seed = Number(flag('--seed') ?? 1);
  await mkdir(path.join(OUT, 'music'), { recursive: true });
  for (const s of SECTIONS) {
    if (only && !only.includes(s.id)) continue;
    const seconds = Number(flag('--seconds') ?? s.seconds), file = path.join(OUT, 'music', `${s.id}.wav`);
    console.log(`music ${s.id} (part ${s.part}, ${seconds}s)…`);
    await sa3(s.prompt, 'medium', 'same-l', Math.min(380, seconds), seed, file);
  }
  if (!only || only.includes('bowl')) { console.log('singing bowl…'); await sa3(BOWL, 'sm-sfx', 'same-s', 8, seed, path.join(OUT, 'music', 'bowl.wav')); }
  console.log('done.');
}

// ---- the voice ----

async function voices() {
  const catalog = await studioCatalog(true);
  if (!catalog) throw new Error('VoiceStudio is not running (open the app).');
  console.log('voices:', catalog.voices.map(v => `${v.id} "${v.name}"`).join('  ') || '(none saved)');
  console.log('engines:', catalog.models.join(', '));
}

async function speak(voice: string, clips: Clip[], dir: string) {
  await mkdir(dir, { recursive: true });
  const model = flag('--model') ?? 'tts-1', speed = Number(flag('--speed') ?? 0.85);
  const todo = clips.filter(c => flag('--force') !== undefined || !existsSync(path.join(dir, `clip-${c.id}.wav`)));
  console.log(`VoiceStudio: ${voice} / ${model} / speed ${speed}: speaking ${todo.length} of ${clips.length} lines…`);
  await speakStudio({ model, voice, speed, clips: todo.map(c => ({ id: c.id, text: c.text, speed, out: path.join(dir, `clip-${c.id}.wav`) })), onClip: e => console.log(`  ${e.id}  ${e.seconds}s`) });
}

// ---- the mix ----

function ffmpeg(a: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg failed (${code})`)));
  });
}
const probe = (file: string) => new Promise<number>((resolve, reject) => {
  const child = spawn('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  let out = ''; child.stdout.on('data', d => { out += d; });
  child.on('close', code => code === 0 ? resolve(Number(out)) : reject(new Error('ffprobe failed')));
});

async function mix(voice: string) {
  const clips = await readScript(), dir = path.join(OUT, 'voice', voice), LEAD = 8, GAP = 0.6, XF = 8, TAIL = 14;
  const parts: { pcm: Pcm; start: number }[] = [], chimes: number[] = [], partStart: Record<string, number> = {}, timeline: object[] = [];
  let t = LEAD, rate = 0;
  for (const c of clips) {
    const file = path.join(dir, `clip-${c.id}.wav`);
    if (!existsSync(file)) throw new Error(`Line ${c.id} is not spoken yet: npm run meditation -- voice ${voice}`);
    const pcm = decodeWav(await readFile(file)); rate = pcm.rate;
    const seconds = pcm.samples.length / pcm.rate;
    partStart[c.part] ??= t;
    parts.push({ pcm, start: t });
    if (c.chime) chimes.push(t + seconds + 0.4);
    timeline.push({ id: c.id, part: c.part, start: +t.toFixed(2), end: +(t + seconds).toFixed(2), text: c.text });
    t += seconds + (c.pause || GAP);
  }
  const speechEnd = t, total = speechEnd + TAIL;
  await writeFile(path.join(OUT, `timeline-${voice}.json`), JSON.stringify({ voice, parts: partStart, chimes, seconds: total, clips: timeline }, null, 1));
  await mkdir(path.join(OUT, 'mix'), { recursive: true });
  const voiceWav = path.join(OUT, 'mix', `voice-${voice}.wav`);
  await writeFile(voiceWav, encodeWav(mixClips(parts, total)));
  console.log(`voice track ${(total / 60).toFixed(1)} min (speech ends ${(speechEnd / 60).toFixed(1)} min)`);

  // Music sections: each runs from its part's first line (less half a crossfade) to the next part's.
  const inputs: string[] = [], graph: string[] = [], labels: string[] = [];
  for (const [i, s] of SECTIONS.entries()) {
    const file = path.join(OUT, 'music', `${s.id}.wav`);
    if (!existsSync(file)) throw new Error(`Music ${s.id} is missing: npm run meditation -- music`);
    const start = i === 0 ? 0 : partStart[s.part] - XF / 2, end = i === SECTIONS.length - 1 ? total : partStart[SECTIONS[i + 1].part] + XF / 2, len = end - start;
    const have = await probe(file);
    if (len > have + 0.5) throw new Error(`Music ${s.id} is ${have.toFixed(0)} s but part ${s.part} needs ${len.toFixed(0)} s: npm run meditation -- music ${s.id} --seconds ${Math.min(380, Math.ceil(len + 10))}${len > 380 ? ' (over 380 s: split the part)' : ''}`);
    inputs.push('-i', file);
    const fi = i === 0 ? 10 : XF, fo = i === SECTIONS.length - 1 ? TAIL - 2 : XF;
    graph.push(`[${i}:a]aformat=channel_layouts=stereo,atrim=0:${len.toFixed(2)},asetpts=PTS-STARTPTS,afade=t=in:d=${fi},afade=t=out:st=${(len - fo).toFixed(2)}:d=${fo},adelay=${Math.round(start * 1000)}|${Math.round(start * 1000)}[m${i}]`);
    labels.push(`[m${i}]`);
  }
  graph.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0,loudnorm=I=-31:TP=-9:LRA=14[bed]`);
  const n = SECTIONS.length;
  inputs.push('-i', voiceWav);
  graph.push(`[${n}:a]aformat=channel_layouts=stereo,loudnorm=I=-17:TP=-2:LRA=7[vo]`);
  let mixIn = '[bed][vo]', count = 2;
  const bowl = path.join(OUT, 'music', 'bowl.wav');
  if (chimes.length && existsSync(bowl)) {
    // One input per chime (asplit + amix cut the mix short); the strike peaks at -12 dBFS, so +6 dB puts it just above the bed.
    chimes.forEach((at, i) => {
      inputs.push('-i', bowl);
      graph.push(`[${n + 1 + i}:a]aformat=channel_layouts=stereo,volume=6dB,adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)}[c${i}]`);
      mixIn += `[c${i}]`; count++;
    });
  }
  graph.push(`${mixIn}amix=inputs=${count}:normalize=0:duration=longest,alimiter=limit=0.95,atrim=0:${total.toFixed(2)}[out]`);
  await writeFile(path.join(OUT, 'mix', 'graph.txt'), `${inputs.join(' ')}\n${graph.join(';\n')}\n`);
  const mixFile = path.join(OUT, `mix-${voice}.wav`);
  await ffmpeg([...inputs, '-filter_complex', graph.join(';'), '-map', '[out]', '-ar', '44100', mixFile]);
  console.log('mix →', mixFile);

  const image = flag('--image') ?? path.join(OUT, 'image', 'cover.png');
  if (!existsSync(image)) { console.log(`no ${image}: audio only.`); return; }
  const video = path.join(OUT, `${name}-${voice}.mp4`);
  await ffmpeg(['-loop', '1', '-framerate', '2', '-i', image, '-i', mixFile,
    '-vf', `scale=1920:1080:flags=lanczos,format=yuv420p,fade=t=in:d=4,fade=t=out:st=${(total - 8).toFixed(2)}:d=8`, '-r', '24',
    '-c:v', 'libx264', '-tune', 'stillimage', '-crf', '18', '-c:a', 'aac', '-b:a', '256k', '-t', total.toFixed(2), '-movflags', '+faststart', video]);
  console.log('video →', video);
}

async function main() {
  if (step === 'voices') return voices();
  if (step === 'music') return music();
  if (step === 'preview') {
    const voice = rest[0]; if (!voice) throw new Error('npm run meditation -- preview <voice>');
    const clips = (await readScript()).slice(0, 3);
    await speak(voice, clips, path.join(OUT, 'preview', voice));
    return console.log(`listen: ${path.join(OUT, 'preview', voice)}`);
  }
  if (step === 'voice') { const v = rest[0]; if (!v) throw new Error('npm run meditation -- voice <voice>'); return speak(v, await readScript(), path.join(OUT, 'voice', v)); }
  if (step === 'mix') { const v = rest[0]; if (!v) throw new Error('npm run meditation -- mix <voice>'); return mix(v); }
  console.log('Steps: voices | preview <voice> | music | voice <voice> | mix <voice>');
}
main().catch(e => { console.error(`✗ ${(e as Error).message}`); process.exit(1); });
