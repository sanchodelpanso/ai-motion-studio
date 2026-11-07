// Granibot, one character in his poses (p.pose): sitting (drawn by hand from a measure of the creator's picture) and
// standing (drawn by hand from a measure of a frame of the reference video). Each pose's code is kept whole below;
// draw() picks the pose. The channels are the character contract's on every pose, so his moves play on either.

// ---- pose sit (was granibot.js) ----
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
  boot: '#f9a240', sole: '#c35924', bootRim: '#e0722f', outline: '#8a3d14', greyLine: '#2c2a38',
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
// how an eye arc is drawn to show q of its glow as drawn (eyesOpen: the share of the eyes' glow showing): the arch
// grown or shrunk whole, as the video's squint does (its glow goes with its length); near shut it flattens into a line
function _gbEyes(q) {
  if (q >= .3) return { sx: q, sy: q, w: 1 };
  const k = q / .3;
  return { sx: .3, sy: Math.max(.02, .3 * k), w: Math.max(.5, k) };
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
// a closed shape filled and ringed all round by a dark outline in a deep tone of its colour
const _fo = (c, pts, col, k = 1, line = GB.outline) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); c.save(); c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = 3.5; c.stroke(); c.restore(); };
function _gbThighs(c) {
  // each grey thigh runs from under the body into its boot, so the joints meet with no gap
  _fo(c, [[-112, 150], [-88, 140], [-60, 148], [-36, 186], [-60, 206], [-96, 212], [-108, 180]], GB.grey, .7, GB.greyLine);
  _fo(c, [[70, 172], [96, 150], [120, 146], [144, 150], [156, 165], [148, 190], [100, 228], [84, 214]], GB.grey, .7, GB.greyLine);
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
  // the panel with its display and buttons (the chest above it plain orange)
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
  const LB = [[-174, 141], [-160, 139], [-135, 155], [-105, 153], [-95, 160], [-85, 184], [-85, 200], [-93, 212], [-133, 234], [-153, 242], [-164, 241], [-179, 230], [-194, 200], [-196, 164], [-191, 152]];
  _f(c, LB, GB.boot, .9);
  _f(c, [[-173, 142], [-157, 156], [-143, 186], [-140, 222], [-150, 241], [-136, 236], [-128, 221], [-130, 186], [-147, 154], [-161, 141]], GB.bootRim, .9);
  _f(c, [[-179, 143], [-191, 153], [-196, 164], [-194, 200], [-179, 230], [-164, 241], [-153, 242], [-144, 235], [-139, 222], [-142, 186], [-157, 158], [-174, 142]], GB.sole, .9);
  c.strokeStyle = 'rgba(255,218,170,.75)'; c.lineWidth = 3; c.lineCap = 'round'; thru(c, [[-133, 157], [-100, 156], [-86, 178], [-88, 205], [-110, 225]], { open: true }); c.stroke();
  // its outline, unbroken all round (boot and sole as one shape)
  c.save(); c.lineJoin = 'round'; c.strokeStyle = GB.outline; c.lineWidth = 3.5; thru(c, LB, { k: .9 }); c.stroke(); c.restore();
  // right boot
  const RB = [[27, 167], [50, 164], [63, 175], [80, 170], [97, 185], [103, 204], [94, 231], [56, 259], [8, 259], [-1, 244], [-6, 207], [2, 184], [12, 172]];
  _f(c, RB, GB.boot, .9);
  _f(c, [[29, 164], [44, 186], [53, 217], [52, 241], [45, 258], [53, 259], [63, 240], [62, 205], [52, 183], [34, 168]], '#e2732e', .9);
  _f(c, [[12, 172], [2, 184], [-6, 207], [-1, 244], [8, 259], [45, 259], [52, 235], [48, 196], [34, 175], [27, 171]], '#c45522', .9);
  c.strokeStyle = 'rgba(255,218,170,.75)'; c.lineWidth = 3; thru(c, [[82, 173], [99, 192], [102, 214], [80, 244]], { open: true }); c.stroke();
  c.save(); c.lineJoin = 'round'; c.strokeStyle = GB.outline; c.lineWidth = 3.5; thru(c, RB, { k: .9 }); c.stroke();
  // the sole's edge, where it meets the boot
  c.lineWidth = 2.5; thru(c, [[29, 166], [44, 186], [53, 217], [52, 241], [45, 258]], { open: true }); c.stroke();
  thru(c, [[-173, 142], [-157, 156], [-143, 186], [-140, 222], [-150, 241]], { open: true }); c.stroke(); c.restore();
}

