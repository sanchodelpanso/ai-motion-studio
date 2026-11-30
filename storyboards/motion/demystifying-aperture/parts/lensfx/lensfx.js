// The camera's optics over the whole picture (the look's FX), when the picture is a photo taken through the lens: it
// draws nothing of its own. aperture 0 → 1 is f/1.4 → f/22, the same f-stop the lens shows (the learner's knob drives
// both). photo 0 → 1: how much the picture is a photo through the lens (0 in the views of the lens itself, eased in as
// the camera takes the lens's place). focus: mm from the camera to what is sharp. light 0 → 1: how much the brightness
// follows the stops (1 where the camera's other settings are locked, as in the light step; 0 where it corrects them).
// Blur follows the opening's diameter (1.4 / N), as a lens's circles of confusion do: f/1.4 the most, f/5.6 a quarter of
// it, f/22 a sixteenth (the look draws circles under a pixel and a half sharp, so what is far from the focus is crisp
// there and only just soft at f/16). Exposure follows the f-stop either
// side of f/5.6 (the light meter's 0 EV), half a stop of picture per stop: the meter says the physics (±4 EV at the
// ends), the picture stays readable at both (a full stop each would leave f/1.4 white and f/22 black).
const PICTURE_STOP = .5;
function build() { const g = new THREE.Group(); g.userData.noShadow = true; return g; }
function update(g, p, ch) {
  const s = Math.max(0, Math.min(8, (ch.aperture ?? 0) * 8)), N = 1.4 * Math.pow(2, s / 2), photo = Math.max(0, Math.min(1, ch.photo ?? 0));
  FX.on = photo > .01;
  FX.blur = photo * 1.4 / N;
  FX.focus = Math.max(0, ch.focus ?? 0);
  FX.exposure = Math.pow(2, (4 - s) * PICTURE_STOP * Math.max(0, Math.min(1, ch.light ?? 0)) * photo);
  // the bokeh's shape, the iris's: round wide open (the blades pulled back), the blades' nine-sided hole from f/2.8 on,
  // turned as the blades turn when they close
  FX.round = Math.max(0, Math.min(1, 1 - s / 2)) * .9;
  FX.blades = s * 2.2 * Math.PI / 180 + Math.PI / 18;
  // a camera's aids over the photo: zebra stripes on what is clipped, the slice in focus tinted; and the hour (dusk)
  FX.zebra = Math.max(0, Math.min(1, ch.zebra ?? 0)) * photo;
  FX.plane = Math.max(0, Math.min(1, ch.plane ?? 0)) * photo;
  FX.dusk = Math.max(0, Math.min(1, ch.dusk ?? 0)) * photo;
}
