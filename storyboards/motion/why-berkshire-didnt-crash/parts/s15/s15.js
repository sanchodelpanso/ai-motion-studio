// SC 15 · the-day-after (round 4, docs/buffett/plans/05-16-staging.md): the date, over the businesses still running;
// one navy panel with both days on it, 5 May 2025 −5.1 % in red and 2 December 2026 +0.39 % in green. On cream: the
// 2017 print, his guess; a pencil thought bubble from WALL STREET with the Berkshire card in it, torn into five on
// "dreaming", the pieces drifting apart, mended on "nothing had changed"; the 2 December card, its volume bar as tall as
// the rest. On navy: his shares as a stack, 99.5 %, $158 BILLION · HIS FORTUNE; a TRUST card; his three children
// (Susie's an outline); a line 2026 → 2034; the shares drip off the stack along it into four columns. Page pixels.
const S15A = { x0: 260, x1: 1180 };
const s15Y = (p) => 230 + (1 - p) / 7 * 470;
const S15_RED = [[0, -3.0], [.1, -3.5], [.2, -3.3], [.3, -4.1], [.42, -3.8], [.55, -4.5], [.66, -4.9], [.78, -4.6], [.9, -5.2], [1, -5.1]];
const s15Red = (u) => { for (let i = 0; i + 1 < S15_RED.length; i++) { const [a, pa] = S15_RED[i], [b, pb] = S15_RED[i + 1]; if (u <= b) return pa + (pb - pa) * clamp((u - a) / (b - a)); } return -5.1; };
const s15Green = (u) => { let p = u < .1 ? -.05 - .2 * bfIO(u / .1) : -.25 + .64 * Math.pow((u - .1) / .9, 1.2); return p + (hash(Math.round(u * 60), 47) - .5) * .06 * Math.min(1, u * 10) * Math.min(1, (1 - u) * 10); };
const S15_WORDS = [['If', 38], ['I', 38], ['died', 38], ['tonight,', 38], ['I', 38], ['think', 38], ['the', 38], ['stock', 38], ['would', 38], ['go', 38, 1], ['up', 38, 1], ['tomorrow.', 38, 1]];
const S15_LOGO = { x: 1120, y: 400, w: 500, h: 190 };
const S15_VOL = [4.62, 5.1, 4.31, 4.88, 4.45, 5.27, 4.7, 4.19, 4.96, 4.58, 4.79];
const S15_N = 24, S15_STACK = { x: 290, base: 650, w: 250, step: 14 }, S15_COLS = [1040, 1160, 1280, 1400], S15_TL = { x0: 300, x1: 1400, y: 790 };
/** The Berkshire card, torn into five strips: sp 0 whole … 1 drifted apart. */
function s15Torn(c, sp, k) {
  if (k <= 0) return; const L = S15_LOGO, it = _asset('berkshire-hathaway-logo'), n = 5, e = bfIO(sp);
  // the tears: jagged lines across the card at four places
  const cut = (i, y) => L.x - L.w / 2 + L.w * i / n + (i > 0 && i < n ? (hash(i * 31 + Math.round(y / 12), 5) - .5) * 26 : 0);
  for (let i = 0; i < n; i++) {
    const xa = L.x - L.w / 2 + L.w * i / n, xb = xa + L.w / n, mx = (xa + xb) / 2, dx = (i - 2) * 46 * e + (sp > 0 && sp < .2 ? (i - 2) * 8 : 0), dy = (hash(i, 9) - .5) * 60 * e, rot = (hash(i, 11) - .5) * .5 * e;
    const pw = L.w / n + 40;
    kxCut(c, mx + dx, L.y + dy, pw, L.h + 4, { rot, lift: 12 + 10 * e, a: clamp(k * 3), sk: .5 }, (g) => {
      g.save(); g.translate(-mx, -L.y);
      g.beginPath(); g.moveTo(cut(i, L.y - L.h / 2), L.y - L.h / 2); for (let y = L.y - L.h / 2; y <= L.y + L.h / 2; y += 12) g.lineTo(cut(i, y), y); g.lineTo(cut(i + 1, L.y + L.h / 2), L.y + L.h / 2); for (let y = L.y + L.h / 2; y >= L.y - L.h / 2; y -= 12) g.lineTo(cut(i + 1, y), y); g.closePath(); g.clip();
      g.fillStyle = BF.card; g.fillRect(L.x - L.w / 2, L.y - L.h / 2, L.w, L.h);
      if (it && it.img) { const s = Math.min(L.w * .84 / it.w, L.h * .6 / it.h); g.drawImage(it.img, L.x - it.w * s / 2, L.y - it.h * s / 2, it.w * s, it.h * s); }
      g.restore();
    });
  }
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const nv = v('navy'), cr = v('cream'), n2 = v('navy2');
  // the day: its date, over the businesses still running
  if (nv < 1) bfTag(c, '2 DEC 2026', 800, 120, v('date0'), { size: 60 });
  // ── one navy panel, both days ──
  if (nv > 0 && cr < 1) {
    const nx = 800 + 1900 * (1 - bfIO(nv)), rd = clamp(v('red')), gr = clamp(v('green'));
    bfSheet(c, nx, 450, 1800, 1100, BF.navy, { lift: 5 }, (g) => {
      g.save(); g.translate(-800, -450);
      bfT(g, 'BRK.B · TWO DAYS', S15A.x0 - 20, 150, { size: 50, align: 'left', col: BF.chalk, track: .5 });
      for (const pc of [1, 0, -2, -4, -6]) { const yy = s15Y(pc); bfT(g, (pc > 0 ? '+' : pc < 0 ? '−' : '') + Math.abs(pc) + '%', S15A.x0 - 26, yy, { size: 30, align: 'right', col: 'rgba(237,230,214,.62)' }); if (pc === 0) { g.save(); g.setLineDash([14, 10]); g.strokeStyle = 'rgba(237,230,214,.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(S15A.x0, yy); g.lineTo(S15A.x1, yy); g.stroke(); g.restore(); } else { g.fillStyle = 'rgba(237,230,214,.14)'; g.fillRect(S15A.x0, yy - 1, S15A.x1 - S15A.x0, 2); } }
      bfT(g, '9:30', S15A.x0, 742, { size: 28, col: 'rgba(237,230,214,.62)' }); bfT(g, '16:00', S15A.x1, 742, { size: 28, col: 'rgba(237,230,214,.62)' });
      for (const [fn, k, col] of [[s15Red, rd, BF.red], [s15Green, gr, '#3FAE7A']]) {
        if (k <= 0) continue; g.save(); g.strokeStyle = col; g.lineWidth = 9; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath();
        for (let u = 0; u <= k + 1e-6; u += .01) { const xx = S15A.x0 + (S15A.x1 - S15A.x0) * u, yy = s15Y(fn(u)); if (u === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.stroke();
        const xe = S15A.x0 + (S15A.x1 - S15A.x0) * k; g.fillStyle = col; g.beginPath(); g.arc(xe, s15Y(fn(k)), 13, 0, Math.PI * 2); g.fill(); g.restore();
      }
      g.restore();
    });
    c.save(); c.translate(nx - 800, 0);
    bfTag(c, '−5.1%', 1330, s15Y(-5.1) - 6, v('redTag'), { size: 60, col: BF.red, ink: '#FBF9F3', rot: -.02 }); bfT(c, '5 MAY 2025', 1330, s15Y(-5.1) + 62, { size: 32, col: '#E8857A', a: clamp(v('redTag') * 2), track: 1 });
    bfTag(c, '+0.39%', 1330, s15Y(.39) - 6, v('greenTag'), { size: 60, col: BF.green, ink: '#FBF9F3', rot: .02 }); bfT(c, '2 DEC 2026', 1330, s15Y(.39) + 62, { size: 32, col: '#7FD1A6', a: clamp(v('greenTag') * 2), track: 1 });
    c.restore();
  }
  // ── 2017: his guess; Wall Street dreaming of breaking it up; the stock rose a little; nothing changed ──
  if (cr > 0 && n2 < 1) {
    const cx = 800 + 1900 * (1 - bfIO(cr)), bb = v('bubble');
    bfSheet(c, cx, 450, 1800, 1100, BF.cream, { lift: 4 }, (g) => {
      g.save(); g.translate(-800, -450);
      g.fillStyle = 'rgba(31,42,60,.2)'; for (let yy = 12.5; yy < 1000; yy += 25) for (let xx = -87.5; xx < 1700; xx += 25) { g.beginPath(); g.arc(xx, yy, 2.2, 0, Math.PI * 2); g.fill(); }
      // the pencil thought bubble, from Wall Street
      if (bb > 0) { const e = bfOut(bb); g.save(); g.strokeStyle = BF.navy; g.lineWidth = 4; g.setLineDash([16, 10]); g.beginPath(); g.ellipse(S15_LOGO.x, S15_LOGO.y, 420 * e, 250 * e, -.03, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); for (const [bx, by, r] of [[780, 690, 14], [840, 640, 22], [905, 596, 30]]) { if (e < .5) continue; g.beginPath(); g.arc(bx, by, r * clamp(e * 2 - 1), 0, Math.PI * 2); g.stroke(); } g.restore(); }
      g.restore();
    });
    c.save(); c.translate(cx - 800, 0);
    // the 2017 print large in the middle, then aside for the bubble
    const sh = bfIO(v('shift17')), mx = (a, b) => a + (b - a) * sh, cd = v('card'), under = 1 - clamp((cd - .35) / .5);
    bfFootage(c, 'ft-2017-died', 12.5, { k: v('print17') * under, go: 1, ht: 1, to: [mx(800, 420), mx(370, 330), mx(800, 560), -.02], z: 1.05, fx: .42, fy: .3 });
    bfTag(c, '2017', mx(470, 210), mx(150, 150), v('y17') * under, { size: mx(64, 56) });
    const sl = v('slip'); if (sl > 0) bfSlip(c, mx(800, 430), mx(720, 618) + 60 * (1 - bfOut(sl)), mx(860, 640), mx(160, 128), S15_WORDS, 12, { sw: v('slipSw'), pad: 36, rot: -.01, a: clamp(sl * 3) * under });
    bfTag(c, 'WALL STREET', 720, 770, v('wall'), { size: 46, col: BF.card, rot: -.03 });
    s15Torn(c, v('tear'), v('logo'));
    // the 2 December card: up a little, on an ordinary day's trading
    if (cd > 0) {
      const L = bfLand(cd), w = 640, h = 420, ln = clamp(v('cardLine')), bars = v('bars');
      c.save(); c.translate(430, 470 - L.lift); c.scale(L.sc, L.sc);
      sheet(c, 0, 0, w, h, { lift: 14 + L.lift, a: L.a, rot: .015, kx: { col: '#F8F6EE' } }, (g) => {
        g.strokeStyle = 'rgba(110,140,170,.26)'; g.lineWidth = 1; for (let gx = -w / 2 + 20; gx < w / 2; gx += 24) { g.beginPath(); g.moveTo(gx, -h / 2); g.lineTo(gx, h / 2); g.stroke(); } for (let gy = -h / 2 + 20; gy < h / 2; gy += 24) { g.beginPath(); g.moveTo(-w / 2, gy); g.lineTo(w / 2, gy); g.stroke(); }
        bfT(g, 'BRK.B · 2 DEC 2026', -w / 2 + 28, -h / 2 + 38, { size: 34, align: 'left', track: .5 });
        if (ln > 0) { g.save(); g.strokeStyle = BF.green; g.lineWidth = 7; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); for (let u = 0; u <= ln + 1e-6; u += .02) { const xx = -w / 2 + 40 + (w - 200) * u, yy = -10 - s15Green(u) * 130; if (u === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy); } g.stroke(); g.restore(); }
        bfT(g, '+0.39%', w / 2 - 26, -60, { size: 48, align: 'right', col: BF.green, a: clamp(ln * 3 - 2) });
        if (bars > 0) { const base = h / 2 - 26, sc = 11; S15_VOL.forEach((vol, i) => { const k = bfOut(clamp(bars * 1.4 - i * .04)); if (k <= 0) return; const bx = -w / 2 + 60 + 50 * i, hh = vol * sc * k; g.fillStyle = i === 10 ? BF.green : '#A8A49B'; g.fillRect(bx - 17, base - hh, 34, hh); }); }
      });
      c.restore();
    }
    c.restore();
  }
  // ── his own shares, leaving slowly: the stack, the fortune, the trust, the children, 2034, four foundations ──
  if (n2 > 0) {
    const nx = 800 + 1900 * (1 - bfIO(n2)), st = v('stack'), dr = v('drain'), tl = bfIO(v('tl2')), mv = bfIO(v('stackMove')), S = { ...S15_STACK, x: 720 + (S15_STACK.x - 720) * mv };
    const dep = (j) => j / S15_N * .72, at = (j) => clamp((dr - dep(j)) / .28), gone = Array.from({ length: S15_N }, (_, j) => dr > dep(j)).filter(Boolean).length;
    bfSheet(c, nx, 450, 1800, 1100, BF.navy, { lift: 5 }, (g) => {
      g.save(); g.translate(-800, -450);
      // the pencil arrow from the stack to the trust
      const ar = v('arrow'); if (ar > 0) { g.save(); g.strokeStyle = BF.chalk; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([14, 10]); const a0 = [440, 300], a1 = [870, 220], cp = [640, 150], n = 30, m = Math.round(n * bfOut(ar)); g.beginPath(); g.moveTo(a0[0], a0[1]); for (let i = 1; i <= m; i++) { const t = i / n; g.lineTo((1 - t) * (1 - t) * a0[0] + 2 * t * (1 - t) * cp[0] + t * t * a1[0], (1 - t) * (1 - t) * a0[1] + 2 * t * (1 - t) * cp[1] + t * t * a1[1]); } g.stroke(); g.setLineDash([]); if (m >= n) { g.beginPath(); g.moveTo(a1[0] - 26, a1[1] - 12); g.lineTo(a1[0], a1[1]); g.lineTo(a1[0] - 20, a1[1] + 18); g.stroke(); } g.restore(); }
      // 2026 → 2034
      if (tl > 0) { const xe = S15_TL.x0 + (S15_TL.x1 - S15_TL.x0) * tl; g.fillStyle = BF.chalk; g.fillRect(S15_TL.x0, S15_TL.y - 3, xe - S15_TL.x0, 6); for (let yr = 0; yr <= 8; yr++) { const xx = S15_TL.x0 + (S15_TL.x1 - S15_TL.x0) * yr / 8; if (xx > xe + 1) break; g.fillRect(xx - 2, S15_TL.y - 12, 4, 24); if (yr < 8) bfT(g, String(2026 + yr), xx, S15_TL.y + 36, { size: 26, col: 'rgba(237,230,214,.7)' }); } }
      // Susie: no picture here, an outline
      const kd = v('kids'); if (kd > 2) { const k = clamp(kd - 2); g.save(); g.globalAlpha = clamp(k * 2); g.strokeStyle = BF.chalk; g.lineWidth = 4; g.setLineDash([12, 9]); g.strokeRect(1240 - 85, 440 - 110, 170, 220); g.restore(); }
      g.restore();
    });
    c.save(); c.translate(nx - 800, 0);
    // the stack: his shares, one sheet a step; they leave from the top
    const left = S15_N - gone;
    if (st > 0 && left > 0) { const L = bfLand(st), hh = S.step * left; bfSheet(c, S.x, S.base - hh / 2 - L.lift, S.w, hh, '#F4EFE2', { lift: 10 + L.lift, a: L.a, kx: { col: '#F4EFE2' } }, (g) => { for (let i = 0; i < left; i++) { const yy = -hh / 2 + S.step * i; g.fillStyle = i % 2 ? '#2A9163' : '#1F7A50'; g.fillRect(-S.w / 2, yy + S.step - 3, S.w, 3); g.fillStyle = 'rgba(31,42,60,.25)'; g.fillRect(-S.w / 2 + 16, yy + 5, S.w * .5, 2); } }); }
    bfPlate(c, 'HIS SHARES', S.x, S.base + 46, v('stackPlate'), { size: 38 });
    bfTag(c, '99.5%', S.x + 210, S.base - 150, v('pct'), { size: 62, rot: -.03 });
    bfFigure(c, S.x + 40, 168, v('fortune'), '$158 BILLION', 'HIS FORTUNE', { w: 470, h: 190, size: 76, subSize: 30 });
    bfCard(c, 'TRUST', 1060, 216, v('trust'), { size: 70, minW: 300 });
    // his three children (Peter is the man on the left of his picture: docs/buffett/plan.md)
    const kd = v('kids');
    if (kd > 0) { const k1 = clamp(kd), k2 = clamp(kd - 1);
      if (k1 > 0) { const L = bfLand(k1); bfPrint(c, 'howard-buffett', 880, 440 - L.lift, 170 * L.sc, 220 * L.sc, { a: L.a, lift: 10 + L.lift, rot: -.03, fy: .22, m: 9, tape: false }); }
      if (k2 > 0) { const L = bfLand(k2); bfPrint(c, 'peter-buffett', 1060, 440 - L.lift, 170 * L.sc, 220 * L.sc, { a: L.a, lift: 10 + L.lift, rot: .02, fx: .1, m: 9, tape: false }); }
      bfPlate(c, 'HOWARD', 880, 582, k1, { size: 34 }); bfPlate(c, 'PETER', 1060, 582, k2, { size: 34 }); bfPlate(c, 'SUSIE', 1240, 582, clamp(kd - 2), { size: 34 }); }
    bfTag(c, '2034', S15_TL.x1, S15_TL.y + 40, v('y2034'), { size: 46, rot: .02 });
    // the four foundations' columns, filling one after another; the shares on their way along the line
    const cnt = [0, 0, 0, 0];
    for (let j = 0; j < S15_N; j++) { const u = at(j), col = Math.floor(j / 6); if (u >= 1) { cnt[col]++; continue; } if (dr <= dep(j)) continue; const e = bfIO(u), tx = S15_COLS[col], x0 = S.x, y0 = S.base - S.step * (S15_N - j);
      const px = x0 + (tx - x0) * e, py = u < .5 ? y0 + (S15_TL.y - 26 - y0) * bfOut(u * 2) : S15_TL.y - 26 - (S.step * (j % 6) + 10) * bfIO((u - .5) * 2); bfSheet(c, px, py, 110, 24, '#F4EFE2', { lift: 18, rot: (hash(j, 3) - .5) * .3 * (1 - e), kx: { col: '#F4EFE2' } }, (g) => { g.fillStyle = '#2A9163'; g.fillRect(-55, 8, 110, 4); }); }
    S15_COLS.forEach((xx, i) => { if (cnt[i] <= 0) return; const hh = cnt[i] * S.step + 8; bfSheet(c, xx, S15_TL.y - 18 - hh / 2, 110, hh, '#2A9163', { lift: 10, kx: { col: '#2A9163' } }, (g) => { for (let q = 0; q < cnt[i]; q++) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-55, -hh / 2 + 6 + q * S.step, 110, 2); } }); });
    bfTag(c, '4 FOUNDATIONS', 830, 716, v('four'), { size: 40, col: BF.card, rot: -.02 });
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