function _gbSitDraw(c, p, ch, x) {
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

// ---- pose stand (was granibot-stand.js) ----
// ref: picture 3 x 5–29, y 25–89
// Granibot standing, drawn by hand from the measure "granibot-stand" (plan picture 3): each part a whole shape through
// its regions' points (thru), back to front. He takes the character channels (library/motions/channels.json): the body
// tilts about his feet and moves (his boots stay planted while it leans or sinks, his thighs stretching between, until
// it goes past what his legs can take), the head tilts and moves on its neck, the eyes open and close and turn into
// spinning spirals (dizzy), the mouth goes from a smile to a round "O", and each hand goes where its channels put it,
// its arm reaching there on bones. Lengths in channels are % of his height (600 units); at rest he is the picture,
// holding his fan of picture cards: the dog card in the hand on the frame's left, the car and cat cards in the other.
// Params: holdL / holdR 'cards' (each hand's half of the fan; left out, as the measure draws him, the cards too),
// 'brush' or 'none' (the hand empty); handL / handR 'rest' (as drawn: gripping what it holds, relaxed when empty),
// 'open', 'point', 'fist', 'thumb'; flip 1 mirrors him (L and R stay the hands on the frame's left and right); idle 0
// stills his own breathing and bob. No name on his chest: the panel under his forearm shows when the forearm moves.
const _GSC = {
  front: '#ec9a3d', side: '#dd782c', bezel: '#b06532', bezelRim: '#d27e32', screen: '#070603', glare: '#27282a',
  glow: '#f6e35a', halo: 'rgba(246,222,70,0.55)', glowShadow: '#f5d93a',
  earFace: '#e89139', earRim: '#ee943e', earLine: '#bb6625',
  body: '#e9983f', bodySide: '#d9772f', seam: '#ba5f1c', collar: '#bb642c', neck: '#3d3537',
  socket: '#b65c23', socketRim: '#d6742f', grey: '#595863', greyEdge: '#7a5b4f',
  foreLow: '#cd7734', slot: '#84542d', slotDeep: '#5c3a22', foreLine: '#ce7a2d',
  hand: '#59575c', finger: '#4d4247', fingerDark: '#3a3842', handLit: 'rgba(160,160,184,.55)',
  outline: '#8a3d14', greyLine: '#2c2a38',
};
const _GSf = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _GSfo = (c, pts, col, k = 1, line = _GSC.outline, lw = 3.5) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); c.save(); c.lineJoin = 'round'; c.strokeStyle = line; c.lineWidth = lw; c.stroke(); c.restore(); };
const _GSel = (c, x, y, rx, ry, col, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = col; c.fill(); };
const _GSline = (c, pts, col, w, k = 1) => { c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w; thru(c, pts, { open: true, k }); c.stroke(); c.restore(); };
const _GScap = (c, a, b, w, col) => { c.save(); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.restore(); };
// how far past a range a value goes (0 inside it)
const _GSslack = (v, lo, hi) => v < lo ? v - lo : v > hi ? v - hi : 0;
// % of his height in his units (he is 600 tall), and the pivots motion is measured about: his neck, his feet
const _GSH = 6, _GSNECK = [-8, -64], _GSFEET = [0, 294];

