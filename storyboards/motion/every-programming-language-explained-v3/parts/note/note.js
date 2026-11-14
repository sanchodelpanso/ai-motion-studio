// The note: a pointer, one picture kept all video. A slip of paper with an address on it (NOTE in small capitals, the
// address large in mono) and a line from its edge to the block it points at (to: [x, z] from its middle, on the
// paper): solid ink when good, dashed when stale (stale over 0.5), solid red when it does harm (harm over 0.5).
// send 0 → 1: a "+1" chip travelling along the line, from the note to the block (hidden at 0 and 1).
function build(p) {
  const addr = String(p.address || '0x7F40'), w = Number(p.w) || 72, d = Number(p.d) || 36;
  const slip = card(w, d, (c, cw, cd, s) => {
    c.fillStyle = '#fff6c9'; rr(c, 0, 0, cw, cd, 1.2); c.fill();
    txt(c, 'NOTE', 4, 9, 6.4, { font: 'cond', weight: 800, col: s.harm ? P.wrong : P.inkSoft, track: .08 });
    txt(c, addr, cw / 2, cd - 6, 16, { font: 'mono', weight: 600, col: s.harm ? P.wrong : P.ink, align: 'center', max: cw - 4 });
    // Swift's count: how many notes reach the block (a badge at the corner)
    if (s.count >= 0) { c.fillStyle = s.count === 0 ? P.inkSoft : P.blue; c.beginPath(); c.arc(cw - 8, 8, 6.4, 0, 7); c.fill(); txt(c, String(s.count), cw - 8, 11.4, 9, { font: 'sans', weight: 800, col: '#fff', align: 'center' }); }
  }, { col: '#fff6c9', side: '#e2d8a8', ppu: 24, state: { harm: false, count: -1 } });
  const g = new THREE.Group(); g.add(slip);
  const to = Array.isArray(p.to) && p.to.length === 2 ? p.to.map(Number) : [80, 0];
  const start = [Math.sign(to[0]) * w / 2, 0];
  // a real slip, slightly turned
  slip.rotation.y = Number(p.turn ?? .06);
  const solid = inkLine([start, to], { width: .9, y: .08, end: 'dot' });
  const red = inkLine([start, to], { width: 1.2, y: .1, col: P.wrong, end: 'dot' });
  const dashed = dotted([start, to], { r: .5, gap: 2.6, col: P.inkSoft, y: .08 });
  const green = inkLine([start, to], { width: 1.2, y: .1, col: P.right, end: 'dot' });
  g.add(solid.group, red.group, dashed.group, green.group);
  const chip = card(12, 8, (c, cw, cd, s) => { c.fillStyle = s.harm ? P.wrong : P.signal; rr(c, 0, 0, cw, cd, 2); c.fill(); txt(c, '+1', cw / 2, cd * .74, 6, { font: 'sans', weight: 800, col: '#fff', align: 'center' }); }, { col: P.signal, side: P.heroSide, ppu: 24, state: { harm: true } });
  chip.position.y = .6; g.add(chip);
  g.userData = { print: slip.userData.print, solid, red, dashed, green, chip, chipPrint: chip.userData.print, start, to };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, stale = (ch.stale ?? 0) > .5, harm = (ch.harm ?? 0) > .5;
  const kept = (ch.kept ?? 0) > .5;
  u.solid.draw(!stale && !harm && !kept ? 1 : 0); u.red.draw(harm ? 1 : 0); u.green.draw(kept && !harm ? 1 : 0);
  u.dashed.group.visible = stale && !harm;
  const k = ch.send ?? 0; u.chip.visible = k > .001 && k < .999;
  u.chip.position.set(u.start[0] + (u.to[0] - u.start[0]) * k, .6, u.start[1] + (u.to[1] - u.start[1]) * k);
  reink(u.print, { harm, count: Math.round(ch.count ?? -1) }); reink(u.chipPrint, { harm });
  if (harm) accent(u.red.group, true);
}
