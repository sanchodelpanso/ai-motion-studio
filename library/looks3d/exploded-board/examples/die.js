// The die (chip level, 1 unit = 0.1 mm): a slab of silicon, its top laid out in functional blocks (cores in a grid, a band of cache, a ring of orange pads round the edge), each block a raised tile with its own fine pattern; in settles it into place, blocks raises the tiles one by one.
function build(p) {
  const w = p.w || 140, d = p.d || 120, cores = p.cores || 4, seed = p.seed || 9, r = rng(seed), g = new THREE.Group(), body = new THREE.Group();
  body.add(silicon(w, d, 4));
  // the ring of pads
  const pads = [];
  for (let i = 0; i < 28; i++) { const o = -w / 2 + 4 + i * (w - 8) / 27; pads.push([o, -d / 2 + 2.5], [o, d / 2 - 2.5]); }
  for (let i = 1; i < 22; i++) { const o = -d / 2 + 4 + i * (d - 8) / 22; pads.push([-w / 2 + 2.5, o], [w / 2 - 2.5, o]); }
  const ring = posts(pads, 1, .5, P.orange); ring.position.y = 4; body.add(ring);
  // the blocks: cores across the top two thirds, cache along the bottom third
  const blocks = [], m = 8, cw = (w - m * 2 - (cores / 2 - 1) * 4) / Math.ceil(cores / 2), chh = (d * .62 - m - 4) / 2;
  const tile = (bw, bd, kind, key) => {
    const t = new THREE.Group();
    t.add(box(bw, 1.2, bd, kind === 'cache' ? P.oxide : P.siliconTop));
    const pic = surface(bw, bd, key, (c, W, D) => {
      const q = rng(key.length * 31 + seed);
      if (kind === 'cache') { c.fillStyle = P.planeDeep; c.fillRect(0, 0, W, D); c.fillStyle = P.via; for (let y = 1; y < D; y += 1.4) c.fillRect(1, y, W - 2, .5); for (let x = W / 6; x < W; x += W / 6) { c.fillStyle = P.board; c.fillRect(x, 0, .8, D); c.fillStyle = P.via; } }
      else {
        c.fillStyle = P.plane; c.fillRect(0, 0, W, D);
        for (let i = 0; i < 26; i++) { c.fillStyle = [P.planeDeep, P.trace, P.board, P.via][Math.floor(q() * 4)]; c.fillRect(q() * W * .85, q() * D * .85, 2 + q() * W * .3, 2 + q() * D * .25); }
        c.strokeStyle = P.cream; c.globalAlpha = .5; c.lineWidth = .3; for (let i = 0; i < 18; i++) { c.beginPath(); const y = q() * D; c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.globalAlpha = 1;
        c.fillStyle = P.orange; c.fillRect(W * .06, D * .08, W * .12, D * .05);
      }
    }, 2048 / Math.max(bw, bd));
    pic.position.y = 1.22; t.add(pic);
    return t;
  };
  for (let i = 0; i < cores; i++) {
    const col = Math.floor(i / 2), row = i % 2, t = tile(cw, chh, 'core', `core-${seed}-${i}`);
    at(t, -w / 2 + m + col * (cw + 4) + cw / 2, 4, -d / 2 + m + row * (chh + 4) + chh / 2); body.add(t); blocks.push(t);
  }
  const cache = tile(w - m * 2, d * .38 - m - 2, 'cache', `cache-${seed}`); at(cache, 0, 4, d / 2 - m - (d * .38 - m - 2) / 2); body.add(cache); blocks.push(cache);
  g.add(body);
  g.userData = { body, blocks, r };
  return g;
}
function update(g, p, ch) {
  const u = g.userData;
  settle(u.body, ch.in, 60);
  u.blocks.forEach((b, i) => rise(b, ch.blocks * (u.blocks.length + 1) - i));
}
