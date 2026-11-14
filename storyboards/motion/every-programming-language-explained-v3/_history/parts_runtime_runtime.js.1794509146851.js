// The runtime, docked onto the left side of the memory table: a rail running its whole height with a small inspector
// on it (the garbage collector), RUNTIME printed at its foot. walk 0 → 1: the inspector travels down the rail; as it
// passes a row in keep it ticks it green (a note still reaches it), as it passes a row in drop it crosses it out (no
// note reaches it: taken back). rows: the table's rows; rowH, head: its row height and heading, to line up with it.
function build(p) {
  const n = Number(p.rows) || 12, RH = Number(p.rowH) || 12, head = Number(p.head) || 18, D = head + n * RH + 6, g = new THREE.Group();
  const rows0 = -D / 2 + head, rail = rbox(5, 3, n * RH, P.aluDark, { r: 1.2, side: P.aluSide }); rail.position.set(0, 0, rows0 + n * RH / 2); g.add(rail);
  const lab = ink(18, 72, (c, w, d) => { c.save(); c.translate(w / 2, d / 2); c.rotate(-Math.PI / 2); txt(c, 'RUNTIME', 0, 0, 12, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', track: .12 }); c.restore(); }, { ppu: 18 });
  lab.position.set(14, 3.1, rows0 + n * RH - 40); g.add(lab);
  const insp = new THREE.Group(); g.add(insp);
  insp.add(rbox(14, 6, 11, P.card, { r: 2, side: P.cardSide }));
  const lens = cyl(3.4, 2, P.signal, 18); lens.userData.keep = true; lens.position.set(0, 6, 0); insp.add(lens);
  const marks = ink(16, D, (c, w, d, s) => {
    const z = (r) => head + r * RH + RH / 2;
    for (const r of p.keep || []) if (s.walk * (D - 12) > z(r) - 6) txt(c, '✓', w / 2, z(r) + 4, 10, { font: 'sans', weight: 800, col: P.right, align: 'center' });
    for (const r of p.drop || []) if (s.walk * (D - 12) > z(r) - 6) { c.strokeStyle = P.inkSoft; c.lineWidth = 1.2; c.beginPath(); c.moveTo(w / 2 - 4, z(r) - 4); c.lineTo(w / 2 + 4, z(r) + 4); c.moveTo(w / 2 + 4, z(r) - 4); c.lineTo(w / 2 - 4, z(r) + 4); c.stroke(); }
  }, { ppu: 16, state: { walk: 0 } });
  marks.position.set(0, 3.2, 0); g.add(marks);
  // off: the runtime switched off (no collector): a pale rail with one dark strike across it
  const strike = rbox(4, 1, n * RH * .8, P.ink, { r: .6 }); strike.position.set(0, 3.2, rows0 + n * RH / 2); strike.rotation.y = .5; g.add(strike);
  g.userData = { insp, marks, D, rows0, span: n * RH, strike, rail };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, w = Math.max(0, Math.min(1, ch.walk ?? 0));
  u.insp.position.set(0, 3, u.rows0 + 6 + w * (u.span - 12));
  reink(u.marks, { walk: Math.round(w * 40) / 40 });
  const off = (ch.off ?? 0) > .5; u.strike.visible = off; u.insp.visible = !off; u.marks.visible = !off;
}
