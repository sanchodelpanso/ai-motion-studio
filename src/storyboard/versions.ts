// Versions of a stretch of the video: other ways to tell an opening, a section or the whole thing, written by a model
// from the creator's direction (tools/scene-versions.ts), from the hooks picked on New storyboard, or proposed by the
// opening and closing specialists. A set holds the versions of one stretch. The version playing has its scenes in
// the board's own, in their place in the whole video, so everything that reads the board (the voice, the sketch,
// the 2D looks, the Editor) plays it as it plays any scene. The others wait in the set under scene ids of their own,
// so the voice, sketches and drawings made for them stay theirs while another plays, and come back with them.
// Playing another version swaps the stretch: the scenes playing go back into the version that played them (with any
// edit made meanwhile), the other version's take their place, and the board is laid end to end again. Keeping one
// drops the rest.
import { boardPrompt, normalizeStretch, sceneForPrompt, type BoardRequest } from './generate.ts';
import { graphBoardPrompt, graphSceneForPrompt, normalizeGraphStretch, type GraphBoardRequest } from './graph-plan.ts';
import { MAX_NOTE_CHARS, durationOf, isPause, narrationLine, pad2, spokenWords, type SceneVersion, type SpokenPart, type StoryboardDoc, type StoryScene, type VersionAuthor, type VersionSet } from './types.ts';

/** What to write: the stretch by its first and last scene, one direction for each version, and the engine. */
export interface VersionsRun {
  from: string;
  to: string;
  directions: string[];
  /** What to call the stretch, when it is new; left out, it is named from where it is (stretchTitle). */
  title?: string;
  engine?: 'claude' | 'codex' | 'gemini';
  model?: string;
  effort?: string;
}

/** Whether versions are being written for a board, how the last run ended, and what it added. */
export interface VersionsStatus { writing: boolean; failed?: { at: number; error: string }; wrote?: { at: number; set: string; count: number } }

/** The most versions one stretch keeps. */
export const MAX_VERSIONS = 6;
/** The most a model writes in one go. */
export const MAX_WRITTEN = 3;
/** The longest name a version has. */
export const MAX_VERSION_LABEL = 60;

const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
const ms = (n: number) => Math.round(n * 1000) / 1000;

/** The version of a set that is playing. */
export const playing = (set: VersionSet) => set.versions.find(v => v.id === set.active) ?? set.versions[0];

/**
 * Where a set's playing version sits in the board: the index of its first and last scene. Null once the plan has
 * moved on from it (a scene of it removed, or another put in between), when it can no longer be swapped out whole.
 */
export function spanOf(doc: Pick<StoryboardDoc, 'scenes'>, set: VersionSet): { from: number; to: number } | null {
  const ids = playing(set)?.scenes.map(s => s.id) ?? [];
  const from = ids.length ? doc.scenes.findIndex(s => s.id === ids[0]) : -1;
  if (from < 0 || ids.some((id, k) => doc.scenes[from + k]?.id !== id)) return null;
  return { from, to: from + ids.length - 1 };
}

/** The set whose playing version holds this scene, and where that version sits. */
export function setAt(doc: StoryboardDoc, sceneId: string): { set: VersionSet; from: number; to: number } | null {
  for (const set of doc.versions ?? []) {
    const span = spanOf(doc, set);
    if (span && doc.scenes.slice(span.from, span.to + 1).some(s => s.id === sceneId)) return { set, ...span };
  }
  return null;
}

/**
 * The sets playing a version other than the stretch as planned: the rest of the plan was not written around it, so
 * later scenes may repeat what it now tells, or lean on what it no longer says, until the plan is regenerated (which
 * settles the set: see keepRegeneration).
 */
export const unfitted = (doc: StoryboardDoc) => (doc.versions ?? []).filter(set => set.active !== set.versions[0]?.id && !!spanOf(doc, set));

/** What to ask of a regeneration so the plan follows from the versions playing: their first scene kept, the rest free to follow. */
export function fitInstruction(doc: StoryboardDoc): string {
  const sets = unfitted(doc);
  if (!sets.length) return '';
  return `${sets.map(set => { const v = playing(set), first = scenesOf(doc, set, v)[0]; return `${set.title} now plays the version "${v.label}"${v.note ? ` (${v.note})` : ''}: keep its first scene, "${first?.title}", as written`; }).join('; ')}. Everything after it, the rest of that stretch included, may change so the whole video follows from it: a later scene that tells again what it already told becomes a short callback, a later scene that relies on something it no longer says gets that said where it is needed, and its promises are paid off.`;
}

