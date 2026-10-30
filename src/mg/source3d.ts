// The source a 3D sequence's components compile from (MG-19): the 3D look's code, then each component in a scope of
// its own, as one function of THREE that returns them (render3d.ts compiles it). Kept apart from the renderer so the
// server builds it without Three.js.
import type { ComponentCode } from './types.ts';

/** A 3D look's style, then each component in a scope of its own, as one function of THREE that returns them. */
export function look3dSource(style: string, codes: ComponentCode[]): string {
  const one = (k: ComponentCode) => `__components[${JSON.stringify(k.type)}] = (function () {\n${k.code}\n;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };\n})();\n`
    + `if (!__components[${JSON.stringify(k.type)}].build) throw new Error(${JSON.stringify(`3D component "${k.type}" defines no function build(p, x).`)});\n`;
  return `"use strict";\n${style}\n;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };\n${codes.filter(k => k.type !== 'group').map(one).join('')}`
    + `return { components: __components, setup: typeof setup === 'function' ? setup : null };`;
}
