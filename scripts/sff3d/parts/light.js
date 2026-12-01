// The sun's light on the desk: soft diagonal bands of sun and shade that lie in the world, over everything on it.
function build(p, x) { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(o, p, ch, x) {
  const seq = String(p.seq || 'a').split(','), k = ch.k === undefined ? 1 : clamp(ch.k), t = (x && x.t) || 0;
  const m = Math.max(0, Math.min(seq.length - 1, ch.mix || 0)), i = Math.min(Math.max(0, seq.length - 2), Math.floor(m)), f = seq.length > 1 ? m - i : 0;
  pdGoboDraw(seq[i], seq[i + 1], f, k, t);
}
