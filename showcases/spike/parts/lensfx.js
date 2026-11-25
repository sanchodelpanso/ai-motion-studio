// The camera's optics over the whole picture (the look's FX), from the same f-stop the lens shows: nothing to see of
// its own. aperture 0 → 1 is f/1.4 → f/22, as the lens's channel. Blur follows the opening's diameter (1.4 / N),
// reaching nothing at f/16 and past it, so f/16 and f/22 are sharp; exposure doubles for each stop wider than f/8 and
// halves for each narrower one, softened by `light` (1: a real stop of light per stop; 0: brightness never changes).
// Params: focus (mm from the camera; 0: what the camera looks at), light (how much brightness follows the stops).
function build() { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(g, p, ch) {
  const s = Math.max(0, Math.min(8, (ch.aperture ?? 0) * 8)), N = 1.4 * Math.pow(2, s / 2);
  FX.on = true;
  FX.blur = Math.max(0, 1.4 / N - 1.4 / 16) / (1 - 1.4 / 16);
  FX.focus = typeof p.focus === 'number' ? p.focus : 0;
  FX.exposure = Math.pow(2, (5 - s) * (typeof p.light === 'number' ? p.light : .45));
}
