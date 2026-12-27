// SC 11 · zip-the-zip, on the mat (take zip-the-zip@mat). Scene 10's machines stay; the roll and tape go. The 70 KB
// slip lifts at the right and loops back over the top to the left; it goes through again: no ribbons at the first
// machine (0 repeats), four flat bars at the second; it comes out with a strip taped on: + 0.1 KB header; 70.1 KB.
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
    for (const [xa, xb] of [[D.rollX + 110, D.s1 - D.sw / 2 - 12], [D.s1 + D.sw / 2 + 12, D.s2 - D.sw / 2 - 12], [D.s2 + D.sw / 2 + 12, 1530]]) zmLine(c, [[xa, D.y], [xb, D.y]], { lw: 7, head: 16 });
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
    const L = eio(loop), P = eio(pass), path = [[1420, D.y + 250], [1420, 730], [170, 730], [170, D.y]];
    let sx, sy;
    if (pass <= 0) { const t = L * 3, i = Math.min(2, Math.floor(t)), f = t - i; sx = lerp(path[i][0], path[i + 1][0], f); sy = lerp(path[i][1], path[i + 1][1], f); } else { sx = lerp(170, 1330, P); sy = D.y; }
    if (loop > 0 && pass < .5) zmLine(c, [[1420, D.y + 300], [1420, 730], [170, 730], [170, D.y + 60]], { k: Math.min(1, loop * 1.3) * (1 - clamp(pass * 2)), lw: 8, head: 20 });
    const hid = pass > 0 && ((sx > D.s1 - D.sw / 2 + 10 && sx < D.s1 + D.sw / 2 - 10) || (sx > D.s2 - D.sw / 2 + 10 && sx < D.s2 + D.sw / 2 - 10));
    const B = eio(bigger), fx = lerp(sx, 800, eio(noise) * 0), a = 1 - clamp(noise * 2);
    if (!hid && a > 0) { const yy = sy - 900 * mo * 0 + lerp(0, 270, B) * (pass >= 1 ? 1 : 0);
      zmSlip(c, sx, yy, bigger > .5 ? '70.1 KB' : '70 KB', { size: lerp(54, 66, B), w8: 700, col: mixc(ZM.orange, ZM.orangeDeep, B), ink: '#FFF6E8', rot: .02, lift: 8 + 6 * Math.sin(Math.PI * L), a });
      if (bigger > 0) zmSlip(c, sx, yy + 96 + 30 * (1 - eout(bigger)), '+ 0.1 KB header', { size: 36, w8: 700, a: clamp(bigger * 3) * a, rot: -.03, lift: 5 }); }
  }
  // what is in it: noise. Beside it, Hamlet before
  zm11Square(c, lerp(800, 1130, eio(ham)), 420, 500, noise, { rot: .008 });
  if (noise > .6) zmSlip(c, lerp(800, 1130, eio(ham)), 750, '70 KB, zipped', { size: 50, w8: 700, a: clamp(noise * 4 - 2.4), col: ZM.orange, ink: '#FFF6E8', rot: .015 });
  zm11Square(c, 470, 420, 500, ham, { stripes: 1, box, rot: -.01 });
  if (ham > .6) zmSlip(c, 470, 750, 'Hamlet, before', { size: 50, w8: 700, a: clamp(ham * 4 - 2.4), rot: -.015 });
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
