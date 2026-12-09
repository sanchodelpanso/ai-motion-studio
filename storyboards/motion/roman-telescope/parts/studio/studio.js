// The studio of a take: sets the look's live state every frame (LIVE: floor the grid and the shadows on it, cell the
// grid's major rule in mm, lift the vignette).
function build(p) { const g = new THREE.Group(); g.name = 'studio'; return g; }
function update(g, p, ch) {
  LIVE.floor = clamp01(ch.floor ?? 0);
  LIVE.cell = Math.max(1, ch.cell ?? U);
  LIVE.lift = clamp01(ch.lift ?? 1);
}
