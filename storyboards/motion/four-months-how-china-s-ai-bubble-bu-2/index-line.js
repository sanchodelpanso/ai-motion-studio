// index-line: a stock index's line as a torn paper strip, optionally on its own graph-paper strip

function ilStarSeries(fall) {
  const S = [[0, 1640], [6, 1720], [11, 1700], [17, 1880], [22, 1960], [26, 2120], [29, 2207.86], [33, 2110], [38, 2150],
    [44, 1990], [50, 2030], [57, 1870], [63, 1900], [70, 1760], [78, 1800], [85, 1650], [92, 1690], [100, 1560], [108, 1590],
    [116, 1470], [124, 1510], [132, 1420], [139, 1440], [145, 1350],
    [145.75, 1350], [146, 1318], [146.75, 1318], [147, 1290], [147.75, 1290], [148, 1262], [148.75, 1262], [149, 1228], [149.75, 1228]];
  S.push([150, lerp(1228, 1160.84, fall)]);
  return S;
}

function ilValAt(S, d) {
  for (let i = 1; i < S.length; i++) {
    if (d <= S[i][0]) { const t = (d - S[i - 1][0]) / ((S[i][0] - S[i - 1][0]) || 1); return lerp(S[i - 1][1], S[i][1], clamp(t)); }
  }
  return S[S.length - 1][1];
}

function ilBacking(c, t0, seed) {
  c.save();
  c.rotate(-1 * Math.PI / 180);
  const w = 180, h = 90;
  const shape = () => tornRectPath(c, w, h, seed, 2.5, 9);
  pieceShadow(c, 0, 0, 0, 1, shape);
  shape(); c.fillStyle = P.card; c.fill();
  c.save();
  shape(); c.clip();
  c.strokeStyle = P.pencil; c.lineWidth = .6; c.globalAlpha *= .22;
  c.beginPath();
  for (let gx = -90; gx <= 90; gx += 10) { c.moveTo(gx, -45); c.lineTo(gx, 45); }
  for (let gy = -45; gy <= 45; gy += 10) { c.moveTo(-90, gy); c.lineTo(90, gy); }
  c.stroke();
  c.restore();
  handLine(c, [[-84, -38], [-84, 36]], 1, { col: P.ink, lw: 1.2, seed: seed + 3, wob: .5 });
  handLine(c, [[-84, 36], [86, 36]], 1, { col: P.ink, lw: 1.2, seed: seed + 4, wob: .5 });
  const months = [[0, 'JUN'], [30, 'JUL'], [61, 'AUG'], [92, 'SEP'], [122, 'OCT']];
  c.font = FD(7, 700); c.fillStyle = P.ink; c.textAlign = 'left'; c.textBaseline = 'top';
  const xm = d => -84 + (d - t0) / (150 - t0) * 164;
  let any = false;
  months.forEach(([d, lab]) => {
    if (d < t0 - .01) return;
    const mx = xm(d); if (mx > 78) return;
    any = true;
    c.fillRect(mx - .5, 36, 1, 4);
    c.fillText(lab, mx + 1.5, 38);
  });
  if (!any) c.fillText('OCT', -82, 38);
  c.restore();
}

