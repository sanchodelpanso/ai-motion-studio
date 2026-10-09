// Commands into tracks, by fixed rules: what an author or a model writes (appear, focus, flow…) becomes the property
// changes the evaluator knows, plus overlay nodes for what a command draws of its own (a focus frame, packets on a
// link). The look decides only the manner (how things come on), never what happens or when.
import type { Command, Ease, Look2D, Node, Prop, Scene2D, Segment, Track, Vec } from './types.ts';

/** Every node by id, with its parent and depth. */
function index(nodes: Node[]) {
  const byId = new Map<string, { node: Node; parent?: string; depth: number }>();
  const walk = (list: Node[], parent: string | undefined, depth: number) => {
    for (const node of list) { byId.set(node.id, { node, ...(parent && { parent }), depth }); walk(node.children ?? [], node.id, depth + 1); }
  };
  walk(nodes, undefined, 0);
  return byId;
}
const subtree = (node: Node): Node[] => [node, ...(node.children ?? []).flatMap(subtree)];

/** Something a command draws that no scene node is: placed and timed by the command. */
export type Overlay =
  | { id: string; kind: 'focus'; target: string }
  | { id: string; kind: 'packet'; link: string }
  | { id: string; kind: 'trace'; through: string[]; hop: boolean };

/** A move to another node's anchor: resolved once the scene is laid out (runtime.ts prepare), then a segment. */
export interface PendingMove { target: string; ref: string; t0: number; t1: number; ease: Ease; order: number }

/** The camera keeping a node centred over t0–t1 (t1 the scene's end when open), easing on and off over `ease`. */
export interface Follow { target: string; t0: number; t1: number; ease: number }

export interface Expanded { tracks: Track[]; overlays: Overlay[]; pending: PendingMove[]; follows: Follow[]; warnings: string[] }

const num = (v: unknown, d: number) => typeof v === 'number' && Number.isFinite(v) ? v : d;
const ease = (v: unknown, d: Ease): Ease => typeof v === 'string' && ['linear', 'in', 'out', 'inOut', 'back', 'snap'].includes(v) ? v as Ease : d;

