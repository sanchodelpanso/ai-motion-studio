// Keeps voice-synced scenes on their words (docs/vo-sync-plan.md, VS-08). After a voice job or an edit to the cut, each
// synced scene whose sentences moved or changed is solved again: its anchors found again on their words, any new clip
// aligned, its windows baked into its code again and the clock the layout gave it dropped. A scene only needs this when
// its voice, its drawing or a clock changed since it was solved. The sync data is in storyboards/sync/<board>.json.
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { narrationClipId } from '../src/storyboard/narration.ts';
import { SYNC, anchorAt, bakeSync, clipWord, reattachAnchors, solveSync, splitMoments, stripSync, type SceneSync } from '../src/storyboard/sync.ts';
import { durationOf, isPause, type StoryboardDoc, type StoryScene } from '../src/storyboard/types.ts';
import { codeKey } from '../src/storyboard/voice-timing.ts';
import { alignmentWords } from '../src/voice/alignment.ts';
import { findEvents, frozenStretches } from './look2d/events.ts';
import { STORYBOARDS_DIR, readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { alignClips } from './voice-align.ts';
import { alignFile, boardVoiceDir } from './voice.ts';

export interface SyncStore { look: string; scenes: Record<string, SceneSync> }
const storePath = (board: string) => path.join(STORYBOARDS_DIR, 'sync', `${board}.json`);
export async function readSyncStore(board: string): Promise<SyncStore | null> {
  try { return { look: '', ...JSON.parse(await readFile(storePath(board), 'utf8')) }; } catch { return null; }
}
export async function writeSyncStore(board: string, store: SyncStore) {
  await mkdir(path.dirname(storePath(board)), { recursive: true });
  await writeFile(storePath(board), `${JSON.stringify(store, null, 1)}\n`);
}

/** The voice a scene is laid out on, as a solve remembers it: its sentences, and where each starts and ends. */
export const voiceOf = (scene: StoryScene) => codeKey(`${scene.voiceTiming?.signature ?? ''}|${JSON.stringify(scene.voiceTiming?.parts ?? [])}`);

/** The look the board's synced scenes are drawn in: the one the store names, else the board's first canvas look. */
const lookOf = (doc: StoryboardDoc, store: SyncStore) => doc.looks2d?.find(l => l.id === store.look) ?? doc.looks2d?.find(l => !l.graph && l.style.trim());

/** Why a synced scene needs solving again, or null when it is as it was solved. */
export function staleness(doc: StoryboardDoc, store: SyncStore, id: string): string | null {
  const scene = doc.scenes.find(s => s.id === id), sync = store.scenes[id], code = lookOf(doc, store)?.scenes[id]?.code;
  if (!scene || !code) return null;
  if (codeKey(stripSync(code)) !== sync.code) return 'its drawing changed';
  if (!scene.voiceTiming || voiceOf(scene) !== sync.solved?.voice) return 'its voice changed';
  if (!code.includes('// ===== voice sync')) return 'it has no sync baked in';
  if (scene.visualClocks?.some(c => c.code === codeKey(code))) return 'the layout gave it a clock';
  return null;
}

/**
 * One synced scene solved on its voice as it is now: its drawing's events found again if its code changed, its anchors
 * found again on their words, each anchored moment moved onto its word. Returns the code to save and the sync as solved.
 */
export function solveSynced(doc: StoryboardDoc, store: SyncStore, id: string): { code: string; sync: SceneSync; frozen: [number, number][] } {
  const look = lookOf(doc, store), scene = doc.scenes.find(s => s.id === id), was = store.scenes[id];
  if (!look || !scene) throw new Error(`No drawn scene "${id}".`);
  const drawn = stripSync(look.scenes[id].code), duration = durationOf(scene), voiceDir = boardVoiceDir(doc.id);
  let { events, moments } = was;
  if (codeKey(drawn) !== was.code) ({ events, moments } = findEvents(look.style, drawn, was.drawn));
  const says = new Map(scene.narration.flatMap(n => isPause(n) ? [] : [[n.id, n.say] as [string, string]]));
  const anchors = reattachAnchors(was.anchors, says), live = anchors.filter(a => !a.lost);
  const split = splitMoments(moments, events, live.map(a => a.moment));
  const byKey = new Map(events.map(e => [e.key, e]));
  const at = (a: (typeof live)[number]) => {
    const part = scene.voiceTiming?.parts.find(p => p.id === a.part), file = path.join(voiceDir, alignFile(narrationClipId(id, a.part)));
    if (!part || !existsSync(file)) return null;
    const words = alignmentWords(JSON.parse(readFileSync(file, 'utf8')));
    return anchorAt(part.start, words, clipWord(says.get(a.part) ?? '', a.word, doc.voice?.numbers ?? true), a.edge ?? 'start', a.lead ?? SYNC.lead);
  };
  const targets = live.map(a => ({ a, t: at(a) })).filter((x): x is { a: (typeof live)[number]; t: number } => x.t !== null);
  const solved = solveSync({
    moments: split.map(m => ({ id: m.id, from: m.from, to: m.to, events: m.events.map(k => byKey.get(k)!).filter(Boolean) })),
    anchors: targets.map(({ a, t }) => ({ moment: a.moment, at: t, edge: a.edge ?? 'start', weight: a.by === 'hand' ? 3 : 1 + (a.confidence ?? .5) })),
    duration, drawn: was.drawn,
  });
  const code = bakeSync(drawn, solved.windows, `${solved.windows.size} windows`);
  const frozen = frozenStretches(look.style, code, duration);
  return {
    code, frozen,
    sync: { ...was, code: codeKey(drawn), events, moments: split, anchors, solved: { at: Date.now(), voice: voiceOf(scene), moved: solved.placed, dropped: solved.dropped, still: frozen } },
  };
}

/** An anchor as it is sent: the moment, and the word of a part it lands on. */
export interface AnchorIn { moment: string; part: string; word: number; edge?: 'start' | 'end'; lead?: number }

/**
 * One scene synced from anchors set by hand (VS-11 step 8): its events found in the drawing as it is now, the anchors
 * put on their words, the moments moved onto them. `drawn` is how long the drawing runs in its own seconds (else its
 * clock's, else the store's, else the scene's). With `dry`, only what it would do. Otherwise the baked code is saved
 * as a drawing version (it can be put back), the clock the layout gave the scene dropped, and the sync kept in the
 * store. Runs in the board's queue with resyncBoard, so the store and the board are written one change at a time.
 */
export function syncScene(board: string, id: string, anchorsIn: AnchorIn[], { drawn: drawnIn, dry = false }: { drawn?: number; dry?: boolean } = {}) {
  const run = (running.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    let doc = await readStoryboard(board);
    const store: SyncStore = await readSyncStore(board) ?? { look: doc.look2d ?? '', scenes: {} };
    const scene = doc.scenes.find(s => s.id === id);
    if (!scene) throw Object.assign(new Error(`No scene "${id}".`), { status: 404 });
    const look = lookOf(doc, store), code = look?.scenes[id]?.code;
    if (!look || !code) throw Object.assign(new Error(`"${id}" is not drawn in canvas code.`), { status: 400 });
    if (!store.look) store.look = look.id;
    const says = new Map(scene.narration.flatMap(n => isPause(n) ? [] : [[n.id, n.say] as [string, string]]));
    const anchors: SceneSync['anchors'] = anchorsIn.map(a => {
      const words = (says.get(a.part) ?? '').split(/\s+/).filter(Boolean);
      if (!words.length) throw Object.assign(new Error(`${id}: no sentence "${a.part}".`), { status: 400 });
      if (!Number.isInteger(a.word) || a.word < 0 || a.word >= words.length) throw Object.assign(new Error(`${id}: "${a.part}" has no word ${a.word} (it has ${words.length}).`), { status: 400 });
      return { moment: a.moment, part: a.part, word: a.word, said: words[a.word], by: 'hand' as const, ...(a.edge === 'end' && { edge: 'end' as const }), ...(typeof a.lead === 'number' && { lead: a.lead }) };
    });
    const bare = stripSync(code), was = store.scenes[id];
    const drawn = drawnIn ?? scene.visualClocks?.find(c => c.code === codeKey(code))?.duration ?? was?.drawn ?? durationOf(scene);
    await alignClips(board, { only: [...says.keys()].map(p => narrationClipId(id, p)) });
    doc = await readStoryboard(board);
    const { events, moments, errors } = findEvents(look.style, bare, drawn);
    if (errors.length) throw Object.assign(new Error(`${id}: the drawing failed while its events were found: ${errors[0]}`), { status: 422 });
    const trial: SyncStore = { ...store, scenes: { ...store.scenes, [id]: { code: codeKey(bare), drawn, events, moments, anchors } } };
    const r = solveSynced(doc, trial, id);
    const report = { scene: id, drawn, duration: durationOf(scene), events: events.length, moments: r.sync.moments.length, moved: r.sync.solved!.moved, dropped: r.sync.solved!.dropped, lost: r.sync.anchors.filter(a => a.lost).map(a => a.said), frozen: r.frozen };
    if (dry) return { ...report, saved: false };
    const index = doc.scenes.findIndex(s => s.id === id);
    const { editLook2DSceneCode } = await import('./look2d/looks.ts');
    const saved = await editLook2DSceneCode(board, look.id, id, undefined, r.code, { cut: !!look.scenes[id].connected && index > 0, change: `voice sync: each animation moved onto its word (${anchors.length} anchors, ${r.sync.solved!.moved.length} moments)` });
    const key = codeKey(saved.doc.looks2d!.find(l => l.id === look.id)!.scenes[id].code);
    await updateStoryboard(board, d => ({ ...d!, scenes: d!.scenes.map(s => s.id === id ? { ...s, visualClocks: (s.visualClocks ?? []).filter(c => c.code !== key) } : s) }));
    const now = await readSyncStore(board) ?? store;
    await writeSyncStore(board, { ...now, look: now.look || look.id, scenes: { ...now.scenes, [id]: r.sync } });
    return { ...report, saved: true, warnings: saved.warnings };
  });
  running.set(board, run);
  return run;
}

