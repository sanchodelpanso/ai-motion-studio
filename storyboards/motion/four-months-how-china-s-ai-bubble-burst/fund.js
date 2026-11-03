// ---- fund: a pile of off-white index-fund envelopes, each with a closed flap and a stamped tick ----

// one envelope (back view, sealed) centred on 0,0, with its hard shadow
function fdEnvelope(c, w, h, seed) {
  const cut = (ww, hh, sd) => tornRectPath(c, ww, hh, sd, 2.4, 18);

  // hard shadow, 6 px down-right, no blur
  c.save(); c.translate(SH, SH); cut(w, h, seed); c.fillStyle = P.shadow; c.fill(); c.restore();

  // the cut paper (the uncovered rim reads as the lighter fibre core)
  cut(w, h, seed); c.fillStyle = P.card; c.fill();

  // fibre texture on the body, inset from the cut edge
  c.save();
  cut(w - 7, h - 7, seed + 1); c.clip();
  if (typeof texture === 'function') {
    c.globalAlpha *= .2;
    c.fillStyle = texture('grain', { col: P.dim, size: 2, density: .22 });
    c.fillRect(-w / 2, -h / 2, w, h);
  }
  c.restore();

  // side seams of the envelope back, in faint pencil
  c.save();
  c.strokeStyle = P.pencil; c.globalAlpha *= .45; c.lineWidth = 1;
  c.beginPath();
  c.moveTo(-w / 2 + 5, h / 2 - 5); c.lineTo(-w * .1, h * .05);
  c.moveTo(w / 2 - 5, h / 2 - 5); c.lineTo(w * .1, h * .05);
  c.stroke();
  c.restore();

  // the scissor-cut flap, closed: a thin shadow line under its edge, then thin charcoal ink
  const lw = Math.max(1.4, w * .009);
  const flap = [[-w / 2 + 4, -h / 2 + 4], [-w * .2, -h * .08], [0, h * .13], [w * .2, -h * .08], [w / 2 - 4, -h / 2 + 4]];
  handLine(c, flap.map(([px, py]) => [px + 1.5, py + 2]), 1, { col: P.shadow, lw: lw + 1, seed: seed * 3 + 2, wob: .7 });
  handLine(c, flap, 1, { col: P.ink, lw, seed: seed * 3 + 2, wob: .7 });

  // grey ruled label lines below the stamp
  c.save();
  c.fillStyle = P.muted; c.globalAlpha *= .55;
  const lx = -w * .22, lwid = w * .44;
  [[.27, 1], [.34, .82], [.41, .6]].forEach(([fy, fw], i) => {
    c.fillRect(lx + (hash(seed, i) - .5) * 3, h * fy, lwid * fw, Math.max(2, h * .022));
  });
  c.restore();

  // rubber-stamped charcoal tick mark at the centre, with a broken ring, patchy ink
  const s = h * .26, ty = -h * .02;
  c.save();
  c.translate(0, ty); c.rotate((hash(seed, 9) - .5) * .25);
  c.globalAlpha *= .9;
  c.strokeStyle = P.ink; c.lineJoin = 'round'; c.lineCap = 'butt';
  c.lineWidth = s * .2;
  c.beginPath(); c.moveTo(-s * .45, -s * .02); c.lineTo(-s * .1, s * .34); c.lineTo(s * .52, -s * .42); c.stroke();
  c.lineWidth = Math.max(1.6, s * .07);
  const R = s * .66;
  for (let k = 0; k < 3; k++) {
    const a0 = k * 2.1 + hash(seed, 20 + k) * .4, a1 = a0 + 1.7;
    c.beginPath(); c.arc(0, 0, R, a0, a1); c.stroke();
  }
  // specks where the ink missed
  if (typeof texture === 'function') {
    c.beginPath(); c.rect(-R - 4, -R - 4, R * 2 + 8, R * 2 + 8); c.clip();
    c.globalAlpha = .8;
    c.fillStyle = texture('grain', { col: P.card, size: 3, density: .16 });
    c.fillRect(-R - 4, -R - 4, R * 2 + 8, R * 2 + 8);
  }
  c.restore();
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0); if (v <= 0) return;
  const n = Math.max(1, Math.min(12, Math.round(p.count ?? 9)));
  const D = Math.PI / 180;
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);

  // layout: a single envelope fills its box; a pile fans in rows of three
  let ew, eh;
  const slots = [];
  if (n === 1) {
    ew = 236; eh = 150;
    slots.push({ x: 0, y: 0, r: 0 });
  } else {
    ew = 160; eh = 100;
    const rows = Math.ceil(n / 3), rowGap = rows > 1 ? Math.min(55, 120 / (rows - 1)) : 0;
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / 3), col = i % 3;
      const sd = i + 1;
      slots.push({
        x: (col - 1) * 150 + (r - (rows - 1) / 2) * 18 + (hash(sd, 1) - .5) * 10,
        y: (r - (rows - 1) / 2) * rowGap + (hash(sd, 2) - .5) * 8,
        r: ((col - 1) * 3 + (hash(sd, 3) - .5) * 3) * D,
      });
    }
  }

  // stepped entrance: each envelope 2 slam frames + 1 overshoot, staggered by 2; then a 2-frame pile shake
  const total = (n - 1) * 2 + 3 + 2;
  const F = v >= 1 ? total : Math.min(total - 1, Math.floor(v * total));
  let pdx = 0, pdy = 0, prot = 0;
  if (v < 1 && F >= total - 2) {
    const k = F - (total - 2);
    pdx = k === 0 ? -4 : 3; pdy = k === 0 ? 1 : -1;
  }
  if (v >= 1 && fr % 4 === 0) { pdx += .8; pdy -= .6; prot += .3 * D; }

  const baseRot = (n === 1 ? 4 : 2) * D;

  c.save();
  c.translate(pdx, pdy); c.rotate(baseRot + prot);

  slots.forEach((sl, i) => {
    const f = F - i * 2;
    if (f < 0) return;
    let dy = 0, s = 1, a = 1;
    if (f < 2) { const k = (f + 1) / 3; dy = -40 * (1 - k); s = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 2) { s = .96; dy = 3; }
    c.save();
    c.globalAlpha *= a;
    c.translate(sl.x, sl.y + dy); c.rotate(sl.r); c.scale(s, s);
    fdEnvelope(c, ew, eh, (i + 1) * 13 + 5);
    c.restore();
  });

  c.restore();
}
