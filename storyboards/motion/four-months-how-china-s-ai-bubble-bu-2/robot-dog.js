// robot-dog: Unitree's Go2 quadruped cut from flat kraft and charcoal cardboard parts, side-on in a
// three-quarter view. It stands on a round paper disc base printed with a ring of white market cells,
// with the name in charcoal letter tiles set into the base's front edge.
// in: the base slams down, then the legs, torso and head stand up out of it in stop-motion steps,
// each with a one-step overshoot. Idle: the head nods and the near foreleg lifts in small steps.

const DG_CY = 104, DG_RX = 192, DG_RY = 42, DG_TH = 16, DG_FOOT = 96;

function dgPoly(c, pts) {
  c.beginPath();
  pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b));
  c.closePath();
}

// a paper piece with its hard 6 px charcoal shadow
function dgPiece(c, pathFn, fill, sh = true) {
  if (sh) {
    c.save(); c.translate(SH, SH); pathFn(); c.fillStyle = P.shadow; c.fill(); c.restore();
  }
  pathFn(); c.fillStyle = fill; c.fill();
}

// a rounded strut between two points, tapering from w0 to w1
function dgSeg(c, a, b, w0, w1) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang), ny = Math.cos(ang);
  c.beginPath();
  c.moveTo(a[0] + nx * w0 / 2, a[1] + ny * w0 / 2);
  c.lineTo(b[0] + nx * w1 / 2, b[1] + ny * w1 / 2);
  c.arc(b[0], b[1], w1 / 2, ang + Math.PI / 2, ang - Math.PI / 2, true);
  c.lineTo(a[0] - nx * w0 / 2, a[1] - ny * w0 / 2);
  c.arc(a[0], a[1], w0 / 2, ang - Math.PI / 2, ang + Math.PI / 2, true);
  c.closePath();
}

// a part standing up, stepped: three steps up, one overshoot step, then rest
function dgRise(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return [.35, .7, 1.08, 1][Math.min(3, Math.floor(u * 4))];
}

// the base slamming onto the board, stepped
function dgSlam(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return [1.16, 1.08, .96, 1][Math.min(3, Math.floor(u * 4))];
}

function dgDisc(c, text) {
  const cy = DG_CY, rx = DG_RX, ry = DG_RY, th = DG_TH;
  // shadow of the whole disc
  c.save();
  c.fillStyle = P.shadow;
  c.beginPath(); c.ellipse(SH, cy + th + SH, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(-rx + SH, cy + SH, rx * 2, th);
  c.restore();
  // the corrugated side band
  c.fillStyle = P.flute;
  c.beginPath(); c.ellipse(0, cy + th, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(-rx, cy, rx * 2, th);
  c.save();
  c.strokeStyle = P.kraft; c.lineWidth = 1.3; c.globalAlpha *= .75;
  c.beginPath();
  for (let xx = -rx + 4; xx < rx - 2; xx += 6) {
    const ye = cy + ry * Math.sqrt(Math.max(0, 1 - (xx / rx) ** 2));
    c.moveTo(xx, ye + 2); c.lineTo(xx, ye + th - 2);
  }
  c.stroke();
  c.restore();
  // the upper face: warm-grey paper printed as a circular market diagram
  c.fillStyle = P.dim;
  c.beginPath(); c.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.save();
  c.globalAlpha *= .25;
  c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .08 });
  c.beginPath(); c.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  // the ring of white card cells round the rim
  const N = 40, r0 = .79, r1 = .95, d = Math.PI / N * .78;
  const E = (r, a) => [Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2;
    const q = [E(r0, a - d), E(r1, a - d), E(r1, a + d), E(r0, a + d)];
    dgPoly(c, q); c.fillStyle = P.card; c.fill();
    c.strokeStyle = P.pencil; c.lineWidth = .8; c.stroke();
  }
  // a hand-ruled inner ring
  const ringPts = [];
  for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; ringPts.push(E(.68, a)); }
  handLine(c, ringPts, 1, { col: P.ink, lw: 1.6, seed: 17, wob: .8, a: .45 });
  // the name in charcoal cut-paper letter tiles set into the front edge
  const str = text.toUpperCase().slice(0, 12), n = str.length, tw = 26, gap = 4;
  const total = n * tw + (n - 1) * gap;
  c.font = FD(19, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const tx = -total / 2 + tw / 2 + i * (tw + gap);
    const ty = cy + ry * Math.sqrt(Math.max(0, 1 - (tx / rx) ** 2)) + 6 + (hash(i, 7) - .5) * 2;
    const rot = (hash(i, 13) - .5) * .09;
    c.save();
    c.translate(tx, ty); c.rotate(rot);
    dgPiece(c, () => tornRectPath(c, tw, 28, 40 + i, 1.2, 8), P.ink);
    c.fillStyle = P.ind;
    c.fillText(str[i], 0, 1);
    c.restore();
  }
}

