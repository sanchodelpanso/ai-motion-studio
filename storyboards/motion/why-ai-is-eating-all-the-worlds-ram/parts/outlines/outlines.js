// Personal computers drawn in thin ink on the paper round the 386 (grove-and-moore: what Intel bet on): params.n
// outlines (a monitor on a desktop box, a keyboard in front), set in a ring params.r mm from the middle. Channel draw:
// each outline draws itself in turn, 0 → 1.
function pc(c, x, y, s, k) {
  // the strokes in order, each drawn as far as k says
  const strokes = [
    [[-40, -10], [40, -10], [40, 30], [-40, 30], [-40, -10]],          // the box
    [[-30, -70], [30, -70], [30, -18], [-30, -18], [-30, -70]],         // the monitor
    [[-22, -62], [22, -62], [22, -26], [-22, -26], [-22, -62]],         // its screen
    [[-44, 42], [44, 42], [48, 58], [-48, 58], [-44, 42]],              // the keyboard
    [[20, 6], [32, 6]], [[-32, 6], [-10, 6]],                           // the drives
  ];
  c.strokeStyle = 'rgba(26,20,16,.75)'; c.lineWidth = 1.1 * s; c.lineJoin = 'round'; c.lineCap = 'round';
  const total = strokes.length;
  strokes.forEach((st, i) => {
    const f = Math.max(0, Math.min(1, k * total - i)); if (f <= 0) return;
    const segs = st.length - 1, upto = f * segs;
    c.beginPath(); c.moveTo(x + st[0][0] * s, y + st[0][1] * s);
    for (let j = 1; j <= Math.ceil(upto); j++) { const t = Math.min(1, upto - (j - 1)), a = st[j - 1], b = st[j]; c.lineTo(x + (a[0] + (b[0] - a[0]) * t) * s, y + (a[1] + (b[1] - a[1]) * t) * s); }
    c.stroke();
  });
}
function build(p) {
  const n = Math.max(1, Number(p.n) || 7), R = Number(p.r) || 230, S = R * 2 + 200, o = new THREE.Group();
  const spots = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2 + .3; return [S / 2 + Math.cos(a) * R, S / 2 + Math.sin(a) * R * .8]; });
  const sheet = DS.print(S, S, (c, cw, cd, s) => { const d = s?.d ?? 1; spots.forEach(([x, y], i) => pc(c, x, y, .9, Math.max(0, Math.min(1, d * n - i * .6)))); }, { ppu: 4, state: { d: 0 } });
  o.add(DS.named(sheet, 'pc-outlines'));
  o.userData.k = { sheet };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.sheet, { d: Math.round(DS.clamp01(ch.draw ?? 1) * 300) / 300 }); }
