// The review take objects@sheet: every object of the v2 board laid out on the paper as the creator's object sheets
// lay them (3 × 3, seen isometric from the front right, a header card and a PART tag over them), one sheet a second:
// t 0 sheet 01, t 1 sheet 02, t 2 sheet 03, t 3 the scene pictures' things, t 4 the roadmap field. Not played on any
// scene: drawn to compare with the sheets, and so the Objects tab can show each one in place.
const S2 = Math.SQRT1_2, RIGHT = [S2, -S2], DOWN = [S2, S2];
// a sheet's view: W mm across (the sheets' zoom: their 1376 px are W mm); columns CELL apart on the screen, rows ROW
// apart along the paper toward the viewer (measured off the sheets: names 430 px apart across, 210 px down)
const W = 2200, K = W / 1376, CELL = 430 * K, ROW = 212 * K / .57735, GAP = 5000, PITCH = 35.264, ORTHO = W * 9 / 16;
export const centre = (s) => [s * GAP, 0];
// sheets with a camera of their own: 4, the roadmap picture, seen straight on from high above its front, in perspective
// (its pieces placed in world mm from the middle: dx, dz)
const CAMS = { 4: (x, z) => [x, 0, z + 10, 0, 57, 2200, 20, 0] };
// the middle row's pieces stand 58 px below the frame's middle (the header takes the top); names 105 mm under a row
const ROW1 = 58 * K / .57735, NAME = 105 / .57735 / ROW, SHIFT = { 3: 60 };
export function placeOf(s, r, c) {
  const [cx, cz] = centre(s), dc = (c - 1) * CELL, dr = (r - 1) * ROW + ROW1 + (SHIFT[s] ?? 0);
  return [cx + RIGHT[0] * dc + DOWN[0] * dr, cz + RIGHT[1] * dc + DOWN[1] * dr];
}
// a point of the sheets' pictures (px of 1376 × 768) on the paper of sheet s
export function refAt(s, px, py) {
  const [cx, cz] = centre(s), right = (px - 688) * K, down = (py - 384) * K / .57735;
  return [cx + RIGHT[0] * right + DOWN[0] * down, cz + RIGHT[1] * right + DOWN[1] * down];
}
// each sheet's header: its title card at the top left, its PART tag at the top right (both facing the camera)
const HEADS = {
  0: ['OBJECT SHEET 01 · CORE APP, SECURITY & DATA', 'PART 1 OF 3'],
  1: ['OBJECT SHEET 02 · ASYNC, CACHE & AI SEARCH', 'PART 2 OF 3'],
  2: ['OBJECT SHEET 03 · DEVOPS, CI/CD & OBSERVABILITY', 'PART 3 OF 3'],
};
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
        const [lx, lz] = placeOf(s, r + NAME, c);
        inst.push({ id: `name-${id}`, type: 'label', about: `the name under ${name}`, params: { text: name, px: 28, stand: true, tilt: PITCH }, at: { x: lx, y: 0, z: lz, a: 1, rot: Math.PI / 4, rx: 0, rz: 0, sc: 1 } });
      }
    }
  }
  for (const s of sheets) {
    if (!HEADS[s] || CAMS[s]) continue;
    const [title, tag] = HEADS[s], [tx, tz] = refAt(s, 55, 110), [px2, pz2] = refAt(s, 1232, 101);
    if (TYPES.title) inst.push({ id: `head-${s}`, type: 'title', about: 'the sheet\'s header', params: { title, sub: '', px: 40, face: 'strong', anchor: 'left', tilt: PITCH }, at: { x: tx, y: 0, z: tz, a: 1, rot: Math.PI / 4, rx: 0, rz: 0, sc: 1 } });
    if (TYPES.pill) inst.push({ id: `tag-${s}`, type: 'pill', about: 'the sheet\'s PART tag', params: { text: tag, px: 27, face: 'label', stand: true, tilt: PITCH }, at: { x: px2, y: 0, z: pz2, a: 1, rot: Math.PI / 4, rx: 0, rz: 0, sc: 1 } });
  }
  const n = Math.max(...sheets) + 1, orbit = (s) => { const [x, z] = centre(s); return CAMS[s] ? CAMS[s](x, z) : [x, 0, z, 45, PITCH, 4000, 20, ORTHO]; };
  // keys at fractions of the clip: each sheet held for its second, then a cut to the next
  const keys = []; for (let s = 0; s < n; s++) { keys.push([s / n, orbit(s)]); keys.push([(s + .995) / n, orbit(s)]); }
  inst.unshift({ id: 'camera', type: 'camera', about: 'Isometric, one sheet a second.', params: { orbit: orbit(0) }, at: { x: 0, y: 0, z: 0, a: 1 } });
  clips.push({ id: 'camera-orbit', target: 'camera', verb: 'keys', channel: 'orbit', keys, start: { at: 0 }, length: n, by: 'hand', moment: 'at-0' });
  return { scene: 'roadmap-wall', length: n, dim: '3d', transition: { kind: 'cut', length: 0 }, instances: inst, clips };
}
