// SC 14 · the-handover (round 4, docs/buffett/plans/05-16-staging.md): a timeline on cream, MAY 2025 → DEC 2026,
// drawn slowly; Greg Abel's print on JAN 2026 (ENERGY · 2008–2018, GREG ABEL · CEO); on SEP 2026 Buffett's cut-out steps
// aside for Howard's print (HOWARD BUFFETT · CHAIRMAN). The house rises; evening falls on it, a TV glows behind the glass:
// YouTube, 1950s ADS. A navy panel: a crowd, 392,400 PEOPLE; the Omaha head office lands among them, a tower whose 25 windows
// light, a person in each: HEAD OFFICE · 25. Then the railroad, the insurers' tank and See's, each with
// its own home town, still running: the float arrives, the businesses earn. Page pixels (1600 × 900).
const S14_TL = { x0: 260, x1: 1340, y: 660 };   // (inset: MAY 2025 and DEC 2026 stay off the frame's edges)
const s14M = (m) => S14_TL.x0 + (S14_TL.x1 - S14_TL.x0) * m / 19;   // months after May 2025
/** The crowd on the navy panel: a person a place, staggered rows (nearly 400,000: a sea of them). */
const S14_CROWD = { cols: 50, rows: 20, x0: 150, y0: 250, px: 26, py: 28 };
const __s14Sp = new Map();
/** A person, head and shoulders, in col: drawn once at 4×, as a sprite (40 × 50: 0.8 wide to 1 tall). */
function s14Person(col) {
  if (__s14Sp.has(col)) return __s14Sp.get(col); const cv = _cv(40, 50), g = cv.getContext('2d'); g.fillStyle = col;
  g.beginPath(); g.arc(20, 13, 10, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(3, 50); g.bezierCurveTo(3, 30, 9, 26, 20, 26); g.bezierCurveTo(31, 26, 37, 30, 37, 50); g.closePath(); g.fill();
  __s14Sp.set(col, cv); return cv;
}
/** The Omaha head office: a die-cut office tower, w wide; 25 windows (5 × 5), lit one by one as lit runs 0…1, a person in
 *  each lit one (yellow on dark glass: it reads on the navy panel and on cream paper). */
function s14HQ(c, x, y, w, lit, o = {}) {
  const { a = 1, lift = 10, small = false } = o; if (a <= 0) return; const h = w * 1.3, e = small ? 7 : 11;
  kxCut(c, x, y, w + e * 2 + 4, h + e * 2 + 4, { lift, a, sk: .55 }, (g) => {
    const x0 = -w / 2, y0 = -h / 2, roof = h * .08, base = h * .16;
    g.fillStyle = CG.sticker; g.beginPath(); g.roundRect(x0 - e, y0 - e, w + e * 2, h + e * 2, e); g.fill();
    const gr = g.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, '#D9DDE2'); gr.addColorStop(1, '#BCC3CC'); g.fillStyle = gr; g.fillRect(x0, y0, w, h);
    g.fillStyle = '#8E98A6'; g.fillRect(x0, y0, w, roof);                                   // (its roof line)
    // its print: the drums' stipple, a little heavier down its shaded right side; a ledge at each floor
    if (!small) { g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.fillStyle = 'rgba(31,42,60,.32)'; for (let yy = y0 + 3; yy < y0 + h; yy += 6) for (let xx = x0 + 2 + ((yy / 6) % 2) * 3; xx < x0 + w; xx += 6) { const u = (xx - x0) / w; g.beginPath(); g.arc(xx, yy, .6 + .5 * u, 0, Math.PI * 2); g.fill(); } g.restore(); }
    const n = 5, gx = w * .1, gw = (w - gx * 2), cw = gw / n, top = y0 + roof + h * .05, rh = (h - roof - base - h * .07) / n, ww = cw * .68, wh = rh * .7;
    const sp = s14Person(BF.navy), on = Math.round(25 * clamp(lit) + .0001);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const wx = x0 + gx + cw * (i + .5), wy = top + rh * (j + .5), idx = [12, 6, 18, 2, 22, 8, 16, 0, 24, 10, 14, 4, 20, 7, 17, 1, 23, 11, 13, 3, 21, 9, 15, 5, 19].indexOf(j * n + i);
      if (!small) { g.fillStyle = '#7F8A99'; g.fillRect(wx - ww / 2 - 3, wy - wh / 2 - 3, ww + 6, wh + 6); }   // (its frame)
      g.fillStyle = idx < on ? CG_ROUTE.yellow.band : '#2A3446'; g.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
      if (!small && idx >= on) { g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(wx - ww / 2, wy + wh * .1); g.lineTo(wx - ww * .05, wy - wh / 2); g.lineTo(wx + ww * .2, wy - wh / 2); g.lineTo(wx - ww / 2, wy + wh * .45); g.closePath(); g.fill(); }   // (a glint on the dark glass)
      if (idx < on && !small) { const ph = wh * .78; g.drawImage(sp, wx - ph * .4, wy + wh / 2 - ph, ph * .8, ph); }
    }
    // a ledge under each floor of windows
    if (!small) { g.fillStyle = 'rgba(31,42,60,.22)'; for (let j = 1; j <= n; j++) g.fillRect(x0 + gx * .5, top + rh * j - rh * .08, w - gx, 3); }
    // its door
    g.fillStyle = '#2A3446'; g.fillRect(-w * .09, y0 + h - base * .85, w * .18, base * .85);
    g.strokeStyle = 'rgba(31,42,60,.55)'; g.lineWidth = small ? 1.5 : 2.5; g.strokeRect(x0, y0, w, h);
  });
}
const S14_HOUSE = { x: 800, y: 470, w: 1180, h: 820, fy: .62 };
// the house picture's lit panes, as fractions of the picture: two below, two above (the TV in the upper left one)
const S14_WIN = [[.64, .6, .028, .085], [.82, .6, .028, .085], [.49, .43, .05, .05], [.71, .42, .05, .05]];
/** A stream of bills rising off a picture: run seconds, from x, y, n bills. */
function s14Rise(c, x, y, run, a) {
  if (run <= 0 || a <= 0) return; const sp = 150, gap = 70, len = 230;
  for (let i = 0; i < 5; i++) { const d0 = run * sp - i * gap; if (d0 < 0) continue; const d = d0 % (len + gap); if (d > len) continue; const u = d / len; bfBill(c, x + 30 * Math.sin(u * 3 + i), y - d, 96, { rot: -.3 + .5 * u + i * .1, back: i % 2 === 1, lift: 16, a: a * clamp(u * 6) * clamp((1 - u) * 4) }); }
}
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  const pp = v('paper'), hs = v('house'), nv = v('navy'), p2 = v('paper2'), tt = v('tt');
  // ── the handover, on a timeline ──
  if (pp > 0 && hs < 1) {
    const pdx = 1900 * (1 - bfIO(pp)), tl = bfIO(v('tl'));
    // (style-4's timeline: a thick green line with a white edge, small ink ticks a month, big green dots on the four dates)
    sheet(c, 800 + pdx, 450, 2300, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 2300, 1100, -350, -100, 2300, 1100);
      if (tl > 0) {
        const xe = S14_TL.x0 + (S14_TL.x1 - S14_TL.x0) * tl, y = S14_TL.y; g.lineCap = 'round';
        g.strokeStyle = 'rgba(36,34,30,.55)'; g.lineWidth = 3; for (let m = 1; m < 19 * tl - .2; m++) { if (m === 8 || m === 16) continue; const xx = s14M(m); g.beginPath(); g.moveTo(xx, y - 20); g.lineTo(xx, y + 20); g.stroke(); }
        g.strokeStyle = CG.sticker; g.lineWidth = 26; g.beginPath(); g.moveTo(S14_TL.x0, y); g.lineTo(xe, y); g.stroke();
        g.strokeStyle = CG.green; g.lineWidth = 14; g.beginPath(); g.moveTo(S14_TL.x0, y); g.lineTo(xe, y); g.stroke();
      }
      for (const [m, k] of [[0, clamp(v('tl') * 4)], [8, v('jan')], [16, v('sep')], [19, clamp(v('tl') * 3 - 2)]]) {
        if (k <= 0) continue; const xx = s14M(m), r = 24 * bfOut(k); g.fillStyle = CG.sticker; g.beginPath(); g.arc(xx, S14_TL.y, r + 6, 0, Math.PI * 2); g.fill(); g.fillStyle = CG.green; g.beginPath(); g.arc(xx, S14_TL.y, r, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    });
    // the dates: the two ends on yellow blocks, the two handovers in ink
    c.save(); c.translate(pdx, 0);
    cgHi(c, 'MAY 2025', s14M(0), S14_TL.y + 70, clamp(v('tl') * 4), { size: 46, seed: 84 }); cgHi(c, 'DEC 2026', s14M(19) + 34, S14_TL.y + 70, clamp(v('tl') * 3 - 2), { size: 46, seed: 85 });
    bfT(c, 'JAN 2026', s14M(8), S14_TL.y + 70, { size: 44, a: clamp(v('jan') * 2), track: .5, col: CG.ink }); bfT(c, 'SEP 2026', s14M(16) - 24, S14_TL.y + 70, { size: 42, a: clamp(v('sep') * 2), track: .5, col: CG.ink });
    c.restore();
    c.save(); c.translate(pdx, 0);
    // January: Greg Abel
    const ab = v('abel'); if (ab > 0) { const L = bfLand(ab); bfCut(c, 'cut-abel', s14M(8), 340 - L.lift, 420 * L.sc, { a: L.a, lift: 10 + L.lift, rot: -.02 }); }
    bfTag(c, 'ENERGY · 2008–2018', s14M(8) - 150, 500, v('energy'), { size: 38, rot: -.04 });
    bfPlate(c, 'GREG ABEL · CEO', s14M(8), 586, v('ceo'), { size: 46 });
    // September: Buffett's cut-out steps aside for Howard
    const bu = v('buff'), ho = v('howard'), aside = bfIO(v('aside'));
    if (bu > 0 && aside < 1) { const L = bfLand(bu); bfCut(c, 'cut-buffett', s14M(16) + 330 * aside, 360, 420 * L.sc, { lift: L.lift + 4 + 30 * aside, a: L.a * (1 - aside), rot: .08 * aside }); }
    if (ho > 0) { const L = bfLand(ho); bfCut(c, 'cut-howard', s14M(16), 340 - L.lift, 420 * L.sc, { a: L.a, lift: 10 + L.lift, rot: .02 }); }
    bfPlate(c, 'HOWARD BUFFETT · CHAIRMAN', s14M(16) + 30, 586, v('chair'), { size: 40 });
    c.restore();
  }
  // ── and goes home: the house; evening; a TV behind the glass ──
  if (hs > 0 && nv < 1) {
    const H = S14_HOUSE, hy = 1200 * (1 - bfIO(hs)), ev = bfIO(v('eve')), it = _asset('buffett-s-omaha-house');
    sheet(c, H.x, H.y + hy, H.w, H.h, { lift: 16, rot: -.012, kx: { col: '#F7F3EA' } }, (g) => {
      const m = 16, iw = H.w - m * 2, ih = H.h - m * 2; g.fillStyle = '#D8D3C6'; g.fillRect(-iw / 2, -ih / 2, iw, ih);
      if (!it || !it.img) return; const s = Math.max(iw / it.w, ih / it.h), sw = iw / s, sh = ih / s, sy0 = (it.h - sh) * H.fy;
      g.drawImage(it.img, 0, sy0, sw, sh, -iw / 2, -ih / 2, iw, ih);
      // evening: the picture darkens and cools; the panes light
      if (ev > 0) {
        g.fillStyle = 'rgba(16,24,44,' + (.62 * ev).toFixed(3) + ')'; g.fillRect(-iw / 2, -ih / 2, iw, ih);
        S14_WIN.forEach(([fx, fy, fw, fh], i) => {
          const wx = -iw / 2 + fx * it.w * s, wy = -ih / 2 + (fy * it.h - sy0) * s, ww = fw * it.w * s, wh = fh * it.h * s, tv = i === 2;
          const fl = tv ? .75 + .25 * Math.sin(tt * 13) * Math.sin(tt * 7.3 + 1) : 1, col = tv ? '170,205,255' : '255,196,110';
          const gr = g.createRadialGradient(wx, wy, 2, wx, wy, Math.max(ww, wh) * 2.4); gr.addColorStop(0, 'rgba(' + col + ',' + (.55 * ev * fl).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = gr; g.fillRect(wx - ww * 3, wy - wh * 3, ww * 6, wh * 6);
          g.fillStyle = 'rgba(' + col + ',' + (.9 * ev * fl).toFixed(3) + ')'; g.fillRect(wx - ww / 2, wy - wh / 2, ww, wh);
        });
      }
    });
    c.save(); c.translate(0, hy);
    cgTape(c, 'OMAHA', 330, 120, v('omaha'), { size: 48, seed: 24 });
    bfLogo(c, 'youtube-logo', 560, 300, 260, 110, v('yt'), { rot: -.03 });
    bfTag(c, '1950s ADS', 560, 412, v('ads'), { size: 52, rot: .02 });
    c.restore();
  }
  // ── nearly 400,000 people: a crowd on a navy panel; the Omaha head office: a tower, 25 windows lit, a person in each
  // (the creator, 2026-12-06: "yellow on white almost invisible, and this circle is bad visual explanation of
  // headquarters and people": no dots, no disc; people as people, the head office as a building) ──
  if (nv > 0 && p2 < 1) {
    const nx = 800 + 1900 * (1 - bfIO(nv)), fill = v('fill'), dv = bfIO(v('dive')), lit = v('amber');
    bfSheet(c, nx, 450, 1800, 1100, BF.navy, { lift: 5 }, (g) => {
      g.save(); g.translate(-800, -450);
      const sp = s14Person(BF.chalk), { cols, rows, x0, y0, px, py } = S14_CROWD, cx = 800, cy = 500;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const sw = (i + j * .8) / (cols + rows * .8), k = clamp((fill - sw * .92) * 12); if (k <= 0) continue;
        const x = x0 + i * px + (j % 2) * px * .5 + (hash(i * 31 + j, 7) - .5) * 7, y = y0 + j * py + (hash(i * 31 + j, 8) - .5) * 6;
        // the head office comes in among them: they step back from its middle and dim
        const ex = (x - cx) / 300, ey = (y - cy) / 290, near = clamp(1.25 - Math.hypot(ex, ey)), al = (1 - .72 * dv) * (1 - near * dv);
        if (al <= .02) continue; const s2 = 20 * bfOut(k); g.globalAlpha = al; g.drawImage(sp, x - s2 * .4, y - s2 * .5, s2 * .8, s2);
      }
      g.restore();
    });
    c.save(); c.translate(nx - 800, 0);
    bfFigure(c, 1040, 128, v('total'), '392,400', 'PEOPLE', { w: 330, h: 200, size: 84, subSize: 32, a: 1 - clamp(dv * 2) });   // (above the crowd's top right, inside the margin)
    c.restore();
    // the head office: a tower lands in the middle of them; its windows light one by one, a person in each: 25
    if (dv > 0) { const L = bfLand(clamp(dv * 1.3)); s14HQ(c, 800, 500 - L.lift, 300 * L.sc, lit, { lift: 14 + L.lift, a: L.a }); }
    bfTag(c, 'HEAD OFFICE · 25', 1180, 470, v('head'), { size: 54, rot: -.02 });
  }
  // ── never run from Omaha: the railroad, the insurers, the candy shops, each still running ──
  if (p2 > 0) {
    const pdx = 1900 * (1 - bfIO(p2)), run = v('run'), fl = v('floatIn'), er = v('earn');
    sheet(c, 800 + pdx, 450, 2300, 1100, { lift: 4, kx: { col: CG.paper, bend: 0 } }, (g) => { g.save(); g.translate(-800, -450); g.drawImage(cgPaperCanvas(), 0, 0, 2300, 1100, -350, -100, 2300, 1100); g.restore(); });
    c.save(); c.translate(pdx, 0);
    cgLand(c, 'cut-train', 356, 500, 156, v('rail'), { rot: -.02 });
    const ins = v('ins'); if (ins > 0) { const L = bfLand(ins); bfTank(c, 800, 480 - L.lift, 330 * L.sc, 380 * L.sc, { a: L.a, lift: 12 + L.lift, level: .5 + .12 * bfIO(fl), tap: fl, inF: run, wave: tt * .3 }); cgLogoCut(c, 'geico-logo', 800, 580 - L.lift, 44, clamp(ins * 1.5 - .3), { rot: -.02 }); }
    cgLand(c, 'cut-seesbox', 1262, 470, 410, v('candy'), { rot: .03 });
    cgTape(c, 'FORT WORTH, TEXAS', 356, 700, v('c1'), { size: 40, rot: -.02, seed: 21 });
    cgTape(c, 'CHEVY CHASE, MD', 800, 730, v('c2'), { size: 40, rot: .015, seed: 22 });
    cgTape(c, 'SOUTH SAN FRANCISCO', 1270, 700, v('c3'), { size: 40, rot: -.015, seed: 23 });
    // the head office, small and apart (top right, clear of GEICO's tap): the same tower, its 25 windows lit
    const hq = v('hq');
    if (hq > 0) { const L = bfLand(hq); s14HQ(c, 930, 112 - L.lift, 84, 1, { lift: 8 + L.lift, a: L.a, small: true }); }
    bfTag(c, 'OMAHA · 25', 1100, 110, hq, { size: 44, rot: -.015 });
    s14Rise(c, 320, 290, v('earnRun'), clamp(er * 3)); s14Rise(c, 1280, 290, v('earnRun') - .3, clamp(er * 3));
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
