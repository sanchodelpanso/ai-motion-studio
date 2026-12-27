// A lesson recorded as a video of its whole flow (lesson-record.html?board=<id>, opened by tools/lesson-video.ts in the
// API's own browser at the card's size): the board's lesson, played by the real player from a fresh start, muted, its
// live conversations answered from their written lines, on the recording's own clock (lesson-record-clock.ts), and
// played through by the autopilot (src/lesson/autoplay.ts) with a hand the page draws: a soft dot, a ripple as it
// presses, fading as it rests. The recorder moves the clock a frame at a time and photographs each; the hand's place
// and press go back to it, to be given to the page as real mouse input. The lines said and the sounds made are noted on
// the same clock and made into one track at the end, offline.
import { recordClock } from './lesson-record-clock.ts';
import '../lesson/main.ts';
import type { LessonPlayer } from '../lesson/main.ts';
import { autoplay, type Hand } from '../lesson/autoplay.ts';
import { Sound, type SoundCue } from '../lesson/sound.ts';
import type { Lesson } from '../lesson/types.ts';

// nobody speaks in a recording: the learner's lines are pretended (src/lesson/recognise.ts)
(globalThis as { __lessonSpeech?: string }).__lessonSpeech = 'demo';

export interface RecordFrame { x: number; y: number; down: boolean; done: boolean; failed?: string; t: number; step: number; title: string }
export interface LessonRecord {
  ready: boolean;
  error?: string;
  title: string;
  /** The steps a learner sees (the rail's), for the progress. */
  steps: number;
  /** The autopilot starts, and the clock waits for frames. */
  start(): void;
  /** The page moved on by one frame of `dt` ms, drawn: where the hand is (client px) and whether it is pressed. */
  frame(dt: number): Promise<RecordFrame>;
  notes: string[];
  /** The sound of the run so far made into one track (mono 48 kHz WAV), kept as base64 pieces for `chunk`. */
  sound(): Promise<{ chunks: number; seconds: number; lines: number; sounds: number }>;
  chunk(i: number): string;
}
declare global { interface Window { __lessonRecord?: LessonRecord } }

const RATE = 48_000, CHUNK = 6 * 1024 * 1024;
const rec: LessonRecord = {
  ready: false, title: '', steps: 0, notes: [],
  start: () => { throw new Error('The lesson has not loaded.'); },
  frame: () => Promise.reject(new Error('The lesson has not loaded.')),
  sound: () => Promise.reject(new Error('Nothing was recorded.')),
  chunk: () => '',
};
window.__lessonRecord = rec;

// the same run each time: a step that sets a knob at random (a quiz) sets the same one
let seed = 0x5eed;
Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

