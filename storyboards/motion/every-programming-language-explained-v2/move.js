// move: a strip of machine-code bits. A slim dark card lying flat, a thin metal frame round its top, eight cells in a
// row: dark glass for a 0, lit amber from within for a 1, no digits. morph carries the cells from bits to to, each cell
// crossfading its light in turn from left to right.
function build(p, x) {
  const g = new THREE.Group();
  const W = 30, D = 6, T = .5, N = 8;

  // the card: slim, dark, satin, softened corners
  const card = rbox(W, T, D, P.part, { r: .5, bevel: .08, side: P.partSide });
  g.add(card);

  // the thin frame round its top: four low bars of dull metal
  const fw = .38, fh = .18;
  const frame = new THREE.Group();
  frame.add(at(box(W - .2, fh, fw, P.grey), 0, T, -D / 2 + fw / 2 + .1));
  frame.add(at(box(W - .2, fh, fw, P.grey), 0, T, D / 2 - fw / 2 - .1));
  frame.add(at(box(fw, fh, D - .2 - 2 * fw, P.grey), -W / 2 + fw / 2 + .1, T, 0));
  frame.add(at(box(fw, fh, D - .2 - 2 * fw, P.grey), W / 2 - fw / 2 - .1, T, 0));
  g.add(frame);

  // the eight cells: a dark glass tile each, with its own light lying over it
  const innerW = W - 2 * (fw + .5), pitch = innerW / N, cw = pitch * .82, cd = D - 2 * (fw + .55);
  const cells = [];
  for (let i = 0; i < N; i++) {
    const cx = -innerW / 2 + (i + .5) * pitch;
    const glass = at(box(cw, .07, cd, P.black), cx, T, 0);
    g.add(glass);
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.signal), fog: false });
    const light = at(new THREE.Mesh(new THREE.BoxGeometry(cw * .9, .05, cd * .9).translate(0, .025, 0), lm), cx, T + .075, 0);
    light.userData.flat = true;
    light.visible = false;
    g.add(light);
    cells.push({ glass, light, mat: lm });
  }

  g.userData = {
    cells, N,
    dark: new THREE.Color(P.black),
    lit: new THREE.Color(P.signal),
  };
  return g;
}

function __bitsOf(s, n) {
  const str = String(s ?? '');
  const out = [];
  for (let i = 0; i < n; i++) out.push(str[i] === '1' ? 1 : 0);
  return out;
}

function update(obj, p, ch, x) {
  const u = obj.userData, N = u.N;
  const a = __bitsOf(p.bits ?? '01001101', N), b = __bitsOf(p.to ?? p.bits ?? '01001101', N);
  const m = Math.max(0, Math.min(1, (ch && ch.morph) || 0));
  const span = .3, t = (x && x.t) || 0;
  for (let i = 0; i < N; i++) {
    const c = u.cells[i];
    // each cell's own crossfade, staggered left to right over the whole of morph
    const start = N > 1 ? i / (N - 1) * (1 - span) : 0;
    const f = eio((m - start) / span);
    let v = a[i] + (b[i] - a[i]) * f;
    // a lit cell breathes very faintly, a live line held high
    if (v > 0) v *= .95 + .05 * Math.sin(t * 1.3 + i * .7);
    c.light.visible = v > .03;
    c.mat.color.lerpColors(u.dark, u.lit, Math.max(0, Math.min(1, v)));
  }
}
