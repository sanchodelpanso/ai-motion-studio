// A row of Postgres: a heavy slab (a Blender model) with its two lines printed large on top; its far edge is kept clear
// for the lock bar. table (1 → 0): the whole table of cars, small, before one row is picked out. row (0 → 1) types the cars' row, "714 · free"; taken (0 → 1) types
// what it becomes, "→ 714 · taken"; ride (0 → 1) types the ride written under it; read (0 → 1) rules under "free",
// read2 under "taken". glow (0 → 1): what is written is lit teal (it is on disk: it shows in the dark).
function build(p) {
  const g = model(String(p.src)); g.name = 'pgrow';
  const W = 680, D = 260, px = 33, A = String(p.a ?? '714 · free'), Bt = String(p.b ?? ' → 714 · taken'), R = String(p.r ?? '9042 · car 714 · active');
  const draw = (glow) => (c, w, h, st) => {
    const s = st || { a: 0, b: 0, r: 0, u: 0, u2: 0, t: 0, k: 0 }, ink = glow ? '#8FF5E8' : P.ink, soft = glow ? '#4FD1C5' : P.inkSoft, x0 = 28, y1 = 108, y2 = 194;
    const type = (t, k) => t.slice(0, Math.round(t.length * k));
    if (!glow) { c.globalAlpha = 1 - s.t; c.fillStyle = P.gridMajor; c.fillRect(x0, 150, w - 2 * x0, 1.2); c.globalAlpha = 1; }
    // the table it is one row of: the cars, small, before the one row is picked out
    if (s.t > .01 && !glow) { c.globalAlpha = s.t; [['711', 'taken'], ['712', 'free'], ['713', 'taken'], ['714', 'free'], ['715', 'taken'], ['716', 'free'], ['717', 'free'], ['718', 'taken']].forEach(([n, v], i) => { const cx = x0 + (i % 2) * 330, cy = 62 + Math.floor(i / 2) * 50; write(c, `${n} · ${v}`, cx, cy, 19, { col: n === '714' ? P.ink : P.inkSoft }); });
      if (s.k > .01) { c.globalAlpha = s.t * s.k; c.strokeStyle = P.ink; c.lineWidth = 1.8; c.beginPath(); c.roundRect(x0 + 330 - 10, 112 - 17, textW('714 · free', 19) + 20, 34, 5); c.stroke(); }
      c.globalAlpha = 1; }
    if (!glow) c.globalAlpha = 1 - s.t;
    const wa = textW(A, px), w714 = textW('714 · ', px);
    write(c, type(A, s.a), x0, y1, px, { col: s.b > .99 ? soft : ink }); write(c, type(Bt, s.b), x0 + wa, y1, px, { col: ink });
    write(c, type(R, s.r), x0, y2, px, { col: ink });
    if (s.u > .01 && !glow) { c.fillStyle = P.teal; c.fillRect(x0 + w714, y1 + px * .78, (wa - w714) * s.u, 3.2); }
    c.globalAlpha = 1;
    if (s.u2 > .01 && !glow) { const wb = textW(Bt, px), wt = textW('taken', px); c.fillStyle = P.ink; c.fillRect(x0 + wa + wb - wt, y1 + px * .78, wt * s.u2, 4.6); }
  };
  const t = decal(W, D, draw(false), { y: 74.25, state: { a: 0, b: 0, r: 0, u: 0, u2: 0 }, ppu: 6 });
  const gl = decal(W, D, draw(true), { y: 74.5, lit: false, glow: 1.5, state: { a: 0, b: 0, r: 0, u: 0, u2: 0 }, ppu: 6 }); gl.material.opacity = 0; gl.renderOrder = 3;
  const halo = pool(P.tealGlow, 900, 0); halo.position.y = .2;
  g.add(t, gl, halo); g.userData.k = { t, gl, halo }; return g;
}
function update(g, p, ch) {
  const k = g.userData.k, q = (v, n) => Math.round(clamp01(v) * n) / n, st = { a: q(ch.row, 12), b: q(ch.taken, 16), r: q(ch.ride, 26), u: q(ch.read, 20), u2: q(ch.read2, 20), t: q(ch.table, 16), k: q(ch.pick, 8) }, gl = clamp01(ch.glow);
  redecal(k.t, st); k.gl.visible = gl > .01; if (gl > .01) redecal(k.gl, st); k.gl.material.opacity = gl; k.halo.material.opacity = .1 * gl;
}
