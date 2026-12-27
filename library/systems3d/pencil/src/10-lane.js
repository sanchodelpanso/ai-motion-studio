// ── the lane: the theme's hero colour and the line tokens, handed to the look that draws them ──
// The 3D look pencil (library/looks3d/pencil) draws with v2's palette and knobs. The system tells it this lane's hero
// colour and the channel's line, once, when the look's code is put together.
DS.look = typeof pencilMaterial === 'function';
if (DS.look) {
  pencilLane(DS.color('hero'), DS.color('heroLit'), DS.color('heroShade'));
  pencilTune({ line: T.line.weight, wobble: T.line.wobble, second: T.line.second, offset: T.line.offset, crease: T.line.crease, boil: T.line.boil, light: T.light.from, lit: T.light.lit, shade: T.light.shade });
}
const __need = (what) => { if (!DS.look) throw new Error(`DS.${what}: the pencil system's things are drawn by the 3D look "pencil" (look.library: "pencil").`); };

// DS.fill(x): a role ('rest', 'hero', 'cream') or a colour path or hex, as a hex
DS.fill = (x) => DS.color(x ?? 'rest');
// DS.shot(name): a named camera (tokens camera.shots) as an orbit [x, y, z, yaw, pitch, distance, lens, ortho]
DS.shot = (name) => { const s = T.camera.shots[name]; if (!s) throw new Error(`DS.shot: no shot "${name}" (${Object.keys(T.camera.shots).join(', ')}).`); return s.slice(); };
// DS.radius(r, w, h, d): a corner radius: a form step ('s', 'm', 'l'), units, or (none) by the thing's size
DS.radius = (r, w, h, d) => {
  const mn = Math.min(w, h, d ?? Infinity), want = typeof r === 'number' ? r : r ? T.form.radius[r] : Math.max(4, Math.min(16, mn * 0.18));
  return Math.max(0.5, Math.min(want, mn / 2 - 0.5));
};
// a seed from a thing's size, so the same thing has the same strokes whenever it is built
DS.seedOf = (...xs) => xs.reduce((a, x) => (a * 31 + Math.round(Number(x) || 0)) % 997, 7);