// ---- the hand: drawn over the page, a frame at a time
const cv = document.getElementById('hand') as HTMLCanvasElement, cx = cv.getContext('2d')!;
const H = { x: innerWidth * .72, y: innerHeight * .78, down: false, alpha: 0, moved: -1e9, rest: true, ripples: [] as number[] };
const frame = () => new Promise<void>(r => requestAnimationFrame(() => r()));
const ease = (u: number) => (u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const hand: Hand = {
  async move(to, ms) {
    const p0 = to();
    if (!p0) return;
    const x0 = H.x, y0 = H.y, d = Math.hypot(p0[0] - x0, p0[1] - y0), dur = ms ?? Math.max(320, Math.min(1050, 300 + d * .55));
    // a slight bow, as a hand moves: to the side of the line, more for a longer way
    const bow = Math.min(36, d * .07) * (p0[0] >= x0 ? -1 : 1);
    H.rest = false;
    const t0 = performance.now();
    let last = p0;
    for (;;) {
      const u = Math.min(1, (performance.now() - t0) / dur), e = ease(u), p = to() ?? last;
      last = p;
      const nx = -(p[1] - y0) / (d || 1), ny = (p[0] - x0) / (d || 1), b = Math.sin(Math.PI * e) * bow;
      H.x = x0 + (p[0] - x0) * e + nx * b; H.y = y0 + (p[1] - y0) * e + ny * b; H.moved = performance.now();
      if (u >= 1) break;
      await frame();
    }
  },
  async down() { H.down = true; H.rest = false; H.ripples.push(performance.now()); await frame(); },
  async up() { H.down = false; await frame(); },
  async drag(step) {
    const t0 = performance.now();
    for (;;) { const p = step(performance.now() - t0); if (!p) break; H.x = p[0]; H.y = p[1]; H.moved = performance.now(); await frame(); }
  },
  rest() { H.rest = true; },
};
function drawHand(now: number, dt: number) {
  const k = devicePixelRatio || 1;
  if (cv.width !== Math.round(innerWidth * k) || cv.height !== Math.round(innerHeight * k)) { cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k); }
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.setTransform(k, 0, 0, k, 0, 0);
  // shown while it moves or presses; fades a moment after it rests
  const want = H.rest && now - H.moved > 900 ? 0 : 1;
  H.alpha += (want - H.alpha) * (1 - (1 - (want > H.alpha ? .35 : .08)) ** (dt / 33.3));
  H.ripples = H.ripples.filter(t => now - t < 520);
  for (const t of H.ripples) {
    const u = (now - t) / 520;
    cx.beginPath(); cx.arc(H.x, H.y, 12 + 22 * (1 - (1 - u) ** 2), 0, Math.PI * 2);
    cx.strokeStyle = `rgba(255, 255, 255, ${.75 * (1 - u)})`; cx.lineWidth = 2.5; cx.stroke();
    cx.strokeStyle = `rgba(20, 22, 26, ${.3 * (1 - u)})`; cx.lineWidth = 1; cx.stroke();
  }
  if (H.alpha < .01) return;
  const r = H.down ? 9.5 : 11.5;
  cx.save(); cx.globalAlpha = H.alpha;
  cx.shadowColor = 'rgba(0, 0, 0, .28)'; cx.shadowBlur = 8; cx.shadowOffsetY = 2;
  cx.beginPath(); cx.arc(H.x, H.y, r, 0, Math.PI * 2); cx.fillStyle = 'rgba(255, 255, 255, .86)'; cx.fill();
  cx.shadowColor = 'transparent';
  cx.lineWidth = 1.5; cx.strokeStyle = 'rgba(24, 26, 30, .55)'; cx.stroke();
  cx.restore();
}

