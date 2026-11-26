import { readFileSync } from 'node:fs';
import path from 'node:path';
// The one desk of the AI app video (docs/ai-app-million-users-plan.md, "The desk map"): every piece's fixed place,
// in the desk view's own terms (yaw -30, pitch 35, the style frames' three-quarter): u to the frame's right, v toward
// the camera, mm from the desk's middle. The map only grows: a piece keeps its place to the end. Chapter takes join
// frame to frame, so each take builds what stood on the desk when it starts (what came before it) from here.
export const YAW = -30;
const yr = YAW * Math.PI / 180, R = [Math.cos(yr), 0, -Math.sin(yr)], G = [Math.sin(yr), 0, Math.cos(yr)];
/** (2026-11-19, style-rules.md: the references' spacing) the desk compacted: a scene's places, written on the old desk
 *  map, are drawn 0.55 as far apart (u moved 60 left), so pieces stand 0.8–1.5 widths apart as in the frames */
export const K = .55, KU = -60;
const ck = (u, v) => [u * K + KU, v * K];
/** a desk place (u, v) as world [x, 0, z] */
export const W = (u0, v0) => { const [u, v] = ck(u0, v0); return [+(u * R[0] + v * G[0]).toFixed(1), 0, +(u * R[2] + v * G[2]).toFixed(1)]; };
/** ink points written on the old desk map, on the compact desk (an ink node standing at W(0, 0)) */
export const KP = (pts) => pts.map(([u, v]) => [+(u * K).toFixed(1), +(v * K).toFixed(1)]);
/** a camera's distance on the compact desk: wide views come in with the pieces; close ones (≤ 1.6 m) stay */
export const KD = (d) => Math.round(d <= 1600 ? d : 1600 + (d - 1600) * .55);
/** the view's yaw as a node's rot (a card or tag lying square to the view) */
export const ROT = +yr.toFixed(4);
/** a camera orbit onto a desk place: [x, y, z, yaw, pitch, dist, lens] */
export const VIEW = (u, v, dist, pitch = 35) => [...W(u, v), YAW, pitch, KD(dist), 20];

// where each piece stands (u, v), lanes as on the map: the middle lane (v 0) phone → gate → API → queue → GPU, the front
// row (v 420) Redis → Postgres → bucket → prism → vector DB, the back (v -520) CDN, laptops, the Kubernetes tower
export const PLOT = {
  phone: [-1250, 0], balancer: [-900, 0], gate: [-600, 0], api: [-250, 0], queue: [300, -40], gpu: [900, -40],
  redis: [-420, 420], postgres: [-120, 420], bucket: [180, 420], prism: [520, 420], vectordb: [860, 420],
  cdn: [-1250, -520], laptops: [-700, -520], tower: [0, -560], hud: null,
};

/** Euler XYZ (three.js) for a piece turned ψ about the vertical and then tipped θ about its own x (θ = π/2 stands a
 *  lying piece up facing the camera): { rx, rot, rz } */
export function stand(psi, theta) {
  const cy = Math.cos(psi), sy = Math.sin(psi), cx = Math.cos(theta), sx = Math.sin(theta);
  const m11 = cy, m12 = sy * sx, m13 = sy * cx, m23 = -sx, m33 = cy * cx;
  const ry = Math.asin(Math.max(-1, Math.min(1, m13)));
  return { rx: +Math.atan2(-m23, m33).toFixed(4), rot: +ry.toFixed(4), rz: +Math.atan2(-m12, m11).toFixed(4) };
}

/** Hold a flat card to the frame, top right, facing the eye, one size on screen whatever the camera does (the engine
 *  has no overlay): keys every frame (0.04 s) from t0 to t1 made from the camera's own keys. o.wf its share of the frame's
 *  width, o.w its width in mm, o.mx / o.my margins (share of width / height), o.aspect its d / w, o.slide [t, s]: it
 *  slides in from the right over s seconds from t. Hidden before t0. */
