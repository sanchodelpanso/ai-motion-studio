// The motion graph (docs/motion-graph-plan.md): a board's scenes as graphs of nodes, for the Motion graph workspace.
import { readBody, reply, type Routes } from '../http.ts';
import { componentRunning, writeComponent } from '../motion/component-agent.ts';
import { sequenceRunning, writeSequence } from '../motion/sequence-agent.ts';
import { motionSource, motionView } from '../motion/store.ts';
import { readStoryboard } from '../storyboard-store.ts';

/**
 *   GET   /api/storyboards/<name>/motion                  the board's graphs: components, and each scene's nodes and
 *                                                         clips solved on its voice, with its problems (MotionView)
 *   GET   /api/storyboards/<name>/motion/<scene>/source   the look's components compiled for that scene, to draw it in full
 *   POST  /api/storyboards/<name>/motion/write            {scene, fresh?, take?, engine?, model?}: the sequence agent writes
 *                                                         the scene as a new take, and answers when it is saved; GET says
 *                                                         which scene it is writing, if any
 *   POST  /api/storyboards/<name>/motion/component        {type, key?}: the component job writes a type's code in the look
 *                                                         (key: the take whose own type it is), checked on its specimen
 *                                                         sheet; answers when it is saved. GET says which type it is writing
 */
export const motionRoutes: Routes = async (req, res, url) => {
  const w = /^\/api\/storyboards\/([^/]+)\/motion\/write$/.exec(url);
  if (w) {
    const board = decodeURIComponent(w[1]);
    if (req.method === 'GET') return reply(res, 200, { running: sequenceRunning(board) });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { scene?: unknown; fresh?: unknown; take?: unknown; engine?: unknown; model?: unknown };
    if (typeof body.scene !== 'string') return reply(res, 400, { error: '{scene}: the id of the scene to write.' });
    const str = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
    return reply(res, 200, await writeSequence({ board, scene: body.scene, fresh: body.fresh === true, take: str(body.take), engine: str(body.engine), model: str(body.model) }));
  }
  const k = /^\/api\/storyboards\/([^/]+)\/motion\/component$/.exec(url);
  if (k) {
    const board = decodeURIComponent(k[1]);
    if (req.method === 'GET') return reply(res, 200, { running: componentRunning(board) });
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse((await readBody(req)) || '{}') as { type?: unknown; key?: unknown };
    if (typeof body.type !== 'string') return reply(res, 400, { error: '{type, key?}: the component type to write.' });
    return reply(res, 200, await writeComponent({ board, type: body.type, key: typeof body.key === 'string' && body.key ? body.key : undefined }));
  }
  const m = /^\/api\/storyboards\/([^/]+)\/motion(?:\/([^/]+)\/source)?$/.exec(url);
  if (!m) return false;
  if (req.method !== 'GET') return reply(res, 405, { error: 'Use GET.' });
  const doc = await readStoryboard(decodeURIComponent(m[1]));
  return reply(res, 200, m[2] ? await motionSource(doc, decodeURIComponent(m[2])) : await motionView(doc));
};
