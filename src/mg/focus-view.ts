// The Focus view: a frame with its colour taken out, and only what the voice is on filled in, each subject in a colour
// of its own, so a glance says whether the subject is the biggest thing in the middle (the creator, 2026-11-28: "would
// allow to evaluate for human and agent if subjects in center and focused"). What the voice has left behind and still
// shows is hatched amber inside a dotted outline, with how long it has been unused: the leftovers nobody cleared. Over
// it: the centre zone the subject's middle should fall in, that middle as a ring (coral outside the zone), and each
// subject's name. Which node is which comes from focus.ts; whose pixel is whose from an id pass of the world (own.ts),
// or for flat layers from each drawn alone.
import { paintFlat, type CompiledComponents } from './flat.ts';
import { CENTRE_ZONE, type FocusAt, type FocusBlob, type FocusMark, type FocusPlan, type FocusReport } from './focus.ts';
export type { FocusReport } from './focus.ts';
import { paintPlaceholder } from './placeholder.ts';
import { overlaid, type Renderer3D } from './render3d.ts';
import type { FrameState, LayerState } from './types.ts';
import { INK, WARN as OFF, canvasFor, chipper, greyFrame, layMarks, maskSize, owners3d, pack, rgb, strokeOver } from './view-marks.ts';
export { greyFrame } from './view-marks.ts';

// (cyan last: it is the colour of the player's own marks, a comment's area and what Inspect outlines)
const COLOURS: [string, string][] = [['#a45cf7', 'violet'], ['#2fcf73', 'green'], ['#f0559d', 'pink'], ['#3f7bf5', 'blue'], ['#b4d22b', 'lime'], ['#0fc7a8', 'teal'], ['#d95cf0', 'magenta'], ['#12b5e5', 'cyan']];
const PAST: [string, string] = ['#ffa51f', 'amber'];
/**
 * A 3D frame in the Focus view, drawn into a canvas whose transform is in frame px: the world as it plays, greyed, the
 * marked nodes filled where they show (what stands in front of one hides it here too), then the guides and names.
 */
export function paintFocus3d(c: CanvasRenderingContext2D, r: Renderer3D, state: FrameState, at: FocusAt, plan: FocusPlan): FocusReport {
  const frame = r.framePx, [FW, FH] = frame;
  r.draw(c, state);
  greyFrame(c, frame);
  const [w, h] = maskSize(frame, Math.max(320, Math.min(960, c.canvas.width)));
  // (a thing fading in or out still shows, and a leftover on its way out is still a leftover: from 15% of it)
  const { owner, ids } = owners3d(r, state, w, h, { least: 0.15 }), marks = ids.map(id => at.mark(id));
  // the kit's 2D layers lie over the world: each marked one drawn alone, its pixels its own
  for (const l of overlaid(state) ?? []) {
    const m = l.at.a >= 0.15 ? at.mark(l.id) : null;
    if (!m) continue;
    const k = canvasFor('alone', w, h);
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h); k.setTransform(w / FW, 0, 0, h / FH, 0, 0);
    try { r.drawFlat(k, state, new Set([l.id])); } catch { continue; }
    ids.push(l.id); marks.push(m);
    const px = k.getImageData(0, 0, w, h).data, n = ids.length;
    for (let i = 0; i < owner.length; i++) if (px[i * 4 + 3] > 90) owner[i] = n;
  }
  return lay(c, frame, owner, w, h, ids, marks, at, plan, state.t);
}

/**
 * A 2D frame in the Focus view (s seconds into its scene of d): the frame as it plays, greyed, then each marked layer's
 * own shape filled, in the order they draw. A layer in front that is not marked does not hide the fill of one behind it.
 */
export function paintFocusFlat(c: CanvasRenderingContext2D, state: FrameState, compiled: CompiledComponents, at: FocusAt, plan: FocusPlan, o: { s: number; d: number; frame?: [number, number] }): FocusReport {
  const frame = o.frame ?? [1600, 900], [FW, FH] = frame, env = { missing: paintPlaceholder, ...(o.frame && { frame: o.frame }) };
  compiled.frame(c, o.s, o.d, k => paintFlat(k, state, compiled, env));
  greyFrame(c, frame);
  const [w, h] = maskSize(frame, 640), owner = new Uint16Array(w * h), ids: string[] = [], marks: (FocusMark | null)[] = [];
  const walk = (l: LayerState, up: number) => {
    const a = up * l.at.a;
    if (a < 0.15) return;
    const m = at.mark(l.id);
    if (!m) { for (const k of l.children) walk(k, a); return; }
    const k = canvasFor('alone', w, h);
    k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, w, h); k.setTransform(w / FW, 0, 0, h / FH, 0, 0);
    try { paintFlat(k, state, compiled, { ...env, only: new Set([l.id]) }); } catch { return; }
    ids.push(l.id); marks.push(m);
    const px = k.getImageData(0, 0, w, h).data, n = ids.length;
    for (let i = 0; i < owner.length; i++) if (px[i * 4 + 3] > 90) owner[i] = n;
  };
  for (const l of state.layers) walk(l, 1);
  return lay(c, frame, owner, w, h, ids, marks, at, plan, state.t);
}

