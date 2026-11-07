// ref: picture 4 x 31–53, y 37–82
// Maya kneeling on the open book (plan picture 4), drawn by hand from the measure "maya-kneel": each part a whole shape
// through its regions' points (thru), back to front, in the picture's colours. Her shins and her trainer lie on the book
// and stay there; the rest of her (thighs, tee, arms, head) is her body, which tilts about her knees on the book and
// moves (bodyTilt, bodyX, bodyBob), her thighs stretching from the knee to follow it. Her head turns about her neck
// (headTilt, headX, headBob); her eyes and mouth open by eyesOpen and mouthOpen (1 as drawn: the share of the eyes'
// white and of the mouth's open inside showing); her open hands go where handLX/LY and handRX/RY put them, each arm
// reaching there on two bones (skelPose's reach), its sleeve going with the upper arm. Lengths in channels are % of her
// height (library/motions/channels.json); at rest she is the picture. The book is the background's, not hers.
const _MK = {
  shadow: 'rgba(110,92,112,.34)',
  hair: '#3a1f17', hairLit: '#5b3427', hairline: '#7f5039',
  skin: '#a1653f', skinShade: '#955a39', skinDeep: '#77432b', blush: 'rgba(192,80,78,.36)', earLine: '#86502d',
  neck: '#9d6745', neckShade: '#885130',
  frame: '#843e3d', white: '#ece5d9', iris: '#553826', pupil: '#3d2316', brow: '#55281a',
  mouth: '#64312b', teeth: '#efe8dc', tongue: '#b0605a',
  clip: '#b27682', clipDeep: '#4a1b21',
  tee: '#e9ddc3', stripe: '#cc898c',
  jeans: '#4b7e86', jeansDeep: '#2f5f6a', jeansFold: '#3e717b', jeansLit: '#6f9aa2', sock: '#78a2a8',
  red: '#dd7570', sole: '#f3efe6',
};
const _MKf = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
// 1% of her height in her units (the measure is 460 high), and the pivots: her neck, her knees on the book
const _MK_H = 4.6, _MK_NECK = [10, 0], _MK_KNEE = [86, 222];
const _MKat = (m, q) => [m[0] * q[0] + m[2] * q[1] + m[4], m[1] * q[0] + m[3] * q[1] + m[5]];
// her body's move as a matrix: turned about her knees by bodyTilt, then moved by bodyX, bodyBob
function _MKbody(ch) {
  const a = (ch.bodyTilt ?? 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), [kx, ky] = _MK_KNEE;
  return [cs, sn, -sn, cs, kx - cs * kx + sn * ky + (ch.bodyX ?? 0) * _MK_H, ky - sn * kx - cs * ky + (ch.bodyBob ?? 0) * _MK_H];
}

// ---- on the book: her shins, the sock and trainer under her (they stay); her thighs from the knee (they follow her)
const _MK_SHIN = [[-24, 186], [-27, 209], [-26, 218], [0, 223], [21, 228], [47, 229], [61, 226], [73, 217], [94, 213], [107, 203], [112, 191], [111, 178], [90, 170], [50, 172], [10, 178], [-14, 182]];
const _MK_THIGH = [[-50, 128], [-52, 140], [-51, 159], [-40, 180], [-24, 189, 1], [0, 203], [24, 212], [60, 208], [100, 200], [112, 191], [110, 175], [100, 160], [80, 143], [62, 131], [58, 124], [20, 128]];
function _MKlegs(c, U) {
  // the trainer: red upper, its white toe and sole, two white stripes; the sock above it
  _MKf(c, [[-41, 176], [-47, 174], [-62, 181], [-76, 190], [-85, 198], [-91, 209], [-91, 220], [-85, 226], [-76, 227], [-66, 223], [-55, 220], [-50, 214], [-46, 206], [-40, 183]], _MK.red, .8);
  _MKf(c, [[-67, 187], [-76, 190], [-85, 198], [-91, 209], [-92, 219], [-86, 226], [-76, 227], [-68, 223], [-74, 213], [-78, 202]], _MK.sole, .8);
  _MKf(c, [[-76, 223], [-66, 219], [-55, 216], [-55, 221], [-66, 224], [-76, 228]], _MK.sole, .5);
  c.strokeStyle = _MK.sole; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-67, 195); c.lineTo(-61, 213); c.moveTo(-59, 191); c.lineTo(-53, 209); c.stroke();
  _MKf(c, [[-40, 182], [-34, 181], [-23, 187], [-26, 209], [-27, 218], [-34, 221], [-44, 217], [-54, 220], [-48, 208], [-44, 195]], _MK.sock, .7);
  // the shins along the book, lit along their underside
  _MKf(c, _MK_SHIN, _MK.jeans, .8);
  c.strokeStyle = _MK.jeansLit; c.lineWidth = 2.5; thru(c, [[-26, 216], [0, 222], [24, 227], [48, 228], [60, 225]], { open: true }); c.stroke();
  // the thighs: each point goes with her body by how far it is from the knee (none at the knee, all at the hips)
  const bend = q => { const w = clamp((Math.hypot(q[0] - _MK_KNEE[0], q[1] - _MK_KNEE[1]) - 25) / 90), m = _MKat(U, q); return q.length > 2 ? [q[0] + (m[0] - q[0]) * w, q[1] + (m[1] - q[1]) * w, q[2]] : [q[0] + (m[0] - q[0]) * w, q[1] + (m[1] - q[1]) * w]; };
  _MKf(c, _MK_THIGH.map(bend), _MK.jeans, .8);
  c.lineCap = 'round';
  c.strokeStyle = _MK.jeansDeep; c.lineWidth = 3; thru(c, [[-24, 191], [-6, 201], [10, 208], [24, 212]].map(bend), { open: true }); c.stroke();
  c.strokeStyle = _MK.jeansFold; c.lineWidth = 2.5; thru(c, [[43, 152], [51, 164], [57, 176], [60, 186]].map(bend), { open: true }); c.stroke();
}

