// The video's music from Google's Lyria (Gemini API, Interactions endpoint), shaped to the scenes, then made the
// board's track. The local Stable Audio track stays in the board's library (Sound panel, or POST /api/sound/use).
//
//     node showcases/videos/month-of-content/stage-v4/lyria-music.mjs [--model lyria-4|lyria-3.5] [--dry]
//
// Needs a Gemini API key with billing (Lyria 4: $0.10 a request; Lyria 3.5: $0.08 a song, 2026-12). The key comes
// from GEMINI_API_KEY, else the macOS keychain item "gemini-api-key":
//     security add-generic-password -s gemini-api-key -a "$USER" -w
// It is never printed or written anywhere. Docs: https://ai.google.dev/gemini-api/docs/music-generation
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const BOARD = 'month-of-content', API = 'http://127.0.0.1:5845';
const STAGE = path.dirname(new URL(import.meta.url).pathname);
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const MODEL = arg('model', 'lyria-4'), DRY = process.argv.includes('--dry');

// the sections follow the scenes (timeline.json): calm problem, the method building, steady work, a lift, a resolve
const tl = JSON.parse(readFileSync(path.join(STAGE, 'timeline.json'), 'utf8'));
const at = id => tl.scenes.find(s => s.id === id);
const mmss = t => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
const end = tl.duration + 2;
const sections = [
  [0, at('the-steps').start, 'Intro: sparse and a little tense, muted electric piano and a soft pulse, no drums yet.'],
  [at('the-steps').start, at('calendar').start, 'The plan appears: a light brushed beat and a plucked synth arpeggio enter, warm and optimistic.'],
  [at('calendar').start, at('scheduling').start, 'Steady work: the groove holds, marimba joins, uncluttered so a voice-over stays on top.'],
  [at('scheduling').start, at('next-month').start, 'Lift: a fuller bass line and shaker, a gentle sense of things clicking into place.'],
  [at('next-month').start, end, 'Resolve: drums drop out, the piano and marimba land on a bright final chord and ring out.'],
];
const prompt = `A ${Math.round(end)}-second instrumental underscore for a calm, modern how-to video for small-business owners. ` +
  `Major key, about 108 BPM, clean modern production, warm and friendly, never busy. Instrumental only, no vocals.\n` +
  sections.map(([a, b, d]) => `[${mmss(a)} - ${mmss(b)}] ${d}`).join('\n');
console.log(`${MODEL}\n${prompt}\n`);
if (DRY) process.exit(0);

let key = process.env.GEMINI_API_KEY;
if (!key) try { key = execFileSync('security', ['find-generic-password', '-s', 'gemini-api-key', '-w'], { encoding: 'utf8' }).trim(); } catch {}
if (!key) { console.error('No Gemini API key: set GEMINI_API_KEY, or add the keychain item "gemini-api-key" (see the top of this file).'); process.exit(1); }

const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'Api-Revision': '2026-05-20', 'x-goog-api-key': key },
  body: JSON.stringify({ model: MODEL, input: prompt, response_format: { type: 'audio', mime_type: 'audio/wav' } }),
  signal: AbortSignal.timeout(300_000),
});
const body = await res.json().catch(() => ({}));
if (!res.ok) { console.error(`Lyria refused (${res.status}): ${body.error?.message ?? JSON.stringify(body).slice(0, 400)}`); process.exit(1); }
const audio = (body.steps ?? []).filter(s => s.type === 'model_output').flatMap(s => s.content ?? []).find(c => c.type === 'audio');
if (!audio?.data) { console.error(`No audio in the answer: ${JSON.stringify(body).slice(0, 400)}`); process.exit(1); }
const bytes = Buffer.from(audio.data, 'base64'), mime = audio.mime_type ?? 'audio/wav', ext = mime.includes('mpeg') || mime.includes('mp3') ? 'mp3' : 'wav';

const dir = path.join(STAGE, '..', '..', '..', '..', 'renders', 'sound', BOARD, 'lyria'); mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${MODEL}-${Date.now()}.${ext}`); writeFileSync(file, bytes);
const q = new URLSearchParams({ board: BOARD, kind: 'music', name: path.basename(file), type: mime, prompt: `Lyria (${MODEL}): ${prompt}`.slice(0, 2000) });
const up = await fetch(`${API}/api/sound/upload?${q}`, { method: 'POST', headers: { 'content-type': mime }, body: bytes });
if (!up.ok) { console.error(`Saved ${file}, but the board refused it: ${(await up.json().catch(() => ({}))).error ?? up.status}`); process.exit(1); }
console.log(`Saved ${file} and made it the board's track.`);
