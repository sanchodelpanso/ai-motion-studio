// The review take objects@sheet: every object of the v2 board laid out on the paper as the creator's object sheets
// lay them (3 × 3, seen isometric from the front right), one sheet a second: t 0 sheet 01, t 1 sheet 02, t 2 sheet 03,
// t 3 the scene pictures' things. Not played on any scene: drawn to compare with the sheets, and so the Objects tab
// can show each one in place.
const S2 = Math.SQRT1_2, RIGHT = [S2, -S2], DOWN = [S2, S2];
// a sheet's view: W mm across; columns CELL apart on the screen, rows ROW apart along the paper toward the viewer
const W = 1800, CELL = 520, ROW = 470, GAP = 5000, PITCH = 35.264, ORTHO = W * 9 / 16;
export const centre = (s) => [s * GAP, 0];
// sheets with a camera of their own: 4, the roadmap picture, seen from high above the front
const CAMS = { 4: (x, z) => [x - 28, 0, z - 28, 45, 68, 4000, 20, 1300] };
// a sheet's rows pushed down the paper (its tall pieces in the top row stay in the frame)
const SHIFT = { 3: 120 };
export function placeOf(s, r, c) {
  const [cx, cz] = centre(s), dc = (c - 1) * CELL, dr = (r - 1) * ROW + 40 + (SHIFT[s] ?? 0);
  return [cx + RIGHT[0] * dc + DOWN[0] * dr, cz + RIGHT[1] * dc + DOWN[1] * dr];
}
export function sheet(TYPES) {
  const inst = [], clips = [], sheets = new Set();
  for (const [type, def] of Object.entries(TYPES)) {
    for (const on of (def.on && Array.isArray(def.on[0]) ? def.on : def.on ? [def.on] : [])) {
      const [s, r, c, params = {}, name, at = {}] = on; sheets.add(s);
      // sx, sy: mm across the screen and down it (toward the viewer) from the cell's middle
      // (a sheet seen from its own camera, CAMS, lays its things out from its middle in world mm: dx, dz)
      const [x0, z0] = CAMS[s] ? centre(s) : placeOf(s, r, c), x = x0 + RIGHT[0] * (at.sx ?? 0) + DOWN[0] * (at.sy ?? 0), z = z0 + RIGHT[1] * (at.sx ?? 0) + DOWN[1] * (at.sy ?? 0), id = `${type}-${s}${r}${c}${at.id ?? ''}`;
      inst.push({ id, type, about: name ?? type, params, at: { x: x + (at.dx ?? 0), y: at.y ?? 0, z: z + (at.dz ?? 0), a: 1, rot: at.rot ?? 0, rx: at.rx ?? 0, rz: at.rz ?? 0, sc: at.sc ?? 1 } });
      if (name && TYPES.label && !CAMS[s]) {
        const [lx, lz] = placeOf(s, r + .4, c);
        inst.push({ id: `name-${id}`, type: 'label', about: `the name under ${name}`, params: { text: name, px: 23, stand: true, tilt: PITCH }, at: { x: lx, y: 0, z: lz, a: 1, rot: Math.PI / 4, rx: 0, rz: 0, sc: 1 } });
      }
    }
  }
  const n = Math.max(...sheets) + 1, orbit = (s) => { const [x, z] = centre(s); return CAMS[s] ? CAMS[s](x, z) : [x, 0, z, 45, PITCH, 4000, 20, ORTHO]; };
  // keys at fractions of the clip: each sheet held for its second, then a cut to the next
  const keys = []; for (let s = 0; s < n; s++) { keys.push([s / n, orbit(s)]); keys.push([(s + .995) / n, orbit(s)]); }
  inst.unshift({ id: 'camera', type: 'camera', about: 'Isometric, one sheet a second.', params: { orbit: orbit(0) }, at: { x: 0, y: 0, z: 0, a: 1 } });
  clips.push({ id: 'camera-orbit', target: 'camera', verb: 'keys', channel: 'orbit', keys, start: { at: 0 }, length: n, by: 'hand', moment: 'at-0' });
  return { scene: 'roadmap-wall', length: n, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: inst, clips };
}
