// ---------- chart: torn strip of graph paper with a torn-paper price line ----------

const CH_MON = { JAN: 0, FEB: 31, MAR: 59, APR: 90, MAY: 120, JUN: 151, JUL: 181, AUG: 212, SEP: 243, OCT: 273, NOV: 304, DEC: 334 };
const CH_SPAN = 304; // 1 Jan .. 31 Oct

function chParse(str, fbV, fbD) {
  const s = String(str ?? '');
  const parts = s.split('·');
  const num = (parts[0] || '').replace(/[^0-9.]/g, '');
  const v = num ? parseFloat(num) : fbV;
  let d = fbD;
  const m = (parts[1] || s).match(/(\d{1,2})\s*([A-Za-z]{3})/);
  if (m && CH_MON[m[2].toUpperCase()] != null) d = CH_MON[m[2].toUpperCase()] + parseInt(m[1], 10) - 1;
  return { v: isFinite(v) && v > 0 ? v : fbV, d: clamp(d, 1, CH_SPAN) };
}

function chFmt(n) {
  const s = String(Math.round(n));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// marker scrawl: condensed caps, each letter knocked a little off its line, ink laid twice
function chScrawl(c, str, x, y, size, align, seed) {
  str = String(str);
  if (!str) return;
  c.save();
  c.font = FD(size, 700);
  c.textBaseline = 'middle'; c.textAlign = 'left';
  const ws = [...str].map(ch => c.measureText(ch).width);
  const tot = ws.reduce((a, b) => a + b, 0);
  let px = align === 'right' ? x - tot : align === 'center' ? x - tot / 2 : x;
  [...str].forEach((ch, i) => {
    const r = (hash(seed, i) - .5) * .16, dy = (hash(seed + 5, i) - .5) * size * .12;
    c.save();
    c.translate(px + ws[i] / 2, y + dy); c.rotate(r);
    c.fillStyle = P.ink;
    c.fillText(ch, -ws[i] / 2, 0);
    c.globalAlpha *= .45;
    c.fillText(ch, -ws[i] / 2 + .8, .7);
    c.restore();
    px += ws[i];
  });
  c.restore();
}

// the strip outline: straight sides, ragged torn top and bottom
function chStripPath(c, w, h, seed, jag, inset) {
  const step = 16, n = Math.ceil((w - inset * 2) / step), x0 = -w / 2 + inset, x1 = w / 2 - inset;
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const px = lerp(x0, x1, i / n), py = -h / 2 + inset + hash(seed, i) * jag;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  for (let i = n; i >= 0; i--) {
    const px = lerp(x0, x1, i / n), py = h / 2 - inset - hash(seed + 1, i) * jag;
    c.lineTo(px, py);
  }
  c.closePath();
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const rise = clamp(ch.rise ?? 0, 0, 1), fall = clamp(ch.fall ?? 0, 0, 1);
  const fail = p.line === 'fail', plan = p.line === 'plan';

  // ---- the data: the year's closes, rebuilt from the peak and latest closes ----
  const pk = chParse(p.peak, 100, fail ? 120 : plan ? CH_SPAN : 260);
  if (plan) pk.d = CH_SPAN;
  const lt = plan ? { ...pk } : chParse(p.latest, pk.v * .9, CH_SPAN - 1);
  if (!plan && lt.d <= pk.d) lt.d = Math.min(CH_SPAN, pk.d + 10);
  const v0 = pk.v * (fail ? .86 : plan ? .8 : .82);
  const series = [], seed = fail ? 77 : 33;
  const span = pk.v - v0;
  let i = 0;
  for (let d = 0; d < pk.d; d += 3, i++) {
    const u = d / pk.d;
    let v = v0 + span * (plan ? u : u - .12 * Math.sin(Math.PI * 2 * u));
    v += plan ? wn(seed + 1, i * .2) * span * .015 : (hash(seed, i) - .5) * span * .07 + wn(seed + 1, i * .35) * span * .04;
    v = Math.min(v, pk.v * .993);
    series.push([d, v]);
  }
  series.push([pk.d, pk.v]);
  const iPeak = series.length - 1;
  const drop = pk.v - lt.v;
  i = 0;
  for (let d = pk.d + 2; d < lt.d; d += 2, i++) {
    const u = (d - pk.d) / (lt.d - pk.d);
    let v = pk.v - drop * Math.pow(u, .9);
    v += (hash(seed + 9, i) - .5) * Math.abs(drop) * .18;
    v = clamp(v, Math.min(lt.v, pk.v) * 1.002, pk.v * .995);
    series.push([d, v]);
  }
  if (!plan) series.push([lt.d, lt.v]);

  // ---- price scale ----
  let lo = Infinity, hi = -Infinity;
  series.forEach(([, v]) => { lo = Math.min(lo, v); hi = Math.max(hi, v); });
  const raw = (hi - lo) / 3, mag = Math.pow(10, Math.floor(Math.log10(raw || 1)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw) || mag * 10;
  const ymin = Math.floor(lo / step) * step, ymax = Math.ceil(hi / step) * step + (hi % step === 0 ? step * .25 : 0);

  const L = -300, R = 330, T = -120, B = 128;
  const X = d => L + d / CH_SPAN * (R - L);
  const Y = v => B - (v - ymin) / ((ymax - ymin) || 1) * (B - T);
  const pts = series.map(([d, v]) => [X(d), Y(v)]);

  // ---- stepped progress (fall implies the climb to the peak is already laid) ----
  let qr = Math.floor(clamp(rise / .8) * 12 + 1e-6) / 12;
  let cr = Math.floor(clamp((rise - .8) / .2) * 8 + 1e-6) / 8;
  if (fall > 0) { qr = 1; cr = 1; }
  const qf = Math.floor(clamp(fall / .8) * 10 + 1e-6) / 10;
  const cf = Math.floor(clamp((fall - .8) / .2) * 8 + 1e-6) / 8;

  let Lr = 0, Lt = 0;
  for (let k = 1; k < pts.length; k++) {
    const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    if (k <= iPeak) Lr += l;
    Lt += l;
  }
  const Lf = Lt - Lr;
  const laid = qr < 1 ? Lr * qr : Lr + Lf * qf;

  // ---- tear-in: the strip is revealed from the top down in stepped frames ----
  const N = 7, f = Math.min(N, Math.floor(vin * N + 1e-6) + 1), k = vin >= 1 ? 1 : f / N;
  const sw = 744, sh = 384;
  let trem = 0;
  if (vin >= 1 && Math.floor(stop12(x.t ?? 0) * 12 + 1e-6) % 4 === 0) trem = .2;
  const rot = (-1.2 + trem) * Math.PI / 180;

  c.save();
  c.rotate(rot);

  // clip with a ragged tear line at the reveal front
  c.beginPath();
  const cut = -sh / 2 - 12 + (sh + 40) * k;
  c.moveTo(-420, -260);
  c.lineTo(420, -260);
  if (k >= 1) { c.lineTo(420, 260); c.lineTo(-420, 260); }
  else {
    const n = 40;
    for (let j = 0; j <= n; j++) c.lineTo(lerp(420, -420, j / n), cut + (hash(91 + f, j) - .5) * 14);
  }
  c.closePath();
  c.clip();

  // the paper: shadow, white fibre core, cream face
  c.save(); c.translate(SH, SH); chStripPath(c, sw, sh, 5, 9, 0); c.fillStyle = P.shadow; c.fill(); c.restore();
  chStripPath(c, sw, sh, 5, 9, 0); c.fillStyle = P.card; c.fill();
  chStripPath(c, sw, sh, 8, 7, 4); c.fillStyle = P.bg; c.fill();
  c.save();
  c.globalAlpha *= .16; c.fillStyle = P.kraft; c.fill();
  c.restore();

  // 5 mm graph grid
  c.save();
  chStripPath(c, sw, sh, 8, 7, 4); c.clip();
  c.strokeStyle = P.ink; c.lineWidth = 1; c.globalAlpha *= .1;
  c.beginPath();
  for (let gx = -sw / 2; gx <= sw / 2; gx += 19) { c.moveTo(gx + .5, -sh / 2); c.lineTo(gx + .5, sh / 2); }
  for (let gy = -sh / 2; gy <= sh / 2; gy += 19) { c.moveTo(-sw / 2, gy + .5); c.lineTo(sw / 2, gy + .5); }
  c.stroke();
  c.restore();

  // hand-ruled axes
  handLine(c, [[L, T - 18], [L, B]], 1, { col: P.ink, lw: 3, seed: 13, wob: .8 });
  handLine(c, [[L, B], [R + 14, B]], 1, { col: P.ink, lw: 3, seed: 14, wob: .8 });

  // price ticks + scrawled labels
  let ti = 0;
  for (let v = ymin; v <= ymax + 1e-6; v += step, ti++) {
    const ty = Y(v);
    if (ty < T - 20) break;
    handLine(c, [[L - 8, ty], [L + 6, ty]], 1, { col: P.ink, lw: 2.5, seed: 20 + ti, wob: .4 });
    chScrawl(c, chFmt(v), L - 14, ty, 19, 'right', 40 + ti);
  }

  // month ticks + scrawled initials
  const months = 'JFMAMJJASO';
  const starts = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273];
  starts.forEach((d, j) => {
    const mx = X(d);
    if (j > 0) handLine(c, [[mx, B - 6], [mx, B + 8]], 1, { col: P.ink, lw: 2.5, seed: 60 + j, wob: .3 });
    chScrawl(c, months[j], X(d + 15), B + 28, 22, 'center', 70 + j);
  });

  // the price line, laid as a torn paper strip; a plan, never traded, is a dashed charcoal marker line
  if (laid > 1) {
    if (plan) handLine(c, pts, laid / Lt, { col: P.ink, lw: 5, seed: 23, wob: 1.2, dash: [16, 11] });
    else tornStrip(c, pts, { col: fail ? P.fail : P.calm, w: fail ? 22 : 13, p: laid / Lt, seed: fail ? 17 : 11 });
  }

  // the peak / record, circled in marker with its value scrawled
  const [px, py] = pts[iPeak];
  if (plan) { if (cr >= .75) chScrawl(c, 'PLAN', px - 8, py - 30, 26, 'right', 101); }
  else if (cr > 0) {
    focus(c, px, py, 12, 12, cr, { lw: 4.5, seed: 52 });
    if (cr >= .75) chScrawl(c, p.peak, px - 40, py - 30, 26, 'right', 101);
  }

  // the latest close, circled when reached
  const [ex, ey] = pts[pts.length - 1];
  if (cf > 0) {
    focus(c, ex, ey, 12, 12, cf, { lw: 4.5, seed: 57 });
    if (cf >= .75) chScrawl(c, p.latest, ex - 6, Math.min(ey + 54, B - 14), 26, 'right', 131);
  }

  c.restore();
}