export function holdToFrame(X, id, t0, t1, o) {
  const { key, valueAt } = X, wf = o.wf ?? .18, w = o.w ?? 340, asp = o.aspect ?? .4, mx = o.mx ?? .045, my = o.my ?? .06;
  const SY = 1 - 2 * my - wf * 16 / 9 * asp, X0 = o.left ? -1 + 2 * mx + wf : 1 - 2 * mx - wf;
  const SX = t => { if (!o.slide) return X0; const [ts, sd] = o.slide, OUT = o.left ? -1.7 : 1.7; if (t <= ts) return OUT; if (t >= ts + sd) return X0; const f = 1 - Math.pow(1 - (t - ts) / sd, 3); return OUT + (X0 - OUT) * f; };
  // (2026-11-19) a key every frame: at 0.1 s the card lagged a fast camera and slid off the frame's edge
  for (let t = t0; t <= t1 + 1e-6; t = +(t + .04).toFixed(2)) {
    const [tx, ty, tz, yawD, pitchD, dist, lens] = valueAt('camera', 'orbit', t), y = yawD * Math.PI / 180, p = pitchD * Math.PI / 180;
    const d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], E = [tx + d[0] * dist, ty + d[1] * dist, tz + d[2] * dist];
    const f = d.map(v => -v), up = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)];
    const r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    const tv = Math.tan(lens / 2 * Math.PI / 180), th = tv * 16 / 9, D = .45 * dist, sx = SX(t);
    const P = [0, 1, 2].map(k => E[k] + D * (f[k] + sx * th * r[k] + SY * tv * up[k]));
    const nv = [E[0] - P[0], E[1] - P[1], E[2] - P[2]], nl = Math.hypot(...nv), n = nv.map(v => v / nl);
    const rn = r[0] * n[0] + r[1] * n[1] + r[2] * n[2], ra = r.map((v, k) => v - rn * n[k]), rl = Math.hypot(...ra), X1 = ra.map(v => v / rl);
    const Z1 = [X1[1] * n[2] - X1[2] * n[1], X1[2] * n[0] - X1[0] * n[2], X1[0] * n[1] - X1[1] * n[0]];
    key(id, 'at.x', t, +P[0].toFixed(1)); key(id, 'at.y', t, +P[1].toFixed(1)); key(id, 'at.z', t, +P[2].toFixed(1));
    key(id, 'at.rot', t, +Math.asin(Math.max(-1, Math.min(1, Z1[0]))).toFixed(4)); key(id, 'at.rx', t, +Math.atan2(-Z1[1], Z1[2]).toFixed(4)); key(id, 'at.rz', t, +Math.atan2(-n[0], X1[0]).toFixed(4));
    key(id, 'at.sc', t, +(2 * wf * D * th / w).toFixed(4));
  }
  // (2026-11-19) held from the take's first frame: visible at once (a key "hidden" at 0 beat the "shown" one)
  if (t0 <= 0) key(id, 'at.a', 0, 1); else { key(id, 'at.a', 0, 0); key(id, 'at.a', +(t0 - .01).toFixed(2), 0); key(id, 'at.a', t0, 1); }
}
/** a camera orbit onto a desk place at a height: [x, y, z, yaw, pitch, dist, lens] */
export const AIM = (u, v, y, dist, pitch = 35) => { const [x, , z] = W(u, v); return [x, y, z, YAW, pitch, KD(dist), 20]; };
/** words stand up facing the camera (style-rules.md §3): a note's or a name's rotation */
export const FACE = stand(ROT, 52 * Math.PI / 180);

/** (2026-11-20) the status note's size on the screen: drawn at its 290 mm when the camera is this far, scaled with it */
export const NOTE_D0 = 2000;

