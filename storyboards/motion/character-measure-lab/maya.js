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

function draw(c, p, ch, x) {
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
