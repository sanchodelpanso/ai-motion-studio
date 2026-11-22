// The memory table: the memory package drawn out beside the silicon and unfolded on the paper, one picture kept all
// video. A white sheet headed MEMORY; one row per address: the address in small type, eight cells lit or dark (no
// digits), and what the row holds as a value at its right. Rows are grouped into blocks, each with a tint and a label
// in a bracket at its left (whose memory it is). rows: [[address, bits, value], …]; blocks: [[first row, count, label,
// tone, label after, tone after], …] (labels set at the left; tone: '' none, signal, wrong, right, blue, grey). Channels: swap (over 0.5 the
// blocks show their 'after' label and tone), hot / bad (a row framed orange / red, -1 none), edit (over 0.5 the rows in
// edits show their new bits and value), state (n > 0: the rows of states[n − 1] put in, [[row, bits, value], …]),
// blk (n > 0: the blocks of blockSets[n − 1] in place of blocks).
function build(p) {
  const rows = Array.isArray(p.rows) && p.rows.length ? p.rows : [['0x7F40', '00101010', '42']];
  const RH = Number(p.rowH) || 12, W = Number(p.w) || 200, head = 18, D = head + rows.length * RH + 6, CX = 78, CS = RH * .86;
  const tones = { signal: [P.signalSoft, P.signal], wrong: [P.wrongSoft, P.wrong], right: [P.rightSoft, P.right], blue: [P.blueSoft, P.blue], grey: ['#e4e2dc', P.inkSoft] };
  const draw = (c, w, d, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, w, d, 2.5); c.fill();
    txt(c, 'MEMORY', 5, 12.5, 9, { font: 'cond', weight: 800, col: P.ink, track: .08 });
    const edits = [...(s.edit ? (p.edits || []) : []), ...((p.states || [])[s.state - 1] || [])];
    const blocks = s.blk > 0 && (p.blockSets || [])[s.blk - 1] ? p.blockSets[s.blk - 1] : (p.blocks || []);
    blocks.forEach(([first, count, la, ta, lb, tb]) => {
      const lab = s.swap && lb ? lb : la, tone = tones[s.swap && lb ? tb : ta], y0 = head + first * RH, h = count * RH, col = tone ? tone[1] : P.inkSoft;
      if (tone) { c.fillStyle = tone[0]; c.fillRect(48, y0 + .6, w - 50, h - 1.2); }
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.moveTo(47, y0 + 1.5); c.lineTo(45, y0 + 1.5); c.lineTo(45, y0 + h - 1.5); c.lineTo(47, y0 + h - 1.5); c.stroke();
      if (lab) {
        // the label set horizontally, wrapped to the band at the left
        const words = String(lab).split(' '), lines = []; let cur = '';
        for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (t.length > 10 && cur) { lines.push(cur); cur = wd; } else cur = t; }
        if (cur) lines.push(cur);
        const sz = Math.min(9, (h - 2) / lines.length / 1.08);
        lines.forEach((l, i) => txt(c, l, 42, y0 + h / 2 + (i - (lines.length - 1) / 2) * sz * 1.08 + sz * .36, sz, { font: 'cond', weight: 800, col, align: 'right', max: 40 }));
      }
    });
    rows.forEach((r, i) => {
      const e = edits.find(x => x[0] === i), bits = String(e ? e[1] : r[1]), val = String(e ? e[2] : r[2] ?? ''), y = head + i * RH;
      const inBlock = blocks.some(([f, n, , t]) => t && i >= f && i < f + n); txt(c, r[0], 50, y + RH * .68, RH * (inBlock ? .46 : .34), { font: 'mono', weight: inBlock ? 600 : 400, col: inBlock ? P.ink : P.inkSoft });
      const red = s.bad === i; for (let k = 0; k < 8; k++) { c.fillStyle = bits[k] === '1' ? (red ? P.wrong : P.ink) : '#dcd9d1'; rr(c, CX + k * CS, y + RH * .17, RH * .66, RH * .66, .8); c.fill(); }
      txt(c, val, w - 6, y + RH * .74, RH * .62, { font: 'sans', weight: 700, col: red ? P.wrong : P.ink, align: 'right' });
      c.fillStyle = '#e6e2d9'; c.fillRect(48, y + RH - .15, w - 50, .3);
    });
    for (const [row, col] of [[s.hot, P.signal], [s.bad, P.wrong]]) if (row >= 0) { c.strokeStyle = col; c.lineWidth = 1.3; rr(c, 48.5, head + row * RH + .5, w - 51, RH - 1, 1.5); c.stroke(); }
  };
  const g = new THREE.Group(), sheet = card(W, D, draw, { ppu: 18, state: { swap: false, hot: -1, bad: -1, edit: false } });
  g.add(sheet);
  g.userData = { print: sheet.userData.print, D, RH, head };
  return g;
}
function update(g, p, ch) {
  reink(g.userData.print, { swap: (ch.swap ?? 0) > .5, hot: Math.round(ch.hot ?? -1), bad: Math.round(ch.bad ?? -1), edit: (ch.edit ?? 0) > .5, state: Math.round(ch.state ?? 0), blk: Math.round(ch.blk ?? 0) });
}
