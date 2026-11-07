// ref: picture 1 x 52.5–85.5, y 32–91
// Granibot (granibot-agent) drawn by hand from its measure: each part a whole shape through its regions' points (thru),
// back to front. The head tilts about its neck toward Maya (look), the raised forearm and hand swing about the elbow
// three times (wave), the glowing eye arcs flatten to lines at the middle of a blink.
const GA = {
  side: '#ef7d2f', front: '#f49b3d', collar: '#cf6427', belt: '#ca6020', seat: '#f9a040', seatRim: '#e97d37',
  face: '#f79f3f', headSide: '#ef7f2f', screen: '#050301', bezel: '#b0673e', bezelIn: '#cb6a28',
  glow: '#f6e35a', halo: 'rgba(246,222,70,0.55)', glowShadow: '#f5d93a',
  neck: '#3f3234', neckLit: '#b16846',
  panel: '#d77234', panelRim: '#b8884d', display: '#95c18a',
  grey: '#635d6e', greyL: '#615c6c', groove: '#3d3d51', grooveL: '#393b55',
  hand: '#5d5a6c', finger: '#2b313b', fingerB: '#2b2934',
  bootL: '#f9a240', bootLRim: '#e0722f', soleL: '#c35924', bootR: '#f89d3f', bootRRim: '#e2732e', soleR: '#c45522',
  edgeLit: 'rgba(255,214,160,.75)',
};
const _ga = (c, pts, col, k = 1) => { thru(c, pts, { k }); c.fillStyle = col; c.fill(); };
const _gaLine = (c, pts, col, w) => { c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; thru(c, pts, { open: true }); c.stroke(); c.restore(); };
const _gaBump = v => v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0;

// ---- legs and boots ----
function _gaLegL(c) {
  _ga(c, [[-103, 152], [-86, 144], [-70, 146], [-55, 166], [-42, 186], [-62, 200], [-84, 206], [-90, 180]], GA.greyL, .8);
  c.save(); c.strokeStyle = GA.grooveL; c.lineWidth = 3.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-86, 148); c.quadraticCurveTo(-72, 170, -68, 198); c.moveTo(-74, 146); c.quadraticCurveTo(-62, 168, -60, 192); c.stroke(); c.restore();
  // the boot: its upper, its rim, then its sole facing us
  _ga(c, [[-160, 143], [-135, 156], [-105, 154], [-94, 161], [-84, 184], [-85, 201], [-93, 212], [-133, 234], [-128, 210], [-132, 180], [-147, 156]], GA.bootL, .8);
  _ga(c, [[-173, 142], [-153, 158], [-140, 186], [-136, 222], [-148, 242], [-133, 237], [-127, 220], [-129, 186], [-146, 154], [-161, 142]], GA.bootLRim, .8);
  _ga(c, [[-179, 143], [-191, 153], [-196, 168], [-194, 200], [-179, 230], [-164, 241], [-152, 242], [-143, 234], [-139, 220], [-142, 186], [-157, 158], [-172, 143]], GA.soleL, .9);
  _gaLine(c, [[-150, 148], [-133, 156], [-110, 154], [-96, 160], [-86, 180], [-86, 202], [-108, 224], [-145, 240]], '#dda56e', 4.5);
}
function _gaLegR(c) {
  _ga(c, [[84, 166], [100, 154], [122, 151], [143, 154], [152, 166], [144, 186], [120, 204], [103, 222], [96, 192]], GA.grey, .8);
  c.save(); c.strokeStyle = GA.groove; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(92, 164); c.quadraticCurveTo(112, 178, 116, 210); c.moveTo(116, 153); c.quadraticCurveTo(133, 170, 137, 194); c.stroke(); c.restore();
  _gaLine(c, [[91, 164], [104, 172], [114, 190], [116, 210]], '#3d3d51', 5);
  _ga(c, [[36, 168], [62, 176], [80, 171], [97, 186], [102, 205], [94, 230], [56, 259], [63, 238], [63, 205], [53, 183]], GA.bootR, .8);
  _ga(c, [[29, 164], [49, 166], [58, 174], [53, 183], [62, 205], [63, 240], [53, 260], [45, 258], [53, 240], [53, 216], [44, 186], [27, 171]], GA.bootRRim, .8);
  _ga(c, [[13, 172], [2, 184], [-5, 207], [-1, 244], [8, 259], [45, 259], [53, 235], [48, 196], [35, 175], [27, 171]], GA.soleR, .9);
  _gaLine(c, [[82, 173], [96, 185], [102, 205], [100, 225], [70, 252], [58, 258]], '#d5a16a', 4.5);
}

