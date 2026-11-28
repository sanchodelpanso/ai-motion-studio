// I Scaled an AI App, v2 (the isometric porcelain redraw): what every take of the video shares. The voice's words on a
// take's clock, the node and key helpers, the isometric paper (stations laid along the screen's right, points given in
// screen mm off a station's middle), measured camera views, and the moves every beat repeats. The chapter files
// (scripts/ai-app-v2/<chapter>.mjs) build on it; scripts/ai-app-v2.mjs takes writes them.
//
// The world: one sheet of paper. Every picture of the creator's scene flows (docs/ai-app-million-users-v2/refs/flow-*)
// is a STATION on it, GAP mm apart along the screen's right, in the order the video meets them; the camera travels from
// one to the next (never a cut). A station is composed in screen mm: u to the right, v down the screen, from its middle,
// as the refs' panels are drawn (P() turns them into paper x, z).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { TYPES } from './types.mjs';

export const BOARD = 'i-scaled-an-ai-app-to-a-million-users-v2';
export const S2 = Math.SQRT1_2, RIGHT = [S2, -S2], DOWN = [S2, S2], SIN = Math.sin(35.264 * Math.PI / 180), COS = Math.cos(35.264 * Math.PI / 180);
export const GAP = 2400, PITCH = 35.264, FACE = Math.PI / 4;
/** the flows' panels are drawn at about 1 mm a pixel of their 656-px width: a station framed as its panel shows PANEL_O mm of height */
export const PANEL_O = 385, ENTRY_O = Math.round(PANEL_O * 1.08);
// the stations, in the order the video meets them (a station's index places it on the paper)
export const STATIONS = ['roadmap', 'launch', 'nightmares', 'auth', 'authz', 'ratelimit', 'freeze', 'ticket', 'workers', 'dam',
  'storm', 'redis', 'cdn', 'reads', 'keyword', 'prism', 'simmap', 'topk', 'ceiling', 'replicas', 'balancer', 'failover', 'line',
  'machine', 'shipping', 'image', 'spike', 'gpus', 'captain', 'managed', 'typo', 'belt', 'green', 'pillars', 'trace', 'whole', 'back'];
/** the creator (2026-11-28): the camera does not travel; components fade in and out on one stage and the camera only
 *  zooms or turns. The stations re-staged so far share the first one's place. */
export const HOME = new Set(['roadmap', 'launch', 'nightmares']);
export const station = (name) => { const k = STATIONS.indexOf(name); if (k < 0) throw new Error(`no station ${name}`); if (HOME.has(name)) return [0, 0]; return [RIGHT[0] * k * GAP, RIGHT[1] * k * GAP]; };
/** a point on the paper, [x, z], u mm right and v mm down the screen from a station's middle */
export const P = (st, u, v) => [+(st[0] + RIGHT[0] * u + DOWN[0] * v / SIN).toFixed(1), +(st[1] + RIGHT[1] * u + DOWN[1] * v / SIN).toFixed(1)];
/** where a world point [x, y, z] shows, [u, v] screen mm off a station's middle */
export const S = (st, [x, y, z]) => { const dx = x - st[0], dz = z - st[1]; return [S2 * (dx - dz), SIN * S2 * (dx + dz) - COS * y]; };
/** the corners of a box standing on the paper at [x, z]: half sizes hx, hz, height h, turned rot */
export const box = ([cx, cz], hx, hz, h, rot = 0, y0 = 0) => [-1, 1].flatMap(sx => [-1, 1].flatMap(sz => [y0, y0 + h].map(y => [cx + sx * hx * Math.cos(rot) + sz * hz * Math.sin(rot), y, cz - sx * hx * Math.sin(rot) + sz * hz * Math.cos(rot)])));
/** the two ends (and top) of a label lying at [x, z] (along 'x' or 'z') or standing ('stand', y up), for a fit */
export const ends = (text, [x, z], px = 18, along = 'x', y = 0) => { const h = String(text).length * px * .78 / 2 + px * .6; return along === 'z' ? [[x, 0, z - h], [x, 0, z + h]] : along === 'stand' ? [[x - h * S2, y, z + h * S2], [x + h * S2, y + px * 2, z - h * S2]] : [[x - h, 0, z], [x + h, 0, z]]; };
/** a station laid out as its panel of the creator's flow picture: R(px, py) the paper point under that panel pixel
 *  (panels 656 px wide, H tall; 1 mm a pixel; the panel's middle on the station's middle), view its framing */
export function panel(name, H = 322) {
  const st = station(name), R = (px, py) => P(st, px - 328, py - H / 2);
  return { st, R, W: (u, v) => P(st, u, v), rel: (pts) => pts.map(([px, py]) => { const [x, z] = R(px, py); return [+(x - st[0]).toFixed(1), +(z - st[1]).toFixed(1)]; }), view: (k = 1, du = 0, dv = 0) => iso(st, du, dv, PANEL_O * k), H };
}
/** the camera for a station: isometric, aimed at the point u, v (screen mm) off its middle, showing ortho mm of height */
export const iso = (st, u, v, ortho) => { const [x, z] = P(st, u, v); return [x, 0, z, 45, PITCH, 4000, 20, Math.round(ortho)]; };
/** the closest isometric view that holds every point with pad (a share of the frame) round them, centred on them */
export function fit(st, pts, o = {}) {
  // a point may be [x, z] on the paper or [x, y, z]
  const s = pts.map(q => S(st, q.length === 2 ? [q[0], 0, q[1]] : q)), u0 = Math.min(...s.map(q => q[0])), u1 = Math.max(...s.map(q => q[0])), v0 = Math.min(...s.map(q => q[1])), v1 = Math.max(...s.map(q => q[1]));
  // o.top: a share of the frame's height kept clear at its top (the held status tag)
  const pad = o.pad ?? .07, top = o.top ?? .1, ortho = Math.max((v1 - v0) / (1 - top), (u1 - u0) * 9 / 16) / (1 - 2 * pad);
  return { orbit: iso(st, (u0 + u1) / 2 + (o.du ?? 0), (v0 + v1) / 2 - ortho * top / 2 + (o.dv ?? 0), Math.max(o.min ?? 300, ortho)), box: [u0, u1, v0, v1] };
}

