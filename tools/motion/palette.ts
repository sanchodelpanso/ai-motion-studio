// The look's palette from a video, and a new palette proposed by an agent (the look popover's Palette section).
// Extraction: frames of the board's own picture (each played take, drawn at its settled moments) or of any video file,
// reduced to the colours that dominate them (k-means in Lab, near copies merged), kept beside the look
// (look/extracted.json) so the popover and the chat both read them. The look's fields (its P: one name per colour, each
// with the meaning look/rules.json gives it) are what a palette is made of, so the agent is asked for a colour per field.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatMessage } from '../../src/agents/ollama.ts';
import { extractJson } from '../../src/storyboard/generate.ts';
import type { ShotEngine } from '../../src/storyboard/api.ts';
import { during } from '../activity.ts';
import { hold } from '../busy.ts';
import { fail } from '../http.ts';
import { clientFor } from '../plan-review.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { drawSequenceFrames, settledMoments } from './frames.ts';
import { readRules } from './rules.ts';
import { componentsOf, projectDir, readMotion } from './store.ts';

export interface Swatch { hex: string; share: number }
export interface Extracted { at: number; source: string; frames: number; swatches: Swatch[] }
/** A look field (a name in P) with what the video's rules say it is for. */
export interface Role { role: string; means: string }

const HEX = /^#[0-9a-f]{6}$/i;
const file = (board: string) => path.join(projectDir(board), 'look', 'extracted.json');

// ── colour maths (sRGB ↔ CIE Lab, D65) ──

const lin = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const gam = (v: number) => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const f3 = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function toLab(r: number, g: number, b: number): [number, number, number] {
  const [R, G, B] = [lin(r), lin(g), lin(b)], X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  return [116 * f3(Y) - 16, 500 * (f3(X) - f3(Y)), 200 * (f3(Y) - f3(Z))];
}
function labHex(L: number, a: number, b: number): string {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, inv = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787);
  const X = inv(fx) * 0.95047, Y = inv(fy), Z = inv(fz) * 1.08883;
  const r = X * 3.2406 + Y * -1.5372 + Z * -0.4986, g = X * -0.9689 + Y * 1.8758 + Z * 0.0415, bl = X * 0.0557 + Y * -0.204 + Z * 1.057;
  return '#' + [r, g, bl].map(v => gam(v).toString(16).padStart(2, '0')).join('');
}
const dist = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/** k-means++ in Lab from a seeded start: the centres of `k` clusters of `pts`. */
function cluster(pts: [number, number, number][], k: number, rnd: () => number): number[][] {
  const centres: number[][] = [pts[Math.floor(rnd() * pts.length)].slice()], near = new Float64Array(pts.length).fill(Infinity);
  while (centres.length < k) {
    let sum = 0; const last = centres[centres.length - 1];
    for (let i = 0; i < pts.length; i++) { const d = dist(pts[i], last); near[i] = Math.min(near[i], d * d); sum += near[i]; }
    let x = rnd() * sum, pick = 0; for (; pick < pts.length - 1; pick++) { x -= near[pick]; if (x <= 0) break; }
    centres.push(pts[pick].slice());
  }
  for (let round = 0; round < 14; round++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (const p of pts) {
      let best = 0, bd = Infinity; for (let c = 0; c < centres.length; c++) { const d = dist(p, centres[c]); if (d < bd) { bd = d; best = c; } }
      const s = sums[best]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
    }
    centres.forEach((c, i) => { const s = sums[i]; if (s[3]) { c[0] = s[0] / s[3]; c[1] = s[1] / s[3]; c[2] = s[2] / s[3]; } });
  }
  return centres;
}

/**
 * The colours that dominate `rgb` (packed r, g, b bytes), most of the picture first. A desk of paper is most of every frame,
 * so the ground is found first and thinned to a quarter before the clusters are made: otherwise the few colours that matter
 * (the accent, the dark parts) are lost in its shades. Shares are of the whole picture, thinned or not.
 */