// ---- the head ----
function _GSheadBack(c, t) {
  // the left antenna (behind the ear), the right antenna and ear (behind the head)
  _GSline(c, [[-186, -254], [-175, -230], [-163, -207]], '#bf6928', 11);
  _GSline(c, [[-189.5, -250], [-179, -228]], '#dc9150', 3);
  c.save(); c.translate(120, -240); c.rotate(Math.sin(t * 2.2) * .04); c.translate(-120, 240);
  _GSline(c, [[119, -280], [120, -258], [121, -236]], '#b7632c', 13);
  _GSline(c, [[115.5, -279], [116, -252]], '#cf7d3d', 3);
  c.restore();
  _GSel(c, 136, -182, 16.5, 41, '#d07831');
}
// eyesOpen is the share of the eyes' glow showing: the arch grown or shrunk whole (its glow goes with its length), and
// near shut it flattens into a line (as granibot.js draws it)
function _GSeyes(q) {
  if (q >= .3) return { sx: q, sy: q, w: 1 };
  const k = q / .3;
  return { sx: .3, sy: Math.max(.02, .3 * k), w: Math.max(.5, k) };
}
// mouthRound is measured as the glowing mouth's width over height going from the smile's (0) to 1 (round): the morph's
// step that draws that width over height (its stroked arc's box), found by halving
const _GSMOUTH = { x: 28.2, y: -162.5, r: 18, span: .62, rxO: 10.5, ryO: 12.5, yO: -150, w: 7.5 };
function _GSmouthStep(q) {
  const M = _GSMOUTH, aspect = s => {
    const span = lerp(Math.PI * M.span, Math.PI * 2, s), rx = lerp(M.r, M.rxO, s), ry = lerp(M.r, M.ryO, s);
    const W = span / 2 >= Math.PI / 2 ? 2 * rx : 2 * rx * Math.sin(span / 2), H = ry * (1 - Math.cos(Math.min(Math.PI, span / 2)));
    return (W + M.w) / (H + M.w);
  };
  const a0 = aspect(0), want = a0 - q * (a0 - 1);
  if (want <= aspect(1)) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (aspect(m) > want) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
function _GSface(c, ch, t) {
  const E = _GSeyes(clamp(ch.eyesOpen ?? 1, 0, 1.6)), dz = clamp(ch.dizzy ?? 0), arcs = clamp(1 - dz * 2.2), spir = clamp(dz * 2.2 - .2);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  // each eye a round arch through the measured arc, shortened, grown or flattened by E
  const eye = (cx, cy, rx, ry, rot) => { c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(E.sx, E.sy); c.moveTo(-rx, 0); c.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2); c.restore(); };
  // dizzy: each eye a spiral of two turns spinning about its middle, growing in as the arches fade
  const spiral = (cx, cy, R, rot) => { c.moveTo(cx, cy); for (let a = 0; a <= Math.PI * 4 + 1e-6; a += .18) { const r = R * a / (Math.PI * 4); c.lineTo(cx + Math.cos(a + rot) * r, cy + Math.sin(a + rot) * r); } };
  const spin = t * 5 + dz * 5, grow = .55 + .45 * eout(spir);
  const q = clamp(ch.mouthRound ?? 0, -1, 1), M = _GSMOUTH, r = q < 0 ? 0 : _GSmouthStep(q), span = lerp(Math.PI * M.span, Math.PI * 2, r), a0 = Math.PI / 2 - span / 2;
  // the smile is the lower part of a round; as it rounds it narrows and closes into an "O"; below 0 a wider, flatter grin
  const rx = q < 0 ? M.r * (1 - .45 * q) : lerp(M.r, M.rxO, r), ry = q < 0 ? M.r * (1 + .45 * q) : lerp(M.r, M.ryO, r);
  const my = q < 0 ? M.y + M.r - ry : lerp(M.y, M.yO, r);
  for (const [col, w, blur] of [[_GSC.halo, 11, 12], [_GSC.glow, 7.5, 5]]) {
    c.strokeStyle = col; c.shadowColor = _GSC.glowShadow; c.shadowBlur = blur;
    if (arcs > 0) { c.save(); c.globalAlpha *= arcs; c.lineWidth = w * E.w; c.beginPath(); eye(-20.15, -173.5, 16.6, 17, 0); eye(69.5, -181, 15.8, 16, -.13); c.stroke(); c.restore(); }
    if (spir > 0) { c.save(); c.globalAlpha *= spir; c.lineWidth = w * .62; c.beginPath(); spiral(-20, -184, 20 * grow * Math.max(.35, Math.min(1, E.sy * 1.2)), -spin); spiral(69.5, -190, 20 * grow * Math.max(.35, Math.min(1, E.sy * 1.2)), -spin + 2); c.stroke(); c.restore(); }
    c.lineWidth = w; c.beginPath(); c.ellipse(M.x, my, rx, ry, 0, a0, a0 + span); c.stroke();
  }
  c.restore();
}
function _GShead(c, ch, ti, t) {
  _GSheadBack(c, ti);
  // the head: its lit front, then its shaded left side
  _GSf(c, [[-145, -265], [-131, -270.5], [-121, -279], [-108, -283.5], [-95, -288], [-85, -291.5], [-70, -294.6], [-40, -297], [-10, -299.5], [20, -300], [50, -297.5], [80, -288.5], [95, -280], [110, -267.5], [120, -243], [126, -222], [131, -200], [136, -175], [139, -153], [137, -128], [133, -112], [125, -98], [106, -86], [87, -78], [40, -71], [9, -69], [-30, -69], [-66, -70], [-113, -73], [-142, -89], [-155, -107], [-159, -130], [-160, -180], [-158, -225], [-157, -247], [-152, -258]], _GSC.front, .9);
  _GSf(c, [[-143, -267, 1], [-152, -258], [-157, -247], [-158, -225], [-160, -180], [-159, -130], [-155, -107], [-142, -89], [-113, -73], [-66, -70, 1], [-84, -80], [-95, -96], [-101, -118], [-104, -180], [-109, -235], [-114, -251], [-124, -262], [-134, -268]], _GSC.side, .9);
  // the ear on the frame's left: its rim, its face and the dark ring round the face
  _GSel(c, -148, -165, 26, 44, _GSC.earRim);
  _GSel(c, -162.5, -164, 19.5, 38.5, _GSC.earFace);
  c.save(); c.strokeStyle = _GSC.earLine; c.lineWidth = 4.5; c.beginPath(); c.ellipse(-161, -164, 21, 40, 0, -1.25, 1.25); c.stroke(); c.restore();
  // the screen in its bezel, a dark glare in its top corner
  const BEZEL = [[101, -249], [89, -259], [70, -264], [31, -265], [-43, -258], [-78, -245], [-90, -224], [-91, -175], [-83, -124], [-73, -101], [-47, -90], [23, -90], [88, -100], [112, -111], [123, -135], [122, -177], [111, -228]];
  c.save(); c.strokeStyle = _GSC.bezelRim; c.lineWidth = 3; thru(c, BEZEL, { k: .9 }); c.stroke(); c.restore();
  _GSf(c, BEZEL, _GSC.bezel, .9);
  _GSf(c, [[96, -246], [79, -256], [36, -260], [-30, -254], [-72, -242], [-80, -232], [-84, -214], [-81, -139], [-69, -107], [-52, -98], [-8, -94], [77, -104], [110, -117], [116, -132], [116, -177], [106, -226]], _GSC.screen, .9);
  _GSf(c, [[53, -249], [68, -250], [86, -242], [95, -226], [96, -212], [86, -226], [70, -237], [57, -239]], _GSC.glare, .8);
  _GSface(c, ch, t);
}

// ---- the body ----
function _GSbody(c) {
  // the barrel, its shaded left side, the collar round the neck's dark gap, the seam round its middle
  _GSf(c, [[-136, -60], [-118, -73], [-90, -80], [-40, -84], [20, -85], [70, -82], [95, -75], [107, -62], [108, -30], [107, 20], [105, 70], [102, 108], [92, 128], [75, 145], [50, 155], [22, 162], [-8, 159], [-35, 157], [-62, 150], [-88, 142], [-108, 134], [-122, 116], [-130, 96], [-135, 70], [-139, 30], [-141, -10], [-140, -40]], _GSC.body, .9);
  _GSf(c, [[-138, -55, 1], [-127, -55], [-100, -46], [-80, -41], [-72, -28], [-67, -5], [-63, 20], [-62, 50], [-57, 99], [-50, 118], [-40, 137], [-24, 150], [-8, 159, 1], [-35, 157], [-62, 150], [-88, 142], [-108, 134], [-122, 116], [-130, 96], [-135, 70], [-139, 30], [-141, -10], [-140, -40]], _GSC.bodySide, .9);
  _GSline(c, [[-133, 86], [-95, 96], [-59, 102], [5, 103], [45, 99], [73, 94], [104, 86]], _GSC.seam, 6);
  _GSel(c, -13, -60, 121, 21.5, _GSC.collar);
  _GSf(c, [[-83, -68], [-56, -57.5], [-20, -55], [18, -54.5], [52, -60], [65, -67], [67, -76], [20, -82], [-50, -79]], _GSC.neck, .9);
  _GSline(c, [[-78, -63], [-52, -56], [-20, -53.5], [18, -53], [50, -58.5], [64, -66]], '#854f32', 2.5);
  // the neck, hidden under the head until it lifts
  c.fillStyle = _GSC.neck; rr(c, -44, -104, 76, 46, 14); c.fill();
  // the panel with its display and buttons (hidden behind his forearm as he stands; the chest above it plain orange)
  _GSf(c, [[-26, 14], [58, 10], [62, 45], [57, 78], [-22, 80], [-28, 46]], '#d77234', .6);
  c.fillStyle = '#b8884d'; rr(c, -8, 20, 60, 24, 7); c.fill();
  c.fillStyle = '#95c18a'; rr(c, -4, 24, 52, 16, 6); c.fill();
  c.fillStyle = '#f7d75a'; rr(c, -23, 22, 12, 12, 4); c.fill();
  c.fillStyle = '#9b3f1a'; rr(c, 2, 52, 22, 7, 3.5); c.fill(); rr(c, 2, 63, 22, 7, 3.5); c.fill();
  c.fillStyle = '#6f86c9'; rr(c, 39, 50, 9, 9, 2); c.fill();
  c.fillStyle = '#7f8db8'; rr(c, 39, 63, 9, 6, 2); c.fill(); rr(c, 39, 71, 9, 6, 2); c.fill();
  // the shoulder on the frame's left: its socket and the rim round it
  _GSel(c, -104, -10, 37, 38, _GSC.socketRim);
  _GSel(c, -115.5, -6.5, 36, 37, _GSC.socket);
}

