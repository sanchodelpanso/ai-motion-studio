// The coin model as a Galton board (3Blue1Brown's picture of the central limit theorem): a coin day is a cobalt ball falling
// through twenty rows of brass pegs, each bounce one flip of ±0.2%, landing at its total in the coin's tubes (coindays' bars,
// 0.4% apart, the same seed). Drawn in coindays' own frame: place this node exactly as the coin's pile.
const _gX = v => 800 + v * 105, _gB = 770, _gH = 500, _gN = 2528;
const _gPath = d => { const s = [0]; for (let k = 0; k < 20; k++) s.push(s[k] + flip(31 + d * 31, k)); return s; };
const _gRank = (() => { const seen = {}, o = []; for (let d = 0; d < _gN; d++) { const t = coinDay(31, d, 20); o.push(seen[t] || 0); seen[t] = (seen[t] || 0) + 1; } return o; })();
function draw(c, p, ch, x) {
  const a = eout(clamp(ch.in || 0)); if (a <= 0) return;
  const top = p.top || 60, rh = p.rowH || 15.5, pr = p.pegR || 5.5, br = p.ballR || 10, rows = ch.rows == null ? 20 : ch.rows, ymax = Math.max(1, ch.ymax || 650), bh = _gH / ymax;
  const rowY = k => top + k * rh, rest = k => rowY(k) - pr - br + 1, sx = s => _gX(s * .2), land = d => _gB - (_gRank[d] + .5) * bh;
  const place = (d, u, s) => {
    if (u < 1) return [sx(0), lerp(top - 70, rest(0), u * u)];
    if (u < 21) { const k = Math.min(19, Math.floor(u - 1)), f = u - 1 - k, y0 = rest(k), y1 = k < 19 ? rest(k + 1) : rowY(19) + rh; return [lerp(sx(s[k]), sx(s[k + 1]), eio(f)), lerp(y0, y1, f) - rh * .5 * Math.sin(Math.PI * f)]; }
    const f = clamp(u - 21); return [sx(s[20]), lerp(rowY(19) + rh, land(d), f * f)];
  };
  c.save(); c.globalAlpha *= a;
  // the hopper
  const hp = eout(clamp(ch.hopper == null ? 1 : ch.hopper));
  if (hp > 0) { c.save(); c.globalAlpha *= hp; c.strokeStyle = '#CFC8BB'; c.lineWidth = 2; c.beginPath(); c.moveTo(sx(0) - 46, top - 96); c.lineTo(sx(0) - 12, top - 58); c.moveTo(sx(0) + 46, top - 96); c.lineTo(sx(0) + 12, top - 58); c.stroke(); c.restore(); }
  // each nail's coin, seen: a small paddle that swings to the left or to the right on the nail's own clock (SC 09 holds
  // them all one way); under the nails, so the nail is its pivot
  const now = (x && x.t) || 0, sw = l => l * l * (3 - 2 * l);
  c.save(); c.lineCap = 'round'; c.strokeStyle = '#A8A296'; c.lineWidth = Math.max(2.4, pr * .62);
  for (let k = 0; k < 20; k++) { const ra = clamp(rows - k); if (ra <= 0) break; c.globalAlpha = a * ra * .9; c.beginPath(); for (let s = -k; s <= k; s += 2) { const i = k * 43 + s + 20, T = .6 + 1.1 * hash(i, 91), ph = now / T + hash(i, 92) * 7, st = n => (hash(i * 31 + 5, n) < .5 ? -1 : 1), fr = ph - Math.floor(ph), sd = lerp(st(Math.floor(ph) - 1), st(Math.floor(ph)), sw(clamp(fr * T / .16))), an = sd * Math.PI / 4, dx = pr * 1.25 * Math.sin(an), dy = pr * 1.25 * Math.cos(an); c.moveTo(sx(s) - dx, rowY(k) - dy); c.lineTo(sx(s) + dx, rowY(k) + dy); } c.stroke(); }
  c.restore();
  // the pegs, row by row
  for (let k = 0; k < 20; k++) { const ra = clamp(rows - k); if (ra <= 0) break; for (let s = -k; s <= k; s += 2) peg(c, sx(s), rowY(k), pr * (.6 + .4 * eout(ra)), ra); }
  // one flip, two places: the top peg's two ways down, half and half
  const tw = eout(clamp(ch.two || 0));
  if (tw > 0) for (const dir of [-1, 1]) {
    c.save(); c.globalAlpha *= tw; c.setLineDash([4, 4]); c.strokeStyle = P.cobalt; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx(0), rest(0)); c.quadraticCurveTo(sx(dir * .7), rest(0) - 16, sx(dir), rest(1)); c.stroke(); c.restore();
    ball(c, sx(dir), rest(1), br, 'cobalt', tw * .35, false);
    num(c, (dir < 0 ? '−' : '+') + '0.2%', sx(dir) + dir * 16, rest(1) - 18, { size: 15, col: P.cobalt, align: dir < 0 ? 'right' : 'left', w: 600, a: tw });
    caps(c, '50%', sx(dir) + dir * 16, rest(1) + 2, { size: 11, col: P.muted, align: dir < 0 ? 'right' : 'left', track: 2, w: 700, a: tw });
  }
  // a path lit: day 0's twenty bounces, start to tube
  const pth = clamp(ch.path || 0);
  if (pth > 0) { const s = _gPath(0); c.save(); c.strokeStyle = P.cobalt; c.lineWidth = 3; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); const m = 22 * pth; for (let u = 0; u <= m; u += .05) { const [px, py] = place(0, u, s); u ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.restore(); }
  // a braid: thirty days' paths, most wandering into the middle tubes
  const bd = clamp(ch.braid || 0);
  if (bd > 0) for (let j = 0; j < 30; j++) { const pa = clamp(bd * 1.6 - j / 30 * .6); if (pa <= 0) continue; const s = _gPath(10 + j); c.save(); c.globalAlpha *= .28 * Math.min(1, pa * 3); c.strokeStyle = P.cobalt; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); for (let u = 0; u <= 22 * pa; u += .1) { const [qx, qy] = place(10 + j, u, s); u ? c.lineTo(qx, qy) : c.moveTo(qx, qy); } c.stroke(); c.restore(); }
  // the lone path: all twenty pushes agree, down the edge to the far tube
  const ln = clamp(ch.lone || 0);
  if (ln > 0) {
    const s = [0]; for (let k = 0; k < 20; k++) s.push(-(k + 1));
    c.save(); c.strokeStyle = P.ink; c.lineWidth = 2.6; c.setLineDash([7, 5]); c.lineJoin = 'round'; c.beginPath(); for (let u = 0; u <= 22 * ln; u += .1) { const [qx, qy] = place(0, u, s); u ? c.lineTo(qx, qy) : c.moveTo(qx, qy); } c.stroke(); c.restore();
    const la = clamp(ln * 3 - 2); if (la > 0) caps(c, 'All 20 pushes agree: about 1 day in a million', p.loneX || 250, p.loneY || 890, { size: 26, col: P.ink, align: 'left', track: 2.5, w: 700, a: la });
  }
  // the rain: balls released in order, each taking `fl` releases to fall
  const rn = ch.rain || 0, fl = p.flight || 380, st = p.start || 4;
  if (rn > st) for (let o = Math.max(st, Math.floor(rn - fl)); o <= Math.min(_gN - 1, Math.floor(rn)); o++) { const u = (rn - o) / fl * 22; if (u <= 0 || u >= 22 || (o % (p.every || 1))) continue; const [px, py] = place(o, u, _gPath(o)); ball(c, px, py, br * .85, 'cobalt', 1, false); }
  // the featured days, one at a time; the first tags each bounce
  let cur = -1;
  for (let j = 0; j < 4; j++) {
    const u = ch['f' + j] || 0; if (u <= 0 || u >= 22) continue; cur = j; const s = _gPath(j), [px, py] = place(j, u, s);
    if (j === 0 && p.tags !== false) for (let k = 0; k < 20; k++) { const ta = clamp(1 - (u - (k + 1.6)) / 1.6) * clamp((u - (k + 1)) * 3); if (ta <= 0) continue; const dr = s[k + 1] - s[k], gx = sx(s[k]) + dr * 30, gy = rowY(k) + rh * .5; c.save(); c.globalAlpha *= ta * .92; c.fillStyle = P.slip; c.beginPath(); c.roundRect(gx - (dr > 0 ? 4 : 42), gy - 12, 46, 24, 12); c.fill(); c.restore(); num(c, (dr > 0 ? '+' : '−') + '0.2', gx + (dr > 0 ? 0 : 0), gy, { size: 19, col: dr > 0 ? P.cobalt : P.stoneDark, align: dr > 0 ? 'left' : 'right', w: 600, a: ta }); }
    ball(c, px, py, br, 'cobalt', 1, false);
  }
  // the lit day's twenty flips as one line: + − + … = total
  const lnA = eout(clamp(ch.line || 0));
  if (lnA > 0) { const s = _gPath(0); let txt = '', tot = 0; for (let k = 0; k < 20; k++) { const d0 = s[k + 1] - s[k]; tot += d0 * .2; txt += (d0 > 0 ? '+' : '−') + (k < 19 ? ' ' : ''); } num(c, txt + '  = ' + sgn(tot, 1), _gX(0), p.lineY || 975, { size: p.lineSize || 54, col: P.cobalt, align: 'center', w: 600, a: lnA }); }
  // the count of coin days landed
  const cnt = eout(clamp(ch.count || 0));
  if (cnt > 0) { let n = 0; for (let j = 0; j < 4; j++) if ((ch['f' + j] || 0) >= 22) n++; if (rn > st) n = Math.max(n, Math.min(_gN, Math.floor(rn - fl) + 1)); num(c, thou(n), p.countX || 1500, p.countY || _gB - 380, { size: 52, col: P.cobalt, align: 'right', w: 600, a: cnt }); caps(c, 'Coin days landed', p.countX || 1500, (p.countY || _gB - 380) + 40, { size: 17, col: P.muted, align: 'right', track: 2.5, w: 700, a: cnt }); }
  // the tally: the day's twenty flips as they happen, and their total
  const ta = eout(clamp(ch.tally || 0)), dShow = pth > 0 ? 0 : cur;
  if (ta > 0 && dShow >= 0) {
    const s = _gPath(dShow), u = pth > 0 ? 22 : (ch['f' + dShow] || 0), done = Math.max(0, Math.min(20, Math.floor(u - 1) + (u >= 21 ? 1 : 0))), tx = p.tallyX || 1300, ty = p.tallyY || top + 10, cw = 38, gp = 7;
    c.save(); c.globalAlpha *= ta; slip(c, tx + (5 * cw + 4 * gp) / 2, ty + 128, 5 * cw + 4 * gp + 40, 300, {}); c.restore();
    caps(c, 'One coin day', tx, ty, { size: 17, col: P.muted, track: 2.5, w: 700, a: ta });
    let tot = 0;
    for (let k = 0; k < 20; k++) {
      const cx = tx + (k % 5) * (cw + gp) + cw / 2, cy = ty + 34 + Math.floor(k / 5) * (cw + gp) + cw / 2;
      c.save(); c.globalAlpha *= ta; c.strokeStyle = P.slipEdge; c.lineWidth = 1; c.strokeRect(cx - cw / 2 + .5, cy - cw / 2 + .5, cw - 1, cw - 1); c.restore();
      if (k < done) { const dr = s[k + 1] - s[k]; tot += dr * .2; num(c, dr > 0 ? '+' : '−', cx, cy, { size: 26, col: dr > 0 ? P.cobalt : P.stoneDark, align: 'center', w: 600, a: ta }); }
    }
    num(c, '= ' + sgn(tot, 1), tx, ty + 236, { size: 40, col: P.ink, align: 'left', w: 600, a: ta * clamp(done / 2) });
  }
  c.restore();
}
