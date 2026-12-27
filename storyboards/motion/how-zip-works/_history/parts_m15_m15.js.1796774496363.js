// SC 15 · the-scanner, on the mat (take the-scanner@mat). The envelope 42.zip alone, 42 KB. Two scanners come in under
// it: EARLY SCANNER and TODAY'S SCANNER, each a card with five layer rows and a memory bar; a line from the envelope
// into each. The early one opens every layer, its rows lighting with the file counts while its memory bar fills and
// turns red: a red stamp OUT OF MEMORY. Today's counts: 1, 2, 3, a bar across: a teal stamp BLOCKED.
const ZM15 = { n: ['16', '256', '4,096', '65,536', '1,048,576'] };
function draw(c, p, ch, x) {
  const Z = ZM15, cv = (k) => clamp(ch[k] || 0), env = cv('env'), split = cv('split'), scan = cv('scan'), unpack = ch.unpack || 0, mem = cv('mem'), crash = cv('crash'), count = ch.count || 0, stop = cv('stop');
  c.save(); c.translate(-W / 2, -H / 2);
  const S = ein(split), ey = 370 - 900 * S;
  if (S < 1) { zpEnvelope(c, 800, ey + 30 * (1 - eout(env)), 580, { label: '42.zip', size: 64, flap: 0, tape: 1, lift: 10, a: clamp(env * 4) }); zmSlip(c, 800, ey + 340, '42 KB', { size: 72, w8: 700, a: clamp(env * 4 - 1), rot: .012, lift: 8 }); }
  const panel = (sx, name, k, early) => {
    if (k <= 0) return; const e = eout(k), w = 700, h = 780, cy = 450 + 900 * (1 - e), dead = early ? crash : 0;
    zpPaper(c, sx, cy, w, h, { lift: 9, col: ZM.paper, r: 8, edge: null, rot: early ? -.006 : .006 }, (g) => {
      g.fillStyle = '#2F3A44'; g.fillRect(-w / 2 + 24, -h / 2 + 22, w - 48, 84); zpText(g, name, 0, -h / 2 + 66, { size: 48, w: 700, col: '#FFF6E8', track: 2 });
      for (let n = 0; n < 5; n++) {
        const yy = -h / 2 + 140 + n * 72, on = early ? clamp(unpack - n) : clamp(count - n) * (n < 3 ? 1 : 0), blocked = !early && n >= 3 ? stop : 0;
        g.fillStyle = mixc('#E3DAC0', early ? ZM.orange : ZM.orangeSoft, on * .9); g.globalAlpha = 1 - blocked * .55; g.fillRect(-w / 2 + 34, yy - 30, w - 68, 60); g.globalAlpha = 1;
        zpText(g, 'layer ' + (n + 1), -w / 2 + 56, yy + 2, { size: 38, w: 600, col: ZM.ink, align: 'left', a: 1 - blocked * .6 });
        if (early && on > 0) zpText(g, Z.n[n] + ' files', w / 2 - 52, yy + 2, { size: 38, w: 700, col: ZM.ink, align: 'right', a: clamp(on * 2) });
        if (!early && on > 0) { g.save(); g.translate(w / 2 - 70, yy); g.scale(1.3, 1.3); g.strokeStyle = ZM.ink; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = clamp(on * 2); g.beginPath(); g.moveTo(-12, 0); g.lineTo(-3, 9); g.lineTo(14, -13); g.stroke(); g.restore(); }
      }
      if (!early && stop > 0) { g.fillStyle = ZM.ink; g.fillRect(-w / 2 + 24, -h / 2 + 140 + 2.5 * 72 - 5, (w - 48) * eout(stop), 10); }
      // memory
      const my = -h / 2 + 540, bw = w - 68, f = early ? mem + .16 * eout(dead) : clamp(count / 3) * .1;
      zpText(g, 'memory', -w / 2 + 34, my - 52, { size: 36, w: 600, col: ZM.ink, align: 'left' });
      g.fillStyle = '#D9CFB4'; g.fillRect(-bw / 2, my - 24, bw, 48); g.fillStyle = ZM.orange; g.fillRect(-bw / 2, my - 24, bw * Math.min(f, 1), 48);
      // past full, the bar tears through the card's edge: a jagged orange end
      if (early && dead > 0) { const x0 = bw / 2, x1 = -bw / 2 + bw * f; g.beginPath(); g.moveTo(x0, my - 24); for (let q = 0; q <= 8; q++) g.lineTo(x1 - (q % 2) * 22 * eout(dead), my - 24 + q * 6); g.lineTo(x0, my + 24); g.closePath(); g.fill(); }
      // the bar bursts at its end: red shards
      if (early && crash > 0) { g.fillStyle = ZM.orangeDeep; for (let q = 0; q < 9; q++) { const an = -Math.PI * .5 + (q / 8 - .5) * 2.6, d0 = 30 + 120 * eout(crash) * (.6 + .5 * hash(q, 3)), sx0 = bw / 2 + bw * .16 - 10 + Math.cos(an) * d0, sy0 = my + Math.sin(an) * d0 * .9, r0 = 16 + 14 * hash(q, 5); g.beginPath(); g.moveTo(sx0 + Math.cos(an) * r0, sy0 + Math.sin(an) * r0); g.lineTo(sx0 + Math.cos(an + 2.2) * r0 * .6, sy0 + Math.sin(an + 2.2) * r0 * .6); g.lineTo(sx0 + Math.cos(an - 2.2) * r0 * .6, sy0 + Math.sin(an - 2.2) * r0 * .6); g.closePath(); g.fill(); } }
    });
    if (early && crash > 0) zmStamp(c, sx - 40, cy + 272, ['OUT OF', 'MEMORY'], { k: crash, size: 50, rot: -.06, pad: 18 });
    if (!early && stop > .4) zmStamp(c, sx, cy + 272, 'BLOCKED', { k: clamp((stop - .4) * 2.5), size: 76, col: ZM.orangeDeep, rot: .05, pad: 24 });
  };
  panel(425, 'EARLY SCANNER', scan, 1); panel(1175, 'TODAY’S SCANNER', clamp(scan * 1.3 - .3), 0);
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
