// A key phrase on a paper strip with an ochre highlighter band behind it (sheet A2's "THE THREE GIANTS"): bold condensed
// capitals in ink, the band swept in behind them. Upright on a slim foot (params.lying for flat on the paper).
// params.text. Channels: on (the strip stands up, 0 → 1), band (the highlighter sweeps across, 0 → 1).
function build(p) {
  const text = DS.say(String(p.text || 'SOLD OUT THROUGH 2029')), px = Number(p.px) || 22, W = DS.textWidth(text, px, { face: 'numeral' }) + px * 1.6, H = px * 2.1;
  const o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'highlight'); o.add(stand);
  const draw = (c, cw, chh, s) => {
    const k = s?.k ?? 1, bh = px * 1.5, by = (chh - bh) / 2;
    c.save(); c.fillStyle = DS.color('highlighter'); c.globalAlpha = .92; c.beginPath();
    c.moveTo(px * .3, by + 2); c.lineTo(px * .3 + (cw - px * .6) * k, by); c.lineTo(px * .3 + (cw - px * .6) * k - 3, by + bh); c.lineTo(px * .4, by + bh - 2); c.closePath(); c.fill(); c.restore();
    DS.text(c, text, cw / 2, chh / 2, px, { face: 'numeral', col: 'ink', align: 'center', base: 'middle', track: .02 });
  };
  if (p.lying) { const m = DS.print(W, H, draw, { ppu: 8, state: { k: 0 } }); stand.add(m); o.userData.k = { stand, print: m, lying: true }; return o; }
  const foot = DS.box(W * .5, 2.4, 22, 'graphite.700', { bevel: .5 }); foot.position.z = -8; stand.add(foot);
  const card = new THREE.Group(); card.rotation.x = -.12; stand.add(card);
  const body = DS.box(W, H, 1.6, '#f4efe4', { bevel: .4 }); body.position.z = -.8; card.add(body);
  const face = DS.printFront(W - 2, H - 2, draw, { ppu: 8, state: { k: 0 } }); face.position.set(0, H / 2, .05); card.add(face);
  o.userData.k = { stand, print: face };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, on = DS.ease.out(DS.clamp01(ch.on ?? 1));
  k.stand.visible = on > .002; if (!k.lying) k.stand.scale.set(1, Math.max(.001, on), 1);
  DS.reprint(k.print, { k: Math.round(DS.clamp01(ch.band ?? 1) * 40) / 40 });
}
