// The ground under everything: graph paper (the bench) or the charcoal grid (the machine). dark turns the lights off;
// the paper on it never moves when it does (scripts/zip/look.tail.js, zpLights).
function build(p, x) { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(o, p, ch, x) { zpLights(ch.dark === undefined ? 0 : ch.dark); if (typeof zmMat === 'function') zmMat(ch.mat || 0); }
