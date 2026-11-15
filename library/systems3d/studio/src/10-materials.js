// ── materials: what every surface is made of (material tokens) ──
// DS.mat(x, o): the material for a role ('board', 'contact', 'on'), a material token ('gold', 'glass'), a colour path or
// a hex. A role brings its own material; a bare colour is satin, or satin under a clearcoat when it is darker than
// T.material.darkLum (the "premium dark" of 2026-11-14), or glowing from within when its role glows (coral, teal).
// Made once for each colour and setting and shared: a part that changes one (a fade, a glow) takes its own copy first
// (DS.own in the states).
//   o.material: the token to use whatever the colour; o.opacity (transparent below 1); o.side; o.glow (emissive k)
DS.mat = (x, o) => {
  const q = o || {}, s = String(x);
  let color, token;
  if (T.material[s] && typeof T.material[s] === 'object' && !T.role[s]) { token = s; color = __tokenColor(s); }
  else if (T.role[s]) { const r = DS.role(s); color = r.color; token = q.material ?? r.material; }
  else color = DS.color(s);
  token = q.material ?? token ?? (DS.lum(color) < T.material.darkLum ? 'satinDark' : 'satin');
  const key = `mat|${token}|${color}|${q.opacity ?? ''}|${q.side ?? ''}|${q.glow ?? ''}`;
  return DS.shared(key, () => __make(token, color, q));
};
// the colour a bare material token stands for (DS.mat('gold') is gold)
function __tokenColor(token) {
  const by = { gold: 'contact', solder: 'solder', alu: 'alu', chrome: 'chrome', glass: 'glass', glow: 'on', epoxy: 'chip', pcb: 'board', ceramic: 'card' };
  return by[token] ? DS.color(by[token]) : DS.color('graphite.500');
}
function __make(token, color, q) {
  const m = T.material[token] ?? T.material.satin, c = new THREE.Color(color);
  const props = { color: c, roughness: m.rough ?? .5, metalness: m.metal ?? 0, envMapIntensity: m.env ?? 1 };
  if (m.kind === 'physical') Object.assign(props, { clearcoat: m.clearcoat ?? 0, clearcoatRoughness: m.clearcoatRough ?? .3 });
  const glow = q.glow ?? m.emissive;
  if (glow) Object.assign(props, { emissive: c.clone(), emissiveIntensity: glow });
  const op = q.opacity ?? m.opacity;
  if (op !== undefined && op < 1) Object.assign(props, { transparent: true, opacity: op, depthWrite: token !== 'glass' });
  if (q.side === 'double') props.side = THREE.DoubleSide;
  const mat = m.kind === 'physical' ? new THREE.MeshPhysicalMaterial(props) : m.kind === 'basic' ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshStandardMaterial(props);
  mat.userData.ds = { token, color };
  return mat;
}
// the materials every part reaches for by name
DS.gold = () => DS.mat('contact');
DS.solder = () => DS.mat('solder');
DS.glass = (opacity) => DS.mat('glass', opacity === undefined ? undefined : { opacity });
