// A hand of playing cards, drawn (sorting video, insertion sort): five cards in a fan facing the viewer (turned only in
// the picture's plane, round a point below the hand). The hand holds 2, 4, 7, 9; a fifth card, 5 (orange edge), stands
// lifted at the right end, slides left along the fan until the card before it is smaller, and drops in between 4 and
// 7, which steps right to make room.
//   in 0…1    the cards dealt in, one after another
//   slot 0…1  the 5: lifted (0…0.25), slid left (0.25…0.85), dropped in (0.85…1)
const __cc = (v) => Math.max(0, Math.min(1, v)), __ce = (u) => u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
function build(p, x) {
  const g = new THREE.Group(), CW = 620, CH = 380, CWD = 104, CHT = 148, PX0 = CW / 2, PY0 = CH + 210, R = 380, SP = 0.15;
  const ang = (i, n) => (i - (n - 1) / 2) * SP;
  const pip = (c, x0, y0, s) => { c.beginPath(); c.moveTo(x0, y0 - s); c.lineTo(x0 + s * 0.72, y0); c.lineTo(x0, y0 + s); c.lineTo(x0 - s * 0.72, y0); c.closePath(); c.fillStyle = DS.color('ink'); c.fill(); };
  const card = (c, a, lift, v, alpha, hot) => {
    if (alpha <= 0) return;
    c.save(); c.globalAlpha *= alpha;
    c.translate(PX0 + (R + lift) * Math.sin(a), PY0 - (R + lift) * Math.cos(a)); c.rotate(a);
    c.fillStyle = DS.color('cream'); c.beginPath(); KIT2D.rr(c, -CWD / 2, -CHT / 2, CWD, CHT, 9); c.fill();
    c.strokeStyle = DS.color(hot ? 'hero' : 'line'); c.lineWidth = hot ? 4 : 2; c.stroke();
    DS.textEm(c, String(v), -CWD / 2 + 13, -CHT / 2 + 21, 25, { face: 'numeral', align: 'left', base: 'middle', col: 'ink' });
    pip(c, -CWD / 2 + 21, -CHT / 2 + 46, 8);
    pip(c, 0, 4, 22);
    c.restore();
  };
  const face = DS.printFront(CW, CH, (c, w, h, st) => {
    if (!st) return;
    const IN = st.in, s = st.slot, slide = __ce(__cc((s - 0.25) / 0.6)), lift = 46 * Math.min(__cc(s / 0.25), __cc((1 - s) / 0.15));
    const old = [2, 4, 7, 9], to = [0, 1, 3, 4];
    const draw = (i) => card(c, ang(i, 4) + (ang(to[i], 5) - ang(i, 4)) * slide, 0, old[i], __cc(IN * 5 - i), false);
    const mine = () => card(c, ang(4, 5) + (ang(2, 5) - ang(4, 5)) * slide, lift, 5, __cc(IN * 5 - 4), true);
    draw(0); draw(1);
    if (s >= 0.85) { mine(); draw(2); draw(3); } else { draw(2); draw(3); mine(); }
  }, { ppu: 2, state: null });
  face.position.set(0, CH / 2, 0); face.userData.face = 'camera'; g.add(face);
  g.userData.sc = { face };
  return g;
}
function update(o, p, ch, x) { const F = o.userData.sc.face, a = Math.max(0, ch.in ?? 1); F.visible = a > 0.01; DS.reprint(F, { in: +a.toFixed(3), slot: +__cc(ch.slot ?? 0).toFixed(3) }); }
