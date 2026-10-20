// What a 2D run holds while it goes (tools/look2d-job.ts), so runs on other scenes go side by side: a comment
// applied on one scene, a scene built on another, a try of a new look. A run holds the scenes it draws in its look,
// and the scene before each cut it connects (it reads that one's drawing); one that writes the look's shared parts
// (its direction, style or objects), or produces the whole video in it, holds the whole look.
import type { Look2DJob } from './api.ts';
import { pad2, type StoryboardDoc } from './types.ts';

export interface Look2DClaim { look: string; whole: boolean; scenes: string[] }

/** Two claims meet when they are on one look and either holds it whole, or they share a scene. */
export const clash = (a: Look2DClaim, b: Look2DClaim) => a.look === b.look && (a.whole || b.whole || a.scenes.some(s => b.scenes.includes(s)));

/** The run going that a run claiming `claim` would meet, if any. */
export const clashingRun = <J extends Pick<Look2DJob, 'look' | 'claim'>>(jobs: J[], claim: Look2DClaim): J | undefined =>
  jobs.find(j =>clash(j.claim ?? { look: j.look, whole: true, scenes: [] }, claim));

/** The scenes `ids`, with the scene before each when its cut is connected. */
export function withCutsBefore(doc: StoryboardDoc, ids: string[], cuts: string[] = ids): string[] {
  const before = cuts.flatMap(id => { const i = doc.scenes.findIndex(s => s.id === id); return i > 0 ? [doc.scenes[i - 1].id] : []; });
  return [...new Set([...ids, ...before])];
}

/** Why a run is held back by `job`, in words for the creator. */
export function clashText(doc: StoryboardDoc, job: Pick<Look2DJob, 'name' | 'claim'>, claim: Look2DClaim): string {
  const held = job.claim;
  if (!held || held.whole) return `“${job.name}” is being drawn as a whole (its style, direction or every scene): wait for it or stop it.`;
  if (claim.whole) return `This works on the whole look, and “${job.name}” is drawing in it now: wait for it or stop it.`;
  const shared = held.scenes.filter(s => claim.scenes.includes(s)).map(id => `SC ${pad2(doc.scenes.findIndex(s => s.id === id) + 1)}`);
  return `${shared.join(', ')} ${shared.length === 1 ? 'is' : 'are'} being drawn in “${job.name}” by another run: wait for it or stop it.`;
}

/** Why a run claiming `claim` cannot start beside the runs going, or '' when it can. */
export function blockedBy(doc: StoryboardDoc, jobs: Pick<Look2DJob, 'look' | 'name' | 'claim'>[], claim: Look2DClaim): string {
  const j = clashingRun(jobs, claim);
  return j ? clashText(doc, j, claim) : '';
}
