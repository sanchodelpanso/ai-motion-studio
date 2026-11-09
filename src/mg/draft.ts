// A scene's draft played at once (docs/motion-graph-plan.md, MG-20): the planner's nodes and tags as a sequence the
// engine draws with no model and no code. Its nodes are laid out by one plain rule (the things in a grid, in the order
// they come in; words on screen along the bottom; tags beside what they name; the camera at rest), its clips land on
// the times their words are spoken (or estimated to be), and every type the video names is drawn as a placeholder: a
// labelled box with its channels as bars (placeholder.ts). It is the cheap mock to judge timing and staging by; a take
// the sequence agent writes replaces it, scene by scene.
import { KIT_DEFS, POINTING } from './kit.ts';
import type { Clip, ComponentDef, Instance, Sequence } from './types.ts';
import { durationOf, isPause, narrationParts, type DraftClip, type Entity, type StoryScene } from '../storyboard/types.ts';

/** The plain style a draft is drawn in: greys, as the sketch mock was, so it never passes for the video. */
export const DRAFT_STYLE = `const P = { bg: '#1B1D21', bg2: '#2B2F35', ink: '#E6E8EB', ind: '#15171A', muted: '#9AA1AA', dim: '#4E545D', shadow: '#0C0D10', deep: '#0F1013', accent: '#FFFFFF', warn: '#B9BFC7', right: '#7FC8A9', wrong: '#E07A6B' };
const LOOK = { shadow: false, r: 10, line: null };
function background(c, s) { c.fillStyle = P.bg; c.fillRect(0, 0, W, H); }`;

const LENGTH: Record<DraftClip['verb'], number> = { enter: 0.5, exit: 0.4, drive: 0.7 };
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** When a draft clip lands: its word's time on the voice where `timeOf` knows it, else by the plan's estimate. */
export function estimatedTime(scene: StoryScene, c: Pick<DraftClip, 'part' | 'word' | 'end'>): number {
  const d = durationOf(scene), part = narrationParts(scene).find(p => p.id === c.part);
  if (!part) return 0;
  const item = scene.narration.find(n => n.id === c.part);
  const n = item && !isPause(item) ? Math.max(1, item.say.split(/\s+/).filter(Boolean).length) : 1;
  const f = isPause(item!) ? 0.15 : (c.end ? Math.min(n, c.word + 1) : Math.min(n - 1, c.word)) / n;
  return (part.a + (part.b - part.a) * f) * d;
}

/**
 * The draft of `scene` as a sequence: its nodes placed, the types it names defined for it alone (with no code: the
 * players draw them as placeholders), its clips at the times their words land. Laid out in the board's `frame` (frame
 * px; 1600 × 900 when left out): a tall frame takes fewer columns.
 */
