// A chip's job, added under its datasheet pin-out in the same ink (board level, 1 unit = 1 mm): place it where the
// pin-out is (its origin the pin-out's centre), flat on the paper. From the middle of the chip outline's bottom edge
// (z 42) a thin ink leader runs straight down to a small open circle, and under it a line pictogram (icon: monitor, an
// operating system's screen with a prompt; chip, a small device; server, a rack) and its word in uppercase monospace
// (text, one short word). in draws the leader down, closes the circle, wipes the pictogram on from the top and types
// the word, in that order.
const J = { top: 42, ring: 2.4, dot: 58, icon: 15, k: 10 }, JMONO = '"JetBrains Mono", Menlo, monospace';
const jk = (v) => Math.max(0, Math.min(1, v || 0));

function build(p) {
  const g = new THREE.Group(), w = 70, d = 64, z0 = 36;
  const cv = new OffscreenCanvas(w * J.k, d * J.k), tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: .02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.material.userData = { owner: m.uuid, base: 1 };
  m.material.addEventListener('dispose', () => tex.dispose());
  m.position.set(0, .07, z0 + d / 2); m.userData.flat = true; m.visible = false;
  g.add(m);
  g.userData = { m, c: cv.getContext('2d'), w, d, z0, drawn: null };
  return g;
}
function update(g, p, ch) {
  const u = g.userData, k = Math.round(jk(ch.in) * 1000) / 1000;
  u.m.visible = k > 0;
  if (u.drawn === k) return;
  const c = u.c;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  // the drawing's own units: x across from the pin-out's centre, z down from it
  c.setTransform(J.k, 0, 0, J.k, u.w / 2 * J.k, -u.z0 * J.k);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = P.ink;
  if (k > 0) {
    // the leader, down from the outline
    const a = eio(k / .38), end = J.dot - J.ring;
    c.lineWidth = .8; c.beginPath(); c.moveTo(0, J.top + .6); c.lineTo(0, J.top + .6 + (end - J.top - .6) * a); c.stroke();
    // the circle, closing round as the line arrives
    const b = jk((k - .34) / .14);
    if (b > 0) { c.beginPath(); c.arc(0, J.dot, J.ring, -Math.PI / 2, -Math.PI / 2 + b * Math.PI * 2); c.stroke(); }
    // the pictogram, wiped on from the top
    const wv = jk((k - .46) / .26), iy = J.dot + J.ring + 2.6;
    if (wv > 0) {
      c.save(); c.beginPath(); c.rect(-J.icon / 2 - 1, iy - 1, J.icon + 2, wv * (J.icon + 2)); c.clip();
      c.translate(-J.icon / 2, iy); c.scale(J.icon / 24, J.icon / 24); c.lineWidth = 1.9;
      jobIcon(c, String(p.icon || 'monitor'));
      c.restore();
    }
    // the word, typed on
    const t = jk((k - .74) / .26), text = String(p.text ?? '').toUpperCase(), shown = Math.floor(t * text.length + .5);
    if (shown > 0) {
      c.font = `500 7.2px ${JMONO}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      const tw = c.measureText(text).width;
      c.fillText(text.slice(0, shown), -tw / 2, iy + J.icon + 6.4);
    }
  }
  u.m.material.map.needsUpdate = true; u.drawn = k;
}
// line pictograms in a 24 box, stroked in ink like the pin-out's
function jobIcon(c, name) {
  const paths = {
    monitor: 'M2.6 3.6H21.4V15.8H2.6ZM9.6 15.8L8.8 19.6M14.4 15.8L15.2 19.6M6.6 19.8H17.4M6.4 7.4L9.2 9.7L6.4 12M11 12.2H14.6',
    chip: 'M6 6H18V18H6ZM9 3V6M12 3V6M15 3V6M9 18V21M12 18V21M15 18V21M3 9H6M3 12H6M3 15H6M18 9H21M18 12H21M18 15H21',
    server: 'M3.4 3.4H20.6V9.4H3.4ZM3.4 9.4H20.6V15.4H3.4ZM3.4 15.4H20.6V20.6H3.4ZM6.4 6.4H9M6.4 12.4H9M6.4 18H9',
  };
  c.stroke(new Path2D(paths[name] || paths.monitor));
}
