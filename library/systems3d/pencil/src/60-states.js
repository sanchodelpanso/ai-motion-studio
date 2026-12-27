// ── states: what a thing does, in the look's own terms ──

// DS.wash(thing, k): its wash (a second layer of strokes: rest → hero) at k, 0…1
DS.wash = (thing, k) => { thing.traverse(m => { const u = m.material && m.material.uniforms; if (u && u.uK) u.uK.value = k; }); return thing; };
// DS.boil(thing, t, acting): its line boils (changes T.line.boil times a second) while it acts, and is still otherwise
DS.boil = (thing, t, acting) => { thing.userData.boil = acting ? 1 + Math.floor(t * T.line.boil) % 50 : 0; return thing; };
// DS.hop(k, height): how high a hop is at k (0…1): up and back down
DS.hop = (k, height = T.motion.hop) => 4 * DS.clamp01(k) * (1 - DS.clamp01(k)) * height;
// DS.squash(k, amount): [sx, sy] of a squash at k (0…1): flattens and widens at the middle
DS.squash = (k, amount = T.motion.squash) => { const s = Math.sin(Math.PI * DS.clamp01(k)) * amount; return [1 + s * 0.6, 1 - s]; };
