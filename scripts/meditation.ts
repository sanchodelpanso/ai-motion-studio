// A guided-meditation video from a script: one still image, music made by Stable Audio 3, a voice from VoiceStudio.
//   npm run meditation -- voices                         the voice profiles saved in VoiceStudio
//   npm run meditation -- preview <voice>                speak the first lines in one voice (to choose)
//   npm run meditation -- voice <voice> [--speed 0.85] [--seed 7] [--force]   speak every line (one voice per folder)
//   npm run meditation -- timeline <voice>               when every line and part falls (needed to size the music)
//   npm run meditation -- music [id,id] [--for <voice>]  the music sections and the singing bowl (Stable Audio 3, local)
//   npm run meditation -- mix <voice>                    the mix and the MP4 (image + audio)
// Every step takes --name (default inner-dialogue). The script is meditation/<name>/script.txt (format at its top),
// optional meditation/<name>/music.json (sections: [{ id, part, prompt }]); everything made goes to renders/meditation/<name>/.
//
// One voice throughout: every line is spoken by the same engine (voxcpm2, a cloning engine, whose timbre drifts
// from line to line) with the same seed and speed; each line is then compared with the voice's average sound
// (scripts/meditation-feat.py) and a line that sounds off is spoken again with other seeds, the closest kept.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { decodeWav, encodeWav, mixClips, trimEdges, type Pcm } from '../tools/wav.ts';
import { studioCatalog, studioUrl } from '../tools/voice-voicestudio.ts';
import { ROOT } from '../tools/paths.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const [step, ...rest] = positional;
const name = flag('--name') ?? 'inner-dialogue';
const SRC = path.join(ROOT, 'meditation', name), OUT = path.join(ROOT, 'renders', 'meditation', name);
const SA = process.env.STABLE_AUDIO_DIR ?? path.join(os.homedir(), 'Library', 'Application Support', 'Explanation Motion Studio', 'tools', 'stable-audio-3', 'optimized', 'mlx');
const PYTHON = process.env.VTRACER_PYTHON ?? path.join(os.homedir(), '.local', 'vtracer', '.venv', 'bin', 'python');
const LEAD = 8, GAP = 0.6, XF = 8, TAIL = 14;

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
    const n = clips.length + 1, mark = /\s*\{chime\}$/.test(line);
    clips.push({ n, id: String(n).padStart(3, '0'), text: line.replace(/\s*\{chime\}$/, ''), part, pause: 0,
      // The first video's rule, from before the marker: every lone "Sat Chit Ananda." in part 4.
      chime: mark || (name === 'inner-dialogue' && part === '4' && line === 'Sat Chit Ananda.') });
  }
  return clips;
}

// ---- the music: one section per part (or run of parts), crossfaded where its first line starts ----

const BASE = 'Instrumental only, no vocals, no drums, no percussion, beatless, no melody that repeats sharply, seamless loop.';
const BUILTIN: Section[] = [
  { id: 'm1', part: '1', seconds: 200, prompt: `Slow ambient meditation pad with a gentle tanpura drone, warm, soft, spacious, very calm, 60 bpm feel. ${BASE}` },
  { id: 'm2', part: '2', seconds: 300, prompt: `Slow ambient pads with a subtle harmonic shift, steady meditative warmth, soft felt piano notes far apart, tanpura drone, calm and grounded. ${BASE}` },
  { id: 'm2b', part: '2b', seconds: 300, prompt: `Deeper reflective ambient pads, low warm tones, slow evolving, tanpura drone, soft felt piano, introspective and quiet. ${BASE}` },
  { id: 'm3', part: '3', seconds: 220, prompt: `Warm expansive low swell with gentle shimmer, slowly rising and falling pads, quiet strength, tanpura drone underneath, meditative. ${BASE}` },
  { id: 'm4', part: '4', seconds: 380, prompt: `A spacious serene drone, almost no melody, very sparse, deep calm, faint shimmering overtones, room for a voice, meditation. ${BASE}` },
  { id: 'm5', part: '5', seconds: 160, prompt: `Gently warming ambient pads returning with soft light and a tanpura drone, graceful and peaceful, slowly fading away. ${BASE}` },
];
interface Section { id: string; part: string; seconds?: number; prompt: string }
async function sections(): Promise<Section[]> {
  const file = path.join(SRC, 'music.json');
  return existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) as Section[] : BUILTIN;
}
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

