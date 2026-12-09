// Checking a look test against its look references, so a test that missed the look is caught before the director
// has to say so: a few measures taken on the pictures (the background colour, the main colours, how much fine
// texture there is), then one look by a model that can see, trait by trait against the art direction's
// signatures. The review says what to fix in Blender terms; look-test.ts runs one more pass with it.
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { extractJson } from '../src/storyboard/generate.ts';
import { specLines } from '../src/storyboard/look-spec.ts';
import type { LookMetrics, LookReview, LookSpec, StoryboardDoc } from '../src/storyboard/types.ts';
import type { ChatClient } from '../src/agents/ollama.ts';
import { clientFor } from './look-variants-job.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';

const FFMPEG = () => process.env.FFMPEG_PATH || 'ffmpeg';
/** Every picture is measured at this width, so texture compares at one scale. */
const MEASURE_WIDTH = 1024;

export function ffmpeg(args: string[], input?: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG(), ['-loglevel', 'error', ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
    const out: Buffer[] = [], err: Buffer[] = [];
    child.stdout.on('data', d => out.push(d));
    child.stderr.on('data', d => err.push(d));
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`ffmpeg: ${Buffer.concat(err).toString().trim().slice(0, 300)}`)));
    child.stdin.end(input);
  });
}

/** A picture's pixels as RGB at `width`, its height following its aspect. */
async function pixels(bytes: Buffer, width: number) {
  const data = await ffmpeg(['-i', 'pipe:0', '-vf', `scale=${width}:-2:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], bytes);
  return { data, width, height: Math.floor(data.length / (width * 3)) };
}

/** The middle third of a picture, at its own size: what the eye judges texture and line by. */
export const detailOf = (bytes: Buffer) => ffmpeg(['-i', 'pipe:0', '-vf', 'crop=iw/3:ih/3:iw/3:ih/3', '-q:v', '3', '-f', 'mjpeg', 'pipe:1'], bytes);

type RGB = [number, number, number];
const hex = (c: RGB) => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

function lab([r, g, b]: RGB): RGB {
  const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const f = (t: number) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** CIE76 ΔE: under about 3 the eye sees one colour. */
const delta = (a: RGB, b: RGB) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

interface Swatch { color: RGB; share: number }

/** The main colours: pixels binned at 4 bits a channel, then bins within ΔE 14 of each other merged. */
function swatches(px: Buffer): Swatch[] {
  const bins = new Map<number, [number, number, number, number]>();
  for (let i = 0; i + 2 < px.length; i += 3) {
    const key = (px[i] >> 4) << 8 | (px[i + 1] >> 4) << 4 | px[i + 2] >> 4;
    const b = bins.get(key) ?? [0, 0, 0, 0];
    b[0]++; b[1] += px[i]; b[2] += px[i + 1]; b[3] += px[i + 2];
    bins.set(key, b);
  }
  return merge([...bins.values()].map(([n, r, g, b]) => ({ color: [r / n, g / n, b / n] as RGB, share: n / (px.length / 3) })));
}

function merge(all: Swatch[], within = 14): Swatch[] {
  const out: Swatch[] = [];
  for (const s of [...all].sort((a, b) => b.share - a.share)) {
    const near = out.find(o => delta(o.color, s.color) < within);
    if (!near) { out.push({ ...s, color: [...s.color] as RGB }); continue; }
    const t = near.share + s.share;
    near.color = near.color.map((v, k) => (v * near.share + s.color[k] * s.share) / t) as RGB;
    near.share = t;
  }
  return out.filter(s => s.share >= 0.01).sort((a, b) => b.share - a.share);
}

/** Fine-scale texture: each pixel's mean contrast with its four neighbours, in luminance 0–255. */
function grain({ data, width, height }: Awaited<ReturnType<typeof pixels>>) {
  const y = (x: number, r: number) => { const i = (r * width + x) * 3; return 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]; };
  let sum = 0, n = 0;
  for (let r = 1; r < height - 1; r += 2) for (let x = 1; x < width - 1; x += 2) {
    sum += Math.abs(y(x, r) - (y(x - 1, r) + y(x + 1, r) + y(x, r - 1) + y(x, r + 1)) / 4);
    n++;
  }
  return n ? sum / n : 0;
}

async function measure(pictures: Buffer[]) {
  const each = await Promise.all(pictures.map(async b => { const p = await pixels(b, MEASURE_WIDTH); return { swatches: swatches(p.data), grain: grain(p) }; }));
  const palette = merge(each.flatMap(e => e.swatches.map(s => ({ ...s, share: s.share / each.length }))));
  return { palette, grain: each.reduce((a, e) => a + e.grain, 0) / Math.max(1, each.length) };
}

/** The measures of the stills against the references. */
export async function lookMetrics(stills: Buffer[], refs: Buffer[]): Promise<LookMetrics | undefined> {
  if (!stills.length || !refs.length) return undefined;
  const [s, r] = await Promise.all([measure(stills), measure(refs)]);
  if (!s.palette.length || !r.palette.length) return undefined;
  const main = (p: Swatch[]) => p.slice(0, 6).map(x => [hex(x.color), Math.round(x.share * 1000) / 10] as [string, number]);
  const foreign = s.palette.filter(x => x.share >= 0.02 && r.palette.every(y => delta(x.color, y.color) > 25)).map(x => hex(x.color));
  return {
    paper: { still: hex(s.palette[0].color), ref: hex(r.palette[0].color), delta: Math.round(delta(s.palette[0].color, r.palette[0].color) * 10) / 10 },
    palette: { still: main(s.palette), ref: main(r.palette) },
    foreign,
    grain: { still: Math.round(s.grain * 10) / 10, ref: Math.round(r.grain * 10) / 10 },
  };
}

export const LOOK_REVIEW_SYSTEM = `You are the art director of an educational video, checking a look test. The look references are the look the director asked for. The stills are 3D renders built to that look; they show different moments and objects than the references, so judge the look, not the content: would a viewer take the stills for the same look? The medium, the palette (which colours and how many), the texture at full size, how shading and shadows are drawn, the line work, the camera projection, how dense the composition is, the type.

Reply with JSON only:
{"verdict": "match" | "close" | "off", "score": <0 to 10>, "traits": [{"trait": "…", "pass": true | false, "seen": "what the stills show for it, in a few words"}], "fixes": ["…"]}

- traits: check every signature you are given, in order. When none are given, first name the 4 or 5 traits that make the references that look, then check those.
- fixes: at most 6, the changes that would close the gap most, most important first, each concrete in Blender terms (a material or shader, the light, the camera, the compositor, the world, the type) with values. None when it matches.
- verdict: match when every trait passes and the look could not be told apart; close when it is the look with flaws; off when it reads as another look. The score says the same out of 10.`;

export interface ReviewInput {
  doc: StoryboardDoc;
  notes: string;
  spec?: LookSpec;
  /** The look references' bytes, and the stills in order. */
  refs: Buffer[];
  stills: Buffer[];
  engine: ShotEngine;
  model: string;
  /** A local model only reviews when it can see. */
  vision?: boolean;
  signal?: AbortSignal;
  client?: ChatClient;
}

/** Review a look test's stills against the look references. Undefined when there is nothing to compare or no eyes to do it. */
export async function reviewLook(o: ReviewInput): Promise<Omit<LookReview, 'passes'> | undefined> {
  if (!o.refs.length || !o.stills.length || (o.engine === 'ollama' && !o.vision)) return undefined;
  const metrics = await lookMetrics(o.stills, o.refs).catch(() => undefined);
  const detail = await detailOf(o.stills[0]).catch(() => null);
  const signatures = o.spec?.signatures ?? [];
  const prompt = [
    `# Look test for “${o.doc.title}”`,
    `## The art direction\n${o.notes.trim() || 'None written: the look references are the look.'}`,
    o.spec ? `## Its parts\n${specLines(o.spec, o.doc.legend).join('\n')}` : '',
    signatures.length ? `## Signatures to check, in this order\n${signatures.map((s, i) => `${i + 1}. ${s}`).join('\n')}` : '## Signatures\nNone written: name the traits that make the references that look, then check them.',
    metrics ? [
      '## Measured on the pictures',
      `- Background: stills ${metrics.paper.still}, references ${metrics.paper.ref} (ΔE ${metrics.paper.delta}; under 3 is the same colour).`,
      `- Main colours of the stills: ${metrics.palette.still.map(([c, p]) => `${c} ${p}%`).join(', ')}.`,
      `- Main colours of the references: ${metrics.palette.ref.map(([c, p]) => `${c} ${p}%`).join(', ')}.`,
      metrics.foreign.length ? `- In the stills but in no reference: ${metrics.foreign.join(', ')}.` : '',
      `- Fine texture: stills ${metrics.grain.still}, references ${metrics.grain.ref} (0 is perfectly smooth).`,
    ].filter(Boolean).join('\n') : '',
    `## The pictures\nThe first ${o.refs.length === 1 ? 'picture is the look reference' : `${o.refs.length} pictures are the look references`}; the next ${o.stills.length === 1 ? 'is the still' : `${o.stills.length} are the stills, in order`}${detail ? '; the last is the middle third of still 1 at full size, for texture and line' : ''}.`,
  ].filter(Boolean).join('\n\n');
  const images = [...o.refs, ...o.stills, ...(detail ? [detail] : [])].map(b => b.toString('base64'));
  const client = o.client ?? clientFor({ engine: o.engine, effort: 'low' });
  const reply = await client.chat({
    model: o.model, temperature: 0.2, numCtx: 16_384, numPredict: 2_000, signal: o.signal,
    messages: [{ role: 'system', content: LOOK_REVIEW_SYSTEM }, { role: 'user', content: prompt, images }],
  });
  const r = extractJson(reply.content) as Partial<LookReview> | null;
  const verdict = r?.verdict === 'match' || r?.verdict === 'close' || r?.verdict === 'off' ? r.verdict : null;
  if (!verdict) throw new Error('The review could not be read.');
  const traits = Array.isArray(r?.traits) ? r.traits.flatMap(t => typeof t?.trait === 'string' ? [{ trait: t.trait.slice(0, 240), pass: t.pass === true, seen: String(t.seen ?? '').slice(0, 300) }] : []).slice(0, 8) : [];
  const fixes = Array.isArray(r?.fixes) ? r.fixes.filter((f): f is string => typeof f === 'string' && !!f.trim()).map(f => f.trim().slice(0, 400)).slice(0, 6) : [];
  const score = Math.max(0, Math.min(10, Math.round(Number(r?.score) || 0)));
  return { verdict, score, traits, fixes, ...(metrics && { metrics }), ...(reply.cost !== undefined && { cost: reply.cost }) };
}

/** The bytes of the pictures under scenes/ a review compares against. */
export const readAll = (files: string[]) => Promise.all(files.map(f => readFile(f)));
