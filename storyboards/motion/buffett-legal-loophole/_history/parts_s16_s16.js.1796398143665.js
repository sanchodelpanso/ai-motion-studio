// SC 16 · teacher (round 4, docs/buffett/plans/05-16-staging.md): the 2017 meeting full screen, 6 MAY 2017; his own words
// on a slip as he says them, amber on "a decent job of teaching". A cream panel: THE MACHINE, its parts landing in a row
// as they are named (See's, the float, time), then a fourth, the handover (Abel and Howard). Last, scene 1's 2 December
// line on graph paper; his cut-out stands on it, lifts up and away, and leaves its white outline; the line runs on, flat
// and green, past the outline. Page pixels (1600 × 900).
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
const s16TankIn = (g, r) => cgDrumIcon(g, r);
const s16BallIn = (g, r) => cgBallIcon(g, r);
// the handover: Abel and Howard, two small prints side by side
const s16Two = (g, r) => { const w = r * .66, h = r * .9; [['greg-abel', -r * .36, -.05], ['howard-buffett', r * .36, .05]].forEach(([id, x, rot]) => { const it = _asset(id); g.save(); g.translate(x, r * .05); g.rotate(rot); g.fillStyle = '#FBFAF6'; g.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12); if (it && it.img) { const s = Math.max(w / it.w, h / it.h), sw = w / s, sh = h / s, sx = (it.w - sw) / 2, sy = Math.max(0, (it.h - sh) * .2); g.drawImage(it.img, sx, sy, sw, sh, -w / 2, -h / 2, w, h); } g.restore(); }); };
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
  if (ls > 0) {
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
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