// ---- the body ----
function _gaBody(c) {
  // its whole shape in the shade colour, then its lit front
  _ga(c, [[-80, -24], [-40, -36], [30, -32], [121, -36], [172, -30], [180, -10], [176, 40], [173, 85], [168, 128], [118, 146], [100, 160], [80, 172], [60, 176], [45, 165], [22, 165], [5, 178], [-3, 196], [-33, 186], [-52, 174], [-72, 145], [-80, 120], [-88, 60], [-88, 8]], GA.side, .8);
  _ga(c, [[-80, -23], [-88, 8], [-88, 51], [-81, 107], [-74, 125], [23, 143], [79, 143], [98, 139], [104, 80], [110, 20], [122, -4], [79, 2], [5, 0], [-49, -10]], GA.front, .9);
  // the seat between the legs, its rim, the belt
  _ga(c, [[-74, 132], [-72, 143], [-51, 174], [-33, 186], [-3, 196], [5, 178], [22, 165], [49, 165], [63, 176], [80, 171], [100, 154], [97, 150], [-9, 146]], GA.seat, .8);
  _ga(c, [[168, 130], [118, 144], [110, 150], [135, 150], [154, 165]], GA.seatRim, .8);
  _ga(c, [[-76, 122], [-73, 133], [-19, 145], [38, 151], [97, 150], [101, 154], [118, 144], [169, 130], [166, 122], [97, 141], [35, 142], [-30, 134]], GA.belt, .8);
  // the collar ring round the neck
  _ga(c, [[-78, -24], [-49, -11], [-12, -3], [79, 2], [125, -5], [175, -25], [168, -33], [148, -39], [121, -34], [119, -24], [102, -16], [36, -10], [-16, -18], [-28, -24], [-34, -36], [-54, -39]], GA.collar, .8);
  // the soft light down its left edge
  _gaLine(c, [[-95, 44], [-87, 53], [-84, 97], [-77, 142], [-48, 182], [-9, 197]], '#dfa675', 4.5);
  // the chest panel and its display
  _ga(c, [[-46, 34], [-46, 71], [-38, 107], [-33, 114], [21, 124], [45, 118], [53, 88], [57, 58], [53, 41], [-37, 31]], GA.panel, .7);
  c.save(); c.fillStyle = 'rgba(160,70,25,.35)'; thru(c, [[-44, 36], [52, 43], [55, 52], [-44, 44]], { k: .6 }); c.fill(); c.restore();
  c.fillStyle = GA.panelRim; rr(c, -17, 45, 59, 25, 6); c.fill();
  c.fillStyle = GA.display; rr(c, -13, 49, 52, 17, 5); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -9, 51, 30, 4, 2); c.fill();
  c.fillStyle = '#f2c94c'; rr(c, -35, 50, 13, 13, 3); c.fill();
  c.fillStyle = '#b8551f'; rr(c, -18, 84, 30, 7, 3.5); c.fill(); rr(c, -16, 97, 26, 7, 3.5); c.fill();
  c.fillStyle = '#6b78a6'; rr(c, 30, 79, 9, 9, 2); c.fill(); c.fillStyle = '#9c5a4a'; rr(c, 28, 96, 14, 5, 2.5); c.fill(); rr(c, 28, 105, 14, 5, 2.5); c.fill();
  // the dark neck under the head
  c.fillStyle = GA.neck; c.beginPath(); c.ellipse(45, -24, 80, 12, 0, 0, Math.PI * 2); c.fill();
  _gaLine(c, [[-28, -24], [-16, -19], [27, -13], [82, -13], [107, -19], [122, -28]], GA.neckLit, 2.5);
}

