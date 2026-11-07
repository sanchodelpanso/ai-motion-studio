// ref: picture 10 x 43–58, y 27–92
// Maya's dad standing on the treehouse deck, full body, arms down, drawn by hand from the measure "dad-stand" (plan
// picture 10): each part a whole shape through its regions' points (thru), back to front, his head built the way
// dad-sit's is (lobed hair outlined dark, beard, glasses, an open smile) but seen from the front. He takes the character
// channels (library/motions/channels.json): his body tilts about his feet and moves, his head tilts and moves on his
// neck, his eyes close by the share of their white showing (eyesOpen), his smile's open inside shows by mouthOpen, and
// each hand goes where handLX/handLY (the frame's left) and handRX/handRY put it, its arm reaching there on bones (upper
// arm and forearm, skelPose's reach, the elbow bending outward); handL/handR give each hand its shape (rest, open,
// point, fist, thumb: a thumbs-up, its thumb straight up whatever the arm does). Lengths are % of his height (600
// units); at rest he is the picture. flip: 1 mirrors him (then L is still the hand on the frame's left).
const _DT = {
  shadow: 'rgba(110,70,40,.32)',
  hair: '#3a1f13', hairLine: '#23120a', hairLit: '#57331f', beard: '#392013', brow: '#43200c',
  skin: '#9a613c', skinLit: '#a3694a', skinShade: '#7b4a2e', skinDeep: '#6a3b24', ear: '#965d37', neck: '#9b5d3d', neckShade: '#834f2f',
  frame: '#4e4447', white: '#fcf5e2', iris: '#3f2617', pupil: '#24140b', lash: '#2c1406',
  lip: '#7b4634', mouth: '#4f1d1a', teeth: '#f6f2e5',
  shirt: '#668a60', shirtLine: '#4a6b43',
  trousers: '#5d4536', trousersLine: '#4a372b', belt: '#463425', buckle: '#8d8577',
  shoe: '#45281b', shoeLit: '#5a3a2a', sole: '#331d0f',
  hand: '#a0653d', handShade: '#7f4a2b',
};
const _DTf = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _DTl = (c, pts, col, w, k = 1) => { thru(c, pts, { open: true, k }); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
// % of his height in his units, and the pivots the motion was measured about (his neck, his feet on the deck)
const _DT_H = 6, _DT_NECK = [12, -128], _DT_FEET = [12, 294];

// ---- legs: the trousers' two legs with their rolled cuffs, the shoes turned out ----
function _DTlegs(c) {
  // the left shoe pointing out to the frame's left, the right one to the right, each with its dark sole
  _DTf(c, [[-56, 256], [-10, 256, 1], [-9.3, 278], [-12, 286], [-30, 290.5], [-46.5, 295.5], [-70, 297.5], [-91.5, 296], [-97.3, 290], [-95.8, 284], [-93.7, 278], [-87.2, 272], [-69.4, 266], [-59.4, 260]], _DT.shoe, .8);
  _DTf(c, [[-9.5, 281.5], [-12, 286], [-30, 290.5], [-46.5, 295.5], [-70, 297.5], [-91.5, 296], [-97.3, 290], [-96, 288], [-88, 292.5], [-70, 293.5], [-48, 292], [-30, 287], [-11, 280]], _DT.sole, .7);
  _DTf(c, [[29, 256], [80, 256, 1], [82.2, 260], [92.3, 266], [109.4, 272], [117.3, 278], [120.9, 284], [121.6, 290], [118, 296], [95, 298.5], [68.7, 296], [50.1, 290], [34, 286], [32.9, 278], [32.9, 262]], _DT.shoe, .8);
  _DTf(c, [[50.1, 290], [68.7, 296], [95, 298.5], [118, 296], [121.6, 290], [120, 288.5], [110, 292.5], [92, 294], [66, 292], [52, 287.5]], _DT.sole, .7);
  // a soft light along each shoe's top
  c.save(); c.globalAlpha *= .7;
  _DTl(c, [[-88, 279], [-70, 270], [-50, 264]], _DT.shoeLit, 2.5);
  _DTl(c, [[62, 266], [88, 268], [106, 274]], _DT.shoeLit, 2.5);
  c.restore();
  // the trousers: both legs from the belt, apart below the crotch, each ending in its rolled cuff
  _DTf(c, [[-55, 62], [74, 61, 1], [74.4, 146], [75.1, 182], [76.5, 218], [77.2, 237, 1], [80.1, 240, 1], [80, 256, 1], [27, 257, 1], [26.5, 240, 1], [25, 218], [23.6, 200], [22.2, 182], [19.3, 164], [17.2, 146], [13.5, 112, 1], [7.6, 109, 1], [2.1, 146], [0.7, 160], [-1.4, 182], [-2.9, 200], [-4.3, 218], [-6.2, 238, 1], [-5.7, 256, 1], [-56.5, 256, 1], [-56.5, 240, 1], [-53.8, 237, 1], [-53.8, 146]], _DT.trousers, .4);
  // the cuffs' folds
  _DTl(c, [[-56.5, 240.5], [-31, 241.5], [-6, 242.5]], _DT.trousersLine, 2.4);
  _DTl(c, [[26.5, 241], [54, 240.5], [80, 240]], _DT.trousersLine, 2.4);
  // the belt and its buckle
  _DTf(c, [[-55.5, 56.5, 1], [74.5, 57.5, 1], [74, 71, 1], [-54.5, 71.5, 1]], _DT.belt, .3);
  c.save(); c.strokeStyle = _DT.buckle; c.lineWidth = 2; rr(c, 0, 58.5, 15.5, 11.5, 2); c.stroke(); c.restore();
}

// ---- the body: his neck, the shirt's torso with its collar and placket (the sleeves are on the arms) ----
const _DTNECK = [[-14, -150], [12, -156], [38, -150], [40, -128], [30, -112], [20, -100], [12.7, -92], [5, -100], [-6, -112], [-12, -128]];
const _DTSHIRT = [[-24, -126], [-32.2, -118.5], [-47.9, -112.5], [-58, -106], [-63, -96], [-64, -70], [-63, -40], [-61, -10], [-58.6, 8], [-57.9, 17], [-57.2, 26], [-55.8, 38], [-55.1, 50], [-55.1, 58, 1], [9, 60], [73.7, 58, 1], [74.4, 50], [75.1, 40], [75.8, 30], [76.5, 20], [77.2, 14], [77.9, 8], [79.5, 0], [81, -30], [82, -70], [80, -96], [74, -106], [68.7, -112.5], [54.4, -118.5], [47.5, -125], [40, -128, 1], [30, -115], [20, -104], [12.7, -95, 1], [5, -104], [-5, -116], [-12, -128, 1]];
function _DTshirt(c) {
  _DTf(c, _DTSHIRT, _DT.shirt, .7);
  const L = (pts, w = 2.6) => _DTl(c, pts, _DT.shirtLine, w);
  L([[12.7, -94], [12.2, -20], [11.7, 53]]);
  L([[-28, -118], [-19, -104], [-10, -90, 1], [-1.5, -96.5], [6.5, -103]], 2.8);
  L([[48, -118], [41.5, -104], [35, -90, 1], [26.5, -96.5], [18, -103]], 2.8);
}

// ---- the arms on bones: upper arm from the shoulder to the elbow, forearm to the wrist, and the shoulder's line on the
// torso that stays put; the sleeve's points bend at the shoulder and the elbow (skin), the cuff rides on the forearm and
// the hand on the wrist (skelAt) ----
const _DTARM = {
  L: { K: skel({ sh: { from: [-24, -124], to: [-52, -108] }, up: { from: [-60, -92], to: [-85, -8] }, fore: { parent: 'up', from: [-85, -8], to: [-100.5, 80] } }), out: -1,
    // the sleeve: its top on the shoulder, down the outer side to the cuff, back up the inner side
    top: [[-30, -120.5], [-40, -115.5], [-47.9, -112.5]],
    sleeve: [[-59.4, -106], [-67.2, -100], [-71.5, -94], [-74.4, -88], [-79.4, -76], [-84.4, -64], [-88.7, -52], [-93, -40], [-97.3, -28], [-100.8, -16], [-104.4, -4], [-107.3, 8], [-110.1, 20], [-112.3, 32], [-115.1, 44], [-117.3, 50], [-118.7, 56], [-119.5, 66, 1], [-118.5, 78, 1], [-86, 79, 1], [-82.2, 74], [-80.8, 68], [-78.7, 62], [-75.1, 50], [-70.8, 38], [-67.2, 26], [-62.9, 14], [-60.8, 8], [-59, 2], [-56, -20], [-52, -60], [-45, -95]],
    seam: [[-116.5, 65], [-100, 66.5], [-84, 68.5]],
    // the hand as drawn: the thumb out toward the frame's left, the fingers curled loosely
    hand: [[-111, 77], [-113, 82], [-114.5, 86.5], [-120, 90], [-127.3, 94], [-129.6, 98], [-132.3, 102], [-132.5, 106], [-131.6, 110], [-129, 114.5], [-125, 113], [-118.5, 113.5], [-117.3, 118], [-116.6, 122], [-115.1, 126], [-113.7, 130], [-110.8, 134], [-105.8, 138], [-101, 138.5], [-99.3, 134], [-99, 127], [-100.2, 116], [-100.6, 107, 1], [-97, 106.5], [-95.5, 110], [-94, 116], [-91, 121], [-87.5, 123], [-85.6, 119], [-85.1, 110], [-85.1, 98], [-85.8, 86], [-84.4, 77]],
    lines: [[[-111, 116], [-108, 125], [-105, 132]], [[-118, 104], [-123, 108], [-126, 111]]], dark: [[-118.5, 113.5], [-117.3, 118], [-116.6, 122], [-115.1, 126], [-113.7, 130], [-110.8, 134], [-105.8, 138], [-101, 138.5], [-99.3, 134], [-99, 127], [-100.2, 116], [-104, 110], [-112, 110.5]],
  },
  R: { K: skel({ sh: { from: [48, -124], to: [72, -110] }, up: { from: [80, -92], to: [104, -8] }, fore: { parent: 'up', from: [104, -8], to: [116.5, 81] } }), out: 1,
    top: [[52, -120], [60, -116], [68.7, -112.5]],
    sleeve: [[83, -106], [89.4, -100], [93.7, -94], [96.5, -88], [100.1, -82], [103, -76], [106.6, -64], [110.8, -52], [114.4, -40], [118, -28], [122.3, -16], [125.1, -4], [128, 8], [129.4, 20], [130.9, 32], [131.6, 44], [132.3, 56], [133, 68, 1], [133, 80, 1], [99.5, 81.5, 1], [97.3, 74], [95.1, 68], [93, 56], [90.1, 44], [87.2, 32], [84.4, 20], [80.8, 8], [79.5, 2], [77, -30], [73, -70], [64, -100]],
    seam: [[101.5, 69], [117, 68.5], [133, 68]], fold: [[79.5, -47.5], [79.5, -20], [79.5, 2.5]],
    hand: [[98.7, 78], [99.4, 82], [100.1, 86], [99.4, 90], [99.4, 94], [98, 98], [97.3, 102], [96.5, 106], [95.8, 110], [95.8, 114], [95.1, 118], [95.1, 122], [97.5, 125.5], [101.5, 122], [103.5, 114], [105.5, 109], [108.5, 107.5, 1], [111.6, 110], [113, 114], [113.7, 120], [113.7, 126], [113, 130], [111.6, 134], [110.8, 138], [111.6, 142], [115, 145], [122.3, 142], [127.3, 138], [130.2, 134], [133, 130], [134.4, 126], [135.9, 122], [137.3, 118], [138, 112], [137.3, 106], [136.6, 102], [135.2, 94], [133.7, 86], [133, 78]],
    lines: [[[121, 112], [122, 126], [120, 138]]],
  },
};
// affine matrices [a, b, c, d, e, f] (as the canvas and skelAt take them): composing, a turn about a point, a squash
// along a direction about a point
const _DTmul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const _DTrot = (a, x, y) => { const cs = Math.cos(a), sn = Math.sin(a); return [cs, sn, -sn, cs, x - cs * x + sn * y, y - sn * x - cs * y]; };
function _DTsquash(f, ux, uy, x, y) { const k = f - 1, a = 1 + k * ux * ux, b = k * ux * uy, d = 1 + k * uy * uy; return [a, b, b, d, x - a * x - b * y, y - b * x - d * y]; }
const _DTwrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// where an arm is with its hand moved (dx, dy) from where it is drawn: the upper arm turns a quarter of the way toward
// the hand, and further only as far as the forearm needs to reach it; the forearm then points at the hand, as long as
// it is (shorter when the hand comes nearer: the forearm turned toward the viewer, as a raised hand seen from the
// front is). Out of reach, the arm points straight at it. Bones as skelPose gives them, plus the hand's own frame.
function _DTreach(A, dx, dy) {
  const K = A.K, S0 = K.up.from, E0 = K.up.to, W0 = K.fore.to, l1 = K.up.len, l2 = K.fore.len, T = [W0[0] + dx, W0[1] + dy];
  const ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), a0 = ang(S0, E0), at = ang(S0, T);
  const elbow = a => [S0[0] + l1 * Math.cos(a), S0[1] + l1 * Math.sin(a)], gap = a => { const e = elbow(a); return Math.hypot(T[0] - e[0], T[1] - e[1]) - l2; };
  let a = a0 + _DTwrap(at - ang(S0, W0)) * .25;
  if (gap(a) > 1e-6) {
    const span = _DTwrap(at - a);
    if (gap(a + span) > 0) a += span;
    else { let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (gap(a + span * m) > 0) lo = m; else hi = m; } a += span * hi; }
  }
  const E = elbow(a), len = Math.hypot(T[0] - E[0], T[1] - E[1]), f = clamp(len / l2, .3, 1), fd = ang(E, T);
  const al = a - a0, be = _DTwrap(fd - ang(E0, W0) - al), u = [(W0[0] - E0[0]) / l2, (W0[1] - E0[1]) / l2];
  const up = _DTrot(al, S0[0], S0[1]), fore = _DTmul(up, _DTmul(_DTrot(be, E0[0], E0[1]), _DTsquash(f, u[0], u[1], E0[0], E0[1])));
  // the hand: turned with the forearm, a little shorter along it as the forearm comes toward the viewer
  const W = [fore[0] * W0[0] + fore[2] * W0[1] + fore[4], fore[1] * W0[0] + fore[3] * W0[1] + fore[5]];
  const hr = _DTmul(_DTrot(al + be, 0, 0), _DTsquash(lerp(.75, 1, f), u[0], u[1], 0, 0));
  const hand = [hr[0], hr[1], hr[2], hr[3], W[0] - (hr[0] * W0[0] + hr[2] * W0[1]), W[1] - (hr[1] * W0[0] + hr[3] * W0[1])];
  return { K, M: { sh: [1, 0, 0, 1, 0, 0], up, fore, hand }, f };
}
// a hand's frame on its forearm as drawn: a point (x out from the body, y down the forearm from the wrist) where it lies
function _DThandAt(A, x, y) {
  const f = A.K.fore, dx = (f.to[0] - f.from[0]) / f.len, dy = (f.to[1] - f.from[1]) / f.len, nx = A.out > 0 ? dy : -dy, ny = A.out > 0 ? -dx : dx;
  return [f.to[0] + y * dx + x * nx, f.to[1] + y * dy + x * ny];
}
// the hand's shapes in its own frame (x out from the body, y down from the wrist; the thumb on the body's side)
const _DTHANDS = {
  open: { palm: [[-15, -1], [15, -1], [17, 14], [15, 30], [-12, 30], [-16, 14]], fingers: [[-11, 28, .16, 26], [-3, 30, .05, 31], [5, 30, -.06, 30], [12.5, 28, -.18, 25]], thumb: [-15, 8, .75, 22] },
  point: { palm: [[-15, -1], [15, -1], [17, 14], [15, 30], [-13, 30], [-16, 14]], fingers: [[-9, 28, .02, 32]], curl: [[-2, 28], [5, 29], [12, 27]], thumb: [-15, 10, .35, 14] },
  fist: { palm: [[-15, -1], [15, -1], [18, 14], [17, 30], [10, 36], [-10, 36], [-17, 30], [-17, 14]], curl: [[-10, 33], [-3, 34.5], [4, 34.5], [11, 33]], thumb: [-15, 12, 1.2, 15] },
  thumb: { up: true },
};
// a finger or thumb as a rounded capsule from its base [x, y], turned a (radians from straight down, + toward out), len
function _DTdigit(at, x, y, a, len, w) {
  const dx = Math.sin(a), dy = Math.cos(a), px = dy, py = -dx, pts = [];
  for (const [u, v] of [[0, -w], [len - w * .6, -w * .9], [len, 0], [len - w * .6, w * .9], [0, w]]) pts.push(at(x + dx * u + px * v, y + dy * u + py * v));
  return pts;
}
function _DTarm(c, A, S, shape) {
  const on = pts => skin(S, pts, { soft: 14 });
  _DTf(c, on([...A.top, ...A.sleeve]), _DT.shirt, .7);
  if (A.fold) _DTl(c, on(A.fold), _DT.shirtLine, 2.4);
  c.save(); c.globalAlpha *= .75; _DTl(c, A.seam.map(q => skelAt(S, 'fore', q)), _DT.shirtLine, 2); c.restore();
  const at = (x, y) => skelAt(S, 'hand', _DThandAt(A, x, y));
  if (!shape || shape === 'rest' || !_DTHANDS[shape]) {
    _DTf(c, A.hand.map(q => skelAt(S, 'hand', q)), _DT.hand, .8);
    if (A.dark) _DTf(c, A.dark.map(q => skelAt(S, 'hand', q)), _DT.handShade, .8);
    for (const l of A.lines) _DTl(c, l.map(q => skelAt(S, 'hand', q)), _DT.handShade, 1.8);
    return;
  }
  const H = _DTHANDS[shape];
  if (H.up) {
    // the thumbs-up: a fist held upright beyond the wrist, its curled fingers' knuckles to the viewer, the thumb
    // straight up from its top on the body's side, however the forearm is turned
    const w = at(0, 0), e = at(0, 20), dl = Math.hypot(e[0] - w[0], e[1] - w[1]) || 1, ox = (e[0] - w[0]) / dl, oy = (e[1] - w[1]) / dl;
    const cx = w[0] + ox * 15, cy = w[1] + oy * 15, side = -A.out, tilt = clamp(Math.atan2(ox, -oy) * .12, -.25, .25);
    c.save(); c.translate(cx, cy); c.rotate(tilt);
    _DTf(c, [[side * 3.5, -12], [side * 3, -26], [side * 7.5, -33.5], [side * 12, -27], [side * 12.5, -12]], _DT.hand, .8);
    _DTf(c, [[-15, -14], [15, -14, 0], [17, 0], [15, 14], [8, 17], [-8, 17], [-15, 14], [-17, 0]], _DT.hand, .8);
    c.strokeStyle = _DT.handShade; c.lineWidth = 1.8; c.lineCap = 'round';
    for (const y of [-6, 1.5, 9]) { c.beginPath(); c.moveTo(-side * 15, y); c.quadraticCurveTo(-side * 4, y + 1.5, side * 5, y - .5); c.stroke(); }
    c.beginPath(); c.moveTo(side * 4, -11); c.quadraticCurveTo(side * 9, -9, side * 13, -12); c.stroke();
    c.restore();
    return;
  }
  if (H.thumb) _DTf(c, _DTdigit(at, H.thumb[0], H.thumb[1], -H.thumb[2], H.thumb[3], 4.2), _DT.hand, .8);
  for (const [x, y, a, len] of H.fingers || []) _DTf(c, _DTdigit(at, x, y, -a, len, 3.6), _DT.hand, .8);
  _DTf(c, H.palm.map(([x, y]) => at(x, y)), _DT.hand, .8);
  // the curled fingers' knuckles: short lines between them
  if (H.curl) for (let i = 0; i < H.curl.length - 1; i++) { const x0 = (H.curl[i][0] + H.curl[i + 1][0]) / 2, y0 = (H.curl[i][1] + H.curl[i + 1][1]) / 2; _DTl(c, [at(x0, y0 - 8), at(x0, y0 + 1)], _DT.handShade, 1.8); }
}