/** The sets the plan has moved on from: their playing version is no longer in one piece where it was. */
export const detachedSets = (doc: StoryboardDoc) => (doc.versions ?? []).filter(set => !spanOf(doc, set));

/** A version's scenes as they are now: the board's for the one playing, its own for the others. */
export function scenesOf(doc: StoryboardDoc, set: VersionSet, version: SceneVersion): StoryScene[] {
  const span = version.id === set.active ? spanOf(doc, set) : null;
  return span ? doc.scenes.slice(span.from, span.to + 1) : version.scenes;
}

/** Scenes laid end to end from the start of the video, each as long as it is. */
export function laidEnd(scenes: StoryScene[]): { scenes: StoryScene[]; duration: number } {
  let at = 0;
  const out = scenes.map(s => { const start = at; at = ms(start + durationOf(s)); return { ...s, start, end: at }; });
  return { scenes: out, duration: at };
}

/** What a stretch is called: the opening, the close, the chapter it is exactly, or its scene numbers. */
export function stretchTitle(doc: StoryboardDoc, from: number, to: number): string {
  if (from === 0 && to === doc.scenes.length - 1) return 'The whole video';
  const chapter = doc.chapters.find(c => doc.scenes.findIndex(s => s.chapter === c.id) === from && doc.scenes.findLastIndex(s => s.chapter === c.id) === to);
  if (from === 0) return chapter ? `Opening · ${chapter.title}` : 'Opening';
  if (to === doc.scenes.length - 1) return chapter ? `Close · ${chapter.title}` : 'Close';
  if (chapter) return chapter.title;
  return from === to ? `Scene ${pad2(from + 1)}` : `Scenes ${pad2(from + 1)}–${pad2(to + 1)}`;
}

/** The video's opening, to try versions of it: its first chapter while that is a few short scenes, else its first scene. */
export function openingStretch(doc: StoryboardDoc): { from: number; to: number } {
  let to = 0;
  while (to + 1 < doc.scenes.length && doc.scenes[to + 1].chapter === doc.scenes[0].chapter) to++;
  const seconds = doc.scenes.slice(0, to + 1).reduce((t, s) => t + durationOf(s), 0);
  return to < 4 && to < doc.scenes.length - 1 && seconds <= 90 ? { from: 0, to } : { from: 0, to: 0 };
}

/** Every scene id the board uses: its own scenes', and those of every version waiting in a set. */
export function sceneIds(doc: StoryboardDoc): Set<string> {
  return new Set([...doc.scenes.map(s => s.id), ...(doc.versions ?? []).flatMap(set => set.versions.flatMap(v => v.scenes.map(s => s.id)))]);
}

/** A version as it is written, before it joins a set. */
export interface NewVersion { label: string; note?: string; author: VersionAuthor; scenes: StoryScene[]; guidance?: SceneVersion['guidance'] }

/**
 * Versions added to the stretch from scene `from` to scene `to`: beside the others of the set that holds exactly
 * that stretch, or in a new set whose first version is the stretch as it is ("As planned"), playing. The new ones
 * wait; nothing in the board's scenes changes. A stretch that overlaps another set's is refused: keep a version there
 * first. Every scene gets an id of its own: no scene of the board or of another version shares it.
 */
export function addVersions(doc: StoryboardDoc, from: number, to: number, added: NewVersion[], o: { now: number; title?: string }): { doc?: StoryboardDoc; set?: VersionSet; error?: string } {
  if (!(from >= 0 && to < doc.scenes.length && from <= to)) return { error: 'That stretch is not in the plan.' };
  if (!added.length || added.some(v => !v.scenes.length)) return { error: 'A version needs at least one scene.' };
  const sets = doc.versions ?? [];
  const same = sets.find(set => { const span = spanOf(doc, set); return span?.from === from && span.to === to; });
  const overlaps = sets.find(set => { const span = spanOf(doc, set); return set !== same && !!span && span.from <= to && span.to >= from; });
  if (overlaps) return { error: `Scenes ${from + 1}–${to + 1} overlap the versions of "${overlaps.title}": keep one of those first.` };
  const taken = sceneIds(doc);
  const fresh = added.map((v): SceneVersion => ({
    id: newId(), label: v.label.trim().slice(0, MAX_VERSION_LABEL) || 'Version', ...(v.note?.trim() && { note: v.note.trim().slice(0, MAX_NOTE_CHARS) }), author: v.author,
    scenes: v.scenes.map(s => { let id = s.id; for (let n = 2; taken.has(id); n++) id = `${s.id.slice(0, 36)}-${n}`; taken.add(id); return id === s.id ? s : { ...s, id }; }),
    at: o.now, ...(v.guidance && { guidance: v.guidance }),
  }));
  let set: VersionSet;
  if (same) set = { ...same, versions: [...same.versions, ...fresh] };
  else {
    const planned: SceneVersion = { id: newId(), label: 'As planned', author: 'plan', scenes: doc.scenes.slice(from, to + 1), at: o.now };
    set = { id: newId(), title: o.title?.trim() || stretchTitle(doc, from, to), active: planned.id, versions: [planned, ...fresh], at: o.now };
  }
  if (set.versions.length > MAX_VERSIONS) return { error: `A stretch keeps at most ${MAX_VERSIONS} versions: drop one first.` };
  return { doc: { ...doc, versions: same ? sets.map(s => s === same ? set : s) : [...sets, set] }, set };
}

