// ref: picture 1 x 52.5–85.5, y 32–91
// Granibot drawn by hand from the measure "granibot": each part a whole shape through its regions' points (thru),
// back to front. He takes the character channels (library/motions/channels.json): the body tilts and moves on the
// ground, the head on its neck, the eyes open and close, the mouth goes from a smile to a round "O", and the waving
// hand goes where handLX/handLY put it, its arm reaching there on bones (skelPose's reach); his own wave, look and
// blink still play. Lengths in channels are % of his height; at rest he is the picture.
const GB = {
  shadow: '#b9a3c9',
  orange: '#f49b3d', light: '#f9a240', side: '#ef7d2f', deep: '#cf6427', rim: '#c9652a', belt: '#ca6020',
  face: '#f79f3f', headSide: '#ef7f2f', hi: '#ffc98a', bezel: '#c4672c', screen: '#050301',
  glow: '#f6e35a', halo: 'rgba(246,222,70,0.55)',
  grey: '#635d6e', groove: '#3d3b52', hand: '#5d5a6c', finger: '#2b2934', neck: '#3f3234',
  panel: '#d77234', display: '#95c18a', displayRim: '#b8884d', ink: '#8a4a1f',
  boot: '#f9a240', sole: '#c35924', bootRim: '#e0722f',
};
const _f = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _bump = v => v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0;
// % of his height in his units, and the pivots the motion was measured about (his neck, his seat on the rug)
const GB_H = 5.2, GB_NECK = [41.7, -45.4], GB_SEAT = [41.7, 200.5];