// ---- the resting arm (the frame's right) ----
function _gaArmRest(c) {
  // the dark mitten hand under the cuff
  _ga(c, [[183, 186], [194, 180], [232, 178], [237, 184], [228, 196], [209, 203], [194, 199]], '#645d67', .8);
  c.fillStyle = GA.fingerB;
  _ga(c, [[183, 173], [192, 181], [176, 202], [169, 204], [165, 199], [167, 189]], '#302733', .8);
  _ga(c, [[194, 197], [209, 203], [208, 218], [201, 230], [190, 225]], '#272431', .8);
  _ga(c, [[224, 194], [230, 201], [230, 219], [221, 227], [215, 222], [210, 201]], '#2e2c36', .8);
  _ga(c, [[236, 182], [247, 197], [248, 207], [244, 211], [236, 209], [227, 196]], GA.fingerB, .8);
  // grey upper arm, shoulder ball, orange forearm
  _ga(c, [[161, 26], [178, 22], [196, 40], [215, 80], [182, 90], [157, 44]], '#615d70', .8);
  c.save(); c.strokeStyle = '#3d3b52'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(170, 45); c.lineTo(192, 40); c.moveTo(177, 63); c.lineTo(201, 58); c.stroke(); c.restore();
  _ga(c, [[179, -6], [190, 11], [193, 35], [178, 21], [164, 20], [154, 31], [153, 40], [168, 66], [149, 63], [132, 44], [133, 13], [149, -5]], '#cd5e24', .8);
  _gaLine(c, [[179, -4], [191, 12], [194, 37]], '#b06e4f', 4.5);
  _gaLine(c, [[192, 37], [178, 23], [165, 21], [155, 34], [158, 50], [174, 75]], '#b06e4f', 3.5);
  _ga(c, [[215, 80], [230, 92], [243, 125], [244, 154], [236, 178], [205, 184], [192, 160], [190, 120], [201, 81]], '#f9a144', .9);
  _ga(c, [[197, 82], [185, 89], [178, 101], [174, 134], [181, 169], [192, 180], [201, 183], [189, 144], [190, 111]], '#ea7e34', .8);
  c.fillStyle = '#ce6321'; c.beginPath(); c.ellipse(223, 113, 9, 17, -.1, 0, Math.PI * 2); c.fill();
  _gaLine(c, [[182, 90], [175, 126], [178, 170]], '#efa279', 4.5);
  _gaLine(c, [[173, 120], [166, 140], [154, 168]], '#efa279', 3.5);
}

// ---- the raised arm (the frame's left): upper arm fixed, forearm and hand about the elbow ----
const _GA_ELBOW = [-140, 45];
function _gaUpperArm(c) {
  _ga(c, [[-100, 10], [-132, 17], [-145, 50], [-120, 54], [-96, 46]], '#666170', .7);
  c.save(); c.strokeStyle = GA.groove; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-112, 16); c.lineTo(-114, 48); c.moveTo(-124, 18); c.lineTo(-127, 50); c.stroke(); c.restore();
}
function _gaShoulder(c) {
  _ga(c, [[-81, -24], [-99, -11], [-108, 11], [-103, 32], [-88, 46], [-86, 1]], '#c9652a', .8);
}
function _gaForearm(c) {
  // the hand first, its cuff edge tucked under the forearm
  _ga(c, [[-207, -79], [-198, -79], [-191, -49], [-202, -46]], GA.finger, .8);
  _ga(c, [[-232, -70], [-223, -67], [-210, -50], [-217, -38], [-224, -38], [-233, -54]], '#333942', .8);
  _ga(c, [[-247, -45], [-236, -44], [-223, -36], [-227, -20], [-246, -33]], '#2c2a30', .8);
  _ga(c, [[-168, -59], [-164, -53], [-166, -37], [-175, -24], [-183, -24], [-187, -33], [-180, -48]], '#27252e', .8);
  _ga(c, [[-180, -49], [-209, -50], [-224, -38], [-226, -6], [-200, 2], [-178, -10], [-172, -24], [-186, -28], [-187, -40]], GA.hand, .8);
  c.save(); c.strokeStyle = 'rgba(160,156,180,.55)'; c.lineWidth = 2.5; c.lineCap = 'round'; thru(c, [[-216, -38], [-206, -45], [-192, -45]], { open: true }); c.stroke(); c.restore();
  // the forearm: its shaded underside, then its lit top
  _ga(c, [[-164, -32], [-140, 8], [-137, 41], [-150, 47], [-165, 56], [-191, 43], [-211, 23], [-226, -5], [-212, -1], [-194, -1], [-176, -12]], '#ea8236', .9);
  _ga(c, [[-164, -32], [-175, -12], [-194, -1], [-163, 37], [-150, 43], [-138, 41], [-139, 8]], '#f9a13e', .9);
  _gaLine(c, [[-165, -35], [-147, -6], [-137, 18], [-137, 40]], '#d9a368', 4.5);
  _gaLine(c, [[-166, -34], [-178, -13], [-193, -2]], '#d9a368', 3.5);
}

