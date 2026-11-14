// The desk lamp, above the frame: one warm spot with a soft edge aimed at the desk, a faint beam in the dark air, and
// dust turning slowly in it. on 0 → 1 clicks it on (a stutter as the filament catches, then steady); the dust drifts
// on the ambient clock, so a held moment still breathes.
const N_DUST = 900;

function softDot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,240,215,1)'); g.addColorStop(.35, 'rgba(255,225,180,.55)'); g.addColorStop(1, 'rgba(255,210,150,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function beamFade() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.6, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}

function build(p) {
  const o = new THREE.Group();
  const from = new THREE.Vector3(...(p.from || [60, 1100, -380])), to = new THREE.Vector3(...(p.to || [0, 0, 0]));
  const cone = (p.cone ?? 42) * Math.PI / 180, dist = from.distanceTo(to), dir = to.clone().sub(from).normalize();
  const spot = named(new THREE.SpotLight(p.color || '#ffc98e', 0, 0, cone / 2, p.soft ?? 1, 2), 'lamp');
  spot.position.copy(from); spot.target.position.copy(to);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.0003; spot.shadow.normalBias = 1.2;
  spot.shadow.camera.near = dist * .3; spot.shadow.camera.far = dist * 1.6; spot.shadow.radius = 3;
  o.add(spot, spot.target);
  // the beam: an open cone from the bulb to the desk, brightest near the bulb
  const r = Math.tan(cone / 2) * dist * .92, g = new THREE.ConeGeometry(r, dist, 64, 1, true);
  g.translate(0, -dist / 2, 0); g.rotateX(Math.PI);
  const beam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd7a0', transparent: true, opacity: 0, alphaMap: beamFade(), blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.copy(from); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
  beam.userData.flat = true; beam.castShadow = false; o.add(named(beam, 'beam'));
  // dust: specks inside the cone, from a third of the way down to just above the desk
  const rnd = rng(7), pos = new Float32Array(N_DUST * 3), seed = new Float32Array(N_DUST * 4);
  const side = new THREE.Vector3(1, 0, 0).cross(dir).normalize(), up = dir.clone().cross(side).normalize();
  for (let i = 0; i < N_DUST; i++) {
    const t = .3 + rnd() * .62, rr = Math.tan(cone / 2) * dist * t * Math.sqrt(rnd()) * .85, a = rnd() * Math.PI * 2;
    const q = from.clone().addScaledVector(dir, dist * t).addScaledVector(side, rr * Math.cos(a)).addScaledVector(up, rr * Math.sin(a));
    pos.set([q.x, q.y, q.z], i * 3); seed.set([q.x, q.y, q.z, rnd() * 100], i * 4);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: softDot(), size: p.dustSize ?? 3.4, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffe3bd' }));
  dust.userData.seed = seed; dust.userData.flat = true; dust.frustumCulled = false;
  o.add(named(dust, 'dust'));
  o.userData = { ...o.userData, spot, beam, dust, power: (p.power ?? 3.2) * dist * dist, noShadow: false };
  return o;
}

function update(o, p, ch, x) {
  const { spot, beam, dust, power } = o.userData;
  const on = Math.max(0, Math.min(1, ch.on ?? 1));
  // the filament catching: two dips before it holds
  const stutter = on > 0 && on < 1 ? 1 - .55 * Math.max(0, Math.sin(on * Math.PI * 3.2)) * (1 - on) : 1;
  const k = on <= 0 ? 0 : Math.min(1, on * 1.6) * stutter;
  spot.intensity = power * k;
  beam.material.opacity = (p.beam ?? .045) * k;
  dust.material.opacity = Math.min(1, (ch.dust ?? 1) * 1.0 * k);
  // the dust drifts: each speck on a slow loop of its own, falling a little
  const s = dust.userData.seed, a = dust.geometry.attributes.position, t = x.t || 0;
  for (let i = 0; i < a.count; i++) {
    const ph = s[i * 4 + 3];
    a.setXYZ(i, s[i * 4] + Math.sin(t * .23 + ph) * 9 + Math.sin(t * .51 + ph * 2.1) * 3, s[i * 4 + 1] - ((t * 4 + ph * 7) % 60) + 30, s[i * 4 + 2] + Math.cos(t * .19 + ph * 1.3) * 9);
  }
  a.needsUpdate = true;
}
