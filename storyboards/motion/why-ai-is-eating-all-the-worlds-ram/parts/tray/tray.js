// A tray (the video's unit of memory production): a square cobalt plate (340 mm) with a round recess, a wafer in it
// (sheet A3's trays, in cobalt). Channels: chips (its wafer blank → patterned, 0 → 1), coral (it turns coral: it goes to
// AI, 0 → 1, the colour turning, never switching), ghost (see-through: a tray forecast, not yet baked, 0 → 1).
// params.empty: a tray with no wafer on it.
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'tray'); o.add(g);
  const plateM = DS.mat('memory').clone(); plateM.userData = { owner: 'tray' };
  const plate = new THREE.Mesh(RAM.trayGeo(), plateM); plate.castShadow = plate.receiveShadow = true; g.add(DS.named(plate, 'tray-plate'));
  const floor = DS.cyl(156, 1, 'graphite.800', { seg: 64 }); floor.position.y = 1; g.add(floor);
  const blank = RAM.wafer(false), chips = RAM.wafer(true); blank.position.y = 2; chips.position.y = 2; g.add(DS.named(blank, 'tray-wafer'), DS.named(chips, 'tray-wafer-chips'));
  if (p.empty) { blank.visible = chips.visible = false; }
  o.userData.k = { g, plateM, blank, chips, cobalt: new THREE.Color(DS.color('memory')), coral: new THREE.Color(DS.color('ai')) };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, c = DS.clamp01(ch.chips ?? 1), coral = DS.clamp01(ch.coral ?? 0), ghost = DS.clamp01(ch.ghost ?? 0);
  k.chips.visible = !p.empty && c >= .5; k.blank.visible = !p.empty && c < .5;
  k.plateM.color.copy(k.cobalt).lerp(k.coral, DS.ease.inOut(coral));
  k.plateM.emissive?.copy(k.coral); if ('emissiveIntensity' in k.plateM) k.plateM.emissiveIntensity = Math.sin(Math.PI * coral) * .35;
  const op = 1 - ghost * .7; k.plateM.transparent = op < .999; k.plateM.opacity = op; k.plateM.depthWrite = op > .999;
}