export function expand(scene: Scene2D, look: Look2D): Expanded {
  const tracks = new Map<string, Track>(), overlays: Overlay[] = [], pending: PendingMove[] = [], follows: Follow[] = [], warnings: string[] = [];
  let order = 0;
  const add = (target: string, prop: Prop, seg: Omit<Segment, 'order'>) => {
    const key = `${target}\n${prop}`;
    const track = tracks.get(key) ?? { target, prop, segments: [] };
    track.segments.push({ ...seg, order: order++ });
    tracks.set(key, track);
  };
  const appearDur = look.motion.dur;
  const nodes = index(scene.nodes);
  const ancestors = (id: string) => { const out: string[] = []; for (let p = nodes.get(id)?.parent; p; p = nodes.get(p)?.parent) out.push(p); return out; };
  /** Every link in the scene, by the node it leads to. */
  const linksTo = new Map<string, string[]>();
  for (const { node } of nodes.values()) if (node.kind === 'link') { const to = node.to.split('.')[0]; linksTo.set(to, [...(linksTo.get(to) ?? []), node.id]); }
  const appearOne = (target: string, t: number, dur: number, args: Record<string, unknown>) => {
    const manner = look.motion.appear, t1 = t + dur;
    add(target, 'opacity', { t0: t, t1: manner === 'draw' ? t + dur * 0.4 : t1, from: 0, to: 1, ease: 'out' });
    add(target, 'progress', { t0: t, t1, from: manner === 'draw' ? 0 : 1, to: 1, ease: ease(args.ease, 'inOut') });
    // A pop grows to the node's own scale, never to 1: a node staged at 0.5 pops to 0.5.
    const own = nodes.get(target)?.node, base = num(args.scale, own && own.kind !== 'link' ? own.scale ?? 1 : 1);
    if (manner === 'pop' && own?.kind !== 'link') add(target, 'scale', { t0: t, t1, from: 0.82 * base, to: base, ease: 'back' });
  };

  scene.timeline.forEach(([t, verb, target, args = {}]: Command, i) => {
    const own = nodes.get(target)?.node;
    // Writing takes as long as the words: 0.05 s a letter, between 0.4 and 2.5 s.
    const writeDur = own?.kind === 'text' ? Math.min(2.5, Math.max(0.4, own.text.length * 0.05)) : appearDur;
    const dur = num(args.dur, verb === 'set' ? 0.3 : verb === 'write' ? writeDur : verb === 'follow' ? 0.5 : appearDur);
    const t1 = t + dur;
    switch (verb) {
      case 'appear': {
        const root = nodes.get(target);
        if (typeof args.stagger !== 'number' || !root) { appearOne(target, t, dur, args); break; }
        // The subtree by depth, a link coming in just before the node it leads to. A node the timeline brings on by
        // name (its own appear) is left to that command, with what hangs from it.
        const named = new Set(scene.timeline.filter(([, v, id, a]) => v === 'appear' && id !== target && typeof a?.stagger !== 'number').map(([, , id]) => id));
        const all = subtree(root.node).filter(x => x.kind !== 'link' && ![x.id, ...ancestors(x.id)].some(id => named.has(id))).sort((a, b) => nodes.get(a.id)!.depth - nodes.get(b.id)!.depth);
        let k = 0;
        for (const x of all) {
          for (const link of linksTo.get(x.id) ?? []) appearOne(link, t + k * args.stagger, dur, args);
          appearOne(x.id, t + k * args.stagger, dur, args);
          k++;
        }
        break;
      }
      case 'write':
        add(target, 'opacity', { t0: t, t1: t + 0.01, from: 0, to: 1, ease: 'snap' });
        if (own?.kind === 'text') add(target, 'param:write', { t0: t, t1, from: 0, to: 1, ease: ease(args.ease, 'linear') });
        else add(target, 'progress', { t0: t, t1, from: 0, to: 1, ease: ease(args.ease, 'inOut') });
        break;
      case 'explode':
        if (typeof args.spread !== 'number') { warnings.push(`Command ${i} (explode ${target}) needs spread: the distance apart.`); break; }
        if (own && own.kind !== 'link' && own.layout?.type !== 'exploded') { warnings.push(`Command ${i} (explode ${target}): ${target} has no exploded layout to pull apart.`); break; }
        add(target, 'param:spread', { t0: t, t1, to: args.spread, ease: ease(args.ease, 'inOut') });
        break;
      case 'follow': {
        const until = typeof args.until === 'number' ? args.until : scene.duration;
        if (until <= t) { warnings.push(`Command ${i} (follow ${target}): until ${until} s is not after ${t} s.`); break; }
        follows.push({ target, t0: t, t1: until, ease: dur });
        break;
      }
      case 'vanish': add(target, 'opacity', { t0: t, t1, to: 0, ease: 'in' }); break;
      case 'fade': add(target, 'opacity', { t0: t, t1, to: Math.max(0, Math.min(1, num(args.to, 0.25))), ease: 'inOut' }); break;
      case 'dim': {
        const root = nodes.get(target);
        if (!root) { warnings.push(`Command ${i} (dim ${target}): no such node.`); break; }
        const except = new Set(Array.isArray(args.except) ? args.except.map(String) : []);
        const to = Math.max(0, Math.min(1, num(args.to, 0.25)));
        const holds = (x: Node): boolean => except.has(x.id) || (x.children ?? []).some(holds);
        const dim = (x: Node) => {
          if (except.has(x.id)) return;
          if (!holds(x)) { add(x.id, 'opacity', { t0: t, t1, to, ease: 'inOut' }); return; }
          for (const k of x.children ?? []) dim(k);
        };
        dim(root.node);
        // A link is kept when both its ends are: excepted, inside an excepted node, or holding one (the kept path).
        const inside = (id: string) => { for (let p = nodes.get(id)?.parent; p; p = nodes.get(p)?.parent) if (except.has(p)) return true; return false; };
        const kept = (ref: string) => { const id = ref.split('.')[0], n = nodes.get(id)?.node; return except.has(id) || inside(id) || (!!n && holds(n)); };
        const within = new Set(subtree(root.node).map(x => x.id));
        for (const { node } of nodes.values()) {
          if (node.kind !== 'link' || except.has(node.id)) continue;
          if (!within.has(node.from.split('.')[0]) && !within.has(node.to.split('.')[0])) continue;
          if (kept(node.from) && kept(node.to)) continue;
          add(node.id, 'opacity', { t0: t, t1, to, ease: 'inOut' });
        }
        break;
      }
      case 'move': {
        const to = args.to as Vec | string | undefined;
        if (typeof to === 'string') { pending.push({ target, ref: to, t0: t, t1, ease: ease(args.ease, 'inOut'), order: order++ }); break; }
        if (!Array.isArray(to)) { warnings.push(`Command ${i} (move ${target}) has no point to move to.`); break; }
        add(target, 'x', { t0: t, t1, to: to[0], ease: ease(args.ease, 'inOut') });
        add(target, 'y', { t0: t, t1, to: to[1], ease: ease(args.ease, 'inOut') });
        break;
      }
      case 'scale': add(target, 'scale', { t0: t, t1, to: num(args.to, 1), ease: ease(args.ease, 'inOut') }); break;
      case 'set':
        if (typeof args.to !== 'string') { warnings.push(`Command ${i} (set ${target}) has no state to set.`); break; }
        add(target, 'state', { t0: t, t1, to: args.to, ease: 'inOut' });
        break;
      case 'highlight': add(target, 'highlight', { t0: t, t1, to: 1, ease: 'out' }); break;
      case 'unhighlight': add(target, 'highlight', { t0: t, t1, to: 0, ease: 'out' }); break;
      case 'focus': {
        const id = `focus:${i}`;
        overlays.push({ id, kind: 'focus', target });
        add(id, 'opacity', { t0: t, t1: t + 0.01, from: 0, to: 1, ease: 'snap' });
        add(id, 'progress', { t0: t, t1, from: 0, to: 1, ease: 'out' });
        if (typeof args.hold === 'number') add(id, 'opacity', { t0: t1 + args.hold, t1: t1 + args.hold + 0.25, to: 0, ease: 'in' });
        break;
      }
      case 'flow': {
        const count = Math.max(1, Math.round(num(args.count, 1))), gap = num(args.gap, 0.35);
        for (let k = 0; k < count; k++) {
          const id = `packet:${i}:${k}`, t0 = t + k * gap;
          overlays.push({ id, kind: 'packet', link: target });
          add(id, 'opacity', { t0, t1: t0 + 0.01, from: 0, to: 1, ease: 'snap' });
          add(id, 'progress', { t0, t1: t0 + dur, from: 0, to: 1, ease: ease(args.ease, 'inOut') });
          add(id, 'opacity', { t0: t0 + dur, t1: t0 + dur + 0.12, to: 0, ease: 'in' });
        }
        break;
      }
      case 'trace': {
        const through = Array.isArray(args.through) ? args.through.map(String) : [];
        if (through.length < 2) { warnings.push(`Command ${i} (trace ${target}) needs two or more anchors in through.`); break; }
        const id = `trace:${target}`;
        overlays.push({ id, kind: 'trace', through, hop: args.hop === true });
        add(id, 'opacity', { t0: t, t1: t + 0.01, from: 0, to: 1, ease: 'snap' });
        add(id, 'progress', { t0: t, t1, from: 0, to: 1, ease: ease(args.ease, 'inOut') });
        if (typeof args.hold === 'number') add(id, 'opacity', { t0: t1 + args.hold, t1: t1 + args.hold + 0.3, to: 0, ease: 'in' });
        break;
      }
      case 'param':
        if (typeof args.param !== 'string' || typeof args.to !== 'number') { warnings.push(`Command ${i} (param ${target}) needs param and a numeric to.`); break; }
        add(target, `param:${args.param}`, { t0: t, t1, to: args.to, ease: ease(args.ease, 'inOut') });
        break;
      default:
        warnings.push(`Command ${i}: unknown verb "${verb}".`);
        break;
      case 'camera': {
        const to = args.to as Vec | undefined;
        if (Array.isArray(to)) { add('camera', 'x', { t0: t, t1, to: to[0], ease: ease(args.ease, 'inOut') }); add('camera', 'y', { t0: t, t1, to: to[1], ease: ease(args.ease, 'inOut') }); }
        if (typeof args.zoom === 'number') add('camera', 'scale', { t0: t, t1, to: args.zoom, ease: ease(args.ease, 'inOut') });
        break;
      }
    }
  });
  for (const tr of tracks.values()) tr.segments.sort((a, b) => a.t0 - b.t0 || a.order - b.order);
  return { tracks: [...tracks.values()], overlays, pending, follows, warnings };
}
