// The source a 3D sequence's components compile from (MG-19): the 3D look's code, then each component in a scope of
// its own, as one function of THREE that returns them (render3d.ts compiles it); and the kit's 2D types in the look's
// labels style, for what is drawn over the picture. Kept apart from the renderer so the server builds it without Three.js.
import { componentsSource } from './flat.ts';
import { KIT_CODE, SCREEN_KIT } from './kit.ts';
import type { ComponentCode, LookPatch } from './types.ts';

/**
 * A 3D look's labels when it has none of its own (labels.js): the 2D style the kit's text, tags, flows and focus draw
 * in over the picture, light type on dark pills.
 */
export const DEFAULT_LABELS = `const P = { bg: '#101215', bg2: '#1c2026', ink: '#f6f3ec', ind: '#14171b', muted: '#a7adb6', dim: '#646b75', shadow: 'rgba(0,0,0,.32)', deep: '#000000', accent: '#ffd166', warn: '#ff6b5a' };
const LOOK = { r: 999 };
function background(c, s) {}`;

/** A look patch as code run after the look's own: its palette into P, its knobs into TUNE (when the look has knobs), its code. */
export function lookPatchSource(patch?: LookPatch | null): string {
  if (!patch) return '';
  const out: string[] = [];
  if (patch.palette && Object.keys(patch.palette).length) out.push(`Object.assign(P, ${JSON.stringify(patch.palette)});`);
  if (patch.tune && Object.keys(patch.tune).length) out.push(`if (typeof TUNE !== 'undefined') Object.assign(TUNE, ${JSON.stringify(patch.tune)});`);
  if (patch.code?.trim()) out.push(patch.code);
  return out.length ? `\n;// the look turned (a look patch)\n${out.join('\n')}\n` : '';
}

/**
 * Free canvas code over a 3D scene's picture: draw(c, s, d, x) in frame px (1600 × 900), s seconds into a d-second
 * scene (a span's: into the whole shot). x.scenes gives each scene's [start, end] on that clock and x.word(scene, text,
 * nth) the time a word is spoken there (its nth, from 0; Infinity when it is not), so the type lands on the voice.
 */
export interface Overlay3D { code: string; d: number; scenes?: Record<string, [number, number]>; words?: Record<string, [string, number][]> }

const OVERLAY_X = `function (scenes, words) {
  const norm = w => String(w).toLowerCase().replace(/[^a-z0-9]/g, '');
  return { scenes, word(scene, text, nth = 0) {
    const all = words[scene] || [], k = norm(text);
    const hit = all.filter(w => norm(w[0]) === k)[nth] || all.filter(w => norm(w[0]).startsWith(k))[nth];
    return hit ? hit[1] : Infinity;
  } };
}`;

/** A 3D look's style, then each component in a scope of its own, as one function of THREE that returns them. */
export function look3dSource(style: string, codes: ComponentCode[], labels = DEFAULT_LABELS, over?: Overlay3D): string {
  const one = (k: ComponentCode) => `__components[${JSON.stringify(k.type)}] = (function () {\n${k.code}\n;return { build: typeof build === 'function' ? build : null, update: typeof update === 'function' ? update : null };\n})();\n`
    + `if (!__components[${JSON.stringify(k.type)}].build) throw new Error(${JSON.stringify(`3D component "${k.type}" defines no function build(p, x).`)});\n`;
  const overlay = componentsSource(labels, KIT_CODE.filter(k => SCREEN_KIT.has(k.type)), {}, 'cut');
  return `"use strict";\nconst __overlay = (function () {\n${overlay}\n})();\n${style}\n;const __components = { group: { build: function () { return new THREE.Group(); }, update: null } };\n${codes.filter(k => k.type !== 'group').map(one).join('')}`
    + (over?.code.trim() ? `const __x = (${OVERLAY_X})(${JSON.stringify(over.scenes ?? {})}, ${JSON.stringify(over.words ?? {})});\nconst __drawOver = (function () {\n${over.code}\n;return typeof draw === 'function' ? draw : null;\n})();\nif (!__drawOver) throw new Error('The overlay defines no function draw(c, s, d, x).');\n` : 'const __drawOver = null;\n')
    + `return { components: __components, setup: typeof setup === 'function' ? setup : null, render: typeof render === 'function' ? render : null, overlay: __overlay, drawOver: __drawOver ? (c, s) => __drawOver(c, s, ${over?.d ?? 0}, __x) : null };`;
}