/** The fills laid from the owner map, each marked node measured where it shows, then the guides and names over them. */
function lay(c: CanvasRenderingContext2D, frame: [number, number], owner: Uint16Array, w: number, h: number, ids: string[], marks: (FocusMark | null)[], at: FocusAt, plan: FocusPlan, t: number): FocusReport {
  const [FW, FH] = frame, n = ids.length;
  // a colour per subject, steady through the take, no two subjects of one frame sharing one while there are colours left
  const colourOf = new Map<string, [string, string]>(), taken = new Set<number>();
  for (const id of [...new Set(marks.flatMap(m => (m?.kind === 'focus' ? [m.of] : [])))].sort((p, q) => plan.slot(p) - plan.slot(q))) {
    let k = plan.slot(id) % COLOURS.length;
    for (let tries = 0; taken.has(k) && tries < COLOURS.length; tries++) k = (k + 1) % COLOURS.length;
    taken.add(k); colourOf.set(id, COLOURS[k]);
  }
  const fill = new Uint32Array(n + 1), line = new Uint32Array(n + 1), past = new Uint8Array(n + 1), strength = new Float32Array(n + 1);
  marks.forEach((m, i) => {
    if (!m) return;
    const v = rgb(m.kind === 'focus' ? colourOf.get(m.of)![0] : PAST[0]);
    fill[i + 1] = pack(v, 255) & 0xffffff; line[i + 1] = pack(v.map(x => Math.round(x * 0.5)), 255);
    // a leftover is faint the moment the voice leaves it and strong once it has stood unused for three seconds
    if (m.kind === 'past') { past[i + 1] = 1; strength[i + 1] = Math.max(0.4, Math.min(1, (m.since ?? 3) / 3)); }
  });
  const img = new ImageData(w, h), out = new Uint32Array(img.data.buffer);
  const cnt = new Uint32Array(n + 1), sx = new Float64Array(n + 1), sy = new Float64Array(n + 1), x0 = new Int32Array(n + 1).fill(w), y0 = new Int32Array(n + 1).fill(h), x1 = new Int32Array(n + 1).fill(-1), y1 = new Int32Array(n + 1).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = owner[i];
    if (!k || !marks[k - 1]) continue;
    cnt[k]++; sx[k] += x + 0.5; sy[k] += y + 0.5;
    if (x < x0[k]) x0[k] = x; if (x > x1[k]) x1[k] = x; if (y < y0[k]) y0[k] = y; if (y > y1[k]) y1[k] = y;
    const edge = (x > 0 && owner[i - 1] !== k) || (x < w - 1 && owner[i + 1] !== k) || (y > 0 && owner[i - w] !== k) || (y < h - 1 && owner[i + w] !== k);
    if (!past[k]) out[i] = edge ? line[k] : (fill[k] | (200 << 24)) >>> 0;
    // hatched, inside a dotted outline: told from a subject without its colour too
    else if (edge) out[i] = ((x >> 2) ^ (y >> 2)) & 1 ? line[k] : 0;
    else out[i] = (fill[k] | (Math.round(((x + y) % 9 < 3 ? 215 : 48) * strength[k]) << 24)) >>> 0;
  }
  layMarks(c, frame, img);

  const kx = FW / w, ky = FH / h, blobs: FocusBlob[] = [];
  marks.forEach((m, i) => {
    const k = i + 1;
    if (!m || !cnt[k]) return;
    const [colour, name] = m.kind === 'focus' ? colourOf.get(m.of)! : PAST;
    blobs.push({ id: ids[i], kind: m.kind, of: m.of, colour, name, box: [Math.round(x0[k] * kx), Math.round(y0[k] * ky), Math.round((x1[k] - x0[k] + 1) * kx), Math.round((y1[k] - y0[k] + 1) * ky)], centre: [Math.round(sx[k] / cnt[k] * kx), Math.round(sy[k] / cnt[k] * ky)], share: cnt[k] / (w * h), ...(m.since !== undefined && { since: m.since }), ...(m.from && { from: m.from }) });
  });
  const inFocus = blobs.filter(b => b.kind === 'focus'), total = inFocus.reduce((s, b) => s + b.share, 0);
  const centre: [number, number] | null = total > 0 ? [inFocus.reduce((s, b) => s + b.centre[0] * b.share, 0) / total, inFocus.reduce((s, b) => s + b.centre[1] * b.share, 0) / total] : null;
  const report: FocusReport = {
    t, declared: at.declared, ...(at.why && { why: at.why }), ids: at.ids,
    missing: at.ids.filter(id => !inFocus.some(b => b.of === id)), blobs,
    subject: centre && { centre: [Math.round(centre[0]), Math.round(centre[1])], share: total, centred: Math.abs(centre[0] / FW - 0.5) <= CENTRE_ZONE.x && Math.abs(centre[1] / FH - 0.5) <= CENTRE_ZONE.y },
  };
  guides(c, frame, report);
  return report;
}

