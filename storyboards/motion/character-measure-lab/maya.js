// Maya, one character in her poses (p.pose): sitting with her tablet (drawn by hand from a measure of the creator's
// picture), standing, kneeling and at her desk (each drawn by hand from a measure of a frame of the reference video).
// Each pose's code is kept whole below; draw() picks the pose. The channels are the character contract's
// (library/motions/channels.json) on every pose, so her moves play on any of them.

// ---- pose sit (was maya.js) ----
// ref: picture 1 x 17–45, y 24–94
// Maya drawn by hand from the measure "maya": each part a whole shape through its regions' points (thru), back to
// front; her head (hair, face, glasses) turns about her neck, her face's features slide toward the turn, her mouth
// opens and closes as she talks, her lids close as she blinks. She takes the character channels too (library/motions/
// channels.json): her body tilts and moves on the rug, her head on her neck, her eyes and mouth open by eyesOpen and
// mouthOpen (1 as drawn); lengths are % of her height, and at rest she is the picture. The right trainer, which the measure's mask cut off, is
// drawn from the picture by eye.
const MY = {
  shadow: 'rgba(150,120,190,.42)',
  hair: '#3b1d1a', hairLit: '#57302a', skin: '#ac6746', skinShade: '#96593c', skinLit: '#b8754f', blush: 'rgba(200,90,96,.38)',
  tee: '#f0e5cd', stripe: '#df7f8f', jeans: '#48808f', jeansLit: '#7a9fb0', jeansDeep: '#2b6476',
  tablet: '#686a8a', tabletRim: '#829fbc', tabletEdge: '#4f5170', glow: '#85e1e4',
  frame: '#853a41', white: '#ece4de', iris: '#5f311c', pupil: '#2a120c', brow: '#4c1e14',
  mouth: '#652a28', teeth: '#f3ece6', tongue: '#e07c80', clip: '#d58aa0', clipDeep: '#4a1b20',
  red: '#e0535a', redDeep: '#b8343e', sole: '#f3f3f4',
};
const _mf = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _mbump = v => v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0;
// % of her height in her units, and the pivots the motion was measured about (her neck, her seat on the rug)
const MY_H = 5.89, MY_NECK = [-44.6, -8.8], MY_SEAT = [-19.4, 224.5];

