// A charcoal clay block with a chip on top: the AI model now, the GPU workers later (the style frame's GPU WORKERS).
// Matte charcoal, the cube's soft bevel, the top lifted by the key; a light grey chip with bold pins on its top.
// params.w (mm). Channel busy (0 → 1): the chip's light lifts (working). The take writes its name in ink.
function build(p) {
  const S = Number(p.w) || 165;
  const body = DS.box(S, S, S, '#3c3c3f', { bevel: 'round' }); body.castShadow = true; body.receiveShadow = true;
  body.material = body.material.clone(); body.material.emissive = new THREE.Color('#4a4a4d'); body.material.emissiveIntensity = .3;
  const o = new THREE.Group(); o.add(DS.named(body, 'chipblock'));
  const chip = DS.box(S * .44, S * .07, S * .44, '#8a8a8c', { bevel: 'soft' }); chip.position.y = S; chip.castShadow = true;
  chip.material = chip.material.clone(); chip.material.emissive = new THREE.Color('#8a8a8c'); chip.material.emissiveIntensity = .2; o.add(DS.named(chip, 'chip'));
  const pins = DS.print(S * .8, S * .8, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = '#8f8f91'; c.lineWidth = 3.4; c.lineCap = 'round'; const a = w * .225, b = w * .775, n = 9;
    for (let i = 0; i < n; i++) { const t = a + (b - a) * (i + .5) / n; c.beginPath(); c.moveTo(t, a - 9); c.lineTo(t, a - 1); c.moveTo(t, b + 1); c.lineTo(t, b + 9); c.moveTo(a - 9, t); c.lineTo(a - 1, t); c.moveTo(b + 1, t); c.lineTo(b + 9, t); c.stroke(); }
  }, { ppu: 5, y: S + .2 });
  pins.renderOrder = 1; o.add(DS.named(pins, 'pins'));
  o.userData.k = { chip: chip.material };
  return o;
}
function update(o, p, ch) { o.userData.k.chip.emissiveIntensity = .2 + DS.clamp01(ch.busy ?? 0) * .9; }