function _gbAntennaL(c) {
  _f(c, [[-94, -190], [-97, -238], [-91, -246, 1], [-83, -244, 1], [-79, -232], [-80, -192]], '#cb7436', .6);
  _f(c, [[-92, -200], [-94, -236], [-89, -241], [-87, -236], [-87, -202]], '#e0904a', .6);
}
function _gbAntennaR(c, t) {
  c.save(); c.translate(192, -172); c.rotate(Math.sin(t * 2.2) * .04); c.translate(-192, 172);
  _f(c, [[186, -175, 1], [205, -218], [213, -227], [219, -215], [207, -196], [199, -168, 1]], '#cc6e31', .6);
  _f(c, [[200, -205], [208, -219], [213, -222], [214, -214], [205, -199]], '#e08a45', .6);
  c.restore();
}
function _gbEarL(c) {
  c.fillStyle = '#ea8233'; c.beginPath(); c.ellipse(-97, -147, 17, 43, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(255,214,160,.7)'; c.lineWidth = 3; c.beginPath(); c.ellipse(-99, -147, 13, 38, 0, Math.PI * .55, Math.PI * 1.45); c.stroke();
}
function _gbEarR(c) {
  c.fillStyle = '#e8822f'; c.beginPath(); c.ellipse(180, -129, 22, 45, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f99d40'; c.beginPath(); c.ellipse(186, -129, 21, 43, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f4953c'; c.beginPath(); c.ellipse(193, -129, 17, 40, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#cf691e'; c.lineWidth = 4; c.beginPath(); c.ellipse(189, -129, 15, 38, 0, Math.PI * .6, Math.PI * 1.4); c.stroke();
}
// how an eye arc is drawn to show q of its glow as drawn (eyesOpen: the share of the eyes' glow showing): grown past 1;
// below it flattened (a flat arc is still two radii long: 2/π of its glow), then shortened and thinned
function _gbEyes(q) {
  if (q >= 1) return { sx: q, sy: q, w: 1 };
  const half = e => Math.PI * (3 * (1 + e) - Math.sqrt((3 + e) * (1 + 3 * e))) / 2, flat = half(0) / Math.PI;
  if (q >= flat) { let lo = 0, hi = 1; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (half(m) / Math.PI < q) lo = m; else hi = m; } return { sx: 1, sy: Math.max(.02, (lo + hi) / 2), w: 1 }; }
  const k = Math.sqrt(q / flat);
  return { sx: k, sy: .02, w: k };
}
// mouthRound is measured as the glowing mouth's width over height going from the smile's (0) to 1 (round): the morph's
// step that draws that width over height (its stroked arc's box), found by halving
function _gbMouth(q) {
  const aspect = s => {
    const span = lerp(Math.PI * .6, Math.PI * 2, s), rx = lerp(15, 9, s), ry = lerp(15, 11, s), w = 8;
    const W = span / 2 >= Math.PI / 2 ? 2 * rx : 2 * rx * Math.sin(span / 2), H = ry * (1 - Math.cos(Math.min(Math.PI, span / 2)));
    return (W + w) / (H + w);
  };
  const a0 = aspect(0), want = a0 - q * (a0 - 1);
  if (want <= aspect(1)) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (aspect(m) > want) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
function _gbHead(c, ch, t) {
  _gbAntennaL(c); _gbEarL(c); _gbAntennaR(c, t);
  // the head: its darker right side, then its lit front
  _f(c, [[-64, -233], [-38, -250], [20, -259], [104, -256], [146, -247], [172, -234], [185, -216], [192, -193], [194, -130], [193, -89], [183, -60], [155, -38], [105, -32], [-31, -35], [-67, -45], [-85, -57], [-96, -73], [-98, -139], [-85, -204]], GB.headSide, .9);
  _f(c, [[-64, -233], [-80, -217], [-87, -204], [-98, -139], [-96, -73], [-85, -57], [-67, -45], [-31, -35], [78, -31], [105, -34], [117, -41], [133, -69], [138, -150], [140, -202], [150, -223], [172, -234], [146, -247], [104, -256], [20, -259], [-38, -250]], GB.face, .9);
  // a soft light along its top and its left edge
  c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,214,150,.85)'; c.lineWidth = 4;
  thru(c, [[-74, -224], [-52, -243], [-18, -255], [22, -258], [78, -256]], { open: true }); c.stroke();
  c.lineWidth = 3; thru(c, [[-92, -176], [-95, -130], [-92, -88], [-80, -60]], { open: true }); c.stroke(); c.restore();
  _gbEarR(c);
  // the screen in its bezel
  _f(c, [[-63, -207], [-79, -168], [-83, -128], [-82, -92], [-70, -71], [-23, -57], [42, -51], [91, -55], [111, -67], [121, -96], [123, -168], [118, -192], [110, -204], [81, -216], [12, -223], [-46, -220]], '#b0673e', .9);
  _f(c, [[-66, -208], [-78, -179], [-85, -131], [-84, -91], [-74, -70], [-44, -58], [29, -49], [90, -52], [110, -63], [114, -75], [103, -60], [89, -56], [20, -52], [-40, -60], [-69, -71], [-79, -86], [-82, -103], [-78, -164], [-70, -195], [-48, -218]], '#cb6a28', .8);
  _f(c, [[-61, -203], [-73, -172], [-78, -132], [-78, -93], [-65, -73], [-38, -63], [28, -56], [89, -59], [106, -69], [114, -103], [117, -152], [113, -185], [104, -200], [68, -211], [15, -216], [-40, -214]], GB.screen, .9);
  // the face glowing on it: happy eye arcs and a mouth from a smile to an "O"
  const E = _gbEyes(clamp((ch.eyesOpen ?? 1) * (1 - _bump(ch.blink ?? 0) * .9), 0, 1.6));
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  // each eye a round arch (its middle line through the measured arc), flattened, shortened or grown by E
  const eye = (cx, cy, r) => { c.save(); c.translate(cx, cy); c.scale(E.sx, E.sy); c.moveTo(-r, 0); c.arc(0, 0, r, Math.PI, Math.PI * 2); c.restore(); };
  for (const [col, w, blur] of [[GB.halo, 10, 12], [GB.glow, 6.5, 5]]) {
    c.strokeStyle = col; c.lineWidth = w * E.w; c.shadowColor = '#f5d93a'; c.shadowBlur = blur;
    c.beginPath(); eye(-34, -138, 16); eye(55, -132, 16.5); c.stroke();
    // the smile is the lower part of a wide round; as it rounds it narrows and closes into an "O"
    // (below 0 the smile goes wider and flatter than drawn, a grin)
    const q = clamp(ch.mouthRound ?? 0, -1, 1), r = q < 0 ? 0 : _gbMouth(q), span = lerp(Math.PI * .6, Math.PI * 2, r), a0 = Math.PI / 2 - span / 2;
    const rx = q < 0 ? 15 * (1 - .45 * q) : lerp(15, 9, r), ry = q < 0 ? 15 * (1 + .45 * q) : lerp(15, 11, r);
    c.beginPath(); c.ellipse(9, lerp(-116, -106, r), rx, ry, 0, a0, a0 + span); c.stroke();
  }
  c.restore();
}

function _gbArmR(c) {
  // the resting arm: shoulder ball, grey upper arm, orange forearm and its cuff spot, dark mitten hand
  _f(c, [[163, -6], [188, 6], [195, 30], [186, 56], [163, 67], [140, 58], [131, 32], [140, 6]], '#cd5e24');
  _f(c, [[172, 14], [186, 30], [180, 50], [166, 60], [155, 42], [158, 24]], '#d9692a');
  _f(c, [[160, 30], [178, 22], [196, 40], [215, 80], [182, 90], [157, 44]], GB.grey, .8);
  c.strokeStyle = GB.groove; c.lineWidth = 3; c.beginPath(); c.moveTo(172, 40); c.lineTo(190, 37); c.moveTo(178, 58); c.lineTo(199, 54); c.stroke();
  _f(c, [[181, 169], [174, 134], [178, 101], [186, 88], [198, 81], [215, 80], [231, 92], [243, 124], [244, 154], [236, 178], [206, 185], [192, 181]], '#f9a144');
  _f(c, [[197, 82], [185, 89], [178, 101], [174, 134], [181, 169], [192, 180], [200, 182], [189, 144], [190, 111]], '#ea7e34');
  c.fillStyle = '#ce6321'; c.beginPath(); c.ellipse(223, 113, 9, 17, -.1, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(255,214,160,.8)'; c.lineWidth = 3; c.lineCap = 'round'; thru(c, [[183, 92], [176, 128], [182, 168]], { open: true }); c.stroke();
  _f(c, [[184, 192], [194, 180], [232, 178], [237, 184], [226, 196], [208, 202], [194, 200]], '#645d67');
  for (const f of [[[166, 190], [182, 173], [192, 181], [174, 204], [165, 200]], [[194, 197], [209, 203], [207, 220], [200, 230], [190, 225]], [[210, 200], [224, 194], [230, 202], [230, 219], [221, 227], [214, 221]], [[227, 196], [236, 182], [247, 197], [248, 207], [244, 211], [236, 209]]]) _f(c, f, GB.finger, .8);
}
function _gbThighs(c) {
  _f(c, [[-103, 150], [-85, 144], [-62, 152], [-40, 188], [-83, 205], [-86, 172]], GB.grey, .7);
  _f(c, [[81, 168], [100, 153], [120, 150], [142, 154], [152, 165], [146, 186], [103, 222], [102, 190]], GB.grey, .7);
  c.strokeStyle = GB.groove; c.lineWidth = 4; c.lineCap = 'round';
  for (const g of [[[-86, 148], [-72, 170], [-68, 196]], [[-102, 153], [-85, 174], [-83, 202]], [[92, 162], [111, 180], [115, 210]], [[116, 153], [133, 170], [137, 192]]]) { thru(c, g, { open: true }); c.stroke(); }
}
function _gbBody(c) {
  _f(c, [[-81, -26], [-60, -40], [-34, -37], [121, -35], [148, -40], [168, -34], [177, -22], [179, 0], [177, 45], [174, 90], [168, 128], [118, 146], [100, 156], [60, 182], [10, 196], [-30, 188], [-52, 175], [-74, 136], [-82, 106], [-89, 51], [-104, 32], [-108, 11], [-99, -11]], GB.orange, .9);
  // its darker right side, its collar, its lit lower front, the seam round its middle, its shaded left edge
  _f(c, [[122, -4], [176, -24], [179, 40], [174, 90], [168, 126], [100, 140], [110, 20]], GB.side, .9);
  _f(c, [[-80, -24], [-54, -40], [-34, -36], [-28, -24], [-16, -18], [36, -10], [102, -16], [119, -24], [121, -34], [148, -40], [168, -33], [176, -24], [125, -6], [79, 2], [-12, -3], [-49, -11]], GB.deep, .8);
  _f(c, [[-74, 132], [-30, 140], [38, 150], [97, 150], [118, 143], [100, 156], [60, 180], [10, 195], [-33, 186], [-51, 174]], GB.light, .8);
  _f(c, [[168, 126], [118, 144], [110, 150], [135, 151], [154, 164], [166, 140]], '#e97d37', .7);
  c.strokeStyle = GB.belt; c.lineWidth = 6; c.lineCap = 'round'; thru(c, [[-75, 127], [-20, 140], [38, 147], [97, 145], [167, 126]], { open: true }); c.stroke();
  _f(c, [[-81, -24], [-99, -11], [-108, 11], [-103, 32], [-88, 46], [-88, 1]], GB.rim, .8);
  c.strokeStyle = 'rgba(255,214,160,.7)'; c.lineWidth = 3; thru(c, [[-92, 48], [-87, 100], [-76, 140], [-50, 176], [-8, 197]], { open: true }); c.stroke();
  // the neck's dark gap under the head
  _f(c, [[-31, -33], [-13, -20], [27, -14], [92, -17], [121, -30], [18, -28]], GB.neck, .8);
  // GRANIBOT across the chest, and the panel with its display and buttons
  c.save(); c.fillStyle = GB.ink; c.font = FD(21, 800); c.textAlign = 'center'; c.textBaseline = 'middle';
  if ('letterSpacing' in c) c.letterSpacing = '1px';
  c.translate(5, 18); c.rotate(.02); c.fillText('GRANIBOT', 0, 0); c.restore();
  _f(c, [[-46, 34], [-46, 70], [-38, 107], [-33, 114], [21, 124], [45, 118], [57, 58], [52, 41], [-37, 31]], GB.panel, .6);
  c.fillStyle = GB.displayRim; rr(c, -18, 45, 62, 26, 7); c.fill();
  c.fillStyle = GB.display; rr(c, -14, 49, 54, 18, 6); c.fill();
  c.fillStyle = '#f7d75a'; rr(c, -38, 44, 15, 15, 4); c.fill();
  c.fillStyle = '#6f86c9'; rr(c, 27, 75, 9, 9, 2); c.fill();
  c.fillStyle = '#9b3f1a'; rr(c, -12, 86, 24, 7, 3.5); c.fill(); rr(c, -12, 99, 24, 7, 3.5); c.fill();
  c.fillStyle = '#7f8db8'; rr(c, 29, 103, 9, 6, 2); c.fill(); rr(c, 29, 112, 9, 6, 2); c.fill();
}
// the waving arm on bones: the grey upper arm from the shoulder, the forearm from the elbow to the palm; the hand rides
// on the forearm. A robot's limbs stay rigid: each shape moves whole with its bone.
const _GBARM = skel({ up: { from: [-100, 28], to: [-142, 44] }, fore: { parent: 'up', from: [-142, 44], to: [-205.5, -35.6] } });
function _gbArmL(c, ch) {
  const wave = ch.wave ?? 0, swing = Math.sin(wave * Math.PI * 6) * .38 * Math.sin(Math.PI * Math.min(1, Math.max(0, wave)));
  const hx = ch.handLX ?? 0, hy = ch.handLY ?? 0;
  // (the forearm bone ends at the mitten's middle as drawn, palm and fingers, which is where handLX/handLY move it from)
  const S = hx || hy ? skelPose(_GBARM, {}, { reach: { fore: [-205.5 + hx * GB_H, -35.6 + hy * GB_H] }, bend: { fore: 1 } }) : skelPose(_GBARM, { fore: swing });
  const on = (bone, pts) => pts.map(q => q.length > 2 ? [...skelAt(S, bone, q), q[2]] : skelAt(S, bone, q));
  const line = (bone, a, b) => { const p = skelAt(S, bone, a), q = skelAt(S, bone, b); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); };
  _f(c, on('up', [[-96, 10], [-132, 19], [-146, 40], [-142, 53], [-98, 48], [-94, 30]]), '#666170', .7);
  c.strokeStyle = GB.groove; c.lineWidth = 3; line('up', [-118, 16], [-120, 49]);
  _f(c, on('fore', [[-164, -34], [-139, 6], [-137, 40], [-142, 53], [-165, 57], [-191, 44], [-212, 24], [-226, -6], [-200, -14]]), '#ea8236', .9);
  _f(c, on('fore', [[-164, -32], [-175, -12], [-194, -1], [-163, 37], [-150, 43], [-138, 41], [-139, 8]]), '#f9a13e', .9);
  c.strokeStyle = 'rgba(255,220,170,.8)'; c.lineWidth = 3; c.lineCap = 'round'; thru(c, on('fore', [[-160, -28], [-142, 4], [-139, 36]]), { open: true }); c.stroke();
  // the mitten hand: palm, thumb and three fingers spread in the wave
  _f(c, on('fore', [[-180, -49], [-209, -50], [-223, -38], [-227, -8], [-200, 1], [-181, -11], [-175, -25], [-187, -28], [-188, -38]]), GB.hand, .8);
  for (const f of [[[-168, -60], [-178, -57], [-180, -46], [-188, -38], [-187, -29], [-181, -24], [-175, -24], [-166, -37], [-164, -53]], [[-208, -80], [-212, -68], [-207, -49], [-191, -49], [-197, -77]], [[-230, -70], [-236, -64], [-233, -54], [-224, -38], [-218, -38], [-210, -49], [-223, -67]], [[-246, -46], [-249, -34], [-227, -19], [-223, -38]]]) _f(c, on('fore', f), GB.finger, .8);
}
function _gbBoots(c) {
  // left boot: its body, then the sole facing the viewer
  _f(c, [[-174, 141], [-160, 139], [-135, 155], [-105, 153], [-95, 160], [-85, 184], [-85, 200], [-93, 212], [-133, 234], [-153, 242], [-164, 241], [-179, 230], [-194, 200], [-196, 164], [-191, 152]], GB.boot, .9);
  _f(c, [[-173, 142], [-157, 156], [-143, 186], [-140, 222], [-150, 241], [-136, 236], [-128, 221], [-130, 186], [-147, 154], [-161, 141]], GB.bootRim, .9);
  _f(c, [[-179, 143], [-191, 153], [-196, 164], [-194, 200], [-179, 230], [-164, 241], [-153, 242], [-144, 235], [-139, 222], [-142, 186], [-157, 158], [-174, 142]], GB.sole, .9);
  c.strokeStyle = 'rgba(255,218,170,.75)'; c.lineWidth = 3; c.lineCap = 'round'; thru(c, [[-133, 157], [-100, 156], [-86, 178], [-88, 205], [-110, 225]], { open: true }); c.stroke();
  // right boot
  _f(c, [[27, 167], [50, 164], [63, 175], [80, 170], [97, 185], [103, 204], [94, 231], [56, 259], [8, 259], [-1, 244], [-6, 207], [2, 184], [12, 172]], GB.boot, .9);
  _f(c, [[29, 164], [44, 186], [53, 217], [52, 241], [45, 258], [53, 259], [63, 240], [62, 205], [52, 183], [34, 168]], '#e2732e', .9);
  _f(c, [[12, 172], [2, 184], [-6, 207], [-1, 244], [8, 259], [45, 259], [52, 235], [48, 196], [34, 175], [27, 171]], '#c45522', .9);
  c.strokeStyle = 'rgba(255,218,170,.75)'; c.lineWidth = 3; thru(c, [[82, 173], [99, 192], [102, 214], [80, 244]], { open: true }); c.stroke();
}

function draw(c, p, ch, x) {
  const inn = ch.in ?? 1;
  if (inn <= 0) return;
  const t = x.t ?? 0, idle = p.idle ?? 1, rad = d => d * Math.PI / 180;
  c.save();
  c.globalAlpha *= clamp(inn * 1.4);
  // a soft lavender shadow under him on the rug
  const g = c.createRadialGradient(10, 238, 10, 10, 238, 250);
  g.addColorStop(0, 'rgba(150,120,190,.42)'); g.addColorStop(1, 'rgba(150,120,190,0)');
  c.save(); c.translate(10, 238); c.scale(1, .16); c.fillStyle = g; c.translate(-10, -238); c.beginPath(); c.arc(10, 238, 250, 0, Math.PI * 2); c.fill(); c.restore();
  // the body on the rug: its tilt about his seat, its move
  c.translate((ch.bodyX ?? 0) * GB_H, (ch.bodyBob ?? 0) * GB_H);
  c.translate(GB_SEAT[0], GB_SEAT[1]); c.rotate(rad(ch.bodyTilt ?? 0)); c.translate(-GB_SEAT[0], -GB_SEAT[1]);
  _gbThighs(c);
  _gbArmL(c, ch);
  _gbBody(c);
  _gbArmR(c);
  // the head on its neck: its own tilt and move, a tilt toward Maya (look), and a slow bob of its own (idle)
  c.save();
  const tilt = rad(ch.headTilt ?? 0) - .13 * (ch.look ?? 0) + Math.sin(t * 1.7) * .012 * idle;
  c.translate((ch.headX ?? 0) * GB_H, (ch.headBob ?? 0) * GB_H + Math.sin(t * 1.7 + 1) * 1.2 * idle);
  c.translate(GB_NECK[0], GB_NECK[1]); c.rotate(tilt); c.translate(-GB_NECK[0], -GB_NECK[1]);
  _gbHead(c, ch, t * idle);
  c.restore();
  _gbBoots(c);
  c.restore();
}
