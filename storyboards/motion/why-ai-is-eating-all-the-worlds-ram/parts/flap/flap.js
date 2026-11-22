// A flap card standing on the table (the memory video's clock card, with the system's split-flap tiles): a warm white
// card on its own foot, leaning back a little, a row of flap tiles across it, a line of capitals over them and a small
// line under them. params.readings: [{t: [tile, …], head, sub}, …] (or [[tile, …], …]); params.h the tiles' height (mm).
// Channel i picks a reading (between whole values the tiles flap over and the lines change halfway); channel on stands
// it up (0 lying flat → 1 standing). A reading's mark (true: the ochre highlighter; or a colour name) prints its small
// line bigger, bold, on a highlighter band: RECORD, SOLD OUT. params.hs scales the head and the marked line (1).
const LEAN = .2;
function readOf(r) { return Array.isArray(r) ? { t: r.map(String), head: '', sub: '' } : { t: [].concat(r.t ?? r.tiles ?? '').map(String), head: String(r.head ?? ''), sub: String(r.sub ?? ''), mark: r.mark ? (r.mark === true ? 'highlighter' : String(r.mark)) : '' }; }
function build(p) {
  const R = (Array.isArray(p.readings) && p.readings.length ? p.readings : [['0']]).map(readOf), h = Number(p.h) || 22, hs = Number(p.hs) || 1;
  const hasHead = R.some(r => r.head), hasSub = R.some(r => r.sub), hasMark = R.some(r => r.mark);
  const flaps = DS.flaps({ readings: R.map(r => r.t), h, face: 'numeral', size: .62 });
  const fw = flaps.userData.ds.w, pad = h * .32, HEAD = hasHead ? h * .5 * hs : 0, SUB = hasSub ? (hasMark ? h * .56 * hs : h * .42) : 0;
  const W = Math.max(fw + 2 * pad, hasHead ? DS.textWidth(R.reduce((a, r) => r.head.length > a.length ? r.head : a, ''), h * .28 * hs, { face: 'strong', track: .06 }) + 2 * pad : 0), H = h + 2 * pad + HEAD + SUB;
  const o = new THREE.Group(), stand = DS.named(new THREE.Group(), 'flap-card'); o.add(stand);
  const foot = DS.box(W, 1.6, h * 1.1, 'card', { bevel: .4 }); foot.position.z = -h * .55; stand.add(foot);
  const card = new THREE.Group(); card.rotation.x = -LEAN; stand.add(card);
  const body = DS.box(W, H, 2, 'card', { bevel: .6 }); body.position.z = -1; card.add(DS.named(body, 'flap-card-body'));
  flaps.position.set(0, pad + SUB, .1); card.add(flaps);
  const lines = DS.printFront(W - 4, H - 4, (c, cw, chh, s) => {
    if (s.h) DS.text(c, s.h, cw / 2, pad * .55 + HEAD * .5, h * .28 * hs, { face: 'strong', col: 'ink', align: 'center', base: 'middle', track: .06 });
    if (s.s && s.m) {
      const px = h * .3 * hs, y = chh - pad * .55 - SUB * .45, tw = DS.textWidth(s.s, px, { face: 'strong', track: .08 });
      c.save(); c.fillStyle = DS.color(s.m); c.globalAlpha = .92; c.beginPath();
      c.moveTo(cw / 2 - tw / 2 - px * .45, y - px * .62); c.lineTo(cw / 2 + tw / 2 + px * .5, y - px * .7); c.lineTo(cw / 2 + tw / 2 + px * .4, y + px * .62); c.lineTo(cw / 2 - tw / 2 - px * .5, y + px * .68); c.closePath(); c.fill(); c.restore();
      DS.text(c, s.s, cw / 2, y, px, { face: 'strong', col: 'ink', align: 'center', base: 'middle', track: .08 });
    } else if (s.s) DS.text(c, s.s, cw / 2, chh - pad * .55 - SUB * .45, h * .22, { face: 'label', col: 'inkSoft', align: 'center', base: 'middle', track: .06 });
  }, { ppu: Math.max(6, 240 / W), state: { h: R[0].head, s: R[0].sub, m: R[0].mark } });
  lines.position.set(0, H / 2, .05); card.add(DS.named(lines, 'flap-card-lines'));
  o.userData.k = { stand, card, flaps, lines, R };
  return o;
}
function update(o, p, ch) {
  const k = o.userData.k, n = k.R.length, i = Math.max(0, Math.min(n - 1, ch.i ?? 0)), lo = Math.floor(i), f = i - lo, on = DS.ease.out(DS.clamp01(ch.on ?? 1));
  DS.flapsSet(k.flaps, i);
  const r = k.R[f < .5 ? lo : Math.min(n - 1, lo + 1)];
  DS.reprint(k.lines, { h: r.head, s: r.sub, m: r.mark });
  k.stand.visible = on > .002;
  k.card.rotation.x = -LEAN - (1 - on) * (Math.PI / 2 - LEAN);
}
