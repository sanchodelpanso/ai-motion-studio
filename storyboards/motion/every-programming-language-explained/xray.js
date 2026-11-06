// The x-ray (no object of its own): its channel k (0 → 1) turns the whole frame into its drawing: every face fades
// toward the ground's dark and every edge draws as a thin light line, the hidden ones dimmer; the signal stays lit and
// parts marked solid (an object's userData.solid) stay solid inside the lines. Key k up as the camera starts its dive
// into a part, and down again once the next level is reached. Place one per scene that dives; it draws nothing itself.
function build() { return new THREE.Group(); }
function update(g, p, ch) { __fx.xray = Math.max(__fx.xray || 0, ch.k || 0); }
