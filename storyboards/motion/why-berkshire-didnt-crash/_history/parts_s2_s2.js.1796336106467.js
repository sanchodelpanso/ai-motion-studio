// SC 02 · cigar-butt: the mill steps aside for BUFFETT, 32 and his teacher Graham; on the navy panel the mill is named
// and dies (its brick to grey dots) at $7.50 a share; a paper balance weighs that price against the cash and cloth
// inside ($10.25), the gap a bracket of $2.75; CIGAR BUTT, a stub, one free puff rising off it: the +$2.75 coin comes out of the puff. Page pixels (1600 × 900).
// Plan: docs/buffett/plans/01-04-pilot.md, scene 2.
const S2 = { px: 1080, py: 290, arm: 300, hang: 150 };
const S2_POSE = { start: [800, 430, 640], park: [290, 730, 330], front: [800, 440, 700] };
const S2_PUFF = [700, 140];   // where the puff settles, clear above the scale's beam: the coin forms in it, its tag beside it
const s2Mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
/** The balance's pans for a tilt th: [left, right] pan middles. */
function s2Pans(th, dx = 0) { const { px, py, arm, hang } = S2; return [[px + dx - arm * Math.cos(th), py - arm * Math.sin(th) + hang], [px + dx + arm * Math.cos(th), py + arm * Math.sin(th) + hang]]; }
function draw(c, p, ch, x) {
  const v = (k, d = 0) => ch[k] === undefined ? d : ch[k];
  c.save(); c.translate(-800, -450);
  // BUFFETT, 32 in 1962; his teacher; the arrow (under the navy panel, which covers them)
  const out = bfIO(v('out')), odx = 1300 * out;
  bfTag(c, '1962', 560 + odx, 256, v('y1962'), { size: 52 });
  bfCard(c, 'BUFFETT, 32', 700 + odx, 410, v('card'), { size: 90, sub: 'PARTNERSHIP · OMAHA', subSize: 32 });
  const gr = v('graham'); if (gr > 0) { const gx = 1230 + 600 * (1 - bfOut(gr)) + odx; bfCut(c, 'cut-graham', gx, 430, 320, { lift: 10 }); { const bk = _asset('the-intelligent-investor-cover'); if (bk && bk.img) kxCut(c, gx + 222, 500, 130, 193, { lift: 9, rot: .04, sk: .6 }, (g) => g.drawImage(bk.img, -65, -96.5, 130, 193)); } bfPlate(c, 'BENJAMIN GRAHAM', gx, 626, v('gplate'), { size: 40 }); }
  if (v('arrow') > 0) handArrow(c, 1092 + odx, 600, 978 + odx, 478, v('arrow'), { col: BF.navy, lw: 5, bend: -.3, head: 22, a: 1 - out });
  // the navy panel under the mill while it is the subject
  bfNavy(c, v('navy'));
  // the mill: steps aside, comes forward onto the panel, steps aside again
  let pose = S2_POSE.start; pose = s2Mix(pose, S2_POSE.park, bfIO(v('park'))); pose = s2Mix(pose, S2_POSE.front, bfIO(v('front'))); pose = s2Mix(pose, S2_POSE.park, bfIO(v('park2')));
  const mo = bfIO(v('millOut'));
  bfMill(c, pose[0] - 900 * mo, pose[1], pose[2], { grey: v('grey'), labelK: clamp(Math.max(1 - clamp(v('park') * 1.6), clamp(v('front') * 2 - 1)) - clamp(v('park2') * 1.6)),   // (no label while parked)
    label2: v('label2') });
  // $7.50 a share: on the mill, then flown onto the balance's left pan
  const th = .12 * bfIO(v('tilt')), bin = v('bal'), bdx = 760 * (1 - bfOut(bin)) - 1500 * bfIO(v('balOut')), [pl, pr] = s2Pans(th, bdx);
  const fl = bfIO(v('tagFly')), tx = 1085 + (pl[0] - 1085) * fl, ty = 285 + (pl[1] + 66 - 285) * fl;
  if (v('price') > 0) bfTag(c, '$7.50 PER SHARE', tx, ty, v('price'), { size: 40 + 0 * fl, rot: -.02 });
  // the balance: a paper post and beam, two pans on pencil strings; cash and cloth on the right; the tags; the bracket
  if (bin > 0 && v('balOut') < 1) {
    const { px, py } = S2, X0 = px + bdx;
    e2Paper(c, X0, py + 175, 30, 350, { col: '#C9B48F', lift: 6, fibre: .7 });                       // the post
    e2Paper(c, X0, py + 356, 240, 28, { col: '#BBA486', lift: 7, fibre: .7 });                       // its foot
    c.save(); c.translate(X0, py); c.rotate(th); e2Paper(c, 0, 0, S2.arm * 2 + 30, 22, { col: '#BBA486', lift: 9, fibre: .7 }); c.restore();   // the beam
    for (const pn of [pl, pr]) {
      const top = [pn[0], pn[1] - S2.hang]; bfPencil(c, [top, [pn[0] - 96, pn[1] - 8]], { lw: 3, seed: 3 }); bfPencil(c, [top, [pn[0] + 96, pn[1] - 8]], { lw: 3, seed: 5 });
      e2Paper(c, pn[0], pn[1], 220, 26, { col: '#C9B48F', lift: 8, fibre: .7, path: (g, w, h) => { g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2 - 22, h / 2); g.lineTo(-w / 2 + 22, h / 2); g.closePath(); } });
    }
    const cash = v('cash'); if (cash > 0) for (let i = 0; i < 3; i++) { const k = clamp(cash * 3 - i); if (k <= 0) continue; const L = bfLand(k); e2Paper(c, pr[0] - 46 + i * 3, pr[1] - 26 - i * 9 - 60 * (1 - bfOut(k)), 120, 52, { col: BF.green, lift: L.lift, a: L.a, rot: (i - 1) * .04, fibre: .5 }, (g) => { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.strokeRect(-50, -18, 100, 36); bfT(g, '$', 0, 1, { size: 30, col: 'rgba(255,255,255,.85)' }); }); }
    const cl = v('cloth'); if (cl > 0) { const L = bfLand(cl); kxCut(c, pr[0] + 58, pr[1] - 44 - 60 * (1 - bfOut(cl)), 96, 80, { lift: L.lift, a: L.a, sk: .6 }, (g) => { g.fillStyle = '#E8E1D0'; g.fillRect(-36, -40, 72, 80); g.strokeStyle = 'rgba(140,120,90,.45)'; g.lineWidth = 2; for (let yy = -30; yy < 40; yy += 10) { g.beginPath(); g.moveTo(-36, yy); g.lineTo(36, yy); g.stroke(); } g.beginPath(); g.ellipse(36, 0, 12, 40, 0, 0, Math.PI * 2); g.fillStyle = '#DCD3BE'; g.fill(); g.stroke(); g.beginPath(); for (let a = 0; a < 18; a += .3) g.lineTo(36 + Math.cos(a) * a * .6, Math.sin(a) * a * 2); g.stroke(); }); }
    const bl = v('bills'); if (bl > 0) for (let i = 0; i < 3; i++) { const k = clamp(bl * 3 - i); if (k <= 0) continue; const L = bfLand(k); e2Paper(c, pr[0] - 30 + i * 6, pr[1] - 74 - i * 6 - 60 * (1 - bfOut(k)), 108, 64, { col: '#FBF8F1', lift: L.lift, a: L.a, rot: -.08 + i * .07, fibre: .4 }, (g) => { if (i < 2) return; bfT(g, 'INVOICE', 0, -15, { size: 19, track: 1.5 }); g.strokeStyle = 'rgba(74,84,104,.45)'; g.lineWidth = 2; for (let yy = 2; yy <= 18; yy += 8) { g.beginPath(); g.moveTo(-40, yy); g.lineTo(40, yy); g.stroke(); } }); }
    if (v('worth') > 0) bfTag(c, '$10.25 PER SHARE', pr[0], pr[1] + 66, v('worth'), { size: 40, rot: .02 });
    // the gap between the pans: guide dashes from each pan to the post, an amber bracket between them, $2.75, the sum
    const br = v('bracket');
    if (br > 0) {
      c.save(); c.globalAlpha *= clamp(br * 3); c.setLineDash([8, 7]); c.strokeStyle = BF.navy; c.lineWidth = 2.5; c.beginPath(); c.moveTo(pl[0] + 112, pl[1]); c.lineTo(X0 + 40, pl[1]); c.moveTo(pr[0] - 112, pr[1]); c.lineTo(X0 + 40, pr[1]); c.stroke(); c.restore();
      const y0 = pl[1], y1 = y0 + (pr[1] - y0) * bfOut(br); marker(c, [[X0 + 30, y0], [X0 + 44, y0], [X0 + 44, y1], [X0 + 30, y1]], { col: BF.amber, lw: 7, seed: 6 });
      bfTag(c, '$2.75', X0 + 100, (pl[1] + pr[1]) / 2, clamp(br * 1.5 - .5), { size: 44 });
      if (v('sum') > 0) hand(c, '10.25 - 7.50', X0 + 26, pl[1] - 54, { size: 50, col: BF.navy, k: v('sum') });
    }
  }
  // CIGAR BUTT; the stub, thrown down; one free puff; the coin out of the gap (all slide off left together on clear)
  const clr = bfIO(v('clear')); c.save(); c.translate(-1500 * clr, 0);
  const cg = v('caps'); if (cg > 0) { const L = bfLand(cg); c.save(); c.globalAlpha *= L.a; bfT(c, 'CIGAR', 420, 196 - 20 * (1 - bfOut(cg)), { size: 120, track: 2 }); bfT(c, 'BUTT', 420, 316 - 20 * (1 - bfOut(cg)), { size: 120, track: 2 }); c.restore(); }
  const st = v('stub');
  if (st > 0) {
    const u = bfOut(clamp(st * 1.4)), bounce = Math.sin(clamp(st) * Math.PI * 2.2) * 18 * (1 - clamp(st)), L = bfLand(clamp(st * 2));
    kxCut(c, 400, 470 - 120 * (1 - u) - Math.abs(bounce), 440, 130, { lift: 8 + 30 * (1 - u), a: L.a, rot: -.05 + .05 * u, sk: .7 }, (g) => {
      g.beginPath(); g.moveTo(-210, -40); g.lineTo(150, -48); g.quadraticCurveTo(205, -46, 205, 0); g.quadraticCurveTo(205, 46, 150, 48); g.lineTo(-210, 40); g.lineTo(-200, 18); g.lineTo(-214, -4); g.lineTo(-202, -22); g.closePath(); g.fillStyle = '#7A4B2A'; g.fill();
      g.save(); g.clip(); g.strokeStyle = 'rgba(40,20,8,.35)'; g.lineWidth = 2; for (let i = -8; i < 12; i++) { g.beginPath(); g.moveTo(-220 + i * 40, -50); g.lineTo(-170 + i * 40, 50); g.stroke(); }
      g.fillStyle = 'rgba(255,220,170,.18)'; g.fillRect(-220, -40, 440, 22);
      g.fillStyle = '#9A9389'; g.fillRect(120, -60, 100, 120); g.fillStyle = 'rgba(60,56,50,.5)'; for (let i = 0; i < 40; i++) g.fillRect(120 + hash(i, 3) * 90, -48 + hash(i, 4) * 96, 6, 3); g.fillStyle = '#3B342D'; g.fillRect(118, -60, 6, 120);
      g.fillStyle = '#B23A2E'; g.fillRect(-120, -44, 46, 90); g.fillStyle = '#D9A53A'; g.fillRect(-120, -44, 46, 10); g.fillRect(-120, 34, 46, 10); g.restore();
    });
  }
  // the one free puff rises from the lit end into the clear space above the beam; the coin forms inside it as it thins away
  const cn = v('coin'), pf = bfSmoke(c, 606, 438, v('smoke'), { to: S2_PUFF, r: 68, fade: .55 * clamp(cn * 1.6 - .4) }) || S2_PUFF;
  if (cn > 0) bfCoin(c, pf[0], pf[1] + 4, 52 * bfOut(clamp(cn * 1.4)), { lift: 6 + 14 * (1 - cn), a: clamp(cn * 5) });
  if (v('coinTag') > 0) bfTag(c, '+$2.75', S2_PUFF[0] + 190, S2_PUFF[1] + 4, v('coinTag'), { size: 52 });
  c.restore();
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
