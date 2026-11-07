// ref: picture 1 x 18–44, y 26–89
// Maya (maya-agent) drawn by hand from her measure: each part a whole shape through its regions' points (thru), back
// to front. Her head (hair, ear, face, glasses, clip) turns and tips about her neck toward Granibot (look) and bobs as
// she talks; her face's features slide toward the turn, her mouth opens and closes (talk), her lids close (blink).
// The right trainer, which the measure's mask cut off, is drawn from the picture by eye.
const MA = {
  shadow: 'rgba(150,120,190,.42)',
  hair: '#3b1d1a', hairLit: '#57302a', skin: '#ac6746', skinArm: '#af6e4a', skinNeck: '#aa6f4b', skinHand: '#a76648',
  skinShade: '#96593c', chin: '#95502d', ear: '#934e2a', blush: 'rgba(200,90,96,.38)',
  tee: '#f0e5cd', collar: '#ece7c7', stripe: '#df7f8f',
  jeans: '#48808f', jeansLit: '#7a9fb0', jeansDeep: '#2b6476', jeansShadow: '#427180',
  tablet: '#686a8a', tabletRim: '#829fbc', tabletEdge: '#4f5170', ring: '#6c839d', glow: '#85e1e4',
  frame: '#853a41', white: '#ece4de', iris: '#5f311c', pupil: '#2a120c', brow: '#4c1e14',
  mouth: '#652a28', teeth: '#f3ece6', tongue: '#e07c80', clip: '#d58aa0', clipDeep: '#4a1b20',
  red: '#e0535a', redDeep: '#b8343e', sole: '#f3f3f4',
};
const _maf = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _maBump = v => v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0;
// a soft shade over a part: clipped to its shape, a gradient from clear (a) to the shade (b)
function _maShade(c, pts, k, x0, y0, x1, y1, a, b) {
  c.save(); thru(c, pts, { k }); c.clip();
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b);
  c.fillStyle = g; c.fillRect(-230, -320, 460, 640); c.restore();
}
function _maTalk(ch) {
  const talk = ch.talk ?? 0, env = _maBump(talk) > 0 ? Math.min(1, Math.sin(Math.PI * talk) * 3) : 0;
  return { talk, env, wave: Math.sin(talk * Math.PI * 8) };
}
// the head turns about the neck: tipped toward Granibot by look, bobbing a little with each syllable
function _maHeadXf(c, ch) {
  const look = ch.look ?? 0, { env, wave } = _maTalk(ch);
  const bob = env * Math.abs(wave);
  c.translate(-14, -4);
  c.rotate(.13 * look + .025 * env * wave);
  c.translate(14 + 5 * look, -4 + 3 + 3 * bob);
}

// ---- hair (behind the body) ----
const _MA_HAIR = [[87, -264], [54, -270], [32, -290], [5, -294], [-20, -280], [-54, -285], [-79, -259], [-112, -257], [-140, -238], [-156, -188], [-187, -161], [-184, -121], [-200, -91], [-196, -68], [-169, -47], [-154, -7], [-116, -6], [-91, 14], [-48, -8], [10, -4], [56, 4], [80, -13], [101, -18], [126, -56], [140, -95], [141, -125], [131, -140], [134, -181], [118, -232]];
function _maHair(c) {
  _maf(c, _MA_HAIR, MA.hair, .9);
  c.fillStyle = MA.hair;
  const outer = _MA_HAIR.slice(0, 18).concat(_MA_HAIR.slice(21), [_MA_HAIR[0]]);
  for (let i = 0; i < outer.length - 1; i++) {
    const [ax, ay] = outer[i], [bx, by] = outer[i + 1], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / 28));
    for (let j = 0; j < n; j++) {
      const f = (j + .5) / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, r = 14 + 4 * Math.abs(Math.sin(i * 2.3 + j));
      const ix = -20 - x, iy = -130 - y, il = Math.hypot(ix, iy) || 1;
      c.beginPath(); c.arc(x + ix / il * (r - 5), y + iy / il * (r - 5), r, 0, Math.PI * 2); c.fill();
    }
  }
  // the shade side, away from the upper-left light
  c.save(); thru(c, _MA_HAIR, { k: .9 }); c.clip();
  const g = c.createLinearGradient(-120, -240, 120, -20); g.addColorStop(0, 'rgba(40,16,14,0)'); g.addColorStop(1, 'rgba(30,10,10,.35)');
  c.fillStyle = g; c.fillRect(-210, -310, 360, 330); c.restore();
  // the tablet's teal glow on her hair's right edge
  _maf(c, [[141, -124], [147, -110], [147, -98], [139, -80], [128, -66], [117, -46], [104, -18], [112, -40], [120, -62], [132, -92], [139, -113]], '#546560', .7);
  _maf(c, [[122, -73], [127, -68], [125, -49], [117, -46], [109, -23], [104, -18], [112, -44], [118, -60]], '#547979', .7);
  // curls caught by the light
  c.save(); c.strokeStyle = MA.hairLit; c.globalAlpha *= .55; c.lineWidth = 2.5; c.lineCap = 'round';
  for (const [x, y, r, a] of [[-120, -200, 16, .4], [-150, -120, 15, 1.2], [-60, -250, 15, .1], [10, -262, 14, -.2], [100, -220, 15, -.6], [118, -150, 13, -1], [-165, -70, 13, 1.6], [-130, -40, 12, 1.9], [70, -245, 13, -.4]]) {
    c.beginPath(); c.arc(x, y, r, a - 1.1, a + 1.1); c.stroke();
  }
  c.restore();
}

