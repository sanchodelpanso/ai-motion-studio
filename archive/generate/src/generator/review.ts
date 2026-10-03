import type { SceneDoc } from '../engine/index.ts';
import type { DraftReview } from './pipeline.ts';

/** Ask the local Vite service to inspect a valid, unsaved draft. */
export async function reviewDraft(doc: SceneDoc, options: { vision: boolean; views?: boolean; signal?: AbortSignal }): Promise<DraftReview> {
  const res = await fetch('/api/generator/review', {
    method: 'POST', signal: options.signal, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scene: doc, vision: options.vision, views: options.views === true }),
  });
  const body = await res.json().catch(() => ({})) as DraftReview & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `Draft review failed (${res.status})`);
  return body;
}