function draw(c, p, ch, x) {
  const inn = clamp(ch.in ?? 1); if (inn <= 0) return;
  const settled = p.settled === 'yes', calm = p.color === 'calm';
  const name = String(p.name ?? 'STAR 50').toUpperCase();
  const dr = settled ? 1 : clamp(ch.draw ?? 0);
  const fall = settled ? 1 : clamp(ch.fall ?? 0);
  const span = eio(clamp(ch.span ?? 0));
  const hold = clamp(ch.hold ?? 0), slide = clamp(ch.slide ?? 0), rec = clamp(ch.recede ?? 0);
  const col = calm ? P.calm : P.fail;
  const seed = calm ? 23 : 11;

  const sc = inn < .6 ? lerp(.82, 1.08, inn / .6) : lerp(1.08, 1, (inn - .6) / .4);
  c.save();
  c.globalAlpha *= clamp(inn * 2.5) * lerp(1, .6, rec);
  c.translate(0, (1 - sc) * 24 + 30 * rec);
  c.scale(sc * lerp(1, .97, rec), sc * lerp(1, .86, rec));

  const top = -32, bot = 31, X0 = -84, XW = 164;
  let pts = [];
  let t0 = 0;

  // where 0% and −50% lie on the strip (y0, y1 in its own units): the strip's top and foot unless a chart behind it rules them elsewhere
  const y0 = Number.isFinite(+p.y0) ? +p.y0 : top, y1 = Number.isFinite(+p.y1) ? +p.y1 : bot;
  if (!calm && p.scale === 'peak') {
    // measured from its 30 June peak (2,207.86), on the same 0 to −50% scale as the calm line: −47.4% at Friday's close
    const S = ilStarSeries(fall);
    t0 = 29;
    pts = S.filter(q => q[0] >= t0).map(([d, v]) => [X0 + (d - t0) / (150 - t0) * XW, y0 + ((1 - v / 2207.86) * 100 / 50) * (y1 - y0)]);
  } else if (!calm) {
    const S = ilStarSeries(fall);
    t0 = lerp(144.6, 0, span);
    const win = [[t0, ilValAt(S, t0)]].concat(S.filter(q => q[0] > t0 + 1e-6));
    const vmax = Math.max(...win.map(q => q[1])), vmin = 1160.84;
    pts = win.map(([d, v]) => [X0 + (d - t0) / (150 - t0) * XW, lerp(top, bot, (vmax - v) / ((vmax - vmin) || 1))]);
  } else {
    const K = [[0, 0], [.1, -1.2], [.18, -.6], [.3, -2.8], [.42, -2.1], [.55, -4.6], [.68, -3.9], [.8, -6.8], [.9, -6.2], [1, -9]];
    pts = K.map(([u, v]) => [X0 + u * XW, y0 + (-v / 50) * (y1 - y0)]);
  }

  if (hold > 0 || slide > 0) {
    const E = 30 * hold + 30 * slide, f = XW / (XW + E);
    pts = pts.map(([px, py]) => [X0 + (px - X0) * f, py]);
    let [lx, ly] = pts[pts.length - 1];
    if (hold > 0) { lx += 30 * hold * f; pts.push([lx, ly]); }
    if (slide > 0) { pts.push([lx + 30 * slide * f * .5, ly + 6 * slide]); pts.push([lx + 30 * slide * f, ly + 16 * slide]); }
    // keep the whole line inside the strip: rescale vertically if the slide runs below the foot
    const maxY = Math.max(...pts.map(q => q[1]));
    if (maxY > bot) pts = pts.map(([px, py]) => [px, top + (py - top) * (bot - top) / (maxY - top)]);
  }

  if (settled) ilBacking(c, t0, 41);

  const lw = calm ? 4.5 : 7;
  if (rec > 0 && !calm) {
    tornStrip(c, pts, { col: P.dim, w: lw, p: dr, seed });
    tornStrip(c, pts, { col: P.fail, w: lw, p: dr, seed, shadow: false, a: lerp(1, .35, rec) });
  } else {
    tornStrip(c, pts, { col, w: lw, p: dr, seed });
  }

  const [ex, ey] = pts[pts.length - 1];
  let cp = clamp((dr - .9) / .1);
  if (!settled && fall > 0 && fall < 1) cp *= clamp((fall - .7) / .3);
  if (cp > 0) {
    const R = calm ? 6 : 8, n = 30, loop = [];
    for (let i = 0; i <= n; i++) {
      const a = -2.2 + i / n * Math.PI * 2.15, k = 1 + i / n * .08;
      loop.push([ex + Math.cos(a) * R * k, ey + Math.sin(a) * R * .85 * k]);
    }
    handLine(c, loop, cp, { col: P.ink, lw: 1.6, seed: seed + 40, wob: .7 });
  }

  const tp = clamp((dr - .85) / .15);
  if (tp > 0) {
    c.save();
    c.font = FD(7, 700);
    const tw = c.measureText(name).width + 7.7;
    c.restore();
    const tx = Math.min(ex - tw / 2 - 4, 90 - tw / 2);
    const ty = calm ? ey - 13 : Math.min(ey + 14, 40);
    tag(c, name, tx, ty, { size: 7, seed: seed + 5, rot: calm ? 1.5 : -2, sc: lerp(1.12, 1, tp), a: clamp(tp * 2) });
  }

  c.restore();
}