// ── sizes: each part's footprint on the paper (half sizes along its own x and z, before its turn and scale; cx, cz its
// middle when that is off its origin) and its height, from its params, as its code builds it. K.foot, K.name, K.link and
// K.view read them, so a name, an arrow or a view follows the piece rather than numbers typed beside it. ──
const n0 = (v, d) => (Number.isFinite(+v) && +v ? +v : d);
export const SIZE = {
  server: p => ({ hx: n0(p.w, 240) / 2, hz: n0(p.d, 150) / 2, h: n0(p.h, 80) }),
  postgres: p => { const r = n0(p.r, 70), d = n0(p.h, 44); return p.small === false ? { hx: r, hz: r, h: d * 3.3 } : { cx: r * .26, hx: r * 1.26, hz: r, h: d * 3.3 }; },
  // (a pail: its rim 70, its foot 50; a name lies by its middle)
  bucket: () => ({ hx: 64, hz: 64, h: 150, round: true }),
  glasscube: p => ({ hx: n0(p.size, 150) / 2, hz: n0(p.size, 150) / 2, h: n0(p.size, 150) }),
  // the Kubernetes tower: its base the size, its feet a little wider, the wheel on top at the size's height
  k8s: p => { const s = n0(p.size, 120); return { hx: s * .62, hz: s * .62, h: s * 1.05 }; },
  gpu: p => { const n = n0(p.n, 3); return { cx: 35 * (n - 1), cz: -20 * (n - 1), hx: 28 + 35 * (n - 1), hz: 50 + 20 * (n - 1), h: 160 }; },
  phone: p => (p.stand ? { cz: 3, hx: 76, hz: 45, h: 292 } : { hx: 75, hz: 150, h: 17 }),
  block: p => ({ hx: n0(p.w, 150) / 2, hz: n0(p.d, 150) / 2, h: n0(p.h, 150) }),
  // (standing, it leans back toward the camera: its top lies behind its foot)
  logotile: p => { const s = n0(p.size, 44), l = n0(p.lift, 16); return p.stand ? { cz: -(s + l) * .28, hx: s / 2, hz: (s + l) * .3 + s * .15, h: s + l } : { hx: s / 2, hz: s / 2, h: s * .3 }; },
  status: p => { const r = n0(p.r, p.kind === 'alert' ? 22 : 34); return { hx: r, hz: r, h: p.kind === 'alert' ? 11 : 14 }; },
  photocard: p => (p.stand ? { hx: n0(p.w, 92) / 2, hz: 8, h: n0(p.d, 70) } : { hx: n0(p.w, 92) / 2, hz: n0(p.d, 70) / 2, h: n0(p.t, 5) }),
  token: p => { if (p.kind === 'bead') { const r = n0(p.size, 8); return { hx: r, hz: r, h: 2 * r }; } if (p.kind === 'bot') { const b = n0(p.size, 38); return { hx: b / 2, hz: b / 2, h: b }; } return { hx: n0(p.w, 66) / 2, hz: n0(p.d, 40) / 2, h: 7 }; },
  crowd: p => ({ hx: n0(p.rx, 200), hz: n0(p.rz, 140), h: 40 * n0(p.scale, 1) }),
  balancer: p => ({ hx: n0(p.size, 150) / 2, hz: n0(p.size, 150) / 2, h: n0(p.size, 150) }),
  uicard: p => ({ hx: n0(p.w, 140) / 2, hz: n0(p.d, 104) / 2, h: 12 }),
  slot: p => ({ hx: n0(p.w, 150) / 2, hz: n0(p.d, 150) / 2, h: 1 }),
  halo: p => ({ hx: n0(p.size, 200) / 2, hz: n0(p.size, 200) / 2, h: 1 }),
  table: p => ({ hx: n0(p.w, 300) / 2, hz: 10, h: n0(p.h, 200) }),
  paper: p => ({ hx: n0(p.w, 240) / 2, hz: n0(p.d, 160) / 2, h: 2 }),
  pill: p => ({ hx: Math.max(n0(p.px, 13) * 4, String(p.text ?? '').length * n0(p.px, 13) * .7) / 2, hz: n0(p.px, 13) * 1.3, h: n0(p.px, 13) }),
};
/** A part's size from its type's sheet size when SIZE has no entry (a box round it: close enough to frame it). */
const sizeOf = (type, params) => { const f = SIZE[type]; if (f) return f(params ?? {}); const s = TYPES[type]?.size; if (!s) throw new Error(`no size for type ${type}: add it to SIZE`); return { hx: s[0] / 2, hz: s[1] / 2, h: Math.max(s[0], s[1]) * .6 }; };
/** The brands' colours for the logo tags (scripts/ai-app-v2/brands.json). */
export const BRANDS = JSON.parse(readFileSync(new URL('./brands.json', import.meta.url), 'utf8'));

// ── the voice: every spoken word of a scene on the take's clock (VoiceStudio leaves its word times in analysis/) ──
export function voiceWords(ROOT, scenes) {
  const dir = path.join(ROOT, 'renders/voice', BOARD), man = JSON.parse(readFileSync(path.join(dir, 'manifest.json'), 'utf8')), t0 = scenes[0].start, out = {};
  const ana = existsSync(path.join(dir, 'analysis')) ? readdirSync(path.join(dir, 'analysis')) : [];
  for (const s of scenes) {
    const words = out[s.id] = [], off = s.start - t0;
    for (const c of man.clips.filter(c => c.id.startsWith(`${s.id}__`))) {
      const f = ana.find(n => n.startsWith(`${c.id}.`));
      if (!f) throw new Error(`no word times for ${c.id}`);
      const a = JSON.parse(readFileSync(path.join(dir, 'analysis', f), 'utf8'));
      for (const w of a.words) words.push({ said: w.text.toLowerCase().replace(/[^a-z0-9'’-]+/g, ''), t: +(c.start - s.start + off + w.start).toFixed(3), e: +(c.start - s.start + off + w.end).toFixed(3) });
    }
  }
  return out;
}

// ── a take: its scenes, words, nodes and keys ──
const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
  expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p), bout: p => { if (p <= 0) return 0; const k = 1.70158; return 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); } };
export function take({ ROOT, scenes: ids }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = ids.map(id => doc.scenes.find(s => s.id === id) ?? (() => { throw new Error(`no scene ${id}`); })());
  const L = +(scenes.at(-1).end - scenes[0].start).toFixed(3), V = voiceWords(ROOT, scenes);
  /** the moment word (its nth saying in the scene) starts on the take's clock */
  const T = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}: ${V[scene].map(x => x.said).join(' ')}`); return w.t; };
  /** the moment it ends */
  const E = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}`); return w.e; };
  const S0 = id => +(scenes.find(s => s.id === id).start - scenes[0].start).toFixed(3), S1 = id => +(scenes.find(s => s.id === id).end - scenes[0].start).toFixed(3);
  const I = [], K = new Map(), BEATS = [], ALLOW = [], X = { doc, scenes, L, V, T, E, S0, S1, I, K, BEATS, ALLOW };
  /** what the voice is on from t until the next beat: the composition measures judge each frame against it */
  X.beat = (t, ids, why) => { BEATS.push({ t: +t.toFixed(3), ids: [].concat(ids), ...(why && { why }) }); };
  /** a finding of the measures that is meant here (its key), with the reason: listed as allowed, gating nothing */
  X.allow = (key, why) => { ALLOW.push({ key, why }); };
  X.node = (o) => { if (I.some(x => x.id === o.id)) throw new Error(`two nodes ${o.id}`); I.push({ params: {}, ...o, at: { x: 0, y: 0, z: 0, a: 1, rot: 0, rx: 0, rz: 0, sc: 1, ...o.at } }); return o.id; };
  X.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); K.get(k).push(e ? [+t.toFixed(3), v, e] : [+t.toFixed(3), v]); };
  /** a channel's value at a moment from the keys laid so far (the engine's eases) */
  X.valueAt = (id, ch, t) => {
    const pts = [...(K.get(`${id}|${ch}`) ?? [])].sort((a, b) => a[0] - b[0]); if (!pts.length) return undefined;
    if (t <= pts[0][0]) return pts[0][1]; if (t >= pts.at(-1)[0]) return pts.at(-1)[1];
    const i = pts.findIndex(q => q[0] >= t), [t0, a] = pts[i - 1], [t1, b, e] = pts[i], f = EASE[e ?? 'linear'](t1 > t0 ? (t - t0) / (t1 - t0) : 1);
    return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * f) : a + (b - a) * f;
  };
  return X;
}
export function clipsOf(K, L) {
  let n = 0;
  return [...K.entries()].map(([k, pts]) => {
    const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
    if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
    let last = 0;
    const keys = pts.map(([t, v, e]) => { const f = Math.max(last, Math.min(1, +(t / L).toFixed(6))); last = f; return e ? [f, v, e] : [f, v]; });
    return { id: `${target}-${channel}-k${++n}`, target, verb: 'keys', channel, keys, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
  });
}
/** the parts that ease their own entrance (in 0 → 1 cubic, with an overshoot): their in keys run linearly, so the
 *  growth spans several frames instead of two (motion review, 2026-11-27) */
const EASED_IN = new Set(['pill', 'shield', 'table', 'title', 'logotile', 'photocard', 'uicard', 'status', 'block']);
/** the camera never stands still: a stretch between two keys of the same view creeps closer (about 1% a second, at
 *  most 3.5% a stretch), the creep carried along a run of the same view; a move lands on its own view. The take's
 *  first and last views stay exact (they meet the takes before and after): a run that ends the take is approached
 *  from a little wider instead, so it creeps in onto the exact last view. */
export const unfreeze = (X) => {
  if (X.unfrozen) return; X.unfrozen = true;
  const ck = X.K.get('camera|orbit'); if (!ck?.length) return; ck.sort((a, b) => a[0] - b[0]);
  if (X.L - ck.at(-1)[0] > .4) ck.push([+X.L.toFixed(3), ck.at(-1)[1]]);
  const orig = ck.map(q => q[1]), same = (i, j) => orig[i].every((v, k) => Math.abs(v - orig[j][k]) < 1e-6);
  const creep = (dt) => dt >= .3 ? 1 - Math.min(.035, .009 * dt) : 1, at = (i, f, keep) => { const e = keep ? ck[i][2] : 'linear'; return e ? [ck[i][0], [...orig[i].slice(0, 7), Math.round(orig[i][7] * f)], e] : [ck[i][0], [...orig[i].slice(0, 7), Math.round(orig[i][7] * f)]]; };
  for (let s0 = 0; s0 < ck.length;) {
    let e = s0; while (e + 1 < ck.length && same(e + 1, s0)) e++;
    if (e > s0) {
      const last = e === ck.length - 1;
      if (!last) { let d = 1; for (let i = s0 + 1; i <= e; i++) { d *= creep(ck[i][0] - ck[i - 1][0]); if (d !== 1) ck[i] = at(i, d); } }
      else if (s0 > 0) { let d = 1; for (let i = e - 1; i >= s0; i--) { d *= creep(ck[i + 1][0] - ck[i][0]); if (d !== 1) ck[i] = at(i, 1 / d, i === s0); } }
    }
    s0 = e + 1;
  }
};
const polish = (X) => {
  unfreeze(X);
  for (const n of X.I) {
    if (!EASED_IN.has(n.type)) continue;
    const ks = X.K.get(`${n.id}|in`); if (!ks) continue; ks.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < ks.length; i++) {
      if (ks[i][2] && ks[i][2] !== 'linear' && ks[i][1] !== ks[i - 1][1]) ks[i] = [ks[i][0], ks[i][1], 'linear'];
      // a rise shorter than 0.4 s grows to 0.4 s when nothing is keyed right after it
      const rise = ks[i][1] > ks[i - 1][1], dt = ks[i][0] - ks[i - 1][0], next = ks[i + 1]?.[0] ?? Infinity;
      if (rise && ks[i - 1][1] <= .01 && ks[i][1] >= .99 && dt > 0 && dt < .4 && next - ks[i - 1][0] > .5) ks[i] = [+(ks[i - 1][0] + .4).toFixed(3), ks[i][1], 'linear'];
    }
  }
};
export const finish = (X, notes) => {
  polish(X);
  const beats = [...X.BEATS].sort((a, b) => a.t - b.t), focus = beats.map((b, i) => ({ at: [b.t, +(beats[i + 1]?.t ?? X.L).toFixed(3)], ids: b.ids, ...(b.why && { why: b.why }) })).filter(f => f.at[1] > f.at[0]);
  return { scene: X.scenes[0].id, length: X.L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: X.I, clips: clipsOf(X.K, X.L), span: X.scenes.map(s => s.id), ...(focus.length && { focus }), ...(X.ALLOW.length && { allow: X.ALLOW }), made: { by: 'hand', at: Date.now(), notes } };
};