// a boot's outline, unbroken all round (boot and sole as one shape), drawn in the sole's dark tone below its top edge
function _GSbootLine(c, pts, sole) {
  c.save(); c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = _GSC.outline; thru(c, pts, { k: .9 }); c.stroke();
  thru(c, sole, { k: .7 }); c.clip(); c.strokeStyle = '#2a2725'; thru(c, pts, { k: .9 }); c.stroke(); c.restore();
}
// ---- the legs: the boots stay where they stand; each thigh runs from under the body into its knee, its top going
// with the body and its foot with the knee, so the joints meet with no gap however the body moves ----
const _GSthigh = (pts, top, knee, ux, uy) => pts.map(([x, y]) => { const w = 1 - clamp((y - top) / (knee - top)); return [x + ux * w, y + uy * w]; });
function _GSbootL(c) {
  const LB = [[-99, 168], [-88, 167], [-76, 172], [-50, 185], [-32, 192], [-27.5, 222], [-25, 240], [-18, 254], [-12, 268], [-10, 281], [-13, 289.5], [-25, 295], [-45, 297], [-65, 296], [-85, 290.5], [-100, 287], [-111, 281], [-118, 273], [-121, 262], [-122, 248], [-121, 230], [-118, 212], [-114, 195], [-108, 180]];
  _GSf(c, LB, '#e28d3b', .9);
  c.save(); thru(c, LB, { k: .9 }); c.clip();
  _GSf(c, [[-89, 172], [-60, 178], [-32, 192], [-27, 222], [-25, 236], [-58, 226], [-86, 236], [-88, 205]], '#be6b2b', .8);
  _GSf(c, [[-126, 256], [-116, 250], [-112, 262], [-104, 272], [-88, 275], [-74, 262], [-70, 258], [-72, 268], [-86, 282], [-106, 284], [-120, 277]], '#c67533', .7);
  _GSf(c, [[-82, 233], [-58, 225], [-26, 224], [-20, 236], [-22, 246], [-50, 244], [-78, 247]], '#ce7935', .8);
  _GSf(c, [[-80, 242], [-60, 233], [-22, 234], [-19, 248], [-22, 257], [-50, 250], [-76, 256]], '#8f582f', .8);
  _GSline(c, [[-73, 241], [-50, 238], [-26, 240]], '#432d23', 4); _GSline(c, [[-72, 250], [-50, 246], [-25, 251]], '#432d23', 4);
  _GSf(c, [[-84, 282], [-80, 266], [-68, 256], [-45, 250], [-28, 252], [-17, 260], [-11, 272], [-11, 284], [-40, 288], [-70, 287]], '#c2baae', .9);
  // the sole: a pale grey band over its near-black tread, its heel a dark brown
  _GSf(c, [[-130, 268], [-119, 272], [-100, 278], [-87, 281], [-70, 284.5], [-55, 287.5], [-35, 287.5], [-20, 286], [-11, 283.5], [-4, 284], [-4, 304, 1], [-130, 304, 1]], '#2e2b29', .7);
  _GSf(c, [[-88, 281], [-70, 284.5], [-55, 287.5], [-35, 287.5], [-20, 286], [-11, 283.5], [-11, 289.5], [-35, 293.5], [-55, 293.5], [-70, 290.5], [-88, 287]], '#5e5a55', .7);
  _GSf(c, [[-125, 270], [-119, 272], [-100, 278], [-87, 281], [-87, 288], [-104, 287], [-118, 282]], '#4b3a2d', .7);
  _GSel(c, -105, 199, 5.5, 13, '#ae5a19'); _GSel(c, -115, 258, 6, 11, '#b3601d');
  _GSline(c, [[-104, 176], [-114, 196], [-119, 220]], 'rgba(255,214,160,.55)', 3);
  c.restore();
  _GSbootLine(c, LB, [[-134, 270], [-119, 274], [-100, 280], [-87, 283], [-70, 286.5], [-35, 289.5], [-11, 285.5], [0, 284], [0, 310, 1], [-134, 310, 1]]);
}
function _GSbootR(c) {
  const RB = [[22, 167], [30, 166], [44, 172], [62, 185], [87, 186], [90, 205], [94, 216], [102, 226], [106, 242], [111, 254], [116, 265], [118, 273], [112, 280], [100, 285], [76, 287], [45, 282], [16, 275], [7, 265], [1.5, 250], [0.5, 225], [4, 198], [10, 180]];
  _GSf(c, RB, '#d27e35', .9);
  c.save(); thru(c, RB, { k: .9 }); c.clip();
  _GSf(c, [[34, 167], [44, 172], [62, 185], [88, 186], [91, 205], [94, 214], [70, 214], [42, 226], [37, 190]], '#bb682a', .8);
  _GSf(c, [[51, 236], [60, 225], [94, 220], [104, 222], [108, 236], [107, 244], [80, 240], [62, 245]], '#854f2d', .8);
  _GSline(c, [[58, 232], [80, 228], [102, 229]], '#3a2721', 3.5); _GSline(c, [[60, 240], [82, 236], [104, 238]], '#3a2721', 3.5);
  _GSf(c, [[49, 268], [56, 252], [72, 243], [92, 240], [106, 244], [116, 256], [121, 268], [118, 275], [100, 277], [70, 276]], '#c1b9ac', .9);
  _GSf(c, [[0, 262], [8, 266], [35, 273], [48, 271.5], [62, 275.5], [100, 276], [119, 270.5], [130, 270], [130, 300, 1], [0, 300, 1]], '#262424', .7);
  _GSf(c, [[35, 273], [48, 271.5], [62, 275.5], [100, 276], [119, 270.5], [119, 276], [100, 281.5], [62, 281], [35, 278]], '#5f5853', .7);
  _GSf(c, [[2, 264], [8, 266], [35, 273], [48, 271.5], [46, 279], [20, 276], [6, 271]], '#523d32', .7);
  _GSel(c, 17, 191, 6, 13, '#b2561a'); _GSel(c, 13, 249, 6.5, 11, '#af5c18');
  c.restore();
  _GSbootLine(c, RB, [[-4, 264], [8, 268], [35, 275], [62, 277.5], [100, 278], [119, 272.5], [128, 271], [128, 300, 1], [-4, 300, 1]]);
}
function _GSlegR(c, ux, uy) {
  _GSfo(c, _GSthigh([[22, 152], [50, 138], [78, 134], [86, 148], [86, 166], [60, 174], [30, 170]], 140, 172, ux, uy), '#4a4044', .7, _GSC.greyLine);
  _GSbootR(c);
  _GSfo(c, [[46, 153], [85, 151], [88.5, 160], [88.5, 178], [85, 188], [74, 193], [50, 191], [43, 172]], '#453a36', .7, _GSC.greyLine);
  c.fillStyle = '#5a5658'; rr(c, 52, 154, 34, 24, 7); c.fill();
}
function _GSlegL(c, ux, uy) {
  _GSfo(c, _GSthigh([[-101, 124], [-95, 117.5], [-82, 117], [-72, 122.5], [-56, 139], [-42, 157], [-46, 168], [-70, 168], [-96, 168]], 118, 162, ux, uy), '#5a5559', .7, _GSC.greyLine);
  _GSbootL(c);
  _GSfo(c, [[-97, 159], [-36, 158], [-31.5, 164], [-31.5, 190], [-44, 201], [-70, 202], [-80, 195], [-85, 176], [-97, 166]], '#453d41', .6, _GSC.greyLine);
  c.fillStyle = '#525156'; rr(c, -73, 162, 42, 30, 7); c.fill();
  _GSline(c, [[-73.5, 165], [-73.5, 189]], '#2e2a30', 2.5);
}