/** a Blender clay model's latest GLB (blender/models/<name>/latest.json), for a clay node's params.model */
export const GLB = (name) => JSON.parse(readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', 'blender', 'models', name, 'latest.json'), 'utf8')).glb;
/** a clay node: one of the Blender models at a width (built widths: cubes 160, tiles 200, Postgres 110, bucket 124) */
export const CLAY = { 'ai-server-stack': [190, '#dcd4c3'], 'ai-pg-stack': [144, '#a5674f'], 'ai-cup': [148, '#b9b8b3'], 'ai-api-server': [160, '#d9c8ac'], 'ai-gpu': [160, '#38383b'], 'ai-postgres': [110, '#a85d48'], 'ai-bucket': [124, '#bdbcb7'], 'ai-tile-redis': [200, '#a7b796'], 'ai-tile-kafka': [200, '#e1aa3c'], 'ai-tile-kubernetes': [200, '#7d8ea3'],
  // (2026-11-26) the pieces of scenes 9–47
  'ai-arch-who': [148, '#b87560'], 'ai-arch-allowed': [148, '#b87560'], 'ai-belt': [540, '#d9ceb8'], 'ai-mug': [58, '#ebe2cf'],
  'ai-redis': [158, '#efece5'], 'ai-cdn': [152, '#bcbbb5'], 'ai-lb': [150, '#c2c3c7'], 'ai-crate': [116, '#31549c'], 'ai-server-mini': [88, '#dcd4c3'], 'ai-tray': [500, '#cfd1d2'],
  'ai-k8s': [172, '#ecebe6'], 'ai-hex': [164, '#bdbcb7'], 'ai-cage': [250, '#31549c'], 'ai-laptop': [150, '#55565b'], 'ai-image': [104, '#31549c'], 'ai-rail': [560, '#31549c'], 'ai-carriage': [70, '#b9bcc1'] };
export const clayParams = (name, w) => ({ model: GLB(name), base: CLAY[name][0], w: w ?? CLAY[name][0], color: CLAY[name][1] });

/** (review ch1–2) the held diagram view of the launch chapter: phone, the backend, Postgres and storage at the
 *  references' spacing, the camera returned to after every close-up (about 2.6 m at pitch 38) */
export const DIAG = () => AIM(-380, -40, 60, 3000, 38);

/** (2026-11-20, scene 3) Keep a paper note lying ON the desk, flat, at a place on the screen (sx, sy in −1 … 1 from the
 *  frame's middle, y up) whatever the camera does: each frame the desk point under that screen point, the note turned
 *  with the camera's yaw. Keys at.x, at.z and at.rot from t0 to t1 (at.y is the take's own: a note can still fall). */
export function holdToDesk(X, id, t0, t1, o = {}) {
  const { key, valueAt } = X, sx = o.sx ?? .78, sy = o.sy ?? .72, turn = o.rot ?? 0, D0 = o.scale ?? 0;
  for (let t = t0; t <= t1 + 1e-6; t = +(t + .04).toFixed(2)) {
    const [tx, ty, tz, yawD, pitchD, dist, lens] = valueAt('camera', 'orbit', t), y = yawD * Math.PI / 180, p = pitchD * Math.PI / 180;
    const d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], E = [tx + d[0] * dist, ty + d[1] * dist, tz + d[2] * dist];
    const f = d.map(v => -v), up = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)];
    const r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    const tv = Math.tan(lens / 2 * Math.PI / 180), th = tv * 16 / 9, ray = [0, 1, 2].map(k => f[k] + sx * th * r[k] + sy * tv * up[k]);
    if (ray[1] >= -1e-4) continue;
    const s = -E[1] / ray[1];
    key(id, 'at.x', t, +(E[0] + ray[0] * s).toFixed(1)); key(id, 'at.z', t, +(E[2] + ray[2] * s).toFixed(1)); key(id, 'at.rot', t, +(y + turn).toFixed(4));
    // (2026-11-20, staging review) o.scale: one size on the screen at any distance (its size at that camera distance)
    if (D0) key(id, 'at.sc', t, +(dist / D0).toFixed(4));
  }
}
