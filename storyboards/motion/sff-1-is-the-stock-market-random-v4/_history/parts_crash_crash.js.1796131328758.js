// Scene 1's opening (references 1a, 1b): the obsidian sheet with Monday's fall, lit crimson, and the page under it once
// the sheet peels away. One geometry for both: the same line is light on the dark sheet and ink on the paper.
const _CR = { x0: 778, y0: 352, dy: 410, dx: 60, step: 34, gx0: 220, gx1: 1430, gy0: 290, gy1: 765, gs: 95 };
const _CR_BEFORE = [2355.09, 2246.74];     // Thursday's and Friday's close (the text above stays clear of the line)
const _CR_AFTER = [1841.01, 2027.85, 1950.43, 1950.76, 1793.93, 1846.49, 1846.82, 1938.33, 1993.53, 2014.09, 1963.53, 1945.29, 1985.41, 1959.05, 1900.2, 1878.15, 1899.2, 1960.21, 1935.01, 1949.1, 1922.25, 1939.16, 1895.39, 1913.63, 1923.08, 1963.53, 1946.95, 1910.48, 1833.55, 1842.34, 1848.97, 1776.53, 1766.74, 1812.17, 1868.37, 1902.52, 1855.44, 1867.04, 1932.86, 1941.48, 1974.47, 1924.4, 1975.3, 1990.38, 1978.45, 2005.64, 1999.67, 1942.97, 1926.89, 1950.1, 1938.83, 2015.25, 2031.5, 2037.8, 2051.89, 1911.31, 1945.13, 1928.55, 1924.73, 1916.11, 1956.07, 1963.86, 1936.34];
function _crY(pct) { return _CR.y0 - pct / 22.61 * _CR.dy; }
function _crBefore() { return _CR_BEFORE.map((v, i) => [_CR.x0 - _CR.step * (_CR_BEFORE.length - 1 - i), _crY((v / 2246.74 - 1) * 100)]); }
function _crFall() { const out = []; for (let i = 0; i <= 78; i++) { const u = i / 78; out.push([_CR.x0 + _CR.dx * u, _crY(crashAt(u))]); } return out; }
function _crAfter() { const end = _CR.x0 + _CR.dx; return [[end, _crY(-22.61)], ..._CR_AFTER.slice(0, 46).map((v, i) => [end + 12 * (i + 1), _crY((v / 2246.74 - 1) * 100)])]; }
function _crGrid(c, col, a) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
  for (let x = _CR.gx0; x <= _CR.gx1 + 1; x += _CR.gs) { c.moveTo(Math.round(x) + .5, _CR.gy0); c.lineTo(Math.round(x) + .5, _CR.gy1); }
  for (let y = _CR.gy0; y <= _CR.gy1 + 1; y += _CR.gs) { c.moveTo(_CR.gx0, Math.round(y) + .5); c.lineTo(_CR.gx1, Math.round(y) + .5); }
  c.stroke(); c.restore();
}
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const pk = clamp(ch.peel || 0), ln = clamp(ch.line || 0), pre = clamp(ch.pre === undefined ? 1 : ch.pre), tg = clamp(ch.tag || 0), dt = clamp(ch.date || 0), fg = clamp(ch.fig || 0);
  const before = _crBefore(), fall = _crFall(), after = _crAfter(), pg = clamp(ch.page === undefined ? 1 : ch.page);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the page under the sheet: the same fall in crimson ink on a printed grid, and the days after it
  if (pk > 0 && pg > 0) {
    c.save(); c.globalAlpha *= pg;
    _crGrid(c, DESK.gridInk, .75);
    inkLine(c, before, { col: DESK.crimson, lw: 5.5 }); inkLine(c, fall, { col: DESK.crimson, lw: 6 });
    const af = clamp(ch.after === undefined ? 1 : ch.after); c.save(); c.globalAlpha *= .75; inkLine(c, after, { col: DESK.crimson, lw: 2.6, k: af }); c.restore();
    caps2(c, 'The Dow · autumn 1987', after[after.length - 1][0], _crY(-22.61) + 62, { size: 30, w: 400, align: 'right', a: clamp(af * 3 - 2) });
    c.restore();
  }
  // the obsidian sheet, peeling away from the right
  peel(c, pk, {}, (g) => {
    g.fillStyle = DESK.night; g.fillRect(0, 0, W, H);
    const fl = _asset('sff-floor'), ft = (x && x.t) || 0; if (fl && fl.img) { g.save(); g.globalAlpha = .34 * clamp(ch.floor === undefined ? 1 : ch.floor); pic(g, 'sff-floor', W / 2 + Math.sin(ft * .07) * 14, H / 2 + 20, W * (1.08 + .012 * Math.sin(ft * .05)), H * (1.08 + .012 * Math.sin(ft * .05)), { a: 1, depth: 0 }); g.restore(); }
    const v = g.createRadialGradient(W * .5, H * .5, 120, W * .5, H * .5, W * .68); v.addColorStop(0, 'rgba(7,11,14,.25)'); v.addColorStop(1, 'rgba(3,5,7,.9)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    _crGrid(g, '#59626A', .8);
    // the date and the figure
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#C5364B';
    try { g.letterSpacing = '1px'; } catch (e) {}
    g.globalAlpha = dt; g.font = SANS(54, 400); g.fillText('MONDAY, 19 OCT 1987', 812, 112);
    g.globalAlpha = fg; g.font = SANS(112, 600); try { g.letterSpacing = '-2px'; } catch (e) {} g.fillText('−22.6%', 812, 210 + 8 * (1 - fg));
    g.restore();
    // the days before, the ring at Friday's close, the fall
    glowLine(g, before, { lw: 6, glow: 18, k: pre, a: .95 });
    glowLine(g, fall, { lw: 9, glow: 34, k: ln });
    if (ln > 0 && ln < 1) { const q = fall[Math.round((fall.length - 1) * ln)]; g.save(); g.shadowColor = '#F0495C'; g.shadowBlur = 26; g.fillStyle = '#FFE3E5'; g.beginPath(); g.arc(q[0], q[1], 5, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.save(); g.globalAlpha = pre; g.strokeStyle = '#F4EFE4'; g.lineWidth = 2.6; g.fillStyle = DESK.night; g.beginPath(); g.arc(_CR.x0, _CR.y0, 15, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore();
    // the coin's worst day in ten years, marked where it would have stopped
    if (tg > 0) {
      const ty = _crY(-3.2), bx1 = _CR.x0 - 22, bw = 540, by = 515, te = 1 - Math.pow(1 - tg, 3);
      g.save(); g.globalAlpha = tg; g.strokeStyle = '#F4EFE4'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(_CR.x0 - 4, ty); g.lineTo(_CR.x0 + 34, ty); g.stroke();
      g.beginPath(); g.moveTo(bx1, ty); g.lineTo(_CR.x0 - 4, ty); g.moveTo(bx1, ty); g.lineTo(bx1, by); g.stroke();
      g.translate(-18 * (1 - te), 0);
      g.lineWidth = 2; g.strokeRect(bx1 - bw + .5, by + .5, bw, 74); g.fillStyle = '#E9E1CF'; g.fillRect(bx1 - bw, by + 76, bw, 74);
      g.textBaseline = 'middle'; g.textAlign = 'left'; try { g.letterSpacing = '.5px'; } catch (e) {}
      g.font = SANS(41, 500); g.fillStyle = '#F4EFE4'; g.fillText('A COIN · TEN YEARS', bx1 - bw + 26, by + 39);
      g.fillStyle = '#17191B'; g.fillText('WORST DAY  −3.2%', bx1 - bw + 26, by + 115);
      g.restore();
    }
    // what the bell curve allows over longer waits (mean + z·sigma for 252,000 days and for 5 trillion), marked on the fall
    [[clamp(ch.w1k || 0), -4.1, 'ONCE IN 1,000 YEARS', '−4.1%', 452], [clamp(ch.wuni || 0), -6.6, 'ONCE IN THE UNIVERSE\'S LIFE', '−6.6%', 540]].forEach(([k, pct, name, val, ry]) => {
      if (k <= 0) return; const ly = _crY(pct), te = 1 - Math.pow(1 - k, 3);
      g.save(); g.globalAlpha = k; g.strokeStyle = '#F4EFE4'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(_CR.x0 + 2, ly); g.lineTo(_CR.x0 + 96, ly); g.lineTo(908, ry); g.lineTo(928, ry); g.stroke();
      g.translate(18 * (1 - te), 0); g.textBaseline = 'middle'; g.textAlign = 'left'; try { g.letterSpacing = '.5px'; } catch (e) {}
      g.font = SANS(36, 400); g.fillStyle = '#CFC8B8'; g.fillText(name, 942, ry + 1); const nw = g.measureText(name).width; g.font = SANS(40, 600); g.fillStyle = '#F4EFE4'; g.fillText(val, 942 + nw + 26, ry + 1);
      g.restore();
    });
  });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
