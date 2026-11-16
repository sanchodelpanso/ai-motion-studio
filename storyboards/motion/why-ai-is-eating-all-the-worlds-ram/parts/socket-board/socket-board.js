// A small test board (the-same-chip): a dark green board with a black chip socket in its middle and a round lamp that
// lights when a chip sits in the socket and works. Channel lit: the lamp, 0 → 1.
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'socket-board'); o.add(g);
  g.add(DS.pcb(150, 1.6, 90, { role: '#21402f', r: 4, holes: [[-68, -38, 2.2], [68, -38, 2.2], [-68, 38, 2.2], [68, 38, 2.2]] }));
  const sock = DS.box(70, 5, 26, '#18181a', { bevel: .6 }); sock.position.y = 1.6; g.add(sock);
  const holes = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) holes.push([-28 + i * 7, 6.65, s * 10, 3, .1, 3]);
  g.add(DS.boxes(holes, '#050505'));
  const parts = DS.parts(130, 30, 5, 9, (x, z) => Math.abs(z) > 4, 10); parts.position.set(0, 1.6, 28); g.add(parts);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7a2a1a', emissive: '#ff6a3d', emissiveIntensity: 0, roughness: .3, transparent: true, opacity: .95 }));
  lamp.position.set(52, 1.6, -20); g.add(DS.named(lamp, 'socket-lamp'));
  const rim = DS.cyl(6, 1.4, 'alu'); rim.position.set(52, 1.6, -20); g.add(rim);
  o.userData.k = { lamp };
  return o;
}
function update(o, p, ch) { const k = o.userData.k, l = DS.clamp01(ch.lit ?? 0); k.lamp.material.emissiveIntensity = l * 5; k.lamp.material.color.set(l > .1 ? '#ffb08a' : '#5a2416'); k.lamp.scale.setScalar(1 + l * .15); }