/**
 * The board with `versionId` playing in place of the version that was: the stretch's scenes as they are now go back
 * into the version that played them, the other's take their place, and the board is laid end to end again.
 */
export function playVersion(doc: StoryboardDoc, setId: string, versionId: string): { doc?: StoryboardDoc; error?: string } {
  const set = doc.versions?.find(s => s.id === setId), version = set?.versions.find(v => v.id === versionId);
  if (!set || !version) return { error: 'That version is gone. Reload the page.' };
  if (set.active === versionId) return { doc };
  const span = spanOf(doc, set);
  if (!span) return { error: `The plan has changed around the versions of "${set.title}", so they cannot be swapped in any more: remove them, or keep the one playing.` };
  const outside = new Set([...doc.scenes.slice(0, span.from), ...doc.scenes.slice(span.to + 1)].map(s => s.id));
  if (version.scenes.some(s => outside.has(s.id))) return { error: `A scene of "${version.label}" has the id of a scene elsewhere in the plan.` };
  const now = doc.scenes.slice(span.from, span.to + 1);
  const laid = laidEnd([...doc.scenes.slice(0, span.from), ...version.scenes, ...doc.scenes.slice(span.to + 1)]);
  const versions = set.versions.map(v => v.id === set.active ? { ...v, scenes: now } : v);
  return { doc: { ...doc, ...laid, versions: doc.versions!.map(s => s.id === setId ? { ...set, active: versionId, versions } : s) } };
}

/** The board without set `setId`: its playing version stays where it is, the others go. */
export function removeSet(doc: StoryboardDoc, setId: string): StoryboardDoc {
  const rest = (doc.versions ?? []).filter(s => s.id !== setId);
  const { versions: _, ...board } = doc;
  return rest.length ? { ...board, versions: rest } : board;
}

/** Keep one version: it plays, if it does not yet, and the set goes with the others. */
export function keepVersion(doc: StoryboardDoc, setId: string, versionId: string): { doc?: StoryboardDoc; error?: string } {
  const played = playVersion(doc, setId, versionId);
  return played.doc ? { doc: removeSet(played.doc, setId) } : played;
}

/** Drop a version that is not playing. A set left with only the version playing goes too. */
export function dropVersion(doc: StoryboardDoc, setId: string, versionId: string): { doc?: StoryboardDoc; error?: string } {
  const set = doc.versions?.find(s => s.id === setId);
  if (!set?.versions.some(v => v.id === versionId)) return { error: 'That version is gone. Reload the page.' };
  if (set.active === versionId) return { error: 'This version is playing: play another first, or keep this one.' };
  const versions = set.versions.filter(v => v.id !== versionId);
  return { doc: versions.length > 1 ? { ...doc, versions: doc.versions!.map(s => s.id === setId ? { ...set, versions } : s) } : removeSet(doc, setId) };
}

/** A version under a new name. */
export function renameVersion(doc: StoryboardDoc, setId: string, versionId: string, label: string): { doc?: StoryboardDoc; error?: string } {
  const set = doc.versions?.find(s => s.id === setId), name = label.trim().slice(0, MAX_VERSION_LABEL);
  if (!set?.versions.some(v => v.id === versionId)) return { error: 'That version is gone. Reload the page.' };
  if (!name) return { error: 'A version needs a name.' };
  return { doc: { ...doc, versions: doc.versions!.map(s => s.id === setId ? { ...set, versions: set.versions.map(v => v.id === versionId ? { ...v, label: name } : v) } : s) } };
}

const firstSaid = (s: StoryScene) => (s.narration.find(n => !isPause(n)) as SpokenPart | undefined)?.say ?? '';
const lastSaid = (s: StoryScene) => (s.narration.findLast(n => !isPause(n)) as SpokenPart | undefined)?.say ?? '';

