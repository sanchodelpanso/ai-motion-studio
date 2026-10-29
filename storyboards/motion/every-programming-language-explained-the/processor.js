// processor in Neon HUD Glass: a CPU die seen front-on, a glass square with pins on every side. ch.open lifts its lid
// off the core, where the register the values pass through sits; ch.pulse flashes the core white-hot as it executes.
function draw(c, p, ch, x) {
  const inn = clamp(ch.in), open = clamp(ch.open), pulse = clamp(ch.pulse);
  if (inn <= 0) return;
  const S = 140, N = 10, PIN = 22, CH = 16, C = 82;   // the die's half-size, pins per side, pin length, chamfer, the core's half-size
  for (let side = 0; side < 4; side++) for (let i = 0; i < N; i++) {
    const u = -S + (i + .5) * (2 * S / N), pk = clamp(inn * 1.8 - .5 - (i / N) * .3);
    const seg2 = side === 0 ? [[u, -S], [u, -S - PIN]] : side === 1 ? [[S, u], [S + PIN, u]] : side === 2 ? [[u, S], [u, S + PIN]] : [[-S, u], [-S - PIN, u]];
    hudPath(c, seg2, pk, { col: P.muted, lw: 2, bloom: 0, head: false });
  }
  c.save(); c.globalAlpha = .3 * clamp(inn * 1.5); c.fillStyle = P.glass; c.fillRect(-S, -S, 2 * S, 2 * S); c.restore();
  hudPath(c, [[-S + CH, -S], [S, -S], [S, S], [-S, S], [-S, -S + CH]], inn, { closed: true, lw: 1.5 });
  // the core, with traces out to the pins and the register's socket at its centre
  const ca = clamp(open * 1.5);
  if (ca > 0) {
    hudPath(c, [[-C, -C], [C, -C], [C, C], [-C, C]], ca, { closed: true, lw: 1.2 });
    for (let i = 0; i < 6; i++) {
      const u = -C + 14 + i * ((2 * C - 28) / 5), q = clamp(ca * 1.4 - .4);
      hudPath(c, [[u, -C], [u, -S + 8]], q, { col: P.structure, lw: 1, bloom: 0, head: false });
      hudPath(c, [[u, C], [u, S - 8]], q, { col: P.structure, lw: 1, bloom: 0, head: false });
      hudPath(c, [[-C, u], [-S + 8, u]], q, { col: P.structure, lw: 1, bloom: 0, head: false });
      hudPath(c, [[C, u], [S - 8, u]], q, { col: P.structure, lw: 1, bloom: 0, head: false });
    }
    brackets(c, 0, 0, 1, { w: 150, h: 92, col: P.muted, a: ca, len: 10, lw: 1 });
  }
  // the lid: a glass plate over the core that lifts off as it opens
  if (open < 1) {
    const dy = -eio(open) * 190, la = 1 - clamp(open * 1.25), L = C + 8;
    c.save(); c.globalAlpha = .45 * la * clamp(inn * 1.5); c.fillStyle = P.glass; c.fillRect(-L, -L + dy, 2 * L, 2 * L); c.restore();
    hudPath(c, [[-L, -L + dy], [L, -L + dy], [L, L + dy], [-L, L + dy]], clamp(inn * 1.6 - .6), { closed: true, a: la });
    for (let i = 1; i < 7; i++) {
      const u = -L + i * (2 * L / 7);
      hudPath(c, [[u, -L + dy + 10], [u, L + dy - 10]], clamp(inn * 2 - 1), { col: P.structure, a: la, lw: 1, bloom: 0, head: false });
    }
  }
  if (pulse > 0 && pulse < 1)
    hudPath(c, [[-C, -C], [C, -C], [C, C], [-C, C]], 1, { closed: true, col: P.hot, a: Math.sin(Math.PI * pulse), lw: 2.5, bloom: 2, head: false });
}
