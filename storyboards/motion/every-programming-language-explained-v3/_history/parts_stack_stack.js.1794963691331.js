// The stack: the map of the video and its promise of "every language", printed on the paper. A column of trade cards,
// eight floors from the chip up (height is how far a language stands from the chip): machine code, assembly, C, C++
// beside Rust (the fourth floor two cards wide), the managed languages, JavaScript and TypeScript, Python, SQL at the
// top; the GPU's tall card stands beside the column, as tall as it. Each card is an empty dashed outline until it
// fills in: its logos, its name, what it gives (+) and what it costs (−). filled 0 → 10: how many cards have filled, in
// the order the chapters fill them (machine code, assembly, C, C++, the managed ones, Rust, JavaScript, SQL, Python,
// GPU); drawn 0 → 10: the empty outlines drawn in card by card, bottom up; named: how many of them show their name
// (the lowest first); lit: the card at that place in the order framed orange (-1 none); dimOthers over 0.5 greys all but lit.
const CARDS = [
  { id: 'mc', floor: 0, name: 'MACHINE CODE', logos: [], plus: 'every switch yours', minus: 'unreadable' },
  { id: 'asm', floor: 1, name: 'ASSEMBLY', logos: [], plus: 'words for patterns', minus: 'one chip only' },
  { id: 'c', floor: 2, name: 'C', logos: ['c-logo-2'], plus: 'any chip, full speed', minus: 'memory by hand' },
  { id: 'cpp', floor: 3, half: 0, name: 'C++', logos: ['c-logo'], plus: 'things, not numbers', minus: 'huge and sharp' },
  { id: 'managed', floor: 4, name: 'JAVA · C# · KOTLIN · GO · SWIFT', logos: ['java-logo', 'c-logo-3', 'kotlin-logo', 'go-logo', 'swift-logo'], plus: 'memory handled', minus: 'pauses' },
  { id: 'rust', floor: 3, half: 1, name: 'RUST', logos: ['rust-logo'], plus: 'checked before it runs', minus: 'a strict checker' },
  { id: 'js', floor: 5, name: 'JAVASCRIPT · TYPESCRIPT', logos: ['javascript-logo', 'typescript-logo'], plus: 'runs in every browser', minus: 'loose kinds' },
  { id: 'sql', floor: 7, name: 'SQL', logos: [], plus: 'say what, not how', minus: 'tables only' },
  { id: 'python', floor: 6, name: 'PYTHON', logos: ['python-logo'], plus: 'easy to read', minus: 'slow on its own' },
  { id: 'gpu', floor: -1, name: 'GPU', logos: [], plus: 'thousands at once', minus: 'one rule for all' },
];
const CW = 84, CH = 30, GAP = 4, GW = 34;
function build(p) {
  const g = new THREE.Group(), floors = 8, colD = floors * CH + (floors - 1) * GAP;
  const place = (cd) => {
    if (cd.floor < 0) return { x: CW / 2 + GAP + GW / 2, z: 0, w: GW, d: colD };
    const z = colD / 2 - CH / 2 - cd.floor * (CH + GAP);
    if (cd.half === undefined) return { x: 0, z, w: CW, d: CH };
    const hw = (CW - GAP) / 2; return { x: -CW / 2 + hw / 2 + cd.half * (hw + GAP), z, w: hw, d: CH };
  };
  // the empty outlines: one print under the whole column, firm thin ink as the references draw their blueprint views;
  // a pad at its left for the dimension arrow up the column (the higher, the further from the chip)
  const L = 20, W = CW + GAP + GW + 4 + L, D = colD + 4;
  const outlines = ink(W, D, (c, cw, cd, st) => {
    c.strokeStyle = P.ink; c.lineWidth = 1.1; c.setLineDash([]); c.lineCap = 'butt';
    // drawn in card by card from the bottom up (the column first, the pair's second and the tall card last)
    const order = [0, 1, 2, 3, 4, 6, 8, 7, 5, 9];
    order.slice(0, Math.ceil(st.n)).forEach((ci, j) => {
      const q = place(CARDS[ci]), x = q.x - q.w / 2 + cw / 2 - (GAP + GW) / 2 + L / 2, y = q.z - q.d / 2 + cd / 2;
      rr(c, x, y, q.w, q.d, 1.5); c.stroke();
      if (j < st.named && !((st.f ?? 0) >= ci + .35)) txt(c, CARDS[ci].name, x + q.w / 2, y + q.d / 2, 10.5, { font: 'cond', weight: 800, col: P.ink, align: 'center', base: 'middle', max: q.w - 6 });
    });
    // the whole column drawn: the dimension arrow up its left side, ticked at both ends, its arrowhead at the top
    if (st.n >= 10) {
      const xd = 13, y0 = cd - 2, y1 = 2;
      c.strokeStyle = P.ink; c.lineWidth = .8;
      c.beginPath(); c.moveTo(xd, y0); c.lineTo(xd, y1 + 4); c.stroke();
      c.beginPath(); c.moveTo(xd - 4, y0); c.lineTo(xd + 4, y0); c.moveTo(xd - 4, y1); c.lineTo(xd + 4, y1); c.stroke();
      c.fillStyle = P.ink; c.beginPath(); c.moveTo(xd, y1); c.lineTo(xd - 2.2, y1 + 5.5); c.lineTo(xd + 2.2, y1 + 5.5); c.closePath(); c.fill();
      // upright to the screen: at the arrow's tip, above the column
      txt(c, 'FURTHER FROM THE CHIP', xd - 4, y1 - 12, 7, { font: 'cond', weight: 700, col: P.ink, align: 'left', base: 'bottom', track: .08 });
    }
  }, { ppu: 10, state: { n: 10, named: 0 }, face: true });
  outlines.position.set((GAP + GW) / 2 - L / 2, .04, 0); g.add(outlines);
  const cards = CARDS.map((k, i) => {
    const q = place(k), tall = k.floor < 0, half = k.half !== undefined;
    const draw = (c, cw, cd, s) => {
      c.fillStyle = s.lit ? P.signalSoft : s.dim ? '#c9d3e2' : P.card; rr(c, 0, 0, cw, cd, 1.5); c.fill();
      const ink2 = s.dim ? '#8796ad' : P.cardInk, soft = s.dim ? '#a7b3c5' : '#4a5f80', GOOD = '#178a50', BAD = '#d23434', sh = s.show ?? 3;
      if (tall) {
        if (sh >= 1) { txt(c, k.name, cw / 2, 18, 13, { font: 'cond', weight: 800, col: ink2, align: 'center' });
        txt(c, 'CUDA · SHADERS', cw / 2, 28, 4.6, { font: 'cond', weight: 800, col: soft, align: 'center', max: cw - 4 }); }
        if (sh >= 2) ['+ thousands', 'at once'].forEach((l, i) => txt(c, l, cw / 2, 46 + i * 8, 5.6, { font: 'cond', weight: 800, col: s.dim ? soft : GOOD, align: 'center', max: cw - 4 }));
        if (sh >= 3) ['− one rule', 'for all'].forEach((l, i) => txt(c, l, cw / 2, 70 + i * 8, 5.6, { font: 'cond', weight: 800, col: s.dim ? soft : BAD, align: 'center', max: cw - 4 }));
      } else if (sh >= 1) {
        let x = 3;
        const ls = k.logos.slice(0, half ? 1 : 5), lsz = k.logos.length > 2 ? 8 : 11;
        for (const id of ls) { logo(c, id, x, 3, lsz, lsz, s.dim ? '#a7b3c5' : undefined); x += lsz + 1.6; }
        const nameSize = k.name.length > 14 ? 5.2 : half ? 7.4 : 8.6;
        txt(c, k.name, ls.length ? x + 1 : 4, 3 + Math.max(lsz, 9) * .78, nameSize, { font: 'cond', weight: 800, col: ink2, max: cw - x - 4 });
        if (sh >= 2) txt(c, '+ ' + k.plus, 4, cd - 10.4, half ? 4.8 : 6, { font: 'cond', weight: 700, col: s.dim ? soft : GOOD, max: cw - 8 });
        if (sh >= 3) txt(c, '− ' + k.minus, 4, cd - 3.2, half ? 4.8 : 6, { font: 'cond', weight: 700, col: s.dim ? soft : BAD, max: cw - 8 });
      }
      if (s.lit) { c.strokeStyle = P.signal; c.lineWidth = 2.6; rr(c, 1.2, 1.2, cw - 2.4, cd - 2.4, 1.5); c.stroke(); }
    };
    const body = card(q.w, q.d, draw, { ppu: 14, state: {}, t: .7, face: true });
    body.position.set(q.x, 0, q.z); g.add(body);
    return { body, print: body.userData.print, i };
  });
  g.userData = { cards, outlines };
  return g;
}
function update(g, p, ch) {
  reink(g.userData.outlines, { n: Math.round(Math.max(0, Math.min(10, ch.drawn ?? 10)) * 4) / 4, named: Math.round(ch.named ?? 0), f: Math.floor((ch.filled ?? 0) * 20) / 20 });
  const n = ch.filled ?? 0, lit = Math.round(ch.lit ?? -1), dim = (ch.dimOthers ?? 0) > .5;
  for (const c of g.userData.cards) {
    const k = Math.max(0, Math.min(1, n - c.i));
    c.body.visible = k > .01; c.body.scale.set(1, Math.max(.01, Math.min(1, k / .35)), 1);
    reink(c.print, { lit: c.i === lit, dim: dim && lit >= 0 && c.i !== lit, show: k >= .9 ? 3 : k >= .65 ? 2 : k >= .35 ? 1 : 0 });
    if (c.i === lit) accent(c.body, true);
  }
}