// ---- the tee: its body (the stripes as measured), then each sleeve going with its upper arm
const _MK_TEE = [[-16, 4, 1], [-6, 15], [10, 21], [28, 16], [31, 4, 1], [52, 8], [56, 40], [58, 75], [60, 104], [61, 131], [42, 138], [17, 143], [-18, 142], [-52, 140], [-54, 124], [-51, 98], [-48, 75], [-52, 46], [-57, 17]];
const _MK_STRIPES = [
  [[-34, 9], [-24, 18], [-18, 29], [33, 27], [49, 22], [54, 18], [55, 30], [24, 37], [-21, 37], [-42, 11]],
  [[-52, 17], [-27, 49], [15, 51], [54, 46], [57, 43], [56, 55], [13, 59], [-34, 57], [-59, 20]],
  [[-67, 27], [-40, 68], [-15, 71], [20, 71], [48, 68], [56, 65], [58, 74], [34, 79], [-9, 80], [-48, 75], [-49, 72], [-73, 32]],
  [[58, 86], [29, 92], [-8, 93], [-49, 87], [-49, 94], [-22, 101], [13, 102], [54, 97], [59, 94]],
  [[61, 106], [46, 111], [22, 115], [-10, 116], [-52, 108], [-52, 116], [-27, 122], [18, 123], [61, 116]],
  [[61, 124], [25, 133], [-11, 134], [-54, 129], [-52, 141], [-35, 143], [17, 144], [42, 139], [61, 132]],
  [[57, 31], [68, 21], [73, 26], [57, 43]],
  [[59, 54], [75, 39], [79, 31], [86, 38], [74, 53], [59, 67]],
];
const _MK_SLEEVE_L = [[-44, 12], [-57, 17], [-70, 29], [-78, 34], [-80, 41, 1], [-67, 58], [-55, 73], [-48, 76, 1], [-45, 60], [-44, 36]];
const _MK_SLEEVE_R = [[46, 6], [52, 9], [66, 22], [80, 34], [91, 44, 1], [79, 59], [66, 73], [58, 76, 1], [56, 58], [52, 32]];
// more points along a shape's edges, so it bends smoothly when its points are moved one by one
function _MKsub(pts, step = 7) {
  const out = [];
  pts.forEach((q, i) => { const r = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(r[0] - q[0], r[1] - q[1]) / step)); out.push(q); for (let j = 1; j < n; j++) out.push([q[0] + (r[0] - q[0]) * j / n, q[1] + (r[1] - q[1]) * j / n]); });
  return out;
}
function _MKteeBody(c) {
  // the neck first, under the collar: lit below, in the chin's shade above
  _MKf(c, [[-15, -22], [-15, -6], [-17, 6], [-10, 22], [10, 26], [30, 22], [33, 6], [35, -6], [34, -22]], _MK.neck, .8);
  _MKf(c, [[-15, -14], [-14, -9], [-9, 1], [6, 6], [31, 9], [35, -3], [34, -14]], _MK.neckShade, .8);
  _MKf(c, _MK_TEE, _MK.tee, .6);
  c.save(); thru(c, _MK_TEE, { k: .6 }); c.clip();
  for (const s of _MK_STRIPES) _MKf(c, s, _MK.stripe, .5);
  c.restore();
}
// a sleeve: turned about the shoulder with the upper arm, each point by how far down the arm it is (none at the shoulder
// seam, all by the hem), its stripes with it; turned in across her chest it goes only part of the way (inward: the sign
// of the upper arm's turn toward her body)
function _MKsleeve(c, S, pts, inward) {
  const b = S.K.up, ux = (b.to[0] - b.from[0]) / b.len, uy = (b.to[1] - b.from[1]) / b.len, [jx, jy] = b.from;
  const a0 = S.angles.up || 0, a = clamp(a0 * inward > 0 ? a0 * .35 : a0 * .8, -.95, .95);
  const go = q => { const w = clamp(((q[0] - jx) * ux + (q[1] - jy) * uy) / (b.len * .45)), r = a * w, cs = Math.cos(r), sn = Math.sin(r), dx = q[0] - jx, dy = q[1] - jy; return [jx + dx * cs - dy * sn, jy + dx * sn + dy * cs]; };
  const shape = _MKsub(pts).map(go);
  _MKf(c, shape, _MK.tee, .5);
  c.save(); thru(c, shape, { k: .5 }); c.clip();
  for (const s of _MK_STRIPES) _MKf(c, _MKsub(s).map(go), _MK.stripe, .5);
  c.restore();
}

