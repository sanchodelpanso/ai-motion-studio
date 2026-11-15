// ── states: what any part can be, the same way everywhere (the 3D form of a UI component's states) ──
// DS.state(object, {pale, show, glow, ghost, alert, t}) puts a part (and all it holds) in a state, each 0 → 1:
//   pale   an unlit model: only its form reads (the memory video's "pale" channel; the Blender round trip reads it too)
//   show   the whole part faded in as one (nothing pops: drive it over at least T.motion.fade)
//   glow   lit from within in the 'on' role's colour (coral): a bit that is on, a live path
//   ghost  see-through, so what is inside shows (going into a chip)
//   alert  wrong: its own faces turn the 'wrong' role's red and blink slowly (T.motion.blink s); t is the take's clock
// Each value is kept on the part, so states combine and any can be changed alone: DS.state(o, {glow: 1}) leaves its pale.
// A part's materials become its own the first time (a shared one would change every part that uses it); meshes that
// arrive later (a model that loads) are caught on the next call. A print over a pale body fades out; a texture on a solid
// gives way past half.
const __base = new WeakMap(), __ownOf = new WeakMap();
const __PALE = () => new THREE.Color(DS.color('pale')), __ON = () => new THREE.Color(DS.color('on')), __WRONG = () => new THREE.Color(DS.color('wrong'));
function __own(o) {
  const own = __ownOf.get(o) || new Map(); __ownOf.set(o, own);
  const one = (x) => {
    if (!x || __base.has(x)) return x;
    if (!own.has(x)) {
      const c = x.clone(); c.userData = { ...x.userData, owner: 'ds-state' };
      __base.set(c, { c: x.color ? x.color.clone() : null, m: x.metalness ?? 0, r: x.roughness ?? .6, e: x.emissive ? x.emissive.clone() : null, ei: x.emissiveIntensity ?? 0, map: x.map || null, op: x.opacity ?? 1, tr: !!x.transparent, dw: x.depthWrite });
      own.set(x, c);
    }
    return own.get(x);
  };
  o.traverse(m => { if ((m.isMesh || m.isInstancedMesh) && m.material) m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); });
}
DS.own = __own;
DS.state = (o, s) => {
  const u = o.userData, cur = u.dsState || (u.dsState = { pale: 0, show: 1, glow: 0, ghost: 0, alert: 0, t: 0 });
  Object.assign(cur, s || {});
  const changed = cur.pale > 0 || cur.show < 1 || cur.glow > 0 || cur.ghost > 0 || cur.alert > 0;
  if (!changed && !u.dsStated) return;
  u.dsStated = true;
  __own(o);
  const PALE = __PALE(), ON = __ON(), WRONG = __WRONG(), glowK = (T.material.glow && T.material.glow.emissive) || .45;
  const blink = cur.alert > 0 ? cur.alert * (.55 + .45 * Math.cos((cur.t || 0) * 6.283 / T.motion.blink)) : 0;
  o.traverse(m => {
    if (!m.material) return;
    for (const x of [].concat(m.material)) {
      const v = __base.get(x); if (!v) continue;
      if (v.c && x.color) x.color.copy(v.c).lerp(ON, cur.glow).lerp(WRONG, blink).lerp(PALE, cur.pale);
      if ('metalness' in x) x.metalness = v.m * (1 - cur.pale);
      if ('roughness' in x) x.roughness = v.r + (.82 - v.r) * cur.pale;
      if (x.emissive) {
        x.emissive.copy(v.e || new THREE.Color(0)).lerp(ON, cur.glow);
        x.emissiveIntensity = (v.ei * (1 - cur.glow) + glowK * cur.glow) * (1 - cur.pale);
      }
      // a print over a pale body fades with the pale; a texture on a solid gives way past half
      const printFade = v.map && v.tr ? 1 - cur.pale : 1;
      if (v.map && !v.tr) { const want = cur.pale > .5 ? null : v.map; if (x.map !== want) { x.map = want; x.needsUpdate = true; } }
      const op = v.op * cur.show * printFade * (1 - .82 * cur.ghost);
      const clear = op < .999 || v.tr;
      if (x.transparent !== clear) { x.transparent = clear; x.needsUpdate = true; }
      x.opacity = op;
      x.depthWrite = cur.ghost > .05 || cur.show < .999 ? false : v.dw;
    }
  });
  o.visible = cur.show > .002;
};
// the states one at a time, for a part that needs only one
DS.pale = (o, k) => DS.state(o, { pale: k });
DS.show = (o, k) => DS.state(o, { show: k });
DS.glow = (o, k) => DS.state(o, { glow: k });
DS.ghost = (o, k) => DS.state(o, { ghost: k });
DS.alert = (o, k, t) => DS.state(o, { alert: k, t });
