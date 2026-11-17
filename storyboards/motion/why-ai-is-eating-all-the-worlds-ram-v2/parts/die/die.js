// One memory chip lifted off the wafer (chapter 2): a small dark die with its array block and bright pads, as the
// wafer's dies are printed, in 3D so it can fly. params.w, params.d (mm).
function build(p) {
  const W = Number(p.w) || 12.4, D = Number(p.d) || 14;
  const o = new THREE.Group(), chip = DS.chip(W, D, 1.1, { pins: 'none' }); o.add(DS.named(chip, 'die'));
  chip.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
  return o;
}
function update() {}