interface Timeline { voice: string; parts: Record<string, number>; chimes: number[]; seconds: number; clips: { id: string; part: string; start: number; end: number; text: string }[] }
const timelinePath = (voice: string) => path.join(OUT, `timeline-${voice}.json`);
/** Where each section runs, from its part's first line (less half a crossfade) to the next section's. */
function spans(list: Section[], t: Timeline) {
  return list.map((s, i) => {
    const start = i === 0 ? 0 : t.parts[s.part] - XF / 2, end = i === list.length - 1 ? t.seconds : t.parts[list[i + 1].part] + XF / 2;
    return { start, end, len: end - start };
  });
}

async function music() {
  const only = rest[0] ? rest[0].split(',') : null, seed = Number(flag('--seed') ?? 1), list = await sections();
  const voice = flag('--for'), t = voice ? JSON.parse(await readFile(timelinePath(voice), 'utf8')) as Timeline : null, sp = t ? spans(list, t) : null;
  await mkdir(path.join(OUT, 'music'), { recursive: true });
  for (const [i, s] of list.entries()) {
    if (only && !only.includes(s.id)) continue;
    // Sized from the voice's timeline when there is one (a little over, for the fades); else the section's own guess.
    const want = Number(flag('--seconds') ?? (sp ? Math.ceil(sp[i].len + 6) : s.seconds ?? 300));
    if (want > 380) throw new Error(`Section ${s.id} needs ${want} s but Stable Audio makes at most 380: split its part in script.txt and music.json.`);
    console.log(`music ${s.id} (part ${s.part}, ${Math.max(10, want)}s)…`);
    await sa3(s.prompt, 'medium', 'same-l', Math.max(10, want), seed, path.join(OUT, 'music', `${s.id}.wav`));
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

/** One line in one seed. fetch rather than the app's wrapper: that one sends no seed. */
async function speakOne(voice: string, text: string, speed: number, seed: number): Promise<Pcm> {
  const model = flag('--model') ?? 'voxcpm2';
  const res = await fetch(`${studioUrl()}/v1/audio/speech`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...(process.env.VOICESTUDIO_API_KEY && { Authorization: `Bearer ${process.env.VOICESTUDIO_API_KEY}` }) },
    body: JSON.stringify({ model, voice, input: text, speed, seed, response_format: 'wav' }), signal: AbortSignal.timeout(900_000),
  }).catch(() => { throw new Error('VoiceStudio is not running (open the app).'); });
  if (!res.ok) throw new Error(`VoiceStudio could not speak "${text.slice(0, 50)}…" (${res.status}): ${(await res.text()).slice(0, 300)}`);
  const { rate, samples } = trimEdges(decodeWav(Buffer.from(await res.arrayBuffer())));
  return { rate, samples };
}

interface Feat { file: string; seconds: number; mel: number[]; f0: number | null }
function features(files: string[]): Promise<Feat[]> {
  return new Promise((resolve, reject) => {
    const child = spawn(PYTHON, [path.join(ROOT, 'scripts', 'meditation-feat.py'), ...files], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; }); child.stderr.on('data', d => { err = (err + d).slice(-2000); });
    child.on('close', code => { try { resolve(JSON.parse(out)); } catch { reject(new Error(`Voice check failed (${code}): ${err.trim().split('\n').pop()}`)); } });
  });
}
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
/** How far lines sit from the voice's average sound (timbre, plus pitch when both have one). */
function scores(feats: Feat[]) {
  const long = feats.filter(f => f.seconds >= 4), ref = long.length >= 3 ? long : feats;
  const target = ref[0].mel.map((_, i) => median(ref.map(f => f.mel[i]))), f0 = median(ref.flatMap(f => f.f0 ? [f.f0] : []));
  return new Map(feats.map(f => [f.file, Math.sqrt(f.mel.reduce((s, v, i) => s + (v - target[i]) ** 2, 0) / f.mel.length) + (f.f0 && f0 ? 2 * Math.abs(Math.log2(f.f0 / f0)) : 0)]));
}

