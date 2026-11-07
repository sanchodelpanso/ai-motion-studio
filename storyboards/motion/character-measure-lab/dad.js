// Maya's dad, one character in his poses (p.pose): sitting with a book and standing, each drawn by hand from a measure
// of a frame of the reference video. Each pose's code is kept whole below; draw() picks the pose; the channels are
// the character contract's on both, so the character moves play on either.

// ---- pose sit (was dad-sit.js) ----
// ref: picture 9 x 8–54, y 10–98
// Maya's dad sitting cross-legged on the rug with a big open book in his lap, drawn by hand from the measure "dad-sit"
// (plan picture 9): each part a whole shape through its regions' points (thru), back to front. He takes the character
// channels (library/motions/channels.json): his body tilts about his seat on the rug and moves, his head tilts and moves
// on his neck, his eyes close by the share of their white showing (eyesOpen) and his smile's open inside shows by
// mouthOpen; lengths are % of his height (600 units), and at rest he is the picture. page turns a page of the book over
// from right to left.
const _DS = {
  shadow: 'rgba(150,120,190,.42)',
  hair: '#3a1f13', hairLine: '#23120a', hairLit: '#5a3522', beard: '#392013', brow: '#43200c',
  skin: '#9a613c', skinLit: '#a3694a', ear: '#a1673f', skinShade: '#7a4a30', skinDeep: '#6a3d27', neck: '#9a6341', neckShade: '#7d4a32',
  frame: '#4e4447', hinge: '#343a3e', white: '#fcf8f1', iris: '#4a2614', pupil: '#341809', lash: '#2c1406',
  lip: '#84503f', mouth: '#4f1c1a', tongue: '#ad5d58', teeth: '#f8f4e8',
  shirt: '#668a60', shirtLine: '#4a6b43',
  trousers: '#553d31', crease: '#45342a', belt: '#443527', loop: '#867666',
  shoe: '#5a3f31', lace: '#d5ccc2', sole: '#cdc5b6', gap: '#33251e',
  hand: '#a0643d', handShade: '#80492b',
  cover: '#3c6f65', coverLit: '#5a8a7d', coverR: '#5e917f', coverRDeep: '#4b7d6e', spine: '#2f4640',
  page: '#ebe1cc', pageBack: '#ddd2bb', block: '#e2d7c2', pageLine: 'rgba(118,106,90,.5)',
};
const _DSf = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _DSl = (c, pts, col, w, k = 1) => { thru(c, pts, { open: true, k }); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
// % of his height in his units, and the pivots the motion was measured about (his neck, his seat on the rug)
const _DS_H = 6, _DS_NECK = [-52, -100], _DS_SEAT = [-40, 262];

// ---- legs: the back shoe, the crossed trousers, the front shoe and its cuff ----
// the frame's left shoe is his right foot, tucked under his left knee and half behind his front shin: its white sole
// faces the frame's left, laces across its top
const _DSSHOE_L = [[-146.5, 232], [-153.5, 240.8], [-158, 256], [-157, 273.5], [-150.4, 288.8], [-140.8, 296.5], [-133, 298.5], [-119.6, 297.7], [-104, 290.8], [-85, 281], [-69.6, 273.5], [-58, 265.8], [-48, 260], [-56, 246], [-80, 238], [-110, 231], [-135, 227]];
const _DSSOLE_L = [[-146.5, 232, 1], [-153.5, 240.8], [-158, 256], [-157, 273.5], [-150.4, 288.8], [-140.8, 296.5], [-133, 298.5, 1], [-131, 294.6], [-138.8, 285], [-142.7, 267.7], [-140.8, 250.4], [-137, 237], [-135, 231, 1]];
// both legs' trousers as one shape: the left thigh out to its knee, the front shin folding back to the cuff in the
// middle, the right thigh out to its knee (its top edge runs under the belt, the hands and the book)
const _DSLEGS = [[-157, 123], [-175, 120.3], [-187, 120.3], [-200, 123.3], [-210, 128.3], [-218.3, 138.3], [-225, 148.3], [-228, 160], [-227, 172], [-223, 183], [-216, 194], [-203, 204], [-186, 214], [-166, 223], [-146, 231.5], [-125, 236.5], [-104, 241.5], [-84, 247.5], [-62, 256.5], [-40, 264.5], [-20, 271.5, 1], [10, 273.5, 1], [15, 262], [20, 244], [24, 222], [30, 214], [50, 214.5], [85, 221], [100, 217], [118, 211], [138, 203], [155, 192], [166, 178], [171, 160], [170, 145], [163, 129], [150, 119], [100, 122], [40, 126], [-40, 128], [-100, 122]];
// the frame's right shoe is his left foot, coming out of the cuff under his right knee: its white sole faces the
// frame's right, the far sole's edge catches the light along its top
const _DSSHOE_R = [[31, 268, 1], [23, 257], [22, 244], [25, 236], [33, 229, 1], [34, 215.8], [49.6, 213.8], [68.8, 215.8], [88, 219.6], [103.5, 225.4], [117, 233], [128.5, 242.7], [135, 256], [136, 267.7], [132.3, 279], [124.6, 287.7], [113, 292], [99.6, 290.8], [80.4, 285], [57.3, 279], [40, 275.5]];
const _DSSOLE_R = [[121, 236, 1], [128.5, 242.7], [135, 256], [136, 267.7], [132.3, 279], [124.6, 287.7], [117, 291, 1], [123, 283], [127.5, 271.5], [127.5, 256], [124, 245]];
function _DSlegs(c) {
  _DSf(c, _DSSHOE_L, _DS.shoe, .9);
  _DSf(c, _DSSOLE_L, _DS.sole, .9);
  for (const l of [[[-103, 238], [-99.5, 254], [-96.5, 269]], [[-94.5, 241], [-90.5, 255], [-87, 268.5]], [[-85, 245], [-81, 256.5], [-77.3, 266.5]], [[-75.5, 248.5], [-71.5, 256.5], [-67.7, 263]]]) _DSl(c, l, _DS.lace, 3.6);
  _DSf(c, _DSLEGS, _DS.trousers, .8);
  // the creases where the front shin crosses over the right thigh, and the shin's lower edge over the shoe
  _DSl(c, [[-150, 133], [-110, 153], [-60, 176], [-20, 195], [0, 201], [23, 205]], _DS.crease, 3);
  _DSl(c, [[72, 145], [25, 167], [-22, 190]], _DS.crease, 3);
  // the cuff's fold, slanting down to the left
  _DSl(c, [[0, 207], [-6, 230], [-12, 248], [-18.5, 263]], _DS.crease, 2.8);
  // the front shoe coming out of the cuff, and the dark inside of the cuff between them
  _DSf(c, _DSSHOE_R, _DS.shoe, .9);
  _DSf(c, _DSSOLE_R, _DS.sole, .9);
  _DSf(c, [[42, 215], [60, 213.5], [78, 215.5], [93, 220.5], [90, 223], [75, 219.5], [58, 218], [44, 218.5]], _DS.sole, .8);
  for (const l of [[[36, 233], [39.5, 251], [37.5, 269]], [[47.5, 233], [51.5, 252], [49.5, 271]], [[59, 235], [63.5, 253], [62, 271]], [[71, 237], [76, 252], [75, 267]]]) _DSl(c, l, _DS.lace, 3.4);
  _DSf(c, [[24, 221, 1], [34, 230, 1], [25, 236], [22, 244], [23, 257], [32, 268, 1], [26, 271], [10, 266, 1], [15, 255], [20, 243]], _DS.gap, .6);
  // the belt under the shirt's hem, its loops
  _DSf(c, [[-157, 126], [-140, 129.5], [-100, 135.5], [-60, 137.5], [-30, 137.5], [0, 139.5], [0, 151], [-30, 151.5], [-60, 151], [-100, 148.5], [-140, 139.5], [-157, 134]], _DS.belt, .5);
  _DSl(c, [[-77.5, 137], [-77.5, 150.5]], _DS.loop, 2);
  _DSl(c, [[-62.5, 138], [-62.5, 151.5]], _DS.loop, 2);
}

// ---- the body: his neck, the green shirt with its sleeves, collar and seams ----
const _DSNECK = [[-80, -142], [-50, -150], [-27, -142], [-23, -112], [-26, -88], [-40, -70], [-53, -56], [-64, -66], [-76, -86], [-82, -112]];
const _DSSHIRT = [[-103, -98], [-112, -90.5], [-125, -86], [-140, -82], [-154, -77], [-165, -70], [-172, -62], [-177, -52], [-180, -40], [-183, -26], [-185, -10], [-186, 5], [-187.5, 20], [-189, 40], [-190, 60], [-190.5, 80], [-190, 92], [-188.3, 100], [-181.7, 106.7], [-175, 110.8], [-165, 115], [-159, 117.5], [-157.5, 123, 1], [-140, 127], [-125, 129], [-100, 132], [-87.5, 133], [-65, 136.5], [-50, 139], [-30, 139], [0, 138], [40, 126], [90, 112], [130, 113], [165, 112], [173, 96], [150, 81], [125, 68], [111, 64], [86, 58], [73, 53], [66, 42], [57, 21], [50, -8], [43, -36], [32, -58], [14, -76], [-1, -86], [-10.7, -91], [-18, -96], [-30, -86, 1], [-45, -68], [-53, -59, 1], [-62, -69], [-75, -88], [-85, -106, 1], [-95, -104]];
function _DSshirt(c) {
  _DSf(c, _DSSHIRT, _DS.shirt, .7);
  const L = (pts, w = 2.8) => _DSl(c, pts, _DS.shirtLine, w);
  L([[-53, -57], [-56, 0], [-59, 40], [-62, 78]]);
  L([[-118, -6], [-121, 25], [-127, 60]]);
  L([[-145, 55], [-105, 66], [-62, 78]]);
  L([[-72, 80], [-79, 92], [-81, 106], [-78, 120], [-68, 129]]);
  L([[-152, 117], [-110, 123.5], [-70, 128]], 2.4);
  L([[21, -8], [16, 30], [11, 64]]);
  L([[-102, -97], [-93, -73], [-84, -50, 1], [-71, -59], [-58, -68]], 3);
  L([[-10.5, -89], [-18, -68], [-26, -48, 1], [-36, -57], [-46, -65]], 3);
}

// ---- the book: his far hand under it, the covers and pages, the page turning, his near hand gripping its edge ----
// the page: its gutter (far end g0, near end g1), its outer edge lying on the right half (r), on the left half (l), and
// standing up between them (u, from the gutter) as seen; a point s along the gutter (0 far, 1 near), t across it (0 at
// the gutter, 1 at the edge), with the page turned ph over (0 lying on the right, π on the left)
const _DSPG = { g0: [88, 84], g1: [129, 117], r0: [210, 54], r1: [225, 64], l0: [24, 77.5], l1: [-15, 92.8], u0: [-6, -78], u1: [-4, -92] };
function _DSpageAt(s, t, ph) {
  const P = _DSPG, gx = lerp(P.g0[0], P.g1[0], s), gy = lerp(P.g0[1], P.g1[1], s);
  const R = [lerp(P.r0[0] - P.g0[0], P.r1[0] - P.g1[0], s), lerp(P.r0[1] - P.g0[1], P.r1[1] - P.g1[1], s)];
  const Lf = [lerp(P.l0[0] - P.g0[0], P.l1[0] - P.g1[0], s), lerp(P.l0[1] - P.g0[1], P.l1[1] - P.g1[1], s)];
  const U = [lerp(P.u0[0], P.u1[0], s), lerp(P.u0[1], P.u1[1], s)];
  // the edge swings on an ellipse through R, U and L (a turn about the gutter, seen); nearer the gutter it lags a little
  const f = ph + .35 * Math.sin(ph) * (t - 1), cs = Math.cos(f), sn = Math.sin(f);
  const dx = (R[0] + Lf[0]) / 2 + (R[0] - Lf[0]) / 2 * cs + (U[0] - (R[0] + Lf[0]) / 2) * sn;
  const dy = (R[1] + Lf[1]) / 2 + (R[1] - Lf[1]) / 2 * cs + (U[1] - (R[1] + Lf[1]) / 2) * sn;
  // lying on the right its far edge bows up (as drawn); lifted it flattens
  const bow = -14 * (1 - s) * Math.sin(Math.PI * Math.pow(t, .7)) * Math.max(0, Math.cos(ph));
  return [gx + dx * t, gy + dy * t + bow];
}
// the page's outline at ph: gutter, near side, outer edge, far side
function _DSpagePath(c, ph) {
  const pts = [];
  for (let i = 0; i <= 4; i++) pts.push([..._DSpageAt(1, i / 4, ph), i === 0 || i === 4 ? 1 : 0]);
  for (let i = 1; i <= 4; i++) pts.push([..._DSpageAt(1 - i / 4, 1, ph), i === 4 ? 1 : 0]);
  for (let i = 1; i < 4; i++) pts.push(_DSpageAt(0, 1 - i / 4, ph));
  pts.push([..._DSpageAt(0, 0, ph), 1]);
  thru(c, pts, { k: .8 });
}
// a page's lines of print, running across it from the gutter to its edge, drawn where it lies at ph
function _DSprint(c, ph, a) {
  c.save(); c.globalAlpha *= a; c.strokeStyle = _DS.pageLine; c.lineWidth = 1.25; c.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const sl = .07 + i * .095, t0 = .05 + hash(i, 3) * .08, t1 = .95 - hash(i, 7) * .2;
    const pts = []; for (let j = 0; j <= 5; j++) pts.push(_DSpageAt(sl, lerp(t0, t1, j / 5), ph));
    thru(c, pts, { open: true }); c.stroke();
  }
  c.restore();
}
function _DSbook(c, page) {
  // his far hand under the right half, three fingertips showing below its cover
  _DSf(c, [[146, 97], [160, 91], [178, 90], [189, 94], [186, 101], [181, 105], [177, 108], [170, 110.5], [164, 113.5], [156, 114.5], [149, 110]], _DS.hand, .8);
  _DSl(c, [[163, 108.5], [168, 104]], _DS.handShade, 1.8);
  _DSl(c, [[173, 104.5], [178, 100]], _DS.handShade, 1.8);
  // the left cover, seen from below, and its lit edge
  _DSf(c, [[-16, 92], [24, 90], [60, 99], [104, 113], [126, 118], [142, 121], [156, 116], [158, 121], [136, 125.5], [102, 134], [60, 142.5], [30, 139], [8, 128], [-8, 108]], _DS.cover, .6);
  _DSf(c, [[-15, 93, 1], [23, 90], [70, 103], [124, 118.5, 1], [104, 118.5], [60, 106], [23, 96], [-6, 99.5]], _DS.coverLit, .6);
  // the left half's pages, seen along their edges (the page laid onto the left half), the edges' lines running in to
  // the spine
  _DSpagePath(c, Math.PI); c.fillStyle = _DS.block; c.fill();
  c.save(); c.strokeStyle = _DS.pageLine; c.lineWidth = 1.4; c.lineCap = 'round';
  for (const l of [[[24, 81.5], [68, 88], [105, 99], [121, 109]], [[16, 85.5], [66, 93.5], [104, 104.5], [118, 111.5]], [[6, 89], [58, 97.5], [100, 108], [114, 113.5]], [[30, 98.5], [70, 104.5], [102, 112]]]) { thru(c, l, { open: true }); c.stroke(); }
  c.restore();
  // the right half's open page with its print
  _DSpagePath(c, 0); c.fillStyle = _DS.page; c.fill();
  _DSprint(c, 0, 1);
  _DSf(c, [[130, 114.5, 1], [221, 61], [226.5, 62.5, 1], [138.5, 118, 1]], _DS.block, .5);
  // the right cover's edge along it, and the spine's end between the halves
  _DSf(c, [[138, 117, 1], [226, 62.5], [231, 65], [230, 70], [143, 124.5, 1]], _DS.coverR, .6);
  _DSf(c, [[142, 121.5, 1], [229, 68], [230, 70], [143, 124.5, 1]], _DS.coverRDeep, .6);
  c.save(); c.translate(132, 120); c.rotate(-.12); c.fillStyle = _DS.spine; c.beginPath(); c.ellipse(0, 0, 10.5, 4.2, 0, 0, Math.PI * 2); c.fill(); c.restore();
  // page: a page lifting off the right half, standing up over the gutter, and laid onto the left half
  const q = clamp(page ?? 0);
  if (q > 0 && q < 1) {
    const ph = Math.PI * eio(q), a = q > .92 ? (1 - q) / .08 : 1;
    // which face shows: its front while it leans right, its back once it is over
    const A = _DSpageAt(0, .5, ph), B = _DSpageAt(1, .5, ph), C = _DSpageAt(.5, 0, ph), D = _DSpageAt(.5, 1, ph);
    const front = (B[0] - A[0]) * (D[1] - C[1]) - (B[1] - A[1]) * (D[0] - C[0]) < 0;
    c.save(); c.globalAlpha *= a;
    _DSpagePath(c, ph);
    const g = c.createLinearGradient(C[0], C[1], D[0], D[1]);
    g.addColorStop(0, front ? _DS.pageBack : _DS.block); g.addColorStop(1, front ? _DS.page : _DS.pageBack);
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(150,135,112,.6)'; c.lineWidth = 1.2; c.stroke();
    c.restore();
    if (front) _DSprint(c, ph, a);
  }
  // his near hand gripping the left edge: the thumb over the pages, the fingers in front of the cover, the book's
  // corner showing between them
  _DSf(c, [[-62, 92], [-59.5, 84.5], [-53, 79], [-43, 76], [-30, 75], [-18, 75], [0, 75], [8, 75.5], [13.6, 77], [14.5, 80], [8, 84], [-4.5, 88.6], [-12, 91], [-16.5, 94, 1], [-11, 100], [5, 104], [20, 107], [32, 110], [37, 114], [38.6, 122.7], [34, 130], [24, 135], [13.6, 138.6], [0, 140.5], [-9, 141], [-25, 139], [-41, 134], [-52, 128], [-59, 120.5], [-61.5, 110], [-61.5, 98]], _DS.hand, .8);
  c.save(); c.strokeStyle = _DS.handShade; c.lineWidth = 2.2; c.lineCap = 'round';
  for (const l of [[[-9, 112], [15, 112], [30, 113], [37, 116]], [[-12, 121], [12, 121], [30, 122.5], [35.5, 125.5]], [[-9, 129.5], [10, 130], [26, 131.5], [32, 134]]]) { thru(c, l, { open: true }); c.stroke(); }
  c.restore();
}

