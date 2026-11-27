// A take watched as a viewer watches it, with the sound on, measured: what the review loop's specialists are given
// besides the frames (2026-11-18). An outside review of the RAM video's chapter 4 found about 25 faults the loop had
// passed: it watched every second and a half with the words, and judged the story, the sync of picture and voice, what
// carries from scene to scene, how long nothing moves, and each frame's craft. The loop's reviewers had three frames a
// scene and no measures for any of that. From the graph and the voice alone (no rendering):
// - said and shown: a number or a name the voice says that no words or logo on screen show, or show only after it
//   was said, or showed and took away before;
// - endings and beats: the hold after the last word and after a question, and what lands just before the cut;
// - still stretches: where nothing on screen changes while the voice goes on;
// - across the cuts: what leaves within a second and a half of a scene's start, and what goes back to where it was.
// And from frames drawn with their nodes and words (craftOf): things overlapping, hanging over a board's edge or
// pressed against an edge, words running onto other things, words too small to read on a phone.
import { evaluate } from '../../src/mg/evaluate.ts';
import { solveTiming } from '../../src/mg/time.ts';
import type { ComponentDef, LayerState, MotionDoc, Sequence } from '../../src/mg/types.ts';
import { durationOf, type StoryScene, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { componentsOf, spanOf, takeVoice, voiceWords } from './store.ts';

const r1 = (t: number) => Math.round(t * 10) / 10;
/** m:ss.s in the video. */
export const clockOf = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const list = (xs: string[], n = 6) => (xs.length <= n ? xs.join(', ') : `${xs.slice(0, n).join(', ')} and ${xs.length - n} more`);

/** One node at one moment, as far as a viewer sees it. */
export interface Snap { a: number; shown: boolean; x: number; y: number; z: number; sc: number; rot: number; ch: Record<string, number>; type: string; params: Record<string, unknown> }
export interface Sample { t: number; nodes: Map<string, Snap>; cam: number[] }
/** A word of the voice on the take's clock. */
export interface Spoken { text: string; start: number; end: number; part: string; scene: string }
/** A take watched: its graph sampled every dt seconds, its scenes on its clock and its voice. */
export interface Watched { key: string; seq: Sequence; dt: number; samples: Sample[]; scenes: { scene: StoryScene; at: number; d: number }[]; words: Spoken[]; sentences: { scene: string; say: string; start: number; end: number }[]; offset: number }

/** Kinds of chalk that move on the clock by themselves (the RAM video's flames, smoke, chat): moving while seen. */
const LIVE = new Set(['flames', 'smoke', 'chat', 'factory']);
const DT = 0.1;

/** Each node of a frame flattened, with its alpha times its parents' and whether it shows anything yet. */
function flatten(layers: LayerState[], out = new Map<string, Snap>(), up = 1): Map<string, Snap> {
  for (const l of layers) {
    const a = up * (l.at?.a ?? 1), reveal = l.ch?.write ?? l.ch?.draw;
    const shown = a >= 0.05 && !(reveal !== undefined && reveal <= 0.001 && !l.children.length) && !((l.ch?.erase ?? 0) >= 0.999);
    out.set(l.id, { a, shown, x: l.at.x, y: l.at.y, z: l.at.z ?? 0, sc: l.at.sc ?? 1, rot: l.at.rot ?? 0, ch: { ...l.ch }, type: l.type, params: l.params as Record<string, unknown> });
    flatten(l.children, out, a);
  }
  return out;
}

/** The take a scene plays in (the loop's version where it plays the scene), its graph sampled through it. */
export async function watchTake(doc: StoryboardDoc, motion: MotionDoc, key: string, defs?: Record<string, ComponentDef>): Promise<Watched> {
  const seq = motion.sequences[key];
  if (!seq) throw new Error(`No take "${key}".`);
  return watchSeq(doc, seq, defs ?? (await componentsOf(doc.id, motion)).defs, key);
}

/** A take's graph sampled every tenth of a second, as watchTake, for a take that need not be saved (an agent's candidate). */
export function watchSeq(doc: StoryboardDoc, seq: Sequence, all: Record<string, ComponentDef>, key: string): Watched {
  const { duration, wordAt } = takeVoice(doc, seq), timing = solveTiming(seq, { duration, wordAt });
  const samples: Sample[] = [];
  for (let k = 0; k * DT <= duration + 1e-6; k++) {
    const t = Math.min(duration, k * DT), st = evaluate(seq, t, { timing, defs: all });
    samples.push({ t, nodes: flatten(st.layers), cam: [...(st.view3d ?? st.view ?? [])].map(Number) });
  }
  const span = spanOf(doc, seq), words: Spoken[] = [], sentences: Watched['sentences'] = [];
  for (const { scene, at } of span) {
    for (const p of voiceWords(doc, scene.id)) {
      if (p.say) sentences.push({ scene: scene.id, say: p.say, start: at + p.start, end: at + p.end });
      for (const w of p.words) words.push({ text: w.text, start: at + w.start, end: at + w.end, part: p.id, scene: scene.id });
    }
  }
  return { key, seq, dt: DT, samples, scenes: span.map(x => ({ scene: x.scene, at: x.at, d: durationOf(x.scene) })), words, sentences, offset: span[0].scene.start };
}

// ── what moves ──

/** Whether part of the picture changes between two samples: a node seen in either that moves, fades, turns or changes a channel; the camera travelling. */
export function changes(a: Sample, b: Sample): string[] {
  const out: string[] = [];
  for (const [id, p] of a.nodes) {
    const q = b.nodes.get(id); if (!q) continue;
    if (p.a < 0.02 && q.a < 0.02) continue;
    if (!p.shown && !q.shown) continue;
    if (q.type === 'chalk' && LIVE.has(String(q.params.kind)) && q.shown) { out.push(id); continue; }
    const moved = Math.abs(p.x - q.x) > 0.4 || Math.abs(p.y - q.y) > 0.4 || Math.abs(p.z - q.z) > 0.4 || Math.abs(p.sc - q.sc) > 0.002 || Math.abs(p.rot - q.rot) > 0.002 || Math.abs(p.a - q.a) > 0.01 || p.shown !== q.shown;
    if (moved || Object.keys(q.ch).some(k => Math.abs((p.ch[k] ?? 0) - (q.ch[k] ?? 0)) > 0.002)) out.push(id);
  }
  return out;
}
/** The camera travelling between two samples faster than a slow breath (1.2 units a tenth of a second, as take-still.py). */
export const camMoves = (a: Sample, b: Sample) => a.cam.some((v, i) => Math.abs(v - (b.cam[i] ?? v)) > (i === 6 ? 0.05 : 1.2));

/** For each step between samples: what changes in it (ids), and whether the camera travels. */
function motionOf(w: Watched): { ids: string[]; cam: boolean }[] {
  return w.samples.slice(1).map((s, k) => ({ ids: changes(w.samples[k], s), cam: camMoves(w.samples[k], s) }));
}

// ── what is said, as numbers and names ──

const UNITS: Record<string, number> = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const SCALE: Record<string, number> = { hundred: 100, thousand: 1000, million: 1e6, billion: 1e9, trillion: 1e12 };
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const norm = (s: string) => s.toLowerCase().replace(/['’]s$/, '').replace(/[^a-z0-9.%$]+/g, '');
/** A word as it is compared with the screen: lower case, no punctuation, a month by its name, a number by its digits. */
function token(s: string): string {
  let w = norm(s).replace(/^\$/, '').replace(/%$/, '').replace(/\.$/, '');
  if (/^\d{1,3}(,\d{3})+$/.test(s.replace(/[$%]/g, ''))) w = s.replace(/[^0-9]/g, '');
  const m = MONTHS.find(x => x.startsWith(w) && w.length >= 3);
  return m ?? w;
}

/** The numbers a run of spoken words says, each with where it is said: "twenty twenty-nine" 2029, "five percent" 5, "fourteen" 14. */
export function spokenNumbers(words: Spoken[]): { value: string; start: number; end: number; said: string }[] {
  const out: { value: string; start: number; end: number; said: string }[] = [];
  const parts = words.flatMap(w => w.text.toLowerCase().replace(/[^a-z0-9\- ]/g, '').split(/[- ]/).filter(Boolean).map(p => ({ p, w })));
  let i = 0;
  const isNum = (p: string) => p in UNITS || p in TENS || p in SCALE || /^\d+$/.test(p);
  while (i < parts.length) {
    if (!isNum(parts[i].p) || (parts[i].p in SCALE)) { i++; continue; }
    const run: typeof parts = [];
    while (i < parts.length && (isNum(parts[i].p) || (parts[i].p === 'and' && run.length && i + 1 < parts.length && isNum(parts[i + 1].p)))) { run.push(parts[i]); i++; }
    const ps = run.map(x => x.p).filter(p => p !== 'and');
    // a year said in two halves: "twenty twenty-nine", "nineteen seventy-four"
    const pair = (a: string[]) => { const v = a.reduce((s, p) => s + (UNITS[p] ?? TENS[p] ?? 0), 0); return v; };
    let value: number | undefined;
    const yearish = ps.length >= 2 && !ps.some(p => p in SCALE) && (UNITS[ps[0]] >= 10 || ps[0] in TENS);
    if (yearish) {
      const head = UNITS[ps[0]] ?? TENS[ps[0]] ?? 0, rest = ps.slice(1), restV = pair(rest);
      value = (ps[0] in TENS && rest.length === 1 && rest[0] in UNITS && UNITS[rest[0]] < 10) ? head + restV : head * 100 + restV;
    } else {
      let total = 0, cur = 0;
      for (const p of ps) {
        if (/^\d+$/.test(p)) cur += Number(p);
        else if (p in UNITS) cur += UNITS[p];
        else if (p in TENS) cur += TENS[p];
        else if (p === 'hundred') cur = (cur || 1) * 100;
        else if (p in SCALE) { total += (cur || 1) * SCALE[p]; cur = 0; }
      }
      value = total + cur;
    }
    const first = run[0].w, last = run[run.length - 1].w;
    out.push({ value: String(value), start: first.start, end: last.end, said: [...new Set(run.map(x => x.w.text))].join(' ') });
  }
  return out;
}

/** Proper names in what is said (capitalised words that do not start their sentence, or that a known name begins), each with where it is said. */
function spokenNames(w: Watched, known: string[][]): { name: string; start: number; end: number }[] {
  const out: { name: string; start: number; end: number }[] = [];
  const COMMON = new Set(['i', 'earth', 'quote', 'ai', 'pc', 'pcs', 'ram', 'dram', 'gb', 'tb']);
  const STARTS = new Set(['in', 'on', 'at', 'the', 'a', 'an', 'and', 'but', 'so', 'then', 'now', 'when', 'even', 'every', 'each', 'this', 'that', 'these', 'those', 'it', 'its', 'you', 'your', 'we', 'they', 'he', 'she', 'who', 'what', 'why', 'how', 'nobody', 'everyone', 'one', 'two', 'three', 'four', 'five', 'from', 'for', 'with', 'by', 'of', 'to', 'if', 'as', 'after', 'before', 'since', 'until', 'there', 'here', 'yes', 'no', 'not', 'all', 'some', 'most', 'just', 'only', 'still', 'back', 'today', 'last', 'next', 'first']);
  for (const s of w.sentences) {
    const ws = w.words.filter(x => x.scene === s.scene && x.start >= s.start - 0.01 && x.end <= s.end + 0.01);
    let k = 0;
    while (k < ws.length) {
      // a known name (a logo or a photo of the board) said here, word for word
      const hit = known.find(n => n.length && n.every((p, j) => token(ws[k + j]?.text ?? '') === p));
      if (hit) { out.push({ name: hit.join(' '), start: ws[k].start, end: ws[k + hit.length - 1].end }); k += hit.length; continue; }
      const cap = (x?: Spoken) => !!x && /^[A-Z][A-Za-z'’-]+/.test(x.text) && !COMMON.has(norm(x.text));
      const prevEnds = k === 0 || /[.:?!]["”]?$/.test(ws[k - 1].text);
      if (cap(ws[k]) && (!prevEnds || cap(ws[k + 1]))) {
        let run = [ws[k]]; while (cap(ws[k + run.length])) run.push(ws[k + run.length]);
        k += run.length;
        // a sentence's first word is a name only when it is not a word any sentence starts with ("In December": December)
        if (prevEnds && run.length > 1 && STARTS.has(norm(run[0].text))) run = run.slice(1);
        const name = run.map(x => norm(x.text)).join(' ');
        if (name && !STARTS.has(name)) out.push({ name: MONTHS.includes(name) ? name : name, start: run[0].start, end: run.at(-1)!.end });
        continue;
      }
      k++;
    }
  }
  return out;
}

// ── what the screen shows, as words and names ──

const NOT_TEXT = new Set(['kind', 'col', 'colour', 'color', 'fillcol', 'markcol', 'icon', 'photo', 'logo', 'back', 'cpu', 'font', 'face', 'align', 'src', 'asset', 'image', 'ease', 'mode', 'style', 'shape', 'layer', 'path', 'paths', 'arrow', 'cord']);
/** A picture's id as the name it shows: sk-hynix-logo "sk hynix", sam-altman-2019-cutout "sam altman". */
const nameOfAsset = (id: string) => id.toLowerCase().replace(/-(logo|cutout|photo|wordmark|mark)(-.*)?$/, '').replace(/-(19|20)\d\d\b/g, '').replace(/-/g, ' ').trim();
/** What a node shows in words and names: its text params, a split-flap tag's reading, the names of its logos and photos. */
function shownOf(n: Snap): { words: string[]; names: string[]; text: string } {
  const texts: string[] = [], names: string[] = [];
  for (const [k, v] of Object.entries(n.params ?? {})) {
    const key = k.toLowerCase();
    if (['logo', 'photo', 'cpu'].includes(key) && typeof v === 'string' && v) { names.push(nameOfAsset(v)); continue; }
    if (NOT_TEXT.has(key)) continue;
    if (key === 'readings' && Array.isArray(v)) { const r = v[Math.max(0, Math.min(v.length - 1, Math.round(n.ch.i ?? 0)))]; if (Array.isArray(r)) texts.push(...r.filter((x): x is string => typeof x === 'string')); continue; }
    const flat = (x: unknown): string[] => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(flat) : []);
    for (const s of flat(v)) if (/\s|\d|[A-Z]/.test(s) && !/^#|^rgba?\(|^[a-z0-9]+(-[a-z0-9]+)+$/.test(s) && s !== '~') texts.push(s);
  }
  const text = texts.join(' ').replace(/\s+/g, ' ').trim();
  return { words: text.split(/[\s/·:]+/).map(token).filter(Boolean), names, text };
}
/** How far a node's text is written (0 → 1): its reveal channel, the arrow's share kept for a marker note's arrow. */
const written = (n: Snap) => { const r = n.ch.write ?? n.ch.draw; if (r === undefined) return 1; return Array.isArray(n.params.arrow) ? Math.min(1, r / 0.78) : r; };

/** Where a word or name shows complete on screen: each node showing it, at each sample, with how much of its text is out. */
function showings(w: Watched, match: (s: ReturnType<typeof shownOf>) => number | null): { t: number; id: string; text: string }[] {
  const out: { t: number; id: string; text: string }[] = [];
  for (const s of w.samples) for (const [id, n] of s.nodes) {
    if (!n.shown || n.a < 0.5) continue;
    const sh = shownOf(n); if (!sh.text && !sh.names.length) continue;
    const need = match(sh); if (need === null) continue;
    if (written(n) + 0.02 >= need) out.push({ t: s.t, id, text: sh.text || sh.names.join(', ') });
  }
  return out;
}

// ── the report ──

export interface SceneWatch {
  scene: string; sync: string[]; endings: string[]; stills: string[]; cuts: string[];
  /** the composition measures' findings of the scene (tools/motion/compose.ts), each its specialist's; moments in scene seconds */
  composition?: { spec: string; level: 'hard' | 'soft'; key: string; line: string; at: number[] }[];
}

/** A frame's brightness on a 48 px grid (the frames route's sig), at a moment of the take. */
export interface Sig { t: number; sig: number[] }
/**
 * Whether a viewer sees the picture change between two of them, a quarter of a second apart: some place of it changing
 * by 16 levels or more (a word being written, a thing arriving), or a broad soft change (ten places by 6: a fade). A
 * highlight creeping along a quote (9–14) or the camera breathing (many places, 1–3) is nothing changing (measured on
 * the RAM video's chapter 4, 2026-11-18).
 */
const sigMoves = (a: number[], b: number[]) => { let soft = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - (b[i] ?? a[i])); if (d >= 16) return true; if (d >= 6 && ++soft >= 10) return true; } return false; };
const SIG_STEP = 0.25;

/**
 * The watch of each scene of a take (those in `only`, when given). `sigs`: frames drawn a quarter of a second apart
 * (their brightness), so a stretch counts as still by what a viewer sees rather than by the graph's channels (a
 * highlight creeping along a quote is a channel changing every frame, and reads as nothing moving).
 */
export function watchScenes(doc: StoryboardDoc, w: Watched, only?: string[], sigs?: Sig[]): SceneWatch[] {
  const mv = motionOf(w), at = (t: number) => clockOf(w.offset + t);
  const known = [...new Set((doc.assets ?? []).map(a => a.id).filter(id => /-(logo|cutout|photo)/.test(id)).map(nameOfAsset))].filter(n => n.length > 2).map(n => n.split(' '));
  const names = spokenNames(w, known), numbers = spokenNumbers(w.words);
  const out: SceneWatch[] = [];
  for (const [i, sc] of w.scenes.entries()) {
    if (only && !only.includes(sc.scene.id)) continue;
    const a0 = sc.at, a1 = sc.at + sc.d, inScene = (t: number) => t >= a0 - 0.01 && t < a1;
    const sync: string[] = [], endings: string[] = [], stills: string[] = [], cuts: string[] = [];
    // said and shown
    const check = (what: string, start: number, end: number, match: (s: ReturnType<typeof shownOf>) => number | null) => {
      const seen = showings(w, match).filter(x => inScene(x.t));
      const near = seen.filter(x => x.t >= start - 2.5 && x.t <= end + 0.6);
      if (near.length) return;
      const after = seen.find(x => x.t > end + 0.6), before = seen.filter(x => x.t < start - 2.5).at(-1);
      if (after) sync.push(`"${what}" is said at ${at(start)}; on screen only from ${at(after.t)} (${r1(after.t - end)} s after), in ${after.id} "${clip(after.text, 60)}".`);
      else if (before) sync.push(`"${what}" was on screen until ${at(before.t)} (${before.id} "${clip(before.text, 50)}") and is gone when it is said at ${at(start)}.`);
      else sync.push(`"${what}" is said at ${at(start)}; nothing on screen in this scene shows it (no words, no logo or photo of it).`);
    };
    for (const n of names.filter(x => inScene(x.start))) {
      const parts = n.name.split(' ');
      check(n.name, n.start, n.end, s => (s.names.some(x => x === n.name || x.split(' ').some(p => parts.includes(p) && p.length > 3)) ? 0 : (() => { const k = s.words.findIndex((x, j) => parts.every((p, q) => s.words[j + q] === p)); return k < 0 ? null : (k + parts.length) / Math.max(1, s.words.length); })()));
    }
    for (const n of numbers.filter(x => inScene(x.start))) {
      const v = Number(n.value), big = v >= 10 || /percent|per cent/.test(w.words.filter(x => x.start >= n.start && x.start <= n.end + 0.6).map(x => x.text.toLowerCase()).join(' '));
      if (!big) continue;
      check(n.said, n.start, n.end, s => { const k = s.words.indexOf(n.value); return k < 0 ? null : (k + 1) / Math.max(1, s.words.length); });
    }
    // endings and beats
    const said = w.words.filter(x => inScene(x.start)), voiceEnd = said.at(-1)?.end;
    let lastIds: string[] = [], last = -1;
    for (let k = mv.length - 1; k >= 0; k--) { const t = w.samples[k + 1].t; if (t > a1 - 0.01 || t < a0) continue; const ids = mv[k].ids.filter(id => { const n = w.samples[k + 1].nodes.get(id); return !(n && n.type === 'chalk' && LIVE.has(String(n.params.kind))); }); if (ids.length) { last = t; lastIds = ids; break; } }
    if (voiceEnd !== undefined) {
      const hold = r1(a1 - voiceEnd);
      endings.push(`The voice ends at ${at(voiceEnd)}, ${hold} s before the cut${last >= 0 ? `; the last change on screen ends at ${at(last)} (${list(lastIds, 4)}), ${r1(a1 - last)} s before the cut` : ''}.`);
      if (last > voiceEnd + 0.2 && a1 - last < 1.5) endings.push(`What changes last (${list(lastIds, 4)}) lands after the voice has ended and is cut ${r1(a1 - last)} s later: too short to read; hold it 1.5–2 s, or bring it in while it is said.`);
      else if (last >= 0 && a1 - last < 1.5 && hold < 1) endings.push(`The scene's last change (${list(lastIds, 4)}) has ${r1(a1 - last)} s on screen before the cut, and the voice runs until ${hold} s before it: the result gets no hold to land; give it 1.5–2 s.`);
      else if (hold < 0.6) endings.push(`The cut comes ${hold} s after the last word: no beat for the line to land.`);
    }
    for (const s of w.sentences.filter(x => x.scene === sc.scene.id && /\?["”]?$/.test(x.say.trim()))) {
      const next = w.sentences.find(x => x.start > s.end - 0.01)?.start ?? a1, gap = r1(Math.min(next, a1) - s.end);
      const busy = new Set<string>(); mv.forEach((m, k) => { const t = w.samples[k + 1].t; if (t > s.end && t < Math.min(next, a1)) m.ids.forEach(id => busy.add(id)); });
      endings.push(`The question "${clip(s.say, 60)}" ends at ${at(s.end)}; ${gap} s until ${next >= a1 - 0.01 ? 'the cut' : 'the next line'}${busy.size ? `, while ${list([...busy], 4)} change${busy.size === 1 ? 's' : ''}` : ', with nothing moving'}.${gap < 1 ? ' A question needs about a second of held picture to land.' : ''}`);
    }
    // still stretches: by the frames' brightness where they were drawn, else by the graph
    let s0: number | null = null;
    const flush = (t: number) => { if (s0 !== null && t - s0 >= 2) { const ws = w.words.filter(x => x.start >= s0! && x.start < t).map(x => x.text); stills.push(`${at(s0)}–${at(t)} (${r1(t - s0)} s): nothing on screen changes${ws.length ? `, while the voice says "${clip(ws.join(' '), 90)}"` : ', and the voice is silent'}.`); } s0 = null; };
    const mine = (sigs ?? []).filter(x => x.t >= a0 - 0.01 && x.t <= a1 + 0.01).sort((x, y) => x.t - y.t);
    if (mine.length > 4) {
      for (let k = 1; k < mine.length; k++) { const still = !sigMoves(mine[k - 1].sig, mine[k].sig); if (still && s0 === null) s0 = mine[k - 1].t; if (!still) flush(mine[k - 1].t); }
      flush(Math.min(a1, mine.at(-1)!.t));
    } else {
      mv.forEach((m, k) => { const t = w.samples[k].t; if (t < a0 || t >= a1) return; const still = !m.ids.length && !m.cam; if (still && s0 === null) s0 = t; if (!still) flush(t); });
      flush(a1);
    }
    // across the cut into it, inside the take
    if (i > 0) {
      const end = w.samples[Math.max(0, Math.round((a0 - 0.1) / w.dt))], into = w.samples[Math.min(w.samples.length - 1, Math.round(Math.min(a0 + 1.5, a1 - 0.1) / w.dt))];
      const seen = (n?: Snap) => !!n && n.shown && n.a >= 0.3;
      const left = [...end.nodes].filter(([id, n]) => seen(n) && !seen(into.nodes.get(id))).map(([id]) => id);
      const came = [...into.nodes].filter(([id, n]) => seen(n) && !seen(end.nodes.get(id))).map(([id]) => id);
      // gone back: where it stood before in the scene before, not where that scene left it
      const prev = w.scenes[i - 1], back: string[] = [];
      for (const [id, n] of into.nodes) {
        const e = end.nodes.get(id); if (!seen(n) || !seen(e) || !e) continue;
        const d = Math.hypot(n.x - e.x, n.z - e.z, n.y - e.y); if (d < 40) continue;
        const was = w.samples.filter(s => s.t >= prev.at && s.t < a0 - 1 && Math.round(s.t * 10) % 5 === 0).find(s => { const p = s.nodes.get(id); return p && seen(p) && Math.hypot(p.x - n.x, p.z - n.z, p.y - n.y) < 25; });
        if (was) back.push(`${id} goes back to where it stood at ${at(was.t)} (moved ${Math.round(d)} units)`);
      }
      const chBack: string[] = [];
      for (const [id, n] of into.nodes) {
        const e = end.nodes.get(id), s = w.samples[Math.round(prev.at / w.dt)]?.nodes.get(id); if (!e || !s || !seen(n)) continue;
        for (const k of Object.keys(n.ch)) if (Math.abs((n.ch[k] ?? 0) - (e.ch[k] ?? 0)) > 0.3 && Math.abs((n.ch[k] ?? 0) - (s.ch[k] ?? 0)) < 0.05 && Math.abs((e.ch[k] ?? 0) - (s.ch[k] ?? 0)) > 0.3) chBack.push(`${id}'s ${k} goes back from ${r1(e.ch[k])} to ${r1(n.ch[k])}`);
      }
      if (left.length || back.length || chBack.length) cuts.push(`Across the cut from ${prev.scene.id} at ${at(a0)}: within ${r1(Math.min(1.5, sc.d))} s ${left.length} thing${left.length === 1 ? '' : 's'} on screen leave${left.length ? ` (${list(left)})` : ''} and ${came.length} come${came.length ? ` (${list(came)})` : ''}${back.length ? `; ${list(back, 4)}` : ''}${chBack.length ? `; ${list(chBack, 4)}` : ''}. What the scene before built is undone here unless that is meant (then a visible move, not a reset).`);
    }
    out.push({ scene: sc.scene.id, sync, endings, stills, cuts });
  }
  return out;
}

/**
 * The watch of a group of scenes, each by the take it plays in: one watch of each take. `sigsOf` draws a take's frames
 * as their brightness at moments of its clock (the frames route with sig: true), for still stretches as a viewer sees them.
 */
export async function watchOf(doc: StoryboardDoc, motion: MotionDoc, scenes: StoryScene[], takeOf: (s: StoryScene) => string | undefined, sigsOf?: (key: string, times: number[]) => Promise<Sig[]>): Promise<Map<string, SceneWatch>> {
  const defs = (await componentsOf(doc.id, motion)).defs, byTake = new Map<string, string[]>();
  for (const s of scenes) { const k = takeOf(s); if (k && motion.sequences[k]?.dim === '3d') byTake.set(k, [...byTake.get(k) ?? [], s.id]); }
  const out = new Map<string, SceneWatch>();
  for (const [key, ids] of byTake) {
    try {
      const w = await watchTake(doc, motion, key, defs);
      let sigs: Sig[] | undefined;
      if (sigsOf) {
        const times = w.scenes.filter(x => ids.includes(x.scene.id)).flatMap(x => Array.from({ length: Math.floor(x.d / SIG_STEP) + 1 }, (_, k) => Math.round((x.at + Math.min(x.d - 0.04, k * SIG_STEP)) * 100) / 100));
        sigs = [];
        for (let k = 0; k < times.length; k += 300) sigs.push(...await sigsOf(key, times.slice(k, k + 300)).catch(() => [] as Sig[]));
      }
      for (const x of watchScenes(doc, w, ids, sigs)) out.set(x.scene, x);
    } catch (e) { for (const id of ids) out.set(id, { scene: id, sync: [`(not measured: ${clip((e as Error).message, 200)})`], endings: [], stills: [], cuts: [] }); }
  }
  return out;
}

/** A scene's watch as lines for a task: the sections asked for, each line under its scene. */
export function watchText(doc: StoryboardDoc, ws: Map<string, SceneWatch>, scenes: StoryScene[], parts: ('sync' | 'endings' | 'stills' | 'cuts')[]): string {
  const TITLE = { sync: 'said and shown', endings: 'endings and beats', stills: 'still stretches (2 s or more)', cuts: 'across the cuts' } as const;
  const lines: string[] = [];
  for (const s of scenes) {
    const w = ws.get(s.id); if (!w) continue;
    const got = parts.flatMap(p => w[p].map(l => `  - ${TITLE[p]}: ${l}`));
    lines.push(`- @board:${doc.id}/${s.id}: ${got.length ? `\n${got.join('\n')}` : 'nothing measured out of place.'}`);
  }
  return lines.join('\n');
}

// ── frame craft, from drawn frames ──

type Rect = [number, number, number, number];
export interface CraftFrame { t: number; nodes?: { id: string; type: string; rect: Rect; off?: true }[]; words?: { s: string; box: Rect; by: string }[] }

/** Words of one print on one line joined back into what they say (a split-flap tag prints a glyph a tile), in reading order. */
function lines(ws: NonNullable<CraftFrame['words']>): { s: string; box: Rect; by: string }[] {
  const out: { s: string; box: Rect; by: string; tile: boolean }[] = [];
  for (const w of [...ws].sort((a, b) => a.by.localeCompare(b.by) || a.box[1] - b.box[1] || a.box[0] - b.box[0])) {
    const h = w.box[3] - w.box[1], last = out.at(-1);
    if (last && last.by === w.by && Math.abs(last.box[1] - w.box[1]) < h * 0.5 && w.box[0] - (last.box[0] + last.box[2]) < h * 1.2 && w.box[0] >= last.box[0]) {
      // (tiles of a split-flap tag, a glyph each, join as one word; separate prints further apart than a space, with one)
      const gap = w.box[0] - (last.box[0] + last.box[2]), tiles = w.s.length === 1 && last.tile && gap < h * 1.1;
      last.s += (!tiles && gap > h * 0.25 ? ' ' : '') + w.s; last.tile = w.s.length === 1;
      const x1 = Math.max(last.box[0] + last.box[2], w.box[2]), y1 = Math.max(last.box[1] + last.box[3], w.box[3]);
      last.box = [last.box[0], Math.min(last.box[1], w.box[1]), x1 - last.box[0], y1 - Math.min(last.box[1], w.box[1])];
    } else out.push({ s: w.s, box: [w.box[0], w.box[1], w.box[2] - w.box[0], w.box[3] - w.box[1]], by: w.by, tile: w.s.length === 1 });
  }
  return out.map(({ tile: _, ...l }) => l);
}

/**
 * What the screen says, as written: each line of words a print shows in these frames, once, with the moments it shows
 * at and whose it is, in the order they first show (for reading it as a viewer does: a date without its year, a stray
 * comma, a label that says one thing in one scene and another in the next).
 */
export function screenText(frames: CraftFrame[], most = 40): string[] {
  const seen = new Map<string, { s: string; by: string; at: number[] }>();
  for (const f of [...frames].sort((a, b) => a.t - b.t)) for (const l of lines(f.words ?? [])) {
    const k = `${l.by}|${l.s}`, e = seen.get(k); if (e) e.at.push(f.t); else seen.set(k, { s: l.s, by: l.by, at: [f.t] });
  }
  // (a lone letter is a tile caught mid-flip, not something the screen says)
  const out = [...seen.values()].filter(e => !/^[A-Za-z]$/.test(e.s)).map(e => `"${clip(e.s, 70)}" (${e.by}) ${e.at.length > 1 ? `${r1(e.at[0])}–${r1(e.at.at(-1)!)}` : r1(e.at[0])} s`);
  return out.length > most ? [...out.slice(0, most), `and ${out.length - most} more`] : out;
}

/**
 * What a frame's nodes and words measure wrong in its craft, in words: things overlapping, a thing hanging over the
 * edge of the board it lies on, pressed against the frame's or the board's edge, words running onto another thing,
 * words too small to read on a phone. `drawn`: the types that are drawings or writing (a reveal channel), which lie on
 * boards and over things by design; every other node is an object. One line for each finding, with the moments it shows.
 */
export function craftOf(frames: CraftFrame[], frame: [number, number] = [1600, 900], drawn: Set<string> = new Set(), onBoard = false, o: { skip?: string[] } = {}): string[] {
  return craftFound(frames, frame, drawn, onBoard, o).map(f => `${f.line} At ${f.at.slice(0, 6).join(', ')} s.`);
}

/**
 * craftOf's findings with their keys: what each is about (its kind and the nodes it names: "edge|note", "tiny|stage"),
 * the same however the moments or the pixels move, so the review loop's gate can tell a fault a fix made from one
 * that was there before it.
 */
export function craftFound(frames: CraftFrame[], frame: [number, number] = [1600, 900], drawn: Set<string> = new Set(), onBoard = false, o: { skip?: string[] } = {}): { key: string; line: string; at: number[] }[] {
  const [FW, FH] = frame, area = (r: Rect) => r[2] * r[3];
  // (kinds left out by a caller that measures them better: the owner map's overlaps in place of rectangles', 'over', 'onto')
  const skip = new Set(o.skip ?? []);
  const meet = (a: Rect, b: Rect) => { const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]), x1 = Math.min(a[0] + a[2], b[0] + b[2]), y1 = Math.min(a[1] + a[3], b[1] + b[3]); return x1 > x0 && y1 > y0 ? (x1 - x0) * (y1 - y0) : 0; };
  const pct = (r: Rect) => `x ${Math.round(r[0] / FW * 100)}–${Math.round((r[0] + r[2]) / FW * 100)}%, y ${Math.round(r[1] / FH * 100)}–${Math.round((r[1] + r[3]) / FH * 100)}%`;
  const found = new Map<string, { line: string; at: number[] }>();
  const add = (key: string, t: number, line: () => string) => { if (skip.has(key.slice(0, key.indexOf('|')))) return; const f = found.get(key); if (f) f.at.push(t); else found.set(key, { line: line(), at: [t] }); };
  for (const f of frames) {
    // a board: something large that other things lie on (three or more inside it), not a large object in a close-up
    const nodes = (f.nodes ?? []).filter(n => !n.id.includes('/'));
    const holds = (b: typeof nodes[number]) => nodes.filter(n => n !== b && meet(n.rect, b.rect) >= 0.9 * area(n.rect)).length;
    const boards = nodes.filter(n => area(n.rect) >= 0.6 * FW * FH || (area(n.rect) >= 0.08 * FW * FH && holds(n) >= 3)), small = nodes.filter(n => !boards.includes(n));
    const objects = small.filter(n => !drawn.has(n.type));
    // objects over objects
    for (let i = 0; i < objects.length; i++) for (let j = i + 1; j < objects.length; j++) {
      const a = objects[i], b = objects[j], o = meet(a.rect, b.rect), lo = Math.min(area(a.rect), area(b.rect));
      if (lo > 0 && o / lo >= 0.25) add(`over|${a.id}|${b.id}`, f.t, () => `${a.id} (${a.type}) and ${b.id} (${b.type}) overlap: ${Math.round(o / lo * 100)}% of the smaller is covered (${pct(a.rect)} and ${pct(b.rect)}); things set on each other must look meant, else move them apart.`);
    }
    // hanging over a board's edge: partly on it, partly off (a board cut by the frame has no edge where the frame cuts it)
    const edgesOf = (b: typeof nodes[number]) => ({ left: b.rect[0] > 2, top: b.rect[1] > 2, right: b.rect[0] + b.rect[2] < FW - 2, bottom: b.rect[1] + b.rect[3] < FH - 2 });
    for (const n of small) {
      if (n.off) continue;
      for (const b of boards) {
        const o = meet(n.rect, b.rect) / Math.max(1, area(n.rect)), e = edgesOf(b);
        if (o > 0.4 && o < 0.9) {
          const side = n.rect[0] < b.rect[0] ? 'left' : n.rect[0] + n.rect[2] > b.rect[0] + b.rect[2] ? 'right' : n.rect[1] < b.rect[1] ? 'top' : 'bottom';
          if (e[side]) add(`hang|${n.id}|${b.id}`, f.t, () => `${n.id} (${n.type}) hangs over the ${side} edge of ${b.id} (${b.type}): ${Math.round((1 - o) * 100)}% of it lies off it (${pct(n.rect)}).`);
        }
      }
    }
    // pressed against the frame's edge (not running off it), or against the inside edge of the board it lies on
    for (const n of small) {
      if (n.off) continue;
      const g = [n.rect[0], n.rect[1], FW - (n.rect[0] + n.rect[2]), FH - (n.rect[1] + n.rect[3])], k = g.findIndex(v => v < FW * 0.006);
      if (k >= 0) add(`edge|${n.id}`, f.t, () => `${n.id} (${n.type}) is pressed against the frame's ${['left', 'top', 'right', 'bottom'][k]} edge (${Math.round(g[k])} px from it).`);
      for (const b of boards) {
        if (meet(n.rect, b.rect) < area(n.rect) * 0.98) continue;
        const e = edgesOf(b), sides = ['left', 'top', 'right', 'bottom'] as const;
        const gb = [n.rect[0] - b.rect[0], n.rect[1] - b.rect[1], b.rect[0] + b.rect[2] - (n.rect[0] + n.rect[2]), b.rect[1] + b.rect[3] - (n.rect[1] + n.rect[3])], kb = gb.findIndex((v, q) => v < FW * 0.012 && e[sides[q]]);
        if (kb >= 0) add(`bedge|${n.id}|${b.id}`, f.t, () => `${n.id} (${n.type}) is pressed against the ${sides[kb]} edge of ${b.id} (${Math.round(gb[kb])} px from it): give it room, or the frame reads cramped.`);
      }
    }
    // the video's rule that everything lies on its board (look/rules.json layout.onBoard): a piece left outside a board
    // that does not fill the frame, which could grow to hold it (2026-11-18: the memory video kept its grey board small
    // and one tag outside it)
    const main = boards.slice().sort((a, b) => area(b.rect) - area(a.rect))[0];
    if (onBoard && main && area(main.rect) < 0.85 * FW * FH) for (const n of small) {
      if (n.off || boards.some(b => meet(n.rect, b.rect) >= 0.4 * area(n.rect))) continue;
      add(`offboard|${n.id}`, f.t, () => `${n.id} (${n.type}) lies off the board, which covers only ${Math.round(area(main.rect) / (FW * FH) * 100)}% of the frame: put it on the board, and when the board has no room for it, grow the board to fill the frame (the video's layout rule).`);
    }
    // words onto another thing; words too small for a phone (one line for each print, however many words it has)
    const tiny = new Map<string, string[]>();
    for (const w of lines(f.words ?? [])) {
      const cap = w.box[3] / 1.2;
      if (cap < FH * 0.016) tiny.set(w.by, [...tiny.get(w.by) ?? [], w.s]);
      for (const n of objects) {
        if (n.id === w.by || w.by.startsWith(`${n.id}/`)) continue;
        const o = meet(w.box, n.rect);
        if (o >= 0.1 * area(w.box) || o >= 0.5 * w.box[3] * w.box[3]) add(`onto|${w.by}|${n.id}`, f.t, () => `the words "${clip(w.s, 40)}" (${w.by}) run onto ${n.id} (${n.type}): ${Math.round(o / Math.max(1, area(w.box)) * 100)}% of them lie over it (${pct(w.box)}).`);
      }
    }
    for (const [by, ws] of tiny) add(`tiny|${by}`, f.t, () => `${ws.length > 1 ? `${ws.length} words of ${by}` : `"${clip(ws[0], 50)}" (${by})`} ${ws.length > 1 ? `(${ws.slice(0, 2).map(x => `"${clip(x, 24)}"`).join(', ')}…) are` : 'is'} under ${Math.round(FH * 0.016)} px tall in a ${FH} px frame: too small to read on a phone; make ${ws.length > 1 ? 'them' : 'it'} larger, or take ${ws.length > 1 ? 'them' : 'it'} away if ${ws.length > 1 ? 'they carry' : 'it carries'} nothing.`);
  }
  return [...found].map(([key, f]) => ({ key, line: f.line, at: [...new Set(f.at.map(r1))] }));
}
