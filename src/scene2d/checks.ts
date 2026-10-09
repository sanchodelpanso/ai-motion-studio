// Does a valid scene tell its plan well: checked from the graph's measured geometry and its timeline, never from
// pixels. Run at each beat and at the end, in one look (sizes differ a little between looks; the layout does not).
import { placeAt, type Placed, type Prepared } from './runtime.ts';
import type { Box, Layout, Node } from './types.ts';

export interface Plan { beats: [number, string][]; type: [number, string][]; duration: number }

/** The plan's own words are what the viewer reads: smaller than this on screen and they do not land. */
const KEY_WORDS_PX = 24;

/** Safe area: type and things stay inside it. */
const SAFE: Box = [60, 30, 1480, 840];
const area = (b: Box) => Math.max(0, b[2]) * Math.max(0, b[3]);
const overlap = (a: Box, b: Box) => area([Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]), Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1])]);

export function checkScene(p: Prepared, plan: Plan): string[] {
  const out: string[] = [], seen = new Set<string>();
  const say = (key: string, text: string) => { if (!seen.has(key)) { seen.add(key); out.push(text); } };
  const times = [...new Set([...plan.beats.map(([t]) => Math.min(plan.duration - 0.05, t + 0.6)), plan.duration - 0.05])];

  for (const t of times) {
    const { placed } = placeAt(p, t);
    const visible = placed.filter(x => x.screen?.layout && x.opacity > 0.5 && (x.kind === 'object' || x.kind === 'text'));
    const ancestorOf = (a: Placed, b: Placed) => { for (let q = b.parent; q; q = placed.find(x => x.id === q)?.parent) if (q === a.id) return true; return false; };
    // Overlaps: two things on screen sharing space, unless one holds the other.
    for (let i = 0; i < visible.length; i++) for (let j = i + 1; j < visible.length; j++) {
      const a = visible[i], b = visible[j];
      if (ancestorOf(a, b) || ancestorOf(b, a)) continue;
      // Siblings a stack or an exploded layout lays on one another overlap by design.
      const layer = a.parent && a.parent === b.parent ? placed.find(x => x.id === a.parent)?.node : undefined;
      if (layer && layer.kind !== 'link' && (layer.layout?.type === 'stack' || layer.layout?.type === 'exploded')) continue;
      const shared = overlap(a.screen!.layout!, b.screen!.layout!), smaller = Math.min(area(a.screen!.layout!), area(b.screen!.layout!));
      if (smaller > 0 && shared / smaller > 0.08) say(`overlap ${a.id} ${b.id}`, `${a.id} and ${b.id} overlap at ${t.toFixed(1)} s (${Math.round((100 * shared) / smaller)}% of the smaller): give each its own space.`);
    }
    // Off the safe area.
    for (const x of visible) {
      const [bx, by, bw, bh] = x.screen!.ink ?? x.screen!.layout!;
      if (bx < SAFE[0] || by < SAFE[1] || bx + bw > SAFE[0] + SAFE[2] || by + bh > SAFE[1] + SAFE[3]) {
        // The smallest shift that brings it inside, given as the "at" to write.
        const dx = Math.round(Math.max(0, SAFE[0] - bx) - Math.max(0, bx + bw - SAFE[0] - SAFE[2])), dy = Math.round(Math.max(0, SAFE[1] - by) - Math.max(0, by + bh - SAFE[1] - SAFE[3]));
        const at = x.node && x.node.kind !== 'link' ? x.node.at : undefined;
        // A child a layout places cannot be moved by its own "at": the layout that places it has to give.
        const laidOut = (() => { for (let q = x.parent; q; q = placed.find(y => y.id === q)?.parent) { const n = placed.find(y => y.id === q)?.node; if (n?.layout && n.layout.type !== 'free') return n; } return undefined; })();
        if (laidOut) { say(`off ${x.id}`, `${x.id} reaches outside the frame's safe area (x 60–1540, y 30–870) at ${t.toFixed(1)} s; it is placed by ${laidOut.id}'s ${laidOut.layout!.type} layout: make that layout narrower (a smaller gap${laidOut.layout!.type === 'tree' ? ' or level' : ''}), fewer children per row, or scale ${laidOut.id} down (e.g. "scale": 0.85), rather than moving ${x.id}.`); continue; }
        const move = at ? `move it ${dx ? `${Math.abs(dx)} px ${dx > 0 ? 'right' : 'left'}` : ''}${dx && dy ? ' and ' : ''}${dy ? `${Math.abs(dy)} px ${dy > 0 ? 'down' : 'up'}` : ''}: "at": [${Math.round(at[0] + dx)}, ${Math.round(at[1] + dy)}]` : 'move it inside';
        say(`off ${x.id}`, `${x.id} reaches outside the frame's safe area (x 60–1540, y 30–870) at ${t.toFixed(1)} s: ${move}.`);
      }
    }
  }
  // How much of the frame the scene uses once everything is on.
  const end = placeAt(p, plan.duration - 0.05).placed.filter(x => x.screen?.layout && x.opacity > 0.15 && (x.kind === 'object' || x.kind === 'text'));
  if (end.length) {
    const x0 = Math.min(...end.map(x => x.screen!.layout![0])), y0 = Math.min(...end.map(x => x.screen!.layout![1]));
    const x1 = Math.max(...end.map(x => x.screen!.layout![0] + x.screen!.layout![2])), y1 = Math.max(...end.map(x => x.screen!.layout![1] + x.screen!.layout![3]));
    const used = ((x1 - x0) * (y1 - y0)) / (1600 * 900);
    if (used < 0.4) out.push(`The scene uses only ${Math.round(used * 100)}% of the frame (x ${Math.round(x0)}–${Math.round(x1)}, y ${Math.round(y0)}–${Math.round(y1)}): spread it to fill the frame, the main subject large.`);
  }
  // Things that never come on: shown: false, and no appear (theirs, an ancestor's, or a stagger over them) brings them.
  const final = placeAt(p, plan.duration - 0.05).placed;
  const parents = new Map<string, string | undefined>(final.map(x => [x.id, x.parent]));
  const brought = new Set(p.scene.timeline.filter(([, v]) => v === 'appear').map(([, , id]) => id));
  const neverOn = final.filter(x => x.node && x.node.kind !== 'link' && x.node.shown === false && !brought.has(x.id) && x.opacity < 0.05
    && !(() => { for (let q = parents.get(x.id); q; q = parents.get(q)) if (brought.has(q)) return true; return false; })());
  const reported = new Set<string>();
  for (const x of neverOn) {
    // Report the highest such node only: bringing it on brings what hangs from it.
    if (x.parent && neverOn.some(y => y.id === x.parent)) continue;
    reported.add(x.id);
    out.push(`${x.id} never appears: it is "shown": false and no appear brings it on. Add [t, "appear", "${x.id}"${(x.node?.children ?? []).length ? ', {"stagger": 0.1}' : ''}] at the beat it belongs to.`);
  }
  const hidden = (id: string) => { for (let q: string | undefined = id; q; q = parents.get(q)) if (reported.has(q)) return true; return false; };
  // What the scene followed (set visited, open, found…) stays visible: fading it afterwards hides the answer.
  const followed = new Set(p.scene.timeline.filter(([, v, , a]) => v === 'set' && ['visited', 'open', 'found', 'active'].includes(String(a?.to))).map(([, , id]) => id));
  if (followed.size) {
    const last = placeAt(p, plan.duration - 0.05).placed;
    for (const id of followed) {
      if (hidden(id)) continue;
      const x = last.find(y => y.id === id);
      if (!x || !(x.opacity < 0.5 || x.input?.state.to === 'dim')) continue;
      // Name the commands that fade it, so the fix is to remove them.
      const culprits = p.scene.timeline.map((c, i) => [c, i] as const).filter(([[, v, target, a]]) => (target === id && ((v === 'set' && a?.to === 'dim') || v === 'fade' || v === 'vanish')) || (v === 'dim' && !(Array.isArray(a?.except) && a.except.includes(id))));
      out.push(`${id} is on the path the scene follows, but it ends faded${culprits.length ? ` by ${culprits.map(([c, i]) => `timeline[${i}] ${JSON.stringify(c)}`).join(', ')}` : ''}: remove ${culprits.length === 1 ? 'that command' : 'those commands'}; to fade the rest, one dim on the top node with except the end of the path.`);
    }
  }
  // The plan's words are set large enough to read as the scene's key words.
  for (const [t, w] of plan.type) {
    const at = placeAt(p, Math.min(plan.duration - 0.05, t + 0.6));
    const zoom = Math.hypot(at.camera[0], at.camera[1]);
    for (const x of at.placed) {
      if (x.node?.kind !== 'text' || !x.node.text.includes(w)) continue;
      const role = p.look.look.text[x.node.role], px = role.size * Math.hypot(x.matrix[0], x.matrix[1]) * zoom;
      if (px < KEY_WORDS_PX) out.push(`The plan's words "${w}" (${x.id}) are set at ${Math.round(px)} px with role "${x.node.role}": they are what the viewer reads; use role "title" (or a chip), at least ${KEY_WORDS_PX} px.`);
    }
  }
  // A tree is read through its edges: every parent and child it lays out has a link between them.
  const linked = new Set(p.scene.nodes.flatMap(function all(n: Node): Node[] { return [n, ...(n.children ?? []).flatMap(all)]; })
    .filter(n => n.kind === 'link').map(n => n.kind === 'link' ? [n.from.split('.')[0], n.to.split('.')[0]].sort().join('\n') : ''));
  const missing: string[] = [];
  const walk = (n: Node, inherited?: Layout) => {
    const layout = n.layout ?? inherited, tree = layout?.type === 'tree';
    for (const k of n.children ?? []) {
      if (k.kind === 'link') continue;
      if (tree && !linked.has([n.id, k.id].sort().join('\n'))) missing.push(`${n.id}.bottom → ${k.id}.top`);
      walk(k, tree ? layout : undefined);
    }
  };
  for (const n of p.scene.nodes) walk(n);
  if (missing.length) out.push(`A tree without its edges: add links ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? `, and ${missing.length - 12} more` : ''} (each {"kind":"link","id":…,"from":"parent.bottom","to":"child.top"}, shown with the child).`);
  // Every beat has something happening near its time; every word of the plan is on screen.
  for (const [bt, what] of plan.beats) if (!p.scene.timeline.some(([t]) => Math.abs(t - bt) <= 0.35)) out.push(`Nothing happens at ${bt} s, where the plan has: "${what}".`);
  const words = (n: { kind: string; text?: string; params?: Record<string, unknown>; children?: unknown[] }): string[] =>
    [...(n.kind === 'text' && n.text ? [n.text] : []), ...Object.values(n.params ?? {}).flatMap(v => typeof v === 'string' ? [v] : Array.isArray(v) ? v.map(String) : []), ...((n.children ?? []) as typeof n[]).flatMap(words)];
  const onScreen = p.scene.nodes.flatMap(words).join('\n');
  for (const [t, w] of plan.type) if (!onScreen.includes(w)) out.push(`The words "${w}" (at ${t} s) are not on screen: add them as a text node (or a chip), shown at ${t} s.`);
  return out;
}