async function speak(voice: string, clips: Clip[], dir: string) {
  await mkdir(dir, { recursive: true });
  const speed = Number(flag('--speed') ?? 0.85), seed = Number(flag('--seed') ?? 7), force = args.includes('--force');
  const file = (c: Clip) => path.join(dir, `clip-${c.id}.wav`);
  const todo = clips.filter(c => force || !existsSync(file(c)));
  console.log(`VoiceStudio: ${voice} / ${flag('--model') ?? 'voxcpm2'} / speed ${speed} / seed ${seed}: speaking ${todo.length} of ${clips.length} lines…`);
  const picks = existsSync(path.join(dir, 'picks.json')) ? JSON.parse(await readFile(path.join(dir, 'picks.json'), 'utf8')) as Record<string, number> : {};
  for (const c of todo) {
    const pcm = await speakOne(voice, c.text, speed, seed);
    await writeFile(file(c), encodeWav(pcm)); picks[c.id] = seed;
    console.log(`  ${c.id}  ${(pcm.samples.length / pcm.rate).toFixed(1)}s`);
  }
  // Which lines sound off against the voice's average? Other seeds, the closest kept.
  const all = await features(clips.map(file)), s0 = scores(all), med = median([...s0.values()]), limit = Math.max(1.0, 1.4 * med);
  console.log(`voice check: median distance ${med.toFixed(2)}, re-speaking lines over ${limit.toFixed(2)}`);
  for (const c of clips) {
    let best = s0.get(file(c))!;
    if (best <= limit) continue;
    for (let k = 1; k <= 6 && best > limit; k++) {
      const alt = path.join(dir, `try.wav`), pcm = await speakOne(voice, c.text, speed, seed + k);
      await writeFile(alt, encodeWav(pcm));
      const [f] = await features([alt]), d = scores([...all.filter(x => x.file !== file(c)), { ...f, file: alt }]).get(alt)!;
      console.log(`  ${c.id} seed ${seed + k}: ${d.toFixed(2)} (was ${best.toFixed(2)})`);
      if (d < best) { best = d; await writeFile(file(c), encodeWav(pcm)); picks[c.id] = seed + k; }
    }
  }
  await writeFile(path.join(dir, 'picks.json'), JSON.stringify(picks, null, 1));
  const final = scores(await features(clips.map(file)));
  console.log(`voice check after: median ${median([...final.values()]).toFixed(2)}, worst ${Math.max(...final.values()).toFixed(2)}`);
}

// ---- the timeline and the mix ----