// ---- the head: hair, ears, face, beard, mouth, nose, eyes, brows, glasses ----
const _DSHAIR = [[-101, -198], [-101.5, -215], [-100.5, -233], [-99.7, -249], [-98.3, -256.7], [-95, -261.7], [-89, -264.8], [-81.5, -266.5, 1], [-84, -273], [-82, -280.5], [-77, -286.5], [-69, -290], [-60, -290.5], [-51, -288, 1], [-45, -292.2], [-38.3, -295.8], [-30, -298.3], [-20, -299.2], [-10, -298.3], [-1.7, -295.8], [6.7, -291], [11.5, -284.8, 1], [21.7, -283.5], [31.7, -280], [38.3, -275.8], [42.5, -270], [43.3, -263.3], [41.7, -256.7], [37.5, -250.8], [35, -247.5, 1], [36.7, -243.3], [39.2, -236.7], [40, -228.3], [38, -214], [35.5, -202], [32, -190], [10, -180], [-40, -178], [-90, -185]];
const _DSFACE = [[-86, -204], [-84, -218.6], [-81, -233], [-76.5, -240.5], [-71.7, -246], [-66.7, -250.5], [-60, -254.2], [-50, -255], [-38.3, -252.5], [-23.3, -248.3], [-10, -245], [3.3, -242.5], [16.7, -240.8], [26.7, -239.2], [31.7, -236.7], [33, -231.7], [31, -223], [29.4, -205], [27, -185], [25, -170], [23, -158], [21.5, -148], [18, -128], [6, -110], [-12, -100], [-35, -97], [-60, -100], [-80, -112], [-90, -130], [-93, -160], [-92, -185], [-90, -200]];
const _DSBEARD = [[-88, -212], [-95, -205], [-95.5, -190], [-94.5, -168], [-92.5, -146], [-90, -128], [-85, -116], [-77, -107], [-66, -100.5], [-52, -96], [-36, -93.6], [-23, -93.6], [-11, -96], [0, -101.6], [9, -109.5], [14.8, -118.6], [18, -130], [20.5, -141], [22, -152, 1], [18.3, -149.4], [14.4, -145], [11, -144, 1], [6.7, -148.5], [0, -151], [-7, -152.5], [-15.6, -153.5], [-23, -153.5], [-29, -156], [-37, -158.5], [-46, -159], [-55, -156], [-62.4, -152.4], [-70, -153.5], [-77.6, -163], [-83, -181], [-84, -202, 1]];
function _DShair(c) {
  _DSf(c, _DSHAIR, _DS.hair, .9);
  // its edge in a darker line, so its lobes read
  c.save(); c.strokeStyle = _DS.hairLine; c.lineWidth = 1.8; c.lineJoin = 'round'; c.stroke(); c.restore();
  // a few strands catching the light across its top
  c.save(); c.strokeStyle = _DS.hairLit; c.globalAlpha *= .55; c.lineWidth = 2.6; c.lineCap = 'round';
  for (const l of [[[-80, -270], [-62, -282], [-40, -288]], [[-30, -290], [-8, -289], [12, -280]], [[18, -275], [32, -270], [38, -262]], [[-92, -250], [-88, -238]]]) { thru(c, l, { open: true }); c.stroke(); }
  c.restore();
}
// how far down an eye's lid comes (a share of its height) to leave q of its round showing: the area under a chord
function _DSlid(q) {
  if (q >= 1) return 0;
  if (q <= 0) return 1;
  const shown = h => { const H = 2 * h; return 1 - (Math.acos(clamp(1 - H, -1, 1)) - (1 - H) * Math.sqrt(Math.max(0, 2 * H - H * H))) / Math.PI; };
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (shown(m) > q) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// an eye looking down toward Maya, its white an oval with the iris low in it; eyesOpen q: under 1 the lid comes down
// as far as leaves that share of the white showing, over 1 the eye is drawn that much bigger
function _DSeye(c, e, q) {
  const shut = _DSlid(Math.min(1, q)), big = Math.sqrt(Math.max(1, q));
  c.save(); c.translate(e.x, e.y); c.scale(big, big);
  c.save(); c.beginPath(); c.ellipse(0, 0, e.rx, e.ry, 0, 0, Math.PI * 2); c.clip();
  c.fillStyle = _DS.white; c.fillRect(-e.rx - 1, -e.ry - 1, e.rx * 2 + 2, e.ry * 2 + 2);
  c.fillStyle = _DS.iris; c.beginPath(); c.arc(e.ix, e.iy, e.ir, 0, Math.PI * 2); c.fill();
  c.fillStyle = _DS.pupil; c.beginPath(); c.arc(e.ix + .5, e.iy + .5, e.ir * .45, 0, Math.PI * 2); c.fill();
  c.restore();
  // the lid: skin over the eye down to ly, a little past its outline so no rim of white shows round it
  const ly = -e.ry + 2 * e.ry * shut;
  if (shut > 0) {
    c.save(); c.beginPath(); c.rect(-e.rx - 3, -e.ry - 3, e.rx * 2 + 6, ly + e.ry + 3); c.clip();
    c.fillStyle = _DS.skin; c.beginPath(); c.ellipse(0, 0, e.rx + 1.2, e.ry + 1.2, 0, 0, Math.PI * 2); c.fill(); c.restore();
  }
  // the lash line: along the eye's top at rest, along the lid's edge as it comes down; shut, it bows up into a happy
  // closed eye
  c.strokeStyle = _DS.lash; c.lineCap = 'round'; c.lineWidth = 3.3;
  if (shut <= 0) { c.beginPath(); c.ellipse(0, 0, e.rx, e.ry, 0, Math.PI * .97, Math.PI * 1.97); c.stroke(); }
  else {
    const half = e.rx * Math.sqrt(Math.max(0, 1 - Math.pow(ly / e.ry, 2))), w = Math.max(half, shut > .85 ? e.rx * .9 : 0), bow = shut > .85 ? (shut - .85) / .15 * 4 : 0;
    c.beginPath(); c.moveTo(-w, ly); c.quadraticCurveTo(0, ly + 2 - bow * 1.8, w, ly); c.stroke();
  }
  c.restore();
}
const _DSEYES = [{ x: -47, y: -191, rx: 12, ry: 10, ix: 4, iy: 5, ir: 7.2 }, { x: 5, y: -182.8, rx: 10.5, ry: 9.3, ix: 3.5, iy: 2.3, ir: 6.5 }];
// the mouth's columns: the lips' top under the moustache, the open inside's top (the teeth's top), the teeth's lower
// edge, the inside's bottom and the lower lip's bottom as drawn; its two corners round it off
const _DSMX = [-50, -46, -42, -36, -30, -24, -18, -12, -6];
const _DSM = {
  top: [-149.6, -149, -148, -146.2, -144.6, -143.2, -142.6, -142.2, -142],
  open: [-146.5, -148, -146.6, -144.3, -142.3, -141, -140.1, -140, -140.4],
  teeth: [-146, -146, -143.6, -140.3, -137.5, -136.5, -136, -136.6, -138.6],
  bot: [-142.5, -130.5, -127.6, -125.4, -125, -125.8, -127.3, -130.6, -136.5],
  lip: [-131, -125, -122.5, -120.4, -120.1, -120.4, -121.7, -124.3, -129.4],
};
const _DSMDX = [4, 4, 5, 6, 6, 6, 6, 6, 5];
// mouthOpen: the share of the open inside (below the teeth: dark and tongue) showing; the jaw opens the inside's
// depth by f, found by halving so that the area showing below the teeth is that share of the drawing's
function _DSjaw(q) {
  const M = _DSM, area = f => { let a = 0; for (let i = 0; i < _DSMX.length; i++) a += _DSMDX[i] * Math.max(0, M.open[i] + f * (M.bot[i] - M.open[i]) - M.teeth[i]); return a; };
  const want = area(1) * q;
  let lo = 0, hi = 2.2;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (area(m) > want) hi = m; else lo = m; }
  return (lo + hi) / 2;
}
function _DSmouth(c, q) {
  const M = _DSM, f = _DSjaw(clamp(q, 0, 1.8)), n = _DSMX.length;
  // the lower lip: closing, it comes up with the inside's bottom, keeping about its thickness; opening wider it goes
  // down with it
  const bot = M.bot.map((b, i) => M.open[i] + f * (b - M.open[i])), fl = lerp(.35, 1, Math.min(1, f));
  const lip = M.lip.map((l, i) => f > 1 ? l + bot[i] - M.bot[i] : M.top[i] + (l - M.top[i]) * fl);
  // a closed outline from its left corner along the upper edge to its right corner and back along the lower edge
  const shape = (L, R, upper, lower) => { const pts = [L]; for (let i = 0; i < n; i++) pts.push([_DSMX[i], upper[i]]); pts.push(R); for (let i = n - 1; i >= 0; i--) pts.push([_DSMX[i], lower[i]]); return pts; };
  const dl = (bot[0] - M.bot[0]) * .3;
  _DSf(c, shape([-54.5, -145 + dl], [-1.5, -140.3, 1], M.top, lip), _DS.lip, .9);
  thru(c, shape([-50.6, -144.5 + dl * .5], [-4, -140, 1], M.open, bot), { k: .9 }); c.fillStyle = _DS.mouth; c.fill();
  c.save(); c.clip();
  // the tongue low on its left, and the teeth along its top
  const ty = bot[3] - 3.5;
  c.fillStyle = _DS.tongue; c.beginPath(); c.ellipse(-37, ty, 9.5, 5.5 * Math.min(1, f + .15), -.08, 0, Math.PI * 2); c.fill();
  _DSf(c, shape([-51, -146], [-3, -141, 1], M.open.map(o => o - 2), M.teeth), _DS.teeth, .9);
  c.restore();
}
function _DShead(c, ch) {
  _DShair(c);
  // the far ear, behind his cheek, and the near ear
  _DSf(c, [[26, -191], [32, -191.5], [35, -184], [35.5, -175], [33.5, -165], [30, -158], [25, -156]], _DS.skin, .9);
  _DSf(c, [[-91, -207], [-100, -208.5], [-108, -206], [-114, -199], [-117, -188], [-116, -176], [-111, -166], [-104, -159], [-96, -157], [-90, -161]], _DS.ear, .9);
  _DSl(c, [[-103, -197], [-108, -190], [-107, -181], [-101, -175]], _DS.skinShade, 2.5);
  _DSl(c, [[-104, -188], [-100, -186], [-99, -181]], _DS.skinShade, 2);
  _DSf(c, _DSFACE, _DS.skin, .9);
  _DSf(c, _DSBEARD, _DS.beard, .9);
  // the sideburn down his far cheek, into the beard
  _DSl(c, [[33, -214], [29.4, -200], [26.7, -182], [24.5, -168], [22.5, -155]], _DS.beard, 3.2);
  _DSmouth(c, ch.mouthOpen ?? 1);
  // the nose: its far side and the curve under its tip
  _DSf(c, [[-24, -196], [-24.5, -185], [-25.5, -173], [-27.5, -164], [-28.5, -159.5], [-25, -156], [-20, -154.5], [-15, -155.5], [-11.5, -158.5], [-10, -164], [-10.6, -172], [-11.3, -182], [-11.5, -196]], _DS.skinLit, .9);
  c.save(); c.globalAlpha *= .7; _DSl(c, [[-24, -192], [-25, -178], [-27.5, -164.5]], _DS.skinShade, 2); c.restore();
  _DSl(c, [[-11.5, -193], [-11, -180], [-10.2, -167]], _DS.skinShade, 2.2);
  _DSl(c, [[-29, -161], [-26.5, -157.3], [-20, -154.3], [-14, -155.3], [-10.4, -159.5], [-10, -164.5]], _DS.skinDeep, 2.8);
  const q = clamp(ch.eyesOpen ?? 1, 0, 1.6);
  for (const e of _DSEYES) _DSeye(c, e, q);
  _DSf(c, [[-61, -218.5], [-58, -223], [-50, -226.5], [-40, -227], [-31, -225.5], [-27.5, -222.5], [-30, -220], [-38, -221.5], [-48, -221.5], [-55, -219.8], [-59, -217.5]], _DS.brow, .8);
  _DSf(c, [[0.5, -216.5], [3, -219.8], [10, -219], [16, -216.5], [21.5, -212.5], [25, -207], [23.5, -205.5], [18.5, -209.5], [11, -213.5], [4, -214.5], [1, -214]], _DS.brow, .8);
  // the glasses: two rounded rectangles (the far one narrower, turned away), the bridge, the near arm back to his ear,
  // the far hinge catching the light
  c.save(); c.strokeStyle = _DS.frame; c.lineWidth = 4.4; c.lineJoin = 'round'; c.lineCap = 'round';
  rr(c, -71, -208, 44, 38.5, 10); c.stroke();
  rr(c, -11, -200.5, 37, 38, 9); c.stroke();
  c.beginPath(); c.moveTo(-27, -195.5); c.quadraticCurveTo(-19, -197.5, -11, -195.5); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(-71, -202.5); c.lineTo(-101, -201.5); c.stroke();
  c.fillStyle = _DS.hinge; rr(c, 25.5, -197.5, 9.5, 11, 3.5); c.fill();
  c.fillStyle = 'rgba(225,235,232,.85)'; c.beginPath(); c.arc(30.5, -190, 1.7, 0, Math.PI * 2); c.fill();
  c.restore();
}

