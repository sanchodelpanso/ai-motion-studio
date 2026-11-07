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

function draw(c, p, ch, x) {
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