/**
 * One version of the stretch from scene `from` to scene `to`, written from `direction`: the plan around it, the
 * stretch as it is, the versions it has already (so this one takes another way), and what it must keep so the rest
 * of the plan still follows.
 */
export function versionPrompt(request: BoardRequest, doc: StoryboardDoc, from: number, to: number, o: { direction: string; others: { label: string; note?: string }[] }): string {
  const stretch = doc.scenes.slice(from, to + 1), before = doc.scenes[from - 1], after = doc.scenes[to + 1];
  const seconds = stretch.reduce((t, s) => t + durationOf(s), 0), words = stretch.reduce((n, s) => n + spokenWords(s.narration), 0);
  const outline = doc.scenes.map((x, i) => `${i >= from && i <= to ? '→' : ' '} ${pad2(i + 1)} "${x.id}" ${x.title}${x.purpose ? ` (purpose: ${x.purpose})` : ''}: ${narrationLine(x.narration)}`).join('\n');
  const keeps = [...new Set(stretch.flatMap(s => s.establishes ?? []))], graph = doc.plan === 'graph';
  return [
    graph ? graphBoardPrompt(request as GraphBoardRequest, 'revise') : boardPrompt(request, 'revise'),
    doc.entities?.length ? `THE ENTITIES\n${doc.entities.map(e => `- "${e.id}" ${e.name}: ${e.means}${e.states?.length ? ` (states: ${e.states.join(', ')})` : ''}`).join('\n')}` : '',
    `THE PLAN (the stretch to tell another way is marked →)\n${outline}`,
    `THE STRETCH AS IT IS: ${from === to ? `scene ${from + 1}` : `scenes ${from + 1}–${to + 1}`}, about ${Math.round(seconds)} s and ${words} words of narration\n${JSON.stringify(graph ? stretch.map(graphSceneForPrompt) : stretch.map(sceneForPrompt), null, 1)}`,
    o.others.length ? `ITS OTHER VERSIONS SO FAR (yours takes a different way from each)\n${o.others.map(v => `- ${v.label}${v.note ? `: ${v.note}` : ''}`).join('\n')}` : '',
    `WHAT THIS VERSION TRIES\n${o.direction.trim()}`,
    `Write one version of this stretch from that direction. It replaces the whole stretch and plays in its place in the video:
- It starts from what comes before it: ${before ? `the scene before ends "${lastSaid(before)}"` : 'nothing, since it opens the video'}. It hands over to what comes after it, as that is now: ${after ? `the scene after starts "${firstSaid(after)}"` : 'nothing, since it closes the video'}.
- It keeps what the rest of the plan relies on from this stretch, unless the direction changes it: ${keeps.length ? keeps.map(e => `"${e}"`).join('; ') : 'what its scenes establish'}.
- It takes its own approach, not the stretch's in other words. It runs about as long as the stretch, within a fifth, unless the direction asks otherwise; it may use more scenes or fewer.
- Every rule of the plan holds: scene ids of its own (lowercase-with-dashes) that no scene of the plan uses, ${graph ? 'narration as one text with its tags, nodes of the types in THE ENTITIES' : 'narration as new sentences, beats that land with them, entities from THE ENTITIES, "keep" lines'}, and only facts that are true.
Reply with one JSON object, nothing else:
{"label": "two to four words that name its approach", "approach": "one sentence: what it tries, and why it may work better", "scenes": [ its scenes, in the form the plan is written in ]}`,
  ].filter(Boolean).join('\n\n');
}

/** A version as a model wrote it: its name, what it tries and its scenes, cleaned up to stand in for the stretch. */
export function readVersion(raw: unknown, doc: StoryboardDoc, from: number, taken: Set<string>): { version?: { label: string; note?: string; scenes: StoryScene[] }; errors: string[] } {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const label = typeof r.label === 'string' ? r.label.trim().slice(0, MAX_VERSION_LABEL) : '', first = doc.scenes[from];
  const { scenes, errors } = doc.plan === 'graph'
    ? normalizeGraphStretch(r.scenes, doc, { start: first.start, chapter: first.chapter, taken })
    : normalizeStretch(r.scenes, doc, { start: first.start, chapter: first.chapter, category: first.category, taken });
  if (!label) errors.unshift('"label" names the version in two to four words.');
  if (errors.length) return { errors };
  return { version: { label, ...(typeof r.approach === 'string' && r.approach.trim() && { note: r.approach.trim().slice(0, MAX_NOTE_CHARS) }), scenes }, errors };
}
