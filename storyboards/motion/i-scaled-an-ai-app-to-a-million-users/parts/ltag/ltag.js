// A luggage tag on a string (2026-11-26, the creator's picture 10-who-are-you, SESSION COOKIE CHECK): cut card stock
// with clipped corners and a punched hole at its left, a string through the hole lying on the paper, its name by hand
// and a small boxed number (a coat-check ticket's). params.w, params.d (mm), params.title, params.box (the number),
// params.string [[x, z], …] from the hole (mm, in its own space). Channel typed (0 → 1).
function build(p) {
  const W = Number(p.w) || 250, D = Number(p.d) || 120, T = 1.6, title = String(p.title || ''), box = String(p.box || '');
  const { shape, hole } = COL.tagShape(W, D, { cut: D * .28, r: 4 });
  const top = COL.paperMat(String(p.color || '#efe6d2'), { repeat: [W / COL.PAPER_MM, D / COL.PAPER_MM] }), side = new THREE.MeshStandardMaterial({ color: COL.edgeOf('#efe6d2', .82), roughness: .95 });
  const tag = new THREE.Mesh(COL.flatShape(shape, T), [top, side]); tag.position.y = .5; tag.castShadow = true; tag.receiveShadow = true;
  const draw = (c, w, h, s) => {
    c.clearRect(0, 0, w, h);
    const all = title.length + box.length, n = Math.round(DS.clamp01(s?.typed ?? 1) * all), t = title.slice(0, n), px = Math.min(h * .3, (w * .62) / Math.max(1, DS.textWidth(title, 1, { font: 'pen' })));
    for (let k = 0; k < 6; k++) DS.text(c, t, w * .26 + Math.cos(k * 1.05) * px * .018, h * .34 + Math.sin(k * 1.05) * px * .018, px, { font: 'pen', col: '#24211e', base: 'middle' });
    if (box && n > title.length) { const bw = w * .3, bh = h * .3, bx = w * .5 - bw / 2 + w * .06, by = h * .58; c.strokeStyle = '#a8503c'; c.lineWidth = 1.6; c.strokeRect(bx, by, bw, bh); const b = box.slice(0, n - title.length), bp = bh * .62; DS.text(c, b, bx + bw / 2 - DS.textWidth(box, bp, { face: 'code' }) / 2, by + bh / 2 + .5, bp, { face: 'code', col: '#a8503c', base: 'middle' }); }
    // the hole's ring
    c.strokeStyle = 'rgba(120,104,82,.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(w / 2 + hole[0], h / 2, hole[1] + 2.2, 0, 6.283); c.stroke();
  };
  const print = DS.print(W, D, draw, { ppu: 7, lit: true, rough: .93, y: .5 + T + .05, state: { typed: 1 } });
  const sh = COL.softShadow(W, D, { alpha: .42, blur: 4, off: 5, y: .1 });
  const o = new THREE.Group(); o.add(DS.named(sh, 'ltag-shadow')); o.add(DS.named(tag, 'ltag')); o.add(DS.named(print, 'ltag-print'));
  // the string: through the hole, lying loose on the paper
  const pts = (Array.isArray(p.string) && p.string.length > 1 ? p.string : [[0, 0], [-40, -26], [-92, -18], [-128, -52], [-176, -44]]).map(([x, z], i) => new THREE.Vector3(hole[0] + x, i === 0 ? T + 1 : .9, z));
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .9, 6), new THREE.MeshStandardMaterial({ color: '#b9ad98', roughness: .95 })); cord.castShadow = true; o.add(DS.named(cord, 'ltag-string'));
  o.userData.k = { print, sh };
  return o;
}
function update(o, p, ch) { COL.keepOnDesk(o.userData.k.sh, o); DS.reprint(o.userData.k.print, { typed: Math.round(DS.clamp01(ch.typed ?? 1) * 40) / 40 }); }
