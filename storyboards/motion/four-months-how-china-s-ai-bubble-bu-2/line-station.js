// A station of the production line, 44 × 50 on the board. Missing: an empty gap outlined in crimson cut-paper strip,
// drawn round clockwise from the front-left corner, with its name in charcoal letter tiles on low white card strips
// just inside the front edge (a long name wraps onto a second row behind). Present: a kraft cardboard arch with a
// print head running on its rails.
function build(p) {
  const g = new THREE.Group(), W = 44, D = 50, SW = 2.4, ST = .6, missing = String(p.missing ?? 'yes') !== 'no';
  const u = { missing, strips: [], tiles: [], tileRot: [], bases: [], arch: null, head: null, total: 0 };
  const seed = [...String(p.text || 'X')].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7);
  const r = rng(seed);

  if (missing) {
    const hx = W / 2 - SW / 2, hz = D / 2 - SW / 2;
    const segs = [
      { x: -hx, z: D / 2, turn: Math.PI / 2, len: D },
      { x: -W / 2, z: -hz, turn: 0, len: W },
      { x: hx, z: -D / 2, turn: -Math.PI / 2, len: D },
      { x: W / 2, z: hz, turn: Math.PI, len: W },
    ];
    const top = mat(P.fail), deep = mat(P.failDeep);
    let start = 0;
    segs.forEach((s, i) => {
      const geo = new THREE.BoxGeometry(1, ST, SW); geo.translate(.5, ST / 2, 0);
      const m = new THREE.Mesh(geo, [deep, deep, top, top, deep, deep]);
      m.position.set(s.x, i * .04, s.z);
      m.rotation.y = s.turn + (r() - .5) * .008;
      g.add(m);
      u.strips.push({ m, start, len: s.len });
      start += s.len;
    });
    u.total = start;
  } else {
    const arch = new THREE.Group();
    const legL = kraft(7, 30, D), legR = kraft(7, 30, D);
    legL.position.x = -W / 2 + 3.5; legR.position.x = W / 2 - 3.5;
    const span = kraft(W, 8, D); span.position.y = 30;
    arch.add(legL, legR, span);
    const lab = card(W - 6, 5, .4, P.card); lab.position.set(0, 31.5, D / 2 - .3); arch.add(lab);
    const lid = box(W - 2, .5, D - 2, P.card, P.dim); lid.position.y = 38; arch.add(lid);
    for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
      const v = box(4, .8, .3, P.charcoal, P.muted); v.position.set(sx * (W / 2 - 3.5), 18 + i * 2.4, D / 2 - .1); arch.add(v);
    }
    for (const z of [-10, 10]) { const rl = box(W - 14, 1, 1.2, P.steel, P.grey); rl.position.set(0, 28.4, z); arch.add(rl); }
    const head = new THREE.Group();
    const hb = box(9, 5, 26, P.charcoal, P.muted); hb.position.y = 23.5; head.add(hb);
    const nz = cyl(1.2, 3, P.grey, 10); nz.position.y = 20.5; head.add(nz);
    arch.add(head);
    g.add(arch);
    u.arch = arch; u.head = head;
  }

  // the name: charcoal letter tiles on low white card strips, inside the gap at its front edge
  const text = String(p.text || '').trim();
  if (text) {
    const avail = W - 2 * SW - 3, per = .78;
    const maxChars = Math.max(1, Math.floor(avail / (5 * per)));
    const words = text.split(/\s+/), lines = [];
    words.forEach(w => {
      const last = lines[lines.length - 1];
      if (last !== undefined && (last + ' ' + w).length <= maxChars) lines[lines.length - 1] = last + ' ' + w;
      else lines.push(w);
    });
    const longest = Math.max(...lines.map(l => l.length));
    const size = Math.min(5, avail / (longest * per));
    const BD = 4.6, BT = .8, gap = 1.4, frontZ = D / 2 - SW - .8 - BD / 2;
    lines.forEach((line, li) => {
      const z = frontZ - (lines.length - 1 - li) * (BD + gap);
      const wd = word(line, size, { ink: P.charcoal, paper: P.card, seed: (seed & 255) + 3 + li * 17 });
      const BW = Math.min(W - 2 * SW - 1, wd.width + 2);
      const anchor = new THREE.Group(); anchor.position.set(-BW / 2, 0, z - BD / 2);
      const strip = cardFlat(BW, BD, BT, P.card, { torn: .25, seed: (seed & 1023) + li });
      strip.position.x = BW / 2; anchor.add(strip);
      g.add(anchor);
      wd.group.position.set(0, BT, z);
      g.add(wd.group);
      u.bases.push(anchor);
      wd.tiles.forEach(t => { u.tiles.push(t); u.tileRot.push(t.rotation.z); });
    });
    u.tremble = Math.floor(r() * u.tiles.length);
  }

  g.userData = u;
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData, k = Math.max(0, Math.min(1, ch.in ?? 1));
  const k1 = Math.min(1, k / .6), k2 = Math.max(0, Math.min(1, (k - .6) / .4));
  const t = (x && x.t) || 0;

  if (u.missing) {
    const d = k1 * u.total;
    u.strips.forEach(s => {
      const f = Math.max(0, Math.min(1, (d - s.start) / s.len));
      s.m.visible = f > .001;
      s.m.scale.x = Math.max(.001, f * s.len);
    });
  } else if (u.arch) {
    rise(u.arch, k1);
    u.head.position.x = Math.sin(t * 1.1) * 9;
  }

  if (u.bases.length) {
    const b = ease(k2 * 4);
    u.bases.forEach(a => { a.visible = b > .001; a.scale.x = Math.max(.001, b); });
    const n = u.tiles.length, s = 3;
    u.tiles.forEach((tile, i) => {
      const ki = k2 * (n + s) / s - i / s - .25;
      const e = ki <= 0 ? 0 : popEase(ki);
      tile.visible = k2 > 0 && e > .001;
      tile.scale.y = Math.max(.001, e);
      tile.rotation.x = (k >= 1 && i === u.tremble) ? Math.sin(t * 2.3) * .04 : 0;
      tile.rotation.z = u.tileRot[i];
    });
  }
}