export function dominant(rgb: Uint8Array, k = 16): Swatch[] {
  const total = Math.floor(rgb.length / 3), step = Math.max(1, Math.floor(total / 60_000)), pts: [number, number, number][] = [];
  for (let i = 0; i < total; i += step) pts.push(toLab(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]));
  if (pts.length < k) throw fail(422, 'Too little picture to take a palette from.');
  let seed = 7; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const first = cluster(pts, 6, rnd), count = first.map(() => 0);
  for (const p of pts) { let b = 0, bd = Infinity; first.forEach((c, i) => { const d = dist(p, c); if (d < bd) { bd = d; b = i; } }); count[b]++; }
  const ground = first[count.indexOf(Math.max(...count))], thin = pts.filter(p => dist(p, ground) >= 12 || rnd() < 0.25);
  const centres = cluster(thin.length >= k ? thin : pts, k, rnd), weight = centres.map(() => 0);
  for (const p of pts) { let b = 0, bd = Infinity; centres.forEach((c, i) => { const d = dist(p, c); if (d < bd) { bd = d; b = i; } }); weight[b]++; }
  // near copies (ΔE under 6) become one, at the weighted mean
  const merged: { lab: number[]; n: number }[] = [];
  for (const i of centres.map((_, c) => c).sort((a, b) => weight[b] - weight[a])) {
    if (!weight[i]) continue;
    const twin = merged.find(m => dist(m.lab, centres[i]) < 6);
    if (twin) { const n = twin.n + weight[i]; twin.lab = twin.lab.map((v, j) => (v * twin.n + centres[i][j] * weight[i]) / n); twin.n = n; } else merged.push({ lab: centres[i].slice(), n: weight[i] });
  }
  return merged.map(m => ({ hex: labHex(m.lab[0], m.lab[1], m.lab[2]), share: Math.round(m.n / pts.length * 10_000) / 10_000 }))
    .filter(s => s.share >= 0.0005).sort((a, b) => b.share - a.share);
}

// ── frames → pixels ──

