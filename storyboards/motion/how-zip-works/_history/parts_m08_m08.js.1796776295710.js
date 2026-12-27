// SC 08 · short-codes, on the mat (take short-codes@mat). The codes as a tree of cut paper: from the root, 0 goes left
// and 1 goes right; a letter's code is the turns on the way to it. Common letters hang near the top (e: 0·1·0, 3 bits),
// rare ones far down (z: ten turns, 10 bits). Each leaf carries how often it turns up. Last, a card: 8 → 4.5 bits.
const ZM_TREE = (() => {
  const codes = { e: '010', t: '011', o: '100', a: '1011', z: '1101001111' }, freq = { e: '12.7%', t: '9.1%', o: '7.5%', a: '8.2%', z: '0.07%' };
  // where a node sits, by its path: wide steps at the top, short ones down z's long branch
  const at = (path) => { let x = 720, y = 78; const long = path.startsWith('110'); for (let i = 0; i < path.length; i++) { const d = path[i] === '0' ? -1 : 1; x += i < 3 ? d * (i === 0 ? 330 : i === 1 ? 165 : 86) : long ? 22 : d * 66; y += i < 3 ? 150 : long ? 33 : 118; } return [x, y]; };
  const nodes = new Map(), edges = [];
  for (const [L, code] of Object.entries(codes)) for (let i = 1; i <= code.length; i++) { const pth = code.slice(0, i); if (!nodes.has(pth)) { nodes.set(pth, { p: at(pth), leaf: i === code.length ? L : null, depth: i }); edges.push({ a: at(code.slice(0, i - 1)), b: at(pth), bit: code[i - 1], path: pth }); } else if (i === code.length) nodes.get(pth).leaf = L; }
  return { codes, freq, at, nodes: [...nodes.entries()].map(([path, n]) => ({ path, ...n })), edges };
})();
// As the references set it: square cream nodes on broad paper branches, no orange in the tree; each leaf a stack of tiles
// (taller the more often the letter turns up) with its share printed on it; what e and z cost as paper weights beside them.
const ZM_STACK = { e: 4, t: 3, o: 3, a: 3, z: 1 };
function draw(c, p, ch, x) {
  const T = ZM_TREE, cv = (k) => clamp(ch[k] || 0), grow = ch.grow || 0, pe = cv('pathE'), pz = cv('pathZ'), avg = cv('avg');
  c.save(); c.translate(-W / 2, -H / 2); c.translate(800, 450); c.scale(.86, .86); c.translate(-800, -450);
  const on = (path) => (T.codes.e.startsWith(path) ? pe : 0) + (T.codes.z.startsWith(path) ? pz : 0), lit = (path) => clamp(on(path));
  // branches: broad strips of paper
  for (const e of T.edges) {
    const d = e.path.length, k = clamp(grow - (d - 1) * .55); if (k <= 0) continue; const h = lit(e.path), kk = eout(k), bx = lerp(e.a[0], e.b[0], kk), by = lerp(e.a[1], e.b[1], kk);
    c.save(); c.lineCap = 'butt'; c.shadowColor = 'rgba(8,12,18,.42)'; c.shadowBlur = 6 * zpPx(c); c.shadowOffsetX = -3 * zpPx(c); c.shadowOffsetY = 5 * zpPx(c);
    c.strokeStyle = mixc('#E4DCC4', ZM.paper, .5 + .5 * h); c.lineWidth = d <= 3 ? 30 : 22; c.beginPath(); c.moveTo(e.a[0], e.a[1]); c.lineTo(bx, by); c.stroke(); c.restore();
    // its digit, on the outside of the branch; the path being read in orange
    if (k > .6 && (d <= 3 || (d === 4 && !e.path.startsWith('110')))) { const mx = (e.a[0] + e.b[0]) / 2, my = (e.a[1] + e.b[1]) / 2, s = e.bit === '0' ? -1 : 1; zmText(c, e.bit, mx + s * (d <= 1 ? 38 : 34), my - 28, { size: d <= 3 ? 46 : 34, w: 700, a: clamp((k - .6) * 3), col: mixc(ZM.paper, ZM.orangeSoft, h) }); }
  }
  // the root and the forks: blank square tiles
  const node = (pt, a, s) => zpPaper(c, pt[0], pt[1], s, s, { lift: 6, a, col: ZM.paper, r: 3, edge: null, pop: 1 });
  node(T.at(''), clamp(grow * 3), 104);
  for (const n of T.nodes) {
    const k = clamp(grow - (n.depth - 1) * .55 - .35); if (k <= 0) continue;
    if (!n.leaf) { if (n.depth <= 3 || !n.path.startsWith('110')) node(n.p, clamp(k * 8), 84); continue; }
    // a leaf: a stack of tiles, its letter and how often it turns up on the top one
    const big = n.leaf === 'e' ? pe : n.leaf === 'z' ? pz : 0, s = 1 + .1 * big, e = eout(clamp(k * 3)), tw = 112 * s, th = 126 * s, ty = n.p[1] + 14 - 40 * (1 - e), m = ZM_STACK[n.leaf];
    for (let j = m - 1; j >= 1; j--) zpPaper(c, n.p[0] + j * 7, ty + j * 7, tw, th, { lift: 2, a: clamp(k * 3), col: j % 2 ? '#E6DEC5' : '#EFE8D3', r: 3, edge: null });
    zpPaper(c, n.p[0], ty, tw, th, { lift: 4 + 20 * (1 - e), a: clamp(k * 3), col: ZM.paper, r: 3, edge: null }, (g) => { zpText(g, n.leaf, 0, -14 * s, { size: 76 * s, w: 700, col: ZM.ink }); zpText(g, T.freq[n.leaf], 0, 40 * s, { size: 23 * s, w: 600, col: ZM.ink }); });
  }
  // what each of the two costs now: a paper weight beside it
  const weight = (L, k, dx, dy) => { if (k <= 0) return; const n = T.nodes.find(q => q.leaf === L), e = eout(k); zmWeight(c, n.p[0] + dx, n.p[1] + dy - 30 * (1 - e), String(T.codes[L].length), 'bits', { a: clamp(k * 3), s: 1.25, lift: 6 + 18 * (1 - e) }); };
  weight('e', pe, -158, 24); weight('z', pz, 158, 20);
  // the average, all of Hamlet
  if (avg > 0) {
    const e = eout(clamp(avg * 2)), fr = lerp(1, 4.5 / 8, eio(clamp(avg * 2 - .8)));
    zmCard(c, 340, 775 + 40 * (1 - e), [['average per letter', 36, 600], [fr > .99 ? '8 bits' : '8 → 4.5 bits', 54, 700]], { a: clamp(avg * 4), w: 440, h: 200, rot: -.015, dy: -22, draw: (g, w, h) => zmBar(g, -w / 2 + 36, h / 2 - 36, w - 72, 22, fr) });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
