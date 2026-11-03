// ---------- place: stencil paper tag on a string, pinned by a crimson map pin ----------

// the shipping-tag outline (chamfered right end, punched hole) centred on 0,0
function placeTagPath(c, w, h) {
  const k = 14, hx = w / 2 - 20;
  c.beginPath();
  c.moveTo(-w / 2, -h / 2);
  c.lineTo(w / 2 - k, -h / 2);
  c.lineTo(w / 2, -h / 2 + k);
  c.lineTo(w / 2, h / 2 - k);
  c.lineTo(w / 2 - k, h / 2);
  c.lineTo(-w / 2, h / 2);
  c.closePath();
  c.moveTo(hx + 6, 0);
  c.arc(hx, 0, 6, 0, Math.PI * 2, true);
}

// stencil caps: per-letter, with paper bridges cut through the counters
function placeStencilText(c, str, cx, cy, size, avail) {
  const sp = size * 0.1;
  c.font = FD(size, 700);
  let ws = [...str].map(ch => c.measureText(ch).width);
  let tot = ws.reduce((a, b) => a + b, 0) + sp * (str.length - 1);
  if (tot > avail) {
    size = size * avail / tot;
    c.font = FD(size, 700);
    ws = [...str].map(ch => c.measureText(ch).width);
    tot = ws.reduce((a, b) => a + b, 0) + size * 0.1 * (str.length - 1);
  }
  const gap = size * 0.1, bw = Math.max(1.6, size * 0.075);
  const centre = 'OQ0GC8AU', stem = 'BDPR96';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  let px = cx - tot / 2;
  [...str].forEach((ch, i) => {
    const cw = ws[i];
    c.fillStyle = P.ink;
    c.fillText(ch, px, cy + size * 0.04);
    let bx = null;
    if (centre.includes(ch)) bx = px + cw * 0.5;
    else if (stem.includes(ch)) bx = px + cw * 0.34;
    if (bx != null) {
      c.fillStyle = P.card;
      c.fillRect(bx - bw / 2, cy - size * 0.6, bw, size * 1.2);
    }
    px += cw + gap;
  });
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 0, 0, 1);
  if (v <= 0) return;
  const N = 7, f = Math.min(N - 1, Math.floor(v * N + 1e-6));

  // pin pose: stabs down over frames 0–1
  const pinDy = f === 0 ? -22 : 0, pinSc = f === 0 ? 1.08 : 1;

  // tag pose: slam (2), overshoot (3), shake (4, 5), rest (6)
  const poses = {
    2: { dx: -2, dy: -26, rot: -3, sc: 1.1 },
    3: { dx: 1, dy: 4, rot: 1.5, sc: 0.97 },
    4: { dx: 3, dy: 0, rot: -1, sc: 1 },
    5: { dx: -2, dy: 1, rot: 0.6, sc: 1 },
    6: { dx: 0, dy: 0, rot: 0, sc: 1 },
  };
  let tp = poses[f];
  let tremble = 0;
  if (f === 6 && Math.floor(stop12(x.t ?? 0) * 12 + 1e-6) % 4 === 0) tremble = 0.3;

  const w = 184, h = 62;
  c.save();

  if (tp) {
    const tx = -60 + tp.dx, ty = -68 + tp.dy;
    const rot = (-2 + tp.rot + tremble) * Math.PI / 180, sc = tp.sc;

    // hard shadow
    c.save();
    c.translate(tx + SH, ty + SH); c.rotate(rot); c.scale(sc, sc);
    placeTagPath(c, w, h); c.fillStyle = P.shadow; c.fill('evenodd');
    c.restore();

    // the tag
    c.save();
    c.translate(tx, ty); c.rotate(rot); c.scale(sc, sc);
    placeTagPath(c, w, h); c.fillStyle = P.card; c.fill('evenodd');
    // reinforcement ring round the punched hole
    c.beginPath();
    c.arc(w / 2 - 20, 0, 11, 0, Math.PI * 2);
    c.moveTo(w / 2 - 14, 0); c.arc(w / 2 - 20, 0, 6, 0, Math.PI * 2, true);
    c.fillStyle = P.dim; c.fill('evenodd');
    // name in stencil caps
    const str = String(p.name ?? '').toUpperCase();
    if (str) {
      const left = -w / 2 + 12, right = w / 2 - 36;
      placeStencilText(c, str, (left + right) / 2, 0, Math.min(30, h * 0.46), right - left);
    }
    c.restore();

    // string loop from the hole to the pin's needle
    const toG = (lx, ly) => [
      tx + (Math.cos(rot) * lx - Math.sin(rot) * ly) * sc,
      ty + (Math.sin(rot) * lx + Math.cos(rot) * ly) * sc,
    ];
    const nx = -6, ny = -23 + pinDy;
    const a1 = toG(w / 2 - 20, 0), a2 = toG(w / 2 + 1, -3);
    handLine(c, [a1, [(a1[0] + nx) / 2 + 2, (a1[1] + ny) / 2 + 4], [nx, ny]], 1, { col: P.ink, lw: 2, seed: 17, wob: 0.8 });
    handLine(c, [a2, [(a2[0] + nx) / 2 + 3, (a2[1] + ny) / 2 + 2], [nx, ny]], 1, { col: P.ink, lw: 2, seed: 23, wob: 0.8 });
  }

  // the crimson-headed map pin, needle tip on the origin
  pinIcon(c, 0, pinDy, pinSc);

  c.restore();
}
