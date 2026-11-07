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

function draw(c, p, ch, x) {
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
