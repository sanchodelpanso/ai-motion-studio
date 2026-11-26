// Where world points land in the frame for a camera orbit [x, y, z, yaw°, pitch°, dist, lens°] (the engine's own
// camera: lens = vertical field of view, 16:9), and a search for the orbit that keeps one set of points inside the
// frame and another set outside it with the largest margin (2026-11-26: views chosen by eye kept cutting a neighbour).
//   node scripts/ai-app/frame-fit.mjs            runs the cache chapter's two views
export function project([tx, ty, tz, yawD, pitchD, dist, lens], [px, py, pz]) {
  const y = yawD * Math.PI / 180, p = pitchD * Math.PI / 180, d = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const E = [tx + d[0] * dist, ty + d[1] * dist, tz + d[2] * dist], f = d.map(v => -v), up = [-Math.sin(y) * Math.sin(p), Math.cos(p), -Math.cos(y) * Math.sin(p)];
  const r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]], v = [px - E[0], py - E[1], pz - E[2]];
  const z = v[0] * f[0] + v[1] * f[1] + v[2] * f[2], tv = Math.tan(lens / 2 * Math.PI / 180), th = tv * 16 / 9;
  return [(v[0] * r[0] + v[1] * r[1] + v[2] * r[2]) / z / th, (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / z / tv];
}
/** the corners of a box: centre x, z, half sizes, height, turned rot about the vertical */
export const box = (cx, cz, hx, hz, h, rot = 0, y0 = 0) => [-1, 1].flatMap(sx => [-1, 1].flatMap(sz => [y0, y0 + h].map(y => [cx + sx * hx * Math.cos(rot) + sz * hz * Math.sin(rot), y, cz - sx * hx * Math.sin(rot) + sz * hz * Math.cos(rot)])));
/** how far inside the frame a point is (negative: outside), in half-frame units, the nearer of x and y */
const inside = (o, P) => { const [x, y] = project(o, P); return Math.min(1 - Math.abs(x), 1 - Math.abs(y)); };
/** the status note's slot (the frame's top right: x 0.34 … 1, y 0.66 … 1 of the half frame): a piece that is to be
 *  seen whole must also stay out of it */
const NOTE = [.34, .66];
const clearOfNote = (o, P) => { const [x, y] = project(o, P); return Math.max(NOTE[0] - x, NOTE[1] - y); };
/** margin of a view: every `whole` point inside by at least m, every `out` box entirely outside by at least m */
export function margin(o, whole, outs) {
  const a = Math.min(...whole.map(P => Math.min(inside(o, P), clearOfNote(o, P))));
  const b = Math.min(...outs.map(pts => -Math.max(...pts.map(P => inside(o, P)))));
  return Math.min(a, b);
}
export function fit(base, ranges, whole, outs) {
  let best = null;
  const [xs, zs, ds] = ranges;
  for (let x = xs[0]; x <= xs[1]; x += xs[2]) for (let z = zs[0]; z <= zs[1]; z += zs[2]) for (let d = ds[0]; d <= ds[1]; d += ds[2]) {
    const o = [x, base[1], z, base[3], base[4], d, base[6]], m = margin(o, whole, outs);
    if (!best || m > best.m) best = { o, m };
  }
  return best;
}
/** A view for a beat, measured not guessed: the closest camera (given pitch and yaw) that keeps every `whole` point
 *  inside the frame by `pad` (half-frame units; .03 = 29 px at 1920) and every `out` box wholly outside. Coarse grid,
 *  then a finer one round the best. Returns { o, m } (m < pad: no such view; the caller should say so). */
export function view(whole, outs, o = {}) {
  const pitch = o.pitch ?? 38, yaw = o.yaw ?? 0, pad = o.pad ?? .03, y = o.y ?? 40, lens = 20;
  const xs = whole.map(P => P[0]), zs = whole.map(P => P[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  // among the views that clear everything: the closest, with what is shown centred (a little below the middle: the
  // note takes the top) rather than pressed against one edge
  const off = (v) => { const ys = whole.map(P => project(v, P)[1]), xs2 = whole.map(P => project(v, P)[0]); return Math.abs((Math.max(...ys) + Math.min(...ys)) / 2 + .06) + .5 * Math.abs((Math.max(...xs2) + Math.min(...xs2)) / 2); };
  const score = (v) => { const m = margin(v, whole, outs.length ? outs : [[[1e7, 0, 1e7]]]); return m >= pad ? 10 - v[5] / 1000 - off(v) * 1.2 : m - 1; };
  let best = null;
  const scan = (cx, cz, cd, sx, sz, sd, n) => { for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) { const v = [cx + i * sx, y, cz + j * sz, yaw, pitch, Math.max(300, cd + k * sd), lens], sc = score(v); if (!best || sc > best.sc) best = { o: v, sc }; } };
  scan((x0 + x1) / 2, (z0 + z1) / 2, 2400, 60, 60, 160, 10);
  scan(best.o[0], best.o[2], best.o[5], 15, 15, 40, 6);
  scan(best.o[0], best.o[2], best.o[5], 4, 4, 10, 5);
  const v = best.o.map((n, i) => (i === 0 || i === 2 || i === 5 ? Math.round(n) : n));
  return { o: v, m: margin(v, whole, outs.length ? outs : [[[1e7, 0, 1e7]]]) };
}
// the desk as it stands from the cache chapter on (scripts/ai-app/pirates.mjs GATE, queue.mjs Q, cache.mjs R, CDN)
export const DESK = {
  phone: box(-260, 0, 90, 180, 9), who: box(-12, 55, 84, 37, 172, .87), allowed: box(186, 55, 84, 37, 172, .87), dial: box(148, 178, 46, 12, 92),
  api: box(440, 55, 95, 86, 174), belt: box(885, 55, 270, 69, 52), w1: box(1330, 40, 80, 80, 160), w2: box(1345, 215, 80, 80, 160),
  redis: box(400, 430, 79, 69, 30), pg: box(640, 430, 72, 72, 150), s3: box(940, 430, 74, 74, 120), cdn: box(940, 730, 76, 76, 44),
  names: [[400, 0, 601], [555, 0, 601], [725, 0, 601], [830, 0, 601], [1050, 0, 601]], labels: [[365, 0, 226], [515, 0, 226], [775, 0, 226], [995, 0, 226]],
};
if (process.argv[1] && process.argv[1].endsWith('frame-fit.mjs')) {
  const D = DESK, whole = [...D.who, ...D.allowed, ...D.dial, ...D.api, ...D.belt, ...D.redis, ...D.pg, ...D.s3, ...D.names, [118 - 69, 0, 436 + 39], [790 + 69, 0, 475]];
  for (const [name, outs] of [['cache (scenes 20-21, no CDN yet)', [D.phone, D.w1, D.w2]], ['cache23 (the CDN stands in front)', [D.phone, D.w1, D.w2, D.cdn]]]) {
    const b = fit([0, 40, 0, 0, 38, 0, 20], [[440, 640, 5], [120, 320, 10], [1800, 2300, 10]], whole, outs);
    console.log(name, '→ orbit', JSON.stringify(b.o), 'margin', b.m.toFixed(4), '(half-frame units; ×960 px at 1920 wide =', Math.round(b.m * 960), 'px)');
  }
}