async function timeline(voice: string): Promise<{ t: Timeline; parts: { pcm: Pcm; start: number }[] }> {
  const clips = await readScript(), dir = path.join(OUT, 'voice', voice);
  const parts: { pcm: Pcm; start: number }[] = [], chimes: number[] = [], partStart: Record<string, number> = {}, list: Timeline['clips'] = [];
  let t = LEAD;
  for (const c of clips) {
    const file = path.join(dir, `clip-${c.id}.wav`);
    if (!existsSync(file)) throw new Error(`Line ${c.id} is not spoken yet: npm run meditation -- voice ${voice}`);
    const pcm = decodeWav(await readFile(file)), seconds = pcm.samples.length / pcm.rate;
    partStart[c.part] ??= t;
    parts.push({ pcm, start: t });
    if (c.chime) chimes.push(t + seconds + 0.4);
    list.push({ id: c.id, part: c.part, start: +t.toFixed(2), end: +(t + seconds).toFixed(2), text: c.text });
    t += seconds + (c.pause || GAP);
  }
  const result: Timeline = { voice, parts: partStart, chimes, seconds: t + TAIL, clips: list };
  await mkdir(OUT, { recursive: true });
  await writeFile(timelinePath(voice), JSON.stringify(result, null, 1));
  console.log(`timeline: ${(result.seconds / 60).toFixed(1)} min (speech ends ${(t / 60).toFixed(1)} min)`);
  return { t: result, parts };
}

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
  const { t: tl, parts } = await timeline(voice), list = await sections(), total = tl.seconds, chimes = tl.chimes;
  await mkdir(path.join(OUT, 'mix'), { recursive: true });
  const voiceWav = path.join(OUT, 'mix', `voice-${voice}.wav`);
  await writeFile(voiceWav, encodeWav(mixClips(parts, total)));

  const inputs: string[] = [], graph: string[] = [], labels: string[] = [], sp = spans(list, tl);
  for (const [i, s] of list.entries()) {
    const file = path.join(OUT, 'music', `${s.id}.wav`);
    if (!existsSync(file)) throw new Error(`Music ${s.id} is missing: npm run meditation -- music --for ${voice}`);
    const { start, len } = sp[i], have = await probe(file);
    if (len > have + 0.5) throw new Error(`Music ${s.id} is ${have.toFixed(0)} s but part ${s.part} needs ${len.toFixed(0)} s: npm run meditation -- music ${s.id} --for ${voice}`);
    inputs.push('-i', file);
    const fi = i === 0 ? 10 : XF, fo = i === list.length - 1 ? TAIL - 2 : XF, ms = Math.round(start * 1000);
    graph.push(`[${i}:a]aformat=channel_layouts=stereo,atrim=0:${len.toFixed(2)},asetpts=PTS-STARTPTS,afade=t=in:d=${fi},afade=t=out:st=${(len - fo).toFixed(2)}:d=${fo},adelay=${ms}|${ms}[m${i}]`);
    labels.push(`[m${i}]`);
  }
  graph.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0,loudnorm=I=-31:TP=-9:LRA=14[bed]`);
  const n = list.length;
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
  const got = await probe(mixFile);
  if (Math.abs(got - total) > 2) throw new Error(`The mix is ${got.toFixed(0)} s but should be ${total.toFixed(0)} s.`);
  console.log('mix →', mixFile);

  const image = flag('--image') ?? path.join(OUT, 'image', 'cover.png');
  if (!existsSync(image)) { console.log(`no ${image}: audio only.`); return; }
  const video = path.join(OUT, `${name}-${voice}.mp4`);
  await ffmpeg(['-loop', '1', '-framerate', '2', '-i', image, '-i', mixFile,
    '-vf', `scale=1920:1080:flags=lanczos,format=yuv420p,fade=t=in:d=4,fade=t=out:st=${(total - 8).toFixed(2)}:d=8`, '-r', '24',
    '-c:v', 'libx264', '-tune', 'stillimage', '-crf', '24', '-c:a', 'aac', '-b:a', '224k', '-t', total.toFixed(2), '-movflags', '+faststart', video]);
  console.log('video →', video);
}

async function main() {
  if (step === 'voices') return voices();
  if (step === 'music') return music();
  if (step === 'preview') {
    const voice = rest[0]; if (!voice) throw new Error('npm run meditation -- preview <voice>');
    return speak(voice, (await readScript()).slice(0, 3), path.join(OUT, 'preview', voice));
  }
  const voice = rest[0];
  if (step === 'voice' || step === 'timeline' || step === 'mix') {
    if (!voice) throw new Error(`npm run meditation -- ${step} <voice>`);
    if (step === 'voice') return speak(voice, await readScript(), path.join(OUT, 'voice', voice));
    if (step === 'timeline') { await timeline(voice); return; }
    return mix(voice);
  }
  console.log('Steps: voices | preview <voice> | voice <voice> | timeline <voice> | music [--for <voice>] | mix <voice>');
}
main().catch(e => { console.error(`✗ ${(e as Error).message}`); process.exit(1); });