// ---- the head ----
function _gaHead(c, ch, t) {
  // left antenna and ear
  _ga(c, [[-94, -190], [-97, -238], [-91, -246, 1], [-83, -244, 1], [-79, -232], [-80, -192]], '#cb7436', .6);
  _ga(c, [[-91, -218], [-92, -234], [-89, -238], [-88, -234], [-88, -220]], '#e0904a', .6);
  _ga(c, [[-89, -189], [-106, -178], [-113, -155], [-114, -126], [-109, -112], [-98, -105], [-95, -152]], '#ea8233', .8);
  _gaLine(c, [[-110, -166], [-114, -138], [-110, -114], [-99, -102], [-96, -70], [-82, -52], [-58, -40]], '#e7ad6d', 4);
  // right antenna, swaying a hair with the clock
  c.save(); c.translate(192, -172); c.rotate(Math.sin(t * 2.2) * .04); c.translate(-192, 172);
  _ga(c, [[186, -175, 1], [205, -218], [213, -227], [219, -215], [207, -196], [199, -168, 1]], '#cc6e31', .6);
  _ga(c, [[200, -205], [208, -219], [213, -222], [214, -214], [205, -199]], '#ce6f32', .6);
  c.restore();
  // the head: its darker right side, its lit front, the light along its top and left edge
  _ga(c, [[-64, -233], [-38, -250], [20, -259], [104, -256], [146, -247], [172, -234], [185, -216], [192, -193], [194, -130], [193, -89], [183, -60], [155, -38], [105, -32], [-31, -35], [-67, -45], [-85, -57], [-96, -73], [-98, -139], [-85, -204]], GA.headSide, .9);
  _ga(c, [[-64, -233], [-80, -217], [-87, -204], [-98, -139], [-96, -73], [-85, -57], [-67, -45], [-31, -35], [78, -31], [105, -34], [117, -41], [133, -69], [138, -150], [140, -202], [150, -223], [172, -234], [146, -247], [104, -256], [20, -259], [-38, -250]], GA.face, .9);
  _gaLine(c, [[-76, -222], [-54, -242], [-20, -255], [20, -259], [78, -257]], '#e8b069', 4);
  _gaLine(c, [[-92, -176], [-95, -130], [-92, -88], [-80, -60]], 'rgba(255,214,150,.8)', 3);
  _gaLine(c, [[-30, -36], [18, -30], [106, -32]], '#c59259', 2.5);
  // the right ear disc
  _ga(c, [[177, -173], [161, -158], [154, -119], [163, -92], [172, -85], [189, -87], [178, -99], [168, -124], [171, -149], [178, -162], [189, -171]], '#f99d40', .9);
  _ga(c, [[194, -170], [182, -158], [175, -145], [172, -114], [179, -99], [195, -88], [208, -105], [211, -141], [208, -157]], '#f4953c', .9);
  _gaLine(c, [[190, -168], [178, -152], [172, -130], [176, -112]], '#cf691e', 4);
  // the screen in its bezel
  _ga(c, [[-63, -205], [-77, -168], [-81, -128], [-80, -92], [-69, -72], [-23, -58], [42, -52], [89, -56], [109, -68], [119, -96], [121, -168], [116, -191], [109, -202], [81, -214], [13, -221], [-46, -218]], GA.bezel, .9);
  _ga(c, [[-66, -208], [-78, -179], [-85, -131], [-84, -91], [-74, -70], [-44, -58], [29, -49], [90, -52], [110, -63], [114, -75], [103, -60], [89, -56], [20, -52], [-40, -60], [-69, -71], [-79, -86], [-82, -103], [-78, -164], [-70, -195], [-48, -218]], GA.bezelIn, .8);
  _ga(c, [[-61, -203], [-73, -172], [-78, -132], [-77, -93], [-65, -73], [-38, -63], [28, -56], [89, -59], [106, -69], [114, -103], [117, -152], [113, -185], [104, -200], [68, -211], [15, -216], [-40, -214]], GA.screen, .9);
  _gaLine(c, [[121, -166], [123, -130], [120, -100]], '#d0722f', 2.5);
  // the glowing face: two eye arches (flattened to lines at the middle of a blink) and a smile; the glow breathes
  const lid = 1 - _gaBump(ch.blink ?? 0);
  const pulse = 1 + .15 * Math.sin(t * 2);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  const eye = (cx, cy, r) => {
    const s = Math.max(.04, lid);
    c.moveTo(cx - r, cy);
    c.ellipse(cx, cy, r, r * s, 0, Math.PI, Math.PI * 2);
  };
  for (const [col, w, blur] of [['#2d2606', 24, 0], ['#d6cb5a', 9, 6 * pulse]]) {
    c.strokeStyle = col; c.lineWidth = w; c.shadowColor = GA.glowShadow; c.shadowBlur = blur;
    c.beginPath(); eye(-34, -137, 20); eye(56, -129, 20); c.stroke();
  }
  // the smile, a filled glowing crescent
  c.shadowColor = GA.glowShadow; c.shadowBlur = 6 * pulse; c.fillStyle = '#b4ab51';
  c.beginPath(); c.moveTo(-9, -114); c.quadraticCurveTo(8, -108, 25, -113); c.quadraticCurveTo(22, -97, 8, -96); c.quadraticCurveTo(-5, -98, -9, -114); c.fill();
  c.restore();
  // a faint sheen across the glass
  c.save(); c.globalAlpha *= .12; c.fillStyle = '#ffffff';
  thru(c, [[-55, -198], [10, -208], [-20, -185], [-64, -150]], { k: .8 }); c.fill(); c.restore();
}

