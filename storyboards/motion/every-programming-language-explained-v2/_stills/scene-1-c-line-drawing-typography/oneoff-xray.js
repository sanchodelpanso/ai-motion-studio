function build() { return new THREE.Group(); }
function update(g, p, ch) { __fx.xray = Math.max(__fx.xray || 0, ch.k || 0); }