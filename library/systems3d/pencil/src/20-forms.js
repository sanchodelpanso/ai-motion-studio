// ── forms: the toy shapes everything is built from, in pencil ──
// Every form stands on y = 0 (its foot), centred in x and z, and is a group: its mesh is userData.body, so a hop or a
// squash moves the group from the foot. o.fill: a role or colour ('rest'); o.wash: what a wash turns it to ('hero',
// none for the hero itself), o.k how far (0…1, DS.wash moves it); o.seed: its strokes; o.smudge: the hatched shadow
// under it (true; false for none; {a, spread}).

const __form = (mesh, h, o) => {
  const g = new THREE.Group();
  mesh.position.y = h; g.add(mesh); g.userData.body = mesh;
  g.position.y = o.y ?? 0;
  if (o.smudge !== false) DS.smudge(g, typeof o.smudge === 'object' ? o.smudge : {});
  return g;
};
const __fillOf = (o, size) => {
  const fill = DS.fill(o.fill), hero = DS.fill('hero');
  const wash = o.wash === false ? null : o.wash ? DS.fill(o.wash) : fill === hero ? null : hero;
  return { fill, wash, k: o.k ?? 0, seed: o.seed ?? DS.seedOf(...size) };
};

// DS.block(w, h, d, o): a rounded box; o.r its corners (a step 's' | 'm' | 'l', units, or by its size)
DS.block = (w, h, d, o = {}) => { __need('block'); return __form(pencilBox(w, h, d, DS.radius(o.r, w, h, d), __fillOf(o, [w, h, d])), h / 2, o); };
// DS.slab(w, d, h = 12, o): a thin box lying on the ground (a tray's floor, a layer)
DS.slab = (w, d, h = 12, o = {}) => DS.block(w, h, d, { r: 's', ...o });
// DS.plate(w, h, d = card depth, o): a thin box standing up, facing the camera (a card, a screen, a sign)
DS.plate = (w, h, d = T.form.card[2], o = {}) => DS.block(w, h, d, { r: 's', ...o });
// DS.cyl(r, h, o): a drum standing on its foot (a coin on edge is DS.cyl turned)
DS.cyl = (r, h, o = {}) => { __need('cyl'); return __form(pencilCyl(r, h, __fillOf(o, [r, h])), h / 2, o); };
// DS.pill(r, len, o): a capsule lying along x (a token, a button)
DS.pill = (r, len, o = {}) => { __need('pill'); return __form(pencilPill(r, len, __fillOf(o, [r, len])), r, o); };
// DS.tube(points, o): a pipe through points ([x, y, z] in its group's space), o.r its radius (6); no smudge
DS.tube = (points, o = {}) => {
  __need('tube');
  const g = new THREE.Group(), m = pencilTube(points, o.r ?? 6, __fillOf(o, [points.length, o.r ?? 6]));
  g.add(m); g.userData.body = m;
  return g;
};

// DS.many(unit, n, place, o): one unit ({w, h, d, r}) drawn n times as instances, for crowds and grids; place(i) →
// {x, y, z, k (its wash), seed}. Each unit has its own outline and smudge. g.userData.set(i, unit) moves one.
DS.many = (unit, n, place, o = {}) => {
  __need('many');
  const { w, h, d } = unit, f = __fillOf(o, [w, h, d]), at = [];
  const mesh = pencilMany(pencilBoxGeo(w, h, d, DS.radius(unit.r, w, h, d)), n, { ...f, place: (i) => { const u = place(i); at[i] = u; return { ...u, y: (u.y ?? 0) + h / 2 }; } });
  const g = new THREE.Group(); g.add(mesh); g.userData.body = mesh;
  let smudges = null;
  if (o.smudge !== false) {
    smudges = pencilMark('under', (c, m) => {
      m.state.units.forEach((u, i) => {
        const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => m.at([u[0] + a * w / 2, 0, u[2] + b * d / 2]));
        const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys), sw = bw * 1.15;
        const a = Math.max(0, 1 - u[1] / T.lift.reach);
        if (a > 0.01) KIT2D.smudge(c, (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2 + 2, sw, { h: Math.max(5, sw * 0.05, bh * 0.55), a, seed: 17 + i });
      });
    }, { units: at.map(u => [u.x ?? 0, u.y ?? 0, u.z ?? 0]) });
    g.add(smudges);
  }
  g.userData.set = (i, u) => {
    at[i] = { ...at[i], ...u }; mesh.userData.setUnit(i, { ...at[i], y: (at[i].y ?? 0) + h / 2 });
    if (smudges) smudges.userData.pencilMark.state = { units: at.map(v => [v.x ?? 0, v.y ?? 0, v.z ?? 0]) };
  };
  return g;
};

// DS.bars(heights, copies, o): columns of several heights (a row of values), each height drawn `copies` times as
// instances (one per row that shows it): w × d footprint (o.w, o.d), heights[i] tall. g.userData.set(i, j, u) puts
// copy j of height i at {x, y, z} with its wash k (0…1) and seed; o.hide: where an unused copy waits (below the paper).
// No smudge per bar: a row draws its own (a bar moves every tick, and its smudge would redraw the paper each time).
DS.bars = (heights, copies, o = {}) => {
  __need('bars');
  const w = o.w ?? 12, d = o.d ?? 12, f = __fillOf(o, [w, Math.max(...heights), d]), g = new THREE.Group(), meshes = [];
  heights.forEach((h, i) => {
    const m = pencilMany(pencilBoxGeo(w, h, d, DS.radius(o.r, w, h, d)), copies, { ...f, place: (j) => ({ x: 0, y: -10000, z: 0, seed: (o.seed ?? 1) * 31 + i * 7.3 + j * 3.1 }) });
    m.frustumCulled = false; m.userData.h = h; meshes.push(m); g.add(m);
  });
  g.userData.body = meshes[0];
  g.userData.set = (i, j, u) => { const m = meshes[i]; m.userData.setUnit(j, { ...u, y: (u.y ?? 0) + m.userData.h / 2, seed: u.seed ?? (o.seed ?? 1) * 31 + i * 7.3 + j * 3.1 }); };
  return g;
};

// ── the ground and what lies on it ──
// DS.ground(o): the one hand-ruled line, at y = 0 from o.x0 to o.x1 (the tokens' span) at depth o.z; o.p rules it on
// (DS.set(g, {p}) moves it); drawn on the paper, at its place in the world
DS.ground = (o = {}) => {
  __need('ground');
  const [x0, x1] = [o.x0 ?? T.space.groundSpan[0], o.x1 ?? T.space.groundSpan[1]], z = o.z ?? 0;
  return pencilMark('under', (c, m) => {
    const [ax, ay] = m.at([x0, 0, z]), [bx, by] = m.at([x1, 0, z]);
    KIT2D.pline(c, ax, ay, bx, by, m.state.p, { lw: T.line.ground, seed: o.seed ?? 3, wob: 0.6 });
  }, { p: o.p ?? 1 });
};
// DS.smudge(obj, o): the flat hatched graphite smudge under a thing, made from where it stands (its footprint, seen
// from the camera); fainter as it lifts. o.a its strength, o.spread how much wider than the thing (1.15), o.seed
DS.smudge = (obj, o = {}) => { obj.userData.smudge = { a: o.a ?? 1, spread: o.spread ?? 1.15, seed: o.seed ?? 17, reach: T.lift.reach }; return obj; };
