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
  const light = MODELS.texture(ASSETS + D.light);
  const model = MODELS.load(ASSETS + D.model, m => {
    MODELS.track(light.then(t => { diorama(m, D.info, t, { gain: .9, tint: [1, .975, .925] }); }));
    // the hotspots' points, from the model's empties (metres, y up) to this group's frame
    m.traverse(o => { if (!o.isMesh && !o.children.length && o.name && o !== m) anchors[o.name] = [D.at[0] + o.position.x * D.scale, D.y + site.position.y + o.position.y * D.scale, D.at[1] + o.position.z * D.scale]; });
  });
  site.add(model);
  return g;
}

function update(g, p, ch, x) {}
