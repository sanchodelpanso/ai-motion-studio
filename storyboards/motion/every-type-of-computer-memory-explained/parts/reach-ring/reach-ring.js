// How far something travels in one step: a flat disc of light lying on the board round its centre, faint inside and
// brightening toward a crisp rim at its edge, a soft halo just outside it (params.col: coral for light itself, gold
// for a signal in a copper wire). Unlit, so it reads as light on the dark board; it writes no depth, so what stands on
// the board (sticks, slots) stays whole above it; a strong polygon offset keeps it over the board it lies a hair above
// (at 0.2 mm the board's depth won at a few hundred mm away). Channels: r (its radius, mm), on (how strongly it shows).
// params.tick (degrees, 0 toward +x, 90 toward -z; '' none): a radius drawn from the centre out to the rim with a
// short bar across it there, so a label's leader can name the reach.
const COLS = { coral: '#ff7a55', gold: '#f0c868' };

function build(p) {
  const o = new THREE.Group(), col = new THREE.Color(COLS[p.col] || p.col || COLS.coral);
  // the fill: a radial gradient (transparent at the centre, stronger toward the rim), drawn once and scaled to r
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  // (in grey: an alpha map reads brightness, not alpha)
  g.addColorStop(0, 'rgb(14,14,14)'); g.addColorStop(.7, 'rgb(36,36,36)'); g.addColorStop(.96, 'rgb(110,110,110)'); g.addColorStop(1, 'rgb(0,0,0)');
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace;
  // emissive on black (MeshBasicMaterial did not survive the look's passes): it shines whatever the key does
  const basic = (op, map) => new THREE.MeshStandardMaterial({ color: '#000000', emissive: col, emissiveIntensity: 1.6, roughness: 1, metalness: 0, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60, ...(map && { emissiveMap: map, alphaMap: map }) });
  const fill = named(new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), basic(1, tex)), 'reach-fill');
  const rim = named(new THREE.Mesh(new THREE.BufferGeometry(), basic(1)), 'reach-rim');
  const halo = named(new THREE.Mesh(new THREE.BufferGeometry(), basic(.22)), 'reach-halo');
  for (const m of [fill, rim, halo]) { m.renderOrder = 4; m.userData.flat = true; m.castShadow = false; m.receiveShadow = false; o.add(m); }
  rim.position.y = halo.position.y = .05;
  let tick = null;
  if (p.tick !== '' && p.tick != null && isFinite(+p.tick)) {
    tick = named(new THREE.Group(), 'reach-tick'); tick.rotation.y = +p.tick * Math.PI / 180; tick.position.y = .08; o.add(tick);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(1, .9).rotateX(-Math.PI / 2).translate(.5, 0, 0), basic(1));
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(.9, 7).rotateX(-Math.PI / 2), basic(1));
    for (const m of [bar, cap]) { m.renderOrder = 5; m.userData.flat = true; m.castShadow = m.receiveShadow = false; tick.add(m); }
    tick.userData.bar = bar; tick.userData.cap = cap;
  }
  o.userData.k = { fill, rim, halo, tick, r: -1 };
  return o;
}

function update(o, p, ch) {
  const k = o.userData.k, r = Math.max(.01, ch.r ?? 0), on = Math.max(0, Math.min(1, ch.on ?? 1));
  o.visible = r > .2 && on > .001;
  if (Math.abs(k.r - r) > .05) {
    const w = Math.min(1.4, r * .3);
    k.rim.geometry.dispose(); k.rim.geometry = new THREE.RingGeometry(Math.max(0, r - w), r, 160).rotateX(-Math.PI / 2);
    k.halo.geometry.dispose(); k.halo.geometry = new THREE.RingGeometry(r, r + Math.min(5, r * .5), 160).rotateX(-Math.PI / 2);
    k.fill.scale.setScalar(r);
    if (k.tick) { k.tick.userData.bar.scale.x = r; k.tick.userData.cap.position.x = r; }
    k.r = r;
  }
  k.fill.material.opacity = on; k.rim.material.opacity = on; k.halo.material.opacity = .22 * on;
  if (k.tick) for (const m of k.tick.children) m.material.opacity = on;
}
