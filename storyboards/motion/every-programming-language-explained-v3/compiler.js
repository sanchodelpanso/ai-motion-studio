// The compiler, printed on the paper as the chapter's machine (it stays where it is for the rest of the video): an
// entrance at the left where a line of code slides in; it is cut into pieces (CUT), the pieces hang as a small tree
// (TREE), the tree is flattened into steps (STEPS); the steps leave by two exits at the right as two different rows of
// cells, one per chip family. Later chapters add a stage (extra: C++'s EXPAND, before STEPS) and a gate (gate: Rust's
// checker, before the exits; refuse over 0.5 it shuts, red, and nothing leaves). run 0 → 5: the line in (1), cut (2),
// tree (3), steps (4), cells out (5); the stage at work framed orange. ok over 0.5: both exits' cells green. src over
// 0.5: C++'s video.like(); in place of the line; dissolve (-1 none, 0 → 1): in EXPAND, the ticks, then the thing gone to ADD.
function build(p) {
  // a second source the same machine can take (src over 0.5): C++'s video.like();
  const SRC = [{ line: String(p.line || 'likes = likes + 1;'), toks: (Array.isArray(p.tokens) && p.tokens.length ? p.tokens : ['likes', '=', 'likes', '+', '1']).map(String) }, { line: 'video.like();', toks: ['video', '.', 'like', '(', ')'] }];
  const steps = (Array.isArray(p.steps) && p.steps.length ? p.steps : ['LOAD', 'ADD', 'STORE']).map(String);
  const exits = Array.isArray(p.exits) && p.exits.length === 2 ? p.exits : [['ARM', '10001011'], ['INTEL', '01001000']];
  const H = 96, g = new THREE.Group();
  const layout = (extra, gate) => {
    const cols = [['IN', 46], ['CUT', 58], ['TREE', 52], ...(extra ? [['EXPAND', 44]] : []), ['STEPS', 46], ...(gate ? [['CHECK', 36]] : []), ['OUT', 54]];
    // spread over the card's width whatever stages are present, the type staying its size
    const natural = cols.reduce((a, [, w]) => a + w, 0), k = (W - 12 - 6 * (cols.length - 1)) / natural;
    let x = 6; return cols.map(([n, w]) => { const c = { n, x, w: w * k }; x += w * k + 6; return c; });
  };
  const W = Number(p.w) || 300;
  const draw = (c, cw, cd, s) => {
    const { line, toks } = SRC[s.src ? 1 : 0];
    const cols = layout(s.extra, s.gate), at = (n) => cols.find(q => q.n === n);
    c.fillStyle = P.card; rr(c, 0, 0, cw, cd, 3); c.fill(); c.strokeStyle = P.ink; c.lineWidth = .9; rr(c, .5, .5, cw - 1, cd - 1, 3); c.stroke();
    txt(c, 'COMPILER', 7, 11, 8, { font: 'cond', weight: 800, col: P.ink, track: .1 });
    const busy = s.run > 0 && s.run < 5.98 ? Math.min(cols.length - 1, Math.floor(s.run)) : -1;
    const order = ['IN', 'CUT', 'TREE', ...(s.extra ? ['EXPAND'] : []), 'STEPS', ...(s.gate ? ['CHECK'] : []), 'OUT'];
    // the stage at work: a run of 0..5 maps over the stages present
    const stageAt = (r) => order[Math.min(order.length - 1, Math.floor(r / 5 * (order.length - 1) + 1e-6))];
    const now = s.run > 0 ? stageAt(Math.min(4.999, s.run)) : '';
    const reached = (n) => s.run > 0 && order.indexOf(n) <= order.indexOf(stageAt(Math.min(5, s.run)));
    for (const q of cols) {
      const y0 = 18, h = cd - 24, hot = now === q.n && s.run < 5;
      c.strokeStyle = hot ? P.signal : P.inkFaint; c.lineWidth = hot ? 1.3 : .5; rr(c, q.x, y0, q.w, h, 2); c.stroke();
      txt(c, q.n, q.x + q.w / 2, y0 + 7, 5, { font: 'cond', weight: 800, col: hot ? P.signal : P.inkSoft, align: 'center', track: .1 });
    }
    // arrows between stages
    c.strokeStyle = P.inkSoft; c.lineWidth = .6;
    for (let i = 0; i < cols.length - 1; i++) { const a = cols[i], yy = 18 + (cd - 24) / 2 + 3; c.beginPath(); c.moveTo(a.x + a.w + .5, yy); c.lineTo(a.x + a.w + 5.5, yy); c.stroke(); }
    const mid = 18 + (cd - 24) / 2 + 4;
    // IN: the line, wrapped in the slot
    if (s.run > 0) { const q = at('IN'), k = Math.min(1, s.run); c.save(); c.beginPath(); c.rect(q.x + 1, 20, q.w - 2, cd - 28); c.clip(); c.globalAlpha = k; const parts = s.src ? ['video', '.like();'] : line.split(' '); parts.forEach((w, i) => txt(c, w, q.x + 4, 34 + i * 9, 6.6, { font: 'mono', weight: 600, col: P.ink, max: q.w - 8 })); c.restore(); }
    // CUT: the pieces, each in a little box
    if (reached('CUT')) { const q = at('CUT'); toks.forEach((t, i) => { const y = 30 + i * 11.5; c.strokeStyle = P.ink; c.lineWidth = .5; rr(c, q.x + 6, y, q.w - 12, 9, 1.5); c.stroke(); txt(c, t, q.x + q.w / 2, y + 6.8, 6.4, { font: 'mono', weight: 600, col: P.ink, align: 'center' }); }); }
    // TREE: = at the root, likes and + under it, likes and 1 under +
    if (reached('TREE')) {
      const q = at('TREE'), cx = q.x + q.w / 2, node = (x, y, t) => { c.fillStyle = P.card; c.strokeStyle = P.ink; c.lineWidth = .6; c.beginPath(); c.arc(x, y, 5.6, 0, Math.PI * 2); c.fill(); c.stroke(); txt(c, t, x, y + 2.2, t.length > 2 ? 3.4 : 6, { font: 'mono', weight: 700, col: P.ink, align: 'center' }); };
      c.strokeStyle = P.ink; c.lineWidth = .6;
      if (s.src) { c.beginPath(); c.moveTo(cx, 40); c.lineTo(cx - 12, 62); c.moveTo(cx, 40); c.lineTo(cx + 12, 62); c.stroke(); node(cx, 40, '.'); node(cx - 12, 62, 'video'); node(cx + 12, 62, 'like'); }
      else { c.beginPath(); c.moveTo(cx, 36); c.lineTo(cx - 13, 54); c.moveTo(cx, 36); c.lineTo(cx + 13, 54); c.moveTo(cx + 13, 54); c.lineTo(cx + 3, 72); c.moveTo(cx + 13, 54); c.lineTo(cx + 22, 72); c.stroke();
        node(cx, 36, '='); node(cx - 13, 54, 'likes'); node(cx + 13, 54, '+'); node(cx + 3, 72, 'likes'); node(cx + 21, 72, '1'); }
    }
    // EXPAND (C++): the thing is checked, a tick against each field; then its fields strike through and fall out of the
    // stage one by one, leaving the bare ADD
    if (s.extra && reached('EXPAND')) {
      const q = at('EXPAND'), fade = Math.max(0, Math.min(1, s.dissolve));
      c.globalAlpha = 1 - Math.max(0, fade * 2 - 1); c.strokeStyle = P.ink; c.lineWidth = .6; rr(c, q.x + 3, 28, q.w - 6, 50, 2); c.stroke();
      txt(c, 'VIDEO', q.x + q.w / 2, 37, 6, { font: 'cond', weight: 800, col: P.ink, align: 'center' }); c.globalAlpha = 1;
      ['title', 'channel', 'likes'].forEach((f, i) => {
        const fall = Math.max(0, Math.min(1, (fade - .35 - i * .15) / .3)), y = 49 + i * 9 + fall * 22;
        if (fall >= 1) return;
        c.globalAlpha = 1 - fall; txt(c, f, q.x + 5, y, 4.5, { font: 'mono', weight: 500, col: P.ink });
        if (s.dissolve > -.5) txt(c, '✓', q.x + q.w - 3.5, y, 5.2, { font: 'sans', weight: 800, col: P.right, align: 'right' });
        if (fade > .1 + i * .1) { c.strokeStyle = P.wrong; c.lineWidth = .7; c.beginPath(); c.moveTo(q.x + 4, y - 1.6); c.lineTo(q.x + 27, y - 1.6); c.stroke(); }
        c.globalAlpha = 1;
      });
      c.globalAlpha = Math.max(0, fade * 2 - 1); txt(c, 'ADD', q.x + q.w / 2, 58, 9, { font: 'mono', weight: 700, col: P.ink, align: 'center' }); c.globalAlpha = 1;
    }
    if (reached('STEPS')) { const q = at('STEPS'); steps.forEach((t, i) => txt(c, t, q.x + q.w / 2, 40 + i * 13, 7.2, { font: 'mono', weight: 600, col: P.ink, align: 'center' })); }
    if (s.gate) {
      const q = at('CHECK'), gx = q.x + q.w / 2; c.strokeStyle = s.refuse ? P.wrong : s.pass ? P.right : P.ink; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(gx - 9, 34); c.lineTo(gx - 9, 76); c.moveTo(gx + 9, 34); c.lineTo(gx + 9, 76); c.stroke();
      if (s.refuse) { c.beginPath(); c.moveTo(gx - 9, 55); c.lineTo(gx + 9, 55); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.moveTo(gx - 6, 44); c.lineTo(gx + 6, 66); c.moveTo(gx + 6, 44); c.lineTo(gx - 6, 66); c.stroke(); }
      else { c.beginPath(); c.moveTo(gx - 9, 34); c.lineTo(gx - 3, 30); c.moveTo(gx + 9, 34); c.lineTo(gx + 3, 30); c.stroke(); }
    }
    // OUT: two exits, two different rows of cells
    const q = at('OUT');
    exits.forEach(([name, bits], i) => {
      const y = 35 + i * 29; txt(c, name, q.x + 4, y, 7, { font: 'cond', weight: 800, col: P.ink, track: .08 });
      const out = s.run >= 4.9 && !s.refuse, cs = Math.min(10, (q.w - 8) / 4 - 1.6);
      for (let k = 0; k < 8; k++) { c.fillStyle = out && bits[k] === '1' ? (s.ok ? P.right : P.signal) : '#dcd9d1'; c.fillRect(q.x + 4 + (k % 4) * (cs + 1.6), y + 3 + Math.floor(k / 4) * (cs + 1.6), cs, cs); }
    });
  };
  const m = card(W, H, draw, { ppu: 14, state: {} }); g.add(m);
  g.userData = { print: m.userData.print, W };
  return g;
}
function update(g, p, ch) {
  reink(g.userData.print, { src: (ch.src ?? 0) > .5, dissolve: Math.round((ch.dissolve ?? -1) * 10) / 10, run: Math.round(Math.max(0, Math.min(6, ch.run ?? 0)) * 20) / 20, extra: (ch.extra ?? 0) > .5, gate: (ch.gate ?? 0) > .5, refuse: (ch.refuse ?? 0) > .5, pass: (ch.pass ?? 0) > .5, ok: (ch.ok ?? 0) > .5 });
}
