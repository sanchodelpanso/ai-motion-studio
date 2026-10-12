// The scene graph format as a model is told it and answers in it, shared by the library converter
// (tools/sg/convert.ts) and production (tools/look2d-job.ts): the guide to the format, data written compact,
// a reply's blocks (a scene, a patch, new prefabs), applying a patch, and the problems found evaluating a scene.
import JSON5 from 'json5';
import { evaluate } from '../../src/sg/evaluate.ts';
import type { Entity, Kit, Material, Prefab, SceneDoc, Theme } from '../../src/sg/types.ts';

/** The format (its types, src/sg/types.ts, as the contract) and how the renderer reads it. */
export const formatGuide = (typesSrc: string) => `# The format: its types are the contract
\`\`\`ts
${typesSrc}
\`\`\`

# How it behaves
- Time: everything is a function of the scene time t in seconds; evaluating is pure.
- Projection: the theme's camera. In 'iso', world [x, y, z] lands on the frame at ((x − y)·0.866, (x + y)·0.5 − z), the same as the original helpers' isoP(x, y, sc, u, v, z) around a ground point. Place a world entity with \`ground: [px, py]\` (the frame pixel of its ground point, as the original passed to its helpers) and \`at: [0, 0, z]\` for height; offsets inside it are (u, v, z) local units, scaled by its scale. In 'flat' looks world is frame pixels: at [x, y].
- Spaces: world (projected, under the camera); 'plane' (frame pixels under the camera: callouts, leaders, labels; a plane child of a world entity starts at that entity's point on the frame); 'screen' (frame pixels, not moved by the camera: what the original drew after restoring its camera, usually titles).
- Camera: one entity with \`camera\` and keys on "camera.at" and "camera.zoom". The kit's camera(c, s, [[t, x, y, zoom], …]) becomes those keys, ease "eio" on every key after the first.
- Draw order: each top-level entity is a block; blocks sort by layer (default 0), then in world space by depth (back to front, as the original sorted by ground y), then tree order. Inside a block: the entity's shape, its prefab's parts, then its children, in order. Use layers for what the original drew before or after its sorted items (ground pipes −1, things in flight or callouts above, titles last); a layer can change over time with keys.
- Prefabs: the theme's (the look's helpers) and the shared kit's, instantiated with \`use\` and \`props\`. Number params take numbers or expressions; point params take [x, y, z] or {"ground": [px, py], "z": h}; text params take text or "=expression"; colour params take palette keys.
- Expressions: numbers, + − * / %, comparisons, && || !, a ? b : c, text in single quotes ('+' joins text), a[i], a.x; functions min max clamp lerp seg abs floor ceil round fract sqrt pow exp sin cos atan2 hash str fixed count textw pop fade spring and the eases linear step ein eout eio expo bout elastic smooth snappy bouncy (the last three a spring fitted to the span). spring(s, t, how, dur): 0 before t, then a physical spring toward 1; how is 'smooth', 'snappy', 'bouncy', 'heavy' or a damping; with dur it lands exactly at t + dur. In scope: the prefab's params (inside a prefab), repeat indices, t, PI.
- textw(text, size, weight, mono) is the width of text as the renderer sets it: pass the weight and mono (1) the text is set in. A plate, pill or chip sized for mono text in weight 500 measures it with textw(text, size, 500, 1); textw(text, size) measures the display face, which is narrower, and the text spills out.
- Masks: \`mask: true\` on an entity with a shape clips its children to that shape (the original's c.save(); path; c.clip(); …; c.restore()).
- Paths: the \`path\` shape takes SVG-like commands in frame pixels from its entity (M L Q C A E R Z): curves, arcs, rounded rects, several subpaths (holes with style.rule 'evenodd').
- Paints: the kit's texture(kind, {col, size, gap, density, lw, angle}) → {"pattern": kind, …}; createRadialGradient → a gradient with "radial"; shadowBlur → style.shadow; globalCompositeOperation → style.blend; letterSpacing → text "spacing"; strokeText → a text with style.stroke.
- The theme's overlay (grain(c, s, {…}), vignette(c, k)) is drawn over every frame: the kit prefabs grain and vignette.
- A one-point perspective (a pr(x, y, z) of the scene's own): a camera with projection 'perspective', eye [x, y, z] (y is depth away from the viewer, z up), focal and center; keys on camera.eye dolly it.
- Text computed from time: "=count(t, t0, t1, from, to) + ' ms'".
- Motion, from the kit: a progress eio(seg(s, a, b)) → \`draw\` into props.p, or keys with that ease; pop(s, t) → {"pop": t}; fade(s, t, d) → fade out; land(s, t, k) → land; shake(s, t, amp, d) → shake; a qpt flight → move with arc (the same curve); kin(c, text, x, y, s, t0, {out, hl, hlCol, size, col}) → a text entity with \`words\`; typeOn → \`type\`; count → "=count(…)"; a Math.sin bob → wave; a loop like (s*k + phase) % 1 → fract(t*k + phase) in expressions; burst, streaks, ring, pill, dot, tick, cross, arrow, box, flash → the kit prefabs with the same parameters.
- Animation as entities: when several things share a motion offset in time (a stagger, a sequence), write it once as a clip (clips nest; a child clip starts from its parent's start).
- Every top-level entity has an id, unique in the scene, and a short note saying what it is in the explanation. Deeper entities take an id only when something refers to them, and no note.

`;

