import { compile, formatIssues, outline, sample, validateScene, type Compiled, type SceneDoc, type Validation } from '../src/engine/index.ts';
import { backupScene, readScene, writeScene } from './scene-store.ts';

/** Models sometimes send a scene as a JSON string instead of an object; accept both. */
export function parseSceneInput(input: unknown): { doc?: SceneDoc; error?: string } {
  if (typeof input === 'string') {
    try { return { doc: JSON.parse(input) }; } catch (e) { return { error: `scene is not valid JSON: ${(e as Error).message}` }; }
  }
  if (input && typeof input === 'object' && !Array.isArray(input)) return { doc: input as SceneDoc };
  return { error: 'scene must be a JSON object' };
}

export function report(doc: SceneDoc, v: Validation = validateScene(doc)) {
  const issues = formatIssues(v);
  if (!v.ok) return { ok: false, compiled: null, text: `Not valid, nothing was written.\n${issues}` };
  const compiled = compile(doc);
  return { ok: true, compiled, text: [outline(compiled), issues].filter(Boolean).join('\n\n') };
}

/** What is on screen at each moment: helps a model read a storyboard. */
export function describeMoments(c: Compiled, times: number[]) {
  return times.map((t, i) => {
    const frame = sample(c, t);
    const running = c.steps.filter(s => !s.marker && s.start <= t && t < s.end && s.verb !== 'wait').map(s => s.summary);
    const caption = frame.captions.filter(x => x.opacity > 0.5).map(x => `“${x.text}”`).join(' ');
    return `${i + 1}. ${t.toFixed(2)}s${caption ? ` caption ${caption}` : ''}${running.length ? ` | running: ${running.join('; ')}` : ''}`;
  }).join('\n');
}

export async function loadScene(name: string) {
  return await readScene(name) as SceneDoc;
}

export async function commitScene(name: string, doc: SceneDoc) {
  const v = validateScene(doc);
  const result = report(doc, v);
  if (!result.ok) return { ...result, backup: null };
  const backup = await backupScene(name);
  await writeScene(name, doc as unknown as Record<string, unknown>);
  return { ...result, backup };
}
