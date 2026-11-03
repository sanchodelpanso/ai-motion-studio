// The source a 3D sequence's components compile from (MG-19): the 3D look's code, then each component in a scope of
// its own, as one function of THREE that returns them (render3d.ts compiles it); and the kit's 2D types in the look's
// labels style, for what is drawn over the picture. Kept apart from the renderer so the server builds it without Three.js.
import { componentsSource } from './flat.ts';
import { KIT_CODE, SCREEN_KIT } from './kit.ts';
import type { ComponentCode } from './types.ts';

/**
 * A 3D look's labels when it has none of its own (labels.js): the 2D style the kit's text, tags, flows and focus draw
 * in over the picture, light type on dark pills.
 */
export const DEFAULT_LABELS = `const P = { bg: '#101215', bg2: '#1c2026', ink: '#f6f3ec', ind: '#14171b', muted: '#a7adb6', dim: '#646b75', shadow: 'rgba(0,0,0,.32)', deep: '#000000', accent: '#ffd166', warn: '#ff6b5a' };
const LOOK = { r: 999 };
function background(c, s) {}`;

/** A 3D look's style, then each component in a scope of its own, as one function of THREE that returns them. */
export function look3dSource(style: string, codes: ComponentCode[], labels = DEFAULT_LABELS): string {
  const one = (k: ComponentCode) => `__components[${JSON.stringify(k.type)}] = (function () {\n${k.code}\n;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };\n})();\n`
    + `if (!__components[${JSON.stringify(k.type)}].build) throw new Error(${JSON.stringify(`3D component "${k.type}" defines no function build(p, x).`)});\n`;
  const overlay = componentsSource(labels, KIT_CODE.filter(k => SCREEN_KIT.has(k.type)), {}, 'cut');
  return `"use strict";\nconst __overlay = (function () {\n${overlay}\n})();\n${style}\n;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };\n${codes.filter(k => k.type !== 'group').map(one).join('')}`
    + `return { components: __components, setup: typeof setup === 'function' ? setup : null, overlay: __overlay };`;
}