// ---- the hands: drawn in their forearm's frame (its wrist at 0, 0, the fingers along +x, the thumb toward -y) ----
// shape: rest, open, point, fist, thumb (a thumbs-up); a hand that holds something grips it
function _GShandShape(c, shape) {
  // a dark mitten as big as his forearm's end: the palm, three thick round fingers and a thumb, as the video draws them
  const fin = (a, b, w = 14) => _GScap(c, a, b, w, _GSC.fingerDark);
  c.fillStyle = _GSC.hand; rr(c, -6, -23, 42, 46, 16); c.fill();
  if (shape === 'open') { for (const [y, a] of [[-13, -.22], [0, 0], [13, .22]]) fin([32, y], [32 + Math.cos(a) * 24, y + Math.sin(a) * 24]); fin([10, -18], [22, -40], 14); }
  else if (shape === 'point') { fin([32, -12], [66, -14], 13); fin([30, 2], [40, 4], 15); fin([29, 14], [38, 16], 15); fin([10, -17], [30, -8], 13); }
  else if (shape === 'fist' || shape === 'grip') { for (const y of [-13, 0, 13]) fin([32, y], [40, y + 1], 15); fin([10, -17], [32, -6], 13); }
  else if (shape === 'thumb') { for (const y of [-10, 3, 15]) fin([32, y], [40, y + 1], 15); fin([8, -19], [10, -52], 14); }
  else { for (const [y, l] of [[-13, 13], [0, 16], [13, 13]]) fin([32, y], [32 + l, y + 5], 15); fin([10, -18], [26, -26], 13); }
  c.save(); c.strokeStyle = _GSC.handLit; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2, -14); c.lineTo(-2, 14); c.stroke(); c.restore();
}
// a paint brush held through the fist at g, pointing along a (radians, in his rest frame)
function _GSbrush(c, g, a) {
  c.save(); c.translate(g[0], g[1]); c.rotate(a + Math.PI / 2);
  _GScap(c, [0, 72], [0, -36], 9, '#b5733f'); _GScap(c, [-2, 68], [-2, -34], 3, '#d39a62');
  c.fillStyle = '#c8ccd4'; rr(c, -6, -54, 12, 20, 3); c.fill(); c.fillStyle = '#9aa0ab'; c.fillRect(-6, -42, 12, 3);
  _GSf(c, [[-6, -54], [6, -54], [5, -68], [0, -82], [-5, -68]], '#5b3a22', .8);
  _GSf(c, [[-4.5, -68], [4.5, -68], [0, -83]], '#e8535a', .8);
  c.restore();
}
// the hand on the frame's left gripping the dog card as in the picture: palm, thumb and two fingers round its edge
function _GSgripL(c) {
  _GSf(c, [[88, -23], [75, -12], [66, 0], [70, 20], [76, 38], [74, 58], [80, 70], [95, 74], [115, 70], [128, 60], [126, 54], [110, 58], [90, 54], [86, 40], [84, 20], [86, 5], [94, -8], [96, -18]], _GSC.hand, .8);
  _GSf(c, [[86, 4], [100, 0], [116, -4], [124, -2], [127, 6], [124, 12], [100, 18], [90, 30], [84, 22]], _GSC.finger, .8);
  _GSf(c, [[90, 40], [104, 36], [124, 34], [132, 40], [131, 52], [120, 60], [100, 58], [88, 54]], '#4a3d42', .8);
  _GSline(c, [[70, 2], [73, 24], [78, 46]], _GSC.handLit, 3);
}
// a hand holding cards turns less than its forearm (its wrist takes the rest), at most 20 degrees from as drawn, so the
// cards stay near upright; one with a brush turns more, an empty one goes with its forearm. Drawn in his rest frame,
// turned about its middle where the forearm's bone ends.
function _GShandFrame(c, S, mid, hold) {
  const m = S.M.fore, th = Math.atan2(m[1], m[0]), q = skelAt(S, 'fore', mid);
  const turn = hold === 'cards' ? clamp(th * .3, -.35, .35) : hold === 'brush' ? clamp(th * .6, -.8, .8) : th;
  c.translate(q[0], q[1]); c.rotate(turn); c.translate(-mid[0], -mid[1]);
}

