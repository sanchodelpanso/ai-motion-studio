// SC 11 · zip-the-zip, on the mat (take zip-the-zip@mat). Scene 10's machines stay; the roll and tape go, three pages
// come in at the left and the flow ends at a zip file. The 70 KB slip loops back under the machines to the input and
// goes through again into the zip: a .zip header (+0.1 KB) lands on it and a card, 70 KB → 70.1 KB ↑ BACKFIRE. Then
// no ribbons at the first machine (0 repeats), four flat bars at the second (all equal).
// Then the machines go; what is in the file: a square of noise; beside it Hamlet, before: striped, one repeat boxed.
const ZM10 = { y: 450, rollX: 150, s1: 590, s2: 1090, sw: 330, sh: 400, h: [104, 74, 50], text: 'the king, my lord.     the queen, my lord.     the play, my lord.     ' };
function zm10Icon(g, i, s = 1) {
  g.save(); g.scale(s, s); g.strokeStyle = ZM.orange; g.fillStyle = ZM.orange; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  if (!i) { g.beginPath(); g.arc(0, 0, 34, Math.PI * .15, Math.PI * 1.55); g.stroke(); g.beginPath(); g.moveTo(22, -44); g.lineTo(-6, -36); g.lineTo(14, -16); g.closePath(); g.fill(); }
  else { g.beginPath(); g.moveTo(0, -34); g.lineTo(-30, 2); g.moveTo(0, -34); g.lineTo(30, 2); g.moveTo(30, 2); g.lineTo(12, 36); g.moveTo(30, 2); g.lineTo(48, 36); g.stroke(); for (const [qx, qy] of [[0, -34], [-30, 2], [30, 2], [12, 36], [48, 36]]) { g.beginPath(); g.arc(qx, qy, 9, 0, Math.PI * 2); g.fill(); } }
  g.restore();
}
function zm11Square(c, x, y, s, k, o = {}) {
  if (k <= 0) return; const n = 26, cell = s / n, e = eout(k);
  zpPaper(c, x, y, s + 28, s + 28, { lift: 9, a: clamp(k * 3), col: ZM.paper, r: 4, edge: null, rot: o.rot || 0 }, (g) => {
    g.fillStyle = '#2F3A44'; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if ((i + j) / (2 * n) > e * 1.2) continue; const on = o.stripes ? ((i + (j % 2) * 0) % 5 < 2) !== (hash(i, j + 40) > .93) : hash(i * 7 + 3, j * 13 + 5) > .5; if (on) g.fillRect(-s / 2 + i * cell + 1, -s / 2 + j * cell + 1, cell - 2, cell - 2); }
    if (o.box > 0) { g.strokeStyle = ZM.orange; g.lineWidth = 8; g.globalAlpha *= clamp(o.box * 2); const bw = cell * 2 + 8; g.strokeRect(-s / 2 + 5 * cell - 4, -s / 2 - 4, bw, (s + 8) * eout(o.box)); }
  });
}
/** A zip file of paper: a page with a folded corner, a zipper down its middle, its pull at the top. */
function zm11Zip(c, x, y, s = 1, o = {}) {
  const w = 128 * s, h = 160 * s, f = 34 * s;
  zpPaper(c, x, y, w, h, { lift: 8, col: ZM.paper, r: 3, edge: null, path: (g, w, h) => { g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2 - f, -h / 2); g.lineTo(w / 2, -h / 2 + f); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.closePath(); } }, (g) => {
    g.fillStyle = '#D9CFB4'; g.beginPath(); g.moveTo(w / 2 - f, -h / 2); g.lineTo(w / 2 - f, -h / 2 + f); g.lineTo(w / 2, -h / 2 + f); g.closePath(); g.fill();
    g.fillStyle = '#3A4650'; g.fillRect(-9 * s, -h / 2, 18 * s, h * .62);
    g.fillStyle = '#C9BFA2'; for (let q = 0; q < 9; q++) g.fillRect((q % 2 ? 1 : -7) * s, -h / 2 + 6 * s + q * 10 * s, 6 * s, 5 * s);
    g.fillStyle = '#3A4650'; g.fillRect(-14 * s, -h / 2 + h * .62 - 4 * s, 28 * s, 24 * s); g.fillStyle = ZM.paper; g.fillRect(-7 * s, -h / 2 + h * .62 + 4 * s, 14 * s, 9 * s);
  });
}
/** Three paper pages, fanned: lines of text on each. */
function zm11Docs(c, x, y, s = 1) {
  for (let i = 0; i < 3; i++) zpPaper(c, x + (i - 1) * 46 * s, y + (i - 1) * 4 * s, 78 * s, 100 * s, { lift: 5 + i, col: ZM.paper, r: 2, edge: null, rot: (i - 1) * .03 }, (g) => {
    g.fillStyle = 'rgba(37,40,43,.55)'; for (let q = 0; q < 6; q++) g.fillRect(-26 * s, -32 * s + q * 12 * s, (q === 5 ? 30 : 52) * s, 4 * s);
  });
}
function draw(c, p, ch, x) {
  const D = ZM10, cv = (k) => clamp(ch[k] || 0), clear = cv('clear'), loop = cv('loop'), pass = cv('pass'), none = cv('none'), bars = cv('bars'), bigger = cv('bigger'), machOut = cv('machOut'), noise = cv('noise'), ham = cv('ham'), box = cv('box');
  c.save(); c.translate(-W / 2, -H / 2);
  const mo = ein(machOut), ma = 1 - clamp(machOut * 4 - 3);
  // the machines of scene 10; its tape and roll leave to the left
  if (ma > 0) {
    c.save(); c.globalAlpha *= ma; c.translate(0, -900 * mo);
    const ta = 1 - clamp(clear * 1.5);
    if (ta > 0) { zmStrip(c, D.rollX - 900 * ein(clear), 1720, D.y, D.h[2], { a: ta }); zmRoll(c, D.rollX - 900 * ein(clear), D.y, 128, { wid: 126, a: ta }); }
    // the belt the slip rides on
    // the flow, left to right: orange arrows into, between and out of the machines
    const dk = eout(clamp(clear * 2 - .9)); if (dk > 0) zm11Docs(c, lerp(-160, 190, dk), D.y);
    for (const [xa, xb] of [[D.rollX + 110, D.s1 - D.sw / 2 - 12], [D.s1 + D.sw / 2 + 12, D.s2 - D.sw / 2 - 12], [D.s2 + D.sw / 2 + 12, 1336]]) zmLine(c, [[xa, D.y], [xb, D.y]], { lw: 7, head: 16 });
    if (dk > 0) zm11Zip(c, 1420, D.y - 700 * (1 - dk), 1 + .1 * eout(bigger));
    // what zipping it again did: a header on top, and the result
    if (bigger > 0) { const k = eout(bigger); zmCard(c, 1390, D.y - 250 - 24 * (1 - k), [['.zip header', 38, 700], ['(+0.1 KB)', 28, 500]], { a: clamp(bigger * 3), rot: -.02, lift: 7 }); zmLine(c, [[1400, D.y - 196], [1414, D.y - 104]], { k: bigger * 2 - .5, lw: 4, head: 11, col: ZM.paper });
      zmCard(c, 1190, 770 + 24 * (1 - k), [['70 KB → 70.1 KB ↑', 40, 700], ['BACKFIRE', 34, 700], ['(too random to compress)', 24, 500]], { a: clamp(bigger * 3 - .6), rot: .02, lift: 8 }); zmLine(c, [[1400, 700], [1418, D.y + 110]], { k: bigger * 2 - 1, lw: 4, head: 11, col: ZM.paper }); }
    [[D.s1, 'LZ77', 0], [D.s2, 'HUFFMAN', 1]].forEach(([sx, name, i]) => {
      const on = clamp(1 - Math.abs(pass * 3 - 1 - i) * 1.6);
      zmStation(c, sx, D.y, D.sw, D.sh, name, { on, draw: (g) => { g.fillStyle = '#2A333B'; g.fillRect(-D.sw / 2, -D.h[2] / 2 - 8, 26, D.h[2] + 16); g.fillRect(D.sw / 2 - 26, -D.h[2] / 2 - 8, 26, D.h[2] + 16);
        if (i === 1 && bars > 0) { for (let q = 0; q < 4; q++) { const bh = 96 * eout(clamp(bars * 1.6 - q * .12)); g.fillStyle = ZM.orange; g.fillRect(-96 + q * 52, -66 - bh, 40, bh); zpText(g, ['00', '01', '10', '11'][q], -76 + q * 52, -46, { size: 24, w: 700, col: ZM.ink }); } }
        else { g.save(); g.translate(0, -112); zm10Icon(g, i, 1.5); g.restore(); } } });
    });
    if (none > 0) zmSlip(c, D.s1, D.y - D.sh / 2 - 62 + 20 * (1 - eout(none)), '0 repeats', { size: 50, w8: 700, a: clamp(none * 3), rot: -.02, lift: 8 });
    if (bars > .5) zmSlip(c, D.s2, D.y - D.sh / 2 - 62, 'all equal', { size: 50, w8: 700, a: clamp(bars * 4 - 2), rot: .02, lift: 8 });
    c.restore();
  }
  // the slip: 70 KB at the right; up, back over the top, down at the left; through; out with its header taped on
  {
    const L = eio(loop), P = eio(pass), path = [[1420, D.y + 250], [1420, 740], [340, 740], [340, D.y]];
    let sx, sy;
    if (pass <= 0) { const t = L * 3, i = Math.min(2, Math.floor(t)), f = t - i; sx = lerp(path[i][0], path[i + 1][0], f); sy = lerp(path[i][1], path[i + 1][1], f); } else { sx = lerp(340, 1420, P); sy = D.y; }
    if (loop > 0 && pass < .5) zmLine(c, [[1420, D.y + 110], [1420, 740], [340, 740], [340, D.y + 60]], { k: Math.min(1, loop * 1.3) * (1 - clamp(pass * 2)), lw: 8, head: 20, col: ZM.orangeSoft });
    const hid = pass > 0 && ((sx > D.s1 - D.sw / 2 + 10 && sx < D.s1 + D.sw / 2 - 10) || (sx > D.s2 - D.sw / 2 + 10 && sx < D.s2 + D.sw / 2 - 10) || sx > 1340);
    const B = eio(bigger), fx = lerp(sx, 800, eio(noise) * 0), a = 1 - clamp(noise * 2);
    if (!hid && a > 0 && pass < 1) zmSlip(c, sx, sy, '70 KB', { size: 54, w8: 700, col: ZM.orange, rot: .02, lift: 8 + 6 * Math.sin(Math.PI * L), a });
  }
  // what is in it: noise. Beside it, Hamlet before
  zm11Square(c, lerp(800, 1130, eio(ham)), 420, 500, noise, { rot: .008 });
  if (noise > .6) zmSlip(c, lerp(800, 1130, eio(ham)), 750, '70 KB, zipped', { size: 50, w8: 700, a: clamp(noise * 4 - 2.4), col: ZM.orange, rot: .015 });
  zm11Square(c, 470, 420, 500, ham, { stripes: 1, box, rot: -.01 });
  if (ham > .6) zmSlip(c, 470, 750, 'Hamlet, before', { size: 50, w8: 700, a: clamp(ham * 4 - 2.4), rot: -.015 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
