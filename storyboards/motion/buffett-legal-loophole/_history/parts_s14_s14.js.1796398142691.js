// SC 14 · the-handover (round 4, docs/buffett/plans/05-16-staging.md): a timeline on cream, MAY 2025 → DEC 2026,
// drawn slowly; Greg Abel's print on JAN 2026 (ENERGY · 2008–2018, GREG ABEL · CEO); on SEP 2026 Buffett's cut-out steps
// aside for Howard's print (HOWARD BUFFETT · CHAIRMAN). The house rises; evening falls on it, a TV glows behind the glass:
// YouTube, 1950s ADS. A navy panel: 392 dots, one for each thousand people, filling; the camera dives into one dot: a
// thousand pinpoints, 25 of them amber, HEAD OFFICE · 25. Then the railroad, the insurers' tank and See's, each with
// its own home town, still running: the float arrives, the businesses earn. Page pixels (1600 × 900).
const S14_TL = { x0: 200, x1: 1400, y: 660 };
const s14M = (m) => S14_TL.x0 + (S14_TL.x1 - S14_TL.x0) * m / 19;   // months after May 2025
const S14_DOTS = { cols: 28, rows: 14, x0: 214, y0: 236, gap: 36, r: 12, pick: [13, 6] };
const s14Dot = (i, j) => [S14_DOTS.x0 + i * S14_DOTS.gap, S14_DOTS.y0 + j * S14_DOTS.gap];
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
    bfSheet(c, 800 + pdx, 450, 1800, 1100, BF.cream, { lift: 4 }, (g) => {
      g.save(); g.translate(-800, -450);
      g.fillStyle = 'rgba(31,42,60,.2)'; for (let yy = 12.5; yy < 1000; yy += 25) for (let xx = -87.5; xx < 1700; xx += 25) { g.beginPath(); g.arc(xx, yy, 2.2, 0, Math.PI * 2); g.fill(); }
      if (tl > 0) {
        const xe = S14_TL.x0 + (S14_TL.x1 - S14_TL.x0) * tl; g.fillStyle = BF.navy; g.fillRect(S14_TL.x0, S14_TL.y - 4, xe - S14_TL.x0, 8);
        for (let m = 0; m <= 19 * tl + 1e-6; m++) { const xx = s14M(m), big = m === 0 || m === 8 || m === 16 || m === 19; g.fillRect(xx - 2, S14_TL.y - (big ? 16 : 9), 4, big ? 32 : 18); }
      }
      for (const [m, lab, k] of [[0, 'MAY 2025', clamp(v('tl') * 4)], [8, 'JAN 2026', v('jan')], [16, 'SEP 2026', v('sep')], [19, 'DEC 2026', clamp(v('tl') * 3 - 2)]]) {
        if (k <= 0) continue; const xx = s14M(m); g.save(); g.globalAlpha = clamp(k * 2); g.fillStyle = m === 0 ? BF.navy : BF.green; g.beginPath(); g.arc(xx, S14_TL.y, 15 * bfOut(k), 0, Math.PI * 2); g.fill(); g.restore();
        bfT(g, lab, xx, S14_TL.y + 52, { size: 36, a: clamp(k * 2), track: .5, col: m === 0 ? '#4A5468' : BF.navy });
      }
      g.restore();
    });
    c.save(); c.translate(pdx, 0);
    // January: Greg Abel
    const ab = v('abel'); if (ab > 0) { const L = bfLand(ab); bfPrint(c, 'greg-abel', s14M(8), 350 - L.lift, 330 * L.sc, 400 * L.sc, { a: L.a, lift: 10 + L.lift, rot: -.02, fy: .3 }); }
    bfTag(c, 'ENERGY · 2008–2018', s14M(8) - 150, 500, v('energy'), { size: 38, col: BF.card, rot: -.04 });
    bfPlate(c, 'GREG ABEL · CEO', s14M(8), 586, v('ceo'), { size: 46 });
    // September: Buffett's cut-out steps aside for Howard
    const bu = v('buff'), ho = v('howard'), aside = bfIO(v('aside'));
    if (bu > 0 && aside < 1) { const L = bfLand(bu); bfCut(c, 'cut-buffett', s14M(16) + 330 * aside, 360, 420 * L.sc, { lift: L.lift + 4 + 30 * aside, a: L.a * (1 - aside), rot: .08 * aside }); }
    if (ho > 0) { const L = bfLand(ho); bfPrint(c, 'howard-buffett', s14M(16), 350 - L.lift, 300 * L.sc, 400 * L.sc, { a: L.a, lift: 10 + L.lift, rot: .02, fy: .25 }); }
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
    bfTag(c, 'OMAHA', 330, 120, v('omaha'), { size: 48, col: BF.card });
    bfLogo(c, 'youtube-logo', 560, 300, 260, 110, v('yt'), { rot: -.03 });
    bfTag(c, '1950s ADS', 560, 412, v('ads'), { size: 52, rot: .02 });
    c.restore();
  }
  // ── nothing stops: 392 dots, one for each thousand people; the dive into one ──
  if (nv > 0 && p2 < 1) {
    const nx = 800 + 1900 * (1 - bfIO(nv)), fill = v('fill'), [pi, pj] = S14_DOTS.pick, dv = bfIO(v('dive')), ring = v('pickRing');
    bfSheet(c, nx, 450, 1800, 1100, BF.navy, { lift: 5 }, (g) => {
      g.save(); g.translate(-800, -450);
      const N = S14_DOTS.cols * S14_DOTS.rows;
      for (let n = 0; n < N; n++) {
        const i = n % S14_DOTS.cols, j = Math.floor(n / S14_DOTS.cols), sw = (i + j * .6) / (S14_DOTS.cols + S14_DOTS.rows * .6), k = clamp((fill - sw * .92) * 14); if (k <= 0) continue;
        const [dx, dy] = s14Dot(i, j), pick = i === pi && j === pj; g.globalAlpha = (pick ? 1 : 1 - .75 * dv); g.fillStyle = BF.chalk; g.beginPath(); g.arc(dx, dy, S14_DOTS.r * bfOut(k), 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      if (ring > 0) { const [dx, dy] = s14Dot(pi, pj); g.strokeStyle = BF.amber; g.lineWidth = 5; g.beginPath(); g.arc(dx, dy, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bfOut(ring)); g.stroke(); }
      g.restore();
    });
    c.save(); c.translate(nx - 800, 0);
    bfTag(c, '1 DOT = 1,000 PEOPLE', 420, 790, v('key') * (1 - dv), { size: 40, col: BF.card, rot: -.02 });
    bfFigure(c, 1390, 330, v('total') * (1 - dv), '392,400', 'PEOPLE', { w: 330, h: 200, size: 84, subSize: 32 });
    c.restore();
    // the dive: the one dot grows to fill the middle; inside it a thousand pinpoints, 25 amber
    if (dv > 0) {
      const [dx, dy] = s14Dot(pi, pj), cx = dx + (720 - dx) * dv, cy = dy + (450 - dy) * dv, R = 12 + 348 * dv;
      kxCut(c, cx, cy, R * 2 + 8, R * 2 + 8, { lift: 6 + 14 * dv, a: 1, sk: .5 }, (g) => {
        g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fillStyle = BF.chalk; g.fill();
        const pk = clamp(dv * 1.4 - .3); if (pk <= 0) return;
        for (let n = 0; n < 1000; n++) { const rr = R * .93 * Math.sqrt((n + .5) / 1000), an = n * 2.39996; const am = n < 25 && v('amber') > 0; g.fillStyle = am ? BF.amber : 'rgba(31,42,60,' + (.75 * pk).toFixed(3) + ')'; g.beginPath(); g.arc(Math.cos(an) * rr, Math.sin(an) * rr, am ? 6.5 * bfOut(v('amber')) + 2 : 4.2 * pk, 0, Math.PI * 2); g.fill(); }
      });
      bfTag(c, 'HEAD OFFICE · 25', 1330, 450, v('head'), { size: 54, rot: -.02 });
      bfTag(c, '1 DOT', 1240, 300, v('oneDot'), { size: 42, col: BF.card, rot: .02 });
    }
  }
  // ── never run from Omaha: the railroad, the insurers, the candy shops, each still running ──
  if (p2 > 0) {
    const pdx = 1900 * (1 - bfIO(p2)), run = v('run'), fl = v('floatIn'), er = v('earn');
    bfSheet(c, 800 + pdx, 450, 1800, 1100, BF.cream, { lift: 4 }, (g) => { g.save(); g.translate(-800, -450); g.fillStyle = 'rgba(31,42,60,.2)'; for (let yy = 12.5; yy < 1000; yy += 25) for (let xx = -87.5; xx < 1700; xx += 25) { g.beginPath(); g.arc(xx, yy, 2.2, 0, Math.PI * 2); g.fill(); } g.restore(); });
    c.save(); c.translate(pdx, 0);
    const rr = v('rail'); if (rr > 0) { const L = bfLand(rr); bfPrint(c, 'bnsf-freight-train', 320, 470 - L.lift, 470 * L.sc, 330 * L.sc, { a: L.a, lift: 10 + L.lift, rot: -.02 }); }
    const ins = v('ins'); if (ins > 0) { const L = bfLand(ins); bfTank(c, 800, 480 - L.lift, 330 * L.sc, 380 * L.sc, { a: L.a, lift: 12 + L.lift, level: .5 + .12 * bfIO(fl), tap: fl, inF: run, wave: tt * .3 }); bfLogo(c, 'geico-logo', 880, 330 - L.lift, 170, 76, ins, { rot: .03 }); }
    const ca = v('candy'); if (ca > 0) { const L = bfLand(ca); bfPrint(c, 'see-s-candies-box', 1280, 470 - L.lift, 440 * L.sc, 330 * L.sc, { a: L.a, lift: 10 + L.lift, rot: .025 }); }
    bfTag(c, 'FORT WORTH, TEXAS', 320, 700, v('c1'), { size: 40, col: BF.card, rot: -.02 });
    bfTag(c, 'CHEVY CHASE, MD', 800, 730, v('c2'), { size: 40, col: BF.card, rot: .015 });
    bfTag(c, 'SOUTH SAN FRANCISCO', 1280, 700, v('c3'), { size: 40, col: BF.card, rot: -.015 });
    // the head office, small and apart: one disc, 25 amber pinpoints
    const hq = v('hq');
    if (hq > 0) { const L = bfLand(hq); kxCut(c, 640, 140 - L.lift, 76, 76, { lift: 8 + L.lift, a: L.a, sk: .5 }, (g) => { g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.fillStyle = BF.chalk; g.fill(); for (let n = 0; n < 25; n++) { const rr = 28 * Math.sqrt((n + .5) / 25), an = n * 2.39996; g.fillStyle = BF.amber; g.beginPath(); g.arc(Math.cos(an) * rr, Math.sin(an) * rr, 3.6, 0, Math.PI * 2); g.fill(); } }); }
    bfTag(c, 'OMAHA · 25', 830, 140, hq, { size: 44, rot: -.015 });
    s14Rise(c, 320, 290, v('earnRun'), clamp(er * 3)); s14Rise(c, 1280, 290, v('earnRun') - .3, clamp(er * 3));
    c.restore();
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