// ---- the cards ----
// a closed outline with rounded corners (r), for the cards
function _GSround(c, pts, r) {
  const n = pts.length;
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i % n], q = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lq = Math.hypot(q[0] - b[0], q[1] - b[1]), k = Math.min(r, la / 2, lq / 2);
    const p0 = [b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la], p1 = [b[0] + (q[0] - b[0]) * k / lq, b[1] + (q[1] - b[1]) * k / lq];
    if (i === 0) c.moveTo(p1[0], p1[1]); else { c.lineTo(p0[0], p0[1]); c.quadraticCurveTo(b[0], b[1], p1[0], p1[1]); }
  }
  c.closePath();
}
const _GSDOG = [[63, -40], [86, -43], [104, -56], [110, -68], [142, -76], [210, -76], [215, 102], [70, 102]];
function _GScardDog(c) {
  _GSround(c, _GSDOG, 9); c.fillStyle = '#f0dda6'; c.fill();
  c.save(); _GSround(c, _GSDOG, 9); c.clip();
  // a puppy: a tan corner by his thumb, the blue foot of the card, the body, a dark paw, the head's fur, its brown top and
  // floppy ears, a cream face, a grey patch, eyes and nose
  _GSf(c, [[58, -44], [88, -45], [108, -62], [110, -54], [92, -38], [94, -24], [88, 8], [58, 10]], '#d3ad7e', .7);
  _GSf(c, [[58, 68, 1], [108, 74], [122, 67], [128, 74], [146, 77], [158, 85], [177, 84], [196, 72], [222, 72, 1], [222, 110, 1], [58, 110, 1]], '#b2cdca', .6);
  _GSf(c, [[98, 21], [111, 18], [152, 25], [189, 28], [200, 40], [200, 62], [178, 79], [160, 82], [146, 76], [124, 72], [104, 71], [97, 50]], '#c5a691', .8);
  _GSf(c, [[156, 81], [180, 83], [204, 70], [204, 57], [190, 60]], '#645f59', .8);
  _GSf(c, [[135, 52], [141, 54], [141, 67], [133, 75], [124, 72], [122, 66]], '#e4c7a9', .8);
  _GSf(c, [[118, -36], [124, -46], [146, -56], [160, -58], [174, -50], [186, -34], [188, -10], [176, 4], [160, 4], [150, 6], [140, -2], [128, -6], [120, -14]], '#ceb085', .8);
  _GSf(c, [[150, -56], [162, -57], [173, -49], [184, -32], [185, -14], [168, -13], [161, -17], [156, -35]], '#a9825e', .8);
  _GSf(c, [[118, -36], [123, -45], [139, -39], [140, -23], [127, -13], [124, -3], [112, -4], [92, 2], [88, 6], [100, -7], [117, -15]], '#b27d5d', .7);
  _GSf(c, [[123, -44], [139, -38], [139, -24], [132, -15], [127, -14], [118, -24]], '#9b6f4a', .8);
  _GSf(c, [[129, -13], [140, -11], [152, 4], [162, 12], [160, 22], [151, 41], [136, 38], [125, 30], [104, 31], [103, 24], [126, 8], [125, 0]], '#e6cda1', .8);
  _GSf(c, [[153, 3], [166, 3], [172, -3], [176, 6], [192, 2], [194, 28], [157, 24], [163, 12], [152, 9]], '#cac6b5', .8);
  _GSel(c, 149, -9, 4.2, 4.5, '#3b3236'); _GSel(c, 162, -10, 4.2, 4.5, '#3b3236'); _GSel(c, 155, 3, 4.5, 3.6, '#2e2629');
  c.restore();
}
function _GScardCar(c) {
  c.save(); c.translate(188, -105); c.rotate(-.035);
  c.fillStyle = '#9fd7b4'; rr(c, -38, -50, 78, 100, 8); c.fill();
  c.fillStyle = '#d83a3f'; rr(c, -32, -22, 46, 24, 9); c.fill(); rr(c, -22, -34, 26, 16, 7); c.fill();
  c.fillStyle = '#bfe3f0'; rr(c, -17, -30, 16, 10, 3); c.fill();
  _GSel(c, -21, 4, 7.5, 7.5, '#2d2a30'); _GSel(c, 5, 4, 7.5, 7.5, '#2d2a30'); _GSel(c, -21, 4, 3, 3, '#c9c9cf'); _GSel(c, 5, 4, 3, 3, '#c9c9cf');
  c.restore();
}
function _GScardCat(c) {
  c.save(); c.translate(272, -108); c.rotate(.14);
  c.fillStyle = '#a9d4f2'; rr(c, -70, -111, 140, 222, 9); c.fill();
  // a kitten in a yellow top: ears, a ginger face, paws out, blue boots
  _GSf(c, [[-26, -84], [-20, -104], [-6, -88]], '#e9a070', .4); _GSf(c, [[6, -88], [20, -104], [26, -84]], '#e9a070', .4);
  _GSel(c, 0, -64, 30, 26, '#f2b98a'); _GSel(c, 0, -54, 17, 12, '#fbe7d0');
  _GSel(c, -11, -68, 4, 4.5, '#3a2a2a'); _GSel(c, 11, -68, 4, 4.5, '#3a2a2a'); _GSel(c, 0, -57, 3.5, 2.5, '#e47a7a');
  _GSel(c, -4, 26, 30, 30, '#f2c14e');
  _GSel(c, -36, 0, 11, 9, '#9b6a4a', -.4); _GSel(c, 40, -24, 12, 9, '#9b6a4a', .5);
  _GSel(c, -20, 60, 13, 10, '#5a86b5'); _GSel(c, 12, 62, 13, 10, '#5a86b5');
  c.restore();
}

