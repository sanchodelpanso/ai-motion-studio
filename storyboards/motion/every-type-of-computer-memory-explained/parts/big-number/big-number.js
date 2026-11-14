// A very large number printed pale into the paper, lying flat and turned to read from the camera (params.yaw): its
// capitals params.size mm high, in a shade only a little darker than the paper (drawn in by the node's opacity).
function build(p) {
  const o = new THREE.Group(), text = String(p.text ?? ''), size = p.size ?? 260;
  const m = document.createElement('canvas').getContext('2d');
  m.font = `800 ${size}px ${FONT}`; m.fontStretch = 'condensed'; m.letterSpacing = `${-size * .02}px`;
  const w = m.measureText(text).width + size * .3, d = size * 1.3;
  const pr = named(print(w, d, (x, W, D) => {
    x.fillStyle = p.col || '#d9ccb0'; x.font = `800 ${size}px ${FONT}`; x.fontStretch = 'condensed'; x.letterSpacing = `${-size * .02}px`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, D / 2 + size * .04);
  }, { ppu: Math.min(2, 2400 / w), y: .3, rough: .9 }), 'number');
  pr.rotation.z = (p.yaw ?? 40) * Math.PI / 180;
  o.add(pr);
  return o;
}

