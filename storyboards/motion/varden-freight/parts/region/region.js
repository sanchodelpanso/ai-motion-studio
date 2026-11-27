// Varden Freight v2's region round New York harbour, tier 2 (showcases/logistics/PLAN-v2.md, phase 4; the creator's
// concepts-v2/4-offices.png): toy-scale pieces built in Blender (showcases/logistics/v2/blender/region.py) stood on the
// map where they are: glass towers over Manhattan, Varden's HQ and control tower at Newark, warehouses toward Elizabeth
// and Edison, cranes at Port Newark, container ships off Sandy Hook. They rise out of the map as the camera comes down
// to the region, and are gone from the whole coast's view. D (each piece's place, turn and sizes) is written by
// showcases/logistics/v2/stage.ts. Anchors: hq (over the control tower), boston, baltimore (the offices' pins).
const D = /*D*/{"model":"models/region.glb","items":[{"piece":"tower_a","at":[184,-430.8],"s":[0.5,0.3],"turn":0.4},{"piece":"tower_b","at":[204.5,-425.2],"s":[0.45,0.25],"turn":0.4},{"piece":"tower_c","at":[193.8,-445.3],"s":[0.42,0.21],"turn":0.4},{"piece":"hq","at":[146.7,-439.7],"s":[0.42,0.42],"turn":0.4},{"piece":"warehouse","at":[151.1,-400.8],"s":[0.28,0.28],"turn":0.4},{"piece":"warehouse","at":[135.1,-384.1],"s":[0.24,0.24],"turn":0.2},{"piece":"shed","at":[151.1,-431.9],"s":[0.26,0.26],"turn":0.4},{"piece":"shed","at":[119.1,-400.8],"s":[0.24,0.24],"turn":0.1},{"piece":"shed","at":[122.7,-369.6],"s":[0.22,0.22],"turn":0.3},{"piece":"crane","at":[167.1,-408],"s":[0.3,0.3],"turn":-1.2},{"piece":"crane","at":[165.4,-404.6],"s":[0.3,0.3],"turn":-1.2},{"piece":"ship","at":[195.6,-384.1],"s":[0.13,0.13],"turn":0.9,"sea":true},{"piece":"ship","at":[226.7,-361.8],"s":[0.13,0.13],"turn":0.5,"sea":true},{"piece":"tower_c","at":[435.6,-597.8],"s":[0.3,0.13],"turn":0.3},{"piece":"warehouse","at":[430.3,-593.3],"s":[0.2,0.2],"turn":0.3},{"piece":"tower_c","at":[-58.7,-256],"s":[0.3,0.12],"turn":0.2},{"piece":"warehouse","at":[-51.6,-250.5],"s":[0.2,0.2],"turn":0.5}],"hqTop":42,"anchors":{"hq":[146.7,30,-439.7],"boston":[435.6,4,-597.8],"baltimore":[-58.7,4,-256]},"tops":{"boston":11.700000000000001,"baltimore":10.8}}/*/D*/;
const ASSETS = '/scenes/assets/varden-freight/';

function build(p, x) {
  // (shown by its channel, the Offices views only; grown by the camera's distance one level in)
  const g = new THREE.Group(), v = new THREE.Group(), w = new THREE.Group(), anchors = {};
  g.userData.anchors = anchors; g.add(v); v.add(w);
  if (!D.items) return g;
  tier(w, 'near', 2500, 3200, 'grow');
  const S = g.userData.state = { placed: [], grounded: false, v };
  for (const [name, a] of Object.entries(D.anchors)) anchors[name] = [a[0], a[1], a[2]];
  const after = Promise.race([globalThis.__vfReady || Promise.resolve(), new Promise(r => setTimeout(r, 6000))]);
  MODELS.track(after.then(() => new Promise(done => { const model = MODELS.load(ASSETS + D.model, m => {
    studio(m);
    for (const it of D.items) {
      const src = m.getObjectByName(it.piece);
      if (!src) continue;
      const o = src.clone(true);
      o.position.set(it.at[0], it.sea ? 0 : 3, it.at[1]); o.rotation.y = it.turn ?? 0;
      o.scale.set(it.s[0], it.s[1], it.s[0]);
      w.add(o); S.placed.push({ o, it });
    }
    done();
  }); model.visible = false; w.add(model); })));
  return g;
}

function update(g, p, ch, x) {
  const S = g.userData.state, surf = globalThis.__vfSurf;
  if (S) S.v.visible = (ch.show ?? 1) > .5;
  if (!S || S.grounded || !surf || !S.placed.length) return;
  // stood on the land once the map's relief has loaded (a little sunk, so no edge shows under them)
  for (const { o, it } of S.placed) if (!it.sea) o.position.y = surf(it.at[0], it.at[1]) - .15;
  const hq = S.placed.find(q => q.it.piece === 'hq');
  if (hq) g.userData.anchors.hq = [hq.it.at[0], hq.o.position.y + D.hqTop, hq.it.at[1]];
  // the offices' pins over their buildings' roofs
  for (const k of ['boston', 'baltimore']) { const a = g.userData.anchors[k]; a[1] = surf(a[0], a[2]) + (D.tops?.[k] ?? 0); }
  S.grounded = true;
}
