// The sketch as still pictures: what each scene shows in the Images view, one picture per beat, placed by the chat
// (set_stills: pictures drawn from its code, or one of its sketches), and the versions of them kept to go back to.
import { existsSync } from 'node:fs';
import { copyFile, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { MAX_STILLS_VERSIONS, type SceneStills, type StillFrame, type StillsVersion, type StoryboardDoc, type StoryStills } from '../src/storyboard/types.ts';
import { shownVersion, stillsCount } from '../src/storyboard/stills-versions.ts';
import { DATA_ROOT } from './paths.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { fail } from './http.ts';

export const STILLS_DIR = path.join(DATA_ROOT, 'renders', 'stills');

/** Show another of a beat's variations. */
export async function pickStill(board: string, scene: string, k: number, file: string) {
  const saved = await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const kept = doc.stills?.scenes[scene], frame = kept?.frames[k];
    if (!kept || !frame || !(frame.options ?? [frame.file]).includes(file)) throw fail(400, 'Not a variation of that beat.');
    if (frame.file === file) return doc;
    return { ...doc, stills: { ...doc.stills!, scenes: { ...doc.stills!.scenes, [scene]: { ...kept, frames: kept.frames.map((f, j) => j === k ? { ...f, file } : f) } } } };
  });
  return saved.doc;
}

/**
 * Show these pictures as a scene's stills, in place of what was drawn (or none, with null): pictures the chat drew,
 * already in the board's stills folder. The stills they replace keep their files, so the change can be taken back
 * by putting them back. Returns what the scene had.
 */
export async function setSceneStills(board: string, scene: string, next: SceneStills | null): Promise<{ doc: StoryboardDoc; was: SceneStills | null }> {
  const dir = path.join(STILLS_DIR, board);
  for (const file of [...(next?.frames ?? []).map(f => f.file), ...(next?.code ? [next.code] : [])]) {
    if (path.basename(file) !== file || !existsSync(path.join(dir, file))) throw fail(400, `No still "${file}" in this storyboard's stills.`);
  }
  let was: SceneStills | null = null;
  const saved = await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    if (!doc.scenes.some(s => s.id === scene)) throw fail(400, `No scene "${scene}".`);
    was = doc.stills?.scenes[scene] ?? null;
    const { [scene]: _, ...rest } = doc.stills?.scenes ?? {};
    const scenes = next ? { ...rest, [scene]: next } : rest;
    return { ...doc, stills: { model: doc.stills?.model ?? next?.model ?? 'chat', at: Date.now(), scenes } };
  });
  return { doc: saved.doc, was };
}

/** The code a scene's stills were drawn from by the chat, if they were: draw(c, s, d) over the whole scene. */
export async function stillsCode(board: string, scene: string): Promise<string | null> {
  const file = (await readStoryboard(board)).stills?.scenes[scene]?.code;
  return file ? readFile(path.join(STILLS_DIR, board, file), 'utf8').catch(() => null) : null;
}

// ---------------------------------------------------------------------------------------------------------------
// Versions: sets of stills saved to go back to (src/storyboard/stills-versions.ts).

/** A picture's name tagged as a version's copy (v<id>) or as put back from one (r<stamp>): "nvidia-drop-0-x__v1a2b.png". */
const tagged = (file: string, tag: string) => { const ext = path.extname(file); return `${file.slice(0, file.length - ext.length).replace(/__[vr][a-z0-9]+$/, '')}__${tag}${ext}`; };

/** A set of stills with copies of its pictures under tagged names; a picture that is gone already stays as it was. */
async function copySet(board: string, stills: StoryStills, tag: string): Promise<{ stills: StoryStills; files: string[] }> {
  const dir = path.join(STILLS_DIR, board), files: string[] = [];
  const copy = async (file: string) => {
    if (!existsSync(path.join(dir, file))) return file;
    const to = tagged(file, tag);
    await copyFile(path.join(dir, file), path.join(dir, to));
    files.push(to);
    return to;
  };
  const scenes: Record<string, SceneStills> = {};
  try {
    for (const [id, scene] of Object.entries(stills.scenes)) {
      const frames: StillFrame[] = [];
      for (const f of scene.frames) {
        const options = f.options ? await Promise.all(f.options.map(copy)) : undefined;
        const k = f.options?.indexOf(f.file) ?? -1;
        frames.push({ ...f, file: options && k >= 0 ? options[k] : await copy(f.file), ...(options && { options }) });
      }
      scenes[id] = { ...scene, frames, ...(scene.code && { code: await copy(scene.code) }) };
    }
  } catch (e) {
    await Promise.all(files.map(f => rm(path.join(dir, f), { force: true })));
    throw fail(500, `A picture of the stills could not be copied: ${(e as Error).message}`);
  }
  return { stills: { ...stills, scenes }, files };
}

