// The coin's ten years on the Dow's own percent axis: one flip lands in only two places; a coin day is twenty flips of ±0.2%,
// added; 2,528 coin days pile up (bars at their exact totals, 0.4% apart), with a cobalt outline, the bell they come close to, and σ.
const _cdX = v => 800 + v * 105, _cdB = 770, _cdH = 500, _cdSEED = 31, _cdN = 2528;
const _cdDay = d => coinDay(_cdSEED, d, 20) * .2;
const _cdVals = (() => { const o = []; for (let k = -10; k <= 10; k++) o.push(+(k * .4).toFixed(1)); return o; })();
function draw(c, p, ch, x) {
  const out = 1 - eio(clamp(ch.out || 0)); if (out <= 0) return;
  c.save(); c.globalAlpha *= out;
  const ink = P.ink, mut = P.muted, cob = P.cobalt, ymax = Math.max(1, ch.ymax || 650), bh = _cdH / ymax * (p.vs || 1), ts = p.ts || 1;
  // the axis, like the Dow's
  const ax = eout(clamp(ch.axis || 0));
  if (ax > 0) {
    c.save(); c.globalAlpha *= ax;
    rule(c, _cdX(-5.5), _cdB, _cdX(5.5), _cdB, { col: mut, lw: 1.2 });
    for (const v of [-4, -2, 0, 2, 4]) { rule(c, _cdX(v), _cdB, _cdX(v), _cdB + 7, { col: mut, lw: 1.2 }); num(c, v === 0 ? '0%' : sgn(v, 0), _cdX(v), _cdB + 24, { size: 16 * ts, col: mut, align: 'center' }); }
    caps(c, 'Daily return', _cdX(0), _cdB + 54, { size: 15 * ts, col: P.inkSoft, align: 'center', track: 3 });
    c.restore();
  }
  // one flip: only two places
  const ns = Math.floor(ch.single || 0), sa = clamp(ch.stacks == null ? 1 : ch.stacks);
  if (ns > 0 && sa > 0) {
    let up = 0, dn = 0;
    for (let i = 0; i < ns; i++) { const u = flip(_cdSEED + 7777, i) > 0, n = u ? up++ : dn++, xx = _cdX(u ? .2 : -.2); c.save(); c.globalAlpha *= sa; c.fillStyle = P.stone; c.fillRect(xx - 19, _cdB - (n + 1) * 16 + 1, 38, 14); c.restore(); }
    caps(c, 'One flip: only two places', _cdX(0), _cdB - Math.max(up, dn) * 16 - 40, { size: 20 * ts, col: ink, align: 'center', track: 2.5, w: 700, a: sa * clamp(ns / 4) });
    num(c, '−0.2%', _cdX(-.2) - 26, _cdB - 22, { size: 18 * ts, col: mut, align: 'right', a: sa * clamp(ns / 3) });
    num(c, '+0.2%', _cdX(.2) + 26, _cdB - 22, { size: 18 * ts, col: mut, align: 'left', a: sa * clamp(ns / 3) });
  }
  // one coin day: twenty flips, added
  const dm = clamp(ch.demo || 0);
  if (dm > 0) {
    const shown = Math.floor(dm * 24), y = p.demoY || 300; let tot = 0;
    caps(c, 'One coin day = 20 flips of ±0.2%', _cdX(0), y - 52, { size: 20 * ts, col: ink, align: 'center', track: 2.5, w: 700, a: clamp(dm * 3) });
    for (let k = 0; k < Math.min(20, shown); k++) { const s = flip(_cdSEED, k); tot += s * .2; const xx = 538 + k * 26; arrow(c, xx, y + (s > 0 ? 13 : -13), xx, y + (s > 0 ? -13 : 13), 1, { col: P.stoneDark, lw: 2.4, head: true }); }
    if (shown >= 21) num(c, '= ' + sgn(tot, 1), 1068, y, { size: 32 * ts, col: ink, align: 'left', w: 600, a: clamp((dm * 24 - 21) / 2) });
  }
  // the pile of coin days (with tubes: glass tubes of cobalt balls, one ball a coin day while they are few)
  const nd = Math.max(0, Math.min(_cdN, ch.drop || 0)), gl = p.tubes ? eout(clamp(ch.glass == null ? 1 : ch.glass)) : 0;
  if (gl > 0) for (const v of _cdVals) tube(c, _cdX(v) - 19, 38, _cdB, (p.glassH || _cdH + 14) * gl);
  if (nd > 0) {
    const n = Math.floor(nd), h = {}; for (let d = 0; d < n; d++) { const v = _cdDay(d).toFixed(1); h[v] = (h[v] || 0) + 1; }
    c.fillStyle = P.stone;
    if (!p.outlineOnly) for (const v of _cdVals) {
      const k = v.toFixed(1); if (!h[k]) continue; const xx = _cdX(v), ht = Math.min(h[k] * bh, _cdH + 40);
      if (!p.tubes) { c.fillRect(xx - 19, _cdB - ht, 38, ht); continue; }
      const one = clamp((bh - 10) / 5), rr = Math.min(bh * .5, 16);
      if (one > 0) for (let q = 0; q < h[k]; q++) ball(c, xx, _cdB - (q + .5) * bh, rr, 'cobalt', one, q === 0);
      if (one < 1) ballStack(c, xx - 19, 38, _cdB, ht, 'cobalt', 1 - one, 9.5, h[k]);
    }
    // a few in the air
    if (p.air !== false) for (let d = n; d < Math.min(_cdN, n + 8); d++) { const f = clamp(nd - d + 1); if (f <= 0 || f >= 1) continue; const v = _cdDay(d), k = v.toFixed(1); c.save(); c.fillStyle = P.stoneDark; c.fillRect(_cdX(v) - 8, lerp(p.dropFrom || 260, _cdB - ((h[k] || 0) + 1) * bh, f * f) - 4, 16, 8); c.restore(); }
    const ol = eout(clamp(ch.outline || 0));
    if (ol > 0) {
      c.save(); c.strokeStyle = cob; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); let first = true; const m = Math.round(_cdVals.length * ol);
      for (let i = 0; i < m; i++) { const v = _cdVals[i], y = _cdB - Math.min((h[v.toFixed(1)] || 0) * bh, _cdH + 40); if (first) { c.moveTo(_cdX(v) - 21, _cdB); first = false; } c.lineTo(_cdX(v) - 21, y); c.lineTo(_cdX(v) + 21, y); }
      c.stroke(); c.restore();
    }
  }
  // the bell the coin days come close to (expected days per 0.4% step)
  const bl = clamp(ch.bell || 0);
  if (bl > 0) {
    const sf = ch.shift || 0, sq = ch.squeeze == null || ch.squeeze === 0 ? 1 : ch.squeeze, sg = .2 * Math.sqrt(20) * sq; c.save(); c.strokeStyle = cob; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath();
    const a = -5.5, b = lerp(-5.5, 5.5, bl); for (let v = a; v <= b + 1e-9; v += .02) { const X = _cdX(v), Y = _cdB - _cdN * .4 * npdf((v - sf) / sg) / sg * bh; v === a ? c.moveTo(X, Y) : c.lineTo(X, Y); } c.stroke(); c.restore();
  }
  // the ±σ band, as on the Dow's pile
  const bd = eout(clamp(ch.band || 0));
  if (bd > 0) { const sg1 = .2 * Math.sqrt(20) * bd, x0 = _cdX(-sg1), x1 = _cdX(sg1); c.save(); c.globalAlpha *= .16; c.fillStyle = cob; c.fillRect(x0, _cdB - _cdH, x1 - x0, _cdH); c.restore(); rule(c, x0, _cdB, x0, _cdB - _cdH, { col: cob, lw: 1.5 }); rule(c, x1, _cdB, x1, _cdB - _cdH, { col: cob, lw: 1.5 }); }
  // its two numbers: where the middle is, how wide it is
  const sf0 = ch.shift || 0, sq0 = ch.squeeze == null || ch.squeeze === 0 ? 1 : ch.squeeze, sg0 = .2 * Math.sqrt(20) * sq0, md = eout(clamp(ch.mid || 0)), wd = eout(clamp(ch.wide || 0)), ytop = _cdB - _cdN * .4 * npdf(0) / sg0 * bh;
  if (md > 0) { c.save(); c.setLineDash([6, 5]); rule(c, _cdX(sf0), _cdB, _cdX(sf0), _cdB - (_cdB - ytop + 40) * md, { col: cob, lw: 2.4 }); c.restore(); sym(c, 'μ', _cdX(sf0), ytop - 66, { size: 44 * ts, col: cob, align: 'center', a: md }); }   // the symbol, as on the Dow's pile (the voice says center, the mean)
  if (wd > 0) { const yw = _cdB - _cdN * .4 * npdf(1) / sg0 * bh, half = sg0 * 105 * wd; arrow(c, _cdX(sf0), yw, _cdX(sf0) + half, yw, 1, { col: cob, lw: 3, head: true }); arrow(c, _cdX(sf0), yw, _cdX(sf0) - half, yw, 1, { col: cob, lw: 3, head: true }); serif(c, '?', _cdX(sf0 + sg0) + 26, yw - 4, { size: 54 * ts, col: cob, align: 'left', w: 700, a: wd }); }   // the width, not yet a number (the voice says spread)
  const sga = eout(clamp(ch.sigma || 0));
  if (sga > 0) { c.save(); c.globalAlpha *= sga; c.fillStyle = cob; c.globalAlpha *= .12; c.fillRect(_cdX(0) - 80, _cdB + 76, 160, 34); c.restore(); num(c, 'σ = 0.89%', _cdX(0), _cdB + 93, { size: 24 * ts, col: cob, align: 'center', w: 600, a: sga }); }
  caps(c, p.title || 'The coin · 20 flips a day', _cdX(0), (p.labelY == null || p.labelY === 240) ? _cdB - _cdH - 30 : p.labelY, { size: 22 * ts, col: ink, align: 'center', track: 3, w: 700, a: eout(clamp(ch.label || 0)) });
  c.restore();
}
