// The assembler, printed on the paper as a working thing: a slot at its left where a word slides in, a lookup table
// inside (a nickname and its eight cells per row), the row that matches lighting, and eight cells coming out at its
// right, dropping toward the memory. table: [[word, bits], …]; words: the words it is fed, in order. run 0 → n: line i
// runs over [i, i + 1): its word slides in (first third), its row lights (second), its cells come out (last).
function build(p) {
  const table = Array.isArray(p.table) && p.table.length ? p.table : [['MOV', '11010010'], ['LDR', '11100101'], ['ADD', '10001011'], ['SUB', '11001011'], ['STR', '11100100']];
  const words = (Array.isArray(p.words) && p.words.length ? p.words : ['LDR', 'ADD', 'STR']).map(String);
  const W = 112, D = 62, g = new THREE.Group();
  const draw = (c, cw, cd, s) => {
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .8; rr(c, .5, .5, cw - 1, cd - 1, 3); c.stroke();
    txt(c, 'ASSEMBLER', cw / 2, 8.6, 6.4, { font: 'cond', weight: 800, col: P.ink, align: 'center', track: .1 });
    // the slot, with the word sliding in
    c.fillStyle = '#e9e5db'; c.fillRect(3, 22, 22, 12); c.strokeStyle = P.inkSoft; c.lineWidth = .5; c.strokeRect(3, 22, 22, 12);
    const i = Math.min(words.length - 1, Math.floor(s.run)), f = s.run - Math.floor(s.run), on = s.run > 0 && s.run < words.length;
    if (on) { const k = Math.min(1, f / .33); c.save(); c.beginPath(); c.rect(3, 22, 22, 12); c.clip(); c.globalAlpha = Math.min(1, k * 2); txt(c, words[i], -6 + k * 20, 30.8, 7, { font: 'mono', weight: 500, col: P.signal, align: 'center' }); c.restore(); }
    // the lookup table
    const tx = 30, ty = 14, rh = 9.2;
    table.forEach(([wd, bits], r) => {
      const hit = on && f > .33 && wd === words[i];
      if (hit) { c.fillStyle = P.signalSoft; c.fillRect(tx - 1, ty + r * rh, 50, rh); }
      txt(c, wd, tx + 1, ty + r * rh + rh * .74, 6.2, { font: 'mono', weight: 600, col: hit ? P.signal : P.ink });
      for (let k = 0; k < 8; k++) { c.fillStyle = bits[k] === '1' ? (hit ? P.signal : P.ink) : '#dcd9d1'; c.fillRect(tx + 17 + k * 4.1, ty + r * rh + 2, 3.4, 5); }
    });
    c.strokeStyle = P.inkFaint; c.lineWidth = .4; c.strokeRect(tx - 1, ty, 52, table.length * rh);
    // arrows and the cells coming out
    c.strokeStyle = P.inkSoft; c.lineWidth = .6; c.beginPath(); c.moveTo(26, 28); c.lineTo(29, 28); c.moveTo(82, 28); c.lineTo(86, 28); c.stroke();
    if (on && f > .66) { const bits = (table.find(t => t[0] === words[i]) || ['', '00000000'])[1], k = Math.min(1, (f - .66) / .3);
      for (let b = 0; b < 8; b++) { c.fillStyle = bits[b] === '1' ? P.signal : '#cfcbc1'; c.fillRect(88 + (b % 4) * 5.6, 20 + Math.floor(b / 4) * 5.6 + k * 8, 4.6, 4.6); } }
  };
  const m = card(W, D, draw, { ppu: 18, state: { run: 0 } }); g.add(m);
  g.userData = { print: m.userData.print };
  return g;
}
function update(g, p, ch) { reink(g.userData.print, { run: Math.round((ch.run ?? 0) * 30) / 30 }); }