export function draftSequence(scene: StoryScene, o: { entities?: Entity[]; timeOf?: (c: DraftClip) => number | null; frame?: [number, number] } = {}): Sequence {
  const draft = scene.draft;
  if (!draft) throw new Error(`Scene "${scene.id}" has no draft.`);
  const d = durationOf(scene), means = new Map((o.entities ?? []).map(e => [e.id, e.means]));
  const at = (c: DraftClip) => { const t = o.timeOf?.(c); return Math.max(0, Math.min(d - 0.05, t ?? estimatedTime(scene, c))); };
  // The things first in the order they come in (those on screen from the start first), then the words, then pointers.
  const firstIn = new Map<string, number>();
  for (const c of draft.clips) if (c.verb === 'enter' && !firstIn.has(c.target)) firstIn.set(c.target, at(c));
  const kit = (t: string) => t in KIT_DEFS;
  const things = draft.nodes.filter(n => !kit(n.type) || n.type === 'media').sort((a, b) => (firstIn.get(a.id) ?? -1) - (firstIn.get(b.id) ?? -1));
  const words = draft.nodes.filter(n => n.type === 'text');
  const [W, H] = o.frame ?? [1600, 900], side = Math.round(W * .075), across = W - 2 * side, tall = H > W * 1.1;
  const top = 110, bottom = words.length ? H - 90 - Math.min(3, words.length) * 64 : H - 90;
  const cols = tall ? (things.length <= 2 ? Math.max(1, things.length) : things.length <= 8 ? 2 : 3)
    : things.length <= 3 ? Math.max(1, things.length) : things.length <= 8 ? 4 : things.length <= 15 ? 5 : 6;
  const rows = Math.max(1, Math.ceil(things.length / cols)), cw = across / cols, rh = (bottom - top) / rows;
  const bw = Math.round(Math.min(cw - 40, 380)), bh = Math.round(Math.min(rh - 40, 240));
  const place = new Map<string, { x: number; y: number }>();
  const instances: Instance[] = [{ id: 'camera', type: 'camera', about: 'the frame, at rest', at: { x: 0, y: 0 }, params: { view: [W / 2, H / 2, 1] } }];
  things.forEach((n, k) => {
    const row = Math.floor(k / cols), inRow = Math.min(cols, things.length - row * cols), col = k % cols;
    const x = side + (across - inRow * cw) / 2 + col * cw + cw / 2, y = top + row * rh + rh / 2;
    place.set(n.id, { x, y });
    instances.push({ id: n.id, type: n.type, about: n.about, at: { x: r3(x), y: r3(y) }, box: [-bw / 2, -bh / 2, bw, bh], ...(n.params && { params: n.params }) });
  });
  words.forEach((n, k) => {
    // the first three along the bottom, any more along the top
    instances.push({ id: n.id, type: 'text', about: n.about, at: { x: W / 2, y: k < 3 ? H - 90 - k * 64 : 60 + (k - 3) * 56 }, box: [-across * .46, -28, across * .92, 56], params: { size: 40, role: k ? 'label' : 'title', ...n.params } });
  });
  for (const n of draft.nodes.filter(n => POINTING.has(n.type))) {
    const to = place.get(String(n.params?.to ?? '').split('.')[0]);
    instances.push({ id: n.id, type: n.type, about: n.about, at: n.type === 'tag' && to ? { x: r3(to.x), y: r3(to.y - bh / 2 - 46) } : { x: 0, y: 0 }, ...(n.params && { params: n.params }) });
  }
  for (const n of draft.nodes.filter(n => n.type === 'group')) instances.push({ id: n.id, type: 'group', about: n.about, at: { x: 0, y: 0 } });

  // Every type the scene names, as itself: what it is, its box, its entrance and the channels its tags drive.
  const channels = new Map<string, Set<string>>();
  for (const c of draft.clips) if (c.verb === 'drive' && c.channel) {
    const t = draft.nodes.find(n => n.id === c.target)?.type;
    if (t && !kit(t)) channels.set(t, (channels.get(t) ?? new Set()).add(c.channel));
  }
  const components: NonNullable<Sequence['components']> = Object.fromEntries([...new Set(things.filter(n => !kit(n.type)).map(n => n.type))].map(t => [t, {
    about: means.get(t) || draft.nodes.find(n => n.type === t)!.about, size: [bw, bh] as [number, number],
    channels: { in: { kind: 'progress' as const, default: 1, about: 'its entrance' }, ...Object.fromEntries([...channels.get(t) ?? []].map(ch => [ch, { kind: 'progress' as const, default: 0, about: ch }])) },
  } satisfies Omit<ComponentDef, 'type'>]));

  const clips: Clip[] = draft.clips.map((c, k) => {
    const t = at(c), length = Math.min(LENGTH[c.verb], Math.max(0.05, d - t));
    return { id: `d${k + 1}`, target: c.target, verb: c.verb, ...(c.channel && { channel: c.channel }), ...(c.to !== undefined && { to: c.to }), start: { at: r3(t) }, length: r3(length), ease: 'eout', by: 'model' };
  });
  return { scene: scene.id, length: r3(d), instances, clips, components, made: { by: 'draft', at: 0, notes: 'The planner\'s draft, laid out by rule: placeholders until a take plays.' } };
}
