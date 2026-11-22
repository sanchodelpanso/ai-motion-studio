// The kit's price tag (sheets B3, B4, A1; rebuilt 2026-11-16 to the sheets' construction): a thick warm-white paper
// luggage tag (186 × 100 mm) with clipped corners at its left end, a brass eyelet in a paper reinforcement ring, hung on
// a dark thread from the arm of a slim brass post. The price fills it, printed big and bold straight on the paper, no
// seam drawn through it (between readings the top halves fall over like a split-flap's, B4's blur); over it a bold
// head with a colon and a coral arrow (MID-2025:, TODAY:), under it a small date. params.readings [[price, head, sub, was?, note?],
// …]: a reading with was keeps the old price on the tag, after the head, small and struck through in coral, the coral
// arrow running from it to the note (×4); params.post the post's height (mm). Channel i picks a reading (between whole values the price flaps over and the
// lines change halfway); channel swing: how far the tag is swinging (it settles by itself, idle sway from the clock).
const TW = 186, TH = 100, TT = 1.8;
function tagShape() {
  const s = new THREE.Shape(), c = 18, w = TW / 2, h = TH / 2;
  s.moveTo(-w + c, -h); s.lineTo(w - 5, -h); s.quadraticCurveTo(w, -h, w, -h + 5); s.lineTo(w, h - 5); s.quadraticCurveTo(w, h, w - 5, h);
  s.lineTo(-w + c, h); s.lineTo(-w, h - c); s.lineTo(-w, -h + c); s.lineTo(-w + c, -h);
  const hole = new THREE.Path(); hole.absarc(-w + 15, 0, 4.4, 0, Math.PI * 2, true); s.holes.push(hole);
  return s;
}
function build(p) {
  const R = Array.isArray(p.readings) && p.readings.length ? p.readings : [['$108', 'MID-2025', 'AUG 2025'], ['$450', 'TODAY', 'NOV 2026', '$108', '×4']];
  const o = new THREE.Group(), postH = Number(p.post) || 150;
  // the post: a slim brass rod on a round foot, a small arm at its top the thread hangs from
  const post = DS.named(new THREE.Group(), 'tag-post'); o.add(post);
  const foot = DS.cyl(15, 3.5, 'gold.700', { seg: 32 }); post.add(foot);
  const rod = DS.cyl(1.7, postH, 'contact', { seg: 12 }); post.add(rod);
  const arm = DS.line([0, postH, 0], [22, postH + 4, 0], 2.8, 'contact'); post.add(arm);
  // the tag hangs below the arm's end: a pivot there, the thread down to the eyelet
  const pivot = DS.named(new THREE.Group(), 'tag'); pivot.position.set(22, postH + 4, 0); o.add(pivot);
  const holeAt = new THREE.Vector3(-TW / 2 + 15, 0, 0), hang = new THREE.Vector3(TW / 2 - 15 + 10, -40, 0);
  const tag = new THREE.Group(); tag.position.copy(hang); pivot.add(tag);
  const tg = new THREE.ExtrudeGeometry(tagShape(), { depth: TT, bevelEnabled: true, bevelThickness: .35, bevelSize: .35, bevelSegments: 2, curveSegments: 16 });
  tg.translate(0, 0, -TT / 2);
  const body = new THREE.Mesh(tg, DS.mat('tagPaper')); body.castShadow = body.receiveShadow = true; tag.add(DS.named(body, 'tag-card'));
  // the eyelet: a brass ring in a paper reinforcement ring, both sides (coral marks a fall, never a fitting)
  for (const s of [1, -1]) {
    const reinf = new THREE.Mesh(new THREE.RingGeometry(5.2, 10.2, 32), DS.mat('#faf6ec', { material: 'ceramic', side: 'double' })); reinf.position.set(holeAt.x, 0, s * (TT / 2 + .45)); tag.add(reinf);
  }
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.5, 12, 32), DS.gold()); eyelet.position.set(holeAt.x, 0, 0); eyelet.scale.z = 1.6; tag.add(DS.named(eyelet, 'tag-eyelet'));
  // the thread: from the arm's end down through the eyelet, a gentle curve
  const a = new THREE.Vector3(0, 0, 0), b = new THREE.Vector3(hang.x + holeAt.x, hang.y + 2, 0);
  const curve = new THREE.CatmullRomCurve3([a, new THREE.Vector3((a.x + b.x) / 2 - 5, (a.y + b.y) / 2 - 4, 2), b]);
  const string = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .5, 6, false), DS.mat('#2b2420', { material: 'satin' })); pivot.add(DS.named(string, 'tag-string'));
  // the price: split-flap tiles printed straight on the paper (plain), one a character, filling the tag right of the eyelet
  const readings = R.map(r => DS.say(r[0]).split(''));
  // (2026-11-16, review) no seam drawn through the digits: the price reads clean; the halves still fall over between
  // readings. The system's plain flaps draw their split as a full-width hairline: this tag's own prints skip it.
  const pf = DS.printFront;
  DS.printFront = (w, h, draw, o) => pf(w, h, (c, cw, chh, s) => {
    const fr = c.fillRect; c.fillRect = function (x, y, ww, hh) { if (hh < .3 && ww >= cw - .01) return; return fr.call(this, x, y, ww, hh); };
    try { return draw(c, cw, chh, s); } finally { c.fillRect = fr; }
  }, o);
  let flaps;
  try { flaps = DS.flaps({ readings, h: 52, gap: 0, face: 'numeral', size: .9, paper: 'tagPaper', plain: 'tagPaper', depth: .3, ppu: 14, pad: .05, min: .3 }); }
  finally { DS.printFront = pf; }
  const room = TW - 46, sc = Math.min(1, room / flaps.userData.ds.w);
  flaps.scale.setScalar(sc); flaps.position.set(-TW / 2 + 32 + room / 2, -TH / 2 + 14, TT / 2 + .05); tag.add(DS.named(flaps, 'tag-flaps'));
  // the head over the price (bold, a colon, the coral arrow), the small date under it
  const lines = DS.printFront(TW - 34, TH - 6, (c, cw, chh, s) => {
    const head = s.h ? `${s.h}:` : '';
    if (head && s.w) {
      // the head, the old price struck through, the coral arrow from it to the note
      let px = 12; const fit = () => DS.textWidth(head, px, { face: 'strong', track: .04 }) + DS.textWidth(s.w, px, { face: 'strong', track: .04 }) + DS.textWidth(s.n || '', px * 1.1, { face: 'strong' }) + 6 + 6 + 30 + 6;
      while (px > 7 && fit() > cw - 4) px -= .5;
      const y = 16 - px * .5, coral = DS.color('coral.500');
      DS.text(c, head, 6, 16, px, { face: 'strong', col: 'ink', track: .04 });
      let x0 = 6 + DS.textWidth(head, px, { face: 'strong', track: .04 }) + 6;
      const ww = DS.textWidth(s.w, px, { face: 'strong', track: .04 });
      DS.text(c, s.w, x0, 16, px, { face: 'strong', col: 'inkSoft', track: .04 });
      c.strokeStyle = coral; c.fillStyle = coral; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x0 - 1.5, y + .6); c.lineTo(x0 + ww + 1.5, y - .6); c.stroke();
      x0 += ww + 6; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 22, y); c.stroke();
      c.beginPath(); c.moveTo(x0 + 28, y); c.lineTo(x0 + 19, y - 4.6); c.lineTo(x0 + 19, y + 4.6); c.closePath(); c.fill();
      if (s.n) DS.text(c, String(s.n), x0 + 33, 16 + px * .05, px * 1.1, { face: 'strong', col: coral, track: .02 });
    } else if (head) {
      DS.text(c, head, 6, 16, 12, { face: 'strong', col: 'ink', track: .04 });
      const x0 = 6 + DS.textWidth(head, 12, { face: 'strong', track: .04 }) + 7, y = 10;
      c.strokeStyle = DS.color('coral.500'); c.fillStyle = DS.color('coral.500'); c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 34, y); c.stroke();
      c.beginPath(); c.moveTo(x0 + 40, y); c.lineTo(x0 + 31, y - 4.6); c.lineTo(x0 + 31, y + 4.6); c.closePath(); c.fill();
    }
    if (s.s) DS.text(c, String(s.s), cw - 4, chh - 4, 6.4, { face: 'label', col: 'inkSoft', align: 'right', track: .08 });
  }, { ppu: 12, state: { h: R[0][1] || '', s: R[0][2] || '', w: R[0][3] || '', n: R[0][4] || '' } });
  lines.position.set(12, 0, TT / 2 + .07); tag.add(DS.named(lines, 'tag-lines'));
  o.userData.k = { pivot, flaps, lines, R };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, n = k.R.length, i = Math.max(0, Math.min(n - 1, ch.i ?? 0)), lo = Math.floor(i), f = i - lo;
  DS.flapsSet(k.flaps, i);
  const r = k.R[f < .5 ? lo : Math.min(n - 1, lo + 1)];
  DS.reprint(k.lines, { h: r[1] || '', s: r[2] || '', w: r[3] || '', n: r[4] || '' });
  // the swing: a damped turn about the arm's end, kicked by the channel; a slow sway always
  const t = x?.t ?? 0, sw = (ch.swing ?? 0);
  k.pivot.rotation.set(0, Math.sin(t * .7) * .05, Math.sin(t * 2.6) * .05 * sw + Math.sin(t * .9 + 1) * .012);
}