/** Data as the model reads and writes it: no spaces, keys bare where they can be. */
export const compact = (v: unknown) => JSON5.stringify(v, { quote: '"' });
/** An entity with notes kept only down to a depth: the scene and its top entities say what they are; their parts do not. */
export function lean(e: Entity, depth = 1): Entity {
  const { note, children, ...rest } = e;
  return { ...rest, ...(note && depth >= 0 && { note }), ...(children && { children: children.map(c => lean(c, depth - 1)) }) } as Entity;
}

/** Prefabs as a card: what each is and takes, not its parts. */
export const card = (prefabs: Record<string, Prefab>) => Object.entries(prefabs).map(([k, p]) => `- ${k}: ${p.note ?? ''} params ${compact(p.params)}${p.anchors ? ` anchors ${Object.keys(p.anchors).join(', ')}` : ''}`).join('\n');

export interface Patch { set?: Entity[]; add?: { under: string; entity: Entity }[]; remove?: string[] }
export interface Reply { additions: { prefabs?: Record<string, Prefab>; materials?: Record<string, Material> }; doc: SceneDoc | null; patch: Patch | null; matches: boolean; note: string; problems: string[] }
/** What a reply holds: its blocks told apart by their label or, without one, by what is in them. */
export function take(text: string): Reply {
  const problems: string[] = [];
  let additions: Reply['additions'] = {}, doc: SceneDoc | null = null, patch: Patch | null = null;
  // Blocks in fences; a reply with no fence at all is read as bare data, each line that opens with a brace a block.
  const fenced = [...text.matchAll(/```(?:json5?|js)?[ \t]*(\w*)[^\n]*\n([\s\S]*?)(?:```|$)/g)];
  const blocks = fenced.length ? fenced : text.split('\n').filter(l => l.trimStart().startsWith('{')).map(l => ['', '', l]);
  for (const m of blocks) {
    if (!m[2].trim()) continue;
    try {
      const v = JSON5.parse(m[2]);
      if (m[1] === 'additions' || (!v.root && !v.set && !v.add && !v.remove && (v.prefabs || v.materials))) additions = v;
      else if (m[1] === 'patch' || v.set || v.add || v.remove) patch = v;
      else if (m[1] === 'scene' || v.root) doc = v;
    } catch (e) { problems.push(`The ${m[1] || 'json'} block does not parse: ${(e as Error).message}`); }
  }
  const matches = !doc && !patch && /\bMATCHES\b/.test(text);
  if (!doc && !patch && !matches && !problems.length) problems.push('No ```json scene or patch block in the reply.');
  return { additions, doc, patch, matches, note: text.slice(text.lastIndexOf('```') + 3).trim(), problems };
}

