// The room itself: chevron oak floor, limewashed walls 20 cm thick, a soft white ceiling with recessed downlights and a
// bulkhead along the window walls where curtains hang, tall black-framed glass doors cut into the walls (wide ones as
// two sliding panels), and the sunlit garden outside them. Its interior runs x −w/2..w/2, z −d/2..d/2, floor at y = 0.
// params: w, d, h (cm); windows "wall:centre:width|…" (wall back, right, left or front; centre along the wall, in the
// world's x for back and front, its z for left and right); wh, how tall the openings are; front 0 leaves the front
// wall out. in (rest 1) shows it.
function build(p) {
  const w = +p.w || 900, d = +p.d || 660, h = +p.h || 280, T = 20, wh = Math.min(h - 20, +p.wh || 245), g = new THREE.Group();
  const spec = String(p.windows ?? 'back:150:300|right:-200:120').split('|').map(s => s.split(':')).filter(s => s.length === 3)
    .map(([wall, c, ow]) => ({ wall, c: +c, ow: +ow }));
  // a wall along its own x, its inside face at z = 0 and its outside toward −z, with openings cut floor to wh
  const wall = (len, openings) => {
    const grp = new THREE.Group(), cuts = openings.map(o => [o.c - o.ow / 2, o.c + o.ow / 2]).sort((a, b) => a[0] - b[0]);
    let x = -len / 2 - T;
    for (const [a, b] of [...cuts, [len / 2 + T, len / 2 + T]]) {
      if (a > x + .5) { const m = box(a - x, h, T, plasterMat()); m.position.set((a + x) / 2, 0, -T / 2); grp.add(m); }
      if (b > a) { const l = box(b - a, h - wh, T, plasterMat()); l.position.set((a + b) / 2, wh, -T / 2); grp.add(l); }
      x = Math.max(x, b);
    }
    for (const o of openings) grp.add(frame(o.c, o.ow));
    return grp;
  };
  // a black steel frame in an opening, glazed, a second panel and a handle when it is wide
  const frame = (c, ow) => {
    const f = new THREE.Group(), ft = 5, fd = 7, z = -T / 2;
    const part = (ww, hh, x, y) => { const m = box(ww, hh, fd, steel); m.position.set(x, y, z); f.add(m); };
    part(ft, wh, c - ow / 2 + ft / 2, 0); part(ft, wh, c + ow / 2 - ft / 2, 0); part(ow, ft, c, wh - ft); part(ow, 3, c, 0);
    const panes = ow > 160 ? 2 : 1, pw = (ow - ft * (panes + 1)) / panes;
    for (let i = 0; i < panes; i++) {
      const px = c - ow / 2 + ft + pw / 2 + i * (pw + ft);
      const glass = box(pw, wh - ft - 3, .6, glassMat()); glass.position.set(px, 3, z); glass.userData.flat = true; f.add(glass);
      if (i < panes - 1) part(ft * 1.2, wh, px + pw / 2 + ft / 2, 0);
    }
    const handle = rod([[0, 0, 0], [0, 22, 0]], 1, steel); handle.position.set(panes > 1 ? c + 4 : c + ow / 2 - ft - 5, 96, z + fd / 2 + 2.5); f.add(handle);
    return f;
  };
  // where each wall stands and how its own x runs in the world
  const walls = {
    back: { at: [0, 0, -d / 2], turn: 0, len: w, along: c => c },
    front: { at: [0, 0, d / 2], turn: Math.PI, len: w, along: c => -c },
    right: { at: [w / 2, 0, 0], turn: -Math.PI / 2, len: d, along: c => c },
    left: { at: [-w / 2, 0, 0], turn: Math.PI / 2, len: d, along: c => -c },
  };
  for (const [name, s] of Object.entries(walls)) {
    if (name === 'front' && (p.front === 0 || p.front === '0')) continue;
    const mine = spec.filter(o => o.wall === name).map(o => ({ c: s.along(o.c), ow: o.ow }));
    const m = wall(s.len, mine); m.position.set(...s.at); m.rotation.y = s.turn; g.add(m);
    // the garden outside a wall with windows, far enough out to sit out of focus
    if (mine.length) { const gd = garden(s.len * 2.4, 620); gd.position.set(0, -60, -320); const holder = new THREE.Group(); holder.add(gd); holder.position.set(...s.at); holder.rotation.y = s.turn; g.add(holder); }
  }
  // the floor and the ceiling, a little past the walls so no light leaks at the corners
  const floor = box(w + 2 * T, 4, d + 2 * T, floorMat()); floor.position.y = -4; g.add(floor);
  const ceiling = box(w + 2 * T, 6, d + 2 * T, ceilingMat()); ceiling.position.y = h; g.add(ceiling);
  // the bulkhead the curtains hang from, along each wall with windows
  for (const name of new Set(spec.map(o => o.wall))) {
    const s = walls[name]; if (!s) continue;
    const b = box(s.len, 14, 26, ceilingMat()), holder = new THREE.Group(); b.position.set(0, h - 14, 13); holder.add(b);
    holder.position.set(...s.at); holder.rotation.y = s.turn; g.add(holder);
  }
  // recessed downlights: a dark ring and a pale lens, in a loose grid
  for (let x = -w / 2 + 150; x < w / 2 - 60; x += 220) for (let z = -d / 2 + 140; z < d / 2 - 60; z += 200) {
    const ring = cyl(4.5, .6, steel, 24); ring.position.set(x, h - .6, z); g.add(ring);
    const lens = cyl(3, .7, ceramic(P.ceiling), 24); lens.position.set(x, h - .75, z); g.add(lens);
  }
  return g;
}
function update(g, p, ch) {
  g.visible = (ch.in ?? 1) > 0;
}
