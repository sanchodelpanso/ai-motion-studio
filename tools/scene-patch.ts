// Changing a scene by path, so an agent can fix one value in a large scene without writing all of it out
// again. A 200-object scene is 40 KB of JSON: resending it to fix one number costs minutes of generation.
import type { SceneDoc } from '../src/engine/index.ts';

/** One change: set `value` at `path`, or `remove` what is there. */
export interface SceneChange { path: string; value?: unknown; remove?: boolean }

/** A property, an array index, an array element by its id, or the end of an array. */
type Key = string | number | { id: string } | { append: true };

const isAppend = (k: Key): k is { append: true } => typeof k === 'object' && 'append' in k;
const label = (k: Key) => typeof k === 'string' ? k : typeof k === 'number' ? `[${k}]` : 'id' in k ? `[${k.id}]` : '[+]';

/**
 * "objects[25].intensity", "objects[spot].color", "timeline[+]", "stage.exposure". The notes validation
 * errors add after an index ("objects[25] (spot).intensity") are ignored, so an error's path can be pasted.
 */
export function parsePath(path: string): Key[] {
  const clean = path.replace(/\s*\([^)]*\)/g, '').trim();
  const token = /\.?([A-Za-z_$][\w$-]*)|\[\s*([^\]]*?)\s*\]/y;
  const keys: Key[] = [];
  for (let at = 0; at < clean.length;) {
    token.lastIndex = at;
    const m = token.exec(clean);
    if (!m || token.lastIndex === at) throw new Error(`cannot read the path "${path}" from "${clean.slice(at)}"`);
    if (m[1] !== undefined) keys.push(m[1]);
    else {
      const inner = m[2].replace(/^["']|["']$/g, '');
      keys.push(inner === '+' ? { append: true } : /^\d+$/.test(inner) ? Number(inner) : { id: inner });
    }
    at = token.lastIndex;
  }
  if (!keys.length) throw new Error('the path is empty');
  return keys;
}

type Container = Record<string, unknown> | unknown[];
const isContainer = (v: unknown): v is Container => typeof v === 'object' && v !== null;

function indexOf(list: unknown[], key: number | { id: string }, where: string) {
  if (typeof key === 'number') {
    if (key >= list.length) throw new Error(`${where} has ${list.length} items, so there is no [${key}]`);
    return key;
  }
  const i = list.findIndex(item => isContainer(item) && (item as Record<string, unknown>).id === key.id);
  if (i < 0) {
    const ids = list.flatMap(item => isContainer(item) && typeof (item as Record<string, unknown>).id === 'string' ? [(item as Record<string, unknown>).id as string] : []);
    throw new Error(`${where} has no item with id "${key.id}"${ids.length ? ` (ids: ${ids.slice(0, 12).join(', ')}${ids.length > 12 ? '…' : ''})` : ''}`);
  }
  return i;
}

/** Apply the changes in order to a copy of the scene. The first change that cannot apply says why. */
export function applyChanges(doc: SceneDoc, changes: SceneChange[]): SceneDoc {
  const out = structuredClone(doc) as unknown as Record<string, unknown>;
  changes.forEach((change, n) => {
    try {
      const keys = parsePath(change.path);
      if (!change.remove && !('value' in change)) throw new Error('give a value to set, or remove: true');
      let container: Container = out, where = 'the scene';
      for (const key of keys.slice(0, -1)) {
        if (Array.isArray(container)) {
          if (typeof key === 'string' || isAppend(key)) throw new Error(`${where} is a list: address it by [index] or [id]`);
          container = container[indexOf(container, key, where)] as Container;
        } else {
          if (typeof key !== 'string') throw new Error(`${where} is not a list, so ${label(key)} does not apply`);
          // Setting "stage.exposure" on a scene without a stage creates the stage.
          container[key] ??= {};
          container = container[key] as Container;
        }
        where = `${where === 'the scene' ? '' : `${where}.`}${label(key)}`.replace(/\.\[/g, '[');
        if (!isContainer(container)) throw new Error(`${where} is a value, not an object or a list`);
      }
      const last = keys[keys.length - 1];
      if (Array.isArray(container)) {
        if (typeof last === 'string') throw new Error(`${where} is a list: address it by [index] or [id]`);
        if (isAppend(last)) {
          if (change.remove) throw new Error('[+] adds to a list; remove an item by [index] or [id]');
          container.push(change.value);
        } else {
          const i = typeof last === 'number' && last === container.length && !change.remove ? last : indexOf(container, last, where);
          if (change.remove) container.splice(i, 1); else container[i] = change.value;
        }
      } else {
        if (typeof last !== 'string') throw new Error(`${where} is not a list, so ${label(last)} does not apply`);
        if (change.remove) delete container[last]; else container[last] = change.value;
      }
    } catch (e) {
      throw new Error(`changes[${n}] (${change.path}): ${(e as Error).message}`);
    }
  });
  return out as unknown as SceneDoc;
}
