// A Python value: forty-one in C, four cells in a row; beside it in Python, a crate of twenty-eight cells with its
// paperwork: KIND number · USED BY 1 · VALUE 41. step 0 → 5 acts out one add: lid opened (1), label read (2), "number: add"
// looked up in a small table (3), the core adds (4), a new crate packed with 42 (5); steps: the counter's number;
// tally over 0.5: C 1 STEP · PYTHON 30 STEPS.
function build(p) {
  const W = 250, D = 110, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill();
    const B = s.build; // built on the words: 1 C's cells, 2 the box, 3 VALUE, 4 KIND, 5 USED BY, 6 the lookup table
    if (B < 1) return;
    // C: four cells
    txt(c, 'C', 8, 14, 8, { font: 'cond', weight: 800, col: P.ink }); for (let i = 0; i < 4; i++) { c.fillStyle = P.blueSoft; c.fillRect(8 + i * 8, 20, 7, 7); c.strokeStyle = P.blue; c.lineWidth = .4; c.strokeRect(8 + i * 8, 20, 7, 7); } txt(c, '41', 46, 27, 7, { font: 'sans', weight: 800, col: P.blue }); txt(c, '4 BYTES', 8, 37, 5, { font: 'cond', weight: 800, col: P.inkSoft });
    // Python: the crate
    if (B < 2) return;
    const bx = 70, by = 10, bw = 74, bh = 70, open = s.step >= 1;
    txt(c, 'PYTHON', bx, by + 2, 7, { font: 'cond', weight: 800, col: P.ink });
    c.fillStyle = P.fillShade; c.fillRect(bx, by + 6, bw, bh); c.strokeStyle = '#8a6a3e'; c.lineWidth = .9; c.strokeRect(bx, by + 6, bw, bh);
    for (let i = 0; i < 28; i++) { c.fillStyle = '#d4c3a3'; c.fillRect(bx + 4 + (i % 7) * 10, by + 40 + Math.floor(i / 7) * 8.4, 8, 6.6); }
    if (!open) { c.fillStyle = '#c9b089'; c.fillRect(bx - 2, by + 4, bw + 4, 6); } else { c.fillStyle = '#c9b089'; c.fillRect(bx + 10, by - 8, bw - 20, 5); txt(c, 'LID OFF', bx + bw / 2, by - 10, 4, { font: 'cond', weight: 800, col: P.inkSoft, align: 'center' }); }
    const lab = (t, y, hot) => { c.fillStyle = hot ? P.signalSoft : P.card; c.fillRect(bx + 4, by + y, bw - 8, 8); txt(c, t, bx + 6, by + y + 6.2, 5.4, { font: 'mono', weight: 600, col: hot ? P.signal : P.ink }); };
    if (B >= 4) lab('KIND: number', 12, s.step >= 2 && s.step < 3); if (B >= 5) lab('USED BY: 1', 21, false); if (B >= 3) lab('VALUE: 41', 30, s.step >= 4 && s.step < 5);
    if (B < 6) return;
    // the lookup table
    const tx = 152, ty = 14; txt(c, 'HOW TO ADD', tx, ty, 5, { font: 'cond', weight: 800, col: P.inkSoft });
    [['text', 'join'], ['number', 'add'], ['list', 'extend']].forEach(([k, v], i) => { const hot = s.step >= 3 && s.step < 4 && k === 'number'; c.fillStyle = hot ? P.signalSoft : 'transparent'; if (hot) c.fillRect(tx - 2, ty + 3 + i * 9, 64, 8.4); txt(c, k + ': ' + v, tx, ty + 9.6 + i * 9, 5.6, { font: 'mono', weight: 600, col: hot ? P.signal : P.ink }); });
    // the new crate, packed with 42
    if (s.step >= 5) { const nx = 186, ny = 50; c.fillStyle = P.fillShade; c.fillRect(nx, ny, 50, 34); c.strokeStyle = '#8a6a3e'; c.strokeRect(nx, ny, 50, 34); txt(c, 'VALUE: 42', nx + 4, ny + 20, 6, { font: 'mono', weight: 700, col: P.right }); txt(c, 'NEW BOX', nx + 4, ny + 9, 5, { font: 'cond', weight: 800, col: P.inkSoft }); }
    // the step counter
    if (s.steps > 0 && !s.tally) txt(c, 'STEPS ' + s.steps, 8, cd - 10, 9, { font: 'cond', weight: 800, col: P.signal });
    if (s.tally) { txt(c, 'C 1 STEP', 8, cd - 18, 9, { font: 'cond', weight: 800, col: P.blue }); txt(c, 'PYTHON 30 STEPS', 8, cd - 6, 9, { font: 'cond', weight: 800, col: P.wrong }); }
  };
  const m = card(W, D, draw, { ppu: 15, state: {} }); g.add(m); g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { build: Math.round(ch.build ?? 6), step: Math.round((ch.step ?? 0) * 4) / 4, steps: Math.round(ch.steps ?? 0), tally: (ch.tally ?? 0) > .5 }); }