function _DSDraw(c, p, ch, x) {
  const t = x.t ?? 0, idle = p.idle ?? 1, rad = d => d * Math.PI / 180;
  c.save();
  // a soft lavender shadow under him on the rug
  c.save(); c.translate(-40, 270); c.scale(1, .2);
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 215); g.addColorStop(0, _DS.shadow); g.addColorStop(1, 'rgba(150,120,190,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 215, 0, Math.PI * 2); c.fill(); c.restore();
  // his body on the rug: its tilt about his seat, its move; he breathes (idle): his chest rises a little, his head with it
  c.translate((ch.bodyX ?? 0) * _DS_H, (ch.bodyBob ?? 0) * _DS_H);
  c.translate(_DS_SEAT[0], _DS_SEAT[1]); c.rotate(rad(ch.bodyTilt ?? 0)); c.translate(-_DS_SEAT[0], -_DS_SEAT[1]);
  const breath = Math.sin(t * 1.9) * 1.2 * idle;
  _DSlegs(c);
  // his head on its neck: its own tilt and move, and a slow sway of its own (idle)
  const hx = (ch.headX ?? 0) * _DS_H, hy = (ch.headBob ?? 0) * _DS_H - breath, tilt = rad(ch.headTilt ?? 0) + Math.sin(t * 1.3) * .012 * idle;
  const head = () => { c.translate(hx, hy); c.translate(_DS_NECK[0], _DS_NECK[1]); c.rotate(tilt); c.translate(-_DS_NECK[0], -_DS_NECK[1]); };
  c.save(); c.translate(0, -breath * .5);
  _DSf(c, _DSNECK, _DS.neck, .7);
  // the beard's shadow on his neck goes with his head, kept on the neck
  c.save(); thru(c, _DSNECK, { k: .7 }); c.clip(); c.translate(0, breath * .5); head();
  _DSf(c, [[-95, -140], [-18, -140], [-20, -93], [-29, -87.5], [-48, -86.5], [-64, -91.5], [-86, -106]], _DS.neckShade, .8);
  c.restore();
  _DSshirt(c);
  _DSbook(c, ch.page);
  c.restore();
  c.save(); head(); _DShead(c, ch); c.restore();
  c.restore();
}

// ---- pose stand (was dad-stand.js) ----
// ref: picture 10 x 43–58, y 27–92
// Maya's dad standing on the treehouse deck, full body, arms down, drawn by hand from the measure "dad-stand" (plan
// picture 10): each part a whole shape through its regions' points (thru), back to front, his head built the way
// dad-sit's is (lobed hair outlined dark, beard, glasses, an open smile) but seen from the front. He takes the character
// channels (library/motions/channels.json): his body tilts about his feet and moves, his head tilts and moves on his
// neck, his eyes close by the share of their white showing (eyesOpen), his smile's open inside shows by mouthOpen, and
// each hand goes where handLX/handLY (the frame's left) and handRX/handRY put it, its arm reaching there on bones (upper
// arm and forearm, skinned; _DTreach: the forearm foreshortens toward the viewer rather than throwing the elbow out
// sideways, as a raised arm seen from the front does); handL/handR give each hand its shape (rest, open,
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

function _DTDraw(c, p, ch, x) {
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

function draw(c, p, ch, x) {
  switch (p.pose) {
    case 'stand': return _DTDraw(c, p, ch, x);
    default: return _DSDraw(c, p, ch, x);
  }
}
