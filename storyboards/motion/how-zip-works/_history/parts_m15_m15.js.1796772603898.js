// SC 15 · the-scanner, on the mat (take the-scanner@mat). The envelope 42.zip alone, 42 KB. Two scanners come in under
// it: EARLY SCANNER and TODAY'S SCANNER, each a card with five layer rows and a memory bar; a line from the envelope
// into each. The early one opens every layer, its rows lighting with the file counts while its memory bar fills and
// turns red: a red stamp OUT OF MEMORY. Today's counts: 1, 2, 3, a bar across: a teal stamp BLOCKED.
const ZM15 = { n: ['16', '256', '4,096', '65,536', '1,048,576'] };
function draw(c, p, ch, x) {
  const Z = ZM15, cv = (k) => clamp(ch[k] || 0), env = cv('env'), split = cv('split'), scan = cv('scan'), unpack = ch.unpack || 0, mem = cv('mem'), crash = cv('crash'), count = ch.count || 0, stop = cv('stop');
  c.save(); c.translate(-W / 2, -H / 2);
  const S = eio(split), ey = lerp(400, 118, S), es = lerp(460, 230, S);
  if (scan > 0) for (const sx of [430, 1170]) zmLine(c, [[800 + (sx - 800) * .18, ey + 70], [sx, 236]], { k: scan * 2 - .8, lw: 6, head: 16, dash: [14, 10] });
  zpEnvelope(c, 800, ey, es, { label: '42.zip', size: lerp(52, 30, S), flap: 0, tape: 1, lift: 9, a: clamp(env * 3) });
  zmSlip(c, lerp(800, 1010, S), lerp(690, 118, S), '42 KB', { size: lerp(64, 44, S), w8: 700, a: clamp(env * 3 - 1), rot: .012, lift: 8 });
  const panel = (sx, name, k, early) => {
    if (k <= 0) return; const e = eout(k), w = 620, h = 580, cy = 560 + 700 * (1 - e), dead = early ? crash : 0;
    zpPaper(c, sx, cy, w, h, { lift: 9, col: ZM.paper, r: 8, edge: null, rot: early ? -.006 : .006 }, (g) => {
      g.fillStyle = '#2F3A44'; g.fillRect(-w / 2 + 24, -h / 2 + 22, w - 48, 66); zpText(g, name, 0, -h / 2 + 57, { size: 38, w: 700, col: '#FFF6E8', track: 2 });
      for (let n = 0; n < 5; n++) {
        const yy = -h / 2 + 138 + n * 66, on = early ? clamp(unpack - n) : clamp(count - n) * (n < 3 ? 1 : 0), blocked = !early && n >= 3 ? stop : 0;
        g.fillStyle = mixc('#E3DAC0', early ? mixc(ZM.orange, ZM.red, dead) : '#7FCDBD', on * .9); g.globalAlpha = 1 - blocked * .55; g.fillRect(-w / 2 + 34, yy - 25, w - 68, 50); g.globalAlpha = 1;
        zpText(g, 'layer ' + (n + 1), -w / 2 + 52, yy + 2, { size: 30, w: 600, col: ZM.ink, align: 'left', a: 1 - blocked * .6 });
        if (early && on > 0) zpText(g, Z.n[n] + ' files', w / 2 - 52, yy + 2, { size: 32, w: 700, col: ZM.ink, align: 'right', a: clamp(on * 2) });
        if (!early && on > 0) { g.save(); g.translate(w / 2 - 70, yy); g.strokeStyle = ZM.ink; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = clamp(on * 2); g.beginPath(); g.moveTo(-12, 0); g.lineTo(-3, 9); g.lineTo(14, -13); g.stroke(); g.restore(); }
      }
      if (!early && stop > 0) { g.fillStyle = ZM.ink; g.fillRect(-w / 2 + 24, -h / 2 + 138 + 2.5 * 66 - 5, (w - 48) * eout(stop), 10); }
      // memory
      const my = h / 2 - 62, bw = w - 68, f = early ? mem : clamp(count / 3) * .08;
      zpText(g, 'memory', -w / 2 + 34, my - 44, { size: 28, w: 600, col: ZM.ink, align: 'left' });
      g.fillStyle = '#D9CFB4'; g.fillRect(-bw / 2, my - 20, bw, 40); g.fillStyle = early ? mixc(ZM.orange, ZM.red, clamp(mem * 2 - 1)) : '#7FCDBD'; g.fillRect(-bw / 2, my - 20, bw * f, 40);
    });
    if (early && crash > 0) zmStamp(c, sx, cy + 30, ['OUT OF', 'MEMORY'], { k: crash, size: 84, rot: -.08, pad: 26, col: '#FFF6E8' });
    if (!early && stop > .4) zmStamp(c, sx, cy + 120, 'BLOCKED', { k: clamp((stop - .4) * 2.5), size: 76, col: '#3E9E8C', rot: .06, pad: 26 });
  };
  panel(430, 'EARLY SCANNER', scan, 1); panel(1170, 'TODAY’S SCANNER', clamp(scan * 1.3 - .3), 0);
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
