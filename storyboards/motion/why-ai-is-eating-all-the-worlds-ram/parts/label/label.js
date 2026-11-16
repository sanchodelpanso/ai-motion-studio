// A label in the sheets' ink style (sheets A3, B1): words in capitals and a thin line to the point they name, ending in
// a small dot; no box. Flat to the screen and the same size in every frame, swinging very slowly round its line's end
// (the design system's tag, style 'ink'). params.text, params.sub (a smaller line), params.to [x, y, z] the point from
// the label's place, params.px the capitals' height in frame px, params.logo (asset id) before the words, params.box
// true for the boxed tag instead. Channel on 0 → 1 (the words fade in, then the line draws out); grey quiets it.
function build(p) {
  return DS.tag({ text: p.text, sub: p.sub || undefined, to: Array.isArray(p.to) && p.to.length === 3 ? p.to : undefined, px: Number(p.px) || 24, logo: p.logo || undefined, style: p.box ? undefined : 'ink' });
}
function update(g, p, ch, x) { DS.tagSet(g, { on: ch.on ?? 1, grey: ch.grey ?? 0, t: x?.t ?? 0 }); }
