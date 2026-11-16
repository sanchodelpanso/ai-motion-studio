// An AI processor on its package, twice life size, on a low cream stand (ai-needs-memory, hbm): a dark substrate, a
// silver interposer, two large compute dies with the maker's logo between them (params.logo), and eight towers of HBM
// standing hard against the dies' long sides, four a side. Channels: feed (the towers glow coral as they feed the dies,
// 0 → 1, flickering from the clock), lift (the front-left tower rises out of its place, 0 → 1: the large tower beside
// takes the story on), pale.
function build(p) {
  const o = new THREE.Group(), g = DS.named(new THREE.Group(), 'ai-chip'); o.add(g);
  const stand = DS.rbox(300, 40, 250, 'plinth', { r: 6 }); g.add(stand);
  const top = new THREE.Group(); top.position.y = 40; g.add(top);
  const sub = DS.box(220, 4, 180, '#1d2a24', { bevel: .8 }); top.add(DS.named(sub, 'ai-substrate'));
  const balls = []; for (let i = 0; i < 26; i++) for (const z of [-84, 84]) balls.push([-104 + i * 8.3, 4, z, 3, .6, 3]);
  top.add(DS.boxes(balls, 'contact'));
  const inter = DS.box(176, 2, 132, 'alu', { bevel: .4 }); inter.position.y = 4; top.add(DS.named(inter, 'ai-interposer'));
  for (const s of [-1, 1]) { const die = DS.box(56, 3, 84, '#2b3036', { bevel: .5 }); die.position.set(s * 31, 6, 0); top.add(die); }
  const id = String(p.logo || 'nvidia-logo');
  const mark = DS.print(40, 70, (c, cw, cd) => { if (!DS.logo(c, id, 2, cd * .3, cw - 4, cd * .4, { tint: '#d6dbe0' })) DS.text(c, 'GPU', cw / 2, cd / 2, 8, { face: 'strong', col: '#d6dbe0', align: 'center', base: 'middle' }); }, { ppu: 16, state: { r: '' } });
  mark.position.set(0, 9.1, 0); top.add(mark);
  // the towers: a base die and twelve thin memory dies, cobalt-dark silicon, the top capped
  const towers = [];
  for (let k = 0; k < 8; k++) {
    const side = k < 4 ? -1 : 1, i = k % 4, t = DS.named(new THREE.Group(), `hbm-${k + 1}`);
    t.position.set(side * 72, 6, -48 + i * 32); top.add(t);
    const base = DS.box(22, 2.2, 26, '#262a30', { bevel: .3 }); t.add(base);
    const stackM = new THREE.MeshStandardMaterial({ color: '#2f3a52', roughness: .35, metalness: .4, emissive: DS.color('ai'), emissiveIntensity: 0 });
    for (let j = 0; j < 12; j++) { const d = new THREE.Mesh(DS.shared('hbmDie', () => new ADD.RoundedBoxGeometry(20, 1.05, 24, 1, .2).translate(0, .52, 0)), stackM); d.position.y = 2.3 + j * 1.15; d.castShadow = true; t.add(d); }
    towers.push({ t, stackM, base: t.position.clone() });
  }
  o.userData.k = { g, towers, mark, id };
  return o;
}
function update(o, p, ch, x) {
  const k = o.userData.k, feed = DS.clamp01(ch.feed ?? 0), lift = DS.clamp01(ch.lift ?? 0), t = x?.t ?? 0;
  DS.reprint(k.mark, { r: DS.ready(k.id) });
  k.towers.forEach((q, i) => {
    q.stackM.emissiveIntensity = feed * (.5 + .5 * Math.sin(t * 9 + i * 1.3)) * .9;
    if (i === 0) { q.t.position.y = q.base.y + DS.ease.inOut(lift) * 60; q.t.visible = lift < .98; }
  });
  DS.state(k.g, { pale: DS.clamp01(ch.pale ?? 0) });
}
