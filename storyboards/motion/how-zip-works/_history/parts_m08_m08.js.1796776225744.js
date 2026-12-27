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
function draw(c, p, ch, x) {
  const T = ZM_TREE, cv = (k) => clamp(ch[k] || 0), grow = ch.grow || 0, pe = cv('pathE'), pz = cv('pathZ'), avg = cv('avg');
  c.save(); c.translate(-W / 2, -H / 2); c.translate(800, 450); c.scale(.86, .86); c.translate(-800, -450);
  const on = (path) => (T.codes.e.startsWith(path) ? pe : 0) + (T.codes.z.startsWith(path) ? pz : 0), lit = (path) => clamp(on(path));
  // branches: strips of paper; the path being read turns orange
  for (const e of T.edges) {
    const d = e.path.length, k = clamp(grow - (d - 1) * .55); if (k <= 0) continue; const h = lit(e.path), kk = eout(k), bx = lerp(e.a[0], e.b[0], kk), by = lerp(e.a[1], e.b[1], kk);
    c.save(); c.lineCap = 'round'; c.shadowColor = 'rgba(8,12,18,.45)'; c.shadowBlur = 6 * zpPx(c); c.shadowOffsetX = -3 * zpPx(c); c.shadowOffsetY = 5 * zpPx(c);
    c.strokeStyle = mixc(ZM.paper, ZM.orange, h); c.lineWidth = (d <= 3 ? 26 : 18) + 4 * h; c.beginPath(); c.moveTo(e.a[0], e.a[1]); c.lineTo(bx, by); c.stroke(); c.restore();
    // its digit, on the outside of the branch
    if (k > .6 && (d <= 3 || (d === 4 && !e.path.startsWith('110')))) { const mx = (e.a[0] + e.b[0]) / 2, my = (e.a[1] + e.b[1]) / 2, s = e.bit === '0' ? -1 : 1; zmText(c, e.bit, mx + s * (d <= 1 ? 34 : 30), my - 26, { size: d <= 3 ? 46 : 34, w: 700, a: clamp((k - .6) * 3), col: mixc(ZM.paper, '#FFB98A', h) }); }
  }
  // the root and the forks: blank tiles; the leaves: letter tiles
  const node = (pt, a, s, h) => zpPaper(c, pt[0], pt[1], s, s, { lift: 5, a, col: mixc(ZM.paper, ZM.orangeSoft, h), r: 2, edge: null, pop: 1 });
  node(T.at(''), clamp(grow * 3), 90, Math.max(pe, pz));
  for (const n of T.nodes) {
    const k = clamp(grow - (n.depth - 1) * .55 - .35); if (k <= 0) continue; const h = lit(n.path);
    if (!n.leaf) { if (n.depth <= 3 || !n.path.startsWith('110')) node(n.p, clamp(k * 8), 68, h); continue; }
    const big = n.leaf === 'e' ? pe : n.leaf === 'z' ? pz : 0, s = 1 + .16 * big;
    zmTile(c, n.p[0], n.p[1] + 10 - 40 * (1 - eout(clamp(k * 3))), n.leaf, { w: 96 * s, h: 112 * s, size: 78 * s, hi: big, lift: 5 + 8 * big + 20 * (1 - eout(clamp(k * 3))) });
    zmText(c, T.freq[n.leaf], n.leaf === 'z' ? n.p[0] + 128 : n.p[0], n.leaf === 'z' ? n.p[1] + 12 : n.p[1] + 10 + 56 * s + 26, { size: 36, w: 700, a: clamp(k * 3 - 1) * .85 });
  }
  // z's long branch: its turns are small; what counts is how many
  // the weights: what each of the two costs now
  const tag = (L, k, dx, dy) => { if (k <= 0) return; const n = T.nodes.find(q => q.leaf === L), code = T.codes[L], bx = n.p[0] + dx, by = n.p[1] + dy, e = eout(k);
    zmCard(c, bx, by + 20 * (1 - e), [[code.length + ' bits', 54, 700, '#FFF6E8'], [code, code.length > 6 ? 38 : 46, 700, '#FFF6E8']], { col: ZM.orange, a: clamp(k * 3), rot: L === 'e' ? -.03 : .03, pad: 20, lift: 6 + 16 * (1 - e) }); };
  tag('e', pe, -200, 10); tag('z', pz, 150, -140);
  // the average, all of Hamlet
  if (avg > 0) {
    const e = eout(clamp(avg * 2)), fr = lerp(1, 4.5 / 8, eio(clamp(avg * 2 - .8)));
    zmCard(c, 340, 775 + 40 * (1 - e), [['average per letter', 36, 600], [fr > .99 ? '8 bits' : '8 → 4.5 bits', 54, 700]], { a: clamp(avg * 4), w: 440, h: 200, rot: -.015, dy: -22, draw: (g, w, h) => zmBar(g, -w / 2 + 36, h / 2 - 36, w - 72, 22, fr) });
  }
  c.restore();
}

function build(p, x) { return pdStage(draw, typeof STAGE !== 'undefined' ? STAGE : {}); }
function update(o, p, ch, x) { pdPlay(o, p, ch, x); }
