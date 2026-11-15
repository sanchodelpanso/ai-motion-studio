// Jumps in a take: places where part of the frame changes all at once, within one frame, while the frames either side
// hold still: the "non smooth change" a viewer sees and a frame sampled at a settled moment never shows (2026-11-15,
// v3 comment 258: the instruction register went from empty to eight bits in one frame and the review passed it).
// Measured only where the graph changes something discretely: each clip's start and end, each key, each whole number a
// driven channel crosses (a part's code switches what it draws there: `s >= 2`). Where nothing moves, or a clip runs
// smoothly, nothing is drawn. At each point four small frames (one before the frame before, the two either side,
// one after) are compared cell by cell; a cell jumps when it changes across the point many times more than across
// the frames beside it. Jumping cells next to each other make one jump, named by the nodes it covers.
import type { Page } from 'playwright';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { durationOf, frameOf } from '../../src/storyboard/types.ts';
import { solveTiming } from '../../src/mg/time.ts';
import { cameraCuts } from '../../src/mg/camcuts.ts';
import type { ComponentDef, MotionDoc } from '../../src/mg/types.ts';
import { drawSequenceFrames, type DrawnFrame } from './frames.ts';
import { readyMgPage } from './page.ts';
import { spanOf, takeVoice } from './store.ts';

const FPS = 24, F = 1 / FPS;
/** The most points one scan draws, and the most jumps it shows close up. */
const MOST_POINTS = 120, MOST_SHOWN = 6;

export interface Jump { t: number; box: [number, number, number, number]; nodes: string[]; causes: string[]; size: number }
export interface Scan { points: number; jumps: Jump[]; sheet: string | null; text: string }

const r2 = (t: number) => Math.round(t * 100) / 100;

/** The points of a take's graph inside one stretch of its clock, each with what happens there. */
export function graphPoints(doc: StoryboardDoc, seq: MotionDoc['sequences'][string], from: number, to: number): { t: number; causes: string[] }[] {
  const { duration, wordAt } = takeVoice(doc, seq), timing = solveTiming(seq, { duration, wordAt });
  const raw: { t: number; cause: string }[] = [];
  for (const c of seq.clips) {
    const w = timing.solved.get(c.id);
    if (!w) continue;
    const [a, b] = w, what = `${c.target} ${c.channel}`;
    if (c.verb === 'keys' && Array.isArray(c.keys)) {
      for (const k of c.keys as [number, unknown][]) raw.push({ t: a + (b - a) * k[0], cause: `a key of ${c.id} (${what})` });
      continue;
    }
    if (b - a <= F) { raw.push({ t: a, cause: `${c.id} sets ${what}${c.verb === 'drive' ? ` to ${c.to}` : ''} at once` }); continue; }
    raw.push({ t: a, cause: `${c.id} starts (${what})` }, { t: b, cause: `${c.id} ends (${what}${c.verb === 'drive' ? ` at ${c.to}` : ''})` });
    // a driven channel going linearly through whole numbers: a part's code often switches what it draws at each
    const f = Number(c.from), e = Number(c.to);
    if (c.verb === 'drive' && Number.isFinite(f) && Number.isFinite(e) && Math.abs(e - f) >= 2 && (c.ease ?? 'linear') === 'linear')
      for (let n = Math.ceil(Math.min(f, e)) ; n <= Math.floor(Math.max(f, e)); n++) if (n !== f && n !== e) raw.push({ t: a + (b - a) * (n - f) / (e - f), cause: `${what} crosses ${n} in ${c.id}` });
  }
  const inside = raw.filter(p => p.t > from + 1.5 * F && p.t < to - 1.5 * F).sort((x, y) => x.t - y.t);
  const out: { t: number; causes: string[] }[] = [];
  for (const p of inside) { const last = out.at(-1); if (last && p.t - last.t < F) { if (!last.causes.includes(p.cause)) last.causes.push(p.cause); } else out.push({ t: p.t, causes: [p.cause] }); }
  return out;
}

/** tsx names the functions it compiles with a __name helper the page lacks: given it there (a string, left as it is). */
const named = (page: Page) => page.evaluate('window.__name = window.__name || ((f) => f)');

