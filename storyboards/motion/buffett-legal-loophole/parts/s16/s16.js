// SC 16 · teacher (round 4, docs/buffett/plans/05-16-staging.md): the 2017 meeting full screen, 6 MAY 2017; his own words
// on a slip as he says them, amber on "a decent job of teaching". A cream panel: THE MACHINE, its parts landing in a row
// as they are named (See's, the float, time), then a fourth, the handover (Abel and Howard). Last, scene 1's 2 December
// line on graph paper; his cut-out stands on it, lifts up and away, and leaves its white outline; the line runs on, flat
// and green, past the outline. Then in memory (his photo, WARREN BUFFETT, 1930 – 2026) and the like and subscribe
// buttons, no words (scripts/buffett2/ending.mjs). Page pixels (1600 × 900).
const S16_SHOT = 'ft-2017-teach';
// his words, and which carry the amber swatch
const S16_WORDS = [['I', 46], ['really', 46], ['like', 46], ['teaching.', 46], ['…', 46], ['If', 46, 0, 'br'], ['somebody', 46], ['thought', 46], ['that', 46], ['I', 46], ['did', 46], ['a', 46, 1], ['decent', 46, 1], ['job', 46, 1], ['of', 46, 1], ['teaching,', 46, 1], ["I'd", 46], ['feel', 46], ['very', 46], ['good', 46], ['about', 46], ['that.', 46]];
// the row of parts
const S16_ROW = { y: 480, r: 160, gap: 370 };
// the last line: the day's shape (a dip at the open, a climb), then flat
const S16_L = { x0: 200, x1: 1440, y: 660, day: .62 };
const s16LY = (u) => { const d = S16_L.day; let p; if (u < .06) p = -.25 * bfIO(u / .06); else if (u < d) p = -.25 + 1.25 * Math.pow((u - .06) / (d - .06), 1.2); else p = 1; const taper = Math.min(1, u * 30) * Math.min(1, Math.abs(u - .06) * 12); return S16_L.y - p * 100 + (hash(Math.round(u * 90), 61) - .5) * 9 * taper * (u < d ? 1 : .35); };
const S16_CUT = { x: 1120, y: 480, h: 520 };
const s16Logo = (id, f = .66) => (g, r) => { const it = _asset(id); if (!it || !it.img) return; const s = Math.min(r * 2 * f / it.w, r * 2 * f / it.h); g.drawImage(it.img, -it.w * s / 2, -it.h * s / 2, it.w * s, it.h * s); };
// ── the end (scripts/buffett2/ending.mjs): in memory, then like and subscribe, without a word ──
// in memory: his 2015 photo, a print taped to a dark sheet; his name on cream tape; 1930 – 2026
const S16_MEM = { x: 530, y: 468, w: 470, h: 600, tx: 1140, ty: 420 };
// the three buttons: paper stickers on the same dark sheet, below the tribute (the camera travels down to them), each
// pressed in turn; no finger: the sticker presses flat, a dot where it is pressed, a ripple off it, and it flips on
// (the thumb inks in with a pop, subscribe goes grey with a yellow tick badge, the bell inks in and rings). [x, w, h]
const S16_BTN = { y: 452, like: [370, 350, 220], sub: [865, 500, 220], bell: [1295, 220, 220] };   // (70 apart, the row centred)
const S16_THUMB = 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z';
const S16_BELL = 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z';
const S16_RED = '#D9232D';   // (YouTube's red, printed on paper: matte, fibre and dots in it)
let __s16P = null;
const s16Path = (k) => { if (!__s16P) __s16P = { thumb: new Path2D(S16_THUMB), bell: new Path2D(S16_BELL) }; return __s16P[k]; };
/** A tap, k 0 → 1 over 0.8 s: the sticker presses flat by .28, flips on there, and comes back up; e runs 0 → 1 after. */
const s16Tap = (k) => k <= 0 ? { p: 0, on: false, e: 0 } : { p: k < .28 ? bfIO(k / .28) : 1 - bfOut(clamp((k - .28) / .45)), on: k >= .28, e: clamp((k - .28) / .72) };
/** A 24-unit icon, size tall, centred, in printed ink: outlined when off; on, its shape in halftone dots, solid toward
 *  the lower left and opening up toward the upper right, inside a thin ink edge. */
