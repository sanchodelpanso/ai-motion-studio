// ── core: the tokens, colours by name and by meaning, a cache, a seeded random, easing on the system's clock ──
// This runs inside the system's own scope (tools/motion/systems3d.ts wraps the files): T is the theme's tokens, already
// merged; FONTS the baked fonts it carries; DS the one name it puts in the look. Nothing here reads a look's P or TUNE,
// so a part built from DS looks the same on any look the system is used with.

// DS.shared(key, make): made once and kept (a geometry, a material, a texture); the renderer never disposes it
const __cache = new Map();
DS.shared = (key, make) => {
  if (!__cache.has(key)) { const v = make(); if (v && v.userData) v.userData.shared = true; __cache.set(key, v); }
  return __cache.get(key);
};

// DS.rng(seed): a seeded random in [0, 1), the same every frame and every export
DS.rng = (seed) => { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// DS.seed(text): a phase from a word, so each label swings on its own
DS.seed = (str) => { let h = 0; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h / 9973 * 6.283; };

// DS.color(x): a colour path ('graphite.900'), a role ('board'), or a hex, as a hex. Unknown names throw, so a typo is
// found the first time the part builds rather than drawn black.
DS.color = (x) => {
  const s = String(x);
  if (s[0] === '#' || s.startsWith('rgb')) return s;
  const r = T.role[s];
  if (r) return DS.color(r.color);
  const [fam, step] = s.split('.'), f = T.color[fam];
  if (f && step !== undefined && f[step]) return f[step];
  throw new Error(`DS.color: no colour or role "${s}" in the ${DS.theme} theme.`);
};
// DS.role(name): what a role is made of: {color (hex), material (a material token, or undefined: by its lightness)}
DS.role = (name) => { const r = T.role[name]; if (!r) throw new Error(`DS.role: no role "${name}" in the ${DS.theme} theme.`); return { color: DS.color(r.color), material: r.material }; };
// DS.lum(hex): its relative lightness, 0 (black) … 1 (white)
DS.lum = (hex) => { const c = new THREE.Color(DS.color(hex)); return .2126 * c.r + .7152 * c.g + .0722 * c.b; };

// DS.bevel(step or mm, w, h, d): an edge's bevel: a step of the form tokens ('crisp', 'soft', 'round') or mm, never more
// than T.form.bevelOf of the part's smallest side
DS.bevel = (b, w, h, d) => {
  const want = typeof b === 'number' ? b : T.form.bevel[b ?? 'round'] ?? T.form.bevel.round;
  return Math.max(0, Math.min(want, Math.min(w ?? Infinity, h ?? Infinity, d ?? Infinity) * T.form.bevelOf));
};
// DS.lift(level): a lift step {y, shadow} ('rest', 'hover', 'float', 'explode')
DS.lift = (level) => T.lift[level] ?? T.lift.rest;

// ── easing and timing (motion tokens) ──
const clamp01 = (k) => Math.max(0, Math.min(1, k));
DS.clamp01 = clamp01;
DS.ease = {
  out: (k) => 1 - Math.pow(1 - clamp01(k), 3),
  inOut: (k) => { const e = clamp01(k); return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; },
  smooth: (k) => { const e = clamp01(k); return e * e * (3 - 2 * e); },
  // a camera's travel: it accelerates, cruises at an even speed, then settles (T.motion.settle: the share of the move
  // spent speeding up and the same slowing down), never a straight linear segment
  travel: (k) => {
    const e = clamp01(k), a = Math.min(.45, T.motion.settle ?? .25), v = 1 / (1 - a);
    if (e < a) return v * e * e / (2 * a);
    if (e > 1 - a) { const r = 1 - e; return 1 - v * r * r / (2 * a); }
    return v * (e - a / 2);
  },
};
// DS.window(t, start, length): how far through [start, start + length] t is, 0 … 1 (nothing pops: length is at least
// T.motion.fade)
DS.window = (t, start, length) => clamp01((t - start) / Math.max(T.motion.fade, length ?? T.motion.fade));

// DS.named(object, name): named for the Blender round trip (a part that moves keeps its name in the glTF)
DS.named = (o, name) => { o.name = name; return o; };
