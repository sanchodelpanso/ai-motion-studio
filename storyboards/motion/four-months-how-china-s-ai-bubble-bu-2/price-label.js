// price-label: a white paper swing tag with a punched eyelet and string. It has a coloured top
// stripe and a charcoal tile printed with the value. It slams on in stepped frames. Shrink re-cuts
// it smaller in whole stop-motion steps, scaled about its eyelet, so the string stays tied to what
// it hangs from and the tag ends as a speck at the string's end.

const PL_W = 190, PL_H = 130, PL_EYE = -PL_W / 2 + 20; // tag size and the eyelet's x in tag coords

// the tag's die-cut outline: clipped corners at the eyelet end, a faint hand-cut wobble
function plTagPath(c) {
  const hw = PL_W / 2, hh = PL_H / 2, k = 30;
  const pts = [
    [-hw + k, -hh], [hw, -hh], [hw, hh], [-hw + k, hh], [-hw, hh - k], [-hw, -hh + k],
  ];
  c.beginPath();
  pts.forEach(([px, py], i) => {
    const jx = (hash(31 + i, 3) - .5) * 1.6, jy = (hash(37 + i, 5) - .5) * 1.6;
    i ? c.lineTo(px + jx, py + jy) : c.moveTo(px + jx, py + jy);
  });
  c.closePath();
}

