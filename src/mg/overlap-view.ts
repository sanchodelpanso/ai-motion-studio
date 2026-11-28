// The Overlap view: a frame drawn with a margin of the world round it, its colour taken out, and only what does not fit
// marked. Pink, cross-hatched: the part of a thing another thing hides (the rest of the hidden thing tinted, so it is
// plain which one). Orange: the part of a thing that lies past the frame's edge, solid in the margin, its part inside
// tinted. A thing coming in, going out or travelling is not marked, nor is anything against the edge while the camera
// travels (overlap.ts says which, and which overlaps are meant). Whose cell is whose, and who lies behind it, comes from
// two id passes of the world (view-marks.ts), or for flat layers from each drawn alone in the order they draw.
import { paintFlat, type CompiledComponents } from './flat.ts';
import { OVERLAP_LIMITS, OVERLAP_PAD, type OverlapPlan, type OverlapReport } from './overlap.ts';
import { paintPlaceholder } from './placeholder.ts';
import type { Renderer3D } from './render3d.ts';
import type { FrameState, LayerState } from './types.ts';
import { INK, canvasFor, chipper, greyFrame, layMarks, maskSize, owners3d, pack, rgb, strokeOver } from './view-marks.ts';
export type { OverlapReport } from './overlap.ts';

const HIDDEN = '#ff3d8b', CUT = '#ff8a1f';
/** The frame inside the picture: its share of the picture's size, and the margin's. */
const K = 1 / (1 + 2 * OVERLAP_PAD), M = OVERLAP_PAD * K;

/** A 3D frame in the Overlap view, drawn into a canvas whose transform is in frame px. */
export function paintOverlap3d(c: CanvasRenderingContext2D, r: Renderer3D, state: FrameState, plan: OverlapPlan): OverlapReport {
  const frame = r.framePx;
  r.drawWide(c, state, OVERLAP_PAD);
  greyFrame(c, frame);
  const [w, h] = maskSize(frame, Math.max(320, Math.min(960, c.canvas.width)));
  const { owner, behind, ids } = owners3d(r, state, w, h, { pad: OVERLAP_PAD, behind: true });
  return lay(c, frame, owner, behind!, w, h, ids, plan, state.t);
}

/**
 * A 2D frame in the Overlap view (s seconds into its scene of d): the frame as it plays, set inside the margin, and
 * each layer's own shape taken in the order they draw, so the one drawn later is in front.
 */
export function paintOverlapFlat(c: CanvasRenderingContext2D, state: FrameState, compiled: CompiledComponents, plan: OverlapPlan, o: { s: number; d: number; frame?: [number, number] }): OverlapReport {
  const frame = o.frame ?? [1600, 900], [FW, FH] = frame, env = { missing: paintPlaceholder, ...(o.frame && { frame: o.frame }) };
  c.save(); c.fillStyle = '#3a3c40'; c.fillRect(0, 0, FW, FH);
  c.translate(FW * M, FH * M); c.scale(K, K);
  compiled.frame(c, o.s, o.d, k => paintFlat(k, state, compiled, env));
  c.restore();
  greyFrame(c, frame);
  const [w, h] = maskSize(frame, 640), owner = new Uint16Array(w * h), behind = new Uint16Array(w * h), ids: string[] = [];
  const walk = (l: LayerState, up: number) => {
    const a = up * l.at.a;
    if (a < 0.5) return;
    // a group is what is in it: each of those is a thing of its own
    if (l.type === 'group') { for (const k of l.children) walk(k, a); return; }
    const k = canvasFor('alone', w, h);
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h); k.setTransform(w / FW * K, 0, 0, h / FH * K, w * M, h * M);
    try { paintFlat(k, state, compiled, { ...env, only: new Set([l.id]) }); } catch { return; }
    ids.push(l.id);
    const px = k.getImageData(0, 0, w, h).data, n = ids.length;
    for (let i = 0; i < owner.length; i++) if (px[i * 4 + 3] > 90) { behind[i] = owner[i]; owner[i] = n; }
  };
  for (const l of state.layers) walk(l, 1);
  return lay(c, frame, owner, behind, w, h, ids, plan, state.t);
}

