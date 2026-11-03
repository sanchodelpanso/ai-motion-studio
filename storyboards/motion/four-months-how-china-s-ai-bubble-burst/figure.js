// ---------- figure: one number on a torn scrap of newsprint ----------

function fgScrapPath(c, w, h, seed, amt) {
  tornRectPath(c, w, h, seed, amt, 11);
}

function draw(c, p, ch, x) {
  const vin = clamp(ch.in ?? 0, 0, 1);
  if (vin <= 0) return;
  const lit = clamp(ch.lit ?? 0, 0, 1);
  const str = String(p.text ?? '');

  // ---- slam-in poses, stepped: 3 slam frames, 1 overshoot, 2 shake ----
  const POSES = [
    { sc: 1.22, dx: 0, dy: -16, a: .55 },
    { sc: 1.12, dx: 0, dy: -7, a: .85 },
    { sc: 1.0, dx: 0, dy: 0, a: 1 },
    { sc: 1.08, dx: 0, dy: 2, a: 1 },   // overshoot
    { sc: 1.0, dx: 3.5, dy: -1, a: 1 }, // shake
    { sc: 1.0, dx: -2.5, dy: 1, a: 1 }, // shake
  ];
  let pose = { sc: 1, dx: 0, dy: 0, a: 1 };
  if (vin < 1) pose = POSES[Math.min(POSES.length - 1, Math.floor(vin * POSES.length + 1e-6))];

  // idle tremble while lying on the board: one frame in four
  let trem = 0;
  if (vin >= 1) {
    const fr = Math.floor(stop12(x.t ?? 0) * 12 + 1e-6);
    if (fr % 4 === 0) trem = (hash(fr, 7) > .5 ? 1 : -1) * .35;
  }

  const w = 204, h = 116, seed = 17;
  const rot = (-3.2 + trem) * Math.PI / 180;

  c.save();
  c.globalAlpha *= pose.a;
  c.translate(pose.dx, pose.dy);

  // hard charcoal shadow, 6 px down-right, no blur
  pieceShadow(c, 0, 0, rot, pose.sc, () => fgScrapPath(c, w, h, seed, 6));

  c.rotate(rot);
  c.scale(pose.sc, pose.sc);

  // torn edge: lighter fibre core, then the off-white newsprint face
  fgScrapPath(c, w, h, seed, 6);
  c.fillStyle = P.card; c.fill();
  fgScrapPath(c, w - 9, h - 9, seed + 4, 4);
  c.fillStyle = P.bg; c.fill();

  // faint newsprint fibre
  c.save();
  fgScrapPath(c, w - 9, h - 9, seed + 4, 4);
  c.clip();
  c.globalAlpha *= .45;
  c.fillStyle = texture('grain', { col: P.dim, size: 3, density: .14 });
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();

  // the number: big condensed bold caps, charcoal, fitted to the scrap
  if (str) {
    let size = 92;
    c.font = FD(size, 700);
    let tw = c.measureText(str).width;
    const maxW = w - 44;
    if (tw > maxW) { size = Math.max(28, size * maxW / tw); c.font = FD(size, 700); tw = c.measureText(str).width; }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = P.ink;
    c.fillText(str, 0, size * .05);

    // highlighter sweep, stepped left → right, multiply so the ink shows through
    if (lit > 0) {
      const steps = 8;
      const q = lit >= 1 ? 1 : Math.floor(lit * steps + 1e-6) / steps;
      if (q > 0) markerSweep(c, 0, size * .08, tw + size * .34, size * .78, q, { seed: 23, tilt: -0.015 });
    }
  }

  c.restore();
}