/** Save the stills shown now as a version, with copies of their pictures. */
export async function saveStillsVersion(board: string, name?: string): Promise<{ doc: StoryboardDoc; version: StillsVersion }> {
  const doc = await readStoryboard(board), versions = doc.stillsVersions ?? [];
  if (!doc.stills || !stillsCount(doc.stills).frames) throw fail(400, 'There are no stills to save yet.');
  const same = shownVersion(doc.stills, versions);
  if (same) throw fail(409, `These stills are saved already, as “${same.name}”.`);
  if (versions.length >= MAX_STILLS_VERSIONS) throw fail(409, `A storyboard keeps at most ${MAX_STILLS_VERSIONS} versions of its stills: delete one first.`);
  const id = Date.now().toString(36), { stills, files } = await copySet(board, doc.stills, `v${id}`);
  const version: StillsVersion = { id, name: name?.replace(/\s+/g, ' ').trim().slice(0, 80) || `Version ${versions.length + 1}`, at: Date.now(), stills };
  try {
    const saved = await updateStoryboard(board, d => {
      if (!d) throw fail(404, `No storyboard "${board}".`);
      return { ...d, stillsVersions: [version, ...(d.stillsVersions ?? [])] };
    });
    return { doc: saved.doc, version };
  } catch (e) { await Promise.all(files.map(f => rm(path.join(STILLS_DIR, board, f), { force: true }))); throw e; }
}

/**
 * Show a version's stills again, as copies of its pictures (it stays as it is). The stills shown before are saved as
 * a version first unless they are one already, so going back loses nothing.
 */
export async function useStillsVersion(board: string, id: string): Promise<{ doc: StoryboardDoc; kept?: StillsVersion }> {
  const doc = await readStoryboard(board), version = doc.stillsVersions?.find(v => v.id === id);
  if (!version) throw fail(404, 'No such version of the stills.');
  const kept = doc.stills && stillsCount(doc.stills).frames && !shownVersion(doc.stills, doc.stillsVersions)
    ? (await saveStillsVersion(board, `Before “${version.name}”`)).version : undefined;
  const { stills, files } = await copySet(board, version.stills, `r${Date.now().toString(36)}`);
  try {
    const saved = await updateStoryboard(board, d => {
      if (!d) throw fail(404, `No storyboard "${board}".`);
      return { ...d, stills };
    });
    return { doc: saved.doc, ...(kept && { kept }) };
  } catch (e) { await Promise.all(files.map(f => rm(path.join(STILLS_DIR, board, f), { force: true }))); throw e; }
}

export async function renameStillsVersion(board: string, id: string, name: string): Promise<StoryboardDoc> {
  const clean = name.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!clean) throw fail(400, 'Give the version a name.');
  return (await updateStoryboard(board, d => {
    if (!d?.stillsVersions?.some(v => v.id === id)) throw fail(404, 'No such version of the stills.');
    return { ...d, stillsVersions: d.stillsVersions.map(v => (v.id === id ? { ...v, name: clean } : v)) };
  })).doc;
}

/** Delete a version and its own copies of the pictures. The stills shown now are not touched. */
export async function removeStillsVersion(board: string, id: string): Promise<StoryboardDoc> {
  let gone: StillsVersion | undefined;
  const saved = await updateStoryboard(board, d => {
    gone = d?.stillsVersions?.find(v => v.id === id);
    if (!d || !gone) throw fail(404, 'No such version of the stills.');
    return { ...d, stillsVersions: d.stillsVersions!.filter(v => v.id !== id) };
  });
  const files = Object.values(gone!.stills.scenes).flatMap(s => [...s.frames.flatMap(f => f.options ?? [f.file]), ...(s.code ? [s.code] : [])]).filter(f => f.includes(`__v${id}.`));
  await Promise.all(files.map(f => rm(path.join(STILLS_DIR, board, f), { force: true })));
  return saved.doc;
}

/** A still's file, checked to be one of the board's. */
export async function stillFile(board: string, file: string) {
  if (!/^[\w.-]+\.(png|jpe?g|webp)$/.test(file)) throw fail(400, 'Not a still.');
  await readStoryboard(board);
  return path.join(STILLS_DIR, board, file);
}