/** An image (any format ffmpeg reads), or a video sampled every `every` seconds, as packed rgb at `width` px across. */
function pixels(input: { image: Buffer } | { video: string; every: number; most: number }, width = 96): Promise<Buffer> {
  const args = 'image' in input
    ? ['-loglevel', 'error', '-i', 'pipe:0', '-vf', `scale=${width}:-2:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1']
    : ['-loglevel', 'error', '-i', input.video, '-vf', `fps=1/${input.every},scale=${width}:-2:flags=area`, '-frames:v', String(input.most), '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'];
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', args), out: Buffer[] = [], err: Buffer[] = [];
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => err.push(d));
    p.on('error', e => reject(fail(500, `ffmpeg did not start: ${e.message}`)));
    p.on('close', code => code === 0 ? resolve(Buffer.concat(out)) : reject(fail(422, `ffmpeg could not read the picture: ${Buffer.concat(err).toString().trim().split('\n').pop()}`)));
    if ('image' in input) { p.stdin.on('error', () => undefined); p.stdin.end(input.image); }
  });
}

/** A video's length in seconds (ffprobe). */
function seconds(video: string): Promise<number> {
  return new Promise(resolve => {
    const p = spawn('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]); let out = '';
    p.stdout.on('data', d => { out += d; }); p.on('error', () => resolve(60)); p.on('close', () => resolve(Number(out.trim()) || 60));
  });
}

/** `count` frames of the board's picture: its played takes spread evenly through the video, two settled moments of each. */
async function boardFrames(board: string, count: number): Promise<Buffer[]> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  if (!motion) throw fail(404, `"${board}" has no motion graph to draw.`);
  const order = [...new Set(doc.scenes.map(s => motion.play?.[s.id]).filter((k): k is string => !!k && !!motion.sequences[k]))];
  if (!order.length) throw fail(409, 'No take is played yet, so there is no picture to take a palette from.');
  const keys = Array.from({ length: Math.min(order.length, Math.max(1, Math.ceil(count / 2))) }, (_, i) => order[Math.floor((i + .5) * order.length / Math.min(order.length, Math.ceil(count / 2)))]);
  const { defs } = await componentsOf(board, motion), shots: Buffer[] = [];
  for (const key of keys) {
    const seq = motion.sequences[key], moments = settledMoments(doc, seq, 6), times = moments.length > 1 ? [moments[0], moments[moments.length - 1]] : moments;
    try {
      for (const f of await drawSequenceFrames(doc, motion, seq, defs, times, { width: 480 })) if (!f.error && f.jpeg) shots.push(Buffer.from(f.jpeg.split(',')[1], 'base64'));
    } catch { /* a take that will not draw is left out; the palette is of the ones that do */ }
  }
  if (!shots.length) throw fail(500, 'No frame could be drawn.');
  return shots;
}

/**
 * The colours of the video: `video` a file's path, else the board's own picture. Kept in look/extracted.json.
 * `frames` is how many frames are looked at (the board's picture: about two per take).
 */
export function extractPalette(board: string, r: { video?: string; frames?: number }): Promise<Extracted> {
  const frames = Math.max(4, Math.min(60, Math.round(r.frames ?? 24)));
  return hold(during(board, 'Taking the palette from the video', async () => {
    let source: string, raw: Buffer[];
    if (r.video) {
      if (!path.isAbsolute(r.video) || !existsSync(r.video)) throw fail(400, 'video: the full path of a video file on this computer.');
      source = path.basename(r.video); raw = [await pixels({ video: r.video, every: Math.max(.25, await seconds(r.video) / (frames * 2)), most: frames * 2 })];
    } else {
      source = 'the video'; raw = await Promise.all((await boardFrames(board, frames)).map(image => pixels({ image })));
    }
    const all = Buffer.concat(raw), swatches = dominant(new Uint8Array(all.buffer, all.byteOffset, all.length), 16);
    const made: Extracted = { at: Date.now(), source, frames: r.video ? Math.round(all.length / (96 * 54 * 3)) : raw.length, swatches };
    await mkdir(path.dirname(file(board)), { recursive: true });
    await writeFile(file(board), JSON.stringify(made, null, 1) + '\n');
    return made;
  }));
}

export async function readExtracted(board: string): Promise<Extracted | null> {
  return JSON.parse(await readFile(file(board), 'utf8').catch(() => 'null')) as Extracted | null;
}

/** Each look field with what the board's rules say it is for (a field named only as an "also" of another gets its meaning). */
export async function rolesOf(board: string): Promise<Record<string, Role>> {
  const rules = await readRules(board), out: Record<string, Role> = {};
  for (const c of rules?.colours ?? []) { out[c.palette] = { role: c.role, means: c.means }; for (const a of c.also ?? []) out[a] ??= { role: c.role, means: `${c.means} (the ${a} shade)` }; }
  return out;
}

const SYSTEM = `You are the colour director of a studio that makes explainer videos with a lit 3D look: parts lie on a paper desk under one warm key light. The look has named colour fields (its palette), each with one job. You propose a new palette: a colour for the fields.

Rules:
- Every field keeps its job. Paper stays the ground; ink stays readable on it; the accent is still the first thing the eye goes to; a warning still reads as a warning; dim and inactive colours stay quiet.
- Keep the structure: fields that were near each other in lightness stay near (a paper, its lighter and its edge tone differ by a little); a field much darker or lighter than the paper stays so. Shades of one family stay one family.
- The colours are lit: the key and the sky add up to a little over full strength, so a light surface colour above about #f4f4f4 clips to flat white and loses its shading. Keep light surfaces at or under about 93% lightness, and keep the warm cast of the paper modest (not yellow).
- No new field and no field left out: reply with a colour for every field listed, as #rrggbb.
- If colours were taken from a video, they are the mood to follow: use them (and tones between them) where the job allows, rather than copying them blindly onto fields whose job they cannot do.

Reply with JSON only: {"name": "two or three words", "mood": "one short line on the feel", "palette": {"<field>": "#rrggbb", …}}`;

export interface Proposal { name: string; mood?: string; palette: Record<string, string>; dropped: string[] }

/** A new palette for the look's fields in one text call; nothing is kept: the popover tries it on the stage. */
export function proposePalette(board: string, current: Record<string, string>, r: { brief?: string; engine: ShotEngine; model?: string; effort?: string }): Promise<Proposal> {
  const fields = Object.entries(current).filter(([, c]) => HEX.test(String(c)));
  if (!fields.length) throw fail(400, 'The look has no palette fields to propose colours for.');
  return hold(during(board, `Proposing a palette with ${r.engine}`, async () => {
    const [roles, extracted] = await Promise.all([rolesOf(board), readExtracted(board)]);
    const prompt = [
      `## The fields\n${fields.map(([k, c]) => `- ${k} ${c}${roles[k] ? `: ${roles[k].role}; ${roles[k].means}` : ''}`).join('\n')}`,
      extracted ? `## Colours taken from ${extracted.source}, most of the picture first\n${extracted.swatches.map(s => `${s.hex} ${(s.share * 100).toFixed(1)}%`).join(', ')}` : '',
      `## Asked for\nA palette for all ${fields.length} fields.${r.brief?.trim() ? ` The director wants: ${r.brief.trim().slice(0, 600)}` : ''}`,
    ].filter(Boolean).join('\n\n');
    const messages: ChatMessage[] = [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }];
    const model = r.model ?? (r.engine === 'claude' ? 'opus' : undefined);
    for (let attempt = 1; ; attempt++) {
      const reply = await clientFor(r.engine, r.effort ?? 'medium').chat({ model: model as string, messages, temperature: 0.8, numCtx: 16_384, numPredict: 4_000 });
      try {
        const raw = extractJson(reply.content) as { name?: unknown; mood?: unknown; palette?: unknown };
        const given = raw.palette && typeof raw.palette === 'object' ? raw.palette as Record<string, unknown> : {}, palette: Record<string, string> = {}, dropped: string[] = [];
        for (const [k, c] of fields) { const v = given[k]; if (typeof v === 'string' && HEX.test(v.trim())) { if (v.trim().toLowerCase() !== c.toLowerCase()) palette[k] = v.trim().toLowerCase(); } else dropped.push(k); }
        if (!Object.keys(palette).length && dropped.length > fields.length / 2) throw new Error('It names colours for too few of the fields.');
        return { name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 60) : 'Proposed', ...(typeof raw.mood === 'string' && raw.mood.trim() && { mood: raw.mood.trim().slice(0, 200) }), palette, dropped };
      } catch (e) {
        if (attempt >= 2) throw fail(502, `The palette could not be used: ${(e as Error).message}`);
        messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${(e as Error).message} Reply again with the JSON only, as asked.` });
      }
    }
  }));
}
