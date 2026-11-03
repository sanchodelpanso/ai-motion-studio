// ---------- mark: a company's / index's mark printed on a punched white paper tag ----------

// tag outline (chamfered right end, punched hole), centred on 0,0, same cut as place's tag
function markTagPath(c, w, h, hx) {
  const k = 16;
  c.beginPath();
  c.moveTo(-w / 2, -h / 2);
  c.lineTo(w / 2 - k, -h / 2);
  c.lineTo(w / 2, -h / 2 + k);
  c.lineTo(w / 2, h / 2 - k);
  c.lineTo(w / 2 - k, h / 2);
  c.lineTo(-w / 2, h / 2);
  c.closePath();
  c.moveTo(hx + 7, 0);
  c.arc(hx, 0, 7, 0, Math.PI * 2, true);
}

// the printed mark: condensed caps, leading words in steel blue, a trailing figure in charcoal,
// with a coarse halftone dot band screened under it
function markPrint(c, name, cx, cy, avail, hMax) {
  const str = String(name ?? '').toUpperCase().trim();
  if (!str) return;
  const words = str.split(/\s+/);
  let a = str, b = '';
  if (words.length > 1 && /\d/.test(words[words.length - 1])) {
    a = words.slice(0, -1).join(' ');
    b = words[words.length - 1];
  }
  let size = Math.min(44, hMax);
  c.font = FD(size, 700);
  const gapK = 0.22;
  const measure = () => {
    const wa = c.measureText(a).width, wb = b ? c.measureText(b).width : 0;
    return { wa, wb, tot: wa + (b ? wb + size * gapK : 0) };
  };
  let m = measure();
  if (m.tot > avail) { size = size * avail / m.tot; c.font = FD(size, 700); m = measure(); }
  const x0 = cx - m.tot / 2, ty = cy - size * 0.12;
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillStyle = P.calm;
  c.fillText(a, x0, ty);
  if (b) {
    // the figure printed in charcoal on a solid ink block, knocked out in paper
    const bx = x0 + m.wa + size * gapK;
    c.fillStyle = P.ink;
    c.fillRect(bx - size * 0.08, ty - size * 0.5, m.wb + size * 0.16, size * 0.98);
    c.fillStyle = P.card;
    c.fillText(b, bx, ty + size * 0.02);
  }
  // charcoal rule + coarse halftone screen band in steel blue
  const by = ty + size * 0.62;
  c.fillStyle = P.ink;
  c.fillRect(x0, by, m.tot, 2.5);
  const pitch = 6, rows = 2;
  c.fillStyle = P.calm;
  c.beginPath();
  for (let r = 0; r < rows; r++) {
    for (let px = x0 + (r % 2 ? pitch / 2 : 0) + 2; px <= x0 + m.tot - 1; px += pitch) {
      const u = (px - x0) / m.tot;
      const rad = (1 - u * 0.65) * 2.3 * (r ? 0.8 : 1);
      if (rad < 0.7) continue;
      const py = by + 8 + r * pitch * 0.9;
      c.moveTo(px + rad, py); c.arc(px, py, rad, 0, Math.PI * 2);
    }
  }
  c.fill();
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0, 0, 1);
  if (v <= 0) return;
  const N = 5, f = Math.min(N - 1, Math.floor(v * N + 1e-6));

  // slam from above (0), one-frame overshoot (1), two-frame shake (2, 3), rest (4)
  const poses = [
    { dx: -2, dy: -24, rot: -2, sc: 1.1 },
    { dx: 1, dy: 4, rot: 1.2, sc: 0.96 },
    { dx: 3, dy: 0, rot: -1, sc: 1 },
    { dx: -2, dy: 1, rot: 0.6, sc: 1 },
    { dx: 0, dy: 0, rot: 0, sc: 1 },
  ];
  const tp = poses[f];
  let tremble = 0;
  if (f === N - 1 && Math.floor(stop12(x.t ?? 0) * 12 + 1e-6) % 4 === 0) tremble = 0.3;

  const w = 196, h = 80, hx = w / 2 - 22;
  const tx = -16 + tp.dx, ty = tp.dy;
  const rot = (3 + tp.rot + tremble) * Math.PI / 180, sc = tp.sc;

  c.save();

  // hard shadow
  c.save();
  c.translate(tx + SH, ty + SH); c.rotate(rot); c.scale(sc, sc);
  markTagPath(c, w, h, hx); c.fillStyle = P.shadow; c.fill('evenodd');
  c.restore();

  c.save();
  c.translate(tx, ty); c.rotate(rot); c.scale(sc, sc);
  // the white tag
  markTagPath(c, w, h, hx); c.fillStyle = P.card; c.fill('evenodd');
  // faint paper fibre
  c.save();
  markTagPath(c, w, h, hx); c.clip('evenodd');
  c.globalAlpha *= 0.35;
  c.fillStyle = texture('grain', { col: P.dim, size: 3, density: .12 });
  c.fillRect(-w / 2, -h / 2, w, h);
  c.restore();
  // reinforcement ring round the punched hole
  c.beginPath();
  c.arc(hx, 0, 13, 0, Math.PI * 2);
  c.moveTo(hx + 7, 0); c.arc(hx, 0, 7, 0, Math.PI * 2, true);
  c.fillStyle = P.dim; c.fill('evenodd');
  // the printed mark
  const left = -w / 2 + 14, right = hx - 20;
  markPrint(c, p.name, (left + right) / 2, 0, right - left, h * 0.5);
  c.restore();

  // string loop through the hole, hanging out past the chamfered end
  const toG = (lx, ly) => [
    tx + (Math.cos(rot) * lx - Math.sin(rot) * ly) * sc,
    ty + (Math.sin(rot) * lx + Math.cos(rot) * ly) * sc,
  ];
  const h0 = toG(hx, 0), e1 = toG(w / 2 + 2, -4), e2 = toG(w / 2 + 2, 5);
  const tip = [tx + 128, ty - 30 + (f === 0 ? -4 : 0)];
  const strand = (a0, a1, seed, bow) => handLine(c, [a0, a1, [(a1[0] + tip[0]) / 2 + bow, (a1[1] + tip[1]) / 2 + bow * 0.6], tip], 1,
    { col: P.ink, lw: 2, seed, wob: 0.8 });
  // shadow of the string
  handLine(c, [e1, tip].map(q => [q[0] + 3, q[1] + 3]), 1, { col: P.shadow, lw: 2, seed: 31, wob: 0.8 });
  strand(h0, e1, 29, -3);
  strand(h0, e2, 37, 4);

  c.restore();
}
