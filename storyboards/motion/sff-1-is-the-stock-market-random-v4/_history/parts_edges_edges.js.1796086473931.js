// Scene 5 (references 5a–5d): the test at the edges. The bars and the bell stretched tall so the tails can be seen, the
// days beyond 3, 4 and 5 sigma as crimson balls, the counts on a slip over the middle; then obsidian, the sigma ruler
// running left past 20σ, and Monday's spike at 24.6σ.
const _ED = (() => { const days = []; RET.forEach((r, j) => { const z = (r - MU) / SIG; if (Math.abs(z) > 3) days.push({ j, r, z, az: Math.abs(z) }); }); days.sort((a, b) => a.r - b.r); let lx = -1e9, lv = 0; for (const d of days) { const px = 800 + d.r * 150; lv = px - lx < 21 ? lv + 1 : 0; d.lv = lv; lx = px; } return days; })();
const _ED_ROWS = [['>3σ', '7', '20'], ['>4σ', '0', '8'], ['>5σ', '0', '3']];
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), tall = ch.tall === undefined ? 1 : ch.tall, br = clamp(ch.bars || 0), cv = clamp(ch.curve || 0), sg = clamp(ch.sig || 0), dots = ch.dots || 0, sl = clamp(ch.slip || 0), rows = ch.rows || 0, fri = clamp(ch.fri || 0), dk = clamp(ch.dark || 0), ru = clamp(ch.ruler || 0), sp = clamp(ch.spike || 0), lab = clamp(ch.lab || 0);
  const ink = mixc('#2B2824', '#E9E1CF', dk), cob = mixc(DESK.cobalt, '#7FA0E8', dk), sx = (z) => h4X(MU + z * SIG);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the bars and the bell, stretched tall (the middle runs off the top of the frame; the tails become visible)
  if (br > 0) { c.save(); c.beginPath(); c.rect(-200, -400, 2000, 400 + H4.base + 2); c.clip(); h4Bars(c, { a: br, counts: Q4.cnt.map(n => n * tall) }); c.restore(); }
  h4Axis(c, { a: clamp(ch.axis === undefined ? 1 : ch.axis) * (1 - dk), title: 0, labels: 1 - sg });
  if (cv > 0) { c.save(); c.beginPath(); c.rect(-4000, -400, 8000, 400 + H4.base + 6); c.clip(); inkLine(c, h4BellPts().map(q => [q[0], H4.base - (H4.base - q[1]) * tall]), { col: cob, lw: 5, a: cv }); c.restore(); }
  // sigma's ticks and names, both sides
  if (sg > 0) for (let s = 3; s <= 5; s++) for (const sd of [-1, 1]) { const k = clamp(sg * 3 - (s - 3)); if (k <= 0) continue; c.save(); c.globalAlpha *= k * (1 - dk); c.strokeStyle = cob; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(sd * s), H4.base - 14); c.lineTo(sx(sd * s), H4.base + 16); c.stroke(); c.restore(); hand(c, s + 'σ', sx(sd * s), H4.base + 74, { size: 66, col: cob, align: 'center', a: k * (1 - dk) }); }
  // the days out there, each a ball at its own return: stone until counted, then crimson; ringed when over the line named
  if (dots > 0 || dk > 0) for (const d of _ED) {
    const px = h4X(d.r), bin = Q4.cnt[Q4.of[d.j]] * H4.hd * tall * br, py = H4.base - 20 - d.lv * 23 - Math.min(60, bin) * (1 - dk), lit = dots >= 1, th = dots >= 3 ? 5 : dots >= 2 ? 4 : 3, k = clamp(dots);
    c.save(); c.globalAlpha *= k * .3 * (1 - dk); c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); c.ellipse(px + 4, py + 2, 11, 5, 0, 0, Math.PI * 2); c.fill(); c.restore();
    ball3(c, px, py, 11 * e(k), lit ? 'crimson' : 'stone', { a: k, shadow: false });
    const rk = clamp(dots - (th - 2)); if (d.az > th && th > 3 && rk > 0 && dk < 1) { c.save(); c.globalAlpha *= rk * (1 - dk); c.strokeStyle = ink; c.lineWidth = 2.4; c.beginPath(); c.arc(px, py - 11, 18, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  // the counts, on a slip over the middle
  if (sl > 0) sheet(c, 800, 318 - 640 * (1 - e(sl)), 800, 500, { col: DESK.sheet, lift: 16 + 30 * (1 - e(sl)) }, (g) => {
    _ED_ROWS.forEach((r, i) => {
      const y = -172 + i * 104, k1 = clamp(rows - i * 2), k2 = clamp(rows - i * 2 - 1);
      g.save(); g.font = SANS(64, 700); g.fillStyle = '#211E1A'; g.textBaseline = 'middle'; g.textAlign = 'left'; try { g.letterSpacing = '.5px'; } catch (er) {}
      g.globalAlpha = k1; g.fillText(r[0] + ' · BELL', -356, y); g.textAlign = 'right'; g.fillText(r[1], 52, y); g.textAlign = 'left'; g.globalAlpha = k2; g.fillText('· DOW', 84, y); g.textAlign = 'right'; g.fillText(r[2], 356, y);
      g.restore(); g.fillStyle = 'rgba(40,34,26,' + (.5 * k1) + ')'; g.fillRect(-356, y + 52, 712, 1.5);
    });
    if (fri > 0) { g.save(); g.font = SANS(52, 500); g.fillStyle = DESK.crimson; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = clamp(fri * 2); g.fillText('FRI 16 OCT 1987', -40, 168); g.restore(); markerLoop(g, -40, 168, 256, 56, clamp(fri * 2 - .6), { col: DESK.crimson, lw: 6, seed: 7 }); handArrow(g, 226, 150, 336, 86, clamp(fri * 2 - 1), { col: DESK.crimson, lw: 4.5, bend: .25, head: 18 }); }
  });
  // Friday's own ball, pointed at from the slip
  if (fri > .6 && dk < 1) { const f = _ED[1].j === N_DAYS - 1 ? _ED[1] : _ED.find(d => d.j === N_DAYS - 1); handArrow(c, 408, 520, h4X(f.r) + 18, H4.base - 62 - f.lv * 23, clamp(fri * 2.5 - 1.5) * (1 - dk), { col: DESK.crimson, lw: 3.5, bend: .2, head: 15 }); }
  // obsidian: the sigma ruler, lit, running left as far as it has to
  if (dk > 0 && ru > 0) {
    const xr = sx(6), xl = sx(-26.5), end = xr + (xl - xr) * ru;
    c.save(); c.globalAlpha *= dk; c.shadowColor = '#FFFFFF'; c.shadowBlur = 14 * _zoom(c); c.strokeStyle = '#F4EFE4'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(xr, H4.base); c.lineTo(end, H4.base); c.stroke(); c.shadowBlur = 0;
    c.lineWidth = 2; c.beginPath(); for (let s = 5; s >= -26; s--) { const tx = sx(s); if (tx < end) break; const big = s % 5 === 0; c.moveTo(tx, H4.base - (big ? 20 : 9)); c.lineTo(tx, H4.base + (big ? 20 : 9)); } c.stroke();
    c.font = SANS(40, 400); c.fillStyle = '#CFC8B8'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let s = 0; s >= -25; s -= 5) { const tx = sx(s); if (tx < end + 20) break; c.fillText(Math.abs(s) + 'σ', tx, H4.base + 62); }
    c.restore();
  }
  // Monday
  if (sp > 0) {
    const mx = h4X(CRASH), top = H4.base - 470;
    { const hz = c.createRadialGradient(mx, H4.base + 60, 20, mx, H4.base + 60, 760); hz.addColorStop(0, 'rgba(170,24,44,' + (.2 * sp).toFixed(3) + ')'); hz.addColorStop(1, 'rgba(170,24,44,0)'); c.fillStyle = hz; c.fillRect(mx - 800, H4.base - 700, 1700, 1100); }
    glowLine(c, [[mx, top], [mx, top + (H4.base - top) * e(sp)]], { lw: 7, glow: 30 });
    c.save(); c.globalAlpha *= clamp(sp * 3 - 2); c.fillStyle = '#FFE3E5'; c.shadowColor = '#F0495C'; c.shadowBlur = 30 * _zoom(c); c.beginPath(); c.arc(mx, H4.base, 9, 0, Math.PI * 2); c.fill(); c.restore();
    if (lab > 0) { c.save(); c.translate(mx - 34, H4.base - 24); c.rotate(-Math.PI / 2); c.font = SANS(34, 500); c.fillStyle = '#F0495C'; c.textAlign = 'left'; c.textBaseline = 'middle'; try { c.letterSpacing = '1px'; } catch (er) {} c.globalAlpha *= clamp(lab * 2); c.fillText('MON 19 OCT 1987 · −22.6%', 0, 0); c.restore(); c.save(); c.font = SANS(54, 600); c.fillStyle = '#F0495C'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.globalAlpha *= clamp(lab * 2 - 1); c.fillText('24.6σ', mx + 30, top + 30); c.restore(); }
    const lines = [['7σ wait: 1.5 billion years', ch.w7 || 0], ['20σ wait: 89 digits of days', ch.w20 || 0], ['Universe age: 13 digits', ch.wu || 0]];
    lines.forEach(([t, k], i) => { if (k > 0) { c.save(); c.font = SANS(i ? 62 : 46, 400); c.fillStyle = i ? '#EFE6D2' : '#B9B1A0'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.globalAlpha *= clamp(k) * (1 - .55 * clamp(ch.dim || 0) * (i < 3 ? 1 : 0)); try { c.letterSpacing = '1px'; } catch (er) {} c.fillText(t.toUpperCase().replace('Σ', 'σ'), mx + 330, H4.base - 350 + i * 94 + 10 * (1 - e(k))); c.restore(); } });
  }
  c.restore();
}