// ---- the head, from the front: hair, ears, face, beard, mouth, nose, eyes, brows, glasses ----
const _DTHAIR = [[-40, -207], [-40.5, -222], [-41.5, -232], [-42.2, -242], [-42.2, -250], [-40.5, -257], [-36, -262.5], [-32, -267.5], [-29.5, -272], [-27, -277], [-24, -281], [-19, -284.7], [-12, -285.9], [-5, -287.1, 1], [0, -291.4], [5, -295], [10, -297.1], [15, -299.3], [22, -300.2], [30, -300], [35, -297.1], [40, -293.6, 1], [45, -292.1], [52, -290.5], [60, -288.6], [65, -287.1], [68.5, -284.5], [70.8, -280], [71.5, -275], [70.8, -270], [68.7, -265.5], [68.3, -263.5, 1], [72.9, -260], [76.5, -255], [77.9, -250], [77.9, -240], [77.2, -235], [76.5, -230], [75.1, -225], [74.4, -220], [73.7, -214], [72, -205], [60, -198], [20, -203], [-30, -198]];
const _DTFACE = [[-31, -212], [-30, -229], [-27, -247], [-21, -256], [-9, -259], [5, -258], [25, -256], [45, -257], [59, -257], [65, -255], [68, -249], [68.5, -235], [69, -219], [71, -205], [71, -190], [68, -175], [62, -160], [50, -145], [30, -135], [10, -134], [-10, -140], [-25, -152], [-33, -170], [-35, -190]];
const _DTBEARD = [[-31, -213, 1], [-36.5, -214], [-36.5, -195], [-35.5, -185], [-34.3, -175], [-33.6, -165], [-32.9, -160], [-30.8, -155], [-27.9, -150], [-25, -145], [-19.3, -140], [-12.9, -135], [-4, -131.5], [10, -130], [25, -130.5], [38, -132.5], [45.8, -135], [52.9, -140], [57.9, -145], [60.8, -150], [63.6, -155], [64.4, -160], [65.1, -165], [65.8, -170], [67.2, -175], [69, -185], [70, -195], [70.5, -214], [66, -214, 1], [69, -205], [69, -193], [63, -183], [51, -180], [39, -183], [29, -185], [17, -184.5], [7, -185], [-3, -183], [-15, -180], [-25, -183], [-32, -193], [-31.5, -205]];
function _DThair(c) {
  _DTf(c, _DTHAIR, _DT.hair, .9);
  c.save(); c.strokeStyle = _DT.hairLine; c.lineWidth = 1.6; c.lineJoin = 'round'; c.stroke(); c.restore();
  c.save(); c.strokeStyle = _DT.hairLit; c.globalAlpha *= .5; c.lineWidth = 2.2; c.lineCap = 'round';
  for (const l of [[[-30, -272], [-18, -283], [-4, -286]], [[6, -290], [22, -294], [36, -291]], [[46, -286], [60, -283], [67, -276]]]) { thru(c, l, { open: true }); c.stroke(); }
  c.restore();
}
// how far down an eye's lid comes (a share of its height) to leave q of its round showing: the area under a chord
function _DTlid(q) {
  if (q >= 1) return 0;
  if (q <= 0) return 1;
  const shown = h => { const H = 2 * h; return 1 - (Math.acos(clamp(1 - H, -1, 1)) - (1 - H) * Math.sqrt(Math.max(0, 2 * H - H * H))) / Math.PI; };
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (shown(m) > q) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// an eye looking straight out, its white an oval round a big iris; eyesOpen q: under 1 the lid comes down as far as
// leaves that share of the white showing, over 1 the eye is drawn that much bigger
function _DTeye(c, e, q) {
  const shut = _DTlid(Math.min(1, q)), big = Math.sqrt(Math.max(1, q));
  c.save(); c.translate(e.x, e.y); c.scale(big, big);
  c.save(); c.beginPath(); c.ellipse(0, 0, e.rx, e.ry, 0, 0, Math.PI * 2); c.clip();
  c.fillStyle = _DT.white; c.fillRect(-e.rx - 1, -e.ry - 1, e.rx * 2 + 2, e.ry * 2 + 2);
  c.fillStyle = _DT.iris; c.beginPath(); c.arc(e.ix, e.iy, e.ir, 0, Math.PI * 2); c.fill();
  c.fillStyle = _DT.pupil; c.beginPath(); c.arc(e.ix, e.iy, e.ir * .66, 0, Math.PI * 2); c.fill();
  c.restore();
  // a thin line round the white
  c.strokeStyle = _DT.lash; c.globalAlpha *= .55; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 0, e.rx, e.ry, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha /= .55;
  const ly = -e.ry + 2 * e.ry * shut;
  if (shut > 0) {
    c.save(); c.beginPath(); c.rect(-e.rx - 3, -e.ry - 3, e.rx * 2 + 6, ly + e.ry + 3); c.clip();
    c.fillStyle = _DT.skin; c.beginPath(); c.ellipse(0, 0, e.rx + 1.6, e.ry + 1.6, 0, 0, Math.PI * 2); c.fill(); c.restore();
  }
  // the lash line over its top at rest, along the lid's edge as it comes down; shut, it bows up into a happy closed eye
  c.strokeStyle = _DT.lash; c.lineCap = 'round'; c.lineWidth = 3;
  if (shut <= 0) { c.beginPath(); c.ellipse(0, 0, e.rx, e.ry, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke(); }
  else {
    const half = e.rx * Math.sqrt(Math.max(0, 1 - Math.pow(ly / e.ry, 2))), w = Math.max(half, shut > .85 ? e.rx * .9 : 0), bow = shut > .85 ? (shut - .85) / .15 * 3.5 : 0;
    c.beginPath(); c.moveTo(-w, ly); c.quadraticCurveTo(0, ly + 1.6 - bow * 1.8, w, ly); c.stroke();
  }
  c.restore();
}
const _DTEYES = [{ x: -6.1, y: -206.8, rx: 11.8, ry: 8.9, ix: .4, iy: -.3, ir: 7.1 }, { x: 41.4, y: -206.8, rx: 11.4, ry: 8.9, ix: -.7, iy: -.3, ir: 7.1 }];
// the mouth's columns: the lips' top under the moustache, the open inside's top (the teeth's top), the teeth's lower
// edge, the inside's bottom and the lower lip's bottom as drawn; its two corners round it off
const _DTMX = [0, 5, 10, 15, 20, 25, 30, 35];
const _DTM = {
  top: [-175, -175.3, -175.5, -175.6, -175.6, -175.4, -175, -174],
  open: [-173, -173, -172.8, -172.6, -172.5, -172.2, -171.8, -171],
  teeth: [-169.5, -165.5, -162.2, -160, -159.6, -160.3, -162.5, -166],
  bot: [-167.5, -163.3, -159.9, -157.7, -157.3, -158, -160.3, -164],
  lip: [-161, -157, -155, -154, -153.8, -154.5, -156, -160],
};
// mouthOpen: the share of the open inside (the dark below the teeth) showing; the jaw opens the inside's depth by f,
// found by halving so that the area showing below the teeth is that share of the drawing's
function _DTjaw(q) {
  const M = _DTM, area = f => { let a = 0; for (let i = 0; i < _DTMX.length; i++) a += Math.max(0, M.open[i] + f * (M.bot[i] - M.open[i]) - M.teeth[i]); return a; };
  const want = area(1) * q;
  let lo = 0, hi = 3;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (area(m) > want) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
function _DTmouth(c, q) {
  const M = _DTM, f = _DTjaw(clamp(q, 0, 2.5)), n = _DTMX.length;
  const bot = M.bot.map((b, i) => M.open[i] + f * (b - M.open[i])), fl = lerp(.55, 1, Math.min(1, f));
  const lip = M.lip.map((l, i) => f > 1 ? l + bot[i] - M.bot[i] : M.top[i] + (l - M.top[i]) * fl);
  const shape = (L, R, upper, lower) => { const pts = [L]; for (let i = 0; i < n; i++) pts.push([_DTMX[i], upper[i]]); pts.push(R); for (let i = n - 1; i >= 0; i--) pts.push([_DTMX[i], lower[i]]); return pts; };
  _DTf(c, shape([-4.5, -171], [39.7, -170], M.top, lip), _DT.lip, .9);
  thru(c, shape([-2, -171.5], [37.5, -170.5], M.open, bot), { k: .9 }); c.fillStyle = _DT.mouth; c.fill();
  c.save(); c.clip();
  _DTf(c, shape([-2.5, -172], [38, -171], M.open.map(o => o - 2), M.teeth), _DT.teeth, .9);
  c.restore();
}
function _DThead(c, ch) {
  _DThair(c);
  // the ears, each side of his face
  _DTf(c, [[-36, -212.5], [-45.8, -210.5], [-49.3, -205], [-50.8, -200], [-50.1, -195], [-48.6, -190], [-46.5, -185], [-42.9, -180], [-36, -178.5]], _DT.ear, .9);
  _DTf(c, [[71, -212.5], [77, -211], [81.5, -205], [83.7, -200], [83.7, -195], [82.2, -190], [80.1, -185], [75.1, -180], [69, -178.5]], _DT.ear, .9);
  _DTl(c, [[-42, -206], [-46, -199], [-44.5, -191], [-41, -186]], _DT.skinShade, 2);
  _DTl(c, [[76.5, -206], [80, -199], [78.5, -191], [75, -186]], _DT.skinShade, 2);
  _DTf(c, _DTFACE, _DT.skin, .9);
  _DTf(c, _DTBEARD, _DT.beard, .9);
  _DTmouth(c, ch.mouthOpen ?? 1);
  // the nose: lit down its middle, its sides and the curve under its tip in shade
  _DTf(c, [[14.5, -212], [14, -200], [12.5, -191], [13.5, -186.5], [17, -184.5], [21, -184], [25, -184.5], [28, -186.5], [29, -191], [27.5, -200], [27, -212]], _DT.skinLit, .9);
  c.save(); c.globalAlpha *= .7; _DTl(c, [[14.5, -209], [13.5, -199], [12.8, -191]], _DT.skinShade, 1.8); _DTl(c, [[27, -209], [28, -199], [28.8, -191]], _DT.skinShade, 1.8); c.restore();
  _DTl(c, [[12, -190], [14.5, -186], [21, -184], [27.5, -186], [30, -190]], _DT.skinDeep, 2.4);
  const q = clamp(ch.eyesOpen ?? 1, 0, 1.6);
  for (const e of _DTEYES) _DTeye(c, e, q);
  _DTf(c, [[-19.3, -230.7], [-14, -236], [-7.1, -238.6], [2.9, -238.6], [6.4, -234.3], [2.9, -233.4], [-7.1, -233.6], [-14, -231.5], [-18.6, -228.4]], _DT.brow, .8);
  _DTf(c, [[32.1, -235], [40, -237.9], [50, -237.1], [55, -233.5], [57.1, -229.3], [55.7, -227.9], [48.6, -232.1], [40, -232.9], [32.9, -232.9]], _DT.brow, .8);
  // the glasses: two rounded rectangles, the bridge, an arm back to each ear
  c.save(); c.strokeStyle = _DT.frame; c.lineWidth = 3.6; c.lineJoin = 'round'; c.lineCap = 'round';
  rr(c, -26.8, -221.8, 37.1, 30, 7.5); c.stroke();
  rr(c, 24.7, -221.8, 38.5, 30, 7.5); c.stroke();
  c.beginPath(); c.moveTo(10.3, -214.5); c.quadraticCurveTo(17.5, -216.3, 24.7, -214.5); c.stroke();
  c.lineWidth = 3.2; c.beginPath(); c.moveTo(-26.8, -216.5); c.lineTo(-36, -215.5); c.moveTo(63.2, -216.5); c.lineTo(71.5, -215.5); c.stroke();
  c.restore();
}

function draw(c, p, ch, x) {
  const t = x.t ?? 0, idle = p.idle ?? 1, rad = d => d * Math.PI / 180, flip = (p.flip ?? 0) >= .5, m = flip ? -1 : 1;
  c.save();
  // a soft shadow under his feet on the deck
  c.save(); c.translate(12 * m, 292); c.scale(1, .16);
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 130); g.addColorStop(0, _DT.shadow); g.addColorStop(1, 'rgba(110,70,40,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 130, 0, Math.PI * 2); c.fill(); c.restore();
  // his body: its move and its tilt about his feet, on screen; then the drawing, mirrored when flipped
  c.translate((ch.bodyX ?? 0) * _DT_H, (ch.bodyBob ?? 0) * _DT_H);
  c.translate(_DT_FEET[0] * m, _DT_FEET[1]); c.rotate(rad(ch.bodyTilt ?? 0)); c.translate(-_DT_FEET[0] * m, -_DT_FEET[1]);
  if (flip) c.scale(-1, 1);
  const breath = Math.sin(t * 1.9) * 1.1 * idle;
  _DTlegs(c);
  // his arms: each hand where its channels put it (L is the hand on the frame's left, the drawing's right when
  // flipped); its arm reaches there on bones
  const hand = (A, hx, hy) => _DTreach(A, hx * _DT_H * m, hy * _DT_H);
  const left = flip ? _DTARM.R : _DTARM.L, right = flip ? _DTARM.L : _DTARM.R;
  const SL = hand(left, ch.handLX ?? 0, ch.handLY ?? 0), SR = hand(right, ch.handRX ?? 0, ch.handRY ?? 0);
  // his head on its neck: its own tilt and move (mirrored with him), and a slow sway of its own (idle)
  const hx = (ch.headX ?? 0) * _DT_H * m, hy = (ch.headBob ?? 0) * _DT_H - breath, tilt = (rad(ch.headTilt ?? 0) + Math.sin(t * 1.3) * .012 * idle) * m;
  const head = () => { c.translate(hx, hy); c.translate(_DT_NECK[0], _DT_NECK[1]); c.rotate(tilt); c.translate(-_DT_NECK[0], -_DT_NECK[1]); };
  c.save(); c.translate(0, -breath * .5);
  _DTf(c, _DTNECK, _DT.neck, .7);
  c.save(); thru(c, _DTNECK, { k: .7 }); c.clip(); c.translate(0, breath * .5); head();
  _DTf(c, [[-20, -160], [44, -160], [42, -124], [32, -119], [20, -117.5], [8, -118], [-4, -121], [-14, -126]], _DT.neckShade, .8);
  c.restore();
  _DTshirt(c);
  _DTarm(c, left, SL, p.handL);
  _DTarm(c, right, SR, p.handR);
  c.restore();
  c.save(); head(); _DThead(c, ch); c.restore();
  c.restore();
}
