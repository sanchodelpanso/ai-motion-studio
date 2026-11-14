// One moment of a processor's life as a strip lying on the paper (150 × 34 mm white card): a groove filled by a thin
// coral sliver (working) and then a long warm-grey stretch (waiting), each named in print under it as it fills.
// Channels: work and wait fill them (0 → 1); the node's opacity draws the card in. Parts named for the Blender round trip.
const W = 150, D = 34, T = 3, GW = 136, GD = 9, WORK = 5, GZ = -6;

function build(p) {
  const o = new THREE.Group(), root = named(new THREE.Group(), 'strip'); o.add(root);
  root.add(named(rbox(W, T, D, mat(P.card, { rough: .6 }), { r: 1.2 }), 'card'));
  root.add(named(at(rbox(GW + 2, .5, GD + 2, mat(P.paperLo, { rough: .8 }), { r: .6 }), 0, T - .3, GZ), 'groove'));
  const x0 = -GW / 2;
  const bar = (name, len, col) => { const g = named(new THREE.Group(), name); g.position.set(x0, T, GZ); const m = rbox(len, 1.6, GD, mat(col, { rough: .45 }), { r: .5 }); m.position.x = len / 2; g.add(m); root.add(g); return g; };
  const work = bar('working', WORK, P.coral), wait = bar('waiting', GW - WORK - 1, '#bdb5a3');
  wait.position.x = x0 + WORK + 1;
  const word = (name, text, col, x, align) => {
    const g = named(new THREE.Group(), name); g.position.set(x, T + .02, GZ + 12); root.add(g);
    const m = print(60, 10, (c, w, d) => { c.fillStyle = col; font(c, 700, 7, 'semi-condensed', 1.1); c.textAlign = align; c.textBaseline = 'middle'; c.fillText(text, align === 'left' ? 1 : w / 2, d / 2); }, { ppu: 24, y: 0, rough: .6 });
    m.position.x = align === 'left' ? 30 : 0; g.add(m); return g;
  };
  const lw = word('label-working', 'WORKING', P.coral, x0 - 1, 'left'), lt = word('label-waiting', 'WAITING', P.ink, x0 + WORK + 1 + (GW - WORK) / 2, 'center');
  o.userData.k = { work, wait, lw, lt };
  return o;
}

function update(o, p, ch) {
  const { work, wait, lw, lt } = o.userData.k, a = Math.max(0, Math.min(1, ch.work ?? 1)), b = Math.max(0, Math.min(1, ch.wait ?? 1));
  work.scale.set(Math.max(.001, a), 1, 1); wait.scale.set(Math.max(.001, b), 1, 1);
  const pop = (g, k) => { const s = Math.max(.001, ease(Math.min(1, k * 2.5))); g.scale.setScalar(s); };
  pop(lw, a); pop(lt, b);
}