// ---- the arms on bones: the grey upper arm from the shoulder, the forearm from the elbow to the hand's middle (where
// handLX/handLY move it from); the hand and what it holds go with it. A robot's limbs stay rigid: each shape moves whole
// with its bone ----
const _GSARML = skel({ up: { from: [-114, -3], to: [-40, 40] }, fore: { parent: 'up', from: [-40, 40], to: [99, 26] } });
const _GSARMR = skel({ up: { from: [94, -22], to: [133, 40] }, fore: { parent: 'up', from: [133, 40], to: [168, -24] } });
const _GSLMID = [99, 26], _GSRMID = [168, -24], _GSRDIR = Math.atan2(-64, 35);
const _GSpose = (K, rest, dx, dy) => dx || dy ? skelPose(K, {}, { reach: { fore: [rest[0] + dx * _GSH, rest[1] + dy * _GSH] }, bend: { fore: -1 } }) : skelPose(K, {});
const _GSon = (c, S, bone) => { const m = S.M[bone]; c.transform(m[0], m[1], m[2], m[3], m[4], m[5]); };
function _GSarmR(c, S, shape, hold) {
  // (hidden behind the dog card as he stands) the shoulder, the upper arm, the forearm raised to the hand
  _GSel(c, 94, -22, 24, 24, '#c4652a');
  c.save(); _GSon(c, S, 'up'); _GScap(c, [94, -22], [133, 40], 31, _GSC.greyEdge); _GScap(c, [94, -22], [133, 40], 26, _GSC.grey); c.restore();
  if (hold === 'cards') { c.save(); _GShandFrame(c, S, _GSRMID, hold); _GScardCar(c); _GScardCat(c); c.restore(); }
  c.save(); _GSon(c, S, 'fore'); c.translate(133, 40); c.rotate(_GSRDIR);
  // a fat round cylinder like the other forearm: its underside in shade, a dark vent, a lit top edge
  const FR = [[-24, -6], [-18, -24], [10, -29], [46, -29], [62, -22], [68, 0], [62, 22], [46, 29], [10, 29], [-18, 24]];
  _GSf(c, FR, _GSC.body, .9);
  c.save(); thru(c, FR, { k: .9 }); c.clip(); _GSf(c, [[-30, 12, 1], [80, 12, 1], [80, 40, 1], [-30, 40, 1]], _GSC.foreLow, 0); c.restore();
  c.fillStyle = _GSC.slot; rr(c, 6, 14, 40, 8, 4); c.fill();
  _GSline(c, [[-12, -24], [26, -27], [54, -24]], _GSC.foreLine, 3.5);
  c.restore();
  c.save(); _GShandFrame(c, S, _GSRMID, hold);
  const g = [_GSRMID[0] - Math.cos(_GSRDIR) * 2, _GSRMID[1] - Math.sin(_GSRDIR) * 2];
  if (hold === 'brush') _GSbrush(c, g, -1.22);
  c.translate(_GSRMID[0] - Math.cos(_GSRDIR) * 22, _GSRMID[1] - Math.sin(_GSRDIR) * 22); c.rotate(_GSRDIR);
  _GShandShape(c, shape === 'rest' && hold !== 'none' ? 'grip' : shape);
  c.restore();
}
function _GSarmL(c, S, shape, hold) {
  c.save(); _GSon(c, S, 'up'); _GScap(c, [-116, -4], [-42, 38], 33, _GSC.greyEdge); _GScap(c, [-116, -4], [-42, 38], 28, _GSC.grey); c.restore();
  if (hold === 'cards') { c.save(); _GShandFrame(c, S, _GSLMID, hold); _GScardDog(c); c.restore(); }
  // the forearm across his chest: lit like it, its top edge in a line, its underside in shade with a dark vent
  c.save(); _GSon(c, S, 'fore');
  const FORE = [[-50, 50], [-47, 33], [-43, 19], [-20, 9], [20, 3], [55, -1], [74, 4], [83, 24], [83, 56], [75, 72], [50, 81], [20, 84], [-15, 81], [-36, 72], [-46, 62]];
  _GSf(c, FORE, _GSC.body, .9);
  c.save(); thru(c, FORE, { k: .9 }); c.clip();
  _GSf(c, [[-60, 58, 1], [-32, 55], [16, 58], [48, 54], [60, 61], [76, 60], [90, 63, 1], [90, 95, 1], [-60, 95, 1]], _GSC.foreLow, .8);
  c.restore();
  _GSf(c, [[-33, 57], [-12, 58], [16, 59], [40, 57], [54, 55], [55, 61], [48, 65], [28, 68], [-15, 67], [-32, 62]], _GSC.slot, .8);
  _GSline(c, [[-27, 62], [10, 63.5], [48, 61]], _GSC.slotDeep, 2.5);
  _GSline(c, [[-22, 11], [0, 6], [30, 2], [60, 0]], _GSC.foreLine, 4);
  _GSline(c, [[-2, 77], [16, 78], [32, 78]], '#c66b24', 3);
  _GSline(c, [[-35, 72], [-46, 61], [-49, 40], [-43, 20]], '#d98a3e', 2.5);
  c.restore();
  c.save(); _GShandFrame(c, S, _GSLMID, hold);
  if (shape === 'rest' && hold === 'cards') _GSgripL(c);
  else {
    if (hold === 'brush') _GSbrush(c, [100, 24], -Math.PI / 2);
    c.translate(74, 28); c.rotate(-.1); _GShandShape(c, shape === 'rest' && hold !== 'none' ? 'grip' : shape);
  }
  c.restore();
}
function _GSarms(c, p, ch, flip) {
  // the arm on the frame's left is the code's left one, unless he is mirrored: then his right one is drawn there
  const h = (k, d) => p[k] ?? d;
  const L = flip ? { dx: -(ch.handRX ?? 0), dy: ch.handRY ?? 0, shape: h('handR', 'rest'), hold: h('holdR', 'cards') } : { dx: ch.handLX ?? 0, dy: ch.handLY ?? 0, shape: h('handL', 'rest'), hold: h('holdL', 'cards') };
  const R = flip ? { dx: -(ch.handLX ?? 0), dy: ch.handLY ?? 0, shape: h('handL', 'rest'), hold: h('holdL', 'cards') } : { dx: ch.handRX ?? 0, dy: ch.handRY ?? 0, shape: h('handR', 'rest'), hold: h('holdR', 'cards') };
  _GSarmR(c, _GSpose(_GSARMR, _GSRMID, R.dx, R.dy), R.shape, R.hold);
  _GSarmL(c, _GSpose(_GSARML, _GSLMID, L.dx, L.dy), L.shape, L.hold);
}

