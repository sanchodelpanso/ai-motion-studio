function draw(c, p, ch, x) {
  const n = Math.max(1, Math.round(p.cells ?? 100));
  const vin = clamp(ch.in ?? 1), lose = clamp(ch.lose ?? 0);
  if (vin <= 0) return;

  const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
  const B = 220, pad = 11, gap = 2.4;
  const cell = Math.min((B - pad * 2 - gap * (cols - 1)) / cols, (B - pad * 2 - gap * (rows - 1)) / rows);
  const gw = cols * cell + (cols - 1) * gap, gh = rows * cell + (rows - 1) * gap;
  const gx0 = -gw / 2, gy0 = -gh / 2;

  // base slam: four stepped frames with a one-frame overshoot
  const bf = Math.ceil(clamp(vin / 0.25) * 4 - 1e-6);
  if (bf <= 0) return;
  const bsc = [0, 1.12, 1.05, 0.97, 1][bf], ba = [0, .6, .9, 1, 1][bf];
  const bdrop = [0, -10, -4, 1.5, 0][bf];

  // lose order: every cell gets a steady rank
  const order = [];
  for (let i = 0; i < n; i++) order.push([hash(i * 3 + 7, 91), i]);
  order.sort((a, b) => a[0] - b[0]);
  const rank = new Array(n);
  order.forEach((o, k) => { rank[o[1]] = k; });
  const lk = lose * n, lostCount = Math.floor(lk + 1e-6), lfrac = lk - lostCount;

  // idle tremble: one cell twitches each stepped beat
  const tq = stop12(x.t ?? 0), beat = Math.floor(tq * 1.5), twitchIdx = Math.floor(hash(beat, 13) * n);
  const twitchOn = (Math.floor(tq * 12) % 8) < 2;

  c.save();
  c.globalAlpha *= ba;
  c.translate(0, bdrop);
  c.scale(bsc, bsc);

  // warm-grey card base, torn edge, hard shadow
  const basePath = () => tornRectPath(c, B, B, 17, 3, 13);
  c.save();
  c.translate(SH, SH); basePath(); c.fillStyle = P.shadow; c.fill();
  c.restore();
  basePath(); c.fillStyle = P.land; c.fill();
  // lighter cut core along the base edge
  c.save();
  basePath(); c.clip();
  c.strokeStyle = P.card; c.globalAlpha *= .55; c.lineWidth = 2.2;
  tornRectPath(c, B - 1, B - 1, 17, 3, 13); c.stroke();
  c.restore();
  // fibre texture
  if (typeof texture === 'function') {
    c.save();
    basePath(); c.clip();
    c.globalAlpha *= .35;
    c.fillStyle = texture('grain', { col: P.flute, size: 2, density: .1 });
    c.fillRect(-B / 2, -B / 2, B, B);
    c.restore();
  }

  // rows drop in one by one, top to bottom, three 12 fps frames per row
  const rp = clamp((vin - 0.25) / 0.75) * rows;

  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), q = i % cols;
    const ks = Math.floor((rp - r) * 3 + 1e-6);
    if (ks < 0) continue;
    const rk = rank[i];
    if (rk < lostCount) continue;
    let dy = ks === 0 ? -12 : ks === 1 ? 1.5 : 0, da = ks === 0 ? .55 : 1;
    let rot = (hash(i, 5) - .5) * 0.035, ox = (hash(i, 6) - .5) * 0.8, oy = (hash(i, 8) - .5) * 0.8;
    let lift = 0;
    // the next cell to go: lifted, tilted, on its way out (one stepped frame)
    if (rk === lostCount && lfrac > 0.5) { lift = 1; dy -= 5; rot += (hash(i, 9) - .5) * 0.35; da *= .8; }
    if (i === twitchIdx && twitchOn && lift === 0 && ks >= 2) { ox += hash(beat, 2) > .5 ? 1 : -1; rot += .03; }

    const cx = gx0 + q * (cell + gap) + cell / 2 + ox, cy = gy0 + r * (cell + gap) + cell / 2 + oy + dy;
    const so = lift ? 5 : 3;
    c.save();
    c.globalAlpha *= da;
    c.save();
    c.translate(cx + so, cy + so); c.rotate(rot);
    c.fillStyle = P.shadow; c.fillRect(-cell / 2, -cell / 2, cell, cell);
    c.restore();
    c.translate(cx, cy); c.rotate(rot);
    c.fillStyle = P.card; c.fillRect(-cell / 2, -cell / 2, cell, cell);
    // thin cut edge: pale rim against a faint inner line
    c.strokeStyle = P.dim; c.lineWidth = 1; c.globalAlpha *= .7;
    c.strokeRect(-cell / 2 + 1.8, -cell / 2 + 1.8, cell - 3.6, cell - 3.6);
    c.restore();
  }

  c.restore();
}