/** The centre zone, the subject's middle against it, each subject's name, each leftover's name and age, and what the voice is on. */
function guides(c: CanvasRenderingContext2D, [FW, FH]: [number, number], rep: FocusReport) {
  c.save();
  c.globalAlpha = 1; c.lineJoin = 'round'; c.lineCap = 'round';
  const stroke = (trace: () => void, colour: string, width: number, dash: number[] = []) => strokeOver(c, trace, colour, width, dash);
  const mx = FW / 2, my = FH / 2, zw = FW * CENTRE_ZONE.x, zh = FH * CENTRE_ZONE.y, s = rep.subject, tone = s && !s.centred ? OFF : '#ffffff';
  stroke(() => c.rect(mx - zw, my - zh, zw * 2, zh * 2), 'rgba(255,255,255,.8)', 1.5, [10, 9]);
  stroke(() => { c.moveTo(mx - 12, my); c.lineTo(mx + 12, my); c.moveTo(mx, my - 12); c.lineTo(mx, my + 12); }, 'rgba(255,255,255,.8)', 1.5);
  if (s) {
    const [sx, sy] = s.centre, d = Math.hypot(sx - mx, sy - my);
    if (d > 30) stroke(() => { c.moveTo(mx + (sx - mx) * 14 / d, my + (sy - my) * 14 / d); c.lineTo(sx - (sx - mx) * 16 / d, sy - (sy - my) * 16 / d); }, tone, 2);
    stroke(() => { c.arc(sx, sy, 15, 0, Math.PI * 2); }, tone, 3);
    c.beginPath(); c.arc(sx, sy, 4, 0, Math.PI * 2); c.fillStyle = tone; c.fill();
  }
  const chip = chipper(c, [FW, FH]);
  const head = rep.declared ? (rep.ids.length ? `Voice on: ${rep.why ?? rep.ids.join(', ')}` : 'No beat declared here')
    : rep.ids.length ? `Guessed from what moves: ${rep.ids.slice(0, 5).join(', ')}${rep.ids.length > 5 ? '…' : ''}` : 'No beats declared, nothing moving';
  // (along the frame's foot: its top corners hold the player's own tags)
  const hh = chip(head.length > 96 ? `${head.slice(0, 95)}…` : head, 20, FH - 50, 'rgba(12,13,16,.82)', '#f1f2f4', 20);
  if (rep.missing.length) chip(`Not in the frame: ${rep.missing.slice(0, 6).join(', ')}${rep.missing.length > 6 ? '…' : ''}`, 20, FH - 56 - hh, OFF, INK, 20);
  // the leftovers worth naming: the largest ten, none smaller than a fifth of a percent of the frame
  for (const b of rep.blobs.filter(x => x.kind === 'past' && x.share >= 0.002).sort((p, q) => q.share - p.share).slice(0, 10))
    chip(`${b.id} · ${b.from ? `from ${b.from}` : `${Math.round(b.since ?? 0)} s`}`, b.box[0], b.box[1] - 26, 'rgba(12,13,16,.82)', PAST[0], 16);
  // each subject named once, on the largest thing of its colour
  for (const id of new Set(rep.blobs.filter(b => b.kind === 'focus').map(b => b.of))) {
    const b = rep.blobs.filter(x => x.kind === 'focus' && x.of === id).sort((p, q) => q.share - p.share)[0];
    chip(id, b.box[0], b.box[1] - 32, b.colour, INK, 19);
  }
  c.restore();
}