function _GSDraw(c, p, ch, x) {
  const inn = ch.in ?? 1;
  if (inn <= 0) return;
  const t = x.t ?? 0, idle = p.idle ?? 1, rad = d => d * Math.PI / 180, flip = (p.flip ?? 0) >= .5, sx = flip ? -1 : 1;
  c.save();
  c.globalAlpha *= clamp(inn * 1.4);
  if (flip) c.scale(-1, 1);
  // the body's move: his boots stay planted while it leans up to 3% or sinks up to 4% (rises up to 2.5%), past that they go too
  const bx = sx * (ch.bodyX ?? 0) * _GSH, by = (ch.bodyBob ?? 0) * _GSH;
  const fx = _GSslack(bx, -3 * _GSH, 3 * _GSH), fy = _GSslack(by, -2.5 * _GSH, 4 * _GSH);
  const breath = Math.sin(t * 1.9) * 1.1 * idle, ux = bx - fx, uy = by - fy - breath;
  // a soft shadow under him on the ground
  c.save(); c.translate(fx, _GSFEET[1]); c.scale(1, .13);
  const g = c.createRadialGradient(0, 0, 10, 0, 0, 165 * (1 + Math.min(0, fy) / 400));
  g.addColorStop(0, 'rgba(40,30,60,.3)'); g.addColorStop(1, 'rgba(40,30,60,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 170, 0, Math.PI * 2); c.fill(); c.restore();
  // the whole of him tilts about his feet
  c.translate(fx, fy);
  c.translate(_GSFEET[0], _GSFEET[1]); c.rotate(rad(sx * (ch.bodyTilt ?? 0))); c.translate(-_GSFEET[0], -_GSFEET[1]);
  _GSlegR(c, ux, uy);
  c.save(); c.translate(ux, uy); _GSbody(c); c.restore();
  _GSlegL(c, ux, uy);
  c.save(); c.translate(ux, uy);
  // the head on its neck: its own tilt and move, and a slow bob of its own (idle)
  c.save();
  c.translate(sx * (ch.headX ?? 0) * _GSH, (ch.headBob ?? 0) * _GSH + Math.sin(t * 1.7) * 1.2 * idle);
  c.translate(_GSNECK[0], _GSNECK[1]); c.rotate(rad(sx * (ch.headTilt ?? 0)) + Math.sin(t * 1.3) * .012 * idle); c.translate(-_GSNECK[0], -_GSNECK[1]);
  _GShead(c, ch, t * idle, t);
  c.restore();
  _GSarms(c, p, ch, flip);
  c.restore();
  c.restore();
}

function draw(c, p, ch, x) {
  switch (p.pose) {
    case 'stand': return _GSDraw(c, p, ch, x);
    default: return _gbSitDraw(c, p, ch, x);
  }
}
