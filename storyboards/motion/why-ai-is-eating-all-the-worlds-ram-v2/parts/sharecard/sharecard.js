// Who makes the world's memory (review 1, 2026-11-17: "card stays empty too long, also make card itself more visually
// interesting"): a printed card with a bold headline and ten memory chips standing on it, the world's memory in ten. As
// it is said, nine go dark: the three makers' share; brackets group them four, three and two under each maker (its logo
// lands there, a logocard node), the tenth stays pale for everyone else. Channels: fill (chips gone dark, 0 → 9), a, b,
// c (each maker's bracket and share drawn, 0 → 1), rest (the tenth's label, 0 → 1).
const SC = { W: 840, D: 440, pitch: 74, chip: 58, z: -30 };
const SCX = (i) => (i - 4.5) * SC.pitch;
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'sharecard'); o.add(g);
  const groups = [[0, 3, '38%'], [4, 6, '29%'], [7, 8, '21%']];
  const draw = (c, w, h, s) => {
    c.fillStyle = COL.clip; c.fillRect(0, 0, w, h); VOX.grain(c, w, h, 37, .05);
    const vg = c.createRadialGradient(w * .3, h * .3, 0, w * .5, h * .5, w * .75); vg.addColorStop(0, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(120,100,70,.10)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    DS.text(c, "WHO MAKES THE WORLD'S MEMORY", 44, 62, 30, { face: 'strong', col: '#1c1815' });
    DS.text(c, 'each chip: a tenth of all memory sold (Q3 2026)', 44, 92, 14, { face: 'label', col: '#5a5249' });
    // (review 3) '9 IN 10' sits on its own line under the rule, right over the last chips, clear of the title
    // a thin rule under the headline, and the chips' shadows printed as soft squares (so the row reads at once)
    c.fillStyle = 'rgba(28,24,21,.75)'; c.fillRect(44, 108, w - 88, 1.6);
    const X = (x) => x + w / 2, Z = (z) => z + h / 2;
    const f9 = s?.f ?? 0;
    if (f9 > 8.4) { c.save(); c.globalAlpha = Math.min(1, (f9 - 8.4) / .6); DS.text(c, '9 IN 10', w - 44, 145, 32, { face: 'numeral', col: COL.red, align: 'right' }); c.restore(); }
    groups.forEach(([i0, i1, pc], gi) => {
      const k = [s?.a, s?.b, s?.c][gi] ?? 0; if (k <= 0) return;
      const x0 = X(SCX(i0) - SC.chip / 2), x1 = X(SCX(i1) + SC.chip / 2), y = Z(SC.z + SC.chip / 2 + 22);
      COL.reveal(c, [[[x0, y - 10], [x0, y], [x1, y], [x1, y - 10]], [[(x0 + x1) / 2, y], [(x0 + x1) / 2, y + 10]]], Math.min(1, k * 1.5), (cc, q) => COL.inkStroke(cc, q, { w: 2.6 }));
      if (k > .5) { c.save(); c.globalAlpha = Math.min(1, (k - .5) * 2); DS.text(c, pc, (x0 + x1) / 2, y + 46, 32, { face: 'numeral', col: '#1c1815', align: 'center' }); c.restore(); }
    });
    const r = s?.r ?? 0;
    if (r > 0) { c.save(); c.globalAlpha = r; DS.text(c, 'EVERYONE', X(SCX(9)), Z(SC.z + SC.chip / 2 + 40), 13, { face: 'label', col: '#5a5249', align: 'center' }); DS.text(c, 'ELSE', X(SCX(9)), Z(SC.z + SC.chip / 2 + 57), 13, { face: 'label', col: '#5a5249', align: 'center' }); c.restore(); }
  };
  const piece = VOX.piece(SC.W, SC.D, draw, { color: COL.clip, ppu: 5, lift: 1.4, state: { f: 0, a: 0, b: 0, c: 0, r: 0 } });
  piece.traverse(m => { if (m.isMesh && m.name === 'paper') m.castShadow = true; });
  g.add(piece);
  const pale = new THREE.Color('#d6d0c4'), dark = new THREE.Color('#1f1f22'), chips = [];
  for (let i = 0; i < 10; i++) {
    const ch = DS.chip(SC.chip, SC.chip, 7, { pins: 'quad', n: 9 }); ch.position.set(SCX(i), 2.3, SC.z);
    let body = null; ch.traverse(m => { if (m.isMesh) m.castShadow = true; if (m.isMesh && m.name === 'chip') { m.material = m.material.clone(); body = m; } });
    g.add(ch); chips.push(body);
  }
  o.userData.k = { print: piece.userData.print, chips, pale, dark };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, f = Math.max(0, Math.min(9, Number(ch.fill) || 0)), q = (v) => Math.round(DS.clamp01(v ?? 0) * 40) / 40;
  k.chips.forEach((m, i) => { if (m) m.material.color.copy(k.pale).lerp(k.dark, Math.max(0, Math.min(1, f - i))); });
  DS.reprint(k.print, { f: Math.round(f * 20) / 20, a: q(ch.a), b: q(ch.b), c: q(ch.c), r: q(ch.rest) });
}
