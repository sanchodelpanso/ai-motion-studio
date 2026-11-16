// The 1980s makers' memory chips in a row (the-same-chip), each with its maker's logo printed on it (params.logos, asset
// ids; the first is Intel's), and in front of each a slim brass post with a small paper price tag, its height the
// price (there are no figures: the board rules out invented 1980s prices). A thin ink line across the posts is what a
// chip costs to make (COST TO MAKE). params.gap between chips (mm). Channels: n chips in the row (they slide in from the
// right one after another), drop (all the tags step down together, 0 → 1 in steps), cost (the line drawn, 0 → 1), sink
// (the first tag sinks through the line and turns coral, 0 → 1).
const POST = 116, TOP = 110, STEP = 5;
function build(p) {
  const logos = Array.isArray(p.logos) && p.logos.length ? p.logos.map(String) : ['intel-1968-logo', 'nec-logo', 'hitachi-logo', 'toshiba-logo', 'fujitsu-logo'];
  const gap = Number(p.gap) || 110, o = new THREE.Group(), items = [];
  logos.forEach((id, i) => {
    const it = DS.named(new THREE.Group(), `row-chip-${i + 1}`); it.position.x = i * gap; o.add(it);
    const chip = new THREE.Group(); it.add(chip);
    const L = 62, W = 20, H = 8, lift = 5;
    const body = DS.box(L, H, W, '#1d1c1e', { bevel: 1.1 }); body.position.y = lift; chip.add(body);
    const legs = []; for (let j = 0; j < 9; j++) for (const s of [1, -1]) legs.push([-27 + j * 6.75, 0, s * (W / 2 + 1.2), 2, lift + 1, 1.2]);
    chip.add(DS.boxes(legs, 'solder'));
    const top = DS.print(L * .8, W * .7, (c, cw, cd) => { DS.logo(c, id, cw * .05, cd * .1, cw * .9, cd * .8, { tint: '#f1ebe0' }); }, { ppu: 24, state: { r: '' } });
    top.position.y = lift + H + .04; chip.add(top);
    // the price post in front, its tag sliding down it
    const post = DS.cyl(1.4, POST, 'contact'); post.position.z = 46; it.add(post);
    const foot = DS.cyl(9, 2.4, 'gold.700'); foot.position.z = 46; it.add(foot);
    const tag = new THREE.Group(); tag.position.set(0, TOP, 46); it.add(tag);
    // (2026-11-16) a small luggage tag like the kit's: hung below its hook, a coral eyelet by the post, the $ in its middle
    const tb = DS.box(46, 28, 1.4, 'tagPaper', { bevel: .4 }); tb.position.set(25, -28, 0); tag.add(tb);
    const eye = new THREE.Mesh(new THREE.TorusGeometry(2.4, .7, 8, 20), DS.mat('coral.500', { material: 'satin' })); eye.position.set(7, -14, .9); tag.add(eye);
    const face = DS.printFront(36, 24, (c, cw, chh, s) => DS.text(c, '$', cw / 2, chh / 2, chh * .62, { face: 'numeral', col: s?.coral ? '#ffffff' : 'ink', align: 'center', base: 'middle' }), { ppu: 16, state: { coral: false } });
    face.position.set(28, -14, .8); tag.add(face);
    items.push({ it, chip, top, tag, tb, face, id });
  });
  // the cost line, across all the posts at the height the prices fall to
  // (just under the other tags once they have stepped down: only Intel's goes through it)
  const W = (logos.length - 1) * gap + 80, COST = TOP - STEP * 8 - 28 - 3;
  const line = new THREE.Mesh(new THREE.BoxGeometry(1, .8, .8), DS.mat('ink')); line.position.set(-40, COST, 46); o.add(DS.named(line, 'cost-line'));
  const lab = DS.printFront(70, 10, (c, cw, chh) => DS.text(c, 'COST TO MAKE', 0, chh * .7, chh * .5, { face: 'strong', col: 'ink', track: .08 }), { ppu: 16 });
  lab.position.set(-40 + W + 40, COST + 2, 46); o.add(lab);
  o.userData.k = { items, line, lab, W, COST, gap };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = ch.n ?? k.items.length, drop = DS.clamp01(ch.drop ?? 0), sink = DS.clamp01(ch.sink ?? 0), cost = DS.clamp01(ch.cost ?? 0);
  k.items.forEach((q, i) => {
    DS.reprint(q.top, { r: DS.ready(q.id) });
    const f = DS.clamp01(n - i), e = DS.ease.out(f);
    q.it.visible = f > .001; q.it.position.x = i * k.gap + (1 - e) * 260;
    // the tags step down together (8 steps), the first then sinks on through the cost line
    const steps = Math.floor(drop * 8 + 1e-6) + DS.ease.inOut((drop * 8) % 1);
    let y = TOP - STEP * Math.min(8, steps);
    if (i === 0) y -= sink * 36;
    q.tag.position.y = y;
    const coral = i === 0 && sink > .45;
    q.tb.material = DS.mat(coral ? 'loss' : 'tagPaper', { material: 'ceramic' });
    DS.reprint(q.face, { coral });
  });
  k.line.visible = cost > .002; k.line.scale.x = Math.max(.001, k.W * cost); k.line.position.x = -40 + k.W * cost / 2;
  k.lab.visible = cost > .95;
}