void (async () => {
  try {
    const q = new URLSearchParams(location.search), board = q.get('board') ?? '', from = q.get('from');
    const res = await fetch(`/api/storyboards/${encodeURIComponent(board)}/lesson`), body = await res.json() as Lesson & { error?: string; problems?: string[] };
    if (!res.ok) throw new Error(body.error ?? res.statusText);
    const { problems: _p, ...lesson } = body;
    // no live calls in a recording: a conversation plays from its tasks' written lines
    (lesson as Lesson).endpoints = { ...(lesson as Lesson).endpoints, talk: false };
    rec.title = lesson.title;
    rec.steps = lesson.steps.filter(s => !s.hidden).length;
    // heard through the recording's own track, never the page's: muted, a line runs on its clock and says its words
    try { localStorage.clear(); localStorage.setItem('lesson-player:muted', '1'); } catch { /* storage off */ }
    const el = document.createElement('lesson-player') as LessonPlayer;
    el.everyFrame = true;
    el.setAttribute('fresh', '');
    el.given = { lesson: lesson as Lesson, base: location.href };
    document.getElementById('fit')!.append(el);
    const t0 = performance.now();
    while (!el.where && performance.now() - t0 < 60_000) await wait(100);
    if (!el.where) throw new Error('The lesson did not start.');
    // from a step part of the way in (as if the ones before were done), when asked
    if (from && from !== el.where.step && !el.jump(from)) throw new Error(`No step “${from}”.`);
    // everything the first step shows, loaded
    const inner = el as unknown as { flight: unknown; dissolving: boolean };
    for (const t1 = performance.now(); performance.now() - t1 < 60_000;) {
      const d = el.debug;
      if (d.t === d.target && !inner.flight && !inner.dissolving && !el.stage?.pending.size) break;
      await wait(120);
    }
    await wait(800);
    if (!el.ui) throw new Error('The lesson has no picture (no WebGL here).');

    // what is heard: each line as it starts and is cut, each sound as it is asked for, on the recording's clock
    let start = 0, finished = false, failed: string | undefined, step = 0, title = el.where.title;
    const at = () => (performance.now() - start) / 1000;
    const lines: { id: string; rate: number; t: number; end?: number }[] = [], cues: SoundCue[] = [];
    rec.start = () => {
      recordClock.manual(() => [document, el.ui!.host]);
      start = performance.now();
      if (el.voice) el.voice.tap = e => { if ('id' in e) lines.push({ id: e.id, rate: e.rate, t: at() }); else { const l = lines.findLast(x => x.id === e.stop && x.end === undefined); if (l) l.end = at(); } };
      el.sound.tap = (kind, count) => { cues.push({ t: at(), kind, ...(count && { count }) }); };
      autoplay(el, { hand, note: t => { if (!rec.notes.includes(t)) rec.notes.push(t); }, onStep: (i, t) => { step = i; title = t; } })
        .then(() => { finished = true; }, e => { failed = (e as Error).message || String(e); finished = true; });
    };
    rec.frame = async dt => {
      await recordClock.advance(dt);
      drawHand(performance.now(), dt);
      return { x: H.x, y: H.y, down: H.down, done: finished, ...(failed && { failed }), t: at(), step, title };
    };
    let pieces: string[] = [];
    rec.sound = async () => {
      const seconds = Math.max(.5, at()), off = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
      const files = new Map<string, Promise<AudioBuffer | null>>();
      const root = new URL(lesson.root ?? './', location.href);
      const decode = (id: string) => {
        const line = lesson.audio?.[id];
        if (!line) return Promise.resolve(null);
        if (!files.has(id)) files.set(id, fetch(new URL(line.file, root)).then(r => r.arrayBuffer()).then(b => off.decodeAudioData(b)).catch(() => null));
        return files.get(id)!;
      };
      for (const l of lines) {
        const buf = await decode(l.id);
        if (!buf) continue;
        const src = off.createBufferSource(); src.buffer = buf; src.playbackRate.value = l.rate;
        src.connect(off.destination); src.start(l.t);
        if (l.end !== undefined) src.stop(Math.max(l.t, l.end));
      }
      Sound.schedule(off, cues);
      const out = (await off.startRendering()).getChannelData(0);
      // 16-bit PCM in a WAV, cut into base64 pieces small enough to hand over one by one
      const bytes = new Uint8Array(44 + out.length * 2), v = new DataView(bytes.buffer);
      const str = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
      str(0, 'RIFF'); v.setUint32(4, 36 + out.length * 2, true); str(8, 'WAVE'); str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, out.length * 2, true);
      for (let i = 0; i < out.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, out[i])) * 32767, true);
      pieces = [];
      for (let i = 0; i < bytes.length; i += CHUNK) {
        const part = bytes.subarray(i, i + CHUNK);
        let bin = '';
        for (let j = 0; j < part.length; j += 0x8000) bin += String.fromCharCode(...part.subarray(j, j + 0x8000));
        pieces.push(btoa(bin));
      }
      return { chunks: pieces.length, seconds, lines: lines.length, sounds: cues.length };
    };
    rec.chunk = i => pieces[i] ?? '';
    rec.ready = true;
  } catch (e) { rec.error = (e as Error).message || String(e); }
})();
