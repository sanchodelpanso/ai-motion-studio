// Scene 10, the city from straight above, all in flush floor ink (p.size mm square, the node at its middle): the cars
// as points, the two riders' marks side by side (a teal disc, a dark square). cut (0 → 4): the city is cut into four,
// then the marker's piece again and again, each piece numbered (0–3, 20–23, 210–213, 2130…); a column beside it (col)
// stacks the digits (stack 0 → 4: 2, 21, 213, 2130), then holds the sorted list of free cars (list 0 → 1; run lights
// the rows of one square, sq the same square's cars on the map); nine (0 → 1): the marker's square, then the eight
// round it, light teal; rule (0 → 1): a ruler line to each car inside; dark: the rest of the city steps back;
// two: only the two nearest stay, labelled (lab1, lab2 type them); ms: the timer's reading. count types "50,000 CARS".
function build(p) {
  const M = Number(p.size) || 1500, H = M / 2, C4 = M / 16, r = rng((Number(p.seed) || 7) * 131), g = new THREE.Group(); g.name = 'quadmap';
  const cell = (i, j) => [-M / 4 + i * C4, j * C4], num = (i, j) => '21' + ((j >= 2 ? 2 : 0) + (i >= 2 ? 1 : 0)) + ((j % 2 ? 2 : 0) + (i % 2 ? 1 : 0));
  const MK = [-M / 4 + 2.5 * C4, 2.5 * C4];
  const cars = [{ x: MK[0] + 88, z: MK[1] - 54 }, { x: MK[0] - 95, z: MK[1] + 104 }, { x: -15, z: 110 }, { x: -8, z: 160 }, { x: -265, z: 120 }, { x: -20, z: 352 }];
  const ord = (m, n) => { m.renderOrder = n; return m; };
  // the cars of the city: points, the free ones dark, the busy ones faint (the free ones inside the nine squares are placed by hand)
  const dots = ord(floorInk(M, M, (c, w, h) => { const n = Number(p.n) || 2600; for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, inNine = x - H > -3.15 * C4 && x - H < C4 * .15 && y - H > C4 * .85 && y - H < C4 * 4.15, nearMk = Math.hypot(x - H - MK[0], y - H - MK[1]) < 46, free = r() < .16 && !inNine, rr = free ? 3.4 + r() * 1.3 : 2.6 + r() * 1; if (nearMk) continue; c.fillStyle = free ? P.ink : P.inkFaint; c.globalAlpha = free ? .9 : .8; c.beginPath(); c.arc(x, y, rr, 0, 6.3); c.fill(); } c.globalAlpha = 1; }, { ppu: 1.4, order: 1 }), 1);
  // the cuts and the pieces' numbers
  const cuts = ord(floorInk(M, M, (c, w, h, st) => {
    const cut = st ? st.c : 0, cnt = st ? st.n : 0, back = 1 - (st ? st.b : 0);
    const line = (x0, z0, x1, z1, f, lw) => { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; c.lineWidth = lw; c.beginPath(); c.moveTo(H + mx + (x0 - mx) * f, H + mz + (z0 - mz) * f); c.lineTo(H + mx + (x1 - mx) * f, H + mz + (z1 - mz) * f); c.stroke(); };
    const lvl = (k, x, z, s, lw, px, names, own) => {
      const f = clamp01(cut - (k - 1)); if (f <= 0) return; c.strokeStyle = P.inkSoft; line(x + s / 2, z, x + s / 2, z + s, ease(f), lw); line(x, z + s / 2, x + s, z + s / 2, ease(f), lw);
      const a = clamp01((f - .55) / .45), gone = clamp01((cut - k) / .5);
      names.forEach(([t, cx, cz], i) => { c.globalAlpha = a * (i === own || own === -1 ? 1 - gone : 1) * back; if (c.globalAlpha > .01) write(c, t, H + cx, H + cz, px, { col: P.inkFaint, align: 'center' }); }); c.globalAlpha = 1;
    };
    lvl(1, -H, -H, M, 3.2, 130, [['0', -H / 2, -H * .3], ['1', H / 2, -H * .3], ['2', -H * .72, H * .3], ['3', H / 2, H * .3]], 2);
    lvl(2, -H, 0, H, 2.4, 66, [['20', -H * .75, H * .25], ['21', -H * .25, H * .25], ['22', -H * .75, H * .75], ['23', -H * .25, H * .75]], 1);
    lvl(3, -H / 2, 0, H / 2, 1.8, 36, [['210', -H * .375, H * .125], ['211', -H * .125, H * .125], ['212', -H * .375, H * .375], ['213', -H * .125, H * .375]], -1);
    const f4 = clamp01(cut - 3); if (f4 > 0) { c.strokeStyle = P.inkSoft; c.globalAlpha = .8; for (const i of [1, 3]) { line(-H / 2 + i * C4, 0, -H / 2 + i * C4, H / 2, ease(f4), 1.2); line(-H / 2, i * C4, 0, i * C4, ease(f4), 1.2); } c.globalAlpha = 1; }
    if (cnt > 0 && cut < .34) { const t = '50,000 CARS', px = 42, tw = textW(t, px, { face: 'code' }); c.globalAlpha = 1 - clamp01(cut * 3); c.fillStyle = P.paper; c.beginPath(); c.roundRect(22, H - 398, tw + 44, px * 2.1, 8); c.fill(); write(c, t.slice(0, Math.round(t.length * cnt)), 44, H - 398 + px * 1.05, px, { col: P.ink, align: 'left' }); c.globalAlpha = 1; }
  }, { ppu: 1.6, y: .3, order: 2, state: { c: 0, n: 0, b: 0 } }), 2);
  // the rest of the city steps back: paper over everything but the nine squares
  const dim = ord(floorInk(M, M, (c, w, h) => { c.fillStyle = P.paper; c.fillRect(0, 0, w, h); c.clearRect(H - 3 * C4, H + C4, 3 * C4, 3 * C4); }, { ppu: 1, y: .6, order: 3 }), 3);
  // round the markers, drawn fine: the cells' numbers, the nine squares, the cars inside, the ruler lines, the labels
  const RX0 = -600, RZ0 = -30, RW = 920, RD = 500;
  const det = ord(floorInk(RW, RD, (c, w, h, st) => {
    const s = st || { g: 0, sq: 0, nine: 0, rule: 0, two: 0, l1: 0, l2: 0, ms: 0 }, X = (x) => x - RX0, Z = (z) => z - RZ0;
    if (s.nine > 0) for (let j = 1; j <= 3; j++) for (let i = 1; i <= 3; i++) {
      const mid = i === 2 && j === 2, a = mid ? clamp01(s.nine / .12) : clamp01((s.nine - .12) / .88 * 1.7 - (Math.abs(i - 2) + Math.abs(j - 2)) * .18); if (a <= 0) continue;
      const [x, z] = cell(i, j); c.globalAlpha = a; c.fillStyle = 'rgba(79, 209, 197, .30)'; c.fillRect(X(x), Z(z), C4, C4); c.strokeStyle = P.teal; c.lineWidth = 1.3; c.strokeRect(X(x) + .65, Z(z) + .65, C4 - 1.3, C4 - 1.3); c.globalAlpha = 1;
    }
    if (s.sq > 0) { const [x, z] = cell(3, 1); c.globalAlpha = s.sq; c.fillStyle = 'rgba(79, 209, 197, .22)'; c.fillRect(X(x), Z(z), C4, C4); c.strokeStyle = P.teal; c.lineWidth = 1.8; c.strokeRect(X(x) + .9, Z(z) + .9, C4 - 1.8, C4 - 1.8); c.globalAlpha = 1; }
    if (s.g > 0) { c.globalAlpha = s.g; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const [x, z] = cell(i, j); write(c, num(i, j), X(x) + 5, Z(z) + 10, 8.6, { col: i === 2 && j === 2 ? P.ink : P.inkSoft, align: 'left' }); } c.globalAlpha = 1; }
    cars.forEach((q, k) => { const keep = k < 2 ? 1 : 1 - s.two; if (s.rule <= 0 || keep <= 0) return; const f = clamp01(s.rule * 1.5 - k * .1), near = k < 2 && s.two > .5; c.globalAlpha = keep; c.strokeStyle = k === 0 && near ? P.teal : P.inkSoft; c.lineWidth = near ? 1.7 : 1; c.beginPath(); c.moveTo(X(MK[0]), Z(MK[1])); c.lineTo(X(MK[0] + (q.x - MK[0]) * f), Z(MK[1] + (q.z - MK[1]) * f)); c.stroke(); c.globalAlpha = 1; });
    cars.forEach((q, k) => { const keep = k < 2 ? 1 : 1 - s.two * .85, inSq = (k === 0 || k === 2 || k === 3) && s.sq > .5, near = k < 2 && s.two > .5; c.globalAlpha = keep; c.fillStyle = (k === 0 && near) || inSq ? P.teal : P.ink; c.beginPath(); c.arc(X(q.x), Z(q.z), near ? 6.2 : 4.6, 0, 6.3); c.fill(); c.globalAlpha = 1; });
    c.fillStyle = P.teal; c.beginPath(); c.arc(X(MK[0] + 16), Z(MK[1]), 12.5, 0, 6.3); c.fill(); c.fillStyle = P.ink; c.beginPath(); c.roundRect(X(MK[0] - 16) - 11.5, Z(MK[1]) - 11.5, 23, 23, 4); c.fill();
    const label = (t, k, x, z, col, px) => { if (k <= 0) return; const tw = textW(t, px, { face: 'code' }); c.fillStyle = P.paper; c.globalAlpha = .93; c.beginPath(); c.roundRect(X(x) - 7, Z(z) - px * .95, tw + 14, px * 1.9, 4); c.fill(); c.globalAlpha = 1; write(c, t.slice(0, Math.round(t.length * k)), X(x), Z(z), px, { col, align: 'left' }); };
    label('714 · 1,100 m', s.l1, cars[0].x + 14, cars[0].z - 17, P.teal, 15); label('809 · 1,500 m', s.l2, cars[1].x - 186, cars[1].z + 27, P.ink, 15); label('1.2 ms', s.ms, -516, 44, P.teal, 22);
  }, { ppu: 4, y: .9, order: 4, state: { g: 0, sq: 0, nine: 0, rule: 0, two: 0, l1: 0, l2: 0, ms: 0 } }), 4);
  det.position.x = RX0 + RW / 2; det.position.z = RZ0 + RD / 2;
  // the column beside the marker's piece: the digits stacking up, then the sorted list
  const rows = ['2031', '2103', '2110', '2112', '2113', '2113', '2113', '2120', '2122', '2131', '2132', '2201', '2210', '2213', '2230'];
  const colm = ord(floorInk(225, 590, (c, w, h, st) => {
    const s = st || { stack: 0, list: 0, run: 0 }; c.fillStyle = P.paper; c.strokeStyle = P.gridMajor; c.lineWidth = 1.4; c.beginPath(); c.roundRect(1, 1, w - 2, h - 2, 8); c.fill(); c.stroke();
    if (s.list <= 0) ['2', '21', '213', '2130'].forEach((t, i) => { const k = clamp01(s.stack - i); if (k > 0) write(c, t.slice(0, Math.max(1, Math.round(t.length * k))), 30, 78 + i * 82, 40, { col: i === 3 && s.stack >= 4 ? P.ink : P.inkSoft, align: 'left' }); });
    else rows.slice(0, Math.round(rows.length * s.list)).forEach((t, i) => { const hit = t === '2113' && s.run > .5, y = 36 + i * 37; if (hit) { c.fillStyle = 'rgba(79, 209, 197, .28)'; c.fillRect(14, y - 17, w - 28, 34); } write(c, t, 34, y, 19, { col: hit ? P.teal : P.inkSoft, align: 'left' }); });
  }, { ppu: 3, y: 1.2, order: 5, state: { stack: 0, list: 0, run: 0 } }), 5);
  colm.position.x = -767.5; colm.position.z = 190;
  for (const m of [dots, cuts, dim, det, colm]) { m.userData.dim = 0; g.add(m); }
  g.userData.k = { dots, cuts, dim, det, colm }; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, q = (v, n) => Math.round(clamp01(v) * n) / n, cut = Math.max(0, Math.min(4, ch.cut || 0));
  k.dots.visible = ch.dots > .01; k.dots.material.opacity = clamp01(ch.dots);
  redecal(k.cuts, { c: Math.round(cut * 40) / 40, n: q(ch.count, 11), b: q(ch.nine * 4, 8) });
  k.dim.visible = ch.dark > .01; k.dim.material.opacity = .86 * clamp01(ch.dark);
  redecal(k.det, { g: q((cut - 3.4) / .6, 8), sq: q(ch.sq, 6), nine: q(ch.nine, 50), rule: q(ch.rule, 40), two: q(ch.two, 10), l1: q(ch.lab1, 13), l2: q(ch.lab2, 13), ms: q(ch.ms, 6) });
  redecal(k.colm, { stack: Math.round(Math.max(0, Math.min(4, ch.stack || 0)) * 8) / 8, list: q(ch.list, 15), run: ch.run > .5 ? 1 : 0 }); k.colm.visible = ch.col > .01; k.colm.material.opacity = clamp01(ch.col);
}
