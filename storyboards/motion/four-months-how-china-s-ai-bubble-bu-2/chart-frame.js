// chart-frame: a torn strip of graph paper laid on the board, tilted about 1°, with a hard
// 6 px shadow, hand-ruled hairline axes, pencil level rules ruled on left to right in stepped
// jumps (each tick label stamping in as its rule starts), condensed month labels at the foot,
// an optional dashed reference level and a small caption tag. Modes:
//  · levels  – string labels, rules evenly spaced top to bottom (span re-cuts them to levels_wide)
//  · value   – numeric yticks / numeric levels on a 0..ymax scale (unit prefix)
//  · price   – y_ticks labels ("¥200") on a 0..ymax scale, x_ticks dates along the foot

function cfBox(p, x) {
  if (Array.isArray(p.box) && p.box.length >= 4) return [p.box[2], p.box[3]];
  if (p.w && p.h) return [p.w, p.h];
  if (x && x.w && x.h) return [x.w, x.h];
  if (x && Array.isArray(x.box) && x.box.length >= 4) return [x.box[2], x.box[3]];
  const lv = p.levels || [];
  if ((p.x_ticks || []).length || (p.y_ticks || []).length) return [1180, 660];
  if ((p.yticks || []).length) return [1120, 640];
  if (lv.length && lv.every(v => typeof v === 'number')) return [600, 510];
  if (lv.some(v => String(v).includes('%'))) return [920, 540];
  return [960, 580];
}

function cfNum(s) {
  if (typeof s === 'number') return s;
  const v = parseFloat(String(s).replace(/[^\d.\-−]/g, '').replace('−', '-'));
  return isFinite(v) ? v : null;
}