function s16Icon(g, id, size, on, lw) {
  const s = size / 24, P = s16Path(id); g.save(); g.scale(s, s); g.translate(-12, -11.5); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = CG.ink;
  if (on) {
    g.save(); g.clip(P); g.translate(12, 11.5); g.scale(1 / s, 1 / s); g.fillStyle = CG.ink;
    for (let yy = -size / 2, row = 0; yy <= size / 2; yy += 7, row++) for (let xx = -size / 2 + (row & 1) * 3.5; xx <= size / 2; xx += 7) {
      const t = clamp(.5 + yy / size * .8 - xx / size * .6); g.beginPath(); g.arc(xx, yy, 2.1 + 2.8 * t, 0, Math.PI * 2); g.fill();
    }
    g.restore(); g.lineWidth = 3 / s; g.stroke(P);
  } else { g.lineWidth = lw / s; g.stroke(P); }
  g.restore();
}
/** The dot print over a face: even, not shaded (a shaded face read as a plastic dome; the drum's green is flat too). */
function s16Shade(g, w, h) {
  g.fillStyle = 'rgba(36,34,30,.13)';
  for (let yy = -h / 2 + 5, row = 0; yy < h / 2; yy += 9, row++) for (let xx = -w / 2 + 5 + (row & 1) * 4.5; xx < w / 2; xx += 9) { g.beginPath(); g.arc(xx, yy, 1.9, 0, Math.PI * 2); g.fill(); }
}
/** A pill w × h (a disc when w = h) grown by m, its outline cut by hand: about 2 px of wobble. */
function s16Edge(g, w, h, m, seed) {
  const r = h / 2 + m, hw = Math.max(0, w / 2 - h / 2), N = 28, pts = [];
  for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + Math.PI * i / N; pts.push([hw + Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 1; i < 9; i++) pts.push([hw - 2 * hw * i / 9, r]);
  for (let i = 0; i <= N; i++) { const a = Math.PI / 2 + Math.PI * i / N; pts.push([-hw + Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 1; i < 9; i++) pts.push([-hw + 2 * hw * i / 9, -r]);
  g.beginPath();
  pts.forEach(([px, py], i) => { const nx = px - Math.max(-hw, Math.min(hw, px)), l = Math.hypot(nx, py) || 1, d = (hash(i, seed) - .5) * 4.4; const X = px + nx / l * d, Y = py + py / l * d; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
  g.closePath();
}
/** A paper sticker button w × h (a pill; a disc when w = h), die-cut with a white edge and lifted, pressed by tap k: it
 *  presses flat (its shadow closes, a touch smaller), a dot, then a ripple. face is a colour or (on) => colour;
 *  glyph(g, on, e) draws on it; o.tape tapes a corner (-1 top left, 1 top right). */
function s16Btn(c, x, y, w, h, k, face, glyph, o = {}) {
  const T = s16Tap(k), r = h / 2, fc = typeof face === 'function' ? face(T.on) : face, sc = 1 - .05 * T.p, rot = o.rot || 0;
  c.save(); c.translate(x, y); c.scale(sc, sc);
  kxCut(c, 0, 0, w + 44, h + 44, { rot, lift: 12 - 10 * T.p, a: o.a ?? 1, sk: .6 }, (g) => {
    s16Edge(g, w, h, 9, o.seed || 7); g.fillStyle = CG.sticker; g.fill();   // (the white die-cut edge, cut by hand)
    g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.fillStyle = fc; g.fill(); g.clip(); e2Fibre(g, -w / 2, -h / 2, w, h, .4); s16Shade(g, w, h); g.restore();
    glyph(g, T.on, T.e);
    if (k > 0 && k < .42) { g.beginPath(); g.arc(0, 0, h * .16 * Math.sin(Math.PI * clamp(k / .42)), 0, Math.PI * 2); g.fillStyle = 'rgba(36,34,30,.3)'; g.fill(); }   // (the dot where it is pressed)
  });
  if (o.tape) { c.rotate(rot); bfTape(c, o.tape * (w / 2 - h * .22), -h / 2 + 4, 120, 34, -.62 * o.tape, 1); }
  c.restore();
  if (T.e > 0 && T.e < 1) {   // the ripple off it, in cream on the dark sheet
    const e = bfOut(T.e), m = 14 + 46 * e; c.save(); c.globalAlpha *= .6 * (1 - T.e); c.strokeStyle = CG.paper; c.lineWidth = 2 + 6 * (1 - e);
    c.beginPath(); c.roundRect(x - w / 2 - m, y - h / 2 - m, w + m * 2, h + m * 2, r + m); c.stroke(); c.restore();
  }
}
/** like, subscribe and the bell, in a row at dy, pressed by kl, ks, kb. */
function s16Buttons(c, dy, kl, ks, kb) {
  const B = S16_BTN, y = B.y + dy, [lx, lw, lh] = B.like, [sx, sw, sh] = B.sub, [bx, bw, bh] = B.bell;
  // like: the thumb outlined, then inked in, with a pop and a burst of cream ticks
  s16Btn(c, lx, y, lw, lh, kl, '#EFE9DB', (g, on, e) => { const s = 1 + .22 * Math.sin(Math.PI * Math.min(1, e * 2.2)); g.scale(s, s); s16Icon(g, 'thumb', lh * .5, on, 7); }, { rot: -.02, tape: -1, seed: 11 });
  { const e = s16Tap(kl).e; if (e > 0 && e < 1) { const u = bfOut(e); c.save(); c.globalAlpha *= 1 - clamp((e - .45) / .55); c.strokeStyle = CG.paper; c.lineWidth = 7; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const an = -Math.PI * (.2 + .15 * i), r0 = lh * .62 + 10 * u, r1 = r0 + 34 * u; c.beginPath(); c.moveTo(lx + Math.cos(an) * r0 * 1.25, y + Math.sin(an) * r0); c.lineTo(lx + Math.cos(an) * r1 * 1.25, y + Math.sin(an) * r1); c.stroke(); }
    c.restore(); } }
  // subscribe: YouTube's red with its play mark; pressed, grey, the mark in ink, and a yellow badge with a tick lands
  const T = s16Tap(ks);
  s16Btn(c, sx, y, sw, sh, ks, (on) => on ? '#A59F8E' : S16_RED, (g, on) => {
    const w = sh * .5, h = sh * .35; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h * .28); g.fillStyle = on ? CG.ink : '#FBF8F1'; g.fill();
    g.beginPath(); g.moveTo(-w * .12, -h * .24); g.lineTo(w * .17, 0); g.lineTo(-w * .12, h * .24); g.closePath(); g.fillStyle = on ? '#A59F8E' : S16_RED; g.fill();
  }, { rot: .012, seed: 23 });
  if (T.on) { const L = bfLand(clamp(T.e * 2.4)), bxx = sx + sw / 2 - 34, byy = y - sh / 2 + 22, R = 46 * L.sc;
    kxCut(c, bxx, byy - (L.lift - 8) * .4, R * 2 + 30, R * 2 + 30, { rot: -.08, lift: L.lift + 4, a: L.a, sk: .6 }, (g) => {
      g.beginPath(); g.arc(0, 0, R + 7, 0, Math.PI * 2); g.fillStyle = CG.sticker; g.fill();
      g.save(); g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = CG.yellow; g.fill(); g.clip(); e2Fibre(g, -R, -R, R * 2, R * 2, .4); g.restore();
      g.beginPath(); g.moveTo(-R * .45, R * .02); g.lineTo(-R * .12, R * .36); g.lineTo(R * .48, -R * .32); g.strokeStyle = CG.ink; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
    }); }
  // the bell: outlined, then inked in, swinging, with its rings
  s16Btn(c, bx, y, bw, bh, kb, '#EFE9DB', (g, on, e) => {
    const sz = bh * .52, sw = on ? .42 * Math.sin(e * 20) * Math.pow(1 - e, 1.6) : 0;
    g.save(); g.translate(0, -sz * .42); g.rotate(sw); g.translate(0, sz * .42); s16Icon(g, 'bell', sz, on, 7); g.restore();
    if (on && e < 1) { g.save(); g.globalAlpha *= 1 - e; g.strokeStyle = CG.ink; g.lineWidth = 6; g.lineCap = 'round';
      for (const sd of [-1, 1]) for (const rr of [.62, .82]) { g.beginPath(); g.arc(0, -sz * .08, sz * rr, sd < 0 ? Math.PI - .42 : -.42, sd < 0 ? Math.PI + .42 : .42); g.stroke(); }
      g.restore(); }
  }, { rot: -.015, tape: 1, seed: 37 });
}
const s16TankIn = (g, r) => cgDrumIcon(g, r);
const s16BallIn = (g, r) => cgBallIcon(g, r);
// the handover: Abel and Howard, two small prints side by side
const s16Two = (g, r) => { [['cut-abel', -r * .34, -.05], ['cut-howard', r * .36, .05]].forEach(([id, x, rot]) => { const it = _asset(id); if (!it || !it.img) return; const h = r * 1.15, w = h * it.w / it.h; g.save(); g.translate(x, r * .2); g.rotate(rot); g.drawImage(it.img, -w / 2, -h / 2, w, h); g.restore(); }); };   // (Abel and Howard, their halftone cut-outs)
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const ft = v('ft'), pp = v('paper'), ls = v('lineSheet');
  // ── 6 May 2017: the meeting, full screen; his words on the slip ──
  if (ft > 0 && pp < 1) {
    const dx = 1800 * (1 - bfIO(ft)), pu = bfIO(v('push'));
    bfFootage(c, S16_SHOT, v('play'), { k: 1, dx, z: 1.03 + .16 * pu, fx: .5, fy: .4 - .1 * pu, low: v('low') });
    c.save(); c.translate(dx, 0);
    bfTag(c, '6 MAY 2017', 300, 118, v('tag'), { size: 54 });
    const sl = v('slip'); if (sl > 0) bfSlip(c, 800, 738 + 50 * (1 - bfOut(sl)), 1180, 210, S16_WORDS, v('words'), { sw: v('sw'), pad: 40, rot: -.008, a: clamp(sl * 3) });
    c.restore();
  }
  // ── the lesson was the machine: its parts in a row, as they are named; then the handover ──
  if (pp > 0 && ls < 1) {
    const px = 800 + 1900 * (1 - bfIO(pp));
    sheet(c, px, 450, 1800, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 1800, 1100, -100, -100, 1800, 1100); g.restore(); });
    c.save(); c.translate(px - 800, 0);
    bfTag(c, 'THE MACHINE', 800, 186, v('title'), { size: 64, rot: -.015 });
    c.restore();
  }
  // ── the day you leave is an ordinary day: scene 1's line on graph paper; his cut-out lifts away, its outline stays ──
  if (ls > 0 && v('mem') < 1) {
    const lx = 800 + 1900 * (1 - bfIO(ls)), ln = clamp(v('line')), lv = v('leave');
    sheet(c, lx, 450, 1800, 1100, { lift: 6, kx: { col: '#F1EBDA', bend: 0 } }, (g) => {
      cgLedger(g, 150 - 800, 150 - 450, 1490 - 800, 770 - 450, { cols: 8, rows: 5, crease: 0, sheet: [-800, -450, 800, 450] });
    });
    c.save(); c.translate(lx - 800, 0);
    const C = S16_CUT;
    bfOutline(c, 'cut-buffett', C.x, C.y, C.h, .78 * clamp(lv * 1.6));
    if (lv < 1) { const e = bfIO(lv); bfCut(c, 'cut-buffett', C.x, C.y - 70 * e, C.h, { lift: 12 + 70 * e, a: 1 - e, sc: 1 + .05 * e, rot: -.01 }); }
    bfTag(c, '2 DEC 2026', 430, 572, v('date'), { size: 56, rot: -.03 });
    // the line: printed over the paper, a dip at the open, a climb, then on, flat, past the outline
    const ink = pdAbove(c);
    if (ln > 0) {
      // (the line's ink is on the layer above the sheets: it stops at the dark sheet's edge as that slides over it)
      const mL = v('mem'), edge = mL > 0 ? 800 + 1900 * (1 - bfIO(mL)) - 900 - (lx - 800) : 1e5;
      ink.save(); ink.beginPath(); ink.rect(-2000, -2000, 2000 + edge, 5000); ink.clip();
      const n = 160, m = Math.max(1, Math.round(n * ln)), pts = []; for (let i = 0; i <= m; i++) { const u = i / n; pts.push([S16_L.x0 + (S16_L.x1 - S16_L.x0) * u, s16LY(u)]); }
      cgPlot(ink, pts, 1, { col: CG.green, lw: 13, edge: 9 }); cgDot(ink, pts[0][0], pts[0][1], 10, { col: CG.ink });
      const e = pts.at(-1); cgDot(ink, e[0], e[1], 13, { col: CG.green });
      ink.restore();
    }
    { const xu = S16_L.x0 + (S16_L.x1 - S16_L.x0) * S16_L.day; cgCallout(c, [['+0.39%', 50]], 760, 450, xu - 30, s16LY(S16_L.day) - 26, v('up'), { size: 50, rot: .02, seed: 55 }); }
    c.restore();
  }
  // the machine's parts, over everything: a row that stays centred as each part lands (the others move aside); at the
  // end it docks small along the top, still there, above the line and the outline
  if (pp > 0) {
    const px = 800 + 1900 * (1 - bfIO(pp)), dk = bfIO(v('dock')), R = S16_ROW, gap = R.gap + (150 - R.gap) * dk, y = R.y + (140 - R.y) * dk, sc = 1 + (.36 - 1) * dk;
    const cnt = ['p1', 'p2', 'p3', 'p4'].reduce((s, id) => s + bfIO(clamp(v(id) * 1.6)), 0), xAt = (i) => px + (i - (Math.max(1, cnt) - 1) / 2) * gap;
    const draws = [s16Logo('see-s-candies-logo', .72), s16TankIn, s16BallIn, s16Two], names = ["SEE'S CANDIES", 'FLOAT', 'TIME', 'ABEL · HOWARD'];
    ['p1', 'p2', 'p3', 'p4'].forEach((id, i) => { const k = v(id); if (k <= 0) return; c.save(); c.translate(xAt(i), y); c.scale(sc, sc); bfPart(c, i + 1, 0, 0, k, draws[i], { r: R.r }); c.restore(); bfPlate(c, names[i], xAt(i), y + R.r + 62, clamp((k - .3) / .5) * (1 - clamp(dk * 3)), { size: 38 }); });
  }
  // ── in memory: a dark sheet over the line; his photo lands, taped; WARREN BUFFETT on cream tape; 1930 – 2026; then
  //    down the same sheet to like and subscribe: the tribute rises out of the top as the buttons come up from below ──
  const mm = v('mem');
  if (mm > 0) {
    const mx = 800 + 1900 * (1 - bfIO(mm)), M = S16_MEM, tv = 980 * bfIO(v('card'));
    bfSheet(c, mx, 450, 1800, 1100, BF.navy, { lift: 6 }, () => {});
    c.save(); c.translate(mx - 800, 0);
    if (tv < 980) {
      c.save(); c.translate(0, -tv);
      const ph = v('photo'); if (ph > 0) { const L = bfLand(ph); bfPrint(c, 'warren-buffett-2010s', M.x, M.y - (L.lift - 8) * .5, M.w * L.sc, M.h * L.sc, { a: L.a, lift: L.lift + 6, rot: -.022, fy: .25, m: 16 }); }
      cgTape(c, 'WARREN BUFFETT', M.tx, M.ty, v('name'), { size: 86, col: CG.paper, ink: CG.ink, rot: -.012 });
      cgCaps(c, '1930 – 2026', M.tx, M.ty + 117, { size: 72, col: CG.paper, a: clamp(v('years') * 2), track: 2 });
      c.restore();
    }
    if (tv > 0) s16Buttons(c, 980 - tv, v('like'), v('sub'), v('bell'));
    c.restore();
  }
  // the fade to black (the reel's black is a sheet, on or off: it takes over once this is dark)
  const fd = v('fade'); if (fd > 0) { c.save(); c.fillStyle = 'rgba(5,5,7,' + clamp(fd).toFixed(3) + ')'; c.fillRect(-300, -300, 2200, 1500); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