// ── the moves every beat repeats ──
export function kit(X) {
  const { node, key, valueAt } = X;
  const has = (id) => X.I.some(n => n.id === id);
  const at0 = (id) => X.I.find(n => n.id === id)?.at ?? {};
  /** the camera: one node, keyed views ([x, y, z, yaw, pitch, dist, lens, ortho]) */
  const camera = (orbit) => { node({ id: 'camera', type: 'camera', about: 'Isometric, travelling from picture to picture across the paper.', params: { orbit } }); key('camera', 'orbit', 0, orbit); };
  const cam = (t, orbit, e) => key('camera', 'orbit', t, orbit, e);
  /** hold a view from t0 to t1 while it creeps closer (never a frozen frame): ortho shrinks by k */
  const hold = (t0, t1, orbit, k = .965) => { cam(t0, orbit); cam(t1, [...orbit.slice(0, 7), Math.round(orbit[7] * k)], 'linear'); };
  /** travel from wherever the camera is at t0 to orbit by t1 */
  const go = (t0, t1, orbit, e = 'eio') => { cam(t0, valueAt('camera', 'orbit', t0)); cam(t1, orbit, e); };
  /** from picture to picture: the camera pulls back as it travels and settles in on the next (t0 → t1) */
  const hop = (t0, t1, orbit, k = 3.3) => { const a = valueAt('camera', 'orbit', t0), m = (t0 + t1) / 2; cam(t0, a); cam(m, [(a[0] + orbit[0]) / 2, 0, (a[2] + orbit[2]) / 2, (a[3] + orbit[3]) / 2, (a[4] + orbit[4]) / 2, 4000, 20, Math.round(Math.max(a[7], orbit[7]) * k)], 'ein'); cam(t1, orbit, 'eout'); };
  const show = (id, t) => { key(id, 'at.a', 0, 0); if (t > .011) key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); };
  const hide = (id, t) => { key(id, 'at.a', t, valueAt(id, 'at.a', t) ?? 1); key(id, 'at.a', t + .01, 0); };
  /** a channel from a to b between t and t + dur (eased); before t it holds a */
  const ramp = (id, ch, t, dur = .5, a = 0, b = 1, e = 'eio') => { if (!X.K.has(`${id}|${ch}`)) key(id, ch, 0, a); key(id, ch, t, a); key(id, ch, t + dur, b, e); };
  /** a channel stepped from what it is to v at t over dur */
  const to = (id, ch, t, v, dur = .4, e = 'eio') => { const was = valueAt(id, ch, t) ?? 0; key(id, ch, t, was); key(id, ch, t + dur, v, e); };
  /** a looping channel run at rate per second from t0 to t1 (flow, walk, busy, spin) */
  const run = (id, ch, t0, t1, rate = 1) => { const v0 = valueAt(id, ch, t0) ?? 0; key(id, ch, t0, v0); key(id, ch, t1, +(v0 + rate * (t1 - t0)).toFixed(3), 'linear'); };
  /** a thing on the paper at [x, z] (its node, hidden until it is brought in unless o.from0) */
  // (a coin's meaning from its kind, the rulebook's symbols: a check coin is a check passed, a cross refused, an alert an
  // outage; a crowd runs off the frame's edge as the creator's panels draw it)
  const MEANS = { ok: 'verified', fail: 'refused', alert: 'outage', warn: 'warning' };
  const put = (id, type, about, [x, z], params = {}, o = {}) => {
    const means = o.means ?? (type === 'status' ? MEANS[params.kind ?? 'ok'] : undefined), rel = o.rel ?? (type === 'crowd' ? { bleed: true } : undefined);
    return node({ id, type, about, params, ...(rel && { rel }), ...(means && { means }), at: { x, y: o.y ?? 0, z, rot: o.rot ?? 0, sc: o.sc ?? 1, ...(o.rx != null && { rx: o.rx }), ...(o.rz != null && { rz: o.rz }), a: o.a ?? 1 } });
  };
  /** it drops in from above at t (falls accelerating, a small bounce) */
  const drop = (id, t, o = {}) => {
    const y = o.y ?? at0(id).y ?? 0, h = o.h ?? 180, d = o.dur ?? .3;
    show(id, t); key(id, 'at.y', 0, y + h); key(id, 'at.y', t, y + h); key(id, 'at.y', t + d, y, 'ein'); key(id, 'at.y', t + d + .09, y + (o.hop ?? 7), 'eout'); key(id, 'at.y', t + d + .18, y, 'ein');
    return t + d;
  };
  /** it grows up from the paper at t (scale from nothing, a slight overshoot) */
  const grow = (id, t, o = {}) => { const s = o.sc ?? at0(id).sc ?? 1, d = o.dur ?? .45; show(id, t); key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + d * .7, s * 1.06, 'eout'); key(id, 'at.sc', t + d, s, 'eio'); return t + d; };
  /** it shrinks away at t and is gone */
  const gone = (id, t, o = {}) => { const s = valueAt(id, 'at.sc', t) ?? at0(id).sc ?? 1, d = o.dur ?? .3, w = o.swell === false ? 0 : .08; key(id, 'at.sc', t, s); if (w) key(id, 'at.sc', t + w, s * 1.06, 'eout'); key(id, 'at.sc', t + w + d, .001, o.ease ?? 'ein'); hide(id, t + w + d + .01); return t + w + d; };
  /** a word or a few lying on the paper (along: 'x' reads down to the right, 'z' up to the right) or standing to face
   *  the camera ('stand'); typed out from t */
  const label = (id, text, [x, z], t, o = {}) => {
    const asked = o.along ?? 'x', along = asked === 'stand' ? 'z' : asked, askew = o.rot != null && Math.abs(Math.sin(2 * o.rot)) > .05;
    const rot = along === 'z' || askew ? Math.PI / 2 : (o.rot ?? 0), y = asked === 'stand' ? 0 : (o.y ?? 0);
    put(id, 'label', o.about ?? `"${text}"`, [x, z], { text, px: o.px ?? 16, face: o.face ?? 'code', ...(o.color && { color: o.color }), align: o.align ?? 'center' }, { y, rot });
    if (asked === 'stand' && (o.y ?? 0) > 20) NAMES.push({ id, text, near: [x, z], t: t ?? 0, o: { px: o.px ?? 16 } });
    if (t != null) { show(id, t); key(id, 'write', 0, 0); key(id, 'write', t, 0); key(id, 'write', t + Math.min(1.1, .1 + text.length * .035), 1, 'linear'); } else key(id, 'write', 0, 1);
    return id;
  };
  /** rub a label out (untyped from its end) */
  const unlabel = (id, t, dur = .35) => { key(id, 'write', t, 1); key(id, 'write', t + dur, 0, 'linear'); hide(id, t + dur + .01); };
  /** a status pill standing up, facing the camera (the pictures' "STATUS · …" and "N USERS · …") */
  const pill = (id, text, [x, z], t, o = {}) => {
    put(id, 'pill', o.about ?? `A word plate "${text}" lying on the paper.`, [x, z], { text, px: o.px ?? 15, face: 'label', color: o.color ?? P_.coralSoft, ...(o.ink && { ink: o.ink }) }, { rot: Math.PI / 2, y: o.y ?? 0 });
    if (t != null) { show(id, t); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .4, 1, 'eout'); }
    return id;
  };
  const unpill = (id, t) => { key(id, 'in', t, 1); key(id, 'in', t + .3, 0, 'ein'); hide(id, t + .31); };
  /** a thing sent along points [[x, z], …] from t over dur (keys at.x / at.z, eased at the end); o.keep: it stays */
  const send = (id, pts, t, dur, o = {}) => {
    // a first leg pops it up; a later leg (o.pop false) carries it on from where it is
    if (o.pop !== false) { show(id, t); key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .22, o.sc ?? 1, 'eout'); }
    const len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = len.reduce((a, b) => a + b, 0) || 1; let acc = 0;
    key(id, 'at.x', t, pts[0][0]); key(id, 'at.z', t, pts[0][1]);
    for (let i = 1; i < pts.length; i++) { acc += len[i - 1]; const tt = t + dur * acc / tot, e = i === pts.length - 1 ? (o.ease ?? 'eio') : undefined; key(id, 'at.x', tt, pts[i][0], e); key(id, 'at.z', tt, pts[i][1], e); }
    if (!o.keep) { key(id, 'at.sc', t + dur, o.sc ?? 1); key(id, 'at.sc', t + dur + .14, .001, 'ein'); hide(id, t + dur + .15); }
    return t + dur;
  };
  /** a bead (a token ball) for send() */
  const bead = (id, col, [x, z], o = {}) => put(id, 'token', o.about ?? 'A request, a small ball.', [x, z], { kind: 'bead', color: col, size: o.r ?? 8 }, { a: 0, sc: .001 });
  /** a status pill held at the frame's top right (the pictures' "STATUS · …" tags), one size on screen whatever the
   *  zoom (caps 30 px at 1080), from t0 to t1; colour coral (a fault) or teal (fixed). Keyed by settle() once the
   *  camera is final. */
  const huds = [];
  const status = (id, text, t0, t1, o = {}) => { put(id, 'pill', o.about ?? `The status tag "${text}", held at the top right of the frame.`, [0, 0], { text, px: HUDPX, face: 'label', stand: true, tilt: PITCH, top: 1, color: o.color ?? P_.coralSoft, ...(o.ink && { ink: o.ink }) }, { rot: FACE }); huds.push({ id, text, t0, t1 }); return id; };
  /** key the held things to the camera (call once, after the camera's last key) */
  const settle = () => {
    placeNames();
    unfreeze(X);
    const ck = [...(X.K.get('camera|orbit') ?? [])].sort((a, b) => a[0] - b[0]);
    for (const h of huds) {
      const ts = new Set([h.t0, h.t1]);
      for (let i = 0; i < ck.length; i++) { const [t, , e] = ck[i]; if (t > h.t0 && t < h.t1) ts.add(t); if (i && e && e !== 'linear') { const ta = ck[i - 1][0]; for (let s = ta; s < t; s += .05) if (s > h.t0 && s < h.t1) ts.add(+s.toFixed(3)); } }
      for (const t of [...ts].sort((a, b) => a - b)) {
        const o = valueAt('camera', 'orbit', t), O = o[7], sc = O / 1000, W = O * 16 / 9, w = (h.aside ? h.aside.w : h.text.length * HUDPX * .64 + HUDPX * 2.4) * sc, d = HUDPX * 2.6 * sc;
        // a status tag at the top right; an aside standing under it, its foot so far down that its top clears the tag
        const u = W / 2 - .03 * W - w / 2, v = h.aside ? -O / 2 + .16 * O + h.aside.h * sc : -O / 2 + .045 * O + d;
        key(h.id, 'at.x', t, +(o[0] + RIGHT[0] * u + DOWN[0] * v / SIN).toFixed(1)); key(h.id, 'at.z', t, +(o[2] + RIGHT[1] * u + DOWN[1] * v / SIN).toFixed(1)); key(h.id, 'at.sc', t, +sc.toFixed(4));
      }
      show(h.id, h.t0); key(h.id, 'in', 0, 0); key(h.id, 'in', h.t0, 0); key(h.id, 'in', h.t0 + .35, 1, 'eout');
      if (h.t1 < X.L - .05) { key(h.id, 'in', h.t1 - .3, 1); key(h.id, 'in', h.t1, 0, 'ein'); hide(h.id, h.t1 + .01); }
    }
  };
  /** a label's letters for a station seen at ortho O: caps at least 26 px at 1080 */
  const lp = (O, k = 1) => Math.round(Math.max(26 * O / 1080, 0) * k);

  // ── where things are: footprints, edges, names, links (docs/staging-checks/2-rulebook-kit-parts.md, C) ──
  const nodeOf = (id) => X.I.find(n => n.id === id) ?? (() => { throw new Error(`no node ${id}`); })();
  /** a node's footprint on the paper: its middle, half sizes along its own axes, turn, scale, height and foot height,
   *  and its four corners (at its placed scale; at t, where its keys have moved it) */
  const foot = (id, t) => {
    const n = nodeOf(id), f = sizeOf(n.type, n.params), sc = Math.abs(n.at.sc ?? 1) || 1;
    const get = (ch, d) => (t != null ? (valueAt(id, `at.${ch}`, t) ?? n.at[ch] ?? d) : (n.at[ch] ?? d));
    const x = get('x', 0), z = get('z', 0), rot = get('rot', 0), y0 = get('y', 0), c = Math.cos(rot), sn = Math.sin(rot);
    const w = ([lx, lz]) => [x + (lx * c + lz * sn) * sc, z + (-lx * sn + lz * c) * sc], cx = f.cx ?? 0, cz = f.cz ?? 0;
    return { c: w([cx, cz]), hx: f.hx, hz: f.hz, rot, sc, h: f.h * sc, y0, round: !!f.round, corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => w([cx + a * f.hx, cz + b * f.hz])) };
  };
  /** where a line from a footprint's middle toward a point leaves it, gap mm further out */
  const edgePoint = (F, toward, gap = 4) => {
    const dx = toward[0] - F.c[0], dz = toward[1] - F.c[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, c = Math.cos(F.rot), sn = Math.sin(F.rot);
    const lx = ux * c - uz * sn, lz = ux * sn + uz * c, d = Math.min(Math.abs(lx) > 1e-6 ? F.hx / Math.abs(lx) : Infinity, Math.abs(lz) > 1e-6 ? F.hz / Math.abs(lz) : Infinity) * F.sc;
    return [+(F.c[0] + ux * (d + gap)).toFixed(1), +(F.c[1] + uz * (d + gap)).toFixed(1)];
  };
  /** a piece's name, lying on the paper at its front edge (side '+x' the lower right, '+z' the lower left), reading along
   *  that edge, its caps o.px mm; typed from t (rule: names at the front edge, comments 15 and 21) */
  const name = (id, text, of, t, o = {}) => {
    const F = foot(of, o.when), px = o.px ?? 20, side = o.side ?? '+x', gap = o.gap ?? px * .35, h = px, sh = o.shift ?? 0, c = Math.cos(F.rot), sn = Math.sin(F.rot);
    // (a round piece reaches its radius every way, whatever its turn)
    const ex = (F.round ? F.hx : Math.abs(F.hx * c) + Math.abs(F.hz * sn)) * F.sc, ez = (F.round ? F.hz : Math.abs(F.hx * sn) + Math.abs(F.hz * c)) * F.sc;
    const at = side === '+x' ? [F.c[0] + ex + gap + h / 2, F.c[1] + sh] : side === '-x' ? [F.c[0] - ex - gap - h / 2, F.c[1] + sh] : side === '+z' ? [F.c[0] + sh, F.c[1] + ez + gap + h / 2] : [F.c[0] + sh, F.c[1] - ez - gap - h / 2];
    label(id, text, [+at[0].toFixed(1), +at[1].toFixed(1)], t, { px, along: side.endsWith('x') ? 'z' : 'x', about: o.about ?? `"${text}", the name of ${of}, at its front edge.`, ...(o.color && { color: o.color }), ...(o.y != null && { y: o.y }) });
    nodeOf(id).rel = { role: 'name', of };
    if (o.auto !== false) NAMES.push({ id, text, of, t, o });
    if (!o.keep) unlabel(id, t + (o.stay ?? 3.4), .4);
    return id;
  };
  // ── names placed in the clear (settle): each name tries the front edges of what it names, a few places along them
  //    and two distances off, and takes the one that covers the fewest other things at its moment and stays in frame ──
  const NAMES = [];
  const showsAt = (id, t) => {
    const n = nodeOf(id); if (!n) return false;
    const a = valueAt(id, 'at.a', t) ?? n.at.a ?? 1, sc = valueAt(id, 'at.sc', t) ?? n.at.sc ?? 1; if (a < .5 || Math.abs(sc) < .05) return false;
    for (const ch of ['in', 'count', 'rise', 'draw']) if (X.K.has(`${id}|${ch}`) && (valueAt(id, ch, t) ?? 1) < .05) return false;
    return true;
  };
  const sboxOf = (pts) => { const q = pts.map(p => S([0, 0], p.length === 2 ? [p[0], 0, p[1]] : p)); const us = q.map(p => p[0]), vs = q.map(p => p[1]); return [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]; };
  const overlap = (a, b) => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2]));
  /** what a name must keep clear of at t: the boxes of the pieces showing, the points along the tracks and paths */
  const obstacles = (t, skip) => {
    const boxes = [], pts = [];
    for (const n of X.I) {
      if (skip.has(n.id) || n.type === 'camera' || n.params?.top || n.rel?.role === 'aside' || n.rel?.role === 'field' || !showsAt(n.id, t)) continue;
      if (n.type === 'track' || n.type === 'path') { const P0 = n.params.points ?? []; for (let i = 1; i < P0.length; i++) { const [a, b] = [P0[i - 1], P0[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d <= L; d += 12) { const f = L ? d / L : 0; pts.push(S([0, 0], [n.at.x + a[0] + (b[0] - a[0]) * f, 0, n.at.z + a[1] + (b[1] - a[1]) * f])); } } continue; }
      try { boxes.push(sboxOf(framePts(n.id, t))); } catch { /* a part without a size */ }
    }
    return { boxes, pts };
  };
  const frameAt = (t) => { const o = valueAt('camera', 'orbit', t); if (!o) return null; const c = S([0, 0], [o[0], 0, o[2]]), H = o[7] / 2, W = H * 16 / 9; return [c[0] - W * .94, c[0] + W * .94, c[1] - H * .86, c[1] + H * .94]; };
  const placeNames = () => {
    for (const nm of NAMES) {
      const n = nodeOf(nm.id); if (!n) continue;
      // (a word that floated over a piece: the piece nearest under it, once every piece is put)
      if (!nm.of && nm.near) { let bestD = 170; for (const q of X.I) { if (q.id === nm.id || ['label', 'camera', 'track', 'path', 'crowd', 'halo', 'slot'].includes(q.type) || q.params?.top) continue; let F0; try { F0 = foot(q.id); } catch { continue; } const d = Math.hypot(F0.c[0] - nm.near[0], F0.c[1] - nm.near[1]); if (d < bestD) { bestD = d; nm.of = q.id; } } if (!nm.of) continue; if (!n.rel) n.rel = { role: 'name', of: nm.of }; }
      const t = nm.t + .6, px = nm.o.px ?? 20, F = foot(nm.of, nm.o.when), fr = frameAt(t), skip = new Set([nm.id, nm.of, `${nm.of}-halo`, `${nm.of}-glass`]);
      const { boxes, pts } = obstacles(t, skip);
      const c = Math.cos(F.rot), sn = Math.sin(F.rot), ex = (F.round ? F.hx : Math.abs(F.hx * c) + Math.abs(F.hz * sn)) * F.sc, ez = (F.round ? F.hz : Math.abs(F.hx * sn) + Math.abs(F.hz * c)) * F.sc;
      let best = null;
      for (const side of [nm.o.side ?? '+x', ...['+x', '+z'].filter(x => x !== (nm.o.side ?? '+x'))]) for (const k of [0, -.35, .35, -.7, .7]) for (const g of [px * .35, px * .9, px * 1.6]) {
        const along = side.endsWith('x') ? 'z' : 'x', half = side.endsWith('x') ? ez : ex, sh = k * half, gap = (nm.o.gap ?? 0) + g;
        const at = side === '+x' ? [F.c[0] + ex + gap + px / 2, F.c[1] + sh] : [F.c[0] + sh, F.c[1] + ez + gap + px / 2];
        const box = sboxOf(ends(nm.text, at, px, along, nm.o.y ?? (F.y0 > 0 ? F.y0 : 0)));
        let cost = boxes.reduce((s0, b) => s0 + overlap(box, b), 0) + pts.filter(p => p[0] > box[0] - 3 && p[0] < box[1] + 3 && p[1] > box[2] - 3 && p[1] < box[3] + 3).length * 400;
        if (fr) cost += (Math.max(0, fr[0] - box[0]) + Math.max(0, box[1] - fr[1]) + Math.max(0, fr[2] - box[2]) + Math.max(0, box[3] - fr[3])) * 600;
        cost += (side !== (nm.o.side ?? '+x') ? 40 : 0) + Math.abs(k) * 60 + (g - px * .35) * 3;
        if (!best || cost < best.cost) best = { cost, at, along };
      }
      // (on the surface the piece stands on: the paper, or a tray it sits on)
      if (best) { n.at.x = +best.at[0].toFixed(1); n.at.z = +best.at[1].toFixed(1); n.at.rot = best.along === 'z' ? Math.PI / 2 : 0; n.at.y = nm.o.y ?? (F.y0 > 0 ? F.y0 + .5 : 0); }
    }
  };
  /** words that name no piece (a value, a count): o.role 'aside' by default, or 'name' with o.of */
  const word = (id, text, at, t, o = {}) => { label(id, text, at, t, o); nodeOf(id).rel = { role: o.role ?? 'aside', ...(o.of && { of: o.of }) }; return id; };
  /** an arrow from one piece to another, its two ends found on their sides (rule: arrows end on sides, comment 19):
   *  kind 'track' (a route that stays: a solid floor arrow) or 'path' (one message: dashed, beads); o.via points between */
  const LINKS = new Map();
  const link = (id, from, to, o = {}) => {
    const kind = o.kind ?? 'track', A = foot(from, o.t), B = foot(to, o.t), via = o.via ?? [], w = o.w ?? 24;
    const p0 = edgePoint(A, via[0] ?? B.c, o.gap0 ?? o.gap ?? 4), p1 = edgePoint(B, via.at(-1) ?? A.c, o.gap1 ?? o.gap ?? 4), pts = [p0, ...via, p1];
    // a track's arrowhead reaches 0.6 of its width past its last point (parts/track): the tip on the side
    if (kind === 'track') { const a = pts.at(-2), b = pts.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; pts[pts.length - 1] = [+(b[0] - (b[0] - a[0]) / L * .6 * w).toFixed(1), +(b[1] - (b[1] - a[1]) / L * .6 * w).toFixed(1)]; }
    const rel = pts.map(([x, z]) => [+(x - p0[0]).toFixed(1), +(z - p0[1]).toFixed(1)]), r = { role: 'link', from, to };
    if (kind === 'track') put(id, 'track', o.about ?? `A ${o.color === P_.coral ? 'coral' : 'teal'} floor track from ${from} to ${to}.`, p0, { points: rel, color: o.color ?? P_.teal, w, ...(o.heads && { heads: o.heads }) }, { rel: r });
    else put(id, 'path', o.about ?? `A dashed path from ${from} to ${to}, beads riding it.`, p0, { points: rel, color: o.color ?? P_.teal, beads: o.beads ?? 2, bead: o.bead ?? o.color ?? P_.teal, beadR: o.beadR ?? 9, ...(o.dash && { dash: o.dash }), ...(o.head === 0 && { head: 0 }) }, { rel: r });
    key(id, 'draw', 0, 0); if (kind === 'path') key(id, 'beads', 0, 0);
    LINKS.set(id, { from, to, kind, via, w, color: o.color, pts });
    return id;
  };
  /** a link drawn out from t over dur; a path's beads start riding it (o.until: they ride till then) */
  const runLink = (id, t, dur = .6, o = {}) => {
    ramp(id, 'draw', t, dur, 0, 1, 'eout');
    if (LINKS.get(id)?.kind === 'path' && o.beads !== false) { key(id, 'beads', t + dur * .5, 0); key(id, 'beads', t + dur * .5 + .01, 1); run(id, 'flow', t, o.until ?? t + 3, o.rate ?? .6); }
    return t + dur;
  };
  /** the world points a link runs through (its tip as drawn) */
  const linkPts = (id) => LINKS.get(id).pts;
  /** the response: the link drawn again from its end back to its start in soft ink while the request's fades; o.payload
   *  rides it and, with o.into, flies into that piece at the end (rule: responses back in soft ink, comment 23) */
  const reply = (id, linkId, t, o = {}) => {
    const L = LINKS.get(linkId); if (!L) throw new Error(`no link ${linkId}`);
    link(id, L.to, L.from, { kind: L.kind, color: o.color ?? P_.inkSoft, bead: o.color ?? P_.inkSoft, w: L.w, via: [...L.via].reverse(), ...(o.gap0 != null && { gap0: o.gap0 }), ...(o.gap1 != null && { gap1: o.gap1 }), about: `The response: ${linkId} drawn back from ${L.to} to ${L.from} in soft ink.` });
    const dur = o.dur ?? .7; runLink(id, t, dur, { beads: o.beads ?? false });
    key(linkId, 'at.a', t, 1); key(linkId, 'at.a', t + .45, .3, 'eio');
    if (o.payload) {
      const pts = linkPts(id), end = send(o.payload, pts, t + .15, o.ride ?? 1.1, { pop: false, keep: true, ease: 'eio' });
      if (o.into) { const F = foot(o.into); fly(o.payload, [F.c[0], F.y0 + F.h * (o.intoY ?? .6), F.c[1]], end, .4, { h: 40, land: false }); key(o.payload, 'at.sc', end + .25, valueAt(o.payload, 'at.sc', end) ?? 1); key(o.payload, 'at.sc', end + .45, .001, 'ein'); hide(o.payload, end + .46); nudge(o.into, end + .4); }
    }
    return t + dur;
  };

  // ── logo tags (rule: tools by their real logo, in brand colour, floating in and out, comments 14 and 34) ──
  /** a tool's logo on a tag in its brand colour, its name under it, standing and floating; where: [x, z] on the paper, or
   *  a node id (then behind and above it); in on t, gone at t1 or o.stay (3.2 s) later; o.lying: a cap lying flat (the
   *  roadmap's), kept until t1 */
  const logo = (id, asset, nameText, where, t, t1, o = {}) => {
    const b = BRANDS[asset] ?? {}, pale = !!b.pale, size = o.size ?? 56, of = typeof where === 'string' ? where : o.of, lying = !!o.lying;
    const at = typeof where === 'string' ? behindOf(where, 0, 1, o) : where;
    put(id, 'logotile', `${nameText}'s real logo on a ${lying ? 'keycap' : 'floating tag'} in its brand colour${lying ? '' : ', its name under it'}.`, at, { logo: asset, name: nameText, size, color: pale ? P_.clay : (b.hex ?? P_.clay), ink: pale ? P_.ink : (b.ink ?? '#f7f3ea'), mono: 1, ...(lying ? {} : { stand: 1, tilt: 6, lift: o.lift ?? 16, label: o.label === false ? 0 : 1 }) }, { rot: lying ? (o.rot ?? 0) : (o.rot ?? 0), sc: o.sc ?? 1, y: o.y ?? 0, rel: lying ? { ...(of && { of, on: of }), bleed: true } : { role: 'logo', ...(of && { of }) } });
    show(id, t); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .42, 1, 'eout');
    const end = t1 ?? (lying ? null : t + (o.stay ?? 3.2));
    if (!lying) run(id, 'float', t, end ?? X.L, .55);
    if (end != null) { key(id, 'in', end, 1); key(id, 'in', end + .3, 0, 'ein'); hide(id, end + .31); }
    return id;
  };
  /** where the k-th of n tags stands behind a piece: an arc above it on screen, o.r mm behind, o.spacing mm apart */
  const behindOf = (of, k, n, o = {}) => {
    // (behind a tall piece the tags stand clear of its top on screen, with room for the names lying in front of them)
    const F = foot(of), tall = COS * F.h + SIN * S2 * (F.hx + F.hz) * F.sc + 40, R = o.r ?? Math.max(Math.max(F.hx, F.hz) * F.sc + 70 + F.h * .45, tall), sp = o.spacing ?? 92, u = (k - (n - 1) / 2) * sp, v = -(R + (o.up ?? 0)) + Math.abs(u) * .18;
    return [+(F.c[0] + RIGHT[0] * u + DOWN[0] * v / SIN).toFixed(1), +(F.c[1] + RIGHT[1] * u + DOWN[1] * v / SIN).toFixed(1)];
  };
  /** several tags in an arc behind a piece, each in on its moment: list [[id, asset, name, t], …] */
  const logos = (list, of, o = {}) => list.map(([id, asset, nm, t], k) => logo(id, asset, nm, behindOf(of, k, list.length, o), t, o.t1 ? o.t1 + k * .06 : undefined, { ...o, of, rot: FACE - (k - (list.length - 1) / 2) * .18 }));

  // ── places to come (rule: dashed slots, comment 24) ──
  /** a dashed outline on the paper where a piece will stand, its number pale inside, drawn round from t */
  const slot = (id, n, of, t, o = {}) => {
    const F = foot(of), m = o.margin ?? 14;
    put(id, 'slot', `A dashed outline on the paper where ${of} will stand, ${n} pale inside it.`, F.c, { w: Math.round(F.hx * 2 * F.sc + m * 2), d: Math.round(F.hz * 2 * F.sc + m * 2), r: o.r ?? 18, n: String(n) }, { rot: F.rot, rel: { role: 'slot', of } });
    show(id, t); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .55, 1, 'eout');
    return id;
  };
  /** the piece arrives in its slot: the outline fades as the piece grows in its place */
  const fill = (slotId, pieceId, t, o = {}) => { key(slotId, 'fill', 0, 0); key(slotId, 'fill', t, 0); key(slotId, 'fill', t + .45, 1, 'eout'); hide(slotId, t + .46); if (o.grow !== false) grow(pieceId, t, o); return t; };

  // ── markers: one symbol, one meaning (comments 10 and 32) ──
  const cornerOf = (of, out = 26) => { const F = foot(of), k = F.corners.reduce((b, q) => (q[0] + q[1] > b[0] + b[1] ? q : b)); return [+(k[0] + S2 * out).toFixed(1), +(k[1] + S2 * out).toFixed(1)]; };
  /** the teal check coin: verified, and nothing else; at the piece's front corner; gone after o.stay (2.5 s) unless o.keep */
  const verified = (id, of, t, o = {}) => { put(id, 'status', `A teal check coin: ${of} is verified.`, o.at ?? cornerOf(of), { kind: 'ok' }, { y: o.y ?? 0, means: 'verified', rel: { role: 'mark', of } }); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .35, 1, 'eout'); if (!o.keep) { key(id, 'in', t + (o.stay ?? 2.5), 1); key(id, 'in', t + (o.stay ?? 2.5) + .3, 0, 'ein'); } return id; };
  /** the coral cross: refused */
  const refused = (id, of, t, o = {}) => { put(id, 'status', `A coral cross: ${of} is refused.`, o.at ?? cornerOf(of), { kind: 'fail' }, { y: o.y ?? 0, means: 'refused', rel: { role: 'mark', of } }); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .3, 1, 'eout'); if (o.t1 != null) { key(id, 'in', o.t1, 1); key(id, 'in', o.t1 + .25, 0, 'ein'); } return id; };
  /** healthy, done, working: no coin; a teal pool of light under each piece and its own glow, one after another */
  const healthy = (ids, t, o = {}) => [].concat(ids).map((id, k) => {
    const tk = t + k * (o.step ?? .3), F = foot(id, o.when ?? tk), hid = `${id}-halo`;
    if (!has(hid)) { put(hid, 'halo', `A teal pool of light under ${id}: it works.`, F.c, { size: Math.round(Math.max(F.hx, F.hz) * 2 * F.sc * 1.6) }, { rel: { role: 'mark', of: id, on: id } }); key(hid, 'in', 0, 0); }
    key(hid, 'in', tk, 0); key(hid, 'in', tk + .45, 1, 'eout');
    if (o.t1 != null) { key(hid, 'in', o.t1, 1); key(hid, 'in', o.t1 + .4, 0, 'ein'); }
    if (TYPES[nodeOf(id).type]?.channels?.glow) { to(id, 'glow', tk, .55, .35); if (o.t1 != null) to(id, 'glow', o.t1, 0, .4); }
    nudge(id, tk);
    return hid;
  });

  // ── motion: one vocabulary (comments 2 and 25) ──
  const baseSc = (id) => at0(id).sc ?? 1;
  /** pops up: from nothing, overshooting and settling (bout), from a little above */
  const pop = (id, t, o = {}) => { const s = o.sc ?? baseSc(id), d = o.dur ?? .38, y = at0(id).y ?? 0; show(id, t); key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + d, s, 'bout'); key(id, 'at.y', 0, y + 10); key(id, 'at.y', t, y + 10); key(id, 'at.y', t + d, y, 'eout'); return t + d; };
  /** a small bump: it takes something in, or is named */
  const nudge = (id, t, o = {}) => { const s = valueAt(id, 'at.sc', t) ?? baseSc(id), k = o.k ?? 1.035; key(id, 'at.sc', t, s); key(id, 'at.sc', t + .09, s * k, 'eout'); key(id, 'at.sc', t + .22, s, 'eio'); return t + .22; };
  /** entrances one after another (overlapping action): o.step apart, each by o.how (pop | grow | drop) */
  const wave = (ids, t, o = {}) => { const how = { pop, grow, drop }[o.how ?? 'pop']; ids.forEach((id, k) => how(id, t + k * (o.step ?? .08), o)); return t + (ids.length - 1) * (o.step ?? .08) + .4; };
  /** exits one after another, the last first (anticipation: each swells before it shrinks) */
  const clear = (ids, t, o = {}) => { [...ids].reverse().forEach((id, k) => gone(id, t + k * (o.step ?? .06), o)); return t + (ids.length - 1) * (o.step ?? .06) + .3; };
  /** through the air on an arc o.h high, to [x, z] on the paper or [x, y, z] */
  const fly = (id, toP, t, dur = .6, o = {}) => {
    const x0 = valueAt(id, 'at.x', t) ?? at0(id).x, z0 = valueAt(id, 'at.z', t) ?? at0(id).z, y0 = valueAt(id, 'at.y', t) ?? at0(id).y ?? 0;
    const [x1, y1, z1] = toP.length === 3 ? toP : [toP[0], 0, toP[1]], top = Math.max(y0, y1) + (o.h ?? 60);
    key(id, 'at.x', t, x0); key(id, 'at.x', t + dur, x1, 'eio'); key(id, 'at.z', t, z0); key(id, 'at.z', t + dur, z1, 'eio');
    key(id, 'at.y', t, y0); key(id, 'at.y', t + dur * .5, top, 'eout'); key(id, 'at.y', t + dur, y1, 'ein');
    if (o.land !== false) { key(id, 'at.y', t + dur + .09, y1 + (o.hop ?? 6), 'eout'); key(id, 'at.y', t + dur + .18, y1, 'ein'); }
    return t + dur;
  };
  /** hovering: a gentle float up and down, 4 mm every 1.8 s */
  const bob = (id, t0, t1, o = {}) => { const y = valueAt(id, 'at.y', t0) ?? at0(id).y ?? 0, a = o.a ?? 4; for (let t = t0, k = 0; t < t1; t += .45, k++) key(id, 'at.y', t, y + [0, a, 0, -a][k % 4] * (k ? 1 : 0), 'eio'); key(id, 'at.y', t1, y, 'eio'); return t1; };
  /** the camera eases in on what is explained: the view of ids, k closer (0.08) */
  const push = (t0, t1, ids, k = .08, o = {}) => { const v = view(ids, o); cam(t0, valueAt('camera', 'orbit', t0)); cam(t1, [...v.slice(0, 7), Math.round(v[7] * (1 - k))], 'eio'); return t1; };
  /** a tap shown on the screen itself (no finger): the button sinks, a ring spreads; what: 'generate' or a filter 1–3 */
  const tap = (id, what, t) => {
    key(id, 'press', 0, 0); key(id, 'press', t, 0); key(id, 'press', t + .08, 1, 'eout'); key(id, 'press', t + .26, 0, 'eio');
    key(id, 'ripple', 0, 0); key(id, 'ripple', t, 0); key(id, 'ripple', t + .45, 1, 'linear'); key(id, 'ripple', t + .46, 0);
    if (typeof what === 'number') { const was = valueAt(id, 'fx', t) ?? 0; key(id, 'filter', t - .01, valueAt(id, 'filter', t) ?? 0); key(id, 'filter', t, what); key(id, 'fx', 0, 0); key(id, 'fx', t, was); key(id, 'fx', t + .35, what, 'eio'); }
    return t + .45;
  };
  /** object storage as the sheet draws it: the frosted cube beside the pail (comment 28); one name, one place */
  const storage = (id, [x, z], o = {}) => {
    put(id, 'bucket', 'Object storage: a porcelain pail, a sheet standing in it (raw, photo.jpg, photo_url).', [x, z], {}, { rot: o.rot ?? Math.PI / 4, a: o.a ?? 1, sc: o.sc ?? 1 });
    const sgn = o.glass === 'right' ? 1 : -1, gx = x + sgn * RIGHT[0] * (o.apart ?? 175), gz = z + sgn * RIGHT[1] * (o.apart ?? 175);
    put(`${id}-glass`, 'glasscube', 'Object storage: a frosted glass cube, a teal and a coral thing blurred inside.', [+gx.toFixed(1), +gz.toFixed(1)], { size: o.size ?? 128 }, { a: o.a ?? 1, sc: o.sc ?? 1, rel: { on: id } });
    return id;
  };

  // ── views that centre the subject (rule: the subject central and largest, comments 7, 13, 29) ──
  /** the points that frame a node: its footprint's corners at its foot and top; a label by its two ends */
  const framePts = (id, t) => {
    const n = nodeOf(id);
    if (n.type === 'label') { const along = n.params.stand ? 'stand' : Math.abs(Math.abs(n.at.rot ?? 0) - Math.PI / 2) < .1 ? 'z' : 'x'; return ends(n.params.text, [n.at.x, n.at.z], n.params.px ?? 16, along, n.at.y ?? 0); }
    const F = foot(id, t); return F.corners.flatMap(([x, z]) => [[x, F.y0, z], [x, F.y0 + F.h, z]]);
  };
  /** the closest view with the subject in the middle: the box of ids (and of every name, mark, logo standing on or naming
   *  one of them, and o.also) with o.pad round it, the status tag's band kept clear (o.top); warns when the subject is
   *  smaller than o.least (0.22) of the frame's height */
  const view = (ids, o = {}) => {
    const subj = [].concat(ids), also = new Set(o.also ?? []);
    if (o.rel !== false) for (const n of X.I) if (n.rel && ((n.rel.of && subj.includes(n.rel.of) && ['name', 'mark', 'logo'].includes(n.rel.role)) || (n.rel.on && subj.includes(n.rel.on)))) also.add(n.id);
    const pts = [...subj, ...also].flatMap(id => framePts(id, o.t)), f = fit([0, 0], [...pts, ...(o.pts ?? [])], { pad: o.pad ?? .07, top: o.top ?? .13, du: o.du, dv: o.dv, min: o.min });
    const sv = subj.flatMap(id => framePts(id, o.t)).map(q => S([0, 0], q.length === 2 ? [q[0], 0, q[1]] : q)[1]), share = (Math.max(...sv) - Math.min(...sv)) / f.orbit[7];
    if (share < (o.least ?? .22)) console.log(`  view of ${subj.join(', ')}: the subject is ${Math.round(share * 100)}% of the frame's height (what widens it: ${[...also].slice(0, 6).join(', ') || 'its pad'})`);
    return f.orbit;
  };

  // ── asides: a small picture held under the status tag while a claim is said (comment 30) ──
  /** a standing card (a table) held in the frame's top right under the status tag from t0 to t1 */
  const aside = (id, type, params, t0, t1, o = {}) => {
    put(id, type, o.about ?? `A small ${type} held at the frame's top right while its claim is said.`, [0, 0], { ...params, stand: 1, tilt: PITCH, top: 1 }, { rot: FACE, rel: { role: 'aside' } });
    huds.push({ id, text: '', t0, t1, aside: { w: params.w ?? 300, h: params.h ?? 190 } });
    return id;
  };

  /** what a node is to the others, for the composition measures (it stands on, names, joins …), set after it is put */
  const rel = (id, r) => { const n = nodeOf(id); n.rel = { ...n.rel, ...r }; return id; };
  /** a mark of what is put so far; clearSince(mark, t): everything put after it that still shows at t leaves */
  const mark = () => X.I.length;
  const clearSince = (m0, t, o = {}) => { const ids = X.I.slice(m0, o.until ?? X.I.length).map(n => n.id).filter(id => id !== 'camera' && showsAt(id, t) && !(o.keep ?? []).includes(id)); ids.forEach((id, k) => { const n = nodeOf(id); if (n.type === 'label') unlabel(id, t + k * .02, .25); else if (n.params?.top) { key(id, 'in', t, 1); key(id, 'in', t + .3, 0, 'ein'); hide(id, t + .31); } else gone(id, t + k * .02, { dur: .3 }); }); return ids; };
  return { has, at0, camera, cam, hold, go, hop, show, hide, ramp, to, run, put, drop, grow, gone, label, unlabel, pill, unpill, send, bead, logo, logos, status, settle, lp, rel,
    foot, edgePoint, name, word, link, runLink, linkPts, reply, slot, fill, verified, refused, healthy, pop, nudge, wave, clear, fly, bob, push, tap, storage, view, aside, cornerOf, behindOf, mark, clearSince };
}
export const HUDPX = 28;
/**
 * The join of the opening and the launch (the creator's comment 12: "why move the camera to another phone, if a phone is
 * already on the screen; just clear the crowd and the rest"): one phone, where open@paper leaves it and launch@paper
 * starts with it, on the roadmap's station; and the view both share there. Its screen: the selfie wiping to home.
 */
export const JOIN = (() => {
  const st = [0, 0], at = P(st, -30, 128);
  // the opening lands on the framing the launch opens with (the phone and where the ten friends will stand), so the two
  // takes meet on one still view instead of two moves that stop and start at the cut (motion review)
  // one frame for the experiment and the whole launch (the creator's layout picture: the phone at the left, the server in
  // the middle, the model at the upper right, places 2 and 3 at the right): the camera does not travel between them
  const friends = P(st, 470, 90), view = iso(st, 410, -15, 700);
  return { phone: { at, rot: .9, sc: 1.2, params: { screen: 'selfie', next: 'home', stand: true, photo: 'vibelens-home-photo' } }, friends, view };
})();
export const P_ = { ink: '#2b2622', inkSoft: '#6f685c', teal: '#6f948f', tealDeep: '#557973', tealSoft: '#abc4bf', coral: '#e39279', coralDeep: '#c4705a', coralSoft: '#f1bdab', mustard: '#e7b65a', mustardDeep: '#c99536', note: '#f2d68f', clay: '#e6e2d7' };