/** In the render page: each pair's change cell by cell (share of a cell's pixels that changed), from frames by index. */
async function cellChanges(page: Page, frames: string[], pairs: [number, number][], grid: [number, number]): Promise<number[][]> {
  await named(page);
  return page.evaluate(async ({ frames, pairs, grid }) => {
    const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('a frame did not load')); i.src = src; });
    const imgs = await Promise.all(frames.map(load)), W = imgs[0].width, H = imgs[0].height;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    const grey = imgs.map(i => { x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H); for (let k = 0; k < g.length; k++) g[k] = (d[k * 4] * 3 + d[k * 4 + 1] * 6 + d[k * 4 + 2]) / 10; return g; });
    const [gx, gy] = grid;
    return pairs.map(([a, b]) => {
      const A = grey[a], B = grey[b], cells = new Array(gx * gy).fill(0), n = new Array(gx * gy).fill(0);
      for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const k = y * W + xx, cell = Math.min(gy - 1, Math.floor(y / H * gy)) * gx + Math.min(gx - 1, Math.floor(xx / W * gx)); n[cell]++; if (Math.abs(A[k] - B[k]) > 24) cells[cell]++; }
      return cells.map((v, i) => v / Math.max(1, n[i]));
    });
  }, { frames, pairs, grid });
}

/** In the render page: one sheet, each jump a row of its area before and after, under a label. */
async function jumpSheet(page: Page, rows: { a: string; b: string; box: number[]; label: string }[]): Promise<string> {
  await named(page);
  return page.evaluate(async rows => {
    const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('a frame did not load')); i.src = src; });
    const H = 260, GAP = 10, LABEL = 26, cuts = [];
    for (const r of rows) {
      const [a, b] = await Promise.all([load(r.a), load(r.b)]), W = a.width, Hh = a.height;
      // the jump's area with room round it, at least a fifth of the frame each way
      const cx = (r.box[0] + r.box[1]) / 200, cy = (r.box[2] + r.box[3]) / 200;
      const w = Math.min(1, Math.max(.2, (r.box[1] - r.box[0]) / 100 * 1.6)), h = Math.min(1, Math.max(.2, (r.box[3] - r.box[2]) / 100 * 1.6));
      const sx = Math.max(0, Math.min(1 - w, cx - w / 2)) * W, sy = Math.max(0, Math.min(1 - h, cy - h / 2)) * Hh, sw = w * W, sh = h * Hh;
      cuts.push({ a, b, sx, sy, sw, sh, ww: Math.round(sw / sh * H), r });
    }
    const width = Math.max(...cuts.map(k => k.ww * 2 + GAP * 3)), sheet = document.createElement('canvas');
    sheet.width = width; sheet.height = cuts.length * (H + LABEL + GAP) + GAP;
    const c = sheet.getContext('2d')!;
    c.fillStyle = '#16181c'; c.fillRect(0, 0, sheet.width, sheet.height);
    cuts.forEach((k, i) => {
      const y = GAP + i * (H + LABEL + GAP);
      c.fillStyle = '#e8e8e8'; c.font = '600 15px system-ui, sans-serif'; c.textBaseline = 'middle'; c.fillText(k.r.label, GAP, y + LABEL / 2);
      c.drawImage(k.a, k.sx, k.sy, k.sw, k.sh, GAP, y + LABEL, k.ww, H);
      c.drawImage(k.b, k.sx, k.sy, k.sw, k.sh, GAP * 2 + k.ww, y + LABEL, k.ww, H);
      // the jump's own area outlined on both
      const bx = (k.r.box[0] / 100 * k.a.width - k.sx) / k.sw * k.ww, by = (k.r.box[2] / 100 * k.a.height - k.sy) / k.sh * H;
      const bw = (k.r.box[1] - k.r.box[0]) / 100 * k.a.width / k.sw * k.ww, bh = (k.r.box[3] - k.r.box[2]) / 100 * k.a.height / k.sh * H;
      c.strokeStyle = 'rgba(255,60,60,.9)'; c.lineWidth = 2; c.setLineDash([6, 4]);
      for (const ox of [GAP, GAP * 2 + k.ww]) c.strokeRect(ox + bx, y + LABEL + by, bw, bh);
      c.setLineDash([]);
    });
    return sheet.toDataURL('image/jpeg', .88);
  }, rows);
}

