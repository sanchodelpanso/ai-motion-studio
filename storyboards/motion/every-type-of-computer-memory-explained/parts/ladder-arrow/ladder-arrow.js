// A long white arrow lying on the paper along the foot of the ladder, pointing down it (-z): a card 3 mm thick, 130 wide,
// params.len long with its point at the far end. Printed on it, reading from the top end toward the point: FAST · TINY
// at the top, SLOW · HUGE at the point; between, BIGGER, CHEAPER and SLOWER, each after a chevron pointing down the
// ladder, shown as they are said (channels b, c, s). grow draws it out flat on the paper from its top end, at full
// size, its point leading, each word showing as the point passes it. It neither casts nor takes shadows: one evenly lit
// pale strip in every frame (lying at the edge of the shadow's reach it flickered between lit and a striped grey).
const W = 130, T = 3, HEAD = 170, HEADW = 230, PX = 40, CARD_LIT = '#ece4d4';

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

/** The card's outline in (x, -z) drawn out to length cur: shaft and point; shorter than the point, the point alone, smaller. */
function outline(cur) {
  const S = new THREE.Shape();
  if (cur >= HEAD) { const L = cur - HEAD; S.moveTo(-W / 2, 0); S.lineTo(W / 2, 0); S.lineTo(W / 2, L); S.lineTo(HEADW / 2, L); S.lineTo(0, cur); S.lineTo(-HEADW / 2, L); S.lineTo(-W / 2, L); S.lineTo(-W / 2, 0); }
  else { const k = cur / HEAD; S.moveTo(-HEADW / 2 * k, 0); S.lineTo(HEADW / 2 * k, 0); S.lineTo(0, cur); S.lineTo(-HEADW / 2 * k, 0); }
  return S;
}
const flat = (g) => g.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });

function build(p) {
  const o = new THREE.Group(), len = p.len || 1600, arrow = named(new THREE.Group(), 'arrow'); o.add(arrow);
  // the card is drawn unlit in the pale it shows in the light: the look's wide shadow shades every lit material, and at
  // the edge of its reach it striped the arrow grey in some frames and not in others
  const L = len - HEAD, cardM = new THREE.MeshBasicMaterial({ color: CARD_LIT });
  const card = named(extrude(outline(len), T, cardM, .6), 'arrow-card'); arrow.add(card);
  const put = (m, u) => { m.position.z = -u; arrow.add(m); return m; };
  const top = words('FAST · TINY', len, true), end = words('SLOW · HUGE', len, true);
  put(top.m, 30 + top.len / 2); put(end.m, L - 30 - end.len / 2);
  // where each printed thing ends along the arrow: it shows once the point has passed it
  const ends = [[top.m, 30 + top.len + 20], [end.m, L - 30 + 20]];
  const mids = ['BIGGER', 'CHEAPER', 'SLOWER'].map((t, i) => {
    const g = named(new THREE.Group(), `say-${t.toLowerCase()}`), u = 60 + top.len + (L - 120 - top.len - end.len) * (i + .5) / 3;
    const w = words(t, len, false), ch = chevron();
    w.m.position.z = -(u + 36); ch.position.z = -(u - w.len / 2 + 6); g.add(w.m, ch); arrow.add(g);
    g.userData.end = u + 36 + w.len / 2 + 20;
    return g;
  });
  flat(o);
  o.userData.k = { arrow, mids, card, cardM, len, ends, cur: len };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, grow = Math.max(0, Math.min(1, ch.grow ?? 1));
  // not drawn at all before it grows
  k.arrow.visible = grow > .002;
  // drawn out at full size: the card's outline rebuilt to the length reached (never squashed)
  const cur = Math.max(6, Math.round(grow * k.len));
  if (cur !== k.cur) {
    const fresh = named(extrude(outline(cur), T, k.cardM, Math.min(.6, cur / 40)), 'arrow-card'); flat(fresh);
    k.arrow.remove(k.card); k.card.geometry.dispose(); k.arrow.add(fresh); k.card = fresh; k.cur = cur;
  }
  const shown = (end) => Math.max(0, Math.min(1, (cur - end) / 90));
  for (const [m, end] of k.ends) { const a = shown(end); m.visible = a > .01; m.material.opacity = a; }
  [ch.b, ch.c, ch.s].forEach((v, i) => {
    const g = k.mids[i], a = Math.max(0, Math.min(1, v || 0)) * shown(g.userData.end);
    g.visible = a > .01;
    g.traverse(m => { if (m.isMesh) m.material.opacity = a; });
  });
}