const running = new Map<string, Promise<unknown>>();
/**
 * Every synced scene of the board that needs it (staleness) solved again and saved, in one write that sets each one's
 * code and drops the clocks the layout gave it. Runs for a board queue one behind the other. Returns what it did.
 */
export function resyncBoard(board: string, { only }: { only?: string[] } = {}) {
  const run = (running.get(board) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const store = await readSyncStore(board);
    if (!store) return { solved: [] as string[], lost: [] as { scene: string; said: string }[], frozen: {} as Record<string, [number, number][]> };
    let doc = await readStoryboard(board);
    const due = Object.keys(store.scenes).filter(id => (!only || only.includes(id)) && staleness(doc, store, id));
    if (!due.length) return { solved: [], lost: [], frozen: {} };
    // New clips get their exact words first (a voice job removes a clip's alignment when it speaks it again).
    const clips = due.flatMap(id => doc.scenes.find(s => s.id === id)?.narration.filter(n => !isPause(n)).map(n => narrationClipId(id, n.id)) ?? []);
    await alignClips(board, { only: clips }).catch(e => console.error(`[sync] ${board}: aligning: ${(e as Error).message}`));
    doc = await readStoryboard(board);
    const look = lookOf(doc, store)!;
    const out = new Map<string, { code: string; was: string }>(), lost: { scene: string; said: string }[] = [], frozen: Record<string, [number, number][]> = {};
    for (const id of due) {
      try {
        const r = solveSynced(doc, store, id);
        out.set(id, { code: r.code, was: look.scenes[id].code });
        store.scenes[id] = r.sync;
        frozen[id] = r.frozen;
        lost.push(...r.sync.anchors.filter(a => a.lost).map(a => ({ scene: id, said: a.said })));
      } catch (e) { console.error(`[sync] ${board}/${id}: ${(e as Error).message}`); }
    }
    await updateStoryboard(board, d => {
      if (!d) throw new Error(`No storyboard "${board}".`);
      const drop = new Map([...out].map(([id, x]) => [id, new Set([codeKey(x.code), ...(x.was.includes('// ===== voice sync') ? [codeKey(x.was)] : [])])]));
      return {
        ...d,
        looks2d: d.looks2d?.map(l => l.id !== look.id ? l : { ...l, scenes: Object.fromEntries(Object.entries(l.scenes).map(([id, s]) => [id, out.has(id) && s.code === out.get(id)!.was ? { ...s, code: out.get(id)!.code } : s])) }),
        scenes: d.scenes.map(s => drop.has(s.id) ? { ...s, visualClocks: (s.visualClocks ?? []).filter(c => !drop.get(s.id)!.has(c.code)) } : s),
      };
    });
    await writeSyncStore(board, store);
    return { solved: [...out.keys()], lost, frozen };
  });
  running.set(board, run);
  return run;
}
