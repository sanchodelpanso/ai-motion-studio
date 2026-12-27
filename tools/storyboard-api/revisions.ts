// A scene's revisions (tools/motion/revisions.ts), listed, named and switched between.
//
//   GET  /api/storyboards/<board>/revisions?scene=<id>   {lists: [{id, title, about, entries: [{id, at, label, name?, current}]}]}
//   POST /api/storyboards/<board>/revisions              {list, action: "switch", id} | {list, action: "name", id, name}
//                                                        | {list, action: "save", name}
import { BOARD_NAME } from '../../src/storyboard/types.ts';
import { fail, readBody, reply, type Routes } from '../http.ts';
import { nameRevision, revisions, saveRevision, switchRevision } from '../motion/revisions.ts';

export const revisionRoutes: Routes = async (req, res, url, query) => {
  const m = /^\/api\/storyboards\/([^/]+)\/revisions$/.exec(url);
  if (!m) return false;
  const board = decodeURIComponent(m[1]);
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  if (req.method === 'GET') return reply(res, 200, await revisions(board, new URLSearchParams(query).get('scene') ?? ''));
  if (req.method !== 'POST') return false;
  const body = JSON.parse(await readBody(req) || '{}') as { list?: unknown; action?: unknown; id?: unknown; name?: unknown };
  const list = typeof body.list === 'string' ? body.list : '', id = typeof body.id === 'string' ? body.id : '', name = typeof body.name === 'string' ? body.name : '';
  if (!/^(drawing|(scene|step):[\w.-]+)$/.test(list)) throw fail(400, 'Say which list of revisions.');
  if (body.action === 'switch') await switchRevision(board, list, id);
  else if (body.action === 'name') await nameRevision(board, list, id, name);
  else if (body.action === 'save') await saveRevision(board, list, name);
  else throw fail(400, 'action is switch, name or save.');
  return reply(res, 200, { ok: true });
};
