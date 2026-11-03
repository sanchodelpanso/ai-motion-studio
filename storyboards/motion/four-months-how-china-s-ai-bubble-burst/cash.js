// ---- cash: halftone banknote cutouts, a fanned wad at the top of an arc, pouring down it in stepped tumbles ----

const CASH_NW = 84, CASH_NH = 40, CASH_G = 5;

// the arc from the wad (top-left) to the drop (bottom-right)
function cashArc(u) {
  const A = [-92, -78], C = [62, -52], B = [108, 98], v = 1 - u;
  return [v * v * A[0] + 2 * u * v * C[0] + u * u * B[0], v * v * A[1] + 2 * u * v * C[1] + u * u * B[1]];
}

// duotone darkness of the note's printed face, u, v in −1..1
function cashDark(u, v, back) {
  const ax = Math.abs(u), ay = Math.abs(v);
  if (ax > .9 || ay > .8) return .62;                          // printed frame band
  if (ax > .74 && ay > .48) return .86;                        // corner blocks
  if (back) {
    if (ax < .46 && ay < .5) {                                 // central building panel
      if (v < -.3) return .78;
      return (u * 5 % 1 + 1) % 1 < .45 ? .7 : .22;
    }
    return Math.sin(u * 16 + v * 7) > .55 ? .3 : .14;
  }
  const ox = (u + .3) / .3, oy = v / .62, o = ox * ox + oy * oy;
  if (o < 1) return .28 + .55 * (1 - o);                       // the medallion, shaded in dot size
  const sx = (u - .46) / .22, sy = (v - .05) / .46, sr = Math.sqrt(sx * sx + sy * sy);
  if (sr < 1) return sr > .72 ? .75 : .22;                     // the seal
  return Math.sin(u * 18 + v * 6) > .6 ? .28 : .12;            // guilloche field
}

// one note cutout: shadow, torn white border, duotone halftone face
function cashNote(c, x, y, rot, sx, sc, seed, back) {
  const W0 = CASH_NW, H0 = CASH_NH;
  const outer = () => tornRectPath(c, W0 + 7, H0 + 7, seed, 2.2, 9);
  const inner = () => tornRectPath(c, W0, H0, seed + 1, 1.2, 12);
  c.save(); c.translate(x + SH, y + SH); c.rotate(rot); c.scale(sx * sc, sc);
  outer(); c.fillStyle = P.shadow; c.fill(); c.restore();
  c.save();
  c.translate(x, y); c.rotate(rot); c.scale(sx * sc, sc);
  outer(); c.fillStyle = P.card; c.fill();
  inner(); c.fillStyle = P.bg; c.fill();
  c.save();
  inner(); c.clip();
  c.fillStyle = P.ink; c.beginPath();
  const g = CASH_G;
  for (let r = 0; r * g <= H0 + g; r++) for (let q = 0; q * g <= W0 + g; q++) {
    const px = -W0 / 2 + q * g + (r % 2 ? g / 2 : 0), py = -H0 / 2 + r * g;
    const k = clamp(cashDark(px / (W0 / 2), py / (H0 / 2), back));
    if (k < .05) continue;
    const rad = g * .55 * Math.sqrt(k);
    c.moveTo(px + rad, py); c.arc(px, py, rad, 0, Math.PI * 2);
  }
  c.fill();
  c.restore();
  c.strokeStyle = P.ink; c.globalAlpha *= .55; c.lineWidth = 1.3;
  c.strokeRect(-W0 / 2 + 4, -H0 / 2 + 4, W0 - 8, H0 - 8);
  c.restore();
}

function draw(c, p, ch, x) {
  const v = clamp(ch.in ?? 1); if (v <= 0) return;
  const pour = clamp(ch.pour ?? 0);
  const D = Math.PI / 180;
  const t = stop12((x && x.t) || 0), fr = Math.floor(t * 12 + 1e-6);

  // appear(): 4 stepped slam frames, one overshoot frame, 2 shake frames (as the sign)
  let dx = 0, dy = 0, s = 1, a = 1;
  if (v < 1) {
    const f = Math.min(6, Math.floor(v * 7));
    if (f < 4) { const k = (f + 1) / 4; dy = -48 * (1 - k); s = lerp(1.12, 1, k); a = Math.min(1, .4 + k); }
    else if (f === 4) { s = .96; dy = 4; }
    else { dx = f === 5 ? -4 : 3; dy = f === 5 ? 1 : -1; }
  }

  c.save();
  c.globalAlpha *= a;
  c.translate(dx, dy); c.scale(s, s);

  // the stream's clock: the pour channel in stepped frames; at rest on 1 it keeps pouring on the ambient clock
  const K = 6, Q = 72, dtB = .16;
  const ph = pour >= 1 ? K + t * .9 : Math.floor(pour * Q + 1e-6) / Q * K;
  const pouring = pour > 0;

  // ---- the pile where the notes land ----
  if (pouring && ph >= 1) {
    const arrived = Math.floor((ph - 1) / dtB) + 1, n = Math.min(4, arrived);
    const B = cashArc(1);
    for (let i = 0; i < n; i++) {
      const sd = 300 + i;
      cashNote(c, B[0] - 14 + hash(sd, 1) * 26, B[1] - 6 + hash(sd, 2) * 14,
        (hash(sd, 3) - .5) * 70 * D, hash(sd, 4) < .5 ? 1 : -1, .9, sd, hash(sd, 4) < .5 ? false : true);
    }
  }

  // ---- the fanned wad at the top of the arc ----
  const tremble = !pouring && v >= 1 && fr % 4 === 0;
  const Pv = [-128, -60], N = 9;
  const local = pouring ? (ph / dtB) % 1 : 0, peel = Math.floor(local * 4) / 4;
  for (let i = 0; i < N; i++) {
    const sd = 100 + i;
    let ang = lerp(-40, 10, i / (N - 1)) * D + (hash(sd, 1) - .5) * 5 * D;
    const rr = 36 + hash(sd, 2) * 6;
    let cx = Pv[0] + Math.cos(ang) * rr, cy = Pv[1] + Math.sin(ang) * rr;
    if (tremble) { cx += (hash(sd, fr) - .5) * 2.4; cy += (hash(sd, fr + 7) - .5) * 2; ang += (hash(sd, fr + 3) - .5) * 1.6 * D; }
    if (i === N - 1 && pouring) { ang -= peel * 18 * D; cy -= peel * 10; cx += peel * 6; }
    cashNote(c, cx, cy, ang, 1, 1, sd, false);
  }

  // ---- the stream tumbling down the arc in stepped poses ----
  if (pouring) {
    const flips = [1, .55, -.22, -.7, -1, -.62, .24, .68];
    const kMax = Math.floor(ph / dtB), k0 = Math.max(0, Math.floor((ph - 1) / dtB));
    for (let k = k0; k <= kMax; k++) {
      const u = ph - k * dtB;
      if (u <= .02 || u >= 1) continue;
      const step = Math.floor(u * 8);
      const [ax, ay] = cashArc(u);
      const hop = Math.abs(Math.sin(u * Math.PI * 2.5)) * 14 * (1 - u);
      const jx = (hash(k, 11) - .5) * 16, jy = (hash(k, 12) - .5) * 12;
      const rot = (hash(k, 13) * 60 - 30 + step * 47 * (hash(k, 14) < .5 ? 1 : -1)) * D;
      const sx = flips[(step + k) % 8];
      cashNote(c, ax + jx, ay + jy - hop, rot, sx, .86 + hash(k, 15) * .14, 500 + (k % 23), sx < 0);
    }
  }

  c.restore();
}
