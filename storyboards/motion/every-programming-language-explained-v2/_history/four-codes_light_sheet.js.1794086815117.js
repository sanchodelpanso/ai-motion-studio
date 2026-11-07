// A programmer's coding sheet from the early days: a white paper sheet lying flat, CODING FORM in small type at its
// head, rows of ones and zeros written by hand in blue-black ink, a line number ruled at the left of each. write
// brings the handwritten rows on one by one; nick writes each row's three-letter nickname beside it in typed amber
// capitals (one by one); hl underlines a row in amber (-1: none)
const MONO = '"JetBrains Mono", Menlo, monospace', HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
function build(p) {
  const g = new THREE.Group(), rows = p.rows || [['10111000', 'MOV'], ['00000001', 'ADD'], ['00000010', 'MUL'], ['01110100', 'JZ'], ['11101001', 'JMP'], ['00111100', 'CMP']];
  const W = 120, rh = 17, D = rows.length * rh + 34;
  // matte off-white paper (about the value of the lit lids, never white), a faint grain, a soft contact shadow under it
  const paper = rbox(W, .8, D, '#a7aaad', { r: 1, side: '#8a8d91' });
  paper.traverse(o => { if (o.isMesh && o.material) { o.material.roughness = .95; o.material.metalness = 0; } });
  g.add(paper);
  const shade = surface(W + 14, D + 14, 'sheet-contact', (c, w, d) => { c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 7 * (w / (W + 14)); c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(w * 7 / (W + 14), d * 7 / (D + 14), w * W / (W + 14), d * D / (D + 14)); }, 4);
  shade.position.y = -.5; shade.visible = false;
  // the paper's face is its own matte print (unlit, so no cast shadow or light pool turns it into a dark see-through
  // panel while the camera comes onto it): pale grey, a touch lighter toward the key at the upper right, a faint grain
  const face = surface(W - .3, D - .3, 'sheet-face', (c, w, d) => {
    const gr = c.createLinearGradient(w, 0, 0, d); gr.addColorStop(0, '#abaeb2'); gr.addColorStop(1, '#8c8f93');
    c.fillStyle = gr; c.fillRect(0, 0, w, d);
    const r = rng(17); c.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < w * d * .4; i++) c.fillRect(r() * w, r() * d, .25, .25);
  }, 4);
  face.material = new THREE.MeshBasicMaterial({ map: face.material.map, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  face.position.y = .82; g.add(face);
  const head = printed(W - 20, 7, 'CODING FORM  ·  PROGRAM 7', { color: '#5a606a', size: 4, weight: 600, font: MONO }); head.position.set(0, .85, -D / 2 + 9); g.add(head);
  const rule = box(W - 16, .1, .4, '#9aa3ac'); rule.position.set(0, .8, -D / 2 + 15); g.add(rule);
  const written = [], nicks = [], lines = [];
  rows.forEach(([bits, nick], i) => {
    const z = -D / 2 + 26 + i * rh;
    const n = printed(10, 8, String(i + 1).padStart(2, '0'), { color: '#9aa3ac', size: 4.4, weight: 500, font: MONO }); n.position.set(-W / 2 + 9, .85, z); g.add(n);
    const w = printed(64, 12, bits, { color: '#1d2a4d', size: 10, weight: 600, font: HAND }); w.position.set(-W * .1, .86, z); g.add(w); written.push(w);
    const k = printed(30, 10, nick, { color: P.copper, size: 7.5, weight: 800, font: MONO }); k.position.set(W * .33, .86, z); g.add(k); nicks.push(k);
    const l = box(66, .12, .9, P.signal); l.traverse(o => { if (o.isMesh) o.material = glow(P.signal); }); l.position.set(-W * .1, .82, z + 5.6); g.add(l); lines.push(l);
  });
  // nothing printed or written on the paper casts a shadow on it (no dark boxes behind the type)
  g.traverse(o => { if (o.isMesh && o !== paper && !paper.children.includes(o)) { o.castShadow = false; o.userData.flat = true; } });
  g.userData = { written, nicks, lines, paper };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, n = u.written.length, w = (ch.write ?? 1) * n, k = (ch.nick || 0) * n, h = Math.round(ch.hl ?? -1);
  u.written.forEach((m, i) => { m.visible = w > i + .02; }); u.nicks.forEach((m, i) => { m.visible = k > i + .02; }); u.lines.forEach((m, i) => { m.visible = i === h; });
}