// the tag itself, drawn in its own coords (centre at 0,0)
function plTag(c, accent, val, sc) {
  const hw = PL_W / 2, hh = PL_H / 2;
  // white card face
  plTagPath(c); c.fillStyle = P.card; c.fill();
  if (sc > .5 && typeof texture === 'function') {
    c.save(); c.globalAlpha *= .4;
    c.fillStyle = texture('grain', { col: P.dim, size: 3, density: .14 });
    plTagPath(c); c.fill(); c.restore();
  }
  // coloured top stripe, cut with the card
  c.save();
  plTagPath(c); c.clip();
  c.fillStyle = accent;
  c.beginPath();
  c.moveTo(-hw - 2, -hh - 2); c.lineTo(hw + 2, -hh - 2);
  const sb = -hh + 24;
  for (let i = 0; i <= 12; i++) {
    const px = hw + 2 - i * (PL_W + 4) / 12;
    c.lineTo(px, sb + (hash(71, i) - .5) * 1.8);
  }
  c.closePath(); c.fill();
  c.restore();
  // the cut edge of the card
  plTagPath(c); c.strokeStyle = P.dim; c.lineWidth = 1.5; c.stroke();
  // perforation behind the eyelet
  c.save();
  c.strokeStyle = P.dim; c.lineWidth = 2; c.setLineDash([5, 5]);
  c.beginPath(); c.moveTo(-hw + 40, -hh + 32); c.lineTo(-hw + 40, hh - 8); c.stroke();
  c.restore();
  // punched eyelet: a warm-grey reinforcing ring round a hole through to the board
  c.fillStyle = P.dim;
  c.beginPath(); c.arc(PL_EYE, 0, 11, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.pencil; c.lineWidth = 1;
  c.beginPath(); c.arc(PL_EYE, 0, 11, 0, Math.PI * 2); c.stroke();
  c.fillStyle = P.bg;
  c.beginPath(); c.arc(PL_EYE, 0, 5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = P.pencil; c.lineWidth = 1;
  c.beginPath(); c.arc(PL_EYE, 0, 5, 0, Math.PI * 2); c.stroke();
  // big charcoal tile, its own short hard shadow on the card
  const tx = 14, ty = 14, tw = 132, th = 88;
  c.save(); c.translate(tx + 3, ty + 3);
  tornRectPath(c, tw, th, 17, 2.5, 12); c.fillStyle = P.shadow; c.fill();
  c.restore();
  c.save(); c.translate(tx, ty);
  tornRectPath(c, tw + 3, th + 3, 18, 2, 12); c.fillStyle = P.card; c.fill();
  tornRectPath(c, tw, th, 17, 2.5, 12); c.fillStyle = P.ink; c.fill();
  if (sc > .5 && typeof texture === 'function') {
    c.save(); c.globalAlpha *= .22;
    c.fillStyle = texture('grain', { col: P.muted, size: 3, density: .14 });
    tornRectPath(c, tw, th, 17, 2.5, 12); c.fill(); c.restore();
  }
  // the value in heavy condensed caps
  let cap = 62, fs = cap / .711;
  c.font = FD(fs, 900);
  const mw = c.measureText(val).width, maxW = tw - 22;
  if (mw > maxW) { fs *= maxW / mw; cap = fs * .711; c.font = FD(fs, 900); }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = P.ind;
  c.fillText(val, 0, cap / 2);
  c.restore();
}

function draw(c, p, ch, x) {
  const inP = clamp(ch.in ?? 1);
  if (inP <= 0) return;
  const shr = clamp(ch.shrink ?? 0);
  const accent = p.accent === 'fail' ? P.fail : P.calm;
  const val = String(p.value ?? '$');

  // slam on: stepped frames, from slightly above, one-frame overshoot
  let isc = 1, lift = 0, ia = 1;
  if (inP < 1) {
    const f = Math.min(3, Math.floor(inP * 4 + 1e-6));
    [isc, lift, ia] = [[1.16, 18, .55], [1.08, 8, .85], [.96, -2, 1], [1, 0, 1]][f];
  }

  // shrink: whole stepped re-cuts, scale = 1 − shrink
  const N = 20;
  const q = shr >= .95 ? shr : Math.floor(shr * N + 1e-6) / N;
  let s = shr >= 1 ? 0 : 1 - q;
  if (shr > 0 && shr < .95 && q > 0) {
    const fr = shr * N - Math.floor(shr * N + 1e-6);
    if (fr < .3) s *= 1.035; // the fresh cut lands a touch big, then settles
  }
  const ds = s > 0 ? Math.max(s, .045) : 0;

  // a hanging tag sways a little, stepped
  const t = stop12(x && x.t ? x.t : 0);
  const sway = (Math.sin(t * 1.7) * .6 + Math.sin(t * .63 + 1) * .4) * 1.2 * Math.PI / 180;
  const rot = 4 * Math.PI / 180 + sway;

  const A = [-116, -64];          // where the string is tied (toward the token's corner)
  const E = [-53, 8 - lift];      // the eyelet: the pivot every re-cut shrinks toward

  c.save();
  c.globalAlpha *= ia;

  // the tag, cut at its current size, with its hard shadow
  if (ds > 0) {
    const sc = ds * isc, so = SH * clamp(ds * 1.3, .25, 1) + lift * .5;
    c.save();
    c.translate(E[0] + so, E[1] + so); c.rotate(rot); c.scale(sc, sc); c.translate(-PL_EYE, 0);
    plTagPath(c); c.fillStyle = P.shadow; c.fill();
    c.restore();
    c.save();
    c.translate(E[0], E[1]); c.rotate(rot); c.scale(sc, sc); c.translate(-PL_EYE, 0);
    plTag(c, accent, val, sc);
    c.restore();
  }

  // the string: tied at its anchor, sagging to the eyelet, on top of the card
  const pts = [], n = 12, sag = 14;
  const mx = (A[0] + E[0]) / 2, my = (A[1] + E[1]) / 2 + sag;
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u;
    pts.push([v * v * A[0] + 2 * u * v * mx + u * u * E[0], v * v * A[1] + 2 * u * v * my + u * u * E[1]]);
  }
  handLine(c, pts.map(([px, py]) => [px + 3, py + 3]), 1, { col: P.shadow, lw: 2.6, seed: 23, wob: .8 });
  handLine(c, pts, 1, { col: P.ink, lw: 2.6, seed: 23, wob: .8 });
  // knot at the anchor and through the eyelet
  c.fillStyle = P.ink;
  c.beginPath(); c.arc(A[0], A[1], 3.2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(E[0], E[1], Math.max(1.6, 3 * Math.max(ds, .5)), 0, Math.PI * 2); c.fill();
  if (ds > .3) {
    // the loop back over the tag's edge
    c.save();
    c.translate(E[0], E[1]); c.rotate(rot); c.scale(ds * isc, ds * isc);
    handLine(c, [[0, 0], [-14, -5], [-24, 2], [-12, 7], [0, 0]], 1, { col: P.ink, lw: 2.6 / (ds * isc), seed: 29, wob: .6 });
    c.restore();
  }

  c.restore();
}
