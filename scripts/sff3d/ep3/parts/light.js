// The one sun band on the desk: a soft band of sun from the upper right to the lower left, over everything, at the same
// angle all video. Its place and size follow what the words are about; cx, cy bring its ground along when the camera
// travels far over the desk.
function build(p, x) { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(o, p, ch, x) {
  const cx = ch.cx || 0, cy = ch.cy || 0; PD.U.pdRect.value.set(-1600 + cx, -900 + cy, 1 / 3200, 1 / 1800);
  pdGoboDraw(ch.x === undefined ? 800 : ch.x, ch.y === undefined ? 450 : ch.y, ch.size || 1100, (ch.k === undefined ? 1 : clamp(ch.k)) * .8, (x && x.t) || 0);
}