// the hair's outline, round from the top of her head (as in the creator's close-up): a curly cloud whose two sides end
// level with her chin, below her ear on the left and her cheek on the right, so her neck shows clear above the collar.
// Points 17–22 run behind her face (hidden); its curls are bumps laid along the rest, its outer edge and the sides' bottoms.
const _HAIR = [[87, -264], [54, -270], [32, -290], [5, -294], [-20, -280], [-54, -285], [-79, -259], [-112, -257], [-140, -238], [-156, -188], [-187, -161], [-184, -121], [-200, -91], [-194, -60], [-172, -36], [-142, -20], [-110, -18], [-84, -32], [-74, -70], [-30, -170], [60, -175], [90, -70], [88, -36], [104, -18], [126, -28], [140, -66], [141, -125], [131, -140], [134, -181], [118, -232]];
const _HAIR_INNER = [17, 21];
function _myHair(c) {
  _mf(c, _HAIR, MY.hair, .9);
  // curls: a bump every ~28 units along the outer edge and the sides' bottoms (not the inner edge behind the face)
  c.fillStyle = MY.hair;
  for (let i = 0; i < _HAIR.length; i++) {
    if (i >= _HAIR_INNER[0] && i <= _HAIR_INNER[1]) continue;
    const [ax, ay] = _HAIR[i], [bx, by] = _HAIR[(i + 1) % _HAIR.length], len = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(len / 28));
    for (let j = 0; j < n; j++) {
      // each bump sits mostly inside the outline, bulging past it by a few units, as the picture's curls do
      const f = (j + .5) / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, r = 14 + 4 * Math.abs(Math.sin(i * 2.3 + j));
      const ix = -20 - x, iy = -130 - y, il = Math.hypot(ix, iy) || 1;
      c.beginPath(); c.arc(x + ix / il * (r - 5), y + iy / il * (r - 5), r, 0, Math.PI * 2); c.fill();
    }
  }
  // a few curls caught by the light
  c.save(); c.strokeStyle = MY.hairLit; c.globalAlpha *= .55; c.lineWidth = 2.5; c.lineCap = 'round';
  for (const [x, y, r, a] of [[-120, -200, 16, .4], [-150, -120, 15, 1.2], [-60, -250, 15, .1], [10, -262, 14, -.2], [100, -220, 15, -.6], [118, -150, 13, -1], [-165, -70, 13, 1.6], [-132, -38, 12, 1.9], [112, -40, 11, -1.5], [70, -245, 13, -.4]]) {
    c.beginPath(); c.arc(x, y, r, a - 1.1, a + 1.1); c.stroke();
  }
  c.restore();
}
// how far down an eye's lid comes (a share of its height) to leave q of its round showing: the area under a chord
function _myLid(q) {
  if (q >= 1) return 0;
  if (q <= 0) return 1;
  const shown = h => { const H = 2 * h, r = 1; return 1 - (r * r * Math.acos(Math.max(-1, Math.min(1, (r - H) / r))) - (r - H) * Math.sqrt(Math.max(0, 2 * r * H - H * H))) / Math.PI; };
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (shown(m) > q) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
function _myFace(c, ch, slide, x) {
  // the ear, then the face, its hairline shade and cheeks
  _mf(c, [[-80, -94], [-110, -100], [-124, -84], [-120, -62], [-110, -50], [-95, -46], [-80, -52]], MY.skin, .9);
  c.strokeStyle = '#934e2a'; c.lineWidth = 3; c.lineCap = 'round'; thru(c, [[-108, -86], [-100, -80], [-103, -68], [-95, -72]], { open: true }); c.stroke();
  _mf(c, [[-68, -160], [-56, -166], [-44, -190], [-17, -191], [-2, -208], [20, -190], [39, -181], [55, -180], [66, -187], [84, -170], [90, -150], [95, -128], [95, -100], [92, -70], [85, -38], [63, -15], [31, -2], [-2, -2], [-37, -10], [-61, -27], [-80, -50], [-79, -75], [-76, -110], [-74, -136]], MY.skin, .9);
  c.save(); c.strokeStyle = MY.skinShade; c.lineWidth = 7; c.lineCap = 'round';
  thru(c, [[-72, -146], [-64, -158], [-50, -170], [-43, -186], [-17, -186], [-3, -202], [20, -186], [39, -176], [55, -176], [66, -182], [83, -167]], { open: true }); c.stroke(); c.restore();
  const sx = slide;
  for (const [cx, cy] of [[-40 + sx, -62], [80 + sx, -64]]) {
    const g = c.createRadialGradient(cx, cy, 2, cx, cy, 22); g.addColorStop(0, MY.blush); g.addColorStop(1, 'rgba(200,90,96,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 22, 0, Math.PI * 2); c.fill();
  }
  // brows, eyes (looking to her left, the frame's right), lids that close as she blinks
  c.save(); c.translate(sx, 0);
  c.strokeStyle = MY.brow; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-38, -151); c.quadraticCurveTo(-24, -167, -6, -157); c.moveTo(54, -160); c.quadraticCurveTo(69, -170, 83, -155); c.stroke();
  // eyesOpen: the share of her eyes' white showing; under 1 the lids come down as far as that leaves showing, over 1
  // the eyes are drawn that much bigger
  const q = clamp(ch.eyesOpen ?? 1, 0, 1.6), shut = Math.max(_mbump(ch.blink ?? 0), _myLid(q)), big = Math.sqrt(Math.max(1, q));
  for (const [ex, ey, ix] of [[-18, -103, -9], [66, -107, 76]]) {
    c.save(); c.translate(ex, ey); c.scale(big, big); c.translate(-ex, -ey);
    c.beginPath(); c.arc(ex, ey, 21, 0, Math.PI * 2); c.clip();
    c.fillStyle = MY.white; c.fillRect(ex - 22, ey - 22, 44, 44);
    c.fillStyle = MY.iris; c.beginPath(); c.arc(ix + sx * .3, ey + 1, 15, 0, Math.PI * 2); c.fill();
    c.fillStyle = MY.pupil; c.beginPath(); c.arc(ix + 1 + sx * .3, ey + 2, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ix + 5 + sx * .3, ey - 5, 4, 0, Math.PI * 2); c.fill();
    // the lid comes down to its line; shut all the way, the line bows up into a happy closed eye
    if (shut > 0) { const ly = ey - 22 + 44 * shut, bow = shut > .8 ? (shut - .8) * 5 * 9 : 0; c.fillStyle = MY.skin; c.fillRect(ex - 22, ey - 22, 44, 44 * shut + 1); c.strokeStyle = MY.brow; c.lineWidth = 3; c.beginPath(); c.moveTo(ex - 21, ly); c.quadraticCurveTo(ex, ly - bow, ex + 21, ly); c.stroke(); }
    c.restore();
  }
  // the nose (from the close-up): a small rounded nub in a slightly darker skin, just under the bridge between the
  // lenses, its 'c'-curve drawn round its lower right
  c.save();
  c.fillStyle = MY.skinShade; c.beginPath(); c.ellipse(30, -88, 7, 6.5, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#7a3f27'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.arc(29, -88, 7, -1.25, 1.85); c.stroke();
  c.restore();
  // the mouth: an open smile from its measured corners, opening and closing as she talks
  const talk = ch.talk ?? 0, env = _mbump(talk) > 0 ? Math.min(1, Math.sin(Math.PI * talk) * 3) : 0;
  // mouthOpen: the share of her mouth's open inside showing (as drawn 1); the teeth along its top hide a fixed band, so the
  // depth is set from the open area (about 37 a unit of depth, less the teeth's 420), not the area from the depth
  const open = 1 - env * .7 * Math.abs(Math.sin(talk * Math.PI * 8)), mo = clamp(ch.mouthOpen ?? 1, 0, 1.6);
  const L = [-3, -58], R = [53, -57], d = 30 * open * (mo * 690 + 420) / 1110;
  c.beginPath(); c.moveTo(L[0], L[1]); c.quadraticCurveTo(25, -62, R[0], R[1]); c.bezierCurveTo(50, -57 + d * .8, 34, -57 + d * 1.05, 22, -57 + d); c.bezierCurveTo(8, -57 + d * .95, -1, -57 + d * .5, L[0], L[1]); c.closePath();
  c.fillStyle = MY.mouth; c.fill();
  c.save(); c.clip();
  c.fillStyle = MY.teeth; c.beginPath(); c.moveTo(0, -60); c.quadraticCurveTo(25, -64, 52, -59); c.lineTo(48, -49); c.quadraticCurveTo(25, -50, 6, -52); c.closePath(); c.fill();
  c.fillStyle = MY.tongue; c.beginPath(); c.ellipse(20, -57 + d * .95, 17, 10 * Math.max(.3, open), 0, 0, Math.PI * 2); c.fill();
  c.restore();
  // the glasses: two plum rings, the bridge, and the arm back to her ear
  c.strokeStyle = MY.frame; c.lineWidth = 7;
  c.beginPath(); c.arc(-18, -104, 41, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(75, -109, 37, 40, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(23, -102); c.quadraticCurveTo(31, -110, 38, -106); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(-59, -106); c.lineTo(-100, -100); c.stroke();
  c.restore();
  // the pink clip in her hair
  c.save(); c.translate(-80, -188); c.rotate(.75);
  _mf(c, [[-20, 0], [-12, -9], [14, -7], [22, 0], [14, 7], [-12, 9]], MY.clip, .9);
  _mf(c, [[-12, 0], [-6, -3], [10, -2], [14, 0], [10, 2], [-6, 3]], MY.clipDeep, .9);
  c.restore();
}
function _myLegs(c) {
  // the jeans, crossed: the back shin, the front shin lit at its cuff, the creases between
  _mf(c, [[-113, 194], [-90, 178], [-60, 164], [-20, 156], [40, 158], [100, 158], [142, 168], [143, 188], [139, 202], [118, 224], [87, 228], [77, 217], [64, 213], [58, 242], [46, 268], [17, 262], [11, 256], [-26, 241], [-35, 250], [-52, 257], [-83, 264], [-105, 246], [-113, 221]], MY.jeans, .8);
  _mf(c, [[65, 212], [86, 222], [84, 248], [72, 270], [58, 276], [35, 267], [46, 252]], MY.jeansLit, .8);
  c.strokeStyle = MY.jeansDeep; c.lineWidth = 4; c.lineCap = 'round';
  thru(c, [[15, 180], [40, 193], [58, 208]], { open: true }); c.stroke();
  thru(c, [[62, 175], [44, 190]], { open: true }); c.stroke();
  _mf(c, [[-30, 268], [-35, 248], [-65, 261], [-83, 262], [-71, 268]], '#427180', .8);
  // the trainer under the front knee: white toe, red upper
  _mf(c, [[-27, 242], [-33, 248], [-30, 268], [-15, 289], [-3, 294], [5, 284], [3, 265], [-4, 252]], MY.sole, .9);
  _mf(c, [[-4, 252], [5, 268], [4, 288], [36, 270], [33, 262], [17, 262]], MY.red, .8);
  // the right trainer, by eye: red upper with white stripes, its white sole at the toe
  _mf(c, [[78, 228], [100, 216], [128, 211], [148, 218], [155, 240], [147, 262], [120, 272], [92, 270], [78, 254]], MY.red, .9);
  _mf(c, [[78, 250], [92, 268], [120, 272], [138, 266], [118, 262], [92, 258]], MY.redDeep, .8);
  _mf(c, [[134, 213], [148, 218], [156, 240], [149, 262], [137, 268], [143, 241]], MY.sole, .9);
  c.strokeStyle = MY.sole; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(104, 226); c.lineTo(110, 254); c.moveTo(117, 223); c.lineTo(123, 252); c.stroke();
}
function _myTee(c) {
  const tee = [[-96, 24], [-46, 4], [-30, 18], [-8, 26], [10, 18], [36, 12], [64, 6], [86, -4], [100, 10], [96, 40], [60, 56], [40, 100], [30, 150], [-20, 168], [-60, 176], [-112, 198], [-116, 140], [-114, 70], [-108, 40]];
  _mf(c, tee, MY.tee, .7);
  c.save(); thru(c, tee, { k: .7 }); c.clip();
  // its pink stripes, as measured, and the hem's stripe under her arm
  _mf(c, [[-94, 26], [-55, 37], [-50, 47], [3, 49], [20, 43], [20, 39], [-46, 36], [-58, 24], [-83, 19]], MY.stripe, .4);
  _mf(c, [[-112, 80], [-58, 90], [-60, 98], [-57, 103], [2, 105], [18, 92], [-52, 92], [-50, 76], [4, 77], [21, 74], [24, 67], [-49, 63], [-50, 53], [-102, 42], [-104, 53], [-54, 64], [-54, 77], [-111, 69]], MY.stripe, .25);
  _mf(c, [[-113, 176], [-73, 182], [-61, 171], [-110, 166]], MY.stripe, .4);
  c.restore();
  // the neck under her chin, clear between her chin and the collar, and its shade
  _mf(c, [[-44, -18], [16, -10], [18, 14], [6, 26], [-26, 26], [-46, 8]], MY.skin, .8);
  _mf(c, [[-42, -14], [-32, -1], [-13, 9], [6, 11], [14, 0], [-26, -6]], '#95502d', .8);
}
// her near arm on bones: the upper arm from the shoulder to the elbow, the forearm across her lap to the wrist; its
// points bend smoothly at the elbow as the forearm lifts (skin), and the hand rides on the forearm (skelAt)
const _MYARM = skel({ up: { from: [-95, 40], to: [-94, 140] }, fore: { parent: 'up', from: [-94, 140], to: [22, 128] } });
const _ARM = [[-109, 91], [-109, 118], [-105, 142], [-95, 156], [-83, 160], [-49, 160], [-4, 150], [10, 140], [20, 112], [-10, 115], [-40, 116], [-62, 116], [-76, 120], [-82, 112], [-61, 98]];
const _HAND = [[16, 107], [47, 112], [51, 125], [37, 146], [25, 152], [8, 152], [-2, 158], [-4, 150], [8, 138], [18, 96]];
function _myArmPose(ch) {
  // wave: the forearm rises off the tablet (the first fifth), waves about the elbow, and settles back (the last fifth)
  const w = clamp(ch.wave ?? 0), up = eio(clamp(w * 5)) * eio(clamp((1 - w) * 5)), wig = Math.sin(w * Math.PI * 8) * .2 * up;
  return Object.assign(skelPose(_MYARM, { up: -.06 * up, fore: -.78 * up + wig }), { open: up });
}
// her open hand as she waves, in the forearm's rest frame (the forearm runs to the right, so the fingers point on along it)
function _myOpenHand(c, S) {
  const at = q => skelAt(S, 'fore', q);
  c.fillStyle = MY.skin;
  thru(c, [[14, 112], [34, 108], [48, 114], [50, 132], [38, 142], [18, 140], [10, 128]].map(at), { k: .9 }); c.fill();
  // four fingers spread a little, the thumb out to the side
  for (const [y, len, spread] of [[110, 30, -.18], [119, 34, -.06], [128, 32, .06], [137, 26, .18]]) {
    const pts = []; for (const [u, v] of [[0, -4.5], [len, -4], [len + 4, 0], [len, 4], [0, 4.5]]) pts.push([44 + u * Math.cos(spread) - v * Math.sin(spread), y + u * Math.sin(spread) + v * Math.cos(spread)]);
    thru(c, pts.map(at), { k: .7 }); c.fill();
  }
  thru(c, [[22, 108], [30, 90], [36, 86], [40, 92], [34, 110]].map(at), { k: .7 }); c.fill();
  c.strokeStyle = MY.skinShade; c.lineWidth = 2; c.lineCap = 'round';
  const a = at([22, 126]), b = at([40, 128]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
}
function _myTablet(c, t, ch) {
  // her forearm across her lap to the tablet, then the tablet, then her hands on its edges
  const S = _myArmPose(ch);
  _mf(c, skin(S, _ARM, { soft: 18 }), MY.skin, .8);
  c.strokeStyle = MY.skinShade; c.lineWidth = 3; thru(c, skin(S, [[-104, 120], [-90, 150], [-55, 156], [-10, 146]], { soft: 18 }), { open: true }); c.stroke();
  const quad = [[34, 48, 1], [196, 36, 1], [164, 168, 1], [-2, 180, 1]];
  _mf(c, quad.map(([x, y]) => [x + (x > 90 ? 3 : -3), y + (y > 100 ? 4 : -3), 1]), MY.tabletEdge, 0);
  _mf(c, quad, MY.tabletRim, 0);
  _mf(c, [[42, 56, 1], [192, 45, 1], [160, 163, 1], [6, 172, 1]], MY.tablet, 0);
  const pulse = .85 + .15 * Math.sin(t * 2.4);
  const g = c.createRadialGradient(106, 112, 4, 106, 112, 46); g.addColorStop(0, `rgba(140,230,235,${.55 * pulse})`); g.addColorStop(1, 'rgba(140,230,235,0)');
  c.fillStyle = g; c.beginPath(); c.arc(106, 112, 46, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6c839d'; c.beginPath(); c.ellipse(107, 112, 26, 28, -.08, 0, Math.PI * 2); c.fill();
  c.save(); c.shadowColor = MY.glow; c.shadowBlur = 14 * pulse; c.fillStyle = MY.glow; c.beginPath(); c.ellipse(105, 112, 12, 14, -.1, 0, Math.PI * 2); c.fill(); c.restore();
  // her hands: the left gripping the near edge, fingers over the screen; the right round the far edge
  if (S.open > .35) _myOpenHand(c, S);
  else {
    _mf(c, _HAND.map(q => skelAt(S, 'fore', q)), MY.skin, .8);
    c.strokeStyle = MY.skinShade; c.lineWidth = 2.5; c.lineCap = 'round';
    for (const y of [118, 128, 138]) { const a = skelAt(S, 'fore', [24, y]), b = skelAt(S, 'fore', [46, y + 2]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  }
  _mf(c, [[186, 91], [168, 98], [162, 109], [160, 130], [166, 139], [176, 135], [190, 104]], '#a76648', .8);
}

function _mySitDraw(c, p, ch, x) {
  const inn = ch.in ?? 1;
  if (inn <= 0) return;
  const t = x.t ?? 0, look = ch.look ?? 0, talk = ch.talk ?? 0, idle = p.idle ?? 1, rad = d => d * Math.PI / 180;
  c.save();
  c.globalAlpha *= clamp(inn * 1.4);
  // a soft lavender shadow under her on the rug
  c.save(); c.translate(15, 252); c.scale(1, .18);
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 200); g.addColorStop(0, MY.shadow); g.addColorStop(1, 'rgba(150,120,190,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 200, 0, Math.PI * 2); c.fill(); c.restore();
  // her body on the rug: its tilt about her seat, its move; she breathes (idle): her body rises a little, her head with it
  c.translate((ch.bodyX ?? 0) * MY_H, (ch.bodyBob ?? 0) * MY_H);
  c.translate(MY_SEAT[0], MY_SEAT[1]); c.rotate(rad(ch.bodyTilt ?? 0)); c.translate(-MY_SEAT[0], -MY_SEAT[1]);
  const breath = Math.sin(t * 1.9) * 1.2 * idle;
  _myLegs(c);
  c.save(); c.translate(0, -breath * .5);
  _myTee(c);
  _myTablet(c, t * idle, ch);
  c.restore();
  // her head on its neck: turned and tipped toward Granibot, bobbing as she talks
  const env = Math.min(1, Math.sin(Math.PI * Math.max(0, Math.min(1, talk))) * 3);
  const tip = rad(ch.headTilt ?? 0) + .07 * look + Math.sin(talk * Math.PI * 8) * .025 * env + Math.sin(t * 1.3) * .01 * idle;
  c.save(); c.translate((ch.headX ?? 0) * MY_H, (ch.headBob ?? 0) * MY_H - breath);
  c.translate(MY_NECK[0], MY_NECK[1]); c.rotate(tip); c.translate(-MY_NECK[0], -MY_NECK[1]);
  _myHair(c);
  _myFace(c, ch, 7 * look, x);
  c.restore();
  c.restore();
}

// ---- pose stand (was maya-stand.js) ----
// ref: picture 3 x 69.5–96, y 20–93
// Maya standing (plan picture 3), drawn by hand from the measure "maya-stand": each part a whole shape through its
// regions' points (thru), back to front. Three-quarters toward the frame's left, her right arm (the frame's left, the far
// one) pointing, her left hand (the near one) on her hip; her face as maya.js draws it (plum round glasses, an open smile
// with teeth). She takes the character channels (library/motions/channels.json), lengths in % of her height (_MS_H): her
// body tilts about the ground between her feet and moves, her head tilts about the base of her neck and moves on her body
// (the neck bending with it), her eyes and mouth open by eyesOpen and mouthOpen (the share of the white / the open inside
// showing, 1 as drawn), and each hand goes where handLX/handLY or handRX/handRY put it from where it is drawn, its arm
// reaching there on bones (a two-bone reach, the elbow out and down), its sleeve following the upper arm. At rest (every
// channel and param at its default) she is the picture. Params: idle (her breathing), flip (mirrored to face right; the
// channels and the hand params stay the frame's: L is the hand on the frame's left), handL / handR (rest, open, point,
// fist, thumb), holdL / holdR (none, tablet, magnifier: a hand that holds one grips it).
const _MS_P = {
  shadow: 'rgba(150,120,190,.42)',
  hair: '#3b1d1a', hairLit: '#57302a', skin: '#ac6746', skinShade: '#96593c', skinDeep: '#8d512c', fold: '#8e5834', armShade: '#8c603c', finger: '#a0643f',
  nub: '#a6623f', nose: '#7f432c', ear: '#934e2a', blush: 'rgba(150,60,55,.35)',
  tee: '#ece4ca', stripe: '#d8828e', jeans: '#48808f', jeansDeep: '#2f606d', cuff: '#799fa4', cuffDeep: '#5d8890',
  frame: '#7c3644', white: '#ece4de', iris: '#58331d', brow: '#4c1e14', lash: '#3a1712',
  mouth: '#652a28', teeth: '#f3ece6', tongue: '#e07c80', clip: '#c47f8e', clipRim: '#a2647a', clipHole: '#4a2426',
  red: '#d86b6f', sole: '#f3f3f4', soleShade: '#d4d8c6', lace: '#f6ecea',
  tablet: '#686a8a', tabletRim: '#829fbc', tabletEdge: '#4f5170', glow: '#85e1e4',
  rim: '#5866c2', rimDeep: '#3c4697', glass: 'rgba(152,204,208,.88)', handle: '#46519f',
};
const _MS_f = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _MS_line = (c, pts, col, w, k = 1) => { thru(c, pts, { open: true, k }); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
// % of her height in her units, and the pivots the motion was measured about (the base of her neck, the ground
// between her feet), as the video's spec of this shot has them
const _MS_H = 5.437, _MS_NECK = [10, -18], _MS_FEET = [10, 262];
// an affine [a, b, c, d, e, f]: turned by ang about the pivot, then moved by (tx, ty); and a point through it
const _MS_mat = (tx, ty, ang, px, py) => { const cs = Math.cos(ang), sn = Math.sin(ang); return [cs, sn, -sn, cs, px - cs * px + sn * py + tx, py - sn * px - cs * py + ty]; };
const _MS_at = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];

// ---- her head (turns about the base of her neck) ----
// the hair: a curly cloud, each curl a bump of the measured outline, the cusps between them sharp; its two sides end
// level with her chin (below her chin on her far side, on her shoulder on her near side), so her neck shows clear
const _MS_HAIR = [
  [11, -271], [30, -271], [42, -264], [51, -258, 1], [60, -260], [77, -256], [87, -247], [94, -235, 1], [108, -233], [127, -224], [137, -215], [144, -203], [147, -186], [148, -172, 1],
  [158, -163], [166, -155], [169, -144], [168, -131], [162, -120, 1], [168, -106], [169, -90], [163, -78], [153, -68], [143, -64, 1],
  [139, -53], [131, -42], [120, -36], [108, -36], [97, -40, 1], [88, -31], [80, -28.5], [62, -36], [46, -44], [36, -50, 1],
  [32, -64, 1], [0, -64, 1],
  [-5, -46, 1], [-20, -44], [-34, -46], [-47, -53], [-57, -68, 1], [-71, -71], [-80, -78], [-86, -90], [-87, -100], [-87, -110, 1],
  [-95, -118], [-100, -131], [-99, -148], [-92, -160], [-85, -168, 1], [-87, -180], [-85, -192], [-78, -201], [-68, -209, 1], [-66, -220], [-61, -228], [-50, -235, 1], [-46, -246], [-38, -255], [-25, -260], [-10, -258, 1], [-2, -266],
];
function _MS_hair(c) {
  _MS_f(c, _MS_HAIR, _MS_P.hair, .85);
  // a few curls caught by the light, faintly
  c.save(); c.strokeStyle = _MS_P.hairLit; c.globalAlpha *= .32; c.lineWidth = 2.5; c.lineCap = 'round';
  for (const [x, y, r, a] of [[-74, -150, 13, 1.2], [-55, -215, 12, .4], [-5, -243, 13, -.1], [62, -240, 12, -.4], [122, -195, 13, -.8], [150, -120, 12, -1.3], [122, -58, 11, -1.9], [-66, -88, 11, 1.9]]) {
    c.beginPath(); c.arc(x, y, r, a - 1.1, a + 1.1); c.stroke();
  }
  c.restore();
}
// her face with its ear, the hairline curling into her forehead
const _MS_FACE = [
  [-49, -165], [-45, -180], [-35, -189], [-26, -198, 1], [-17, -191], [-6, -189], [5, -199, 1], [17, -198], [27, -203, 1], [38, -191], [50, -187], [58, -185, 1], [63, -171], [72, -160], [74, -150], [77, -141], [75, -131], [77, -119, 1],
  [87, -117], [98, -112], [104, -106], [106, -98], [103, -87], [95, -78], [86, -75], [77, -75], [69, -78, 1],
  [61, -70], [52, -62], [42, -57], [30, -54], [16, -52.3], [2, -52.5], [-12, -54], [-27, -59.5], [-40.5, -68], [-50.5, -77.5], [-57.5, -89], [-60.5, -101], [-60.3, -110], [-58.8, -120], [-57.3, -125], [-56, -130], [-54.2, -135], [-52.6, -141], [-51.6, -148], [-50.5, -155], [-49.3, -161],
];
// the eyes (the near one bigger), looking toward the frame's left; the white's share showing is eyesOpen
const _MS_EYES = [
  { x: -37.8, y: -139.2, rx: 16.5, ry: 15.8, ix: -47.5, iy: -140, ir: 15, lash: [-1.95, .1] },
  { x: 27, y: -124.3, rx: 18, ry: 16.5, ix: 17.8, iy: -126, ir: 14, lash: [-1.8, .1] },
];
// the white of an eye below the line y: row by row, the eye's chord less the iris's
function _MS_white(e, y) {
  let a = 0;
  for (let i = 0; i < 80; i++) {
    const yy = e.y - e.ry + (i + .5) * e.ry / 40;
    if (yy < y) continue;
    const t = (yy - e.y) / e.ry, hw = e.rx * Math.sqrt(Math.max(0, 1 - t * t)), dy = yy - e.iy;
    let w = 2 * hw;
    if (Math.abs(dy) < e.ir) { const ih = Math.sqrt(e.ir * e.ir - dy * dy), i0 = Math.max(e.x - hw, e.ix - ih), i1 = Math.min(e.x + hw, e.ix + ih); if (i1 > i0) w -= i1 - i0; }
    a += w;
  }
  return a;
}
// eyesOpen is the share of the eye's white showing: the lid comes down to the line that leaves that much (found by
// halving), the lid's line hiding a band below it as the lash line hides one along the top as drawn
function _MS_lid(e, q) {
  if (q >= 1) return 0;
  if (q <= 0) return 1;
  const want = q * _MS_white(e, e.y - e.ry + .7);
  let lo = e.y - e.ry, hi = e.y + e.ry;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (_MS_white(e, m + 1.2) > want) lo = m; else hi = m; }
  return ((lo + hi) / 2 - (e.y - e.ry)) / (2 * e.ry);
}
function _MS_eyes(c, q) {
  // under 1 the lids come down as far as leaves that share of the white showing; over 1 the eyes are drawn that much bigger
  const big = Math.sqrt(Math.max(1, q));
  for (const e of _MS_EYES) {
    const shut = _MS_lid(e, Math.min(1, q));
    c.save(); c.translate(e.x, e.y); c.scale(big, big); c.translate(-e.x, -e.y);
    c.save(); c.beginPath(); c.ellipse(e.x, e.y, e.rx, e.ry, 0, 0, Math.PI * 2); c.clip();
    c.fillStyle = _MS_P.white; c.fillRect(e.x - e.rx - 1, e.y - e.ry - 1, e.rx * 2 + 2, e.ry * 2 + 2);
    // the iris dark brown all through, as in the picture
    c.fillStyle = _MS_P.iris; c.beginPath(); c.arc(e.ix, e.iy, e.ir, 0, Math.PI * 2); c.fill();
    const top = e.y - e.ry, ly = top + 2 * e.ry * shut;
    if (shut > 0) { c.fillStyle = _MS_P.skin; c.fillRect(e.x - e.rx - 1, top - 1, e.rx * 2 + 2, ly - top + 1); }
    c.restore();
    // the upper lid's line: round the eye's top as drawn, along the lid as it comes down, bowing up when shut (happy)
    c.strokeStyle = _MS_P.lash; c.lineWidth = 2.4; c.lineCap = 'round';
    if (shut <= 0) { c.beginPath(); c.ellipse(e.x, e.y, e.rx + .4, e.ry + .4, 0, e.lash[0], e.lash[1]); c.stroke(); }
    else {
      c.save(); c.beginPath(); c.ellipse(e.x, e.y, e.rx + 1.5, e.ry + 1.5, 0, 0, Math.PI * 2); c.clip();
      const bow = shut > .8 ? (shut - .8) * 5 * 8 : 0;
      c.lineWidth = 2.6; c.beginPath(); c.moveTo(e.x - e.rx - 2, ly); c.quadraticCurveTo(e.x, ly + 3 * (1 - shut) - bow, e.x + e.rx + 2, ly); c.stroke();
      c.restore();
    }
    c.restore();
  }
}
// the open smile: its top edge from corner to corner, its depth across it a profile; the teeth hide a band along its top
const _MS_ML = [-29.5, -95.5], _MS_MR = [0.5, -90.5], _MS_MD = 9.5, _MS_TB = 3.4;
const _MS_mtop = u => [lerp(_MS_ML[0], _MS_MR[0], u), lerp(_MS_ML[1], _MS_MR[1], u) - 1.5 * Math.sin(Math.PI * u)];
const _MS_mprof = u => Math.pow(Math.sin(Math.PI * u), .8);
// the open inside (dark and tongue) showing at depth d: the mouth less the teeth along its top
function _MS_mdark(d) { let a = 0; for (let i = 0; i < 24; i++) { const h = d * _MS_mprof((i + .5) / 24); a += Math.max(0, h - Math.min(_MS_TB, .6 * h)); } return a; }
// mouthOpen is the share of that showing compared with as drawn: the depth that shows it, found by halving
function _MS_mdepth(q) {
  if (!(q > 0)) return 0;
  const want = q * _MS_mdark(_MS_MD);
  let lo = 0, hi = _MS_MD * 4;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (_MS_mdark(m) < want) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
function _MS_mouth(c, mo) {
  const d = _MS_mdepth(clamp(mo, 0, 2.5)), N = 10, top = [], bot = [], tee = [];
  for (let i = 0; i <= N; i++) { const u = i / N, q = _MS_mtop(u), h = d * _MS_mprof(u); top.push(q); bot.push([q[0], q[1] + h]); tee.push([q[0], q[1] + Math.min(_MS_TB, .6 * h)]); }
  top[0] = [...top[0], 1]; top[N] = [...top[N], 1];
  if (d > .25) {
    const shape = [...top, ...bot.slice(1, N).reverse()];
    _MS_f(c, shape, _MS_P.mouth, .7);
    c.save(); thru(c, shape, { k: .7 }); c.clip();
    _MS_f(c, [...top, ...tee.slice(1, N).reverse()], _MS_P.teeth, .7);
    const m = _MS_mtop(.55);
    c.fillStyle = _MS_P.tongue; c.beginPath(); c.ellipse(m[0], m[1] + d * .98, 9.5, Math.max(1, d * .45), -.1, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  // the lips' line from corner to corner, each corner curling up a little
  _MS_line(c, top.map(q => [q[0], q[1]]), _MS_P.mouth, 1.8, .7);
  c.beginPath(); c.moveTo(_MS_ML[0] - 2, _MS_ML[1] - 2); c.quadraticCurveTo(_MS_ML[0] - .5, _MS_ML[1] + .5, _MS_ML[0] + 1, _MS_ML[1] + .5);
  c.moveTo(_MS_MR[0] + 2.5, _MS_MR[1] - 2); c.quadraticCurveTo(_MS_MR[0] + .5, _MS_MR[1] + .5, _MS_MR[0] - 1, _MS_MR[1] + .5); c.stroke();
}
function _MS_face(c, ch) {
  _MS_f(c, _MS_FACE, _MS_P.skin, .85);
  c.save(); thru(c, _MS_FACE, { k: .85 }); c.clip();
  // a deeper skin along the hairline, as in the picture
  c.globalAlpha *= .7; _MS_line(c, _MS_FACE.slice(0, 16), _MS_P.skinDeep, 7, .85); c.globalAlpha /= .7;
  // the cheeks, rosy under the lenses
  for (const [cx, cy, r] of [[-46, -105, 16], [41, -93, 18]]) {
    const g = c.createRadialGradient(cx, cy, 2, cx, cy, r); g.addColorStop(0, _MS_P.blush); g.addColorStop(.6, 'rgba(150,60,55,.25)'); g.addColorStop(1, 'rgba(150,60,55,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  // the ear's fold
  _MS_line(c, [[76, -87], [80, -97], [84, -100], [88, -93]], _MS_P.ear, 2.6, .8);
  // brows
  _MS_line(c, [[-43, -173], [-31, -180], [-21, -177]], _MS_P.brow, 5, .9);
  _MS_line(c, [[25, -170], [38, -167], [49, -156]], _MS_P.brow, 5, .9);
  c.save(); thru(c, _MS_FACE, { k: .85 }); c.clip(); _MS_eyes(c, clamp(ch.eyesOpen ?? 1, 0, 1.6)); c.restore();
  // the nose: a small rounded nub in a slightly darker skin between the lenses, its 'c'-curve round its far side
  c.fillStyle = _MS_P.nub; c.beginPath(); c.ellipse(-13.5, -112, 7, 5.5, 0, 0, Math.PI * 2); c.fill();
  _MS_line(c, [[-5, -117.5], [-12, -119.5], [-19, -118], [-22.5, -113], [-20, -108], [-15, -106], [-11, -105.5]], _MS_P.nose, 2.8, .8);
  _MS_mouth(c, ch.mouthOpen ?? 1);
  // the glasses: two plum rings (the far one narrower), the bridge, and the arm back into her hair over the ear
  c.strokeStyle = _MS_P.frame; c.lineCap = 'round';
  c.lineWidth = 4.3; c.beginPath(); c.ellipse(-42.4, -139.4, 26.8, 29.3, .17, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.ellipse(28.7, -124.7, 29.6, 29.8, 0, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 3.6; c.beginPath(); c.moveTo(-17, -129.5); c.quadraticCurveTo(-8.5, -133, -.5, -130.5); c.stroke();
  c.lineWidth = 3.2; c.beginPath(); c.moveTo(57.5, -118.5); c.lineTo(88, -115.5); c.stroke();
  // the pink clip in her hair: a long loop, its hole showing her hair
  c.save(); c.translate(85.7, -181); c.rotate(-.5);
  _MS_f(c, [[-16.5, 0, 1], [-8, -5.5], [4, -7.6], [13.5, -6.5], [17, -2], [16.5, 3], [12, 7], [2, 7.5], [-8, 5.5]], _MS_P.clip, .9);
  c.strokeStyle = _MS_P.clipRim; c.lineWidth = 1.2; c.stroke();
  _MS_f(c, [[-12, .6, 1], [-4, -2.8], [6, -4.4], [12.5, -2.8], [13, 1.5], [8, 4.2], [-3, 3.6]], _MS_P.clipHole, .9);
  c.restore();
}

// ---- her body ----
function _MS_legs(c) {
  // jeans: two legs from under the tee, a narrow gap between them below the crotch
  _MS_f(c, [[-44, 62, 1], [59, 62, 1], [59.5, 100], [60.3, 150], [60.5, 208, 1], [44, 211], [21.5, 210, 1], [7, 128.5, 1], [-6, 210, 1], [-28, 211], [-45, 206, 1], [-44, 160], [-43.9, 110]], _MS_P.jeans, .6);
  _MS_line(c, [[2, 125], [-3, 165], [-8, 206]], _MS_P.jeansDeep, 2.6);
  _MS_line(c, [[-3, 86], [-2, 104], [4, 117]], _MS_P.jeansDeep, 2.2);
  _MS_line(c, [[-43, 86], [-38, 95], [-30, 100]], _MS_P.jeansDeep, 2.2);
  _MS_line(c, [[33, 86], [40, 97], [58, 103]], _MS_P.jeansDeep, 2.2);
  // the rolled cuffs
  for (const [pts, fold] of [[[[-47.5, 206], [-46.5, 218], [-40, 224.5], [-24, 226.5], [-12, 226], [-6, 219], [-5, 208], [-26, 211.5]], [[-46.5, 207], [-26, 212], [-5, 209]]],
    [[[21, 205], [21.5, 219], [27.5, 226.5], [44, 228], [56, 226], [62.5, 219], [62.5, 204], [44, 210.5]], [[21, 206], [44, 211.5], [62, 205]]]]) {
    _MS_f(c, pts, _MS_P.cuff, .8);
    _MS_line(c, fold, _MS_P.cuffDeep, 2, .8);
  }
  // the trainers: red uppers, white toe caps and soles, thin white laces
  _MS_f(c, [[-12, 225], [-28, 223.5], [-40, 224], [-49, 231], [-60, 236], [-70, 241.5], [-74.5, 249], [-74, 258], [-68, 263], [-58, 265], [-40, 262.5], [-24, 261], [-14, 258], [-11.5, 251]], _MS_P.red, .8);
  _MS_f(c, [[-59, 236.5], [-66, 238.5], [-71.5, 243], [-74.2, 248.5], [-74.5, 254], [-73, 259.5], [-67, 263.5], [-58, 264.5], [-50, 263], [-46.5, 259], [-47.3, 254], [-48.6, 250], [-50.5, 246], [-53.5, 242], [-57, 238.5]], _MS_P.sole, .8);
  _MS_f(c, [[-47, 258.5], [-35, 258.6], [-25, 257.5], [-18, 255], [-14, 251.5], [-12, 254], [-13.5, 258], [-20, 260.5], [-32, 262.5], [-46, 263.5]], _MS_P.sole, .7);
  _MS_line(c, [[-73, 259], [-66, 263.2], [-50, 263.6], [-30, 261.5], [-15, 258]], _MS_P.soleShade, 2.4, .7);
  _MS_line(c, [[-47, 233], [-40, 235], [-34, 237.5]], _MS_P.lace, 2.2, .7);
  _MS_line(c, [[-46, 240.5], [-39, 242], [-32, 244.5]], _MS_P.lace, 2.2, .7);
  _MS_f(c, [[28, 226], [57.5, 226], [59, 232], [64, 238], [69, 243], [74.5, 248.5], [77.3, 254], [77.2, 262], [74, 267.5], [66, 270], [50, 270.5], [42, 268.5], [35, 263], [30.5, 257], [28, 251]], _MS_P.red, .8);
  _MS_f(c, [[69, 244], [62, 245], [55, 246.5], [49.5, 249], [45.6, 252.5], [43.6, 257], [42.7, 261.5], [43.5, 266], [47, 269.5], [58, 270.8], [70, 269.5], [75.5, 266], [77.3, 260], [77, 253.5], [74.5, 248.5]], _MS_P.sole, .8);
  _MS_f(c, [[28, 249.5], [31.5, 252], [35.5, 256], [40.5, 260], [43, 265], [42, 268.5], [37, 264.5], [32, 259.5], [29, 255]], _MS_P.sole, .7);
  _MS_line(c, [[31, 258], [40, 266.5], [50, 270.5], [66, 270.5], [73, 268]], _MS_P.soleShade, 2.4, .7);
  _MS_line(c, [[40, 237.5], [47.5, 235], [55, 233.5]], _MS_P.lace, 2.2, .7);
  _MS_line(c, [[41, 244.5], [49, 242.5], [56.5, 241]], _MS_P.lace, 2.2, .7);
}
// the neck, from under her chin (moving with her head, so it bends) to under the collar (with her body)
const _MS_NECKPTS = [[-8, -72], [34.5, -72], [34.5, -57], [34.5, -46], [33, -38], [31, -28], [-1, -28], [-3, -36], [-5, -45], [-6, -55]];
const _MS_NECKSHADE = [[35, -58], [20, -53], [-8, -55], [-4, -50], [-2, -45], [17, -43], [34.5, -48]];
function _MS_neck(c, HM, lift) {
  const on = pts => pts.map(q => { const w = clamp((-33 - q[1]) / 15), h = _MS_at(HM, q); return [lerp(q[0], h[0], w), lerp(q[1] + lift, h[1], w)]; });
  _MS_f(c, on(_MS_NECKPTS), _MS_P.skin, .5);
  _MS_f(c, on(_MS_NECKSHADE), _MS_P.skinDeep, .7);
}
// the tee: its body and its pink stripes, which curve round her toward her far side
const _MS_TEE = [[-14, -44], [-8, -46], [-5, -42], [-3, -37.5], [0, -34.5], [4, -32.7], [12, -31.4], [20, -31.8], [24, -33.2], [28, -35.3], [32, -38], [35, -42], [37, -50], [60, -45], [80, -31], [74, -18], [62, 0], [57.5, 10], [57.5, 40], [57.8, 62], [58, 81, 1], [52, 82.8], [44, 84], [36, 84.7], [28, 85.3], [4, 85.3], [-12, 84], [-20, 82.8], [-28, 80.2], [-36, 78.3], [-45.2, 76.5, 1], [-45.2, 68], [-43.9, 62], [-43.3, 56], [-42, 50], [-40.7, 44], [-39.5, 38], [-38.8, 32], [-38.2, 22], [-36, 0], [-34, -20], [-34, -33], [-22, -40]];
function _MS_tee(c) {
  _MS_f(c, _MS_TEE, _MS_P.tee, .5);
  c.save(); thru(c, _MS_TEE, { k: .5 }); c.clip();
  const off = [[-75, -14.5], [-60, -10.5], [-45, -7.5], [-30, -4.9], [-15, -2.9], [0, -1], [15, 0], [30, .15], [45, .3], [90, .6]];
  for (const [yc, hw] of [[-19.75, 4.1], [1.3, 4.1], [21.35, 4.1], [41.05, 4.2], [64.6, 3.7], [81.85, 3.4]]) {
    _MS_f(c, [...off.map(([x, o]) => [x, yc + o - hw]), ...off.slice().reverse().map(([x, o]) => [x, yc + o + hw])], _MS_P.stripe, .5);
  }
  c.restore();
}
// a sleeve: cream with stripes along its hem; cloth sewn to her shoulder and wrapped round her upper arm, so near its hem
// it turns with the arm (upR) and near the seam it stays with her body, eased between (sw: the offsets from the hem)
function _MS_sleeve(c, S, A) {
  const [P, Q] = A.hem, len = Math.hypot(Q[0] - P[0], Q[1] - P[1]), dx = (Q[0] - P[0]) / len, dy = (Q[1] - P[1]) / len;
  let nx = dy, ny = -dx;
  if (ny > 0) { nx = -nx; ny = -ny; }
  const on = q => {
    const o = (q[0] - P[0]) * nx + (q[1] - P[1]) * ny, u = clamp((o - A.sw[0]) / (A.sw[1] - A.sw[0])), w = 1 - u * u * (3 - 2 * u), r = skelAt(S, 'upR', q);
    const p = [lerp(q[0], r[0], w), lerp(q[1], r[1], w)];
    return q.length > 2 ? [...p, q[2]] : p;
  };
  const shape = A.sleeve.map(on);
  _MS_f(c, shape, _MS_P.tee, .5);
  c.save(); thru(c, shape, { k: .5 }); c.clip();
  // the stripes parallel to the hem, each edge carried the way the cloth there is
  for (const [o0, o1] of A.bands) {
    const q = [[P[0] - dx * 30 + nx * o0, P[1] - dy * 30 + ny * o0], [Q[0] + dx * 30 + nx * o0, Q[1] + dy * 30 + ny * o0], [Q[0] + dx * 30 + nx * o1, Q[1] + dy * 30 + ny * o1], [P[0] - dx * 30 + nx * o1, P[1] - dy * 30 + ny * o1]];
    _MS_f(c, q.map(on), _MS_P.stripe, 0);
  }
  c.restore();
}

// ---- her arms on bones ----
// each: the upper arm from the shoulder joint (inside the sleeve) to the elbow, the forearm from the elbow to the middle
// of the hand (where the hand channels move it from)
const _MS_ARMS = {
  L: {
    K: skel({ up: { from: [-41, -26], to: [-66, 21] }, fore: { parent: 'up', from: [-66, 21], to: [-139, -4] } }),
    arm: [[-40, -24], [-52, -16], [-59, -8], [-66, -1], [-73, 0], [-84, -2.5], [-95, -5], [-105, -6.5], [-114, -8.5], [-122, -12], [-129, -14], [-134, -6], [-132, 6], [-124, 11.5], [-112, 17.5], [-104, 21.8], [-92, 27.5], [-80, 31.5], [-70, 32.5], [-62, 31], [-52, 26], [-42, 19.5], [-34, 6], [-34, -14]],
    crease: [[-66, 4], [-72, 9]],
    sleeve: [[-29, -35.5], [-40, -29.7], [-48.3, -23.3], [-55, -18.6], [-61.3, -11, 1], [-57.5, -4], [-53.5, 2], [-48.5, 8], [-43.5, 14], [-38, 20.5, 1], [-34.5, 12], [-33, -1], [-31, -11], [-31.3, -22]],
    hem: [[-61.3, -11], [-38, 20.5]], bands: [[5.5, 13.5], [20.5, 27.5]], sw: [10, 30],
    // the pointing hand as drawn: the index finger out, the others curled under the thumb
    hand: [[-126, -17], [-134, -20.5], [-150, -21.8], [-162, -22.2], [-167.5, -21.5], [-170.5, -18.5], [-169, -15], [-162, -13.5], [-155, -12.5], [-153.5, -11, 1], [-152.5, -3], [-152, 5], [-148.5, 10.5], [-140, 12.3], [-132, 12.3], [-123, 11], [-120, 0]],
    // its curled fingers in shade, three segments stacked under the thumb
    dark: [[-153.5, -11], [-146, -12.5], [-140, -8.5], [-136.5, -2], [-135.5, 5], [-136, 11.5], [-142, 12.4], [-149.5, 10.6], [-152.2, 5], [-152.8, -3]],
    segs: [[[-152, -6.5], [-146, -7.6], [-140.5, -6.2], [-139.5, -2.8], [-145.5, -1.4], [-151.5, -1.6]], [[-152, .4], [-145.5, -.3], [-139.8, .9], [-139.4, 4.4], [-145.5, 5.2], [-151.6, 4.8]], [[-151, 6.9], [-145.5, 6.7], [-140.6, 7.8], [-141, 10.6], [-146, 11.1], [-149.6, 10.1]]],
    thumbRest: [[-151, -14.5], [-146, -16.2], [-141, -13], [-137.5, -7], [-137.8, -4.2], [-140.5, -5.5], [-144, -9], [-149, -11.5]],
    folds: [[[-150, -11.8], [-144.5, -9.5], [-140, -5.2]]],
    rest: 'point', thumb: 1, pole: [-100, 80],
  },
  R: {
    K: skel({ up: { from: [72, -27], to: [105, 27] }, fore: { parent: 'up', from: [105, 27], to: [46, 64] } }),
    arm: [[84, -12], [100, -8], [104, 0], [108.5, 7], [113, 14], [116, 21], [116.5, 27], [115, 33], [111.5, 39], [104, 47.5], [96, 56], [90, 62], [83, 68.5], [76, 74], [69, 78], [62, 72], [62, 56], [66, 49.5], [71, 44], [75.5, 38], [79.5, 32], [81.5, 27], [80, 23], [76.5, 19.5], [74, 10], [76, -2]],
    crease: [[84, 27], [92, 25]],
    sleeve: [[37, -49], [46, -44.5], [54, -40], [62, -36.3], [70, -32.5], [76, -29.6], [79.5, -28.2], [82.5, -24], [88.5, -18.8], [94, -14.5], [98.5, -11.5], [99.5, -5, 1], [92, 3], [85, 10.5], [79, 17], [75, 21.5, 1], [70, 21.5], [64, 15], [57.5, 8], [51, 0], [47, -12], [46, -24], [48, -34]],
    sw: [16, 50], hem: [[99.5, -5], [75, 21.5]], shade: [[74.5, 21.5], [97.5, -4.5], [97.5, 0], [88, 10.5], [81, 19], [79, 24.5], [76, 24.5]], bands: [[8.5, 17.5], [27.5, 36.5], [46, 55]],
    // the hand on her hip as drawn: the back of it, its fingers spread over her hip toward the frame's left
    hand: [[66, 50], [60, 51], [57, 48], [48, 47], [40, 47.2], [34.5, 49.5], [29.5, 53], [28.5, 56], [31, 57.8], [37, 58.3, 1], [32.5, 61.5], [30.3, 66], [30.3, 71], [32.5, 74], [39.5, 73.5, 1], [39.5, 77], [38.5, 80], [40.5, 83.3], [44.5, 82.5], [48.5, 79], [51, 77.3, 1], [56, 77.3], [58, 80], [66, 80], [72, 77.5], [74, 66]],
    folds: [[[47, 57], [40, 58], [35, 58.3]], [[46, 66], [38.5, 66.8], [32, 67.5]], [[48, 74], [42.5, 74.5]]],
    rest: 'rest', thumb: -1, pole: [100, 80],
  },
};
// matrices [a, b, c, d, e, f]: a product (b first), a turn, a stretch by k along the unit r, a move
const _MS_mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const _MS_rot = a => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
const _MS_str = (r, k) => [1 + (k - 1) * r[0] * r[0], (k - 1) * r[0] * r[1], (k - 1) * r[0] * r[1], 1 + (k - 1) * r[1] * r[1], 0, 0];
const _MS_mv = (x, y) => [1, 0, 0, 1, x, y];
// a bone taken from its rest p0→q0 onto p1→q1: turned, and stretched along itself only (its width kept)
function _MS_bone(p0, q0, p1, q1) {
  const r = [q0[0] - p0[0], q0[1] - p0[1]], v = [q1[0] - p1[0], q1[1] - p1[1]], lr = Math.hypot(r[0], r[1]) || 1, lv = Math.hypot(v[0], v[1]);
  const a = Math.atan2(v[1], v[0]) - Math.atan2(r[1], r[0]);
  return { m: _MS_mul(_MS_mv(p1[0], p1[1]), _MS_mul(_MS_rot(a), _MS_mul(_MS_str([r[0] / lr, r[1] / lr], lv / lr), _MS_mv(-p0[0], -p0[1])))), a };
}
// the arm reaching for where the hand channels put its hand (a two-bone limb, skelPose's reach seen in depth): the elbow
// goes the side its pole says (out and down, as drawn at rest), and where the hand crosses from one side to the other the
// elbow swings round toward the viewer, both bones foreshortened, so it never jumps. The hand rides on the forearm's end,
// turned with it, never squashed; the sleeve turns with the upper arm (upR), unstretched. As drawn: every bone still.
const _MS_ID = [1, 0, 0, 1, 0, 0];
function _MS_pose(A, hx, hy) {
  const K = A.K;
  if (!hx && !hy) return { K, M: { up: _MS_ID, upR: _MS_ID, fore: _MS_ID, hand: _MS_ID }, angles: { up: 0, fore: 0 }, away: 0 };
  const S0 = K.up.from, E0 = K.up.to, H0 = K.fore.to, l1 = K.up.len, l2 = K.fore.len;
  const T = [H0[0] + hx * _MS_H, H0[1] + hy * _MS_H], dx = T[0] - S0[0], dy = T[1] - S0[1], d = Math.max(1e-3, Math.hypot(dx, dy)), ux = dx / d, uy = dy / d;
  const dd = clamp(d, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3), cA = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1), sA = Math.sqrt(1 - cA * cA);
  // which side: the hand's direction against the pole's, eased over a band either side of it
  const pl = Math.hypot(A.pole[0], A.pole[1]), side = (ux * A.pole[1] - uy * A.pole[0]) / pl, w = clamp(.5 + side / .7), th = Math.PI * w * w * (3 - 2 * w);
  const ex = S0[0] + l1 * (cA * ux + sA * Math.cos(th) * uy), ey = S0[1] + l1 * (cA * uy - sA * Math.cos(th) * ux), R = [S0[0] + dd * ux, S0[1] + dd * uy];
  const up = _MS_bone(S0, E0, S0, [ex, ey]), fore = _MS_bone(E0, H0, [ex, ey], R);
  return { K, M: { up: up.m, upR: _MS_mul(_MS_mv(S0[0], S0[1]), _MS_mul(_MS_rot(up.a), _MS_mv(-S0[0], -S0[1]))), fore: fore.m, hand: _MS_mul(_MS_mv(R[0], R[1]), _MS_mul(_MS_rot(fore.a), _MS_mv(-H0[0], -H0[1]))) }, angles: { up: up.a, fore: fore.a - up.a }, away: clamp(Math.hypot(hx, hy) / 6) };
}
// moved from where it is drawn, an arm and its hand cast a soft shade round them, so they read over her face or her other arm
function _MS_shade(c, S) {
  if (!(S.away > 0)) return;
  const m = c.getTransform(), dev = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  c.shadowColor = `rgba(85,35,20,${.42 * S.away})`; c.shadowBlur = 5 * dev;
}
function _MS_arm(c, A, S) {
  c.save(); _MS_shade(c, S); _MS_f(c, skin(S, A.arm, { soft: 16, only: ['up', 'fore'] }), _MS_P.skin, .8); c.restore();
  if (A.shade) _MS_f(c, A.shade.map(q => skelAt(S, 'upR', q)), _MS_P.armShade, .6);
  // the elbow's crease, as drawn while the elbow bends as drawn, fading as it opens or folds away from that
  const k = clamp(1 - Math.abs(S.angles.fore || 0) / .5);
  if (k > 0) { c.save(); c.globalAlpha *= k; _MS_line(c, skin(S, A.crease, { soft: 16, only: ['up', 'fore'] }), _MS_P.skinShade, 2.2); c.restore(); }
}
// the hand's shapes away from rest, in its own frame: u along the forearm (to the fingertips), v toward the thumb
const _MS_FIST = [[-13, -12], [-2, -14.5], [9, -13], [15, -8], [16.5, 0], [15, 8], [10, 13], [0, 14.5], [-10, 13.5], [-14, 8]];
const _MS_THUMBOVER = [[-8, 11], [3, 13.5], [11, 10], [12.5, 5], [4, 5.5], [-6, 6.5]];
const _MS_INDEX = [[9, 3], [26, 2.5], [33, 4], [35.5, 7], [32, 10], [12, 11]];
const _MS_PALM = [[-14, -12], [0, -15], [12, -13], [17, -6], [17, 6], [12, 12], [0, 14], [-13, 12]];
const _MS_THUMBOUT = [[-6, 10], [3, 12], [13, 20], [12.5, 25.5], [6.5, 25], [-3, 17]];
const _MS_THUMBUP = [[-6, 9], [-7.5, 24], [-4, 30.5], [2.5, 30], [5.5, 23], [5, 9]];
// pass 0 draws the hand (a tablet's hand is a fist behind it), pass 1 her tablet and the thumb over its edge, over both hands
function _MS_hand(c, A, S, shape, hold, t, pass) {
  const H0 = A.K.fore.to, E0 = A.K.fore.from, H = skelAt(S, 'hand', H0), E = skelAt(S, 'fore', E0);
  const ln = Math.hypot(H[0] - E[0], H[1] - E[1]) || 1, ux = (H[0] - E[0]) / ln, uy = (H[1] - E[1]) / ln;
  // its frame: u along the forearm, v toward the thumb (a left and a right hand mirror each other)
  const vx = -uy * A.thumb, vy = ux * A.thumb, at = ([u, v]) => [H[0] + u * ux + v * vx, H[1] + u * uy + v * vy];
  // a frame upright on the screen, its fingers toward her middle as drawn (each hand its own side, so it never flips):
  // for a thumbs-up and for what she holds
  const side = A.thumb, up = ([u, v]) => [H[0] + u * side, H[1] - v];
  const creases = (pts, map, col = _MS_P.skinShade, w = 2) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; for (const p of pts) { thru(c, p.map(map), { open: true, k: .8 }); c.stroke(); } };
  const fist = map => { c.save(); _MS_shade(c, S); _MS_f(c, _MS_FIST.map(map), _MS_P.skin, .9); c.restore(); creases([[[9, -8], [15.5, -7]], [[10, -2], [16.5, -1]], [[9, 4], [15.5, 5]]], map); _MS_f(c, _MS_THUMBOVER.map(map), _MS_P.skin, .9); creases([[[-6, 7], [4, 6], [11.5, 5.5]]], map); };
  if (pass === 1 && hold !== 'tablet') return;
  if (hold === 'magnifier') {
    // a round blue-glass lens in a darker rim on a dark handle, the handle in her fist, tilted away from her
    c.save(); c.translate(H[0], H[1]); c.rotate(-side * .2);
    c.fillStyle = _MS_P.handle; rr(c, -4, -30, 8, 56, 4); c.fill();
    c.fillStyle = _MS_P.rimDeep; c.beginPath(); c.arc(0, -56, 27, 0, Math.PI * 2); c.fill();
    c.fillStyle = _MS_P.rim; c.beginPath(); c.arc(0, -56, 25, 0, Math.PI * 2); c.fill();
    c.fillStyle = _MS_P.glass; c.beginPath(); c.arc(0, -56, 19.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(8, -64, 3.6, 6, .35, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(11.5, -51, 2.2, 3.4, .35, 0, Math.PI * 2); c.fill();
    c.restore();
    fist(up);
    return;
  }
  if (hold === 'tablet') {
    // her tablet held by its near edge, level on the screen: across her in front of her middle, or reaching on past her
    // hand the way her forearm points when her hand is out to her side (sliding between the two, never jumping)
    const toMid = clamp((10 - H[0]) / 40, -1, 1), far = clamp((Math.abs(H[0] - 10) - 70) / 40), dir = lerp(toMid, clamp(ux * 3, -1, 1), far);
    const cx = H[0] + dir * 58, cy = H[1] + 4, pulse = .85 + .15 * Math.sin(t * 2.4);
    if (pass !== 1) { fist(at); return; }
    const quad = [[-66, -38, 1], [64, -46, 1], [60, 44, 1], [-62, 48, 1]].map(([x, y, k]) => [cx + x, cy + y, k]);
    _MS_f(c, quad.map(([x, y]) => [x + (x > cx ? 3 : -3), y + (y > cy ? 4 : -3), 1]), _MS_P.tabletEdge, 0);
    _MS_f(c, quad, _MS_P.tabletRim, 0);
    _MS_f(c, [[-58, -31, 1], [57, -38, 1], [53, 37, 1], [-55, 41, 1]].map(([x, y, k]) => [cx + x, cy + y, k]), _MS_P.tablet, 0);
    const g = c.createRadialGradient(cx, cy, 3, cx, cy, 34); g.addColorStop(0, `rgba(140,230,235,${.55 * pulse})`); g.addColorStop(1, 'rgba(140,230,235,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 34, 0, Math.PI * 2); c.fill();
    c.save(); c.shadowColor = _MS_P.glow; c.shadowBlur = 10 * pulse; c.fillStyle = _MS_P.glow; c.beginPath(); c.ellipse(cx, cy, 8, 10, -.1, 0, Math.PI * 2); c.fill(); c.restore();
    // her thumb over its edge
    _MS_f(c, [[-4, 8], [8, 9], [14, 4], [8, 1], [-4, 2]].map(([u, v]) => [H[0] + dir * (u + 4), H[1] - 6 + v * .9]), _MS_P.skin, .9);
    return;
  }
  const s = shape === 'rest' || shape === A.rest ? 'rest' : shape;
  if (s === 'rest') {
    const on = q => q.length > 2 ? [...skelAt(S, 'hand', q), q[2]] : skelAt(S, 'hand', q);
    c.save(); _MS_shade(c, S); _MS_f(c, A.hand.map(on), _MS_P.skin, .9); c.restore();
    if (A.dark) { _MS_f(c, A.dark.map(on), _MS_P.fold, .8); for (const g of A.segs) _MS_f(c, g.map(on), _MS_P.finger, .8); _MS_f(c, A.thumbRest.map(on), _MS_P.skin, .8); }
    creases(A.folds, on, _MS_P.fold, 2.8);
  } else if (s === 'open') {
    c.save(); _MS_shade(c, S); _MS_f(c, _MS_PALM.map(at), _MS_P.skin, .9); c.restore();
    c.fillStyle = _MS_P.skin;
    // four fingers spread a little from the palm's edge, rounded at their tips
    for (const [v0, len, a] of [[9, 19, .2], [3, 22, .07], [-3, 21, -.07], [-9, 17, -.22]]) {
      const pts = [[0, -3.4], [len - 2, -3.3], [len + 1.5, -1.6], [len + 1.5, 1.6], [len - 2, 3.3], [0, 3.4]].map(([u, v]) => [10 + u * Math.cos(a) - v * Math.sin(a), v0 + u * Math.sin(a) + v * Math.cos(a)]);
      thru(c, pts.map(at), { k: .7 }); c.fill();
    }
    _MS_f(c, _MS_THUMBOUT.map(at), _MS_P.skin, .9);
    creases([[[-2, -6], [9, -5]], [[-2, 3], [8, 4]]], at);
  } else if (s === 'thumb') {
    c.save(); _MS_shade(c, S); _MS_f(c, _MS_FIST.map(up), _MS_P.skin, .9); c.restore();
    creases([[[9, -8], [15.5, -7]], [[10, -2], [16.5, -1]], [[9, 4], [15.5, 5]]], up);
    _MS_f(c, _MS_THUMBUP.map(up), _MS_P.skin, .9);
    creases([[[-5, 9], [4, 9.5]]], up);
  } else if (s === 'point') {
    c.save(); _MS_shade(c, S); _MS_f(c, _MS_INDEX.map(at), _MS_P.skin, .9); _MS_f(c, _MS_FIST.map(at), _MS_P.skin, .9); c.restore();
    creases([[[9, -8], [15.5, -7]], [[10, -2], [16.5, -1]]], at);
    _MS_f(c, _MS_THUMBOVER.map(at), _MS_P.skin, .9);
  } else fist(at);
}

function _MSDraw(c, p, ch, x) {
  const inn = ch.in ?? 1;
  if (inn <= 0) return;
  const t = x.t ?? 0, idle = p.idle ?? 1, flip = (p.flip ?? 0) >= .5, sx = flip ? -1 : 1, rad = d => d * Math.PI / 180;
  // the hands as the frame has them: flipped, her drawn left hand (the pointing one) is the frame's right
  const scr = s => ({ x: sx * (ch[`hand${s}X`] ?? 0), y: ch[`hand${s}Y`] ?? 0, shape: p[`hand${s}`] ?? 'rest', hold: p[`hold${s}`] ?? 'none' });
  const hands = { L: scr(flip ? 'R' : 'L'), R: scr(flip ? 'L' : 'R') };
  c.save();
  c.globalAlpha *= clamp(inn * 1.4);
  if (flip) c.scale(-1, 1);
  // a soft lavender shadow under her on the ground, smaller as she rises off it
  const bx = sx * (ch.bodyX ?? 0) * _MS_H, by = (ch.bodyBob ?? 0) * _MS_H, rise = clamp(-by / 120, 0, .6);
  c.save(); c.translate(2 + bx, 263); c.scale(1 - rise * .5, .16 * (1 - rise * .5));
  const g = c.createRadialGradient(0, 0, 8, 0, 0, 105); g.addColorStop(0, _MS_P.shadow); g.addColorStop(1, 'rgba(150,120,190,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 105, 0, Math.PI * 2); c.fill(); c.restore();
  // her body on the ground: its tilt about her feet, its move; she breathes (idle): her torso rises a little, her head more
  c.translate(bx, by);
  c.translate(_MS_FEET[0], _MS_FEET[1]); c.rotate(sx * rad(ch.bodyTilt ?? 0)); c.translate(-_MS_FEET[0], -_MS_FEET[1]);
  const breath = Math.sin(t * 1.9) * 1.2 * idle, lift = -breath * .5;
  const tip = sx * rad(ch.headTilt ?? 0) + Math.sin(t * 1.3) * .01 * idle;
  const HM = _MS_mat(sx * (ch.headX ?? 0) * _MS_H, (ch.headBob ?? 0) * _MS_H - breath, tip, _MS_NECK[0], _MS_NECK[1]);
  _MS_legs(c);
  _MS_neck(c, HM, lift);
  c.save(); c.translate(0, lift);
  _MS_tee(c);
  // her arms: the far one (the frame's left, turned away) behind her head, the near one in front of her hair
  const S = {}, limb = k => { const A = _MS_ARMS[k]; _MS_arm(c, A, S[k]); _MS_sleeve(c, S[k], A); _MS_hand(c, A, S[k], hands[k].shape, hands[k].hold, t * idle, 0); };
  for (const k of ['L', 'R']) S[k] = _MS_pose(_MS_ARMS[k], hands[k].x, hands[k].y);
  limb('L');
  c.restore();
  // her head on its neck
  c.save(); c.transform(HM[0], HM[1], HM[2], HM[3], HM[4], HM[5]);
  _MS_hair(c);
  _MS_face(c, ch);
  c.restore();
  c.save(); c.translate(0, lift);
  limb('R');
  // a tablet over both hands
  for (const k of ['L', 'R']) _MS_hand(c, _MS_ARMS[k], S[k], hands[k].shape, hands[k].hold, t * idle, 1);
  c.restore();
  c.restore();
}

// ---- pose kneel (was maya-kneel.js) ----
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

function _MKDraw(c, p, ch, x) {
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

// ---- pose desk (was maya-desk.js) ----
// ref: picture 8 x 7.5–60.5, y 19–100
// Maya at her desk (plan picture 8), drawn by hand from the measure "maya-desk": each part a whole shape through its
// regions' points (thru), back to front, in the picture's colours. The furniture stays put: the wooden chair behind
// her, the desk in front of her with the open notebook, a yellow pencil and her tablet on its stand. She is her body,
// which tilts about her seat on the chair and moves (bodyTilt, bodyX, bodyBob); her head turns about her neck
// (headTilt, headX, headBob); her eyes and mouth open by eyesOpen and mouthOpen (1 as drawn: the share of the eyes'
// white showing, and of her frowning mouth's dark line). Her right hand (the frame's left) writes on the notebook with
// a blue pencil, on two bones from her shoulder: it stays on the page however her body moves, and write (0 → 1) is
// one stroke: the pencil lifts back along the line, then writes forward to where it is drawn. Her other hand holds a
// magnifying glass up by her temple and goes with her body. Lengths in channels are % of her height (the measure is
// 456 high, her hidden legs to the frame's foot); at rest she is the picture.
const _MD = {
  shadow: 'rgba(120,90,70,.3)',
  hair: '#391f19', hairLit: '#55302a',
  skin: '#a0653f', skinShade: '#99603d', skinDeep: '#7a4428', crease: '#7b4824', blush: 'rgba(170,72,60,.45)', hairline: '#875439', earLine: '#80492a',
  neck: '#a06947', neckShade: '#8a502e', armShade: '#8e5b3b',
  frame: '#7a3a42', white: '#e4ddd5', iris: '#4a2715', pupil: '#2e170c', brow: '#3d1a14', mouth: '#7b4220',
  clip: '#c27f92', clipDeep: '#5a2230',
  tee: '#e3dcbe', stripe: '#cd8088',
  jeans: '#44737b',
  chair: '#d09f71', chairSide: '#9a684b', post: '#555a62', postLit: '#71777e', seat: '#936144',
  top: '#dbaf7f', front: '#b37e58', end: '#986445', under: '#7d5238', deskShadow: '#ae7c61', leg: '#535055', legLit: '#6f737b',
  page: '#e7dec6', pageEdge: '#bdaa92', pageLine: '#b3ab94', fold: '#d2c6aa', picture: '#d8bf96', cover: '#9a4b4f', coverDeep: '#7e3a40',
  tablet: '#3b3e4a', stand: '#545764', rim: '#757580', cam: '#262934',
  pencil: '#6a83a0', pencilLit: '#7790ab', wood: '#d1a881', lead: '#3a2a22',
  yellow: '#df983f', yellowDeep: '#bb8252', eraser: '#c56d71', ferrule: '#b7a9a0',
  ring: '#6178ae', ringShade: '#5d5a6e', ringDeep: '#425474', glass: '#9aa59f', glassLit: '#b7c2b9', glassDark: '#5b646f', handle: '#4a5fb0',
};
const _MDf = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _MDline = (c, pts, col, w, k = 1) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; thru(c, pts, { open: true, k }); c.stroke(); };
// 1% of her height in her units, and the pivots: her neck, her seat on the chair (behind the desk)
const _MD_H = 4.56, _MD_NECK = [-68, -3], _MD_SEAT = [-62, 195];
const _MDat = (m, q) => [m[0] * q[0] + m[2] * q[1] + m[4], m[1] * q[0] + m[3] * q[1] + m[5]];
// her body's move as a matrix: turned about her seat by bodyTilt, then moved by bodyX, bodyBob; and its inverse
function _MDbody(ch) {
  const a = (ch.bodyTilt ?? 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), [kx, ky] = _MD_SEAT;
  return [cs, sn, -sn, cs, kx - cs * kx + sn * ky + (ch.bodyX ?? 0) * _MD_H, ky - sn * kx - cs * ky + (ch.bodyBob ?? 0) * _MD_H];
}
function _MDinv(m) { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; }

// ---- the furniture: the chair behind her, what shows under the desk, then the desk, the notebook, the pencil, the tablet
function _MDchair(c) {
  // the backrest: its darker edge, then its face (its right side runs on behind her); its metal post down behind the desk
  _MDf(c, [[-232, -17], [-180, -22], [-140, -20], [-130, 30], [-140, 86], [-218, 89], [-232, 85], [-240, 73], [-242, -3]], _MD.chairSide, .8);
  _MDf(c, [[-229, -4], [-224, -12], [-213, -16], [-180, -18], [-150, -16], [-118, -12], [-112, 40], [-116, 86], [-168, 87], [-213, 87], [-223, 80], [-230, 8]], _MD.chair, .8);
  c.fillStyle = _MD.post; c.fillRect(-201, 85, 13, 45);
  c.fillStyle = _MD.postLit; c.fillRect(-188, 85, 12, 45);
}
function _MDunder(c) {
  // under the desk: its legs, her jeans and the front of the chair's seat
  c.fillStyle = _MD.leg; c.fillRect(-258, 150, 25, 80); c.fillRect(-210, 150, 14, 50); c.fillRect(69, 185, 29, 45);
  c.fillStyle = _MD.legLit; c.fillRect(-246, 150, 9, 80); c.fillRect(212, 150, 26, 80);
  _MDf(c, [[-80, 200], [-40, 196], [10, 190], [48, 192], [50, 230], [-78, 230]], _MD.jeans, .6);
  _MDf(c, [[-215, 180], [-200, 180], [-165, 200], [-130, 214], [-130, 230], [-177, 230], [-212, 209]], _MD.seat, .6);
}
function _MDdesk(c) {
  // the desk's left end and front (its top's thickness), then its top
  _MDf(c, [[-259, 134], [-260, 155], [-256, 161], [-213, 187], [-172, 207], [-164, 214], [-139, 225], [-140, 197]], _MD.end, .5);
  _MDf(c, [[257, 141], [-140, 196, 1], [-139, 224], [-135, 227, 1], [-40, 213], [98, 193], [250, 169], [257, 166], [260, 158], [260, 147]], _MD.front, .6);
  _MDf(c, [[-260, 136], [-256, 132], [-183, 124], [-174, 118], [-158, 116], [-100, 110], [0, 102], [100, 98], [179, 116], [240, 132], [254, 136], [259, 140], [255, 143], [-140, 196, 1]], _MD.top, .5);
  // the shade of the notebook and the tablet on it
  _MDf(c, [[-176, 136], [-110, 171], [-19, 155], [-2, 155], [8, 151], [18, 151], [50, 162], [62, 162], [21, 149], [21, 145], [17, 143], [-6, 148], [-11, 152], [-18, 151], [-105, 167], [-110, 164], [-119, 163], [-134, 154], [-170, 138], [-171, 135]], _MD.deskShadow, .6);
}
function _MDnotebook(c) {
  // the open notebook: its pink-red cover, the edges of its pages, the two pages with their lines, the fold between
  _MDf(c, [[-171, 133], [-167, 121], [-150, 114], [-60, 102], [-30, 92], [4, 96], [33, 104], [30, 128], [24, 141], [-8, 151], [-18, 154], [-105, 168], [-120, 164], [-170, 139]], _MD.cover, .5);
  _MDf(c, [[-12, 145], [-4, 146], [2, 150], [-6, 154], [-16, 154]], _MD.coverDeep, .6);
  _MDf(c, [[-166, 121], [-103, 149], [-44, 133], [-24, 133], [-4, 139], [7, 130], [26, 123], [22, 131], [22, 140], [18, 143], [-6, 148], [-19, 146], [-42, 149], [-110, 163], [-113, 158], [-163, 134], [-166, 126]], _MD.pageEdge, .5);
  c.strokeStyle = 'rgba(150,135,110,.55)'; c.lineWidth = 1.5;
  for (const dy of [4, 8]) { thru(c, [[-163, 125 + dy], [-108, 152 + dy * .9], [-44, 137 + dy * .8], [-6, 142 + dy * .6], [20, 128 + dy]], { open: true }); c.stroke(); }
  _MDf(c, [[32, 105], [4, 97], [-27, 97], [-34, 93], [-45, 99], [-60, 103], [-90, 107], [-120, 111], [-150, 114], [-164, 118], [-165, 121, 1], [-103, 149], [-44, 133], [-24, 133], [-4, 139], [7, 130], [24, 125, 1]], _MD.page, .5);
  _MDf(c, [[-137, 122], [-134, 127], [-122, 129], [-97, 123], [-102, 116], [-124, 115]], _MD.picture, .6);
  for (const [a, b] of [[[-128, 132], [-60, 124]], [[-118, 139], [-48, 130]], [[-106, 145], [-58, 139]], [[-36, 113], [12, 104]], [[-30, 120], [18, 111]], [[-25, 127], [21, 118]], [[-19, 134], [19, 126]]]) {
    _MDline(c, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 1], b], _MD.pageLine, 1.8, .8);
  }
  _MDline(c, [[-31, 94], [-24, 112], [-15, 132], [-8, 146]], _MD.fold, 2, 1);
}
function _MDpencilOnDesk(c) {
  // the yellow pencil lying on the desk: pink eraser, metal band, yellow body, the sharpened wood and its lead
  _MDf(c, [[-203, 141], [-197, 140], [-147, 163], [-150, 173], [-205, 149]], _MD.yellow, .3);
  _MDf(c, [[-205, 149], [-150, 173], [-148, 168], [-200, 145]], _MD.yellowDeep, .3);
  _MDf(c, [[-150, 163], [-147, 163], [-130, 175], [-133, 177], [-150, 173]], _MD.wood, .3);
  _MDf(c, [[-136, 172], [-130, 175], [-133, 177], [-137, 177]], _MD.lead, .3);
  _MDf(c, [[-206, 140], [-200, 139], [-198, 148], [-204, 150], [-209, 145]], _MD.eraser, .6);
  _MDf(c, [[-200, 139], [-195, 141], [-194, 149], [-199, 149]], _MD.ferrule, .3);
}
function _MDtablet(c) {
  // her tablet from behind on its folded stand: the back, the stand below it, the light edge along its top and left side
  _MDf(c, [[40, 110], [169, 91], [188, 137], [62, 160]], _MD.stand, .2);
  _MDf(c, [[26, 151], [34, 122], [40, 110], [62, 160]], _MD.tablet, .2);
  _MDf(c, [[56, 46], [184, 33], [187, 39], [169, 91], [42, 109]], _MD.tablet, .2);
  _MDf(c, [[54, 44], [131, 31], [178, 29], [186, 33], [60, 48], [56, 54], [33, 122], [26, 151], [20, 149], [22, 131], [31, 103], [46, 57]], _MD.rim, .3);
  _MDline(c, [[42, 109], [105, 100], [169, 91]], '#30333e', 2, 1);
  c.fillStyle = _MD.cam; c.beginPath(); c.arc(179, 41, 3.2, 0, Math.PI * 2); c.fill();
}

// ---- Maya: her hair behind her, her tee and neck, the arm holding the magnifying glass, her face, the glass, the
// writing arm on the notebook
// the hair's outline: a curl between each pair of dips (the corners), its sides ending at her chin and shoulders, the
// neck clear between them; behind the magnifying glass it runs down to her hand (points 29–30 pass behind her neck)
const _MD_HAIR = [[30, -198], [15, -207], [-1, -206, 1], [-13, -222], [-22, -227], [-40, -228], [-58, -217, 1], [-72, -225], [-85, -225], [-95, -219], [-105, -202, 1], [-133, -205], [-154, -193], [-166, -176], [-169, -154, 1], [-188, -145], [-198, -132], [-199, -118], [-192, -104, 1], [-204, -94], [-209, -82], [-206, -61], [-184, -47, 1], [-184, -26], [-179, -18], [-162, -10], [-145, -14, 1], [-137, -2], [-125, 4], [-87, -6, 1], [-47, 0], [-6, 8], [4, 6], [10, -10, 1], [27, -12], [41, -23], [55, -63], [61, -70], [62, -100], [60, -135], [50, -160], [36, -175, 1]];
function _MDhair(c) {
  _MDf(c, _MD_HAIR, _MD.hair, .95);
  c.save(); c.strokeStyle = _MD.hairLit; c.globalAlpha *= .5; c.lineWidth = 2.5; c.lineCap = 'round';
  for (const [x, y, r, a] of [[-140, -170, 13, .4], [-175, -110, 12, 1.2], [-80, -205, 12, 0], [-20, -210, 12, -.2], [-185, -60, 11, 1.6], [-150, -25, 10, 1.9], [20, -180, 11, -.6], [-120, -195, 11, .2], [30, -40, 9, -1.2]]) {
    c.beginPath(); c.arc(x, y, r, a - 1.1, a + 1.1); c.stroke();
  }
  c.restore();
}
const _MD_TEE = [[-92, -4, 1], [-84, 9], [-70, 16], [-51, 14], [-46, 3, 1], [-10, 8], [5, 6], [17, 14, 1], [14, 34], [11, 54], [4, 57, 1], [-26, 49, 1], [-29, 70], [-31, 95], [-36, 170], [-150, 170], [-152, 100], [-124, 74], [-155, 50, 1], [-146, 30], [-131, 12], [-123, 5], [-98, -4]];
const _MD_STRIPES = [
  [[-24, 6], [-33, 4], [-34, 11], [-30, 19], [-31, 22], [-50, 25], [-78, 25], [-99, 20], [-102, 16], [-121, 5], [-126, 8], [-127, 12], [-108, 22], [-97, 30], [-68, 34], [-49, 34], [-29, 31], [-28, 19]],
  [[-142, 27], [-105, 46], [-106, 52], [-102, 50], [-88, 54], [-84, 47], [-80, 47], [-75, 55], [-29, 54], [-27, 56], [-27, 44], [-41, 46], [-87, 45], [-99, 42], [-104, 37], [-136, 20], [-138, 20]],
  [[-153, 43], [-151, 45], [-115, 63], [-114, 66], [-116, 69], [-114, 71], [-110, 70], [-73, 75], [-79, 66], [-106, 61], [-108, 56], [-111, 57], [-145, 38], [-149, 37]],
  [[-28, 75], [-28, 67], [-31, 66], [-66, 67], [-59, 76]],
  [[3, 6], [3, 20], [-5, 51], [-4, 54], [1, 56], [6, 45], [12, 14], [10, 8]],
  [[-6, 8], [-14, 7], [-23, 45], [-23, 47], [-19, 50], [-15, 50]],
];
function _MDtee(c) {
  // the neck first, under the collar: in the chin's shade at its top
  _MDf(c, [[-92, -22], [-92, -5], [-89, 8], [-80, 15], [-67, 20], [-51, 18], [-45, 8], [-45, -22]], _MD.neck, .8);
  _MDf(c, [[-91, -18], [-86, -14], [-86, -8], [-79, -3], [-63, 4], [-47, 4], [-46, -3], [-45, -18]], _MD.neckShade, .8);
  _MDf(c, _MD_TEE, _MD.tee, .5);
  c.save(); thru(c, _MD_TEE, { k: .5 }); c.clip();
  for (const s of _MD_STRIPES) _MDf(c, s, _MD.stripe, .5);
  c.restore();
}
// the arm raised to her temple: from under her sleeve to the elbow (behind the tablet), the forearm up to her fist
function _MDraisedArm(c) {
  _MDf(c, [[52, -50], [49, -40], [53, -32], [52, -21], [34, 20], [17, 16, 1], [14, 35], [11, 55, 1], [46, 56], [54, 44], [64, 40], [81, -24], [84, -40], [70, -50]], _MD.skin, .8);
  _MDf(c, [[17, 17], [22, 19], [20, 40], [17, 54], [11, 55], [14, 35]], _MD.armShade, .6);
}
// the magnifying glass in her fist: its blue handle, the ring, the glass (her hair seen through it), the fingers round it
function _MDmagnifier(c) {
  _MDf(c, [[66, -80], [79, -80], [79, -15], [77, -11], [68, -11], [66, -15]], _MD.handle, .4);
  _MDf(c, [[61, -79], [65, -75], [61, -71], [61, -67], [70, -65], [76, -66], [76, -70], [83, -69], [77, -72], [80, -79]], _MD.ring, .6);
  const RO = [66.3, -117.9, 35.2, 41.5], RI = [68.8, -117.8, 22, 33.5];
  c.save(); c.beginPath(); c.ellipse(RI[0], RI[1], RI[2], RI[3], 0, 0, Math.PI * 2); c.clip();
  c.fillStyle = _MD.glass; c.fillRect(44, -155, 52, 76);
  _MDf(c, [[55, -143], [49, -136], [47, -109], [50, -97], [58, -95], [52, -106], [60, -124]], _MD.glassDark, .7);
  _MDf(c, [[74, -149], [63, -148], [57, -141], [60, -138], [60, -124], [52, -105], [57, -99], [62, -101], [67, -106], [65, -140], [68, -143], [75, -138], [79, -140], [79, -146]], _MD.glassLit, .7);
  c.fillStyle = '#e8eee8'; c.beginPath(); c.ellipse(83.5, -129, 3, 9, -.1, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(80, -145, 2.5, 3.5, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  const ring = () => { c.beginPath(); c.ellipse(RO[0], RO[1], RO[2], RO[3], 0, 0, Math.PI * 2); c.ellipse(RI[0], RI[1], RI[2], RI[3], 0, 0, Math.PI * 2); };
  ring(); c.fillStyle = _MD.ring; c.fill('evenodd');
  // its shaded side: the left of the ring, out to its edge
  c.save(); ring(); c.clip('evenodd');
  c.beginPath(); c.ellipse(RO[0], RO[1], RO[2], RO[3], 0, 0, Math.PI * 2); c.ellipse(RO[0] + 4, RO[1], RO[2] - 3, RO[3] - 1.5, 0, 0, Math.PI * 2); c.fillStyle = _MD.ringShade; c.fill('evenodd');
  c.restore();
  // the dark rim inside it on the right
  c.save(); c.beginPath(); c.ellipse(RO[0], RO[1], RO[2], RO[3], 0, 0, Math.PI * 2); c.clip();
  _MDf(c, [[75, -151], [86, -143], [91, -130], [91, -109], [84, -93], [71, -84], [88, -90], [95, -114], [90, -143]], _MD.ringDeep, .7);
  c.restore();
  // her fist round the handle: the thumb over it, the fingers' creases
  _MDf(c, [[55, -63], [61, -59], [67, -61], [85, -52], [88, -40], [84, -28], [78, -24], [60, -24], [53, -32], [49, -46]], _MD.skin, .8);
  _MDf(c, [[51, -58], [58, -64], [66, -59], [64, -47], [57, -44], [51, -49]], '#a86c46', .8);
  c.strokeStyle = _MD.crease; c.lineWidth = 2; c.lineCap = 'round';
  for (const y of [-51, -43, -35]) { c.beginPath(); c.moveTo(68, y); c.quadraticCurveTo(77, y - 1, 86, y + 1); c.stroke(); }
}
// the writing arm on bones: the upper arm from her shoulder in the sleeve to the elbow, the forearm across the page to
// her fist; the fist and the blue pencil ride on the forearm
const _MD_ARM = skel({ up: { from: [-125, 30], to: [-155, 98] }, fore: { parent: 'up', from: [-155, 98], to: [-75, 100] } });
const _MD_ARM_PTS = [[-126, 40], [-137, 44], [-150, 54], [-160, 70], [-168, 86], [-165, 104], [-149, 113], [-120, 116], [-95, 117], [-85, 114], [-85, 92], [-95, 88], [-121, 82], [-123, 78], [-121, 68], [-119, 52]];
const _MD_FIST = [[-95, 90], [-82, 84], [-68, 80], [-59, 79], [-50, 84], [-41, 90], [-44, 100], [-50, 106], [-55, 108], [-60, 117], [-68, 119], [-75, 116], [-86, 117], [-95, 113]];
const _MD_SLEEVE = [[-98, -4], [-123, 5], [-131, 12], [-146, 30], [-155, 48, 1], [-138, 60], [-121, 70, 1], [-112, 50], [-106, 25], [-102, 6]];
// write: the pencil's tip along the line (14 units, the line rising a little to the right): back along it lifted in the
// first quarter, then writing forward to where it is drawn, small letters as it goes
function _MDstroke(w) {
  const t = clamp(w), L = 14, dx = .995, dy = -.09;
  if (t <= 0 || t >= 1) return [0, 0];
  if (t < .25) { const k = eio(t / .25), lift = Math.sin(Math.PI * t / .25) * 2.5; return [-L * k * dx, -L * k * dy - lift]; }
  const u = (t - .25) / .75, k = 1 - eio(u), wig = Math.sin(u * Math.PI * 9) * 1.6 * Math.sin(Math.PI * u);
  return [-L * k * dx, -L * k * dy + wig];
}
function _MDwritingArm(c, U, ch) {
  // the fist's target on the page in the desk's place, taken into her body's frame, so it stays on the page as she moves
  const [sx, sy] = _MDstroke(ch.write ?? 0), tg = _MDat(_MDinv(U), [-75 + sx, 100 + sy]);
  const S = skelPose(_MD_ARM, {}, { reach: { fore: tg }, bend: { fore: -1 } }), at = q => skelAt(S, 'fore', q);
  _MDf(c, skin(S, _MD_ARM_PTS, { soft: 16 }), _MD.skin, .8);
  // the pencil, held in the fist: its blunt top end above, its sharpened tip below
  const P0 = [-83, 47], P1 = [-45, 112], ux = .505, uy = .863, nx = .863 * 3.8, ny = -.505 * 3.8;
  _MDf(c, [[P0[0] - nx, P0[1] - ny], [P0[0] + nx, P0[1] + ny], [P1[0] + nx, P1[1] + ny], [P1[0] - nx, P1[1] - ny]].map(at), _MD.pencil, 0);
  _MDf(c, [[P0[0] + nx * .2, P0[1] + ny * .2], [P0[0] + nx, P0[1] + ny], [P1[0] + nx, P1[1] + ny], [P1[0] + nx * .2, P1[1] + ny * .2]].map(at), _MD.pencilLit, 0);
  _MDf(c, [[P1[0] - nx, P1[1] - ny], [P1[0] + nx, P1[1] + ny], [P1[0] + ux * 7, P1[1] + uy * 7]].map(at), _MD.wood, 0);
  _MDf(c, [[P1[0] + ux * 5 - nx * .3, P1[1] + uy * 5 - ny * .3], [P1[0] + ux * 5 + nx * .3, P1[1] + uy * 5 + ny * .3], [P1[0] + ux * 8, P1[1] + uy * 8]].map(at), _MD.lead, 0);
  _MDf(c, _MD_FIST.map(at), _MD.skin, .8);
  c.strokeStyle = _MD.crease; c.lineWidth = 2; c.lineCap = 'round';
  for (const [a, b] of [[[-60, 92], [-53, 97]], [[-64, 98], [-57, 104]], [[-69, 106], [-62, 112]]]) { const p = at(a), q = at(b); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); }
  // the sleeve over the top of the arm, going a little with the upper arm, its stripes with it
  const b = S.K.up, ux2 = (b.to[0] - b.from[0]) / b.len, uy2 = (b.to[1] - b.from[1]) / b.len, [jx, jy] = b.from, a0 = S.angles.up || 0;
  const go = q => { const w = clamp(((q[0] - jx) * ux2 + (q[1] - jy) * uy2) / (b.len * .45)), r = a0 * .8 * w, cs = Math.cos(r), sn = Math.sin(r), dx = q[0] - jx, dy = q[1] - jy; return [jx + dx * cs - dy * sn, jy + dx * sn + dy * cs]; };
  const sub = pts => { const out = []; pts.forEach((q, i) => { const r = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(r[0] - q[0], r[1] - q[1]) / 7)); out.push(q); for (let j = 1; j < n; j++) out.push([q[0] + (r[0] - q[0]) * j / n, q[1] + (r[1] - q[1]) * j / n]); }); return out; };
  const sleeve = sub(_MD_SLEEVE).map(go);
  _MDf(c, sleeve, _MD.tee, .5);
  c.save(); thru(c, sleeve, { k: .5 }); c.clip();
  for (const s of _MD_STRIPES.slice(0, 3)) _MDf(c, sub(s).map(go), _MD.stripe, .5);
  c.restore();
}
// eyes close toward a line a little below their middle, the lids meeting there: s (1 open, 0 shut) for the share q of
// the eye's round showing between them (the area of the circle between two heights)
const _MD_LID = .35, _MDarea = y => y * Math.sqrt(Math.max(0, 1 - y * y)) + Math.asin(clamp(y, -1, 1));
function _MDlids(q) {
  if (q >= 1) return 1;
  if (q <= 0) return 0;
  const share = s => (_MDarea(_MD_LID + (1 - _MD_LID) * s) - _MDarea(_MD_LID - (_MD_LID + 1) * s)) / Math.PI;
  let lo = 0, hi = 1;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (share(m) < q) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
function _MDface(c, ch) {
  // the ear and its curl, the face, the shade under the hairline
  _MDf(c, [[-110, -90], [-128, -87], [-140, -83], [-148, -74], [-149, -60], [-144, -50], [-131, -42], [-116, -44], [-108, -56]], _MD.skin, .9);
  _MDline(c, [[-141, -64], [-133, -69], [-125, -62], [-123, -52]], _MD.earLine, 2.6);
  _MDline(c, [[-132, -61], [-129, -53]], _MD.earLine, 2.4);
  const face = [[-108, -99], [-109, -111], [-102, -120], [-101, -128], [-91, -135], [-81, -152], [-75, -149], [-64, -149], [-55, -153], [-48, -163, 1], [-38, -155], [-28, -154], [-24, -146], [-16, -140], [-4, -139], [5, -144, 1], [9, -135], [17, -132], [19, -115], [20, -100], [19, -88], [20, -75], [21, -62], [22, -55], [14, -29], [3, -17], [-12, -9], [-26, -4], [-47, -3], [-66, -6], [-85, -14], [-102, -26], [-112, -40], [-114, -60], [-110, -88]];
  _MDf(c, face, _MD.skin, .9);
  c.save(); thru(c, face, { k: .9 }); c.clip();
  _MDline(c, [[-112, -100], [-109, -111], [-102, -120], [-101, -128], [-91, -135], [-81, -152], [-75, -149], [-64, -149], [-55, -153], [-48, -163], [-38, -155], [-28, -154], [-24, -146], [-16, -140], [-4, -139], [5, -144], [9, -135], [17, -132], [22, -118]], _MD.hairline, 7, .9);
  c.restore();
  // her cheeks
  for (const [cx, cy, r] of [[-84, -58, 17], [16, -56, 9]]) {
    const g = c.createRadialGradient(cx, cy, 2, cx, cy, r); g.addColorStop(0, _MD.blush); g.addColorStop(1, 'rgba(170,72,60,0)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  }
  // brows drawn down and in: she is thinking hard
  _MDf(c, [[-79, -119], [-71, -124], [-58, -122], [-46, -117], [-44, -112], [-56, -115], [-68, -117], [-78, -115]], _MD.brow, .7);
  _MDf(c, [[-5, -111], [3, -117], [12, -121], [21, -122], [21, -117], [12, -116], [2, -111], [-4, -108]], _MD.brow, .7);
  // the eyes looking down to the frame's right. eyesOpen: the share of their white showing; under 1 the lids close
  // toward a line a little below the middle as far as leaves that showing, shut the line sags a little; over 1 the
  // eyes are drawn that much bigger
  const q = clamp(ch.eyesOpen ?? 1, 0, 2), s = _MDlids(q), big = Math.sqrt(Math.max(1, q));
  for (const [ex, ey, rx, ry, ix, iy, ir] of [[-63.5, -84.5, 17.5, 15.5, -55.5, -80.5, 12.2], [3.5, -84.5, 14.5, 15.5, 10, -82, 11.2]]) {
    c.save(); c.translate(ex, ey); c.scale(big, big); c.translate(-ex, -ey);
    const y1 = ey + ry * (_MD_LID - (_MD_LID + 1) * s), y2 = ey + ry * (_MD_LID + (1 - _MD_LID) * s);
    c.save(); c.beginPath(); c.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2); c.clip();
    c.beginPath(); c.rect(ex - rx - 2, y1, rx * 2 + 4, y2 - y1); c.clip();
    c.fillStyle = _MD.white; c.fillRect(ex - rx - 1, ey - ry - 1, rx * 2 + 2, ry * 2 + 2);
    c.fillStyle = _MD.iris; c.beginPath(); c.arc(ix, iy, ir, 0, Math.PI * 2); c.fill();
    c.fillStyle = _MD.pupil; c.beginPath(); c.arc(ix + 1, iy + .5, ir * .42, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ix - ir * .42, iy - ir * .48, ir * .18, 0, Math.PI * 2); c.fill();
    c.restore();
    if (s < 1) {
      const yy = (y1 - ey) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - yy * yy)), sag = (1 - clamp(s / .3)) * ry * .12;
      c.strokeStyle = _MD.brow; c.lineWidth = 2.8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - hw, y1); c.quadraticCurveTo(ex, y1 + 2 * sag, ex + hw, y1); c.stroke();
    }
    c.restore();
  }
  // the nose: a small rounded nub in a slightly darker skin between the lenses, its 'c'-curve round its right
  c.fillStyle = _MD.skinShade; c.beginPath(); c.ellipse(-26, -63, 5.5, 5.5, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = _MD.skinDeep; c.lineWidth = 2.5; c.lineCap = 'round';
  c.beginPath(); c.arc(-25.5, -63.5, 6.5, -2.4, 1.9); c.stroke();
  // the mouth: a small frown. mouthOpen: the share of its dark showing; under 1 it thins to a line, over 1 it opens
  // below its arch
  const mo = clamp(ch.mouthOpen ?? 1, 0, 4), h = 2.6 * mo;
  c.beginPath(); c.moveTo(-48.5, -37.5); c.quadraticCurveTo(-37, -46, -21, -33.5);
  c.quadraticCurveTo(-21.5 - .3 * h, -32 + .3 * h, -22.5, -32 + .2 * h);
  c.quadraticCurveTo(-36, -42.5 + 2 * h, -48, -36 + .2 * h); c.closePath();
  c.fillStyle = _MD.mouth; c.fill();
  if (h < 1.2) { c.strokeStyle = _MD.mouth; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-48.5, -37.5); c.quadraticCurveTo(-37, -45.5, -21, -33.5); c.stroke(); }
  // the glasses: two plum rings, the bridge, the arm back to her ear
  c.strokeStyle = _MD.frame; c.lineWidth = 5;
  c.beginPath(); c.arc(-65, -84, 31, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(10.5, -83.5, 27, 30, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.moveTo(-35, -80); c.quadraticCurveTo(-26, -83, -17, -80.5); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(-95, -84); c.lineTo(-138, -84); c.stroke();
  // the pink clip in her hair
  c.save(); c.translate(-109, -150); c.rotate(.73);
  _MDf(c, [[-19, 0, 1], [-9, -6], [5, -8], [15, -7], [20, 0], [15, 7], [5, 8], [-9, 6]], _MD.clip, .8);
  _MDf(c, [[-13, 0], [-4, -3], [8, -3.5], [13, 0], [8, 3.5], [-4, 3]], _MD.clipDeep, .8);
  c.restore();
}

function _MDDraw(c, p, ch, x) {
  // in: driven 0 → 1 as she enters and 1 → 0 as she leaves (enter and exit clips), as the other parts take it
  const inn = ch.in ?? 1;
  if (inn <= 0) return;
  const t = x.t ?? 0, idle = p.idle ?? 1, rad = d => d * Math.PI / 180, U = _MDbody(ch);
  c.save();
  c.globalAlpha *= clamp(inn * 1.4);
  _MDchair(c);
  _MDunder(c);
  // her body on the chair: tilted about her seat and moved; she breathes (idle), her chest and head rising a little
  const breath = Math.sin(t * 1.9) * 1.2 * idle;
  c.save(); c.transform(U[0], U[1], U[2], U[3], U[4], U[5]); c.translate(0, -breath * .5);
  // her head's turn on its neck (the hair drawn behind her body, the face in front of it): its own tilt and move, and a
  // slow sway of its own (idle)
  const head = () => { c.translate((ch.headX ?? 0) * _MD_H, (ch.headBob ?? 0) * _MD_H - breath * .5); c.translate(_MD_NECK[0], _MD_NECK[1]); c.rotate(rad(ch.headTilt ?? 0) + Math.sin(t * 1.3) * .01 * idle); c.translate(-_MD_NECK[0], -_MD_NECK[1]); };
  c.save(); head(); _MDhair(c); c.restore();
  _MDtee(c);
  _MDraisedArm(c);
  c.save(); head(); _MDface(c, ch); c.restore();
  _MDmagnifier(c);
  c.restore();
  // the desk in front of her lap, what is on it, and her writing arm on the notebook
  _MDdesk(c);
  _MDnotebook(c);
  _MDpencilOnDesk(c);
  c.save(); c.transform(U[0], U[1], U[2], U[3], U[4], U[5]); c.translate(0, -breath * .5);
  _MDwritingArm(c, [U[0], U[1], U[2], U[3], U[4] - U[2] * breath * .5, U[5] - U[3] * breath * .5], ch);
  c.restore();
  _MDtablet(c);
  c.restore();
}

function draw(c, p, ch, x) {
  switch (p.pose) {
    case 'stand': return _MSDraw(c, p, ch, x);
    case 'kneel': return _MKDraw(c, p, ch, x);
    case 'desk': return _MDDraw(c, p, ch, x);
    default: return _mySitDraw(c, p, ch, x);
  }
}
