// Checks a look and a scene before anything renders. Every finding has a JSON path. "unsupported" means the name is
// valid but the renderer has no capability for it yet; "invalid" means the data itself is wrong.
import type { z } from 'zod';
import {
  CAMERA_TARGET, CAMERA_TRACK_PROPERTIES, EASES, FACES, GRAPHIC_KINDS, MATERIAL_MODELS, NODE_KINDS, NODE_TRACK_PROPERTIES, PROJECTIONS, SHADOW_MODELS,
} from './registry.ts';
import {
  CameraSchema, CameraTrackSchemas, GraphicSchemas, LookSchema, MaterialSchemas, NodeSchemas, NodeTrackSchemas, SceneSchema, ShadowSchemas, TrackSchema,
  type Graphic, type Look, type Material, type Scene, type SceneNode, type Shadow,
} from './schema.ts';

export interface Finding { path: string; kind: 'invalid' | 'unsupported'; message: string }
export interface Checked<T> { ok: boolean; findings: Finding[]; value?: T }

const joinPath = (base: string, path: PropertyKey[]) => path.reduce<string>((s, p) => typeof p === 'number' ? `${s}[${p}]` : `${s}.${String(p)}`, base);
const fromZod = (error: z.ZodError, base: string): Finding[] => error.issues.map(i => ({ path: joinPath(base, i.path), kind: 'invalid', message: i.message }));
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const has = (list: readonly string[], v: unknown): v is string => typeof v === 'string' && list.includes(v);

/**
 * Parses `raw` with the schema its discriminator names, reporting a name outside `known` as unsupported. Returns
 * the parsed value, or undefined after recording what was wrong.
 */
function byKind<T>(raw: unknown, key: string, known: readonly string[], schemas: Record<string, z.ZodType<T>>, path: string, what: string, findings: Finding[]): T | undefined {
  const name = isObject(raw) ? raw[key] : undefined;
  if (!has(known, name)) {
    findings.push({ path: `${path}.${key}`, kind: 'unsupported', message: `${what} "${String(name)}" is not in the renderer yet (have: ${known.join(', ')})` });
    return undefined;
  }
  const checked = schemas[name].safeParse(raw);
  if (!checked.success) { findings.push(...fromZod(checked.error, path)); return undefined; }
  return checked.data;
}

export function validateLook(raw: unknown): Checked<Look> {
  const findings: Finding[] = [];
  const parsed = LookSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, findings: fromZod(parsed.error, '$') };
  const materials: Record<string, Material> = {}, shadows: Record<string, Shadow> = {};
  for (const [name, m] of Object.entries(parsed.data.materials)) {
    const v = byKind(m, 'model', MATERIAL_MODELS, MaterialSchemas as Record<string, z.ZodType<Material>>, `$.materials.${name}`, 'material model', findings);
    if (v) materials[name] = v;
  }
  for (const [name, s] of Object.entries(parsed.data.shadows)) {
    const v = byKind(s, 'model', SHADOW_MODELS, ShadowSchemas as Record<string, z.ZodType<Shadow>>, `$.shadows.${name}`, 'shadow model', findings);
    if (v) shadows[name] = v;
  }
  const look: Look = { ...parsed.data, materials, shadows };
  const colour = (ref: string, path: string) => {
    if (!(ref in look.palette)) findings.push({ path, kind: 'invalid', message: `"${ref}" is not in the palette` });
  };
  for (const [name, m] of Object.entries(materials)) {
    if (m.model === 'solid') colour(m.color, `$.materials.${name}.color`);
    else if (m.model === 'face-palette') { for (const face of FACES) if (m.faces[face]) colour(m.faces[face], `$.materials.${name}.faces.${face}`); }
    else m.stops.forEach((s, i) => colour(s[1], `$.materials.${name}.stops[${i}][1]`));
  }
  for (const [name, s] of Object.entries(shadows)) colour(s.color, `$.shadows.${name}.color`);
  for (const [name, t] of Object.entries(look.textStyles)) colour(t.color, `$.textStyles.${name}.color`);
  return { ok: findings.length === 0, findings, value: findings.length === 0 ? look : undefined };
}