/**
 * The jumps of one scene of a take (its stretch of a shot's clock), drawn as look_at draws it. Times in the answer are
 * seconds into the scene.
 */
export async function scanJumps(doc: StoryboardDoc, motion: MotionDoc, key: string, defs: Record<string, ComponentDef>, sceneId: string): Promise<Scan> {
  const seq = motion.sequences[key], scene = doc.scenes.find(s => s.id === sceneId);
  if (!seq || !scene) throw new Error(`No take ${key} of ${sceneId}.`);
  const off = (seq.span?.length ?? 0) > 1 ? spanOf(doc, seq).find(x => x.scene.id === sceneId)?.at ?? 0 : 0, d = durationOf(scene);
  let points = graphPoints(doc, seq, off, off + d);
  // the camera's cuts in this stretch, from the graph (2026-11-15, memory note 28): each hard one a jump of the whole frame
  const { duration: vd, wordAt } = takeVoice(doc, seq), cuts = cameraCuts(seq, solveTiming(seq, { duration: vd, wordAt })).filter(c => c.t >= off && c.t < off + d);
  const cutText = `Camera cuts (the camera in one place on one frame and another on the next, read from the graph): ${cuts.length ? cuts.map((c, k) => `cut ${k + 1} at ${r2(c.t - off)} s (${c.clip}), ${c.play && c.play.kind !== 'cut' && c.play.length > 0 ? `plays as ${c.play.kind} over ${c.play.length} s` : 'HARD: one frame to the next'}`).join('; ') : 'none'}.`;
  if (points.length > MOST_POINTS) points = Array.from({ length: MOST_POINTS }, (_, k) => points[Math.round(k * (points.length - 1) / (MOST_POINTS - 1))]);
  if (!points.length) return { points: 0, jumps: [], sheet: null, text: `Jumps: the graph changes nothing at once in this scene (no clip starts, ends or keys in it).\n${cutText}` };
  // four frames a point: before the frame before, the frame before, the frame after, after the frame after
  const at = new Map<number, number>(), times: number[] = [];
  const idx = (t: number) => { const k = Math.round(t * 1000) / 1000; if (!at.has(k)) { at.set(k, times.length); times.push(k); } return at.get(k)!; };
  const quads = points.map(p => [p.t - 1.5 * F, p.t - 0.5 * F, p.t + 0.5 * F, p.t + 1.5 * F].map(idx));
  const frames: DrawnFrame[] = [];
  for (let k = 0; k < times.length; k += 40) frames.push(...await drawSequenceFrames(doc, motion, seq, defs, times.slice(k, k + 40), { width: 480, rects: true }));
  const ok = frames.every(f => f.jpeg && !f.error);
  if (!ok) throw new Error(`Some frames did not draw: ${frames.flatMap(f => f.error ?? []).slice(0, 2).join('; ')}`);
  const page = await readyMgPage(), grid: [number, number] = [40, Math.max(12, Math.round(40 * frameOf(doc)[1] / frameOf(doc)[0]))];
  const pairs: [number, number][] = quads.flatMap(q => [[q[0], q[1]], [q[1], q[2]], [q[2], q[3]]] as [number, number][]);
  const changes: number[][] = [];
  for (let k = 0; k < pairs.length; k += 60) changes.push(...await cellChanges(page, frames.map(f => f.jpeg), pairs.slice(k, k + 60), grid));
  const [gx, gy] = grid, jumps: Jump[] = [];
  points.forEach((p, i) => {
    const [before, across, after] = changes.slice(i * 3, i * 3 + 3);
    const hot = across.map((v, c) => v >= 0.08 && v >= 3 * Math.max(before[c], after[c]) + 0.02);
    // jumping cells next to each other: one jump each
    const seen = new Set<number>();
    for (let c = 0; c < hot.length; c++) {
      if (!hot[c] || seen.has(c)) continue;
      const group: number[] = [], todo = [c];
      seen.add(c);
      while (todo.length) {
        const q = todo.pop()!; group.push(q);
        const qx = q % gx, qy = Math.floor(q / gx);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const nx = qx + dx, ny = qy + dy, n = ny * gx + nx;
          if (nx >= 0 && ny >= 0 && nx < gx && ny < gy && hot[n] && !seen.has(n)) { seen.add(n); todo.push(n); }
        }
      }
      const size = group.reduce((s, q) => s + across[q], 0);
      if (group.length < 3 && size < 0.4) continue;
      const xs = group.map(q => q % gx), ys = group.map(q => Math.floor(q / gx));
      const box: [number, number, number, number] = [Math.round(Math.min(...xs) / gx * 100), Math.round((Math.max(...xs) + 1) / gx * 100), Math.round(Math.min(...ys) / gy * 100), Math.round((Math.max(...ys) + 1) / gy * 100)];
      // the nodes it covers: those whose place on screen holds most of it, in the frame after
      const f = frames[quads[i][2]], [FW, FH] = frameOf(doc);
      const nodes = (f.nodes ?? []).map(n => {
        const nx0 = n.rect[0] / FW * 100, nx1 = (n.rect[0] + n.rect[2]) / FW * 100, ny0 = n.rect[1] / FH * 100, ny1 = (n.rect[1] + n.rect[3]) / FH * 100;
        const ov = Math.max(0, Math.min(box[1], nx1) - Math.max(box[0], nx0)) * Math.max(0, Math.min(box[3], ny1) - Math.max(box[2], ny0));
        return { id: n.id, ov, small: (nx1 - nx0) * (ny1 - ny0) };
      }).filter(n => n.ov > 0).sort((a, b) => b.ov - a.ov || a.small - b.small).slice(0, 3).map(n => n.id);
      jumps.push({ t: r2(p.t - off), box, nodes, causes: p.causes, size });
    }
  });
  jumps.sort((a, b) => b.size - a.size);
  const shown = jumps.slice(0, MOST_SHOWN).sort((a, b) => a.t - b.t);
  let sheet: string | null = null;
  if (shown.length) {
    const big = await drawSequenceFrames(doc, motion, seq, defs, shown.flatMap(j => [r2(j.t + off - 0.5 * F), r2(j.t + off + 0.5 * F)]), { width: 960 });
    sheet = await jumpSheet(page, shown.map((j, k) => ({ a: big[k * 2].jpeg, b: big[k * 2 + 1].jpeg, box: j.box, label: `${k + 1}. ${j.t} s: the frame before | the frame after${j.nodes.length ? ` (${j.nodes.join(', ')})` : ''}` })));
  }
  const line = (j: Jump, k?: number) => `${k !== undefined ? `${k + 1}. ` : '- '}${j.t} s, x ${j.box[0]}–${j.box[1]}%, y ${j.box[2]}–${j.box[3]}%${j.nodes.length ? ` (${j.nodes.join(', ')})` : ''}: ${j.causes.slice(0, 3).join('; ')}`;
  const text = [`Jumps (measured at the ${points.length} points of the graph in this scene where something starts, ends, lands on a key or crosses a whole number; a jump: part of the frame changes within one frame, 1/24 s, while the frames either side hold still): ${jumps.length ? `${jumps.length} found.` : 'none.'}`,
    ...shown.map(line),
    ...(jumps.length > MOST_SHOWN ? [`Smaller ones (no picture; look_at those moments to see them): ${jumps.slice(MOST_SHOWN, MOST_SHOWN + 12).sort((a, b) => a.t - b.t).map(j => `${j.t} s (x ${j.box[0]}–${j.box[1]}%, y ${j.box[2]}–${j.box[3]}%${j.nodes.length ? `, ${j.nodes[0]}` : ''})`).join(', ')}${jumps.length > MOST_SHOWN + 12 ? `, and ${jumps.length - MOST_SHOWN - 12} more` : ''}.`] : []),
    ...(shown.length ? [`The sheet shows each of the first ${shown.length} as the frame before and the frame after, its area outlined in red.`] : []), cutText].join('\n');
  return { points: points.length, jumps, sheet, text };
}
