// Scene 5 (references 5a–5d): the test at the edges. The bars and the bell stretched tall so the tails can be seen, the
// days beyond 3, 4 and 5 sigma as crimson balls, the counts on a slip over the middle; then obsidian, the sigma ruler
// running left past 20σ, and Monday's spike at 24.6σ.
const _ED = h4Far();
// what the narration says of each line: the bell's promise, then the Dow's count
const _ED_20 = '18157888602932434112807524662229451277068145031992824017723423066542906664846559199730082';   // days: 1 / P(beyond 20 sigma), worked out
const _ED_ROWS = [['beyond 3σ', 'about 7 days', '20'], ['beyond 4σ', 'once in 63 years', '8'], ['beyond 5σ', 'once in 7,000 years', '3']];
// on obsidian its ink runs left along the ruler, as far as Monday
const STAGE = { rect: (ch) => (ch.dark || 0) > 0 ? [-4400, -800, 6000, 1600] : [-800, -450, 1600, 900] };
function draw(c, p, ch, x) {
  const a = clamp(ch.in === undefined ? 1 : ch.in); if (a <= 0) return;
  const e = (v) => 1 - Math.pow(1 - clamp(v), 3), tall = ch.tall === undefined ? 1 : ch.tall, br = clamp(ch.bars || 0), cv = clamp(ch.curve || 0), sg = clamp(ch.sig || 0), dots = ch.dots || 0, sl = clamp(ch.slip || 0), rows = ch.rows || 0, fri = clamp(ch.fri || 0), dk = clamp(ch.dark || 0), ru = clamp(ch.ruler || 0), sp = clamp(ch.spike || 0), lab = clamp(ch.lab || 0);
  const ink = mixc('#2B2824', '#E9E1CF', dk), cob = mixc(DESK.cobalt, '#7FA0E8', dk), sx = (z) => h4X(MU + z * SIG);
  c.save(); c.translate(-W / 2, -H / 2); c.globalAlpha *= a;
  // the bars and the bell, stretched tall (the middle runs off the top of the frame; the tails become visible)
  if (br > 0) { const gone = clamp(dots); h4Bars(c, { a: br, counts: Q4.cnt.map((n, i) => (n - h4FarIn[i] * gone) * tall) }); c = pdAbove(c); }
  h4Axis(c, { a: clamp(ch.axis === undefined ? 1 : ch.axis) * (1 - dk), title: 0, labels: 1 - sg }); if (kxOn()) c = pdAbove(c);
  if (cv > 0) { c.save(); c.beginPath(); c.rect(-4000, -400, 8000, 400 + H4.base + 6); c.clip(); inkLine(c, h4BellPts().map(q => [q[0], H4.base - (H4.base - q[1]) * tall]), { col: cob, lw: 5, a: cv, k: ch.ck === undefined ? 1 : clamp(ch.ck) }); c.restore(); }
  // sigma's ticks and names, both sides
  if (sg > 0) for (let s = 3; s <= 5; s++) for (const sd of [-1, 1]) { const k = clamp(sg * 3 - (s - 3)); if (k <= 0) continue; c.save(); c.globalAlpha *= k * (1 - dk); c.strokeStyle = cob; c.lineWidth = 3; c.beginPath(); c.moveTo(sx(sd * s), H4.base - 14); c.lineTo(sx(sd * s), H4.base + 16); c.stroke(); c.restore(); hand(c, s + 'σ', sx(sd * s), H4.base + 84, { size: 84, col: cob, align: 'center', a: k * (1 - dk) }); }
  // the days out there: a matte ball a day, standing in straight columns where their bars stood; ringed when over the line named
  const edX = (d) => lerp(d.x, h4X(d.r), dk), edY = (d) => H4.base - 9 - d.lv * 16.5 * (1 - dk) - (Q4.cnt[d.b] - h4FarIn[d.b]) * H4.hd * tall * br * (1 - dk);
  if (dots > 0 || dk > 0) for (const d of _ED) {
    const px = edX(d), py = edY(d), th = dots >= 3 ? 5 : dots >= 2 ? 4 : 3, k = clamp(dots);
    if (k * (1 - clamp(ch.monA || 0)) > .01) ball3(c, px, py, 7.5 * e(k) * (1 - clamp(ch.monA || 0)), 'crimson', { a: k, shadow: false });   // (they shrink away and grow back: a fading ball would go dark under the page's paint)
    const rk = clamp(dots - (th - 2)); if (d.az > th && th > 3 && rk > 0 && dk < 1) { c.save(); c.globalAlpha *= rk * (1 - dk); c.strokeStyle = ink; c.lineWidth = 2.2; c.beginPath(); c.arc(px, py - 7.5, 13, 0, Math.PI * 2); c.stroke(); c.restore(); }
  }
  // the counts, on a slip over the middle, in the order they are said: beyond three sigma · the bell expects · the Dow had
  const n3 = e(rows - 2), n5 = e(rows - 4), sh3 = 222 + 118 * (n3 + n5) + 128 * e(fri * 3);
  if (sl > 0) sheet(c, 800, 30 + sh3 / 2 - 720 * (1 - e(sl)), 1120, sh3, { col: DESK.sheet, lift: 16 + 30 * (1 - e(sl)), kx: { stack: 1 } }, (g) => {
    g.translate(0, -sh3 / 2);
    caps2(g, 'The bell expects', 34, 50, { size: 30, w: 600, align: 'center', col: DESK.cobalt, track: .8 }); caps2(g, 'The Dow had', 402, 50, { size: 30, w: 600, align: 'center', col: DESK.crimson, track: .8 });
    g.fillStyle = 'rgba(40,34,26,.75)'; g.fillRect(-510, 82, 1020, 2.5);
    _ED_ROWS.forEach((r, i) => {
      const y = 150 + i * 118, k1 = clamp(rows - i * 2), k2 = clamp(rows - i * 2 - 1), kl = i === 0 ? 1 : k1;
      g.save(); g.textBaseline = 'middle';
      g.globalAlpha = i === 0 ? 1 : clamp(k1 * 4); g.textAlign = 'left'; g.font = SANS(52, 700); g.fillStyle = '#16140F'; g.fillText(r[0], -508, y);
      g.globalAlpha = i === 0 ? k1 : clamp(k1 * 2 - 1); g.textAlign = 'center'; g.font = SANS(46, 500); g.fillStyle = DESK.cobalt; g.fillText(r[1], 34, y);
      g.globalAlpha = k2; g.font = SANS(96, 700); g.fillStyle = DESK.crimson; g.fillText(r[2], 402, y + 4);
      if (i === 0) { const n7 = clamp(ch.n7 || 0) * 7, n20 = clamp(ch.n20 || 0) * 20; g.globalAlpha = 1; for (let q = 0; q < 7 && q < n7; q++) { g.fillStyle = DESK.cobalt; g.beginPath(); g.arc(34 - 84 + q * 28, y + 46, 8.5, 0, Math.PI * 2); g.fill(); } } g.restore(); if (i < 2) { g.fillStyle = 'rgba(40,34,26,' + (.4 * clamp(rows - i * 2 - 2)) + ')'; g.fillRect(-510, y + 60, 1020, 1.5); }
    });
    if (fri > 0) { const fy = 150 + 3 * 118 - 8; g.save(); g.font = SANS(54, 500); g.fillStyle = DESK.crimson; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = clamp(fri * 2); g.fillText('FRI 16 OCT 1987', 34, fy); g.textAlign = 'left'; g.font = SANS(52, 700); g.fillText('the third', -508, fy); g.restore(); g.fillStyle = 'rgba(40,34,26,' + (.4 * clamp(fri * 3)) + ')'; g.fillRect(-510, 150 + 2 * 118 + 60, 1020, 1.5); markerLoop(g, 34, fy, 262, 50, clamp(fri * 2 - .6), { col: DESK.crimson, lw: 8, seed: 7, turns: 1.2 }); }
  });
  // what those waits look like, on a strip under the counts: sixty-three years and one decade of them; seven thousand years
  { const dc = ch.dec || 0, wr = ch.wri || 0, sy = 30 + sh3 + 100, k = Math.max(clamp(dc), clamp(wr)) * (1 - clamp(ch.stripOut || 0)); if (k > 0 && sl > 0) sheet(c, 800, sy + 40 * (1 - k), 1120, 138, { col: '#F8F1E0', lift: 12, a: k, kx: { torn: 'lr' } }, (g) => {
    if (wr <= 0) { const x0 = -500, dx = 1000 / 63; g.strokeStyle = '#2B2824'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, 24); g.lineTo(x0 + 1000 * clamp(dc * 2), 24); g.stroke(); g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 63; i++) { if (i / 63 > dc * 2) break; const h = i % 10 === 0 ? 16 : 8; g.moveTo(x0 + i * dx, 24 - h); g.lineTo(x0 + i * dx, 24 + h); } g.stroke(); g.save(); g.globalAlpha = clamp(dc * 3 - 2); g.fillStyle = DESK.cobalt; g.beginPath(); g.arc(x0 + 58.5 * dx, -8, 10, 0, Math.PI * 2); g.fill(); g.restore(); for (let q = 0; q < 6; q++) { const kq = clamp(dc * 12 - 6 - q * .9); if (kq > 0) { g.save(); g.globalAlpha = kq * .55; g.strokeStyle = '#2B2824'; g.lineWidth = 2.4; g.strokeRect(x0 + q * 10 * dx + 3, -30, 10 * dx - 6, 44); g.restore(); } } const d8 = clamp(dc - 1); if (d8 > 0) { g.save(); g.globalAlpha = .18 * d8; g.fillStyle = DESK.crimson; g.fillRect(x0 + 20 * dx, -54, 10 * dx, 100); g.restore(); g.fillStyle = DESK.crimson; for (let i = 0; i < 8; i++) { if (d8 * 9 < i + 1) break; g.beginPath(); g.arc(x0 + (21 + i * 1.14) * dx, -8, 9, 0, Math.PI * 2); g.fill(); } } caps2(g, '63 years', x0, -40, { size: 26, w: 600 }); caps2(g, 'our ten', x0 + 25 * dx, -40, { size: 26, w: 600, align: 'center', col: DESK.crimson, a: d8 }); }
    else { const x0 = -500, w = 1000 * clamp(wr * 1.3); g.fillStyle = DESK.cobalt; g.globalAlpha = .85; g.fillRect(x0, -22, w, 26); g.globalAlpha = 1; caps2(g, '7,000 years', x0, -44, { size: 26, w: 600, col: DESK.cobalt }); const kw = clamp(wr - 1); if (kw > 0) { g.fillStyle = '#2B2824'; g.fillRect(x0 + 1000 - 771 * kw, 18, 771 * kw, 22); caps2(g, 'writing', x0 + 210, 30, { size: 26, w: 600, align: 'right', a: kw }); } const k3 = clamp(wr - 2); if (k3 > 0) { const xe = x0 + 997; g.fillStyle = DESK.crimson; for (let i = 0; i < 3; i++) if (k3 * 4 > i) { g.beginPath(); g.arc(xe - 9 - i * 24, -45, 9, 0, Math.PI * 2); g.fill(); } g.fillRect(xe - 2, -34, 4, 38 * Math.min(1, k3 * 3)); caps2(g, 'our ten years', xe - 88, -44, { size: 26, w: 600, align: 'right', col: DESK.crimson, a: clamp(k3 * 2) }); } }
  }); }
  { const ls = clamp(ch.last || 0); if (ls > 0 && ls < 1 && dk < 1) { const f = _ED.find(d => d.j === N_DAYS - 1); for (const ph of [0, .33, .66]) { const u = (ls * 2.2 + ph) % 1; c.save(); c.globalAlpha *= (1 - u) * Math.min(1, ls * 6) * Math.min(1, (1 - ls) * 6); c.strokeStyle = DESK.crimson; c.lineWidth = 5; c.beginPath(); c.arc(edX(f), edY(f) - 7.5, 14 + 46 * u, 0, Math.PI * 2); c.stroke(); c.restore(); } } }
  // Friday's own ball, pointed at from the slip
  if (fri > .6 && dk < 1) { const f = _ED.find(d => d.j === N_DAYS - 1); const ca = pdAbove(c, 1); handArrow(ca, 282, 528, edX(f) + 8, edY(f) - 28, clamp(fri * 2.5 - 1.5) * (1 - dk), { col: DESK.crimson, lw: 5, bend: -.18, head: 20 }); }
  // Monday itself: the day's price, from the opening bell to the close
  { const ma = clamp(ch.monA || 0), mo = clamp(ch.mon || 0), mf = clamp(ch.monF || 0); if (ma > 0) {
    const kxm = kxOn(); if (kxm) kxHead(c, 'MONDAY, 19 OCT 1987', 86, ma, null, { size: 84 });
    const x0 = 270, x1 = 1150, y0 = kxOn() ? 250 : 196, U = 22, X = (u) => x0 + (x1 - x0) * u, Y = (v) => y0 - v * U;
    c.save(); c.globalAlpha *= ma;
    c.font = SANS(54, 400); c.fillStyle = '#E4566A'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (!kxm) c.fillText('MONDAY, 19 OCT 1987', 800, 86);
    c.strokeStyle = 'rgba(96,106,114,.55)'; c.lineWidth = 1.6; c.beginPath(); for (let v = 0; v >= -25; v -= 5) { c.moveTo(x0, Y(v)); c.lineTo(x0 + (x1 - x0) * e(ma), Y(v)); } for (let h = 0; h <= 13; h++) { c.moveTo(X(h / 13), Y(0)); c.lineTo(X(h / 13), Y(-25)); } c.stroke();
    c.font = SANS(32, 500); c.fillStyle = '#B9B1A0'; c.textAlign = 'right'; for (let v = 0; v >= -25; v -= 5) c.fillText(v ? '−' + -v + '%' : '0%', x0 - 18, Y(v)); c.textAlign = 'center'; for (const [t, u] of [['9:30', 0], ['11:00', 3 / 13], ['noon', 5 / 13], ['2:00', 9 / 13], ['4:00', 1]]) c.fillText(t, X(u), Y(-25) + 36);
    // the opening bell
    { const bl = clamp(mo * 14); if (bl > 0 && bl < 1) { c.save(); c.globalAlpha *= 1 - bl; c.strokeStyle = '#F4EFE4'; c.lineWidth = 3; c.beginPath(); c.arc(X(0), Y(0), 14 + 60 * bl, 0, Math.PI * 2); c.stroke(); c.restore(); } }
    if (mo > 0) {
      const pts = []; for (let i = 0; i <= 160; i++) { const u = mo * i / 160; pts.push([X(u), Y(crashAt(u))]); }
      glowLine(c, pts, { lw: 9, glow: 34 }); const q = pts[pts.length - 1], v = mo >= 1 ? -22.6 : crashAt(mo);
      c.save(); c.shadowColor = '#F0495C'; c.shadowBlur = 24 * _zoom(c); c.fillStyle = '#FFE3E5'; c.beginPath(); c.arc(q[0], q[1], 8, 0, Math.PI * 2); c.fill(); c.restore();
      c.font = SANS(58 + 46 * e(mf), 600); c.fillStyle = '#F0606F'; c.textAlign = 'left'; c.fillText('−' + Math.abs(v).toFixed(1) + '%', q[0] + 26, q[1] - 30 - 26 * e(mf));
      if (mf > 0) { c.strokeStyle = '#F4EFE4'; c.lineWidth = 3; c.globalAlpha *= mf; c.beginPath(); c.arc(q[0], q[1], 18 + 20 * (1 - mf), 0, Math.PI * 2); c.stroke(); }
    }
    c.restore();
  } }
  // obsidian: the sigma ruler, lit, running left as far as it has to
  if (dk > 0 && ru > 0) {
    const xr = sx(6), xl = sx(-26.5), end = xr + (xl - xr) * ru;
    const rg = c.createLinearGradient(end, 0, end + 1500, 0); rg.addColorStop(0, 'rgba(244,239,228,.35)'); rg.addColorStop(.5, 'rgba(244,239,228,1)'); rg.addColorStop(1, 'rgba(244,239,228,1)');
    c.save(); c.globalAlpha *= dk; c.shadowColor = '#FFFFFF'; c.shadowBlur = 20 * _zoom(c); c.strokeStyle = ru >= 1 ? '#F4EFE4' : rg; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(xr, H4.base); c.lineTo(end, H4.base); c.stroke(); c.shadowBlur = 0;
    c.lineWidth = 2; c.beginPath(); for (let s = 5; s >= -26; s--) { const tx = sx(s); if (tx < end) break; const big = s % 5 === 0; c.moveTo(tx, H4.base - (big ? 20 : 9)); c.lineTo(tx, H4.base + (big ? 20 : 9)); } c.stroke();
    c.strokeStyle = '#F4EFE4'; c.font = SANS(46, 400); c.fillStyle = '#CFC8B8'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let s = 0; s >= -25; s -= 5) { const tx = sx(s); if (tx < end + 20) break; c.fillText(Math.abs(s) + 'σ', tx, H4.base + 68); }
    c.restore();
  }
  { const rz = ch.run || 0; if (rz > 0 && rz < 24.55 && dk > 0) { const rx = sx(-rz); c.save(); c.shadowColor = '#FFFFFF'; c.shadowBlur = 30 * _zoom(c); c.fillStyle = '#FFF6EA'; c.beginPath(); c.arc(rx, H4.base, 13, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0; c.strokeStyle = 'rgba(255,246,234,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx, H4.base - 120); c.lineTo(rx, H4.base + 24); c.stroke(); c.font = SANS(96, 600); c.fillStyle = '#FFF6EA'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(rz.toFixed(1) + 'σ', rx, H4.base - 190); c.restore(); } }
  // Monday
  if (sp > 0) {
    const mx = h4X(CRASH), top = H4.base - 470;
    { const hz = c.createRadialGradient(mx, H4.base + 60, 20, mx, H4.base + 60, 760); hz.addColorStop(0, 'rgba(180,24,44,' + (.34 * sp).toFixed(3) + ')'); hz.addColorStop(.35, 'rgba(176,24,44,' + (.17 * sp).toFixed(3) + ')'); hz.addColorStop(.7, 'rgba(172,24,44,' + (.045 * sp).toFixed(3) + ')'); hz.addColorStop(1, 'rgba(170,24,44,0)'); c.fillStyle = hz; c.fillRect(mx - 800, H4.base - 700, 1700, 1100); }
    glowLine(c, [[mx, top], [mx, top + (H4.base - top) * e(sp)]], { lw: 9, glow: 44 });
    c.save(); c.globalAlpha *= clamp(sp * 3 - 2); c.fillStyle = '#FFE3E5'; c.shadowColor = '#F0495C'; c.shadowBlur = 30 * _zoom(c); c.beginPath(); c.arc(mx, H4.base, 9, 0, Math.PI * 2); c.fill(); c.restore();
    if (lab > 0) { c.save(); c.translate(mx - 34, H4.base - 24); c.rotate(-Math.PI / 2); c.font = SANS(34, 500); c.fillStyle = '#F0495C'; c.textAlign = 'left'; c.textBaseline = 'middle'; try { c.letterSpacing = '1px'; } catch (er) {} c.globalAlpha *= clamp(lab * 2); c.fillText('MON 19 OCT 1987 · −22.6%', 0, 0); c.restore(); c.save(); c.font = SANS(104 - 38 * clamp(ch.w7 || 0), 600); c.fillStyle = '#F0495C'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.globalAlpha *= clamp(lab * 4 - 1); c.fillText('24.6σ', mx + 30, top + 40); c.restore(); }
    // the waits, written out: a billion and a half years; the 89 digits of the days to a twenty-sigma one; the universe's 13
    const txt = (t, x2, y2, size, col, al, w = 400) => { if (al <= 0) return; c.save(); c.font = SANS(size, w); c.fillStyle = col; c.textAlign = 'left'; c.textBaseline = 'middle'; c.globalAlpha *= al * (1 - .4 * clamp(ch.dim || 0)); c.fillText(t, x2, y2); c.restore(); };
    const lx = mx + 250, w7 = clamp(ch.w7 || 0), d7 = clamp(ch.d7 || 0), w20 = clamp(ch.w20 || 0), d20 = clamp(ch.d20 || 0), wu = clamp(ch.wu || 0), du = clamp(ch.du || 0);
    txt('7σ', lx, H4.base - 400, 44, '#B9B1A0', w7, 600); txt('1,500,000,000'.slice(0, Math.round(13 * d7)), lx + 120, H4.base - 400, 52, '#EFE6D2', w7); txt('YEARS', lx + 510, H4.base - 400, 34, '#B9B1A0', clamp(d7 * 4 - 3));
    txt('20σ', lx, H4.base - 316, 44, '#B9B1A0', w20, 600);
    const G3 = (t) => t.replace(/\B(?=(\d{3})+(?!\d))/g, ','), full = G3(_ED_20), shown = full.slice(0, Math.round(full.length * d20));
    const gs = full.split(','), rows3 = [gs.slice(0, 10).join(',') + ',', gs.slice(10, 20).join(',') + ',', gs.slice(20).join(',')], sg1 = clamp(ch.seg || 0), sg2 = clamp((ch.seg || 0) - 1); let left20 = shown.length; rows3.forEach((t, r) => { const part = t.slice(0, Math.max(0, left20)); left20 -= t.length; const pulse = Math.sin(Math.PI * sg2 * 3) * (sg2 < 1 ? 1 : 0); txt(part, lx + 120, H4.base - 316 + r * 54, 43, mixc('#F0606F', '#FFD9DC', Math.max(0, pulse) * .8), w20, 500); });
    // the universe's thirteen digits lie in the last thirteen of them
    if (sg1 > 0) { c.save(); c.font = SANS(43, 500); const tail = rows3[2].slice(-17), w0 = c.measureText(rows3[2].slice(0, -17)).width, w1 = c.measureText(tail).width, x1 = lx + 120 + w0, y3 = H4.base - 316 + 108; c.globalAlpha *= sg1; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#FFF6EA'; c.fillText(tail, x1, y3); c.strokeStyle = '#FFF6EA'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y3 + 32); c.lineTo(x1 + w1 * sg1, y3 + 32); c.stroke(); c.restore(); }
    txt('DAYS', lx + 120, H4.base - 316 + 3 * 54 - 4, 34, '#B9B1A0', clamp(d20 * 5 - 4));
    txt('THE UNIVERSE', lx, H4.base - 86, 34, '#B9B1A0', wu, 600); txt('5,000,000,000,000'.slice(0, Math.round(17 * du)), lx + 270, H4.base - 86, 52, '#EFE6D2', wu); txt('DAYS', lx + 790, H4.base - 86, 34, '#B9B1A0', clamp(du * 4 - 3));
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