// ---- her arms on bones: the upper arm from the shoulder to the elbow (in the sleeve), the forearm to the palm's middle,
// the open hand riding on the forearm; handLX/LY, handRX/RY move the palm from where it is drawn and the arm reaches it
const _MK_ARM_L = skel({ up: { from: [-46, 30], to: [-84, 70] }, fore: { parent: 'up', from: [-84, 70], to: [-168, 30] } });
const _MK_ARM_R = skel({ up: { from: [60, 28], to: [95, 70] }, fore: { parent: 'up', from: [95, 70], to: [170, 20] } });
const _MK_ARM_L_PTS = [[-62, 38], [-78, 42], [-88, 50], [-108, 39], [-129, 28], [-140, 24], [-147, 34], [-145, 47], [-122, 63], [-104, 78], [-94, 86], [-81, 88], [-66, 78], [-56, 73], [-50, 58], [-52, 44]];
const _MK_ARM_R_PTS = [[70, 36], [91, 46], [105, 46], [120, 38], [133, 29], [142, 22], [148, 32], [152, 43], [137, 61], [112, 80], [101, 85], [93, 85], [67, 73], [60, 60], [62, 44]];
// her right hand (the frame's left): palm up, the thumb raised, the fingers together pointing out
const _MK_HAND_L = [[-137, 22], [-146, 10], [-152, 0], [-157, -3], [-161, 0], [-160, 9], [-158, 17], [-172, 17], [-185, 17], [-190, 20], [-192, 28], [-188, 38], [-180, 43], [-162, 46], [-146, 48], [-141, 36]];
// her left hand (the frame's right): open, the thumb up, the fingers spread up and out
const _MK_HAND_R = [[142, 20], [147, 7], [153, -5], [158, -9], [163, -6], [162, 2], [165, 6], [170, 1], [175, 2], [176, 7], [181, 4], [186, 7], [185, 13], [190, 17], [192, 23], [189, 29], [184, 34], [174, 40], [152, 44], [147, 32]];
function _MKarmPose(K, rest, hx, hy, side) {
  return skelPose(K, {}, { reach: { fore: [rest[0] + hx * _MK_H, rest[1] + hy * _MK_H] }, bend: { fore: side } });
}
function _MKarm(c, S, pts, hand, lines) {
  _MKf(c, skin(S, pts, { soft: 16 }), _MK.skin, .8);
  const at = q => skelAt(S, 'fore', q);
  _MKf(c, hand.map(at), _MK.skin, .7);
  c.strokeStyle = _MK.skinShade; c.lineWidth = 1.6; c.lineCap = 'round';
  for (const [a, b] of lines) { const p = at(a), q = at(b); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
}

// ---- her head: the curly cloud of hair behind, then her face; it turns about her neck
// the hair's outline, round from her crown: a curl between each pair of dips (the corners), its two sides ending at her
// chin and shoulders, the neck clear between them (points 27–33 run behind her face and along her neck's sides)
const _MK_HAIR = [[67, -212], [57, -216], [34, -211, 1], [19, -228], [-3, -229], [-16, -222], [-22, -212, 1], [-35, -219], [-47, -217], [-61, -207], [-66, -190, 1], [-92, -189], [-111, -175], [-121, -152], [-119, -129, 1], [-137, -117], [-143, -107], [-143, -92], [-133, -75, 1], [-144, -59], [-146, -46], [-140, -33], [-114, -21, 1], [-113, -4], [-106, 5], [-95, 10], [-70, 4, 1], [-58, 17, 1], [-13, 1, 1], [-16, -12], [0, -16], [20, -12], [31, -4], [31, 2, 1], [52, 6], [67, 3], [79, -6], [82, -20, 1], [101, -24], [110, -33], [116, -43], [113, -63, 1], [129, -79], [129, -97], [124, -109], [111, -119, 1], [116, -132], [111, -147, 1], [97, -164], [92, -178, 1], [79, -190], [74, -201, 1]];
function _MKhair(c) {
  _MKf(c, _MK_HAIR, _MK.hair, .95);
  // a few curls caught by the light, inside the cloud
  c.save(); c.strokeStyle = _MK.hairLit; c.globalAlpha *= .5; c.lineWidth = 2.5; c.lineCap = 'round';
  for (const [x, y, r, a] of [[-95, -165, 14, .3], [-118, -110, 13, 1.1], [-40, -198, 13, 0], [10, -208, 12, -.3], [62, -192, 12, -.5], [97, -140, 12, -1], [-122, -55, 12, 1.6], [-98, -16, 10, 1.9], [102, -62, 10, -1.4], [-70, -178, 11, .2]]) {
    c.beginPath(); c.arc(x, y, r, a - 1.1, a + 1.1); c.stroke();
  }
  c.restore();
}
// eyes close toward a line a little below their middle, the lids meeting there: s (1 open, 0 shut) for the share q of
// the eye's round showing between them (the area of the circle between two heights)
const _MK_LID = .35, _MKarea = y => y * Math.sqrt(Math.max(0, 1 - y * y)) + Math.asin(clamp(y, -1, 1));
function _MKlids(q) {
  if (q >= 1) return 1;
  if (q <= 0) return 0;
  const share = s => (_MKarea(_MK_LID + (1 - _MK_LID) * s) - _MKarea(_MK_LID - (_MK_LID + 1) * s)) / Math.PI;
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (share(m) < q) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// the mouth's open depth for mouthOpen: under 1 the opening and its teeth shrink together, so the open inside showing
// goes with it; over 1 it opens deeper below the teeth (628 of open inside as drawn, 36 more a unit of depth)
const _MKdepth = mo => mo <= 1 ? 25 * mo : 25 + (mo - 1) * 628 / 36;
function _MKface(c, ch) {
  // the ear and its curl, then the face, and the soft shade along the hairline at the top of her forehead
  _MKf(c, [[-48, -62], [-62, -68], [-75, -67], [-84, -58], [-85, -47], [-80, -36], [-71, -29], [-58, -27], [-46, -33]], _MK.skin, .9);
  c.strokeStyle = _MK.earLine; c.lineWidth = 2.6; c.lineCap = 'round';
  thru(c, [[-76, -53], [-68, -57.5], [-60, -51], [-56, -41]], { open: true }); c.stroke();
  c.beginPath(); c.moveTo(-66, -51); c.lineTo(-63, -43); c.stroke();
  _MKf(c, [[-52, -99], [-49, -106], [-47, -117], [-40, -125], [-33, -138], [-24, -143], [-14, -145], [-6, -152], [-2, -159, 1], [6, -156], [14, -154], [22, -153], [30, -148], [37, -143], [45, -145], [54, -149, 1], [62, -146], [69, -141], [75, -129], [78, -115], [80, -100], [81, -88], [85, -77], [89, -63], [88, -50], [84, -38], [71, -20], [52, -8], [28, -3], [6, -3], [-18, -9], [-32, -18], [-46, -32], [-51, -50], [-51, -75]], _MK.skin, .9);
  c.strokeStyle = _MK.hairline; c.lineWidth = 3.5; thru(c, [[-14, -143], [-6, -150], [-2, -156], [6, -153], [20, -151], [28, -146]], { open: true }); c.stroke();
  // her cheeks
  for (const [cx, cy, r] of [[-14, -42, 15], [84, -57, 9]]) {
    const g = c.createRadialGradient(cx, cy, 2, cx, cy, r); g.addColorStop(0, _MK.blush); g.addColorStop(1, 'rgba(192,80,78,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  }
  // brows, raised
  _MKf(c, [[-25, -115], [-21, -122], [-16, -127], [-8, -131], [1, -131], [1, -127], [-8, -125], [-16, -120], [-22, -114]], _MK.brow, .8);
  _MKf(c, [[49, -127], [56, -133], [64, -135], [71, -132], [70, -129], [63, -131], [56, -129], [50, -124]], _MK.brow, .8);
  // the eyes looking up to the frame's right. eyesOpen: the share of their white showing; under 1 the lids close
  // toward a line a little below the middle as far as leaves that showing, shut the line bows into a happy closed eye;
  // over 1 the eyes are drawn that much bigger
  const q = clamp(ch.eyesOpen ?? 1, 0, 2), s = _MKlids(q), big = Math.sqrt(Math.max(1, q));
  for (const [ex, ey, rx, ry, ix, iy, ir] of [[-2, -83, 19.5, 17, 5.5, -86, 13], [64.5, -93.5, 15.5, 17, 71, -95.5, 11.5]]) {
    c.save(); c.translate(ex, ey); c.scale(big, big); c.translate(-ex, -ey);
    const y1 = ey + ry * (_MK_LID - (_MK_LID + 1) * s), y2 = ey + ry * (_MK_LID + (1 - _MK_LID) * s);
    c.save(); c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); c.clip();
    c.beginPath(); c.rect(ex - rx - 2, y1, rx * 2 + 4, y2 - y1); c.clip();
    c.fillStyle = _MK.white; c.fillRect(ex - rx - 1, ey - ry - 1, rx * 2 + 2, ry * 2 + 2);
    c.fillStyle = _MK.iris; c.beginPath(); c.arc(ix, iy, ir, 0, Math.PI * 2); c.fill();
    c.fillStyle = _MK.pupil; c.beginPath(); c.arc(ix + 1, iy + .5, ir * .45, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ix - ir * .42, iy - ir * .5, ir * .2, 0, Math.PI * 2); c.fill();
    c.restore();
    if (s < 1) {
      const yy = (y1 - ey) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - yy * yy)), bow = (1 - clamp(s / .3)) * ry * .4;
      c.strokeStyle = _MK.brow; c.lineWidth = 2.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - hw, y1); c.quadraticCurveTo(ex, y1 - 2 * bow, ex + hw, y1); c.stroke();
    }
    c.restore();
  }
  // the nose: a small rounded nub in a slightly darker skin between the lenses, its 'c'-curve round its right
  c.fillStyle = _MK.skinShade; c.beginPath(); c.ellipse(41, -67, 6, 6, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = _MK.skinDeep; c.lineWidth = 2.6; c.lineCap = 'round';
  c.beginPath(); c.arc(41.5, -67, 7.5, -2.3, 1.8); c.stroke();
  // the mouth open in a smile, its teeth along the top and the tongue in its bottom (mouthOpen: the share of its open
  // inside showing); shut, its top edge sags into a closed smile
  const mo = clamp(ch.mouthOpen ?? 1, 0, 2.5), d = _MKdepth(mo), k = Math.min(1, d / 25), cy0 = -51.5 + 9 * (1 - k);
  const L = [15, -47], R = [60, -49], top = x => { const t = (x - L[0]) / (R[0] - L[0]); return (1 - t) * (1 - t) * L[1] + 2 * (1 - t) * t * cy0 + t * t * R[1]; };
  const dep = (x, f) => [x, top(x) + f * d], b1 = dep(57, .52), b2 = dep(48, .95), b3 = dep(35, 1), b4 = dep(22, .82), b5 = dep(16, .48);
  c.beginPath(); c.moveTo(L[0], L[1]); c.quadraticCurveTo(37, cy0, R[0], R[1]);
  c.bezierCurveTo(b1[0] + 2, b1[1] - 4 * k, b1[0], b1[1], b1[0] - 2, b1[1] + 3 * k);
  c.bezierCurveTo(b2[0] + 3, b2[1] - 2 * k, b2[0], b2[1], b3[0], b3[1]);
  c.bezierCurveTo(b4[0] + 6, b4[1], b5[0] + 2, b5[1] + 3 * k, b5[0], b5[1]);
  c.quadraticCurveTo(L[0] - .5, L[1] + 6 * k, L[0], L[1]); c.closePath();
  c.fillStyle = _MK.mouth; c.fill();
  c.save(); c.clip();
  c.fillStyle = _MK.teeth;
  thru(c, [[17, top(17) - 2], [37, top(37) - 2], [57, top(57) - 2], [54, top(54) + 2.5 * k], [46, top(46) + 7.5 * k], [37, top(37) + 8 * k], [28, top(28) + 7 * k], [21, top(21) + 4 * k]], { k: .6 }); c.fill();
  c.fillStyle = _MK.tongue; c.beginPath(); c.ellipse(30, top(30) + d * 1.02, 16, 13 * k + .5, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  if (d < 6) { c.save(); c.globalAlpha *= 1 - d / 6; c.strokeStyle = _MK.mouth; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(L[0], L[1]); c.quadraticCurveTo(37, cy0, R[0], R[1]); c.stroke(); c.restore(); }
  // the glasses: two plum rings, the bridge, the arm back to her ear
  c.strokeStyle = _MK.frame; c.lineWidth = 5.5;
  c.beginPath(); c.ellipse(-4, -79.5, 32, 31, 0, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.ellipse(70, -92, 28, 30.5, 0, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(27, -83); c.quadraticCurveTo(35, -89, 43, -85); c.stroke();
  c.beginPath(); c.moveTo(-35, -73); c.lineTo(-74, -68); c.stroke();
  // the pink clip in her hair
  c.save(); c.translate(-60, -136); c.rotate(.62);
  _MKf(c, [[-19, 0, 1], [-9, -6], [5, -8], [15, -7], [20, 0], [15, 7], [5, 8], [-9, 6]], _MK.clip, .8);
  _MKf(c, [[-13, 0], [-4, -3], [8, -3.5], [13, 0], [8, 3.5], [-4, 3]], _MK.clipDeep, .8);
  c.restore();
}

function draw(c, p, ch, x) {
  // in: driven 0 → 1 as she enters and 1 → 0 as she leaves (enter and exit clips), as the other parts take it
  const inn = ch.in ?? 1;
  if (inn <= 0) return;
  const t = x.t ?? 0, idle = p.idle ?? 1, rad = d => d * Math.PI / 180, U = _MKbody(ch);
  c.save();
  c.globalAlpha *= clamp(inn * 1.4);
  // a soft shadow under her on the book
  c.save(); c.translate(8, 226); c.scale(1, .14);
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 150); g.addColorStop(0, _MK.shadow); g.addColorStop(1, 'rgba(110,92,112,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 150, 0, Math.PI * 2); c.fill(); c.restore();
  _MKlegs(c, U);
  // her body: tilted about her knees and moved; she breathes (idle), her chest and head rising a little
  c.save(); c.transform(U[0], U[1], U[2], U[3], U[4], U[5]);
  const breath = Math.sin(t * 1.9) * 1.2 * idle;
  c.translate(0, -breath * .5);
  _MKteeBody(c);
  // her head on its neck: its own tilt and move, and a slow sway of its own (idle)
  c.save(); c.translate((ch.headX ?? 0) * _MK_H, (ch.headBob ?? 0) * _MK_H - breath * .5);
  c.translate(_MK_NECK[0], _MK_NECK[1]); c.rotate(rad(ch.headTilt ?? 0) + Math.sin(t * 1.3) * .012 * idle); c.translate(-_MK_NECK[0], -_MK_NECK[1]);
  _MKhair(c);
  _MKface(c, ch);
  c.restore();
  // her arms held out, in front of her hair, and the sleeves over their tops
  const SL = _MKarmPose(_MK_ARM_L, [-168, 30], ch.handLX ?? 0, ch.handLY ?? 0, 1), SR = _MKarmPose(_MK_ARM_R, [170, 20], ch.handRX ?? 0, ch.handRY ?? 0, -1);
  _MKarm(c, SL, _MK_ARM_L_PTS, _MK_HAND_L, [[[-166, 25], [-187, 25]], [[-166, 32], [-189, 33]], [[-166, 39], [-185, 40]], [[-150, 22], [-156, 12]]]);
  _MKarm(c, SR, _MK_ARM_R_PTS, _MK_HAND_R, [[[160, 26], [180, 12]], [[162, 31], [185, 20]], [[163, 36], [186, 28]], [[152, 22], [157, 8]]]);
  _MKsleeve(c, SL, _MK_SLEEVE_L, -1);
  _MKsleeve(c, SR, _MK_SLEEVE_R, 1);
  c.restore();
  c.restore();
}
