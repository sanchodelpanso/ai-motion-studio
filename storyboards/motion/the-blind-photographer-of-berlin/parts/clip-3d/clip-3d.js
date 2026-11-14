// A steel paper clip lying on the desk: one wire bent into its two nested loops, 32 mm long, catching the lamp.
function build(p) {
  const L = p.len ?? 32, W = L * .3, pts = [];
  // the wire's path, flat on the desk: outer loop, inner loop
  const arc = (cx, r, a0, a1) => { for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, .5, Math.sin(a) * r)); } };
  pts.push(new THREE.Vector3(L * .25, .5, W * .5));
  arc(L * .5 - W * .5, W * .5, Math.PI / 2, -Math.PI / 2);
  arc(-L * .5 + W * .5, W * .5, -Math.PI / 2, -Math.PI * 1.5);
  arc(L * .5 - W * .8, W * .32, Math.PI / 2, -Math.PI / 2);
  arc(-L * .2, W * .32, -Math.PI / 2, -Math.PI * 1.5);
  pts.push(new THREE.Vector3(L * .2, .5, W * .32));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .2);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, .45, 8), new THREE.MeshStandardMaterial({ color: P.steel, metalness: .9, roughness: .3 }));
  const o = new THREE.Group(); o.add(named(m, 'clip'));
  return o;
}
