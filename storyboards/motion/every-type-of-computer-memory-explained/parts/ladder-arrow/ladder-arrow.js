// A long white arrow lying on the paper along the foot of the ladder, pointing down it (-z): a card 3 mm thick, 130 wide,
// params.len long with its point at the far end. Printed on it, reading from the top end toward the point: FAST · TINY
// at the top, SLOW · HUGE at the point; between, BIGGER, CHEAPER and SLOWER, each after a chevron pointing down the
// ladder, shown as they are said (channels b, c, s). grow draws it out from its top end.
const W = 130, T = 3, HEAD = 170, HEADW = 230, PX = 40;

/** Words printed on the arrow's top, reading along -z from u (mm from the top end), centred across it. */
function words(text, len, bold) {
  const tw = textWidth(text, PX, 'bold', 2.4) + 12;
  const m = print(W - 8, tw, (c, w, d) => {
    // reading along -z: the baseline runs up the canvas (toward -z), the letters' tops toward -x
    c.save(); c.translate(w / 2, d); c.rotate(-Math.PI / 2);
    c.fillStyle = bold ? P.ink : 'rgba(34,37,42,.86)'; drawText(c, text, 6, 0, PX, 'bold', { mid: true, track: 2.4 });
    c.restore();
  }, { ppu: 8, y: T + .04, rough: .6 });
  m.material.depthWrite = false; m.renderOrder = 3;
  return { m, len: tw };
}
function chevron() {
  const m = print(W - 40, 54, (c, w, d) => {
    c.strokeStyle = P.coral; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(8, d - 8); c.lineTo(w / 2, 8); c.lineTo(w - 8, d - 8); c.stroke();
  }, { ppu: 8, y: T + .04, rough: .5 });
  m.material.depthWrite = false; m.renderOrder = 3;
  return m;
}

function build(p) {
  const o = new THREE.Group(), len = p.len || 1600, arrow = named(new THREE.Group(), 'arrow'); o.add(arrow);
  // the card: shaft and point as one outline in (x, -z), the top end at z = 0
  const S = new THREE.Shape(), L = len - HEAD;
  S.moveTo(-W / 2, 0); S.lineTo(W / 2, 0); S.lineTo(W / 2, L); S.lineTo(HEADW / 2, L); S.lineTo(0, len); S.lineTo(-HEADW / 2, L); S.lineTo(-W / 2, L); S.lineTo(-W / 2, 0);
  arrow.add(named(extrude(S, T, mat(P.card, { rough: .6 }), .6), 'arrow-card'));
  const put = (m, u) => { m.position.z = -u; arrow.add(m); return m; };
  const top = words('FAST · TINY', len, true), end = words('SLOW · HUGE', len, true);
  put(top.m, 30 + top.len / 2); put(end.m, L - 30 - end.len / 2);
  const mids = ['BIGGER', 'CHEAPER', 'SLOWER'].map((t, i) => {
    const g = named(new THREE.Group(), `say-${t.toLowerCase()}`), u = 60 + top.len + (L - 120 - top.len - end.len) * (i + .5) / 3;
    const w = words(t, len, false), ch = chevron();
    w.m.position.z = -(u + 36); ch.position.z = -(u - w.len / 2 + 6); g.add(w.m, ch); arrow.add(g);
    return g;
  });
  o.userData.k = { arrow, mids };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, grow = Math.max(0.0001, Math.min(1, ch.grow ?? 1));
  k.arrow.scale.z = grow;
  [ch.b, ch.c, ch.s].forEach((v, i) => {
    const a = Math.max(0, Math.min(1, v || 0)), g = k.mids[i];
    g.visible = a > .01;
    g.traverse(m => { if (m.isMesh) m.material.opacity = a; });
  });
}