// ---- the face: ear, face, cheeks, brows, eyes, nose, mouth, glasses, clip ----
function _maFace(c, ch) {
  const sx = 9 * (ch.look ?? 0);
  _maf(c, [[-80, -94], [-110, -100], [-124, -84], [-120, -62], [-110, -50], [-95, -46], [-80, -52]], MA.skin, .9);
  c.save(); c.strokeStyle = MA.ear; c.lineWidth = 3; c.lineCap = 'round'; thru(c, [[-108, -86], [-100, -80], [-103, -68], [-95, -72]], { open: true }); c.stroke(); c.restore();
  const FACE = [[-68, -160], [-56, -166], [-44, -190], [-17, -191], [-2, -208], [20, -190], [39, -181], [55, -180], [66, -187], [84, -170], [90, -150], [95, -128], [95, -100], [92, -70], [85, -38], [63, -15], [31, -2], [-2, -2], [-37, -10], [-61, -27], [-80, -50], [-79, -75], [-76, -110], [-74, -136]];
  _maf(c, FACE, MA.skin, .9);
  _maShade(c, FACE, .9, 0, -150, 95, -20, 'rgba(150,89,60,0)', 'rgba(140,80,52,.45)');
  c.save(); c.strokeStyle = MA.skinShade; c.lineWidth = 7; c.lineCap = 'round';
  thru(c, [[-72, -146], [-64, -158], [-50, -170], [-43, -186], [-17, -186], [-3, -202], [20, -186], [39, -176], [55, -176], [66, -182], [83, -167]], { open: true }); c.stroke(); c.restore();
  for (const [cx, cy] of [[-40 + sx, -62], [80 + sx, -64]]) {
    const g = c.createRadialGradient(cx, cy, 2, cx, cy, 22); g.addColorStop(0, MA.blush); g.addColorStop(1, 'rgba(200,90,96,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 22, 0, Math.PI * 2); c.fill();
  }
  c.save(); c.translate(sx, 0);
  // the lenses' faint tint over the skin, and the shade past the far lens
  c.fillStyle = '#a96547'; c.beginPath(); c.arc(-18, -104, 36, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#a8664a'; c.beginPath(); c.ellipse(75, -109, 31, 34, 0, 0, Math.PI * 2); c.fill();
  _maf(c, [[87, -141], [100, -131], [106, -113], [104, -95], [94, -80], [92, -110]], '#401a18', .8);
  // brows
  c.strokeStyle = MA.brow; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-38, -151); c.quadraticCurveTo(-24, -167, -6, -158); c.moveTo(54, -161); c.quadraticCurveTo(69, -170, 83, -155); c.stroke();
  // eyes, looking to her left (the frame's right), and lids that close as she blinks
  const shut = _maBump(ch.blink ?? 0);
  for (const [ex, ey, r, ix, ir] of [[-18, -104, 21, -9, 15], [66, -109, 20, 75, 16]]) {
    c.save(); c.beginPath(); c.arc(ex, ey, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = MA.white; c.fillRect(ex - r - 1, ey - r - 1, 2 * r + 2, 2 * r + 2);
    c.fillStyle = MA.iris; c.beginPath(); c.arc(ix + sx * .3, ey + 1, ir, 0, Math.PI * 2); c.fill();
    c.fillStyle = MA.pupil; c.beginPath(); c.arc(ix + 1 + sx * .3, ey + 2, ir * .3, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ix + 4 + sx * .3, ey - 3, ir * .27, 0, Math.PI * 2); c.fill();
    if (shut > 0) {
      const ly = ey - r - 1 + (2 * r + 2) * shut;
      c.fillStyle = MA.skin; c.fillRect(ex - r - 1, ey - r - 1, 2 * r + 2, (2 * r + 2) * shut);
      c.strokeStyle = MA.brow; c.lineWidth = 3; c.beginPath(); c.moveTo(ex - r, ly); c.lineTo(ex + r, ly); c.stroke();
    }
    c.restore();
  }
  // the nose
  c.strokeStyle = '#8a4a33'; c.lineWidth = 3.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(30, -92); c.quadraticCurveTo(39, -84, 29, -79); c.stroke();
  // the mouth: a wide open smile, opening and closing as she talks
  const { env, wave } = _maTalk(ch);
  const open = 1 - env * .72 * Math.abs(wave), d = 31 * open;
  const mouth = () => {
    c.beginPath(); c.moveTo(-3, -58); c.quadraticCurveTo(25, -64, 53, -57);
    c.bezierCurveTo(54, -57 + d * .5, 42, -57 + d, 28, -57 + d);
    c.bezierCurveTo(12, -57 + d, 0, -57 + d * .45, -3, -58); c.closePath();
  };
  mouth(); c.fillStyle = MA.mouth; c.fill();
  c.save(); mouth(); c.clip();
  c.fillStyle = MA.teeth; thru(c, [[0, -62], [25, -65], [52, -59], [44, -50 + (1 - open) * 3], [24, -48 + (1 - open) * 2], [6, -52]], { k: .7 }); c.fill();
  c.fillStyle = MA.tongue; c.beginPath(); c.ellipse(29, -57 + d + 2, 15, 10 * open + 1, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  // glasses: round plum frames, the far lens foreshortened, a bridge and the near temple to the ear
  c.strokeStyle = MA.frame; c.lineWidth = 12; c.lineCap = 'round';
  c.beginPath(); c.arc(-18, -104, 38, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(75, -109, 33, 36, 0, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 7;
  c.beginPath(); c.moveTo(20, -103); c.quadraticCurveTo(30, -110, 42, -105); c.moveTo(-56, -103); c.lineTo(-100, -100); c.moveTo(107, -113); c.lineTo(113, -115); c.stroke();
  c.save(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3;
  c.beginPath(); c.arc(-18, -104, 33, Math.PI * 1.08, Math.PI * 1.4); c.stroke();
  c.beginPath(); c.ellipse(75, -109, 28, 32, 0, Math.PI * 1.1, Math.PI * 1.4); c.stroke(); c.restore();
  c.restore();
  // the pink clip in her hair
  _maf(c, [[-97, -206], [-84, -204], [-70, -192], [-60, -176], [-66, -167], [-80, -174], [-93, -190]], '#b87589', .8);
  _maf(c, [[-91, -200], [-82, -194], [-69, -184], [-73, -177], [-86, -186]], MA.clipDeep, .8);
  c.save(); c.strokeStyle = 'rgba(255,230,236,.6)'; c.lineWidth = 2.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-93, -200); c.quadraticCurveTo(-88, -207, -80, -203); c.stroke(); c.restore();
}

// ---- the body ----
const _MA_TORSO = [[-47, 0], [-88, 14], [-103, 40], [-111, 72], [-114, 110], [-113, 160], [-113, 196], [-88, 197], [-61, 172], [-35, 162], [0, 160], [40, 150], [60, 120], [80, 60], [95, 20], [100, -14], [80, -13], [60, 10], [35, 13], [13, 6]];
function _maTorso(c) {
  _maf(c, _MA_TORSO, MA.tee, .7);
  c.save(); thru(c, _MA_TORSO, { k: .7 }); c.clip();
  c.fillStyle = MA.stripe;
  // sleeve stripes, folding down toward the arm
  c.save(); c.beginPath(); c.rect(-130, -20, 78, 230); c.clip();
  for (const q of [[[-130, 18, 1], [-52, 34, 1], [-52, 47, 1], [-130, 30, 1]], [[-130, 42, 1], [-52, 54, 1], [-52, 64, 1], [-130, 52, 1]], [[-130, 68, 1], [-52, 78, 1], [-52, 90, 1], [-130, 80, 1]], [[-130, 165, 1], [-58, 170, 1], [-70, 182, 1], [-130, 178, 1]]]) _maf(c, q, MA.stripe, 0);
  c.restore();
  // body stripes, ending where the tee turns into the shade by the tablet
  c.save(); c.beginPath(); c.rect(-52, -20, 76, 230); c.clip();
  _maf(c, [[-58, 24, 1], [-46, 36, 1], [21, 39, 1], [20, 43, 1], [3, 49, 1], [-50, 47, 1], [-55, 37, 1]], MA.stripe, 0);
  for (const y of [64, 92]) _maf(c, [[-52, y, 1], [30, y - 5, 1], [30, y + 8, 1], [-52, y + 13, 1]], MA.stripe, 0);
  c.restore();
  c.restore();
  // the pink shade of the tee by her chin
  _maf(c, [[49, 32], [30, 17], [34, 29], [15, 35], [21, 43], [4, 49], [38, 42]], '#d7a9b0', .6);
  _maShade(c, _MA_TORSO, .7, -100, 60, 80, 180, 'rgba(160,110,90,0)', 'rgba(150,100,90,.12)');
  // the collar and the neck
  _maf(c, [[-88, 15], [-47, 0], [-37, 17], [-22, 25], [6, 24], [12, 17], [13, 6], [35, 13], [32, 30], [-1, 38], [-50, 35], [-58, 25]], MA.collar, .8);
  _maf(c, [[-42, -24], [12, -20], [14, 8], [6, 23], [-22, 24], [-37, 16], [-46, 2]], MA.skinNeck, .8);
  _maf(c, [[-42, -16], [14, -8], [14, 2], [6, 11], [-13, 9], [-32, -1]], MA.chin, .8);
}
function _maShoes(c) {
  // the right trainer, drawn by eye: red upper with white stripes, its white toe and sole
  _maf(c, [[72, 230], [100, 224], [130, 226], [150, 238], [154, 258], [138, 270], [100, 272], [76, 262]], MA.red, .8);
  _maShade(c, [[72, 230], [100, 224], [130, 226], [150, 238], [154, 258], [138, 270], [100, 272], [76, 262]], .8, 100, 230, 110, 272, 'rgba(184,52,62,0)', MA.redDeep);
  c.save(); c.strokeStyle = MA.sole; c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(92, 236); c.quadraticCurveTo(102, 250, 98, 264); c.moveTo(106, 233); c.quadraticCurveTo(117, 247, 113, 263); c.stroke(); c.restore();
  _maf(c, [[124, 230], [146, 237], [154, 256], [142, 270], [124, 268], [133, 250]], MA.sole, .8);
  _maf(c, [[78, 264], [100, 270], [138, 270], [138, 276], [100, 278], [76, 270]], '#d8d6dc', .6);
  // the left trainer: its white sole facing us, its red upper
  _maf(c, [[-3, 253], [17, 262], [32, 265], [36, 270], [22, 282], [3, 289], [2, 268]], '#df8388', .8);
  _maf(c, [[-27, 241], [-31, 248], [-29, 269], [-14, 289], [-3, 294], [5, 285], [3, 265], [-4, 252]], MA.sole, .9);
  c.save(); c.strokeStyle = 'rgba(160,160,175,.5)'; c.lineWidth = 2.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-22, 255); c.quadraticCurveTo(-18, 275, -6, 286); c.stroke(); c.restore();
}
const _MA_JEANS = [[-113, 221], [-113, 195], [-88, 197], [-61, 171], [-35, 161], [-4, 161], [20, 168], [60, 172], [100, 168], [143, 169], [143, 188], [139, 202], [118, 224], [87, 228], [77, 217], [64, 213], [58, 243], [46, 269], [17, 262], [11, 256], [-26, 241], [-35, 249], [-52, 257], [-83, 264], [-105, 246]];
function _maJeans(c) {
  _maf(c, _MA_JEANS, MA.jeans, .7);
  _maShade(c, _MA_JEANS, .7, -60, 180, 20, 270, 'rgba(43,100,118,0)', 'rgba(43,100,118,.55)');
  // the near shin in the light, the fold under the tablet, the shade under the knee
  _maf(c, [[65, 212], [87, 228], [72, 270], [58, 277], [35, 268], [46, 266]], MA.jeansLit, .7);
  _maf(c, [[71, 174], [62, 174], [39, 192], [15, 179], [12, 182], [58, 210], [59, 206], [43, 195]], MA.jeansDeep, .7);
  _maf(c, [[-30, 268], [-35, 248], [-65, 261], [-83, 262], [-71, 268]], MA.jeansShadow, .7);
  c.save(); c.strokeStyle = 'rgba(122,159,176,.6)'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-105, 205); c.quadraticCurveTo(-80, 185, -50, 172); c.stroke(); c.restore();
}
function _maArm(c) {
  const ARM = [[-109, 88], [-112, 120], [-106, 146], [-83, 161], [-49, 160], [-4, 151], [25, 152], [40, 146], [50, 125], [47, 112], [18, 96], [-10, 115], [-60, 117], [-61, 95]];
  _maf(c, ARM, MA.skinArm, .8);
  _maShade(c, ARM, .8, -60, 120, -60, 162, 'rgba(150,89,60,0)', 'rgba(140,80,52,.5)');
}
function _maTablet(c, x) {
  const T = [[38, 50, 1], [198, 40, 1], [160, 168, 1], [-2, 176, 1]];
  _maf(c, [[36, 56, 1], [196, 46, 1], [160, 176, 1], [-4, 182, 1]], MA.tabletEdge, .15);
  _maf(c, T, MA.tablet, .15);
  _maShade(c, T, .15, 40, 50, 160, 175, 'rgba(79,81,112,0)', 'rgba(79,81,112,.45)');
  _maf(c, [[199, 43, 1], [194, 37], [39, 47], [24, 67], [17, 106], [22, 108], [37, 61], [44, 54, 1]], MA.tabletRim, .5);
  // the home ring, its glowing button breathing softly
  const t = (x && x.t) || 0, pulse = .5 + .5 * Math.sin(t * 2.2);
  c.fillStyle = MA.ring; c.beginPath(); c.ellipse(108, 112, 27, 29, -.1, 0, Math.PI * 2); c.fill();
  const g = c.createRadialGradient(106, 112, 4, 106, 112, 34);
  g.addColorStop(0, 'rgba(133,225,228,' + (.25 + .15 * pulse) + ')'); g.addColorStop(.6, 'rgba(133,225,228,0)');
  c.fillStyle = g; c.beginPath(); c.arc(106, 112, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = MA.glow; c.beginPath(); c.ellipse(106, 112, 12, 13, -.1, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(103, 108, 4, 0, Math.PI * 2); c.fill();
}
function _maHands(c) {
  // her right hand's fingers over the tablet's lower-left edge
  c.fillStyle = MA.skinArm;
  for (const [fx, fy, rot] of [[30, 112, .5], [36, 124, .3], [38, 136, .2], [36, 147, .1]]) { c.beginPath(); c.ellipse(fx, fy, 10, 6.5, rot, 0, Math.PI * 2); c.fill(); }
  c.save(); c.strokeStyle = MA.skinShade; c.lineWidth = 2.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(30, 130); c.lineTo(44, 128); c.moveTo(30, 141); c.lineTo(44, 141); c.stroke(); c.restore();
  // her left hand round the tablet's right edge
  _maf(c, [[188, 89], [169, 97], [161, 109], [159, 130], [166, 140], [178, 135], [190, 104]], MA.skinHand, .8);
  c.save(); c.strokeStyle = MA.skinShade; c.lineWidth = 2.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(163, 112); c.lineTo(174, 110); c.moveTo(162, 124); c.lineTo(172, 123); c.stroke(); c.restore();
}

function draw(c, p, ch, x) {
  ch = ch || {};
  c.save();
  // the soft contact shadow on the rug
  c.save(); c.translate(15, 252); c.scale(1, .2);
  const sg = c.createRadialGradient(0, 0, 20, 0, 0, 180); sg.addColorStop(0, MA.shadow); sg.addColorStop(1, 'rgba(150,120,190,0)');
  c.fillStyle = sg; c.beginPath(); c.arc(0, 0, 180, 0, Math.PI * 2); c.fill(); c.restore();
  // hair behind the body, on the turning head
  c.save(); _maHeadXf(c, ch); _maHair(c); c.restore();
  _maTorso(c);
  _maShoes(c);
  _maJeans(c);
  _maArm(c);
  _maTablet(c, x);
  _maHands(c);
  // the face, on the turning head
  c.save(); _maHeadXf(c, ch); _maFace(c, ch); c.restore();
  c.restore();
}
