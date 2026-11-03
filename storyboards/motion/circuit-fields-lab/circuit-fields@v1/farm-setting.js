// The farm's setting: a pale warm sky dome, a soft low sun from the far left with long soft shadows, light from the sky,
// and bare khaki land past the frame into a warm haze. light fades the scene up from black; haze warms and nears the haze.
function build(p, x) {
  const g = new THREE.Group();
  const soilKey = { khaki: 'soil', soil: 'soil', light: 'soilLight', pale: 'soilLight', yard: 'yard' }[String(p.groundColour || 'khaki').toLowerCase()];
  const soilCol = P[soilKey] || P[p.groundColour] || P.soil;

  // the sky: a dome round the farm that the fog does not touch, so the frame can go fully black
  const skyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(P.sky), side: THREE.BackSide, fog: false, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 24, 12), skyMat);
  dome.renderOrder = -10; dome.castShadow = false; dome.receiveShadow = false;
  g.add(dome);

  // the land: the farm's own square, and bare land running on past the frame
  const far = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), mat(soilCol));
  far.rotation.x = -Math.PI / 2; far.position.y = .12; far.receiveShadow = true;
  g.add(far);
  const plot = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat(soilCol));
  plot.rotation.x = -Math.PI / 2; plot.position.y = .18; plot.receiveShadow = true;
  g.add(plot);

  // the light from the sky and the warm low sun from the far left
  const hemi = new THREE.HemisphereLight('#fff6e6', '#8a7a5a', 1.6);
  g.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.4);
  sun.position.set(-260, 320, 180);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const s = sun.shadow.camera; s.left = -420; s.right = 420; s.top = 420; s.bottom = -420; s.near = 50; s.far = 1200;
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; sun.shadow.radius = 4;
  const target = new THREE.Object3D(); g.add(target); sun.target = target;
  g.add(sun);

  g.userData = {
    dome, hemi, sun, mine: new Set([hemi, sun]), base: new Map(),
    sky: new THREE.Color(P.sky), haze: new THREE.Color(P.haze), warm: new THREE.Color(P.yard),
    tmp: new THREE.Color(), tmp2: new THREE.Color(),
    wp: new THREE.Vector3(), cp: new THREE.Vector3(),
    hazeStart: p.hazeStart != null ? p.hazeStart : 140,
  };
  return g;
}

function update(g, p, ch, x) {
  const u = g.userData;
  const l = Math.max(0, Math.min(1, ch.light || 0)), e = l * l * (3 - 2 * l);
  const h0 = Math.max(0, Math.min(1, ch.haze || 0)), h = h0 * h0 * (3 - 2 * h0);

  // the sky: warmed a touch by the haze, darkened to black with the light
  u.tmp.copy(u.sky).lerp(u.haze, .35 * h).multiplyScalar(e);
  u.dome.material.color.copy(u.tmp);

  // find the scene this setting stands in, and the camera looking at it
  let root = g; while (root.parent) root = root.parent;
  let cam = x && x.camera && x.camera.isCamera ? x.camera : null;
  if (!cam && root.isScene) for (const c of root.children) if (c.isCamera) { cam = c; break; }

  let foreign = false;
  if (root.isScene) {
    // the look's own lights, if the setup added them: fade them with ours, and let ours stand aside
    for (const c of root.children) {
      if (!c.isLight || u.mine.has(c)) continue;
      foreign = true;
      if (!u.base.has(c)) u.base.set(c, c.intensity);
      c.intensity = u.base.get(c) * e;
    }
    // the haze: begins hazeStart metres past the farm's far edge as the camera sees it, so the farm itself stays clear;
    // with haze it comes a little nearer and warmer
    if (root.fog && root.fog.isFog) {
      let d = 700;
      if (cam) { g.getWorldPosition(u.wp); cam.getWorldPosition(u.cp); d = u.wp.distanceTo(u.cp); }
      const near = d + 300 + u.hazeStart, farD = near + 900 + u.hazeStart * 2;
      root.fog.near = near - (300 + u.hazeStart) * .6 * h;
      root.fog.far = farD * (1 - .25 * h);
      u.tmp2.copy(u.haze).lerp(u.warm, .3 * h).multiplyScalar(e);
      root.fog.color.copy(u.tmp2);
    }
    if (root.background && root.background.isColor) root.background.copy(u.tmp);
  }
  u.hemi.visible = !foreign && e > .001; u.hemi.intensity = 1.6 * e;
  u.sun.visible = !foreign && e > .001; u.sun.intensity = 2.4 * e;
}