function draw(c, p, ch, x) {
  const t = x?.t ?? 0;
  c.save();
  groundShadow(c, 25, 236, 240, 30);

  // the swing of the raised forearm: three side-to-side swings, easing in and out
  const w = clamp(ch.wave ?? 0, 0, 1);
  const swing = w > 0 && w < 1 ? Math.sin(eio(w) * Math.PI * 6) * .32 * Math.min(1, Math.sin(Math.PI * w) * 2.2) : 0;
  // the head's tilt toward Maya, about the neck
  const look = clamp(ch.look ?? 0, 0, 1), lk = eio(look);

  _gaUpperArm(c);
  _gaBody(c);
  _gaShoulder(c);
  _gaArmRest(c);
  _gaLegL(c);
  _gaLegR(c);

  c.save();
  c.translate(_GA_ELBOW[0], _GA_ELBOW[1]); c.rotate(swing); c.translate(-_GA_ELBOW[0], -_GA_ELBOW[1]);
  _gaForearm(c);
  // the elbow joint stays whole under the swing
  c.fillStyle = '#666170'; c.beginPath(); c.arc(_GA_ELBOW[0] + 2, _GA_ELBOW[1] - 1, 7, 0, Math.PI * 2); c.fill();
  c.restore();

  c.save();
  c.translate(30, -28); c.rotate(-.15 * lk); c.translate(-30 - 6 * lk, 28 + 2 * lk);
  _gaHead(c, ch, t);
  c.restore();

  c.restore();
}
