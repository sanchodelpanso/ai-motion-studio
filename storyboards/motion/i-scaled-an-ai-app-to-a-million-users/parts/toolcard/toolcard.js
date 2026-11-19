// A tool's card (the style frames' cream cards): a small cream paper card lying on the desk or the roadmap, the tool's
// real logo (params.logo, an asset) in its upper part and its name typed under it (params.name; params.word 1 when the
// logo already carries the name). With no logo the card can carry a pencil sketch: params.sketch 'login' (a login form:
// two fields and a button). params.w, params.d (mm), params.lift (mm off what it lies on: its shadow).
// Channels: ring (0 → 1: a red marker ring drawn round it), scar (0 → 1: a red stitched cut along its lower edge).
function build(p) {
  const W = Number(p.w) || 120, D = Number(p.d) || 84, id = String(p.logo || ''), name = String(p.name || '').toUpperCase(), word = Number(p.word) || 0, sketch = String(p.sketch || '');
  const draw = (c, w, h, s) => {
    // (style-rules.md §8, the creator's comments) the card is cut card stock with a paper surface: only its words and
    // marks are printed on it, no outline
    c.clearRect(0, 0, w, h);
    if (id) { if (word) DS.logo(c, id, w * .1, h * .2, w * .8, h * .6); else DS.logo(c, id, w * .22, h * .1, w * .56, h * .5); }
    if (sketch === 'login') {
      // a pencil sketch of a login form: two fields, a button
      c.strokeStyle = COL.pencil; c.lineWidth = .9;
      for (const y of [.16, .36]) { DS.rr(c, w * .2, h * y, w * .6, h * .13, 1.6); c.stroke(); }
      c.fillStyle = 'rgba(78,72,66,.5)'; DS.rr(c, w * .34, h * .56, w * .32, h * .1, 1.6); c.fill();
    }
    // (2026-11-19) a sketch card's name sits higher and smaller, so its ring passes round the words, never through them
    if (name && !word) DS.text(c, name, w / 2, h * (sketch ? .8 : .86), Math.min(h * (sketch ? .095 : .12), w * 1.15 / Math.max(6, name.length)), { face: 'code', col: P.ink, align: 'center' });
    // (2026-11-19, scene 2) a scar: a short red stitched cut along the card's lower edge, clear of the logo; drawn 0 → 1
    const sc = s?.scar ?? 0;
    // (2026-11-19, frames: along the bottom it struck through the name; review 3: in ink, never red beside a red logo) a
    // short diagonal cut across the top-right corner,
    // clear of the logo and the name, closed with cross-stitches
    if (sc > 0) {
      const a0 = [w * .79, h * .07], a1 = [w * .95, h * .36], line = [a0, a1];
      COL.reveal(c, [line], Math.min(1, sc * 1.6), (cc, q) => COL.inkStroke(cc, q, { w: Math.max(1.6, h * .034), col: '#2a2622' }));
      const n = 4, dx = a1[0] - a0[0], dy = a1[1] - a0[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, k2 = h * .045;
      for (let i = 0; i < n; i++) { const f = (i + .5) / n; if (sc < .45 + f * .55) break; const x = a0[0] + dx * f, y = a0[1] + dy * f; COL.inkStroke(c, [[x - nx * k2, y - ny * k2], [x + nx * k2, y + ny * k2]], { w: Math.max(1.4, h * .028), col: '#2a2622' }); }
    }
    const k = s?.ring ?? 0;
    if (k > 0) {
      const pts = Array.from({ length: 30 }, (_, i) => { const a = -2.2 + i / 29 * 6.9; const rx = sketch ? .485 : .47, ry = sketch ? .47 : .45; return [w / 2 + Math.cos(a) * w * rx * (1 + .03 * Math.sin(i * 1.7)), h / 2 + Math.sin(a) * h * ry]; });
      COL.reveal(c, [pts], k, (cc, q) => COL.inkStroke(cc, q, { w: Math.max(1.6, h * .035), col: COL.red }));
    }
  };
  // (the creator's comments, 2026-11-19: "where is text cutout, why fields and buttons not like layered paper; submit
  // button green paper with cutout text", "remove outline", "paper borders closer to this") the login form as layered
  // card stock (style-rules.md §8): a darker base card; a cream top sheet with the fields as windows cut through it and
  // LOGIN PAGE cut out of it; a green paper button laid on top, its label cut out. Only the ring is drawn, on top.
  if (sketch === 'login') {
    // (comments 9–11) stacked thin paper, all bent together: a grey under-sheet, the white form sheet with LOGIN PAGE cut
    // through it, two white field strips laid on it, a green paper strip with SUBMIT cut out
    const o = new THREE.Group(), R = DS.rng(DS.seed('login') + 3), ph = R() * 6.28;
    const bend = (x, z) => { const u = x / W + .5, v = z / D + .5, cn = Math.max(0, (u - .7) / .3) * Math.max(0, (v - .62) / .38); return 1.8 + 1.4 * Math.sin(u * Math.PI) + .5 * Math.sin(v * 3.1 + ph) + 5 * cn * cn; };
    const at = (dy) => (x, z) => bend(x, z) + dy;
    const cardShadow = COL.softShadow(W, D, { alpha: .48, blur: 4, off: 5, y: .1 }); o.add(DS.named(cardShadow, 'login-shadow'));
    o.add(DS.named(COL.paperSheet(W, D, '#c9c1b2', { bend: at(0) }), 'login-under'));
    const title = 'LOGIN PAGE', tz = -D * .3, f1 = -D * .08, f2 = D * .1, bz = D * .3, fw = W * .7, fd = D * .12, bw = W * .38, bd = D * .14;
    const top = COL.paperSheet(W * .985, D * .98, '#ece7dc', { bend: at(.45), at: [-W * .006, -D * .008], under: '#b9b0a0', cut: (c, w, d) => { const px = Math.min(d * .1, w * .75 / Math.max(1, DS.textWidth(title, 1, { font: 'inter', face: 'strong' }))); DS.text(c, title, w / 2, d / 2 + tz, px, { font: 'inter', face: 'strong', col: '#000', align: 'center', base: 'middle' }); } });
    o.add(DS.named(top, 'login-sheet'));
    for (const [i, fz] of [[0, f1], [1, f2]]) { const f = COL.paperSheet(fw, fd, '#cdc5b5', { bend: at(2.0), at: [(R() - .5) * 1.5, fz] }); f.rotation.y = (R() - .5) * .02; o.add(DS.named(COL.softShadow(fw, fd, { alpha: .5, blur: 1.4, off: 2.0, at: [0, fz], bend: at(.6) }), `login-field-shadow-${i + 1}`)); o.add(DS.named(f, `login-field-${i + 1}`)); }
    const label = 'SUBMIT', btn = COL.paperSheet(bw, bd, '#55744d', { bend: at(2.0), at: [0, bz], under: '#ece7dc', cut: (c, w, d) => { const px = Math.min(d * .5, w * .68 / Math.max(1, DS.textWidth(label, 1, { font: 'inter', face: 'strong' }))); DS.text(c, label, w / 2, d / 2, px, { font: 'inter', face: 'strong', col: '#000', align: 'center', base: 'middle' }); } });
    btn.rotation.y = -.015; o.add(DS.named(COL.softShadow(bw, bd, { alpha: .5, blur: 1.4, off: 2.0, at: [0, bz], bend: at(.6) }), 'login-button-shadow')); o.add(DS.named(btn, 'login-button'));
    // (the creator's picture, 2026-11-19) the form is held to the desk by two small dark metal pins across its top edge,
    // each a little askew, half on the paper and half on the desk, with its own shadow
    const pinMat = new THREE.MeshStandardMaterial({ color: '#1d1d20', metalness: .75, roughness: .32, envMapIntensity: 1.1 });
    for (const [i, px0, ry] of [[0, -W * .27, .22], [1, W * .27, -.12]]) {
      const pz = -D / 2 + .6, y0 = bend(px0, pz + 1.5) + .45 + .75;
      const pin = new THREE.Mesh(new THREE.CapsuleGeometry(.6, 5.6, 4, 12), pinMat); pin.castShadow = true;
      pin.rotation.set(Math.PI / 2 - .1, ry, 0, 'YXZ'); pin.position.set(px0, y0, pz); o.add(DS.named(pin, `login-pin-${i + 1}`));
      const sh = COL.softShadow(1.6, 6.4, { alpha: .6, blur: .9, off: 1.3, at: [px0, pz], y: bend(px0, pz + 1.5) + .5 }); sh.rotation.y = ry; o.add(DS.named(sh, `login-pin-shadow-${i + 1}`));
    }
    const BT = 0, TT = 0, GT = 0, lift = 3.2;
    const ring = DS.print(W * 1.12, D * 1.16, (c, w, h, s) => { c.clearRect(0, 0, w, h); const k = s?.ring ?? 0; if (k <= 0) return; const pts = Array.from({ length: 30 }, (_, i) => { const a = -2.2 + i / 29 * 6.9; return [w / 2 + Math.cos(a) * w * .47 * (1 + .03 * Math.sin(i * 1.7)), h / 2 + Math.sin(a) * h * .46 * (1 + .03 * Math.cos(i * 1.3))]; }); COL.reveal(c, [pts], k, (cc, q) => COL.inkStroke(cc, q, { w: Math.max(1.6, h * .03), col: COL.red })); }, { ppu: 6, lit: false, y: lift + BT + TT + GT + .3, state: { ring: 0 } });
    o.add(DS.named(ring, 'login-ring'));
    o.userData.k = { print: ring, id, shadow: cardShadow };
    return o;
  }
  const lift = Number(p.lift) || .4, T = 1.6, card = COL.cardStock(W, D, T, P.card); card.position.y = lift;
  const print = DS.print(W, D, draw, { ppu: 7, lit: true, rough: .93, y: lift + T, state: { ready: DS.ready(id), ring: 0, scar: 0 } });
  const o = new THREE.Group(); o.add(DS.named(card, 'toolcard')); o.add(DS.named(print, 'toolcard-print'));
  o.userData.k = { print, id };
  return o;
}
function update(o, p, ch) { const k = o.userData.k; COL.keepOnDesk(k.shadow, o);   // (comments 31–32) the card's shadow stays on the desk when the card lifts
  DS.reprint(k.print, { ready: DS.ready(k.id), ring: Math.round(DS.clamp01(ch.ring ?? 0) * 30) / 30, scar: Math.round(DS.clamp01(ch.scar ?? 0) * 20) / 20 }); }
