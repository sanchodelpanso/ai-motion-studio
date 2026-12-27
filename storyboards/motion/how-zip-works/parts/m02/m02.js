// SC 02 · inside it (machine). The flood runs back into the open envelope, which stays at the top; sixteen zip
// envelopes come out of it into a 4 × 4 grid (layer 1 · 16 files); the frame dives into one of them, which opens into
// sixteen more, five layers down (256, 4,096, 65,536, 1,048,576 files); one bottom zip opens and a single file card
// (take the-promise@mat: the same dive, then a case file) comes out, 4.3 GB. Then the dive runs backward into the envelope, which lands on a manila folder: the ratio
// 100,000,000,000 : 1 over it, 42 KB large under it; a normal zip's 3 : 1 beside it, small; the ratio swells on the
// question; the envelope's flap lifts and two paper chips come out of it, "?" on each: trick 1, trick 2.
const ZP02 = { C: [800, 460], px: 226, py: 140, ew: 150, Z: 6.2, pick: [6, 9, 10, 5, 5], top: [800, 112, 132], home: [269, 204, 192], goal: [800, 310, 2.5], hero: [800, 748, 120] };
// an entrance that overshoots a little and settles (paper: about 5%)
const zp02Back = (k) => { const c1 = 1.25, c3 = c1 + 1, q = clamp(k) - 1; return 1 + c3 * q * q * q + c1 * q * q; };
const zp02Cell = (i) => [((i % 4) - 1.5) * ZP02.px, ((i >> 2) - 1.5) * ZP02.py];
// a phone as storage (as SC 01 draws it): outline, its screen filled with small files from the top
function zp02Store(c, x, y, s, k, a = 1) {
  zpPhone(c, x, y, s, 0, a); if (k <= 0) return;
  const sw = 15.6 * s, sh = 31.6 * s, x0 = x - sw / 2, y0 = y - 19 * s + 6.2 * s, g = 1.4 * s, tw = (sw - g * 3) / 2, th = (sh - 3 * s - g * 5) / 4;
  c.save(); c.globalAlpha *= a; c.fillStyle = 'rgba(255,160,50,.9)';
  for (let t = 0; t < 8; t++) { const kt = clamp(k * 8 - t); if (kt <= 0) break; c.fillRect(x0 + g + (t % 2) * (tw + g), y0 + g + Math.floor(t / 2) * (th + g), tw, th); }
  c.restore();
}
// one small zip of a layer, in its grid's own coordinates; sc: how large the grid is drawn (small ones carry no name)
function zp02Zip(c, x, y, a, sc, o = {}) {
  if (a <= .01) return;
  // paper never goes half-transparent: it darkens toward the ground as a solid, and only its last step is a fade
  if (o.fade) return zpEnvelope(c, x, y, ZP02.ew, { label: sc > .42 && !o.bare ? '.zip' : '', size: 31, tape: 0, lift: 4, a, flap: o.flap || 0, glow: o.glow || 0 });
  zpEnvelope(c, x, y, ZP02.ew, { label: sc > .42 && !o.bare ? '.zip' : '', size: 31, tape: 0, lift: 4, a: clamp(a / .15) * (o.ea == null ? 1 : o.ea), flap: o.flap || 0, glow: o.glow || 0 });
}
// a layer's sixteen zips; o.pick the one dived into (drawn by the caller), o.others their strength, o.from they fly out of there (o.out 0…1)
function zp02Grid(c, sc, o = {}) {
  const { a = 1, pick = -1, others = 1, out = 1, from = null } = o;
  for (let i = 0; i < 16; i++) {
    if (i === pick) continue;
    const [gx, gy] = zp02Cell(i); let x = gx, y = gy, s = 1, ka = 1;
    if (from) { const k = clamp(out * 2.4 - (i / 15) * 1.4), e = eout(k); x = lerp(from[0], gx, e); y = lerp(from[1], gy, e); s = lerp(.45, 1, zp02Back(k)); ka = clamp(k * 5); }
    if (ka * a * others <= .01) continue;
    if (s !== 1) { c.save(); c.translate(x, y); c.scale(s, s); zp02Zip(c, 0, 0, others, sc * s, { ea: a * ka }); c.restore(); } else zp02Zip(c, x, y, others, sc, { ea: a * ka });
  }
}
function draw(c, p, ch, x) {
  const back = clamp(ch.back ?? 1), out = clamp(ch.out || 0), pick = clamp(ch.pick || 0), d = Math.max(0, Math.min(4, ch.d || 0)), file = clamp(ch.file || 0);
  const home = clamp(ch.home || 0), shut = clamp(ch.shut || 0), sum = clamp(ch.sum || 0), hr = clamp(ch.hero || 0), hero = eio(hr), goal = 0, caps = 0, normal = clamp(ch.normal || 0), ask = clamp(ch.ask || 0), tricks = clamp(ch.tricks || 0);
  const Z = ZP02.Z, C = ZP02.C;
  c.save(); c.translate(-W / 2, -H / 2);
  // the phones break back into grains, and the grains run home
  if (false) {
    const ph = 1 - clamp(back * 3);
    if (ph > 0) {
      const cols = 17, rows = 8; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) zp02Store(c, 800 + (i - (cols - 1) / 2) * 82, 515 + (j - (rows - 1) / 2) * 66, 1.1, 1, .9 * ph);
      zpTag(c, 560, 818, 'each icon = 125 phones', { size: 34, a: ph, rot: -.02 }); zpTag(c, 1050, 818, '1 phone = 256 GB', { size: 34, a: ph, rot: .02 });
    }
    const hb = eio(back); zpFlood(c, lerp(1150, ZP02.top[0], hb), lerp(142, ZP02.top[1], hb), 1 - hb, { a: lerp(.1, 1, clamp(back * 4)), clear: [[ZP_CX - 70, ZP_CY + 30, 190, 75, 1 - hb]] });
  }
  // the dive: layer k fills the frame; f of the way into its picked zip, whose own sixteen are layer k + 1
  const last = d >= 4 - 1e-6, k = Math.min(3, Math.floor(d)), f = last ? 0 : d - k, z = Math.pow(Z, f), t = (1 - 1 / z) / (1 - 1 / Z), pk = ZP02.pick[k], pc = zp02Cell(pk);
  const eh = eio(home), eb = eio(back), fly = eio(clamp(goal / .8)), fa = 1 - clamp((goal - .5) / .2);
  // the file's own envelope: at the top while its layers are out, home to the centre and shut for the question, then into the goal note
  let ex = lerp(lerp(1150, ZP02.top[0], eb), ZP02.home[0], eh), ey = lerp(lerp(152, ZP02.top[1], eb), ZP02.home[1], eh), ew = lerp(lerp(190, ZP02.top[2], eb), ZP02.home[2], eh);
  ex = lerp(ex, ZP02.goal[0] + 112 * ZP02.goal[2], fly); ey = lerp(ey, ZP02.goal[1] - 16 * ZP02.goal[2], fly); ew = lerp(ew, 52 * ZP02.goal[2], fly);
  ex += lerp(380, 0, eio(clamp(tricks * 1.6))) * eh * (1 - fly);
  const thud = Math.sin(Math.PI * clamp((shut - .55) / .45)); ew *= 1 + .07 * thud; ey += 7 * thud;
  const envelope = () => { if (fa > 0) zpEnvelope(c, ex, ey, ew, { flap: 1 - eio(shut), tape: clamp(shut * 2 - 1) * (1 - clamp(tricks * 4)), lift: 7, glow: 0, a: fa, size: lerp(lerp(20, 15, eb), ew * .072, eh), dashed: goal > .35 ? 1 : 0, fill: 1 - eio(clamp((goal - .35) / .4)) }); };
  // the bottom layer is a million: a wall of small zips fills the frame round the sixteen in front
  const wall = clamp(d - 3.15) / .85 * (1 - .75 * eio(file));
  if (wall > 0 && false) {
    c.save(); c.fillStyle = ZP.paper;
    for (let j = 0; j < 34; j++) for (let i = 0; i < 60; i++) {
      const wx = 14 + i * 26.6, wy = 12 + j * 22.4; if (Math.abs(wx - C[0]) < 470 && Math.abs(wy - C[1]) < 300) continue; if (wy > 735 && Math.abs(wx - 800) < 560) continue; if (wx > 1370 && wy < 130) continue;
      const kk = clamp(wall * 2.6 - Math.hypot(wx - C[0], (wy - C[1]) * 1.6) / 900 * 1.4 - hash(i, j) * .2); if (kk <= 0) continue;
      c.globalAlpha = kk * (.1 + .16 * hash(j, i + 9)); c.fillRect(wx - 9, wy - 7, 18, 14);
    }
    c.restore();
  }
  // the dive's streaks: thin amber lines running out from the centre while the frame moves in (or back)
  const rush = last ? 0 : Math.pow(Math.sin(Math.PI * f), 2);
  if (rush > .02 && false) {
    c.save(); c.strokeStyle = ZM.paper; c.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const an = hash(i, 3) * Math.PI * 2, u = (hash(i, 7) + f * 1.6) % 1, r0 = 330 + u * 640, len = (40 + 150 * hash(i, 11)) * rush * (r0 / 500), cx = Math.cos(an), sy = Math.sin(an) * .62;
      c.globalAlpha = .4 * rush * Math.sin(Math.PI * u) * (.45 + .55 * hash(i, 5)); c.lineWidth = 2 + 1.6 * hash(i, 13);
      c.beginPath(); c.moveTo(C[0] + cx * r0, C[1] + sy * r0); c.lineTo(C[0] + cx * (r0 + len), C[1] + sy * (r0 + len)); c.stroke();
    }
    c.restore();
  }
  // the case file (the mat look): two tabs slide out from behind a manila folder; on the folder the file, a gauge
  // run far past what a normal zip does, and the ratio
  if (home > 0) {
    // as the references set it: the envelope is filed in the folder (it goes in under it); papers inside; the two trick
    // cards slide out from inside, tucked under the front cover, their signs in ink
    envelope();
    const fdx = lerp(380, 0, eio(clamp(tricks * 1.6))), FX = 420 + fdx, FY = 470 + 900 * (1 - eout(home)), FW = 540, FH = 640, FR = -.025, FS = 1.14;
    c.save(); c.translate(FX, FY); c.scale(FS, FS); c.translate(-FX, -FY);
    // the folder: its back sheet with a tab, the papers in it
    const tab = (g, w, h) => { g.moveTo(-w / 2, -h / 2 + 46); g.lineTo(w / 2 - 250, -h / 2 + 46); g.lineTo(w / 2 - 222, -h / 2); g.lineTo(w / 2 - 24, -h / 2); g.lineTo(w / 2, -h / 2 + 30); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); };
    zpPaper(c, FX + 22, FY - 14, FW + 16, FH, { lift: 5, col: ZM.manilaDeep, rot: FR, edge: null, path: tab });
    zpPaper(c, FX + 30, FY + 4, FW - 20, FH - 70, { lift: 2, col: '#F4EEDC', rot: FR + .012, r: 3, edge: null });
    zpPaper(c, FX + 18, FY + 12, FW - 20, FH - 64, { lift: 2, col: ZM.paper, rot: FR - .006, r: 3, edge: null });
    for (let i = 0; i < 2; i++) {
      const k = clamp(tricks * 1.5 - i * .45); if (k <= 0) continue; const e = zp02Back(k), tx = FX + lerp(-10, 470, e), ty = FY + (i ? 150 : -150);
      zpPaper(c, tx, ty, 560, 232, { lift: 4 + 8 * (1 - eout(k)), col: ZM.paper, r: 12, edge: null, rot: i ? .012 : -.015 }, (g) => {
        zpText(g, 'TRICK ' + (i + 1) + ':', -150, -62, { size: 38, w: 600, col: ZM.ink, align: 'left', track: 1 });
        zpText(g, i ? 'FREQUENCIES' : 'REPEATS', -150, -6, { size: i ? 46 : 56, w: 700, col: ZM.ink, align: 'left' });
        zpText(g, i ? '(HUFFMAN)' : '(LZ77)', -150, 52, { size: 38, w: 600, col: ZM.ink, align: 'left' });
        // its sign, in ink: two arrows chasing round, or a small tree
        g.save(); g.translate(i ? 214 : 196, i ? 2 : 4); g.strokeStyle = ZM.ink; g.fillStyle = ZM.ink; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
        if (!i) { for (const sg of [1, -1]) { g.beginPath(); g.arc(0, 0, 40, sg > 0 ? Math.PI * 1.12 : Math.PI * .12, sg > 0 ? Math.PI * 1.88 : Math.PI * .88); g.stroke(); const an = sg > 0 ? Math.PI * 1.88 : Math.PI * .88, hx = Math.cos(an) * 40, hy = Math.sin(an) * 40, tx2 = -Math.sin(an), ty2 = Math.cos(an); g.beginPath(); g.moveTo(hx + tx2 * 15, hy + ty2 * 15); g.lineTo(hx - ty2 * 11 - tx2 * 2, hy + tx2 * 11 - ty2 * 2); g.lineTo(hx + ty2 * 11 - tx2 * 2, hy - tx2 * 11 - ty2 * 2); g.closePath(); g.fill(); } }
        else { g.lineWidth = 5; const P = [[0, -42], [-30, -6], [30, -6], [12, 34], [48, 34]]; g.beginPath(); g.moveTo(0, -42); g.lineTo(-30, -6); g.moveTo(0, -42); g.lineTo(30, -6); g.lineTo(12, 34); g.moveTo(30, -6); g.lineTo(48, 34); g.stroke(); for (const [qx, qy] of P) { g.beginPath(); g.arc(qx, qy, 9, 0, Math.PI * 2); g.fill(); } }
        g.restore();
      });
    }
    // the front cover: its top right corner cut away, a thumb notch on its right edge where the cards come out
    const cover = (g, w, h) => { g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2 - 56, -h / 2); g.lineTo(w / 2, -h / 2 + 56); g.lineTo(w / 2, -12); g.quadraticCurveTo(w / 2 - 34, 10, w / 2, 32); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); };
    zpPaper(c, FX, FY + 10, FW, FH - 30, { lift: 8, col: ZM.manila, rot: FR, r: 6, edge: null, path: cover }, (g) => {
      zpText(g, '42.zip', -FW / 2 + 40, -226, { size: 70, w: 700, col: ZM.ink, align: 'left' });
      zpText(g, '42 KB', -FW / 2 + 40, -160, { size: 44, w: 600, col: ZM.ink, align: 'left' });
      // the gauge: a half dial; what a normal zip manages is a mark near the start; the needle runs to the far end
      const gx = 0, gy = 110, r = 170, sw = eio(sum), shake = Math.sin(ask * Math.PI * 9) * .05 * Math.sin(Math.PI * ask), ang = Math.PI * (1 - lerp(.02, .97, sw)) + shake;
      g.save(); g.lineCap = 'butt'; g.strokeStyle = ZM.ink; g.lineWidth = 13; g.beginPath(); g.arc(gx, gy, r, Math.PI, Math.PI * 1.72); g.stroke();
      g.strokeStyle = ZM.orange; g.lineWidth = 24; g.beginPath(); g.arc(gx, gy, r - 5, Math.PI * 1.72, Math.PI * 2); g.stroke();
      g.strokeStyle = ZM.ink; g.lineWidth = 4; for (let t = 0; t <= 8; t++) { const a = Math.PI * (1 + t / 8); g.beginPath(); g.moveTo(gx + Math.cos(a) * (r - 26), gy + Math.sin(a) * (r - 26)); g.lineTo(gx + Math.cos(a) * (r - 46), gy + Math.sin(a) * (r - 46)); g.stroke(); }
      g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.cos(-ang) * (r - 30), gy + Math.sin(-ang) * (r - 30)); g.stroke(); g.fillStyle = ZM.ink; g.beginPath(); g.arc(gx, gy, 15, 0, Math.PI * 2); g.fill();
      g.restore();
      if (normal > 0) { const na = clamp(normal * 3), a = Math.PI * 1.06; g.save(); g.globalAlpha *= na; g.strokeStyle = ZM.orangeDeep; g.lineWidth = 7; g.beginPath(); g.moveTo(gx + Math.cos(a) * (r - 22), gy + Math.sin(a) * (r - 22)); g.lineTo(gx + Math.cos(a) * (r + 22), gy + Math.sin(a) * (r + 22)); g.stroke(); g.restore(); zpText(g, 'a normal zip', -FW / 2 + 28, gy + 44, { size: 32, w: 700, col: ZM.ink, align: 'left', a: na }); zpText(g, '3 : 1', -FW / 2 + 28, gy + 86, { size: 40, w: 700, col: ZM.orangeDeep, align: 'left', a: na }); }
      const full = '100,000,000,000 : 1';
      zpText(g, full.slice(0, Math.ceil(full.length * clamp(sum * 1.15))), 0, gy + 148, { size: 41 * (1 + .06 * Math.sin(Math.PI * ask)), w: 700, col: ZM.orangeDeep, a: clamp(sum * 6) });
    });
    if (ask > .45) zmStamp(c, FX + 156, FY + 168, 'HOW?', { plate: null, k: clamp((ask - .45) * 4), size: 50, rot: .1 });
    c.restore();
    // tweezers (as the reference has them) pinch the second trick card at its right end and pull it out
    { const k2 = clamp(tricks * 1.5 - .45), e2 = zp02Back(k2), tx2 = FX + lerp(-10, 470, e2) + 262, ty2 = FY + 160; zmTweez(c, FX + (tx2 - FX) * FS, FY + (ty2 - FY) * FS, .5, clamp(tricks * 3.6), clamp((k2 - .72) * 3.6), { d: 700 }); }
  }
  if (out > 0) {
    c.save(); c.translate(C[0] - z * pc[0] * t, C[1] - z * pc[1] * t); c.scale(z, z);
    const others = 1 - clamp((f - .18) / .5), fz = lerp(1, 2.2, eio(file));
    if (k === 0) {
      // layer 1 and the envelope it came out of, which leaves the frame with the first dive
      c.save(); c.translate(-C[0], -C[1]); c.globalAlpha *= others; envelope(); c.restore();
      zp02Grid(c, z, { pick: pk, others, out, from: [ex - C[0], ey - C[1]] });
    } else if (!last) zp02Grid(c, z, { pick: pk, others });
    if (!last) {
      // the picked zip: ringed, then open, its paper giving way to the sixteen inside it
      const pa = (k === 0 ? clamp(out * 2.4 - (pk / 15) * 1.4 - .2) : 1), paper = 1 - clamp((f - .62) / .2), ring = Math.max(pick, clamp(f * 5)) * (1 - clamp((f - .75) / .25));
      c.save(); c.translate(pc[0], pc[1]);
      if (paper > 0 && pa > 0) zp02Zip(c, 0, 0, paper * pa, z, { flap: clamp(f * 4), glow: 0, bare: f > .12, fade: 1 });
      if (f > .12) { c.save(); c.scale(1 / Z, 1 / Z); zp02Grid(c, z / Z, { a: clamp((f - .14) / .22), pick: f > .999 ? ZP02.pick[k + 1] : -1 }); if (f > .999) zp02Zip(c, ...zp02Cell(ZP02.pick[k + 1]), 1, 1); c.restore(); }
      if (ring > 0) zmCorners(c, 0, 0, ZP02.ew + 22, ZP02.ew * .8 + 22, { k: 1, a: ring, lw: 5 / z, len: 26 / z });
      c.restore();
    } else {
      // the bottom layer: one zip comes forward and opens; the one file inside it
      const q = zp02Cell(ZP02.pick[4]), e = eio(file);
      c.save(); c.translate(-q[0] * e * fz, -q[1] * e * fz); c.scale(fz, fz);
      zp02Grid(c, fz, { pick: ZP02.pick[4], others: 1 - clamp(e * 2.2) });
      c.restore();
      const kc = clamp((file - .35) / .65);
      if (kc > 0) zpCard(c, lerp(q[0], 0, e), lerp(q[1], 0, e) - lerp(40, 328, zp02Back(kc)), 330, 132, '4.3 GB', { size: 66, w8: 500, a: clamp(kc * 14), lift: 9, rot: lerp(.07, -.02, eout(kc)) });
      c.save(); c.translate(lerp(q[0], 0, e), lerp(q[1], 0, e)); c.scale(fz, fz); zp02Zip(c, 0, 0, 1, fz, { flap: file, glow: 0 }); c.restore();
    }
    c.restore();
    // the readout under the grid: which layer, and how many files it holds
    const ra = clamp((out - .45) * 4) * (1 - clamp(home * 4));
    if (ra > 0) {
      const layer = Math.min(5, Math.floor(d + .5) + 1), n = Math.pow(16, layer), u = (d + .5) % 1, tick = d > .4 && u < .22 ? Math.pow(1 - u / .22, 2) : 0;
      zpOnScreen(c, (g) => zmCard(g, 800, 770 + 200 * ein(1 - ra), [['layer ' + layer + ' of 5', 30, 500, layer === 5 ? '#FFF6E8' : ZM.ink], [n.toLocaleString('en-US') + ' files' + (file > .5 ? ' × 4.3 GB' : ''), 56 * (1 + .08 * tick), 700, layer === 5 ? '#FFF6E8' : ZM.ink]], { a: 1, w: file > .5 ? 820 : 560, dy: 12, col: layer === 5 ? ZM.orange : ZM.paper, rot: -.008, lift: 9 }));
    }
  } else if (home <= 0) envelope();
  // the counter: falling back to 42 KB in its corner; for the question it stands large under the envelope
  const bytes = Math.pow(10, lerp(Math.log10(4.5e15), Math.log10(42000), eio(back))), txt = zpSize(bytes);

  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
