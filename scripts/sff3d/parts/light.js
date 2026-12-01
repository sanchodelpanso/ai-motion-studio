// The one sun band on the desk: a soft band of sun from the upper right to the lower left, over everything, at the
// same angle all video. Its place and size follow what the words are about.
function build(p, x) { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(o, p, ch, x) { pdGoboDraw(ch.x === undefined ? 800 : ch.x, ch.y === undefined ? 450 : ch.y, ch.size || 1100, (ch.k === undefined ? 1 : clamp(ch.k)) * (p && p.style === 'collage' ? .8 : 1), (x && x.t) || 0); }
