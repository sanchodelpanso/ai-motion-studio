// The kit's price tag (sheets A1, A4, B3): a paper luggage tag (170 × 84 mm) with clipped corners and a coral eyelet at
// its left end, hung on a short string from the top of a slim brass post. Across it, split-flap tiles show the price,
// one character to a tile; over them a line of capitals (MID-2025, TODAY) and a small coral arrow; under them, a smaller
// line (the date). params.readings: [[price, head, sub], …]; params.post the post's height (mm). Channel i picks a
// reading: between whole values the tiles flap over and the lines change halfway. Channel swing: how far the tag is
// swinging (it settles by itself, idle sway from the clock).
const TW = 170, TH = 84, TT = 1.1;
function tagShape() {
  const s = new THREE.Shape(), c = 16, w = TW / 2, h = TH / 2;
  s.moveTo(-w + c, -h); s.lineTo(w - 4, -h); s.quadraticCurveTo(w, -h, w, -h + 4); s.lineTo(w, h - 4); s.quadraticCurveTo(w, h, w - 4, h);
  s.lineTo(-w + c, h); s.lineTo(-w, h - c); s.lineTo(-w, -h + c); s.lineTo(-w + c, -h);
  const hole = new THREE.Path(); hole.absarc(-w + 13, 0, 4.2, 0, Math.PI * 2, true); s.holes.push(hole);
  return s;
}
function build(p) {
  const R = Array.isArray(p.readings) && p.readings.length ? p.readings : [['$108', 'MID-2025', 'AUG 2025'], ['$450', 'TODAY', 'NOV 2026']];
  const o = new THREE.Group(), postH = Number(p.post) || 150;
  // the post: a slim brass rod on a round foot, a small arm at its top the string hangs from
  const post = DS.named(new THREE.Group(), 'tag-post'); o.add(post);
  const foot = DS.cyl(16, 4, 'gold.700'); post.add(foot);
  const rod = DS.cyl(2, postH, 'contact'); post.add(rod);
  const arm = DS.line([0, postH, 0], [22, postH + 4, 0], 3.2, 'contact'); post.add(arm);
  // the tag hangs below the arm's end: a pivot there, the string down to the eyelet
  const pivot = DS.named(new THREE.Group(), 'tag'); pivot.position.set(22, postH + 4, 0); o.add(pivot);
  const holeAt = new THREE.Vector3(-TW / 2 + 13, 0, 0), hang = new THREE.Vector3(TW / 2 - 13 + 12, -38, 0);
  const tag = new THREE.Group(); tag.position.copy(hang); pivot.add(tag);
  const tg = new THREE.ExtrudeGeometry(tagShape(), { depth: TT, bevelEnabled: true, bevelThickness: .25, bevelSize: .25, bevelSegments: 2, curveSegments: 16 });
  tg.translate(0, 0, -TT / 2);
  const body = new THREE.Mesh(tg, DS.mat('tag', { material: 'ceramic' })); body.castShadow = body.receiveShadow = true; tag.add(DS.named(body, 'tag-card'));
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.4, 10, 28), DS.mat('coral.500', { material: 'satin' })); eyelet.position.set(holeAt.x, 0, 0); tag.add(DS.named(eyelet, 'tag-eyelet'));
  // the string: from the arm's end down to the eyelet, a gentle curve
  const a = new THREE.Vector3(0, 0, 0), b = new THREE.Vector3(hang.x + holeAt.x, hang.y + 3, 0);
  const curve = new THREE.CatmullRomCurve3([a, new THREE.Vector3((a.x + b.x) / 2 - 4, (a.y + b.y) / 2 - 3, 2), b]);
  const string = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .55, 6, false), DS.mat('#e8dcc4', { material: 'ceramic' })); pivot.add(DS.named(string, 'tag-string'));
  // the flap tiles: one a character, fitted across the tag right of the eyelet
  const readings = R.map(r => DS.say(r[0]).split(''));
  const flaps = DS.flaps({ readings, h: 34, gap: 1.6, face: 'numeral', size: .64 });
  const room = TW - 52, sc = Math.min(1, room / flaps.userData.ds.w);
  flaps.scale.setScalar(sc); flaps.position.set(-TW / 2 + 28 + room / 2, -14 * sc - 4, TT / 2 + .1); tag.add(DS.named(flaps, 'tag-flaps'));
  // the head over the tiles (with the coral arrow), the small line under them
  const lines = DS.printFront(TW - 34, TH - 6, (c, cw, chh, s) => {
    DS.text(c, String(s.h || ''), 4, 13, 9, { face: 'strong', col: 'ink', track: .06 });
    if (s.h) { c.strokeStyle = DS.color('coral.500'); c.fillStyle = DS.color('coral.500'); c.lineWidth = 1.6; const x0 = 4 + DS.textWidth(String(s.h), 9, { face: 'strong', track: .06 }) + 6, y = 8.5; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 26, y); c.stroke(); c.beginPath(); c.moveTo(x0 + 30, y); c.lineTo(x0 + 24, y - 3.6); c.lineTo(x0 + 24, y + 3.6); c.closePath(); c.fill(); }
    if (s.s) DS.text(c, String(s.s), cw - 4, chh - 5, 6.4, { face: 'label', col: 'inkSoft', align: 'right', track: .08 });
  }, { ppu: 12, state: { h: R[0][1] || '', s: R[0][2] || '' } });
  lines.position.set(10, 0, TT / 2 + .06); tag.add(DS.named(lines, 'tag-lines'));
  o.userData.k = { pivot, flaps, lines, R };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, n = k.R.length, i = Math.max(0, Math.min(n - 1, ch.i ?? 0)), lo = Math.floor(i), f = i - lo;
  DS.flapsSet(k.flaps, i);
  const r = k.R[f < .5 ? lo : Math.min(n - 1, lo + 1)];
  DS.reprint(k.lines, { h: r[1] || '', s: r[2] || '' });
  // the swing: a damped turn about the arm's end, kicked by the channel; a slow sway always
  const t = x?.t ?? 0, sw = (ch.swing ?? 0);
  k.pivot.rotation.set(0, Math.sin(t * .7) * .05, Math.sin(t * 2.6) * .05 * sw + Math.sin(t * .9 + 1) * .012);
}
