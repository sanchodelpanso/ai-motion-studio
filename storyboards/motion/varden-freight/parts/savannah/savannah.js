// Varden Freight v2's Savannah port hub (SAV-02), tier 3 (showcases/logistics/PLAN-v2.md, phase 6): the Charlotte part's way
// (charlotte.js) for the port: built and lit in Blender (showcases/logistics/v2/blender/savannah.py), its yard, quay
// and river drawn with their baked light map, its cranes, ship, stacks and rigs with the light baked at their corners.
// It stands on the map at Savannah at toy scale (1 m = 0.1 km, x100),
// on a white plate with a fine grid and faint contours; both appear as the camera comes down to it: the plate fades in, the site rises
// out of it. D (where, how high, the bake's numbers) is written by showcases/logistics/v2/stage.ts.
// Anchors: cranes, gate, yard, rail.
const D = /*D*/{"at":[-457,542.1],"y":3.8,"scale":0.1,"model":"models/savannah.glb","light":"models/savannah_light.jpg","info":{"light":{"file":"savannah_light.jpg","intensity":5.71904,"scale":1.82043},"vertex":{"scale":1.82043}}}/*/D*/;
const ASSETS = '/scenes/assets/varden-freight/';

function build(p, x) {
  // (the part's own group is placed by its instance, at the origin: Charlotte's place is set one level in)
  const g = new THREE.Group(), w = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors; g.add(w);
  w.position.set(D.at[0], D.y, D.at[1]);
  // the plate: in as the camera comes below ~900 km, whole under ~260
  const pl = plate(120, { cell: 2, contourScale: 16, fade: .55 });
  w.add(tier(pl, 'near', 260, 900, 'fade'));
  // the site, rising out of the plate as the camera comes down
  const site = new THREE.Group();
  // (the site's slab runs 1.6 m below its yard: its foot on the plate)
  site.scale.setScalar(D.scale); site.position.y = 1.6 * D.scale;
  w.add(tier(site, 'near', 420, 1100, 'grow'));
  // (loaded once the map's terrain has landed, so the map comes first on a slow line)
  const after = Promise.race([globalThis.__vfReady || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]);
  const holder = new THREE.Group(); site.add(holder);
  MODELS.track(after.then(() => new Promise(done => {
    const light = MODELS.texture(ASSETS + D.light);
    holder.add(MODELS.load(ASSETS + D.model, m => {
      // the river (its navy slab, found before the bake's grade recolours it)
      const rivers = []; m.traverse(o => { if (o.isMesh && o.geometry.attributes.uv1 && o.material?.color && o.material.color.r + o.material.color.g + o.material.color.b < .25) rivers.push(o); });
      MODELS.track(light.then(t => { diorama(m, D.info, t, { gain: .9, tint: [1, .975, .925], floor: .3, contrast: 1.3, pivot: 1.0, lightFloor: .62 });
      // the river: water, not a navy slab (lighter along the quay, fading at its far edges into the plate)
      let yard = null; m.traverse(o => { if (o.isMesh && /_lm_1$/.test(o.name)) yard = o; });
      rivers.forEach(o => {
        o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
        let quay = 'z1';
        if (yard) { yard.geometry.computeBoundingBox(); const c = yard.geometry.boundingBox.getCenter(new THREE.Vector3()), wc = b.getCenter(new THREE.Vector3()), dx = c.x - wc.x, dz = c.z - wc.z;
          quay = Math.abs(dx) / (b.max.x - b.min.x) > Math.abs(dz) / (b.max.z - b.min.z) ? (dx > 0 ? 'x1' : 'x0') : (dz > 0 ? 'z1' : 'z0'); }
        o.material = water([b.min.x, b.max.x, b.min.z, b.max.z], quay); o.renderOrder = 1;
        // up to just under the quay's top: its baked side wall (striped, never meant to be seen) goes under the water
        o.geometry.translate(0, -b.max.y - .06, 0);
      }); }).finally(done));
      // the hotspots' points, from the model's empties (metres, y up) to this group's frame
      m.traverse(o => { if (!o.isMesh && !o.children.length && o.name && o !== m) anchors[o.name] = [D.at[0] + o.position.x * D.scale, D.y + site.position.y + o.position.y * D.scale, D.at[1] + o.position.z * D.scale]; });
    }));
  })));
  return g;
}

function update(g, p, ch, x) {}
