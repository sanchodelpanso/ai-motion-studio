// Varden Freight v2's fleet studio, tier 3 (showcases/logistics/PLAN-v2.md, phase 3; the creator's concepts-v2/3-fleet.png):
// a white precision-grid turntable far off the map (reached by a dissolve), lit from the camera's side, and on it the
// three rigs built in Blender (showcases/logistics/v2/blender/fleet.py): the reefer cut away, a container on its
// chassis, a car hauler. The cargo chips choose (kind): "All" lines the three up, a class brings its rig to the middle as
// the others slide off. A hovered callout lights its part (hl). In metres. D is written by showcases/logistics/v2/stage.ts.
// Anchors: each rig's callout points (reefer-gps, box-seal, car-deck, …), where that rig stands now.
const D = /*D*/{"at":[0,0,30000],"model":"models/fleet.glb","info":{"rigs":["reefer","box","car"],"units":"metres"}}/*/D*/;
const ASSETS = '/scenes/assets/varden-freight/';
// each rig's chip (1 containers, 2 chilled, 3 vehicles) and its place in the line-up (x, z, along the rig and across)
const RIG = { box: { k: 1, at: [-2.5, 8.5] }, reefer: { k: 2, at: [0, 0] }, car: { k: 3, at: [2.5, -8.5] } };

function build(p, x) {
  const g = new THREE.Group(), w = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors; g.add(w);
  if (!D.at) return g;
  w.position.set(D.at[0], D.at[1], D.at[2]);
  // the floor: a fine grid every metre, a heavier one every five, faint contours, its rim far beyond the picture
  w.add(plate(170, { cell: 1, contourScale: 22, fade: .45, base: '#E9EDF1', line: '#D3DAE1', contour: '#CBD3DB' }));
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .2 }));
  catcher.position.y = .01; catcher.receiveShadow = true; w.add(catcher);
  // the sun from the camera's side, high: the rigs' near sides lit, their shadows thrown behind them
  lightZone('fleet', D.at[0], D.at[2], 600, 205, 52);
  const S = g.userData.state = { rigs: {}, w, blobs: {} };
  const blobTex = __once('rig-blob', () => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const x2 = c.getContext('2d'), gr = x2.createRadialGradient(32, 128, 4, 32, 128, 128);
    gr.addColorStop(0, 'rgba(11,18,32,.34)'); gr.addColorStop(.55, 'rgba(11,18,32,.16)'); gr.addColorStop(1, 'rgba(11,18,32,0)');
    x2.setTransform(1, 0, 0, 1, 0, 0); x2.fillStyle = gr; x2.scale(.25, 1); x2.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  });
  for (const key of Object.keys(RIG)) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(26, 5.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false }));
    b.position.set(1.5, .02, 0); b.renderOrder = 1; S.blobs[key] = b;
  }
  const after = Promise.race([globalThis.__vfReady || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]);
  MODELS.track(after.then(() => new Promise(done => { const model = MODELS.load(ASSETS + D.model, m => {
    studio(m);
    for (const key of Object.keys(RIG)) {
      const r = m.getObjectByName('rig_' + key);
      if (!r) continue;
      S.rigs[key] = r; r.add(S.blobs[key]);
      // the parts its callouts light, their materials' own glow kept to put back
      r.userData.hl = {};
      r.traverse(o => { const mm = /_hl(\d)/.exec(o.name || ''); if (mm && o.isMesh) (r.userData.hl[mm[1]] ??= []).push(o); if (mm && !o.isMesh) o.traverse(c => { if (c.isMesh) (r.userData.hl[mm[1]] ??= []).push(c); }); });
    }
    done();
  }); w.add(model); })));
  return g;
}

function update(g, p, ch, x) {
  const S = g.userData.state;
  if (!S || !S.rigs.reefer) return;
  const k = Math.max(0, Math.min(3, (ch.kind ?? 0) * 3)), all = Math.max(0, 1 - k), hl = Math.round(ch.hl ?? 0), pulse = .82 + .18 * Math.sin((ch.clock ?? 0) * 140 * 2.4);
  const anchors = g.userData.anchors;
  for (const [key, info] of Object.entries(RIG)) {
    const r = S.rigs[key];
    if (!r) continue;
    // the line-up (All), the middle (its own chip), or slid off along its length (another chip)
    const mine = Math.max(0, 1 - Math.abs(k - info.k)), away = Math.max(0, 1 - all - mine), side = info.k === 1 ? -1 : 1;
    const s = all * .74 + mine + away;
    r.position.set(all * info.at[0] + away * (info.at[0] + side * 46), 0, all * info.at[1] + away * info.at[1]);
    r.scale.setScalar(s);
    r.visible = all + mine > .015;
    // its callout points where it stands now (this part's frame)
    r.children.forEach(o => { if (!o.isMesh && !o.children.length && o.name) anchors[o.name] = [D.at[0] + r.position.x + o.position.x * s, D.at[1] + o.position.y * s, D.at[2] + r.position.z + o.position.z * s]; });
    // the hovered callout's part glows amber; the outlined zone breathes
    for (const [n, list] of Object.entries(r.userData.hl ?? {})) for (const o of list) {
      const on = mine > .5 && Number(n) === hl;
      if (o.material.emissive) { o.material.emissive.set(on ? '#F59E0B' : '#000000'); o.material.emissiveIntensity = on ? .55 : 0; }
      if (on) o.layers.enable(GLOW); else o.layers.disable(GLOW);
    }
    r.traverse(o => { if (!o.userData.zone) return; o.userData.glowBase ??= o.material.color.clone(); o.material.color.copy(o.userData.glowBase).multiplyScalar(pulse); });
  }
}
