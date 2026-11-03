// Boards from before narration parts had ids, brought up to date as they are read. A sentence string becomes one
// part per sentence and a pause gets an id; ids come from position (m1, m2… within the scene), so every read of the
// unchanged file gives the same ids, and the first write saves them. Reading never writes: a board nobody edits
// (the Session 0 baseline) stays as it is on disk. Cues get the part they land with, marked inferred, and the
// sketches and looks drawn for the scene keep matching it: the upgrade changes how the scene is written, not
// what it says.
import { contentHash, legacyContentHash } from './content-hash.ts';
import { SENTENCE_BREAK, beatsOf, partAt, type Cue, type NarrationItem, type StoryboardDoc, type StoryScene } from './types.ts';

type LegacyItem = string | { id?: unknown; pause?: unknown; say?: unknown; [k: string]: unknown };

/**
 * Cues saved as [time, text, null] lose the null: a voice run once wrote an unanchored cue that way, and a board
 * holding one could not be read. The content hashes do not see anchors, so nothing drawn for the scene goes stale.
 */
function withoutNullAnchors(s: StoryScene): StoryScene {
  const broken = (c: unknown) => Array.isArray(c) && c.length > 2 && c[2] === null;
  const fix = (cues?: Cue[]) => cues?.some(broken) ? cues.map(c => broken(c) ? [c[0], c[1]] as Cue : c) : cues;
  const beats = fix(s.beats), type = fix(s.type), sfx = fix(s.sfx);
  return beats === s.beats && type === s.type && sfx === s.sfx ? s : { ...s, ...(beats && { beats }), ...(type && { type }), ...(sfx && { sfx }) };
}

const needsIds = (narration: LegacyItem[]) => narration.some(n => typeof n === 'string' || !n || typeof n !== 'object' || typeof n.id !== 'string');

/** A scene with ids on its narration and anchors on its cues; the same scene when it already has them. */
function upgradeScene(s: StoryScene): StoryScene {
  const raw = s.narration as unknown as LegacyItem[];
  if (!Array.isArray(raw) || !needsIds(raw)) return s;
  const taken = new Set(raw.flatMap(n => n && typeof n === 'object' && typeof n.id === 'string' ? [n.id] : []));
  let n = 0;
  const next = () => { do n++; while (taken.has(`m${n}`)); return `m${n}`; };
  const narration: NarrationItem[] = raw.flatMap((item): NarrationItem[] => {
    if (typeof item === 'string') return item.split(SENTENCE_BREAK).map(t => t.trim()).filter(Boolean).map(say => ({ id: next(), say }));
    if (!item || typeof item !== 'object') return [];
    const id = typeof item.id === 'string' ? item.id : next();
    if (typeof item.pause === 'string') return [{ ...item, id, pause: item.pause } as NarrationItem];
    return typeof item.say === 'string' ? [{ ...item, id, say: item.say } as NarrationItem] : [];
  });
  const upgraded: StoryScene = { ...s, narration };
  // Cues land with the part their time falls in, by the same estimate the page has timed them with.
  const anchor = (cues: Cue[] | undefined) => cues?.map((c): Cue => {
    if (c[2]) return c;
    const part = partAt(upgraded, c[0]);
    return part ? [c[0], c[1], { part: part.id, inferred: true }] : c;
  });
  return {
    ...upgraded,
    ...(s.beats && { beats: anchor(s.beats) }),
    // A scene planned with visuals only has its beats in them; they are written out as beats once anchored.
    ...(!s.beats?.length && beatsOf(s).length && { beats: anchor(beatsOf(s)) }),
    ...(s.type && { type: anchor(s.type) }),
  };
}

/** The board as it is read: narration parts with ids, the hashes drawn for its scenes moved with them. */
export function upgradeStoryboard(raw: unknown): unknown {
  const d = raw as StoryboardDoc;
  if (!d || typeof d !== 'object' || !Array.isArray(d.scenes)) return raw;
  const legacyVoice = d.voice && (d.voice as { engine?: string }).engine === 'macos';
  const voice = legacyVoice ? { ...d.voice, engine: 'silero' as const, voice: 'mykyta' } : d.voice;
  const moved = new Map<string, { from: string; to: string }>();
  let repaired = false;
  const scenes = d.scenes.map(s => {
    if (!s || typeof s !== 'object') return s;
    const whole = withoutNullAnchors(s), next = upgradeScene(whole);
    if (whole !== s) repaired = true;
    if (next !== whole) moved.set(s.id, { from: legacyContentHash(s), to: contentHash(next) });
    return next;
  });
  if (!moved.size && !legacyVoice && !repaired) return raw;
  const rehash = (id: string, hash: string) => { const m = moved.get(id); return m && m.from === hash ? m.to : hash; };
  return {
    ...d,
    scenes,
    ...(legacyVoice && { voice }),
    ...(d.mockPlan && { mockPlan: { ...d.mockPlan, scenes: Object.fromEntries(Object.entries(d.mockPlan.scenes ?? {}).map(([id, e]) => [id, e && typeof e === 'object' ? { ...e, hash: rehash(id, e.hash) } : e])) } }),
    ...(d.looks2d && { looks2d: d.looks2d.map(l => l && typeof l === 'object' && l.scenes ? { ...l, scenes: Object.fromEntries(Object.entries(l.scenes).map(([id, x]) => [id, x && typeof x === 'object' ? { ...x, hash: rehash(id, x.hash) } : x])) } : l) }),
  };
}
