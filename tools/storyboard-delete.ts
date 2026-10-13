// Deleting a storyboard and everything made for it: its source pictures, its assets' pictures, its shots (the scene files named after it, their Blender
// projects and renders), its look tests, its WebGL rerenders, its voice-over and its whole-video sequence. Exported videos stay in
// renders/video, and the scene backups in scenes/.history, so a deleted shot's scene can still be recovered.
import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { shotName } from '../src/storyboard/types.ts';
import { TAKES_DIR, sequenceDir, shotDir } from './blender-shot-store.ts';
import { LOOKS_DIR, LOOK_RENDERS_DIR } from './look-test.ts';
import { RENDERS_DIR, DATA_ROOT, scenePath } from './scene-store.ts';
import { readStoryboard, storyboardPath } from './storyboard-store.ts';
import { revisionsPath } from './plan-review.ts';
import { boardVoiceDir } from './voice.ts';
import { boardSoundDir } from './sound.ts';
import { boardWebglDir } from './webgl-store.ts';
import { boardSourcesDir } from './board-sources.ts';
import { boardAssetsDir } from './asset-job.ts';

/** Delete storyboard `name` and what was made for it; returns the files and folders removed, relative to the project. */
export async function removeStoryboard(name: string): Promise<string[]> {
  const file = storyboardPath(name);
  if (!existsSync(file)) throw Object.assign(new Error(`No storyboard "${name}".`), { status: 404 });
  // A file that no longer reads as a storyboard is still deleted, without shots to follow from it.
  const doc = await readStoryboard(name).catch(() => null);
  // Only shots named after this storyboard: a shot pointed at another scene file leaves that file alone.
  const shots = doc ? doc.scenes.map((_, i) => shotName(doc, i)).filter(n => n.startsWith(`${name}-`)) : [];
  const targets = [
    path.join(RENDERS_DIR, 'review', name), sequenceDir(name), path.join(LOOKS_DIR, name), path.join(LOOK_RENDERS_DIR, name), boardVoiceDir(name), boardSoundDir(name), revisionsPath(name), boardWebglDir(name), boardSourcesDir(name), boardAssetsDir(name),
    ...shots.flatMap(shot => {
      try { return [scenePath(shot), shotDir(shot), path.join(TAKES_DIR, shot), path.join(RENDERS_DIR, shot)]; } catch { return []; }
    }),
  ];
  const removed: string[] = [];
  for (const target of targets) {
    if (!existsSync(target)) continue;
    await rm(target, { recursive: true, force: true });
    removed.push(path.relative(DATA_ROOT, target));
  }
  // The storyboard last, so a delete that fails partway can be run again.
  await rm(file);
  return [...removed, path.relative(DATA_ROOT, file)];
}