function dgLeg(c, H, K, F, far) {
  const thighCol = far ? P.flute : P.kraft;
  // thigh, with its lighter cut edge
  dgPiece(c, () => dgSeg(c, H, K, 30, 20), thighCol);
  c.save();
  dgSeg(c, H, K, 30, 20);
  c.strokeStyle = P.card; c.globalAlpha *= far ? .3 : .7; c.lineWidth = 1.4; c.stroke();
  c.restore();
  // shin: card-grey upper, charcoal lower sleeve, rubber foot
  const M = [lerp(K[0], F[0], .45), lerp(K[1], F[1], .45)];
  dgPiece(c, () => dgSeg(c, K, F, 15, 10), far ? P.flute : P.dim);
  dgPiece(c, () => dgSeg(c, M, F, 13, 11), far ? P.muted : P.ink, false);
  c.fillStyle = P.ink;
  c.beginPath(); c.arc(F[0], F[1], 8, 0, Math.PI * 2); c.fill();
  c.save();
  c.fillStyle = P.card; c.globalAlpha *= .6;
  c.fillRect(F[0] - 4, F[1] - 5, 3, 2);
  c.restore();
  // round charcoal joint discs
  dgPiece(c, () => { c.beginPath(); c.arc(K[0], K[1], 9.5, 0, Math.PI * 2); }, P.ink);
  c.fillStyle = P.card; c.beginPath(); c.arc(K[0], K[1], 2.6, 0, Math.PI * 2); c.fill();
  dgPiece(c, () => { c.beginPath(); c.arc(H[0], H[1], 19, 0, Math.PI * 2); }, P.ink);
  c.strokeStyle = P.muted; c.lineWidth = 2;
  c.beginPath(); c.arc(H[0], H[1], 12, 0, Math.PI * 2); c.stroke();
  c.fillStyle = P.card; c.beginPath(); c.arc(H[0], H[1], 3.4, 0, Math.PI * 2); c.fill();
}

function dgFootShadow(c, F) {
  c.fillStyle = P.shadow;
  c.beginPath(); c.ellipse(F[0] + 5, F[1] + 6, 11, 3.5, 0, 0, Math.PI * 2); c.fill();
}

