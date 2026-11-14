// The processor (the creator's reference, 120 mm square): a satin charcoal tray, its rim notched at the sides, holding a
// cobalt circuit board printed with fine traces; gold contact fingers in groups along each edge, each wired in by a thin
// gold trace; four raised cobalt cores, each on its dark pad, round a small black chip in the middle; small black parts
// and tiny passives between. A coral pulse of light crosses the cores once per beat (channel beat counts them: driven
// fast it is a flicker, at one a second it crosses and stops). Parts are named for the Blender round trip (pulse,
// pulse-trail-1/2 move); pale turns it to an unlit model.
const FW = 120, RIM = 7, RIM_H = 5.2, BASE = 2.2, PCB_T = 1.6, PCB_Y = BASE, TOP = PCB_Y + PCB_T;
const CORE = 24, CORE_H = 3.4, PAD = 27, PAD_H = 1.1, CC = 18;   // the cores: size, height, their pads, centres at ±CC
const RUN = .42;   // the part of a beat the pulse spends crossing; the rest it is gone
const BOARD = '#2b50b8', CORE_COL = '#3a60d0';

// the tray's outline with its notches: two on the near and far sides, one in the middle of the left and right
function trayShape() {
  const s = new THREE.Shape(), h = FW / 2, r = 5, nw = 6, nd = 3.4;
  // drawn in (x, -z) as rrect does: start at the far-left corner, going round clockwise as seen from above
  s.moveTo(-h + r, h);
  for (const x of [-h / 2, h / 2]) { s.lineTo(x - nw, h); s.lineTo(x - nw, h - nd); s.lineTo(x + nw, h - nd); s.lineTo(x + nw, h); }
  s.lineTo(h - r, h); s.quadraticCurveTo(h, h, h, h - r);
  s.lineTo(h, nw); s.lineTo(h - nd, nw); s.lineTo(h - nd, -nw); s.lineTo(h, -nw);
  s.lineTo(h, -h + r); s.quadraticCurveTo(h, -h, h - r, -h);
  for (const x of [h / 2, -h / 2]) { s.lineTo(x + nw, -h); s.lineTo(x + nw, -h + nd); s.lineTo(x - nw, -h + nd); s.lineTo(x - nw, -h); }
  s.lineTo(-h + r, -h); s.quadraticCurveTo(-h, -h, -h, -h + r);
  s.lineTo(-h, -nw); s.lineTo(-h + nd, -nw); s.lineTo(-h + nd, nw); s.lineTo(-h, nw);
  s.lineTo(-h, h - r); s.quadraticCurveTo(-h, h, -h + r, h);
  return s;
}

// the fingers: groups along each edge as [x, z, along-x?]; and where each one's trace runs in to
function fingers() {
  const out = [], P2 = 3.1, e = FW / 2 - RIM - 4.5;
  const row = (n, c, fixed, alongX, sign) => { for (let i = 0; i < n; i++) { const u = c + (i - (n - 1) / 2) * P2; out.push(alongX ? { x: u, z: sign * fixed, ax: true, s: sign } : { x: sign * fixed, z: u, ax: false, s: sign }); } };
  row(11, -26, e, true, -1); row(11, 24, e, true, -1);
  row(13, -25, e, true, 1); row(13, 24, e, true, 1);
  row(8, -26, e, false, -1); row(8, 18, e, false, -1);
  row(8, -22, e, false, 1); row(8, 22, e, false, 1);
  return out;
}

