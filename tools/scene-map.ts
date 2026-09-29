// A large scene as an agent can take it in. Shown whole, a 200-object scene is 60 KB of JSON: more than an
// agent's tool output holds, so it would be working blind. The map is one line per object and per step,
// with the values that say where things are and what they look like; the full JSON of any part of it can
// then be asked for by id or step number, and changed with patch_scene.
import type { SceneDoc } from '../src/engine/index.ts';

/** Above this, a scene is shown as its map unless the whole of it is asked for. */
export const FULL_SCENE_CHARS = 30_000;

const round = (v: unknown): unknown => typeof v === 'number' ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(round) : v;
const short = (v: unknown, max = 60) => { const s = JSON.stringify(round(v)); return s.length > max ? `${s.slice(0, max - 1)}…` : s; };
/** Long target lists name the first few and count the rest. */
const targets = (t: unknown) => Array.isArray(t) && t.length > 6 ? [...t.slice(0, 6), `…+${t.length - 6} more`] : t;

/** What each object line shows first; other properties are named so the agent knows to ask for them. */
const SHOWN = ['position', 'rotation', 'scale', 'size', 'radius', 'text', 'color', 'opacity', 'visible'];
const SKIP = new Set(['id', 'type', 'parent']);

function objectLine(o: Record<string, unknown>) {
  const parts = [`${o.id}`, `${o.type}`, ...(o.parent ? [`in ${o.parent}`] : [])];
  for (const key of SHOWN) if (o[key] !== undefined) parts.push(`${key} ${short(o[key], key === 'text' ? 40 : 60)}`);
  const rest = Object.keys(o).filter(k => !SKIP.has(k) && !SHOWN.includes(k));
  if (rest.length) parts.push(`+ ${rest.join(', ')}`);
  return parts.join(' · ');
}

export function sceneMap(doc: SceneDoc, bytes: number) {
  const objects = Array.isArray(doc.objects) ? doc.objects as Record<string, unknown>[] : [];
  const timeline = Array.isArray(doc.timeline) ? doc.timeline : [];
  return [
    `"${doc.title}" is ${Math.round(bytes / 1000)} KB, too large to show whole, so this is its map: every object and step on one line. Ask read_scene for the full JSON of what you need with ids and steps, and change it with patch_scene (paths like "objects[<id>].color" or "timeline[3].at").`,
    '',
    `stage ${JSON.stringify(doc.stage ?? {})}`,
    `camera ${JSON.stringify(round(doc.camera ?? {}))}`,
    ...(doc.duration ? [`duration ${doc.duration}`] : []),
    '',
    `objects (${objects.length}): id · type · parent · properties`,
    ...objects.map(objectLine),
    '',
    `timeline (${timeline.length}):`,
    ...timeline.map((s, i) => { const line = JSON.stringify(round({ ...s, ...(s.target !== undefined && { target: targets(s.target) }) })); return `[${i}] ${line.length > 320 ? `${line.slice(0, 319)}…` : line}`; }),
  ].join('\n');
}

/** The full JSON of the objects and steps asked for, with the ids and step numbers that were not found. */
export function sceneParts(doc: SceneDoc, ids: string[] = [], steps: number[] = []) {
  const objects = (Array.isArray(doc.objects) ? doc.objects : []) as Record<string, unknown>[];
  const timeline = Array.isArray(doc.timeline) ? doc.timeline : [];
  const found = objects.filter(o => ids.includes(o.id as string));
  const missing = ids.filter(id => !found.some(o => o.id === id));
  const children = objects.filter(o => ids.includes(o.parent as string) && !ids.includes(o.id as string)).map(o => o.id);
  const chosen = steps.filter(i => Number.isInteger(i) && i >= 0 && i < timeline.length);
  return [
    ...(found.length ? [`objects:\n${found.map(o => JSON.stringify(o)).join('\n')}`] : []),
    ...(children.length ? [`children of those: ${children.join(', ')}`] : []),
    ...(chosen.length ? [`steps:\n${chosen.map(i => `[${i}] ${JSON.stringify(timeline[i])}`).join('\n')}`] : []),
    ...(missing.length ? [`no object with id ${missing.map(id => `"${id}"`).join(', ')}`] : []),
    ...(steps.length > chosen.length ? [`the timeline has ${timeline.length} steps (0-${timeline.length - 1})`] : []),
  ].join('\n\n') || 'Nothing matched: give object ids and/or step numbers.';
}
