// The builds (2026-11-16 rebuild, chapter 6, scene 27): a column of build rows beside the code card, each with its result:
// BUILD 1 ✗ and its error code, BUILD 2 ✗, BUILD 3 ✗, then each error fixed (its mark turns to a green tick), BUILD 4 ✓
// PASSED. params: rows [[label, code], …] (the failed builds' errors). channels: n 0 → N+1 rows appear in turn (the last
// is the pass); fixed 0 → N the failed rows turn green in turn.
const __bdK = { CARD: '#ffffff', SIDE: '#dcd4c4', INK: '#26282c', SOFT: '#6f695d', RED: '#e0343f', GRN: '#2fa266' };
function build(p) {
  const g = new THREE.Group(), U = {}, rows = Array.isArray(p.rows) && p.rows.length ? p.rows : [['E0382', 'use of moved value'], ['E0499', 'two mutable borrows'], ['E0597', 'does not live long enough']];
  U.rows = rows; const H = 44 * (rows.length + 1) + 20;
  U.card = card(300, H, (c, W, D, s) => { s = s || {}; const n = s.n || 0, f = s.f || 0;
    rows.forEach(([code, what], i) => { const a = __bdC(n - i); if (a <= .01) return; const y = 14 + i * 44, ok = __bdC(f - i) > .5; c.save(); c.globalAlpha = a;
      txt(c, `BUILD ${i + 1}`, 14, y + 15, 15, { font: 'cond', weight: 800, col: __bdK.SOFT, base: 'middle', track: .12 });
      txt(c, ok ? '✓' : '✗', 100, y + 15, 20, { font: 'sans', weight: 800, col: ok ? __bdK.GRN : __bdK.RED, align: 'center', base: 'middle' });
      txt(c, code, 120, y + 9, 13, { font: 'mono', weight: 700, col: ok ? __bdK.GRN : __bdK.RED, base: 'middle' }); txt(c, what, 120, y + 25, 11, { font: 'mono', weight: 500, col: __bdK.SOFT, base: 'middle', max: W - 132 }); c.restore(); });
    const a = __bdC(n - rows.length); if (a > .01) { const y = 14 + rows.length * 44; c.save(); c.globalAlpha = a; txt(c, `BUILD ${rows.length + 1}`, 14, y + 15, 15, { font: 'cond', weight: 800, col: __bdK.SOFT, base: 'middle', track: .12 }); txt(c, '✓', 100, y + 15, 20, { font: 'sans', weight: 800, col: __bdK.GRN, align: 'center', base: 'middle' }); txt(c, 'PASSED', 120, y + 15, 16, { font: 'cond', weight: 800, col: __bdK.GRN, base: 'middle', track: .14 }); c.restore(); }
  }, { t: 1.4, col: __bdK.CARD, side: __bdK.SIDE, r: 4, ppu: 8, state: {} });
  U.card.traverse(m => { if (m.isMesh && !m.userData.flat) m.castShadow = true; }); g.add(U.card);
  g.userData = U; return g;
}
function __bdC(v) { return Math.max(0, Math.min(1, v)); }
function update(g, p, ch) { const U = g.userData, on = __bdC(ch.on ?? 1); g.visible = on > .002; U.card.position.y = -6 * (1 - on); U.card.scale.setScalar(Math.max(.001, on)); reink(U.card.userData.print, { n: Math.round(Math.max(0, ch.n ?? 0) * 20) / 20, f: Math.round(Math.max(0, ch.fixed ?? 0) * 20) / 20 }); }