/** What does not fit, found in the two maps (who shows in each cell of the picture, and who lies behind it), marked and named. */
function lay(c: CanvasRenderingContext2D, frame: [number, number], owner: Uint16Array, behind: Uint16Array, w: number, h: number, ids: string[], plan: OverlapPlan, t: number): OverlapReport {
  const [FW, FH] = frame, n = ids.length, L = OVERLAP_LIMITS;
  // the frame in the mask's cells
  const ix0 = Math.round(w * M), ix1 = w - ix0, iy0 = Math.round(h * M), iy1 = h - iy0, inner = (ix1 - ix0) * (iy1 - iy0), least = Math.max(6, Math.round(inner * 0.0004));
  // each node: its cells in the frame and past it, in front and behind another; the edges it crosses; where it is
  const inF = new Uint32Array(n + 1), outF = new Uint32Array(n + 1), sides = new Uint8Array(n + 1), x0 = new Int32Array(n + 1).fill(w), y0 = new Int32Array(n + 1).fill(h), x1 = new Int32Array(n + 1).fill(-1), y1 = new Int32Array(n + 1).fill(-1);
  const pairs = new Map<number, { n: number; x0: number; y0: number; x1: number; y1: number }>();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, f = owner[i], s = behind[i];
    if (!f) continue;
    const inside = x >= ix0 && x < ix1 && y >= iy0 && y < iy1, side = x < ix0 ? 1 : x >= ix1 ? 2 : y < iy0 ? 4 : y >= iy1 ? 8 : 0;
    if (inside) inF[f]++; else { outF[f]++; sides[f] |= side; }
    if (x < x0[f]) x0[f] = x; if (x > x1[f]) x1[f] = x; if (y < y0[f]) y0[f] = y; if (y > y1[f]) y1[f] = y;
    if (!s) continue;
    if (!inside) { outF[s]++; sides[s] |= side; continue; }
    inF[s]++;
    const key = s * (n + 1) + f, p = pairs.get(key);
    if (!p) pairs.set(key, { n: 1, x0: x, y0: y, x1: x, y1: y });
    else { p.n++; if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y; }
  }
  // (a thing that fills most of the frame is the ground of the picture, whatever it is called)
  const judged = (k: number) => !plan.ground(ids[k - 1]) && inF[k] < inner * 0.6;
  const moving = new Set<string>(), still = (k: number) => { if (!plan.moving(ids[k - 1], t)) return true; moving.add(ids[k - 1]); return false; };
  const settled = !plan.travelling(t);
  // frame px of a cell, and of a box of cells
  const fx = (x: number) => Math.round((x - ix0) / (ix1 - ix0) * FW), fy = (y: number) => Math.round((y - iy0) / (iy1 - iy0) * FH);
  const boxOf = (a: number, b: number, e: number, d: number): [number, number, number, number] => [fx(a), fy(b), fx(e + 1) - fx(a), fy(d + 1) - fy(b)];
  const hiddenKeys = new Set<number>(), tinted = new Uint8Array(n + 1), cutK = new Uint8Array(n + 1), rep: OverlapReport = { t, settled, hidden: [], cut: [], moving: [] };
  const where = new Map<string, [number, number]>();
  for (const [key, p] of pairs) {
    const s = Math.floor(key / (n + 1)), f = key % (n + 1);
    if (inF[s] < least || p.n / inF[s] < L.hiddenMin || !judged(s) || plan.ground(ids[f - 1]) || plan.meant(ids[s - 1], ids[f - 1])) continue;
    const a = still(s), b = still(f);
    if (!a || !b) continue;
    hiddenKeys.add(key); tinted[s] = 1;
    rep.hidden.push({ behind: ids[s - 1], front: ids[f - 1], share: p.n / inF[s], box: boxOf(p.x0, p.y0, p.x1, p.y1) });
    where.set(`${ids[s - 1]}|${ids[f - 1]}`, [p.x0, p.y0]);
  }
  if (settled) for (let k = 1; k <= n; k++) {
    const full = inF[k] + outF[k];
    if (inF[k] < least || outF[k] < least || inF[k] / full >= L.cutShare || !judged(k) || plan.bleeds(ids[k - 1]) || !still(k)) continue;
    cutK[k] = 1;
    rep.cut.push({ id: ids[k - 1], outside: outF[k] / full, sides: (['left', 'right', 'top', 'bottom'] as const).filter((_, b) => sides[k] & (1 << b)), box: boxOf(x0[k], y0[k], x1[k], y1[k]) });
  }
  rep.hidden.sort((p, q) => q.share - p.share); rep.cut.sort((p, q) => q.outside - p.outside); rep.moving = [...moving];

  // the margin dimmed, so what is in the frame and what is past it are told apart at a glance
  c.save(); c.globalAlpha = 1; c.fillStyle = 'rgba(12,13,16,.3)';
  c.beginPath(); c.rect(0, 0, FW, FH); c.rect(FW * M, FH * M, FW * K, FH * K); c.fill('evenodd');
  c.restore();
  const img = new ImageData(w, h), out = new Uint32Array(img.data.buffer), pink = rgb(HIDDEN), orange = rgb(CUT), dark = (v: number[]) => v.map(x => Math.round(x * 0.5));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, f = owner[i];
    if (!f) continue;
    const s = behind[i], key = s ? s * (n + 1) + f : -1, inside = x >= ix0 && x < ix1 && y >= iy0 && y < iy1;
    const edgeOf = (v: Uint16Array, k: number) => (x > 0 && v[i - 1] !== k) || (x < w - 1 && v[i + 1] !== k) || (y > 0 && v[i - w] !== k) || (y < h - 1 && v[i + w] !== k);
    if (inside && hiddenKeys.has(key)) out[i] = edgeOf(behind, s) || edgeOf(owner, f) ? pack(dark(pink), 255) : pack(pink, (x + y) % 7 < 2 || (x - y + 8192) % 7 < 2 ? 240 : 120);
    else if (cutK[f]) out[i] = edgeOf(owner, f) ? pack(dark(orange), 255) : pack(orange, inside ? 70 : 220);
    else if (tinted[f]) out[i] = edgeOf(owner, f) ? pack(dark(pink), 230) : pack(pink, 56);
    // (a cut thing that lies behind another in the margin shows there too, lighter)
    else if (!inside && s && cutK[s]) out[i] = pack(orange, (x + y) % 6 < 3 ? 150 : 40);
  }
  layMarks(c, frame, img);

  c.save();
  c.globalAlpha = 1; c.lineJoin = 'miter';
  strokeOver(c, () => c.rect(FW * M, FH * M, FW * K, FH * K), '#ffffff', 2);
  const chip = chipper(c, frame), px = (x: number) => x * FW / w, py = (y: number) => y * FH / h, pc = (v: number) => `${Math.round(v * 100)}%`;
  const count = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const head = [rep.hidden.length ? count(rep.hidden.length, 'overlap', 'overlaps') : 'Nothing overlaps', !settled ? 'camera travelling: the edge is not judged' : rep.cut.length ? `${rep.cut.length} cut by the frame` : 'nothing cut by the frame', ...(rep.moving.length ? [`${rep.moving.length} in motion, not judged`] : [])].join(' · ');
  chip(head, 20, FH - 50, 'rgba(12,13,16,.82)', '#f1f2f4', 20);
  for (const k of rep.cut.slice(0, 10)) { const j = ids.indexOf(k.id) + 1; chip(`${k.id} · ${pc(k.outside)} outside`, px(x0[j]), py(y0[j]) - 28, CUT, INK, 17); }
  for (const hd of rep.hidden.slice(0, 10)) { const at = where.get(`${hd.behind}|${hd.front}`)!; chip(`${hd.behind} behind ${hd.front} · ${pc(hd.share)}`, px(at[0]), py(at[1]) - 28, HIDDEN, INK, 17); }
  c.restore();
  return rep;
}
