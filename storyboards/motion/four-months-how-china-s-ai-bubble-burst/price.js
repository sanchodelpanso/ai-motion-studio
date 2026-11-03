// ---------- price: one company's share price on a torn strip of newsprint graph paper ----------

// the strip outline: straight sides, ragged torn top and bottom (as the chart)
function prStripPath(c, w, h, seed, jag, inset) {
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

// marker scrawl: condensed letters each knocked a little off the line, ink laid twice (as the chart)
function prScrawl(c, str, x, y, size, align, seed) {
  str = String(str ?? '');
  if (!str) return;
  c.save();
  c.font = FD(size, 700);
  c.textBaseline = 'middle'; c.textAlign = 'left';
  const ws = [...str].map(chr => c.measureText(chr).width);
  const tot = ws.reduce((a, b) => a + b, 0);
  let px = align === 'right' ? x - tot : align === 'center' ? x - tot / 2 : x;
  [...str].forEach((chr, i) => {
    const r = (hash(seed, i) - .5) * .16, dy = (hash(seed + 5, i) - .5) * size * .12;
    c.save();
    c.translate(px + ws[i] / 2, y + dy); c.rotate(r);
    c.fillStyle = P.ink;
    c.fillText(chr, -ws[i] / 2, 0);
    c.globalAlpha *= .45;
    c.fillText(chr, -ws[i] / 2 + .8, .7);
    c.restore();
    px += ws[i];
  });
  c.restore();
}

function prSeed(s) {
  let a = 7;
  [...String(s)].forEach((chr, i) => { a = (a * 31 + chr.charCodeAt(0) * (i + 3)) % 9973; });
  return a + 1;
}

// how much of the gain each name keeps at its latest level (fraction of the peak's height above listing)
function prKeep(company) {
  const s = String(company).toLowerCase();
  if (s.includes('minimax')) return -.1;
  if (s.includes('z.ai')) return .14;
  if (s.includes('innolight')) return .38;
  return .5;
}

function prLen(q) {
  let l = 0;
  for (let i = 1; i < q.length; i++) l += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
  return l;
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const rise = clamp(ch.rise ?? 0, 0, 1), fall = clamp(ch.fall ?? 0, 0, 1);
  const company = String(p.company ?? ''), listing = String(p.listing ?? '');
  const sd = prSeed(company || 'price');

  // ---- layout ----
  const sw = 620, sh = 396;
  const L = -262, R = 288, T = -140, B = 140;
  const Y0 = 92, Ypk = -105;
  const Xs = L + 4, Xp = L + (R - L) * .2, Xe = R - 20;
  const Ye = Y0 - (Y0 - Ypk) * prKeep(company);

  // ---- the price path: stepped climb, then jagged stepped drops ----
  const up = [[Xs, Y0]];
  for (let i = 1; i <= 5; i++) {
    const u = i / 6;
    const px = lerp(Xs, Xp, u) + (hash(sd, i) - .5) * 8;
    let py = lerp(Y0, Ypk, Math.pow(u, .85)) + (i % 2 ? 1 : -.45) * (10 + hash(sd + 1, i) * 10);
    py = Math.max(Ypk + 12, Math.min(Y0 - 4, py));
    up.push([px, py]);
  }
  up.push([Xp, Ypk]);
  const down = [[Xp, Ypk]], nf = 11;
  for (let i = 1; i < nf; i++) {
    const u = i / nf;
    const px = lerp(Xp, Xe, u) + (hash(sd + 2, i) - .5) * 10;
    const base = lerp(Ypk, Ye, Math.pow(u, .75));
    const jag = (i % 2 ? -1 : 1) * (10 + hash(sd + 3, i) * 16);
    down.push([px, Math.max(Ypk + 12, base + jag)]);
  }
  down.push([Xe, Ye]);
  const pts = up.concat(down.slice(1));
  const Lr = prLen(up), Lf = prLen(down), Lt = Lr + Lf;

  // ---- stepped progress (fall implies the climb is already laid) ----
  let qr = Math.floor(clamp(rise / .75) * 9 + 1e-6) / 9;
  let cr = Math.floor(clamp((rise - .75) / .25) * 8 + 1e-6) / 8;
  if (fall > 0) { qr = 1; cr = 1; }
  const qf = Math.floor(clamp(fall / .8) * 10 + 1e-6) / 10;
  const cf = Math.floor(clamp((fall - .8) / .2) * 8 + 1e-6) / 8;
  const laid = qr < 1 ? Lr * qr : Lr + Lf * qf;

  // ---- tear-in from the top, stepped; tremble one frame in four while held ----
  const N = 7, f = Math.min(N, Math.floor(vin * N + 1e-6) + 1), k = vin >= 1 ? 1 : f / N;
  let trem = 0;
  if (vin >= 1 && Math.floor(stop12((x && x.t) || 0) * 12 + 1e-6) % 4 === 0) trem = .2;
  const rot = ((hash(sd, 9) - .5) * .8 + trem) * Math.PI / 180;

  c.save();
  c.rotate(rot);

  c.beginPath();
  const cut = -sh / 2 - 12 + (sh + 40) * k;
  c.moveTo(-340, -240);
  c.lineTo(340, -240);
  if (k >= 1) { c.lineTo(340, 240); c.lineTo(-340, 240); }
  else {
    const n = 34;
    for (let j = 0; j <= n; j++) c.lineTo(lerp(340, -340, j / n), cut + (hash(91 + f, j) - .5) * 14);
  }
  c.closePath();
  c.clip();

  // the paper: hard shadow, lighter fibre core, cream newsprint face
  c.save(); c.translate(SH, SH); prStripPath(c, sw, sh, sd + 5, 9, 0); c.fillStyle = P.shadow; c.fill(); c.restore();
  prStripPath(c, sw, sh, sd + 5, 9, 0); c.fillStyle = P.card; c.fill();
  prStripPath(c, sw, sh, sd + 8, 7, 4); c.fillStyle = P.bg; c.fill();
  c.save(); c.globalAlpha *= .16; c.fillStyle = P.kraft; c.fill(); c.restore();

  // faint charcoal graph grid + fibre grain
  c.save();
  prStripPath(c, sw, sh, sd + 8, 7, 4); c.clip();
  c.strokeStyle = P.ink; c.lineWidth = 1; c.globalAlpha *= .07;
  c.beginPath();
  for (let gx = -sw / 2 + 10; gx < sw / 2; gx += 20) { c.moveTo(gx + .5, -sh / 2); c.lineTo(gx + .5, sh / 2); }
  for (let gy = -sh / 2 + 8; gy < sh / 2; gy += 20) { c.moveTo(-sw / 2, gy + .5); c.lineTo(sw / 2, gy + .5); }
  c.stroke();
  if (typeof texture === 'function') {
    c.globalAlpha = .14 * (c.globalAlpha / .07 || 1);
    c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .2 });
    c.fillRect(-sw / 2, -sh / 2, sw, sh);
  }
  c.restore();

  // company name scrawled at the head
  prScrawl(c, company, -284, -166, 34, 'left', sd + 11);

  // hand-ruled axes
  handLine(c, [[L, T], [L, B + 4]], 1, { col: P.ink, lw: 3.5, seed: sd + 21, wob: 1.2 });
  handLine(c, [[L - 6, B], [R, B]], 1, { col: P.ink, lw: 3.5, seed: sd + 22, wob: 1.2 });
  const tx1 = L + 22, tx2 = R - 64;
  handLine(c, [[tx1, B - 2], [tx1, B + 11]], 1, { col: P.ink, lw: 3, seed: sd + 23, wob: .6 });
  handLine(c, [[tx2, B - 2], [tx2, B + 11]], 1, { col: P.ink, lw: 3, seed: sd + 24, wob: .6 });
  prScrawl(c, 'DAY 1', tx1, B + 30, 22, 'center', sd + 25);
  prScrawl(c, 'WEEKS', tx2, B + 30, 22, 'center', sd + 26);

  // thin dashed ink line at the listing price, the price scrawled small at its left end
  handLine(c, [[L + 2, Y0], [R, Y0]], 1, { col: P.ink, lw: 2, seed: sd + 27, wob: .8, dash: [12, 9], a: .85 });
  prScrawl(c, listing, L + 12, Y0 + 19, 20, 'left', sd + 28);

  // the crimson torn-paper price line
  if (laid > 1) tornStrip(c, pts, { col: P.fail, w: 26, p: laid / Lt, seed: sd + 31 });

  // marker loops: the peak, then the end
  if (cr > 0) focus(c, Xp, Ypk, 36, 26, cr, { lw: 6, seed: sd + 41 });
  if (cf > 0) focus(c, Xe, Ye, 14, 14, cf, { lw: 5, seed: sd + 43 });

  c.restore();
}
