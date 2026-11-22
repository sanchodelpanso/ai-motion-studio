// A label in the sheets' ink style (sheets A3, B1, B3): words in condensed bold capitals in ink and a hand-drawn curved
// arrow to the point they name; no box. Flat to the screen and the same size in every frame, swinging very slowly round
// its line's end (the design system's tag, style 'ink'). params.text, params.sub (a smaller line), params.to [x, y, z]
// the point from the label's place, params.px the capitals' height in frame px, params.logo (asset id) before the words,
// params.box true for the boxed tag instead, params.subCol the smaller line's colour (a role: ink for the sheets' B3 tag).
// Channel on 0 → 1 (the words fade in, then the line draws out); grey quiets it.
// (2026-11-16, review comment 11) the ink style's words are the sheets' strong face (condensed bold capitals), its
// smaller line in the same face a size down: the label redraws the tag's face itself, the tag's arrow unchanged.
function inkFace(c, cw, cd, q, grey) {
  const BH = cd * .8, TS = BH * .42, PAD = BH * .3, even = !!q.even;
  const word = String(q.text ?? '').toUpperCase(), sub = q.sub ? String(q.sub).toUpperCase() : '';
  // (2026-11-16, the creator's chapter 1 sheet) params.even: two lines of one size in the label face, both in ink
  const H2 = sub ? Math.min(cd - 1, BH * 1.18) : BH, o = { face: even ? 'label' : 'strong' };
  let T1 = sub ? TS * (even ? .66 : .8) : TS, T2 = even ? T1 : TS * .56;
  // the strong face fitted to the canvas the tag sized for its words
  const room = cw - 2 * PAD - 2;
  const wide = () => Math.max(word ? DS.textWidth(word, T1, o) : 0, sub ? DS.textWidth(sub, T2, o) : 0);
  for (let i = 0; i < 40 && wide() > room; i++) { T1 *= .97; T2 *= .97; }
  const tw = wide(), bw = Math.min(cw - 1, Math.max(H2, tw + 2 * PAD)), x0 = (cw - bw) / 2, y0 = (cd - H2) / 2, x = x0 + (bw - tw) / 2;
  c.save(); c.shadowColor = 'rgba(244,236,220,.9)'; c.shadowBlur = BH * .35; c.restore();
  const col = grey ? 'inkFaint' : 'ink';
  if (word) DS.text(c, word, x, sub ? y0 + H2 * (even ? .34 : .36) : cd / 2, T1, { face: o.face, col, base: 'middle' });
  if (sub) DS.text(c, sub, x, y0 + H2 * .74, T2, { face: o.face, col: grey ? 'inkFaint' : (even ? 'ink' : (q.subCol ?? 'inkSoft')), base: 'middle' });
  return { w: bw, h: H2 };
}
function build(p) {
  const ink = !p.box;
  const g = DS.tag({ text: p.text, sub: p.sub || undefined, to: Array.isArray(p.to) && p.to.length === 3 ? p.to : undefined, px: Number(p.px) || 24, logo: p.logo || undefined, subCol: p.subCol || undefined, style: ink ? 'ink' : undefined });
  const U = g.userData.ds, f = U && U.face && U.face.userData.ds;
  if (ink && f && !p.logo) { f.draw = (c, cw, cd, s) => { U.box = inkFace(c, cw, cd, { ...U.q, even: !!Number(p.even) }, s && s.grey); }; f.want = null; DS.reprint(U.face, { grey: false }); }
  return g;
}
function update(g, p, ch, x) { DS.tagSet(g, { on: ch.on ?? 1, grey: ch.grey ?? 0, t: x?.t ?? 0 }); }
