// Big figures lying on the paper (sheet A4's "369%"): bold condensed figures in ink (params.col), params.size mm tall,
// with an optional small line under them (params.sub). Channel on: they print themselves, left to right, 0 → 1.
function build(p) {
  const text = DS.say(String(p.text || '3 : 1')), size = Number(p.size) || 90, sub = p.sub ? String(p.sub) : '';
  const w = DS.textWidth(text, size, { face: 'numeral' }) + size * .4, h = size * (sub ? 1.75 : 1.35), o = new THREE.Group();
  const print = DS.print(w, h, (c, cw, chh, s) => {
    const k = s?.k ?? 1; c.save(); c.beginPath(); c.rect(0, 0, cw * k, chh); c.clip();
    DS.text(c, text, size * .2, size * 1.12, size, { face: 'numeral', col: p.col || 'ink' });
    if (sub) DS.text(c, sub, size * .22, size * 1.6, size * .22, { face: 'strong', col: p.col || 'ink', track: .1 });
    c.restore();
  }, { ppu: Math.max(3, 600 / w), state: { k: 0 } });
  o.add(DS.named(print, 'numerals'));
  o.userData.k = { print };
  return o;
}
function update(o, p, ch) { DS.reprint(o.userData.k.print, { k: Math.round(DS.clamp01(ch.on ?? 1) * 60) / 60 }); }
