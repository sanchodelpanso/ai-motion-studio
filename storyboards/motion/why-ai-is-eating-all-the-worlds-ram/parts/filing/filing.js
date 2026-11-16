// A stock-market filing lying on the table (the-filing): two printed pages, the cover (the company's logo, params.logo,
// and FORM S-1) on top of a RISK FACTORS page whose text is drawn as grey lines, the only words in it legible being the
// three names it picks out (params.names). Channels: turn (the cover turns over to the left, 0 → 1), mark (a margin line
// and the underlines under the names draw themselves, 0 → 1).
const PW = 216, PD = 280;
function build(p) {
  const id = String(p.logo || 'anthropic-logo'), names = Array.isArray(p.names) && p.names.length ? p.names.map(String) : ['SK hynix', 'Samsung', 'Micron'];
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'filing'); o.add(g);
  const page = (draw, state) => DS.sheet(PW, PD, draw, { ppu: 7, color: '#f6f2ea', curl: 1.5, seed: 7, state });
  const risk = page((c, cw, cd, s) => {
    const k = s?.m ?? 0;
    DS.text(c, 'RISK FACTORS', 22, 34, 9, { face: 'strong', col: 'ink', track: .08 });
    c.fillStyle = 'rgba(60,52,44,.32)';
    const spots = { 9: 0, 11: 1, 13: 2 };
    for (let i = 0; i < 26; i++) {
      const y = 52 + i * 8.2, w = cw - 44 - (i % 5 === 4 ? 60 : 0);
      if (spots[i] !== undefined) {
        const nm = names[spots[i]], x0 = 22 + (i * 37) % 70, tw = DS.textWidth(nm, 5.6, { face: 'strong' });
        c.fillRect(22, y - 2, x0 - 26, 2.4); c.fillRect(x0 + tw + 4, y - 2, w - (x0 - 22) - tw - 4, 2.4);
        DS.text(c, nm, x0, y + .6, 5.6, { face: 'strong', col: 'ink' });
        const u = Math.max(0, Math.min(1, k * 3 - spots[i])); if (u > 0) { c.save(); c.fillStyle = DS.color('ai'); c.fillRect(x0 - 1, y + 2.4, (tw + 2) * u, 1.3); c.restore(); }
        c.fillStyle = 'rgba(60,52,44,.32)';
      } else c.fillRect(22, y - 2, w, 2.4);
    }
    if (k > 0) { c.fillStyle = DS.color('ai'); c.fillRect(12, 116, 1.6, 140 * Math.min(1, k * 1.6)); }
  }, { m: 0 });
  g.add(risk);
  const coverPivot = new THREE.Group(); coverPivot.position.set(-PW / 2, 1.2, 0); g.add(coverPivot);
  const cover = page((c, cw, cd, s) => {
    if (!DS.logo(c, id, cw * .18, 40, cw * .64, 40)) DS.text(c, 'ANTHROPIC', cw / 2, 60, 12, { face: 'strong', col: 'ink', align: 'center', base: 'middle' });
    DS.text(c, 'FORM S-1', cw / 2, 120, 14, { face: 'numeral', col: 'ink', align: 'center', base: 'middle' });
    DS.text(c, 'REGISTRATION STATEMENT', cw / 2, 140, 6, { face: 'strong', col: 'inkSoft', align: 'center', base: 'middle', track: .1 });
    c.fillStyle = 'rgba(60,52,44,.25)'; for (let i = 0; i < 8; i++) c.fillRect(40, 168 + i * 8, cw - 80, 2);
  }, { r: '' });
  cover.position.set(PW / 2, 0, 0); coverPivot.add(cover);
  o.userData.k = { risk: risk.userData.print, cover: cover.userData.print, coverPivot, id };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, turn = DS.ease.inOut(DS.clamp01(ch.turn ?? 0));
  DS.reprint(k.cover, { r: DS.ready(k.id) });
  DS.reprint(k.risk, { m: Math.round(DS.clamp01(ch.mark ?? 0) * 100) / 100 });
  k.coverPivot.rotation.set(0, 0, turn * Math.PI * .98);
  k.coverPivot.position.y = 1.2 + Math.sin(Math.PI * turn) * 4;
}
