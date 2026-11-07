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

function draw(c, p, ch, x) {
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
