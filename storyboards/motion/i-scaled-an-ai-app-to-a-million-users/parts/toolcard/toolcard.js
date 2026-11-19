// A tool's card (the style frames' cream cards): a small cream paper card lying on the desk or the roadmap, the tool's
// real logo (params.logo, an asset) in its upper part and its name typed under it (params.name; params.word 1 when the
// logo already carries the name). With no logo the card can carry a pencil sketch: params.sketch 'login' (a login form:
// two fields and a button). params.w, params.d (mm), params.lift (mm off what it lies on: its shadow).
// Channels: ring (0 → 1: a red marker ring drawn round it), scar (0 → 1: a red stitched cut along its lower edge).
function build(p) {
  const W = Number(p.w) || 120, D = Number(p.d) || 84, id = String(p.logo || ''), name = String(p.name || '').toUpperCase(), word = Number(p.word) || 0, sketch = String(p.sketch || '');
  const draw = (c, w, h, s) => {
    c.fillStyle = P.card; c.fillRect(0, 0, w, h);
    VOX.grain(c, w, h, DS.seed(name || id) * 997, .05);
    // a thin warm edge, so a card on paper reads as a separate piece
    c.strokeStyle = 'rgba(120,104,82,.38)'; c.lineWidth = .9; c.strokeRect(.6, .6, w - 1.2, h - 1.2);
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
    const o = new THREE.Group(), BT = 1.4, TT = 1.1, GT = 1.0, lift = .5;
    const base = COL.cardStock(W, D, BT, '#a99f8d'); base.position.y = lift; o.add(DS.named(base, 'login-base'));
    const fw = W * .7, fd = D * .12, title = 'LOGIN PAGE', tz = -D * .3, f1 = -D * .08, f2 = D * .1, bz = D * .3, bw = W * .4, bd = D * .15;
    const top = COL.cutSheet(W, D, TT, '#f3eee4', { holes: [[0, f1, fw, fd, 1.2], [0, f2, fw, fd, 1.2]], cut: (c, w, d) => { const px = Math.min(d * .1, w * .75 / Math.max(1, DS.textWidth(title, 1, { font: 'inter', face: 'strong' }))); DS.text(c, title, w / 2, d / 2 + tz, px, { font: 'inter', face: 'strong', col: '#000', align: 'center', base: 'middle' }); } });
    top.position.y = lift + BT; o.add(DS.named(top, 'login-sheet'));
    const label = 'SUBMIT', btn = COL.cutSheet(bw, bd, GT, '#8fa77f', { r: 1.6, edge: .78, cut: (c, w, d) => { const px = Math.min(d * .5, w * .7 / Math.max(1, DS.textWidth(label, 1, { font: 'inter', face: 'strong' }))); DS.text(c, label, w / 2, d / 2, px, { font: 'inter', face: 'strong', col: '#000', align: 'center', base: 'middle' }); } });
    btn.position.set(0, lift + BT + TT, bz); o.add(DS.named(btn, 'login-button'));
    const ring = DS.print(W * 1.12, D * 1.16, (c, w, h, s) => { c.clearRect(0, 0, w, h); const k = s?.ring ?? 0; if (k <= 0) return; const pts = Array.from({ length: 30 }, (_, i) => { const a = -2.2 + i / 29 * 6.9; return [w / 2 + Math.cos(a) * w * .47 * (1 + .03 * Math.sin(i * 1.7)), h / 2 + Math.sin(a) * h * .46 * (1 + .03 * Math.cos(i * 1.3))]; }); COL.reveal(c, [pts], k, (cc, q) => COL.inkStroke(cc, q, { w: Math.max(1.6, h * .03), col: COL.red })); }, { ppu: 6, lit: false, y: lift + BT + TT + GT + .3, state: { ring: 0 } });
    o.add(DS.named(ring, 'login-ring'));
    o.userData.k = { print: ring, id };
    return o;
  }
  const piece = VOX.piece(W, D, draw, { color: P.card, ppu: 7, t: .7, lift: Number(p.lift) || .4, state: { ready: DS.ready(id), ring: 0, scar: 0 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  const o = new THREE.Group(); o.add(DS.named(piece, 'toolcard'));
  o.userData.k = { print: piece.userData.print, id };
  return o;
}
function update(o, p, ch) { const k = o.userData.k; DS.reprint(k.print, { ready: DS.ready(k.id), ring: Math.round(DS.clamp01(ch.ring ?? 0) * 30) / 30, scar: Math.round(DS.clamp01(ch.scar ?? 0) * 20) / 20 }); }
