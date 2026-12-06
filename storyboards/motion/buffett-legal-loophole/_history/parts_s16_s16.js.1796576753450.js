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
const S16_MEM = { x: 530, y: 450, w: 470, h: 600, tx: 1140 };
// the three buttons: paper push-buttons on a cream sheet, each pressed in turn; no finger: the face sinks onto its side,
// a dot where it is pressed, a ripple off it, and it flips on (the like fills, subscribe goes grey with a tick, the bell
// fills and rings). [x, w, h] each; d the depth of a button's side.
const S16_BTN = { y: 452, d: 18, like: [370, 350, 220], sub: [865, 500, 220], bell: [1295, 220, 220] };   // (70 apart, the row centred)
const S16_THUMB = 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z';
const S16_BELL = 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z';
let __s16P = null;
const s16Path = (k) => { if (!__s16P) __s16P = { thumb: new Path2D(S16_THUMB), bell: new Path2D(S16_BELL) }; return __s16P[k]; };
/** A tap, k 0 → 1 over 0.8 s: the face sinks by .28, flips on there, and rises back; e runs 0 → 1 after the flip. */
const s16Tap = (k) => k <= 0 ? { p: 0, on: false, e: 0 } : { p: k < .28 ? bfIO(k / .28) : 1 - bfOut(clamp((k - .28) / .45)), on: k >= .28, e: clamp((k - .28) / .72) };
/** A 24-unit icon path, size tall, centred: outlined in lw when off, filled when on. */
function s16Icon(g, id, size, on, col, lw) {
  const s = size / 24; g.save(); g.scale(s, s); g.translate(-12, -11.5); g.lineJoin = 'round'; g.lineCap = 'round';
  if (on) { g.fillStyle = col; g.fill(s16Path(id)); } else { g.strokeStyle = col; g.lineWidth = lw / s; g.stroke(s16Path(id)); }
  g.restore();
}
/** Halftone dots darkening a face toward its lower left (the references' print), the face's top at -h/2 + dy. */
function s16Shade(g, w, h, dy) {
  g.fillStyle = 'rgba(36,34,30,.17)';
  for (let yy = -h / 2 + 5, row = 0; yy < h / 2; yy += 9, row++) for (let xx = -w / 2 + 5 + (row & 1) * 4.5; xx < w / 2; xx += 9) {
    const t = clamp((yy / h + .5) * .95 - (xx / w) * .4 - .38); if (t <= .02) continue;
    g.beginPath(); g.arc(xx, yy + dy, 3.5 * Math.sqrt(t), 0, Math.PI * 2); g.fill();
  }
}
/** A paper push-button w × h (a pill; a disc when w = h), its side showing under its face, pressed by tap k. face and
 *  side are colours, or (on) => colour; glyph(g, on, e) draws on the face. Returns the face's centre y. */