export function validateScene(raw: unknown, look?: Look): Checked<Scene> {
  const findings: Finding[] = [];
  if (isObject(raw) && isObject(raw.camera) && typeof raw.camera.projection === 'string' && !has(PROJECTIONS, raw.camera.projection)) {
    findings.push({ path: '$.camera.projection', kind: 'unsupported', message: `projection "${raw.camera.projection}" is not in the renderer yet (have: ${PROJECTIONS.join(', ')})` });
  }
  const parsed = SceneSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, findings: [...findings, ...fromZod(parsed.error, '$')] };

  // Nodes and graphics: checked by kind, so an unknown kind is unsupported rather than a generic error.
  const ids = new Map<string, string>();
  const nodes = new Map<string, SceneNode>(), nodeIndex = new Map<string, number>();
  const declare = (id: string, path: string) => {
    if (ids.has(id)) findings.push({ path: `${path}.id`, kind: 'invalid', message: `"${id}" is already used at ${ids.get(id)}` });
    else ids.set(id, path);
  };
  parsed.data.nodes.forEach((n, i) => {
    const path = `$.nodes[${i}]`;
    const node = byKind(n, 'kind', NODE_KINDS, NodeSchemas as Record<string, z.ZodType<SceneNode>>, path, 'node kind', findings);
    if (!node) return;
    declare(node.id, path);
    if (!nodes.has(node.id)) { nodes.set(node.id, node); nodeIndex.set(node.id, i); }
  });
  const graphics: Graphic[] = [];
  parsed.data.graphics.forEach((g, i) => {
    const path = `$.graphics[${i}]`;
    const graphic = byKind(g, 'kind', GRAPHIC_KINDS, GraphicSchemas as Record<string, z.ZodType<Graphic>>, path, 'graphic kind', findings);
    if (!graphic) return;
    declare(graphic.id, path);
    graphics.push(graphic);
  });
  const at = (id: string) => `$.nodes[${nodeIndex.get(id)}]`;

  // Parents: must exist, be groups, and form no cycle.
  nodes.forEach((n, id) => {
    if (n.parent === undefined) return;
    const parent = nodes.get(n.parent);
    const path = `${at(id)}.parent`;
    if (!parent) findings.push({ path, kind: 'invalid', message: `parent "${n.parent}" is not a node` });
    else if (parent.kind !== 'group') findings.push({ path, kind: 'invalid', message: `parent "${n.parent}" must be a group` });
    const seen = new Set([id]);
    for (let p: string | undefined = n.parent; p !== undefined; p = nodes.get(p)?.parent) {
      if (seen.has(p)) { findings.push({ path, kind: 'invalid', message: `parent chain of "${id}" loops` }); break; }
      seen.add(p);
    }
  });

  // Tracks: targets exist, properties are animatable, values match, keys ascend in time, one track per property.
  const written = new Map<string, string>();
  parsed.data.tracks.forEach((t, i) => {
    const path = `$.tracks[${i}]`;
    const checked = TrackSchema.safeParse(t);
    if (!checked.success) { findings.push(...fromZod(checked.error, path)); return; }
    const isCamera = t.target === CAMERA_TARGET;
    if (!isCamera && !nodes.has(t.target)) { findings.push({ path: `${path}.target`, kind: 'invalid', message: `"${t.target}" is not a node (use "${CAMERA_TARGET}" for the camera)` }); return; }
    const props: Record<string, string> = isCamera ? CAMERA_TRACK_PROPERTIES : NODE_TRACK_PROPERTIES;
    const want = Object.hasOwn(props, t.property) ? props[t.property] : undefined;
    if (!want) { findings.push({ path: `${path}.property`, kind: 'unsupported', message: `"${t.property}" cannot be animated on ${isCamera ? 'the camera' : 'a node'} (have: ${Object.keys(props).join(', ')})` }); return; }
    const key = `${t.target}.${t.property}`;
    if (written.has(key)) findings.push({ path: `${path}.property`, kind: 'invalid', message: `${key} is already animated by ${written.get(key)}` });
    else written.set(key, path);
    t.keys.forEach((k, j) => {
      const kp = `${path}.keys[${j}]`;
      if (k.time > parsed.data.duration) findings.push({ path: `${kp}.time`, kind: 'invalid', message: `time ${k.time} is after the scene's ${parsed.data.duration} s` });
      if (j > 0 && k.time <= t.keys[j - 1].time) findings.push({ path: `${kp}.time`, kind: 'invalid', message: 'key times must strictly increase' });
      const valueSchemas: Record<string, z.ZodType> = isCamera ? CameraTrackSchemas : NodeTrackSchemas;
      const value = valueSchemas[t.property].safeParse(k.value);
      if (!value.success) findings.push(...fromZod(value.error, `${kp}.value`));
      if (k.ease !== undefined && !has(EASES, k.ease)) findings.push({ path: `${kp}.ease`, kind: 'unsupported', message: `ease "${k.ease}" is not in the renderer yet (have: ${EASES.join(', ')})` });
    });
  });

  // Against the look, when one is given: references resolve to the right kind of thing.
  if (look) {
    const scene = parsed.data;
    if (scene.look !== look.id) findings.push({ path: '$.look', kind: 'invalid', message: `scene uses "${scene.look}" but the look is "${look.id}"` });
    if (!(scene.background.color in look.palette)) findings.push({ path: '$.background.color', kind: 'invalid', message: `"${scene.background.color}" is not in the palette` });
    const material = (ref: string, path: string, allowed?: Material['model'][]) => {
      const m = look.materials[ref];
      if (!m) findings.push({ path, kind: 'invalid', message: `material "${ref}" is not in the look` });
      else if (allowed && !allowed.includes(m.model)) findings.push({ path, kind: 'unsupported', message: `material "${ref}" is ${m.model}; this part takes ${allowed.join(' or ')}` });
    };
    nodes.forEach((n, id) => {
      const path = at(id);
      if (n.kind === 'box') {
        const refs = typeof n.material === 'string' ? { material: n.material } : n.material;
        for (const [face, ref] of Object.entries(refs)) material(ref, typeof n.material === 'string' ? `${path}.material` : `${path}.material.${face}`, ['solid', 'face-palette', 'gradient']);
        if (n.geometryTransform && !(n.geometryTransform in look.geometryTransforms)) findings.push({ path: `${path}.geometryTransform`, kind: 'invalid', message: `geometry transform "${n.geometryTransform}" is not in the look` });
      }
      if (n.kind === 'cylinder') {
        const parts = typeof n.material === 'string' ? { side: n.material, top: n.material, bottom: n.material } : n.material;
        for (const [part, ref] of Object.entries(parts)) if (ref) material(ref, typeof n.material === 'string' ? `${path}.material` : `${path}.material.${part}`, ['solid', 'gradient']);
      }
      if (n.kind === 'circle-stroke') material(n.material, `${path}.material`, ['solid', 'gradient']);
      if ((n.kind === 'box' || n.kind === 'cylinder') && n.shadow && !(n.shadow.style in look.shadows)) {
        findings.push({ path: `${path}.shadow.style`, kind: 'invalid', message: `shadow style "${n.shadow.style}" is not in the look` });
      }
    });
    graphics.forEach((g, i) => {
      if (!(g.style in look.textStyles)) findings.push({ path: `$.graphics[${i}].style`, kind: 'invalid', message: `text style "${g.style}" is not in the look` });
    });
  }

  const camera = CameraSchema.safeParse(parsed.data.camera);
  if (camera.success && camera.data.near >= camera.data.far) findings.push({ path: '$.camera.far', kind: 'invalid', message: 'far must be beyond near' });

  const ok = findings.length === 0;
  return { ok, findings, value: ok ? { ...parsed.data, nodes: [...nodes.values()], graphics } : undefined };
}