function cfFmt(v) {
  const neg = v < 0, s = String(Math.round(Math.abs(v))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + s;
}

function draw(c, p, ch, x) {
  const inV = ch.in ?? 1;
  if (inV <= 0) return;
  const [w, h] = cfBox(p, x);
  const levels = p.levels || [], wide = p.levels_wide || [];
  const yticks = p.yticks || [], yT = p.y_ticks || [], xT = p.x_ticks || [];
  const numericLevels = levels.length > 0 && levels.every(v => typeof v === 'number');
  const mode = yT.length ? 'price' : (yticks.length || numericLevels) ? 'value' : 'levels';
  const seed = 17 + Math.round(w + h * 3) % 97;

  // ---- plot area
  let L, T, PW, PH;
  const pl = p.plot || [80, 40, 1000, 550];
  const fits = pl[0] >= 40 && pl[1] >= 20 && pl[0] + pl[2] <= w - 30 && pl[1] + pl[3] <= h - 40;
  if (mode === 'price') { L = 80; T = 40; PW = Math.min(1000, w - 180); PH = h - 60; }
  else if (fits) { [L, T, PW, PH] = pl; }
  else if (mode === 'value') { PW = w * .617; L = (w - PW) / 2; T = 40; PH = h - 80; }
  else { L = 80; T = 60; PW = w - 160; PH = h - 140; }
  const R = L + PW, B = T + PH;

  // ---- level rules for the current state
  const span = clamp(ch.span ?? 0);
  const rulesList = [];
  if (mode === 'levels') {
    const useWide = wide.length > 0 && span >= .5;
    const labels = useWide ? wide : levels, n = labels.length;
    const nv = levels.map(cfNum), wv = wide.map(cfNum);
    const wmin = Math.min(...wv.filter(v => v != null)), wmax = Math.max(...wv.filter(v => v != null));
    const mid = wide.length > 0 && span >= .25 && span < .75;
    for (let i = 0; i < n; i++) {
      const even = n > 1 ? 1 - i / (n - 1) : 1;
      let f = even;
      if (mid && isFinite(wmin) && wmax > wmin) {
        const v = useWide ? wv[i] : nv[i];
        const ref = useWide ? nv[i] : v;
        const sq = ref != null ? clamp((ref - wmin) / (wmax - wmin)) : even;
        f = lerp(even, sq, .5);
      }
      rulesList.push({ y: B - f * PH, label: String(labels[i]), seed: seed + i * 13 + (useWide ? 300 : 0) });
    }
  } else {
    let vals, labels, ymax;
    if (mode === 'price') {
      vals = yT.map(cfNum); labels = yT.map(String);
      const mx = Math.max(...vals.filter(v => v != null), 1);
      if ((p.ymax ?? 0) > mx) ymax = p.ymax;
      else { const mag = Math.pow(10, Math.floor(Math.log10(mx))); ymax = Math.ceil(mx * 1.2 / mag) * mag; }
    } else {
      ymax = p.ymax || 100;
      vals = yticks.length ? yticks.slice() : levels.slice();
      labels = vals.map(v => (p.unit || '') + cfFmt(v));
    }
    // top to bottom
    const order = vals.map((v, i) => i).filter(i => vals[i] != null).sort((a, b) => vals[b] - vals[a]);
    order.forEach((i, k) => {
      const v = vals[i];
      const top = mode === 'value' && !yticks.length && v === ymax;
      rulesList.push({ y: B - clamp(v / ymax, -.1, 1.1) * PH, label: labels[i], seed: seed + k * 13, dashed: top, high: top });
    });
    rulesList.ymax = ymax;
  }

  // ---- slam in: stepped, one-frame overshoot
  let sc = 1, al = 1, dy = 0;
  if (inV < 1) {
    const n = 4, f = Math.min(n - 1, Math.floor(inV * n + 1e-6));
    if (f === n - 1) sc = .97;
    else { const k = (f + 1) / n; sc = lerp(1.14, 1, k); al = Math.min(1, .35 + k); dy = -16 * (1 - k); }
  }
  const rot = (mode === 'levels' ? 1 : .5) * Math.PI / 180;

  c.save();
  c.globalAlpha *= al;
  c.translate(0, dy); c.rotate(rot); c.scale(sc, sc);

  // ---- the strip
  const outer = () => tornRectPath(c, w - 4, h - 4, seed, 10, 11);
  const inner = () => tornRectPath(c, w - 16, h - 16, seed + 5, 5, 13);
  c.save();
  c.translate(SH, SH); outer(); c.fillStyle = P.shadow; c.fill();
  c.restore();
  outer(); c.fillStyle = P.card; c.fill();
  inner(); c.fillStyle = P.card; c.fill();
  c.save();
  c.strokeStyle = P.dim; c.lineWidth = 1.2; c.globalAlpha *= .8; c.stroke();
  c.restore();
  c.save();
  inner(); c.clip();
  // graph ruling, 20 px
  c.strokeStyle = P.ink; c.lineWidth = 1;
  for (let pass = 0; pass < 2; pass++) {
    c.save();
    c.globalAlpha *= pass ? .1 : .05;
    c.beginPath();
    for (let gx = -w / 2 + 10; gx < w / 2; gx += 20) {
      const major = Math.round((gx + w / 2 - 10) / 20) % 5 === 0;
      if (major === !!pass) { c.moveTo(Math.round(gx) + .5, -h / 2); c.lineTo(Math.round(gx) + .5, h / 2); }
    }
    for (let gy = -h / 2 + 10; gy < h / 2; gy += 20) {
      const major = Math.round((gy + h / 2 - 10) / 20) % 5 === 0;
      if (major === !!pass) { c.moveTo(-w / 2, Math.round(gy) + .5); c.lineTo(w / 2, Math.round(gy) + .5); }
    }
    c.stroke();
    c.restore();
  }
  // fibre
  c.save();
  c.globalAlpha *= .45;
  c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .1 });
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
  c.save();
  c.strokeStyle = P.muted; c.lineWidth = 1; c.globalAlpha *= .09;
  c.beginPath();
  for (let k = 0; k < 40; k++) {
    const fx = -w / 2 + hash(seed + 31, k) * w, fy = -h / 2 + hash(seed + 37, k) * h;
    const ang = (hash(seed + 41, k) - .5) * 1.4, fl = 12 + hash(seed + 43, k) * 26;
    c.moveTo(fx, fy); c.lineTo(fx + Math.cos(ang) * fl, fy + Math.sin(ang) * fl);
  }
  c.stroke();
  c.restore();
  c.restore();

  // ---- into plot coords (box top left)
  c.translate(-w / 2, -h / 2);

  // axes: hairline, hand-ruled
  handLine(c, [[L, T - 14], [L, B]], 1, { col: P.ink, lw: 1.8, wob: .5, seed: seed + 3 });
  handLine(c, [[L - 6, B], [R + 12, B]], 1, { col: P.ink, lw: 1.8, wob: .5, seed: seed + 4 });

  // ---- level rules, ruled on left to right, top first, stepped
  const Rv = clamp(ch.rules ?? 1);
  const Rq = Rv >= 1 ? 1 : Math.floor(Rv * 24 + 1e-6) / 24;
  const nR = rulesList.length, dur = .4;
  c.save();
  c.font = FM(13, 500); c.textAlign = 'right'; c.textBaseline = 'middle';
  rulesList.forEach((r, i) => {
    const s0 = nR > 1 ? i * (1 - dur) / (nR - 1) : 0;
    const ri = Rq >= 1 ? 1 : clamp((Rq - s0) / dur);
    if (ri <= 0) return;
    const onAxis = Math.abs(r.y - B) < 2;
    if (!onAxis) {
      handLine(c, [[L, r.y], [R, r.y]], ri, {
        col: P.ink, a: r.dashed ? .6 : .4, lw: r.dashed ? 1.6 : 1.3, wob: .7, seed: r.seed,
        dash: r.dashed ? [12, 8] : null,
      });
    }
    // tick on the axis
    c.save();
    c.strokeStyle = P.ink; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(L - 7, r.y); c.lineTo(L, r.y); c.stroke();
    c.restore();
    // the label stamps in as its rule starts
    const stampF = ri < .11 && Rq < 1;
    c.save();
    c.translate(L - 12, r.y);
    c.rotate((hash(r.seed, 7) - .5) * .03);
    if (stampF) c.scale(1.22, 1.22);
    c.fillStyle = P.ink; c.globalAlpha *= stampF ? .6 : .82;
    c.fillText(r.label, 0, 0);
    c.restore();
    if (r.high && ri >= 1) {
      tag(c, 'SUMMER HIGH', R - 62, r.y - 20, { size: 14, rot: 2, seed: seed + 9 });
    }
  });
  c.restore();

  // ---- foot: month / date labels, fading out under a timeline strip as span runs
  const mA = 1 - Math.floor(span * 6 + 1e-6) / 6;
  if (mA > 0) {
    const labs = xT.length ? xT : (p.months || []), n = labs.length;
    c.save();
    c.globalAlpha *= mA;
    c.font = FD(15, 700); c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillStyle = P.ink; c.strokeStyle = P.ink; c.lineWidth = 1.4;
    for (let i = 0; i < n; i++) {
      const mx = xT.length ? (n > 1 ? L + PW * i / (n - 1) : L) : L + PW * (i + .5) / n;
      c.beginPath(); c.moveTo(mx, B); c.lineTo(mx, B + 7); c.stroke();
      if (!xT.length && i > 0) {
        const bx = L + PW * i / n;
        c.save(); c.globalAlpha *= .5;
        c.beginPath(); c.moveTo(bx, B); c.lineTo(bx, B + 4); c.stroke();
        c.restore();
      }
      c.save();
      c.globalAlpha *= .85;
      c.fillText(String(labs[i]), mx, B + 10);
      c.restore();
    }
    c.restore();
  }

  // ---- dashed reference level, drawn on left to right, stepped
  const lvP = clamp(ch.level ?? 0);
  if (lvP > 0 && p.level && mode !== 'levels' && rulesList.ymax) {
    const ly = B - clamp(p.level / rulesList.ymax) * PH;
    const q = lvP >= 1 ? 1 : Math.floor(lvP * 12 + 1e-6) / 12;
    if (q > 0) {
      handLine(c, [[L, ly], [R, ly]], q, { col: P.ink, a: .9, lw: 2.4, wob: .8, seed: seed + 77, dash: [16, 10] });
      if (q >= 1) {
        c.save();
        c.font = FM(13, 500); c.textAlign = 'left'; c.textBaseline = 'bottom';
        c.fillStyle = P.ink; c.globalAlpha *= .85;
        c.fillText((p.unit || '') + cfFmt(p.level), L + 10, ly - 6);
        c.restore();
      }
    }
  }

  // ---- caption tag at the top left (relative charts only)
  if (p.caption && mode === 'levels' && (levels.some(v => String(v).includes('%')) || wide.some(v => String(v).includes('%')))) {
    c.save();
    c.font = FD(15, 700);
    const tw = c.measureText(String(p.caption)).width + 16.5;
    c.restore();
    tag(c, p.caption, L + tw / 2 + 4, T - 32, { size: 15, rot: -2, seed: seed + 21 });
  }

  c.restore();
}
