// The launch chapter's desk (2026-11-20, the creator's launch pictures, plan docs/ai-app-million-users/plans/
// 04-08-launch-v3.md and its review renders/ai-app/reviews/launch-v3/): one row seen front-on (camera yaw 0 looks toward
// −z; +x is the frame's right, +z toward the viewer), world mm. The phone lies where scene 3 drew it; the three pieces
// stand on 220 mm squares, their names on one line under them with VibeLens. Every scene of the chapter builds on it.
export const ROW = { phone: 0, api: 440, pg: 740, s3: 1040 };
/** (frames) the phone slides 130 mm left while the camera is on the blueprints (scene 4's end, out of the frame), so
 *  scenes 5–7 have room between it and the server; it slides back for scene 8's trio, again out of the frame */
export const PHONE_AWAY = -130;
/** the pieces' z, the squares' size, the names' z */
export const RZ = 55, SQ = 220, LZ = 212;
/** the pieces' names (printed capitals once they are clay) */
export const NAME = { api: 'API SERVER', pg: 'POSTGRESQL', s3: 'OBJECT STORAGE' };
/** where each piece's number sits once it moves beside the name (left of the printed name, measured on frames) */
export const NUMX = { api: 334, pg: 629, s3: 900 };
/** a camera orbit: target, pitch, distance (yaw 0 unless given), lens 20 */
export const C = (x, y, z, pitch, dist, yaw = 0) => [x, y, z, yaw, pitch, dist, 20];
/** the blueprint view (scene 4's end, the creator's picture: the row diagonal, OBJECT STORAGE nearest) */
export const BLUEPRINT = C(835, 0, 112, 46, 1580, 22);
/** the whole row (scene 8: the launch trio) */
export const TRIO = C(522, 40, -70, 38, 2280);
/** scene 8's 90%: the three pieces at the left, the cluster beside the cup (the creator's panel; the phone off the left) */
export const NINETY = C(952, 40, -30, 38, 2400);

/** the take's helpers: a camera key, an ink stroke drawn in, a note written in, a printed name, an eased fade */
export function kit(X) {
  const { node, key } = X;
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  const out = (id, ch, t0, t1, from = 1, to = 0) => { key(id, ch, t0, from); key(id, ch, t1, to, 'eio'); };
  const ink = (id, about, pts, t0, dur, o = {}) => {
    node({ id, type: 'ink', about, at: { x: o.x ?? 0, y: 0, z: o.z ?? 0, rot: o.rot ?? 0 }, params: { pts: pts.map(q => q.map(v => +v.toFixed(1))), w: o.w ?? 2.8, ...(o.col && { col: o.col }), ...(o.dash && { dash: o.dash }), ...(o.head === 0 && { head: 0 }), ...(o.plain && { plain: 1 }), ...(o.y && { y: o.y }) } });
    key(id, 'draw', 0, 0); key(id, 'draw', t0, 0); key(id, 'draw', t0 + dur, 1, o.ease ?? 'eio'); return id;
  };
  const note = (id, about, text, x, z, t0, o = {}) => {
    node({ id, type: 'note', about, at: { x, y: o.y ?? 0, z, rot: o.rot ?? 0 }, params: { text, font: o.font ?? 'pen', px: o.px ?? 40, w: o.w ?? 420, stand: 0, ...(o.slant && { slant: o.slant }), ...(o.col && { col: o.col }), ...(o.hl && { hl: o.hl }), ...(o.under && { under: o.under, nodot: 1 }), ...(o.align && { align: o.align }) } });
    key(id, 'typed', 0, 0); if (t0 !== null) { key(id, 'typed', t0, 0); key(id, 'typed', t0 + (o.dur ?? Math.min(1.1, .05 * text.length + .25)), 1); } return id;
  };
  // a piece's printed name under its square (the creator's launch pictures: clean capitals on the paper)
  const name = (id, about, text, x, t0, o = {}) => note(id, about, text, x, LZ, t0, { font: 'inter', px: o.px ?? 28, w: o.w ?? 420, dur: o.dur ?? .4, ...o });
  // a hand arrow round from a to b, bowed to one side by k (a share of its length)
  const bow = (a, b, k = .25, n = 4) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L; return Array.from({ length: n + 1 }, (_, i) => { const f = i / n, s = Math.sin(Math.PI * f) * k * L; return [a[0] + dx * f + nx * s, a[1] + dz * f + nz * s]; }); };
  // a hop: up and down with a soft landing (a piece counted, a piece that arrives)
  const hop = (id, t0, h = 16, base = 0) => { key(id, 'at.y', t0, base); key(id, 'at.y', t0 + .14, base + h, 'eout'); key(id, 'at.y', t0 + .3, base, 'ein'); key(id, 'at.y', t0 + .37, base + h * .18, 'eout'); key(id, 'at.y', t0 + .45, base, 'ein'); };
  return { cam, out, ink, note, name, bow, hop };
}