/** A scene with a patch applied, and what in the patch names nothing. */
export function patched(doc: SceneDoc, p: Patch): { doc: SceneDoc; problems: string[] } {
  const problems: string[] = [], set = new Map((p.set ?? []).map(e => [e.id, e])), gone = new Set(p.remove ?? []), seen = new Set<string>();
  const walk = (e: Entity): Entity | null => {
    if (e.id && gone.has(e.id)) { seen.add(e.id); return null; }
    if (e.id && set.has(e.id)) { seen.add(e.id); return set.get(e.id)!; }
    const kids = (e.children ?? []).map(walk).filter((c): c is Entity => !!c);
    for (const a of p.add ?? []) if (a.under === e.id) { seen.add(`+${a.under}`); kids.push(a.entity); }
    return e.children || kids.length ? { ...e, children: kids } : e;
  };
  const root = walk(doc.root)!;
  for (const id of [...set.keys(), ...gone]) if (!id || !seen.has(id)) problems.push(`patch: no entity with id "${id}" to ${gone.has(id as string) ? 'remove' : 'set'}.`);
  for (const a of p.add ?? []) if (!seen.has(`+${a.under}`)) problems.push(`patch: no entity with id "${a.under}" to add under.`);
  return { doc: { ...doc, root }, problems };
}

/** The theme with a reply's new prefabs and materials, and what in them collides with what exists. */
export function withAdditions(base: Theme, a: Reply['additions']): { theme: Theme; problems: string[] } {
  const problems: string[] = [];
  for (const k of Object.keys(a.prefabs ?? {})) if (base.prefabs[k]) problems.push(`additions: prefab "${k}" exists already; give the new one another name (and use that name).`);
  for (const k of Object.keys(a.materials ?? {})) if (base.materials[k]) problems.push(`additions: material "${k}" exists already; give the new one another name.`);
  return { theme: { ...base, prefabs: { ...a.prefabs, ...base.prefabs }, materials: { ...a.materials, ...base.materials } }, problems };
}

/** The reply format of a scene and of a repair: blocks, compact, a patch for a repair. */
export const REPLY_GUIDE = `Write data compact: no spaces or line breaks, keys bare (at:, not "at":), text in double quotes.
A \`\`\`json additions block: {prefabs:{…},materials:{…}} with only new ones; leave the block out when there are none. Then a \`\`\`json scene block: the whole SceneDoc. Then one short paragraph: anything the format could not say.
When asked to repair, do not send the scene again. Send a \`\`\`json patch block: {set:[entity,…],add:[{under:"id",entity:{…}},…],remove:["id",…]}. Each entity in set replaces, whole, the entity with the same id; add puts a new entity last under the entity with that id ("scene" is the root); remove takes entities out. Send an additions block with it only for new prefabs or materials.`;

/** What is wrong with a scene, evaluated at these times (no drawing): one line each. */
export function problemsIn(doc: SceneDoc, theme: Theme, kit: Kit, times: number[]): string[] {
  if (doc.sg !== 1 || !doc.root || !Array.isArray(doc.root.children)) return ['The scene must be {sg:1, …, root:{id:"scene",children:[...]}}.'];
  const out = new Set<string>();
  for (const t of times) {
    try { for (const w of evaluate(doc, theme, t, kit).warnings) out.add(w); }
    catch (e) { out.add(`at ${t.toFixed(2)} s: ${(e as Error).message}`); }
  }
  return [...out].slice(0, 30);
}

/** A scene with every use of a prefab renamed (a new prefab given another name as it was saved). */
export function renamed(doc: SceneDoc, names: Record<string, string>): SceneDoc {
  if (!Object.keys(names).length) return doc;
  const walk = (e: Entity): Entity => ({ ...e, ...(e.use && names[e.use] && { use: names[e.use] }), ...(e.children && { children: e.children.map(walk) }) });
  return { ...doc, root: walk(doc.root) };
}