function boardPrint(x, w, d) {
  // fine lighter traces and vias in the solder mask, then the gold traces from each finger in toward the cores
  const R = rng(7), cx = w / 2, cz = d / 2;
  traces(x, w, d, 11, 'rgba(160,190,255,.2)');
  x.strokeStyle = 'rgba(170,198,255,.22)'; x.lineWidth = .3;
  for (const r of [42, 46]) { x.beginPath(); x.roundRect(cx - r, cz - r, 2 * r, 2 * r, 6); x.stroke(); }
  x.lineCap = 'round'; x.strokeStyle = 'rgba(214,176,92,.9)'; x.lineWidth = .32;
  for (const f of fingers()) {
    const fx = cx + f.x, fz = cz + f.z, inX = f.ax ? 0 : -f.s, inZ = f.ax ? -f.s : 0;
    const a = [fx + inX * 4, fz + inZ * 4], mid = [fx + inX * (8 + R() * 3), fz + inZ * (8 + R() * 3)];
    const b = [mid[0] + inX * 4 + (f.ax ? (cx - fx) * .12 : 0), mid[1] + inZ * 4 + (f.ax ? 0 : (cz - fz) * .12)];
    x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(mid[0], mid[1]); x.lineTo(b[0], b[1]); x.stroke();
    x.fillStyle = 'rgba(214,176,92,.9)'; x.beginPath(); x.arc(b[0], b[1], .45, 0, 7); x.fill();
  }
}

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'cpu'); o.add(root);
  const char = mat('#2b2c30', { rough: .5, env: .6 });
  // the tray: its notched outline extruded, the board's well cut out of it, and its floor under the board
  const tray = trayShape(), well = new THREE.Path(); rrect(well, -FW / 2 + RIM, -FW / 2 + RIM, FW / 2 - RIM, FW / 2 - RIM, 2.5); tray.holes.push(well);
  root.add(named(extrude(tray, RIM_H, char, .7, { seg: 2, curve: 10 }), 'tray'));
  root.add(named(rbox(FW - 2 * RIM + 1, BASE, FW - 2 * RIM + 1, char, { r: .5 }), 'tray-floor'));
  // the board, its traces printed on it
  const bw = FW - 2 * RIM - .8;
  root.add(named(at(rbox(bw, PCB_T, bw, mat(BOARD, { rough: .42, env: .8 }), { r: .4 }), 0, PCB_Y, 0), 'board'));
  root.add(named(print(bw - .4, bw - .4, boardPrint, { ppu: 14, y: TOP + .015, rough: .4 }), 'board-print'));
  // gold fingers
  const fs = fingers().map(f => f.ax ? [f.x, TOP, f.z, 1.9, .22, 6.5] : [f.x, TOP, f.z, 6.5, .22, 1.9]);
  root.add(named(boxes(fs, GOLD()), 'fingers'));
  // the cores on their pads, the chip in the middle
  const cores = named(new THREE.Group(), 'cores'); root.add(cores);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    cores.add(at(rbox(PAD, PAD_H, PAD, mat('#24262a', { rough: .55 }), { r: .4 }), sx * CC, TOP, sz * CC));
    cores.add(at(rbox(CORE, CORE_H, CORE, mat(CORE_COL, { rough: .34, env: .8 }), { r: .6 }), sx * CC, TOP + PAD_H, sz * CC));
  }
  const cc = named(chip(11, 9, 2.2, { mark: false, col: '#1d1f23' }), 'centre-chip'); cc.position.y = TOP; root.add(cc);
  // small black parts and tiny passives between the cores and the fingers
  const R = rng(5), ics = [];
  for (const [x, z, w, d] of [[0, -18, 5, 3.4], [0, 18, 5, 3.4], [-18, 0, 3.4, 5], [18, 0, 3.4, 5], [-6, -6, 2.4, 1.6], [6, 7, 2.4, 1.6], [-36, 36, 4, 2.6], [36, -36, 4, 2.6], [37, 34, 2.6, 4], [-37, -33, 2.6, 4]]) ics.push([x, TOP, z, w, .9, d]);
  for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, r = 37 + R() * 4; ics.push([Math.cos(a) * r, TOP, Math.sin(a) * r, 1.6, .7, 1]); }
  root.add(named(boxes(ics, mat('#1f2125', { rough: .5 })), 'parts'));
  // (in the strips between the cores and the fingers, never under a core)
  root.add(named(group(passives(12, -40, -42, 40, -34, 9, TOP, .8), passives(12, -40, 34, 40, 42, 10, TOP, .8), passives(9, -42, -30, -34, 30, 11, TOP, .8), passives(9, 34, -30, 42, 30, 12, TOP, .8)), 'passives'));
  // the pulse: a coral bar of light across the cores, two fainter ones behind it
  const glowMat = (k) => new THREE.MeshStandardMaterial({ color: P.coral, emissive: P.coral, emissiveIntensity: 3.2 * k, roughness: .4 });
  const PY = TOP + PAD_H + CORE_H + .15;
  const bar = (name, k) => { const b = named(new THREE.Group(), name); const m = rbox(2.4, .8, CC * 2 + CORE, glowMat(k), { r: .35 }); m.castShadow = false; b.add(m); b.position.y = PY; root.add(b); return b; };
  o.userData.pulse = [bar('pulse', 1), bar('pulse-trail-1', .55), bar('pulse-trail-2', .25)];
  o.userData.PY = PY;
  return o;
}

function update(o, p, ch) {
  const b = Math.max(0, ch.beat || 0), f = b - Math.floor(b), x0 = -CC - CORE / 2 + 1.5, x1 = CC + CORE / 2 - 1.5;
  o.userData.pulse.forEach((m, i) => {
    const g = f - i * .045, cross = Math.max(0, Math.min(1, g / RUN));
    const s = g > 0 && g < RUN ? Math.pow(Math.sin(Math.PI * cross), .6) * (1 - i * .25) : 0;
    m.position.set(x0 + (x1 - x0) * eio(cross), o.userData.PY, 0);
    m.scale.set(Math.max(.001, s), Math.max(.001, s), 1);
  });
  paleTo(o, ch.pale || 0);
}
