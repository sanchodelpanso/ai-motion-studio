// The x-ray: as k goes 0 → 1 the frame becomes thin white lines on black (parts marked solid stay solid)
function build() { return new THREE.Group(); }
function update(g, p, ch) { __fx.xray = Math.max(__fx.xray || 0, ch.k || 0); }
