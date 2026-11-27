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

export const BOARD = 'i-scaled-an-ai-app-to-a-million-users-v2';
export const S2 = Math.SQRT1_2, RIGHT = [S2, -S2], DOWN = [S2, S2], SIN = Math.sin(35.264 * Math.PI / 180), COS = Math.cos(35.264 * Math.PI / 180);
export const GAP = 2400, PITCH = 35.264, FACE = Math.PI / 4;
/** the flows' panels are drawn at about 1 mm a pixel of their 656-px width: a station framed as its panel shows PANEL_O mm of height */
export const PANEL_O = 385, ENTRY_O = Math.round(PANEL_O * 1.08);
// the stations, in the order the video meets them (a station's index places it on the paper)
export const STATIONS = ['roadmap', 'launch', 'nightmares', 'auth', 'authz', 'ratelimit', 'freeze', 'ticket', 'workers', 'dam',
  'storm', 'redis', 'cdn', 'reads', 'keyword', 'prism', 'simmap', 'topk', 'ceiling', 'replicas', 'balancer', 'failover', 'line',
  'machine', 'shipping', 'image', 'spike', 'gpus', 'captain', 'managed', 'typo', 'belt', 'green', 'pillars', 'trace', 'whole', 'back'];
export const station = (name) => { const k = STATIONS.indexOf(name); if (k < 0) throw new Error(`no station ${name}`); return [RIGHT[0] * k * GAP, RIGHT[1] * k * GAP]; };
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
const EASE = { linear: p => p, ein: p => p * p * p, eout: p => 1 - Math.pow(1 - p, 3), eio: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2 };
export function take({ ROOT, scenes: ids }) {
  const doc = JSON.parse(readFileSync(path.join(ROOT, 'storyboards', `${BOARD}.json`), 'utf8'));
  const scenes = ids.map(id => doc.scenes.find(s => s.id === id) ?? (() => { throw new Error(`no scene ${id}`); })());
  const L = +(scenes.at(-1).end - scenes[0].start).toFixed(3), V = voiceWords(ROOT, scenes);
  /** the moment word (its nth saying in the scene) starts on the take's clock */
  const T = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}: ${V[scene].map(x => x.said).join(' ')}`); return w.t; };
  /** the moment it ends */
  const E = (scene, word, nth = 0) => { let seen = 0; const w = V[scene].find(x => x.said === word && seen++ === nth); if (!w) throw new Error(`"${word}" (${nth}) is not spoken in ${scene}`); return w.e; };
  const S0 = id => +(scenes.find(s => s.id === id).start - scenes[0].start).toFixed(3), S1 = id => +(scenes.find(s => s.id === id).end - scenes[0].start).toFixed(3);
  const I = [], K = new Map(), X = { doc, scenes, L, V, T, E, S0, S1, I, K };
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
export const finish = (X, notes) => ({ scene: X.scenes[0].id, length: X.L, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: X.I, clips: clipsOf(X.K, X.L), span: X.scenes.map(s => s.id), made: { by: 'hand', at: Date.now(), notes } });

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
  const hide = (id, t) => { key(id, 'at.a', t, 1); key(id, 'at.a', t + .01, 0); };
  /** a channel from a to b between t and t + dur (eased); before t it holds a */
  const ramp = (id, ch, t, dur = .5, a = 0, b = 1, e = 'eio') => { if (!X.K.has(`${id}|${ch}`)) key(id, ch, 0, a); key(id, ch, t, a); key(id, ch, t + dur, b, e); };
  /** a channel stepped from what it is to v at t over dur */
  const to = (id, ch, t, v, dur = .4, e = 'eio') => { const was = valueAt(id, ch, t) ?? 0; key(id, ch, t, was); key(id, ch, t + dur, v, e); };
  /** a looping channel run at rate per second from t0 to t1 (flow, walk, busy, spin) */
  const run = (id, ch, t0, t1, rate = 1) => { const v0 = valueAt(id, ch, t0) ?? 0; key(id, ch, t0, v0); key(id, ch, t1, +(v0 + rate * (t1 - t0)).toFixed(3), 'linear'); };
  /** a thing on the paper at [x, z] (its node, hidden until it is brought in unless o.from0) */
  const put = (id, type, about, [x, z], params = {}, o = {}) => node({ id, type, about, params, at: { x, y: o.y ?? 0, z, rot: o.rot ?? 0, sc: o.sc ?? 1, ...(o.rx != null && { rx: o.rx }), ...(o.rz != null && { rz: o.rz }), a: o.a ?? 1 } });
  /** it drops in from above at t (falls accelerating, a small bounce) */
  const drop = (id, t, o = {}) => {
    const y = o.y ?? at0(id).y ?? 0, h = o.h ?? 180, d = o.dur ?? .3;
    show(id, t); key(id, 'at.y', 0, y + h); key(id, 'at.y', t, y + h); key(id, 'at.y', t + d, y, 'ein'); key(id, 'at.y', t + d + .09, y + (o.hop ?? 7), 'eout'); key(id, 'at.y', t + d + .18, y, 'ein');
    return t + d;
  };
  /** it grows up from the paper at t (scale from nothing, a slight overshoot) */
  const grow = (id, t, o = {}) => { const s = o.sc ?? at0(id).sc ?? 1, d = o.dur ?? .45; show(id, t); key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + d * .7, s * 1.06, 'eout'); key(id, 'at.sc', t + d, s, 'eio'); return t + d; };
  /** it shrinks away at t and is gone */
  const gone = (id, t, o = {}) => { const s = valueAt(id, 'at.sc', t) ?? at0(id).sc ?? 1, d = o.dur ?? .3; key(id, 'at.sc', t, s); key(id, 'at.sc', t + d, .001, 'ein'); hide(id, t + d + .01); return t + d; };
  /** a word or a few lying on the paper (along: 'x' reads down to the right, 'z' up to the right) or standing to face
   *  the camera ('stand'); typed out from t */
  const label = (id, text, [x, z], t, o = {}) => {
    const along = o.along ?? 'x', stand = along === 'stand';
    put(id, 'label', o.about ?? `"${text}"`, [x, z], { text, px: o.px ?? 16, face: o.face ?? 'code', ...(o.color && { color: o.color }), align: o.align ?? 'center', ...(stand && { stand: true, tilt: PITCH }) }, { y: o.y ?? 0, rot: stand ? FACE : along === 'z' ? Math.PI / 2 : (o.rot ?? 0) });
    if (t != null) { show(id, t); key(id, 'write', 0, 0); key(id, 'write', t, 0); key(id, 'write', t + Math.min(1.1, .1 + text.length * .035), 1, 'linear'); } else key(id, 'write', 0, 1);
    return id;
  };
  /** rub a label out (untyped from its end) */
  const unlabel = (id, t, dur = .35) => { key(id, 'write', t, 1); key(id, 'write', t + dur, 0, 'linear'); hide(id, t + dur + .01); };
  /** a status pill standing up, facing the camera (the pictures' "STATUS · …" and "N USERS · …") */
  const pill = (id, text, [x, z], t, o = {}) => {
    put(id, 'pill', o.about ?? `The status pill "${text}".`, [x, z], { text, px: o.px ?? 15, face: 'label', stand: true, tilt: PITCH, color: o.color ?? P_.coralSoft, ...(o.ink && { ink: o.ink }) }, { rot: FACE, y: o.y ?? 0 });
    if (t != null) { show(id, t); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .4, 1, 'eout'); }
    return id;
  };
  const unpill = (id, t) => { key(id, 'in', t, 1); key(id, 'in', t + .3, 0, 'ein'); hide(id, t + .31); };
  /** a thing sent along points [[x, z], …] from t over dur (keys at.x / at.z, eased at the end); o.keep: it stays */
  const send = (id, pts, t, dur, o = {}) => {
    // a first leg pops it up; a later leg (o.pop false) carries it on from where it is
    if (o.pop !== false) { show(id, t); key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .12, o.sc ?? 1, 'eout'); }
    const len = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])), tot = len.reduce((a, b) => a + b, 0) || 1; let acc = 0;
    key(id, 'at.x', t, pts[0][0]); key(id, 'at.z', t, pts[0][1]);
    for (let i = 1; i < pts.length; i++) { acc += len[i - 1]; const tt = t + dur * acc / tot, e = i === pts.length - 1 ? (o.ease ?? 'eio') : undefined; key(id, 'at.x', tt, pts[i][0], e); key(id, 'at.z', tt, pts[i][1], e); }
    if (!o.keep) { key(id, 'at.sc', t + dur, o.sc ?? 1); key(id, 'at.sc', t + dur + .14, .001, 'ein'); hide(id, t + dur + .15); }
    return t + dur;
  };
  /** a bead (a token ball) for send() */
  const bead = (id, col, [x, z], o = {}) => put(id, 'token', o.about ?? 'A request, a small ball.', [x, z], { kind: 'bead', color: col, size: o.r ?? 8 }, { a: 0, sc: .001 });
  /** a real logo on a porcelain keycap, popping up at t beside what the voice names; gone at t1 */
  const logo = (id, asset, name, [x, z], t, t1, o = {}) => {
    put(id, 'logotile', `${name}'s real logo on a keycap.`, [x, z], { logo: asset, name, size: o.size ?? 44 }, { rot: o.rot ?? 0, sc: o.sc ?? 1 });
    show(id, t); key(id, 'in', 0, 0); key(id, 'in', t, 0); key(id, 'in', t + .35, 1, 'eout');
    if (t1 != null) { key(id, 'in', t1, 1); key(id, 'in', t1 + .3, 0, 'ein'); hide(id, t1 + .31); }
    return id;
  };
  /** a status pill held at the frame's top right (the pictures' "STATUS · …" tags), one size on screen whatever the
   *  zoom (caps 30 px at 1080), from t0 to t1; colour coral (a fault) or teal (fixed). Keyed by settle() once the
   *  camera is final. */
  const huds = [];
  const status = (id, text, t0, t1, o = {}) => { put(id, 'pill', o.about ?? `The status tag "${text}", held at the top right of the frame.`, [0, 0], { text, px: HUDPX, face: 'label', stand: true, tilt: PITCH, top: 1, color: o.color ?? P_.coralSoft, ...(o.ink && { ink: o.ink }) }, { rot: FACE }); huds.push({ id, text, t0, t1 }); return id; };
  /** key the held things to the camera (call once, after the camera's last key) */
  const settle = () => {
    const ck = [...(X.K.get('camera|orbit') ?? [])].sort((a, b) => a[0] - b[0]);
    for (const h of huds) {
      const ts = new Set([h.t0, h.t1]);
      for (let i = 0; i < ck.length; i++) { const [t, , e] = ck[i]; if (t > h.t0 && t < h.t1) ts.add(t); if (i && e && e !== 'linear') { const ta = ck[i - 1][0]; for (let s = ta; s < t; s += .05) if (s > h.t0 && s < h.t1) ts.add(+s.toFixed(3)); } }
      for (const t of [...ts].sort((a, b) => a - b)) {
        const o = valueAt('camera', 'orbit', t), O = o[7], sc = O / 1000, W = O * 16 / 9, w = (h.text.length * HUDPX * .64 + HUDPX * 2.4) * sc, d = HUDPX * 2.6 * sc;
        const u = W / 2 - .03 * W - w / 2, v = -O / 2 + .045 * O + d;
        key(h.id, 'at.x', t, +(o[0] + RIGHT[0] * u + DOWN[0] * v / SIN).toFixed(1)); key(h.id, 'at.z', t, +(o[2] + RIGHT[1] * u + DOWN[1] * v / SIN).toFixed(1)); key(h.id, 'at.sc', t, +sc.toFixed(4));
      }
      show(h.id, h.t0); key(h.id, 'in', 0, 0); key(h.id, 'in', h.t0, 0); key(h.id, 'in', h.t0 + .35, 1, 'eout');
      if (h.t1 < X.L - .05) { key(h.id, 'in', h.t1 - .3, 1); key(h.id, 'in', h.t1, 0, 'ein'); hide(h.id, h.t1 + .01); }
    }
  };
  /** a label's letters for a station seen at ortho O: caps at least 26 px at 1080 */
  const lp = (O, k = 1) => Math.round(Math.max(26 * O / 1080, 0) * k);
  return { has, at0, camera, cam, hold, go, hop, show, hide, ramp, to, run, put, drop, grow, gone, label, unlabel, pill, unpill, send, bead, logo, status, settle, lp };
}
export const HUDPX = 28;
// the look's colours that a take names (the look's P, docs/ai-app-million-users-v2/README.md)
export const P_ = { ink: '#2b2622', inkSoft: '#6f685c', teal: '#6f948f', tealDeep: '#557973', tealSoft: '#abc4bf', coral: '#e39279', coralDeep: '#c4705a', coralSoft: '#f1bdab', mustard: '#e7b65a', mustardDeep: '#c99536', note: '#f2d68f', clay: '#e6e2d7' };
