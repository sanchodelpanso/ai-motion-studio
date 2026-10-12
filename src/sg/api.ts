// The browser's side of the scene graph looks: which library looks have a graph version, rewriting one (saved
// globally, for every video), and moving an object made for a video to the global look it was drawn in.
import type { StoryboardDoc } from '../storyboard/types.ts';
import type { SgJob } from '../../tools/vite-sg.ts';

const json = async <T>(r: Response): Promise<T> => { const body = await r.json(); if (!r.ok) throw new Error(body.error ?? r.statusText); return body as T; };
const post = (url: string, body: unknown) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** `about`: per graph look, its objects, the scenes drawn in it, and the pictures comparing each object with the original. */
export interface GraphLooks { graph: string[]; about?: Record<string, { objects: string[]; scenes: string[]; sheets: string[] }>; jobs: SgJob[] }
export const graphId = (look: string, version: string) => `${look}-${version}`;

export const sgLooksApi = {
  list: () => fetch('/api/dev/sg/looks').then(r => json<GraphLooks>(r)),
  rewrite: (look: string, version: string) => post('/api/dev/sg/rewrite-look', { look, version }).then(r => json<SgJob>(r)),
  /** Stop the job rewriting a look: the theme it wrote is kept, and rewriting again carries on from it. */
  stop: (theme: string) => post('/api/dev/sg/stop', { theme }).then(r => json<{ ok: boolean }>(r)),
  promote: (board: string, look: string, name: string) => post('/api/dev/sg/promote', { board, look, name }).then(r => json<{ moved: string[]; doc: StoryboardDoc }>(r)),
};
