// Scene 5 (references 5a–5d): the test at the edges. The bars and the bell stretched tall so the tails can be seen, the
// days beyond 3, 4 and 5 sigma as crimson balls, the counts on a slip over the middle; then obsidian, the sigma ruler
// running left past 20σ, and Monday's spike at 24.6σ.
const _ED = (() => { const days = []; RET.forEach((r, j) => { const z = (r - MU) / SIG; if (Math.abs(z) > 3) days.push({ j, r, z, az: Math.abs(z) }); }); days.sort((a, b) => a.r - b.r); let lx = -1e9, lv = 0; for (const d of days) { const px = 800 + d.r * 150; lv = px - lx < 30 ? lv + 1 : 0; d.lv = lv; lx = px; } return days; })();
const _ED_ROWS = [['>3σ', '7', '20'], ['>4σ', '0', '8'], ['>5σ', '0', '3']];
// on obsidian its ink runs left along the ruler, as far as Monday
const STAGE = { rect: (ch) => (ch.dark || 0) > 0 ? [-4400, -800, 6000, 1600] : [-800, -450, 1600, 900] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), tall = ch.tall === undefined ? 1 : ch.tall, br = clamp(ch.bars || 0), cv = clamp(ch.curve || 0), sg = clamp(ch.sig || 0), dots = ch.dots || 0, sl = clamp(ch.slip || 0), rows = ch.rows || 0, fri = clamp(ch.fri || 0), dk = clamp(ch.dark || 0), ru = clamp(ch.ruler || 0), sp = clamp(ch.spike || 0), lab = clamp(ch.lab || 0);
  const ink = mixc('#2B2824', '#E9E1CF', dk), cob = mixc(DESK.cobalt, '#7FA0E8', dk), sx = (z) => h4X(MU + z * SIG);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the bars and the bell, stretched tall (the middle runs off the top of the frame; the tails become visible)
  if (br > 0) { h4Bars(c, { a: br, counts: Q4.cnt.map(n => n * tall) }); c = pdAbove(c); }
  h4Axis(c, { a: clamp(ch.axis === undefined ? 1 : ch.axis) * (1 - dk), title: 0, labels: 1 - sg });
  if (cv > 0) { c.save(); c.beginPath(); c.rect(-4000, -400, 8000, 400 + H4.base + 6); c.clip(); inkLine(c, h4BellPts().map(q => [q[0], H4.base - (H4.base - q[1]) * tall]), { col: cob, lw: 5, a: cv }); c.restore(); }
  // sigma's ticks and names, both sides
  if (sg > 0) for (let s = 3; s <= 5; s++) for (const sd of [-1, 1]) { const k = clamp(sg * 3 - (s - 3)); if (k <= 0) continue; c.save(); c.globalAlpha *= k * (1 - dk); c.strokeStyle = cob; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(sd * s), H4.base - 14); c.lineTo(sx(sd * s), H4.base + 16); c.stroke(); c.restore(); hand(c, s + 'σ', sx(sd * s), H4.base + 84, { size: 84, col: cob, align: 'center', a: k * (1 - dk) }); }
  // the days out there, each a ball at its own return: stone until counted, then crimson; ringed when over the line named
  if (dots > 0 || dk > 0) for (const d of _ED) {
    const px = h4X(d.r), bin = Q4.cnt[Q4.of[d.j]] * H4.hd * tall * br, py = H4.base - 26 - d.lv * 31 - Math.min(60, bin) * (1 - dk), lit = true, th = dots >= 3 ? 5 : dots >= 2 ? 4 : 3, k = clamp(dots);
    c.save(); c.globalAlpha *= k * .3 * (1 - dk); c.fillStyle = 'rgb(58,46,30)'; c.beginPath(); c.ellipse(px + 5, py + 3, 15, 7, 0, 0, Math.PI * 2); c.fill(); c.restore();
    c.save(); c.globalAlpha *= k * .28; const hg = c.createRadialGradient(px, py - 15, 4, px, py - 15, 34); hg.addColorStop(0, 'rgba(200,40,60,.9)'); hg.addColorStop(1, 'rgba(200,40,60,0)'); c.fillStyle = hg; c.fillRect(px - 36, py - 51, 72, 72); c.restore();
    ball3(c, px, py, 15 * e(k), 'crimson', { a: k, shadow: false });
    const rk = clamp(dots - (th - 2)); if (d.az > th && th > 3 && rk > 0 && dk < 1) { c.save(); c.globalAlpha *= rk * (1 - dk); c.strokeStyle = ink; c.lineWidth = 2.4; c.beginPath(); c.arc(px, py - 15, 23, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  // the counts, on a slip over the middle
  const sh3 = 170 + 112 * (e(rows - 2) + e(rows - 4)) + 196 * e(fri * 3);
  if (sl > 0) sheet(c, 800, 45 + sh3 / 2 - 680 * (1 - e(sl)), 900, sh3, { col: DESK.sheet, lift: 16 + 30 * (1 - e(sl)) }, (g) => {
    g.translate(0, 295 - sh3 / 2);
    _ED_ROWS.forEach((r, i) => {
      const y = -210 + i * 112, k1 = clamp(rows - i * 2), k2 = clamp(rows - i * 2 - 1);
      g.save(); g.font = SANS(68, 700); g.fillStyle = '#16140F'; g.textBaseline = 'middle'; g.textAlign = 'left'; try { g.letterSpacing = '.5px'; } catch (er) {}
      g.globalAlpha = i === 0 ? 1 : k1; g.fillText(r[0] + ' · BELL', -402, y); g.globalAlpha = k1; g.textAlign = 'right'; g.fillText(r[1], 26, y); g.textAlign = 'left'; g.globalAlpha = k2; g.fillText('· DOW', 62, y); g.textAlign = 'right'; g.fillText(r[2], 402, y);
      g.restore(); g.fillStyle = 'rgba(40,34,26,' + (.5 * k1) + ')'; g.fillRect(-402, y + 56, 804, 1.5);
    });
    if (fri > 0) { g.save(); g.font = SANS(58, 500); g.fillStyle = DESK.crimson; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = clamp(fri * 2); g.fillText('FRI 16 OCT 1987', -60, 178); g.restore(); markerLoop(g, -60, 178, 290, 58, clamp(fri * 2 - .6), { col: DESK.crimson, lw: 8, seed: 7, turns: 1.3 }); handArrow(g, 250, 168, 384, 92, clamp(fri * 2 - 1), { col: DESK.crimson, lw: 5.5, bend: .25, head: 20 }); }
  });
  // Friday's own ball, pointed at from the slip
  if (fri > .6 && dk < 1) { const f = _ED[1].j === N_DAYS - 1 ? _ED[1] : _ED.find(d => d.j === N_DAYS - 1); handArrow(c, 354, 540, h4X(f.r) + 24, H4.base - 62 - f.lv * 23, clamp(fri * 2.5 - 1.5) * (1 - dk), { col: DESK.crimson, lw: 3.5, bend: .2, head: 15 }); }
  // obsidian: the sigma ruler, lit, running left as far as it has to
  if (dk > 0 && ru > 0) {
    const xr = sx(6), xl = sx(-26.5), end = xr + (xl - xr) * ru;
    const rg = c.createLinearGradient(end, 0, end + 1500, 0); rg.addColorStop(0, 'rgba(244,239,228,.35)'); rg.addColorStop(.5, 'rgba(244,239,228,1)'); rg.addColorStop(1, 'rgba(244,239,228,1)');
    c.save(); c.globalAlpha *= dk; c.shadowColor = '#FFFFFF'; c.shadowBlur = 20 * _zoom(c); c.strokeStyle = ru >= 1 ? '#F4EFE4' : rg; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(xr, H4.base); c.lineTo(end, H4.base); c.stroke(); c.shadowBlur = 0;
    c.lineWidth = 2; c.beginPath(); for (let s = 5; s >= -26; s--) { const tx = sx(s); if (tx < end) break; const big = s % 5 === 0; c.moveTo(tx, H4.base - (big ? 20 : 9)); c.lineTo(tx, H4.base + (big ? 20 : 9)); } c.stroke();
    c.strokeStyle = '#F4EFE4'; c.font = SANS(46, 400); c.fillStyle = '#CFC8B8'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let s = 0; s >= -25; s -= 5) { const tx = sx(s); if (tx < end + 20) break; c.fillText(Math.abs(s) + 'σ', tx, H4.base + 68); }
    c.restore();
  }
  // Monday
  if (sp > 0) {
    const mx = h4X(CRASH), top = H4.base - 470;
    { const hz = c.createRadialGradient(mx, H4.base + 60, 20, mx, H4.base + 60, 760); hz.addColorStop(0, 'rgba(180,24,44,' + (.34 * sp).toFixed(3) + ')'); hz.addColorStop(.35, 'rgba(176,24,44,' + (.17 * sp).toFixed(3) + ')'); hz.addColorStop(.7, 'rgba(172,24,44,' + (.045 * sp).toFixed(3) + ')'); hz.addColorStop(1, 'rgba(170,24,44,0)'); c.fillStyle = hz; c.fillRect(mx - 800, H4.base - 700, 1700, 1100); }
    glowLine(c, [[mx, top], [mx, top + (H4.base - top) * e(sp)]], { lw: 9, glow: 44 });
    c.save(); c.globalAlpha *= clamp(sp * 3 - 2); c.fillStyle = '#FFE3E5'; c.shadowColor = '#F0495C'; c.shadowBlur = 30 * _zoom(c); c.beginPath(); c.arc(mx, H4.base, 9, 0, Math.PI * 2); c.fill(); c.restore();
    if (lab > 0) { c.save(); c.translate(mx - 34, H4.base - 24); c.rotate(-Math.PI / 2); c.font = SANS(34, 500); c.fillStyle = '#F0495C'; c.textAlign = 'left'; c.textBaseline = 'middle'; try { c.letterSpacing = '1px'; } catch (er) {} c.globalAlpha *= clamp(lab * 2); c.fillText('MON 19 OCT 1987 · −22.6%', 0, 0); c.restore(); c.save(); c.font = SANS(54, 600); c.fillStyle = '#F0495C'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.globalAlpha *= clamp(lab * 2 - 1); c.fillText('24.6σ', mx + 30, top + 30); c.restore(); }
    const lines = [['7σ wait: 1.5 billion years', ch.w7 || 0], ['20σ wait: 89 digits', ch.w20 || 0], ['Universe age: 13 digits', ch.wu || 0]];
    lines.forEach(([t, k], i) => { if (k > 0) { c.save(); c.font = SANS(i ? 62 : 46, 400); c.fillStyle = i ? '#EFE6D2' : '#B9B1A0'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.globalAlpha *= clamp(k) * (1 - .4 * clamp(ch.dim || 0)); try { c.letterSpacing = '1px'; } catch (er) {} c.fillText(t.toUpperCase().replace('Σ', 'σ'), mx + 250, H4.base - 350 + i * 94 + 10 * (1 - e(k))); c.restore(); } });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