function s16Btn(c, x, y, w, h, k, face, side, glyph, o = {}) {
  const T = s16Tap(k), D = S16_BTN.d, dy = D * .75 * T.p, r = h / 2, fc = typeof face === 'function' ? face(T.on) : face, sc = typeof side === 'function' ? side(T.on) : side;
  kxCut(c, x, y, w + 44, h + D + 44, { rot: o.rot || 0, lift: 12 - 7 * T.p, a: o.a ?? 1, sk: .6 }, (g) => {
    g.translate(0, -D / 2);
    g.beginPath(); g.roundRect(-w / 2 - 9, -h / 2 - 9, w + 18, h + D + 18, r + 9); g.fillStyle = CG.sticker; g.fill();   // (the white die-cut edge)
    g.beginPath(); g.roundRect(-w / 2, -h / 2 + dy, w, h + D - dy, r); g.fillStyle = sc; g.fill();   // (its side, under the face)
    g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2 + dy, w, h, r); g.fillStyle = fc; g.fill(); g.clip();
    e2Fibre(g, -w / 2, -h / 2 + dy, w, h, .35); s16Shade(g, w, h, dy); g.restore();
    g.save(); g.translate(0, dy); glyph(g, T.on, T.e); g.restore();
    if (k > 0 && k < .42) { g.beginPath(); g.arc(0, dy, h * .16 * Math.sin(Math.PI * clamp(k / .42)), 0, Math.PI * 2); g.fillStyle = 'rgba(36,34,30,.3)'; g.fill(); }   // (the dot where it is pressed)
  });
  const fy = y - D / 2 + dy;
  if (T.e > 0 && T.e < 1) {   // the ripple off the face
    const e = bfOut(T.e), m = 14 + 46 * e; c.save(); c.globalAlpha *= .5 * (1 - T.e); c.strokeStyle = CG.ink; c.lineWidth = 2 + 6 * (1 - e);
    c.beginPath(); c.roundRect(x - w / 2 - m, fy - h / 2 - m, w + m * 2, h + m * 2, r + m); c.stroke(); c.restore();
  }
  return fy;
}
/** like, subscribe and the bell, in a row, pressed by kl, ks, kb. */
function s16Buttons(c, kl, ks, kb) {
  const B = S16_BTN, [lx, lw, lh] = B.like, [sx, sw, sh] = B.sub, [bx, bw, bh] = B.bell;
  // like: the thumb outlined, then filled, with a pop
  const ly = s16Btn(c, lx, B.y, lw, lh, kl, '#F6F2E8', '#BDB49F', (g, on, e) => { const s = 1 + .22 * Math.sin(Math.PI * Math.min(1, e * 2.2)); g.scale(s, s); s16Icon(g, 'thumb', lh * .5, on, CG.ink, 7); }, { rot: -.012 });
  { const e = s16Tap(kl).e; if (e > 0 && e < 1) { const u = bfOut(e); c.save(); c.globalAlpha *= 1 - clamp((e - .45) / .55); c.strokeStyle = CG.ink; c.lineWidth = 7; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const an = -Math.PI * (.2 + .15 * i), r0 = lh * .62 + 10 * u, r1 = r0 + 34 * u; c.beginPath(); c.moveTo(lx + Math.cos(an) * r0 * 1.25, ly + Math.sin(an) * r0); c.lineTo(lx + Math.cos(an) * r1 * 1.25, ly + Math.sin(an) * r1); c.stroke(); }
    c.restore(); } }
  // subscribe: YouTube's red with its play mark, then grey with a tick
  s16Btn(c, sx, B.y, sw, sh, ks, (on) => on ? '#D9D2C2' : '#FF0033', (on) => on ? '#A59D8A' : '#A8001F', (g, on, e) => {
    if (!on) { const w = sh * .5, h = sh * .35; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h * .28); g.fillStyle = '#FFFFFF'; g.fill(); g.beginPath(); g.moveTo(-w * .12, -h * .24); g.lineTo(w * .17, 0); g.lineTo(-w * .12, h * .24); g.closePath(); g.fillStyle = '#FF0033'; g.fill(); return; }
    const u = bfOut(Math.min(1, e * 2.5)), s = sh * .3; g.save(); g.beginPath(); g.rect(-s * 1.2, -s * 1.2, s * 2.4 * u, s * 2.4); g.clip();
    g.beginPath(); g.moveTo(-s * .78, s * .02); g.lineTo(-s * .22, s * .56); g.lineTo(s * .82, -s * .5); g.strokeStyle = CG.ink; g.lineWidth = 15; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); g.restore();
  }, { rot: .008 });
  // the bell: outlined, then filled, swinging, with its rings
  s16Btn(c, bx, B.y, bw, bh, kb, '#F6F2E8', '#BDB49F', (g, on, e) => {
    const sz = bh * .52, sw = on ? .42 * Math.sin(e * 20) * Math.pow(1 - e, 1.6) : 0;
    g.save(); g.translate(0, -sz * .42); g.rotate(sw); g.translate(0, sz * .42); s16Icon(g, 'bell', sz, on, CG.ink, 7); g.restore();
    if (on && e < 1) { g.save(); g.globalAlpha *= 1 - e; g.strokeStyle = CG.ink; g.lineWidth = 6; g.lineCap = 'round';
      for (const sd of [-1, 1]) for (const rr of [.62, .82]) { g.beginPath(); g.arc(0, -sz * .08, sz * rr, sd < 0 ? Math.PI - .42 : -.42, sd < 0 ? Math.PI + .42 : .42); g.stroke(); }
      g.restore(); }
  }, { rot: -.01 });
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
      const n = 160, m = Math.max(1, Math.round(n * ln)), pts = []; for (let i = 0; i <= m; i++) { const u = i / n; pts.push([S16_L.x0 + (S16_L.x1 - S16_L.x0) * u, s16LY(u)]); }
      cgPlot(ink, pts, 1, { col: CG.green, lw: 13, edge: 9 }); cgDot(ink, pts[0][0], pts[0][1], 10, { col: CG.ink });
      const e = pts.at(-1); cgDot(ink, e[0], e[1], 13, { col: CG.green });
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
  // ── in memory: a dark sheet over the line; his photo lands, taped; WARREN BUFFETT on cream tape; 1930 – 2026 ──
  const mm = v('mem'), cd = v('card');
  if (mm > 0 && cd < 1) {
    const mx = 800 + 1900 * (1 - bfIO(mm)), M = S16_MEM;
    bfSheet(c, mx, 450, 1800, 1100, BF.navy, { lift: 6 }, () => {});
    c.save(); c.translate(mx - 800, 0);
    const ph = v('photo'); if (ph > 0) { const L = bfLand(ph); bfPrint(c, 'warren-buffett-2010s', M.x, M.y - (L.lift - 8) * .5, M.w * L.sc, M.h * L.sc, { a: L.a, lift: L.lift + 6, rot: -.022, fy: .25, m: 16 }); }
    cgTape(c, 'WARREN BUFFETT', M.tx, 405, v('name'), { size: 86, col: CG.paper, ink: CG.ink, rot: -.012 });
    cgCaps(c, '1930 – 2026', M.tx, 522, { size: 72, col: CG.paper, a: clamp(v('years') * 2), track: 2 });
    c.restore();
  }
  // ── like and subscribe: a cream sheet over it, three paper buttons pressed in turn ──
  if (cd > 0) {
    const cx = 800 + 1900 * (1 - bfIO(cd));
    sheet(c, cx, 450, 1800, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 1800, 1100, -100, -100, 1800, 1100); g.restore(); });
    c.save(); c.translate(cx - 800, 0); s16Buttons(c, v('like'), v('sub'), v('bell')); c.restore();
  }
  // the fade to black (the reel's black is a sheet, on or off: it takes over once this is dark)
  const fd = v('fade'); if (fd > 0) { c.save(); c.fillStyle = 'rgba(5,5,7,' + clamp(fd).toFixed(3) + ')'; c.fillRect(-300, -300, 2200, 1500); c.restore(); }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