function dgTorso(c) {
  const flank = [[-128, -70], [92, -70], [100, -60], [100, -22], [90, -14], [-118, -14], [-128, -24]];
  const deck = [[-128, -70], [-108, -86], [112, -86], [92, -70]];
  const panel = [[92, -70], [112, -86], [118, -76], [118, -36], [100, -22], [100, -60]];
  dgPiece(c, () => dgPoly(c, flank), P.kraft);
  // the corrugated lower edge
  c.save();
  dgPoly(c, flank); c.clip();
  c.fillStyle = P.flute; c.fillRect(-130, -23, 232, 12);
  c.strokeStyle = P.kraft; c.lineWidth = 1.2;
  c.beginPath();
  for (let xx = -128, i = 0; xx < 102; xx += 4, i++) { const yy = i % 2 ? -21 : -16; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
  c.stroke();
  c.restore();
  // the deck in warm-grey paper, with the carry rail
  dgPiece(c, () => dgPoly(c, deck), P.dim, false);
  dgPiece(c, () => dgPoly(c, [[-70, -84], [-64, -95], [26, -95], [32, -84], [24, -84], [20, -90], [-58, -90], [-62, -84]]), P.ink);
  // the white cut front panel
  dgPiece(c, () => dgPoly(c, panel), P.card, false);
  c.strokeStyle = P.pencil; c.lineWidth = 1;
  dgPoly(c, panel); c.stroke();
  // flank detail: panel seams and vent slots
  c.save();
  c.strokeStyle = P.flute; c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(-34, -66); c.lineTo(-34, -26);
  c.moveTo(-34, -46); c.lineTo(40, -46);
  c.stroke();
  c.fillStyle = P.ink; c.globalAlpha *= .75;
  for (let i = 0; i < 5; i++) c.fillRect(-112 + i * 9, -60, 4, 22);
  for (let i = 0; i < 4; i++) c.fillRect(82, -62 + i * 7, 10, 3);
  c.restore();
  c.save();
  c.globalAlpha *= .18;
  c.fillStyle = texture('grain', { col: P.ink, size: 2, density: .08 });
  dgPoly(c, flank); c.fill();
  c.restore();
}

function dgHead(c) {
  const cheek = [[104, -74], [146, -74], [156, -62], [156, -36], [146, -28], [104, -28]];
  const crown = [[104, -74], [120, -88], [162, -88], [146, -74]];
  const visor = [[146, -74], [162, -88], [170, -76], [170, -42], [156, -36], [156, -62]];
  // the lidar dome under the chin
  dgPiece(c, () => { c.beginPath(); c.arc(138, -30, 17, 0, Math.PI); c.closePath(); }, P.ink);
  c.strokeStyle = P.muted; c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 1; i <= 3; i++) { c.moveTo(138 - 17 + i * 3, -30 + i * 3.2); c.lineTo(138 + 17 - i * 3, -30 + i * 3.2); }
  c.moveTo(138, -30); c.lineTo(138, -13);
  c.stroke();
  // the blunt head block
  dgPiece(c, () => dgPoly(c, cheek), P.kraft);
  dgPiece(c, () => dgPoly(c, crown), P.dim, false);
  // the charcoal sensor visor
  dgPiece(c, () => dgPoly(c, visor), P.ink, false);
  c.fillStyle = P.muted;
  c.beginPath(); c.arc(163, -62, 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = P.card;
  c.beginPath(); c.arc(163, -62, 1.5, 0, Math.PI * 2); c.fill();
  c.fillRect(159, -50, 7, 2.4);
  // a seam and a small cut emblem card on the cheek
  c.strokeStyle = P.flute; c.lineWidth = 1.3;
  c.beginPath(); c.moveTo(120, -72); c.lineTo(120, -30); c.stroke();
  dgPiece(c, () => dgPoly(c, [[130, -46], [138, -60], [146, -46]]), P.card, false);
}

function draw(c, p, ch, x) {
  const v = ch && ch.in != null ? clamp(ch.in) : 1;
  if (v <= 0) return;
  const t = (x && x.t) || 0;
  const label = String(p && p.text != null ? p.text : 'UNITREE');

  const baseS = dgSlam(clamp(v / .3));
  const legV = dgRise(clamp((v - .3) / .24));
  const torV = dgRise(clamp((v - .52) / .24));
  const headV = dgRise(clamp((v - .74) / .26));

  // idle: stepped nod and foreleg lift at 6 steps per second
  const fr = Math.floor(t * 6);
  const nod = [0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 0, 0][fr % 12] * .04;
  const lift = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .5, 1, 1, 1, .5, 0, 0, 0][(fr + 5) % 18];

  c.save();

  // the disc base slams onto the board
  if (baseS > 0) {
    c.save();
    c.translate(0, DG_CY); c.scale(baseS, baseS); c.translate(0, -DG_CY);
    if (baseS > 1.1) c.globalAlpha *= .7;
    dgDisc(c, label);
    c.restore();
  }

  const FAR = [20, -10];
  const legs = [
    { H: [62, -38], K: [14, 22], F: [66, DG_FOOT], fore: true },
    { H: [-92, -38], K: [-140, 22], F: [-88, DG_FOOT], fore: false },
  ];

  // far legs, standing up out of the base
  if (legV > 0) {
    c.save();
    c.translate(0, DG_FOOT); c.scale(1, legV); c.translate(0, -DG_FOOT);
    legs.forEach(L => {
      const o = ([a, b]) => [a + FAR[0], b + FAR[1]];
      dgFootShadow(c, o(L.F));
      dgLeg(c, o(L.H), o(L.K), o(L.F), true);
    });
    c.restore();
  }

  // torso
  if (torV > 0) {
    c.save();
    c.translate(0, (1 - torV) * 50);
    dgTorso(c);
    c.restore();
  }

  // head, nodding about its neck
  if (headV > 0) {
    c.save();
    c.translate(0, (1 - headV) * 40);
    c.translate(104, -50); c.rotate(nod); c.translate(-104, 50);
    dgHead(c);
    c.restore();
  }

  // near legs, the foreleg lifting in steps
  if (legV > 0) {
    c.save();
    c.translate(0, DG_FOOT); c.scale(1, legV); c.translate(0, -DG_FOOT);
    legs.forEach(L => {
      let K = L.K, F = L.F;
      const lifting = L.fore && v >= 1 && lift > 0;
      if (lifting) {
        K = [K[0] - lift * 6, K[1] - lift * 14];
        F = [F[0] + lift * 14, F[1] - lift * 30];
      }
      if (!lifting) dgFootShadow(c, F);
      dgLeg(c, L.H, K, F, false);
    });
    c.restore();
  }

  c.restore();
}
