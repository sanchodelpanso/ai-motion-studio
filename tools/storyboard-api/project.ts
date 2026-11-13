// A storyboard as a project file (tools/project-export.ts): what each part holds, the zip itself, and importing one.
import type { Readable } from 'node:stream';
import { BOARD_NAME } from '../../src/storyboard/types.ts';
import { PROJECT_PARTS, dropUpload, importProject, prepareProject, projectSummary, removeOwnParts, saveUpload, writeProject, type ProjectPart } from '../project-export.ts';
import { fail, reply, type Routes } from '../http.ts';
import { boardBusy } from './boards.ts';

/**
 *   GET    /api/storyboards/<name>/project                        its parts: files and bytes of each
 *   GET    /api/storyboards/<name>/project.zip?parts=voice,chats  the project file (the board part always)
 *   POST   /api/storyboards/import-project                        body: a project file. 200 {board, title, replaced,
 *                                                                  written, kept}, or 409 {exists, board, title, upload}
 *                                                                  when the board is here already
 *   POST   /api/storyboards/import-project?upload=<id>&replace=1  replaces it with the upload kept from that 409
 *   DELETE /api/storyboards/import-project?upload=<id>            drops a kept upload (the creator kept their board)
 */
export const projectRoutes: Routes = async (req, res, url, query) => {
  if (url === '/api/storyboards/import-project') {
    const q = new URLSearchParams(query ?? ''), kept = q.get('upload');
    if (req.method === 'DELETE') { if (kept) await dropUpload(kept); return reply(res, 200, { ok: true }); }
    if (req.method !== 'POST') return false;
    const upload = kept ?? await saveUpload(req as Readable);
    const done = await importProject(upload, {
      replace: q.get('replace') === '1',
      beforeReplace: async board => { const busy = await boardBusy(board); if (busy) throw fail(409, `${busy}. Stop that first, then import over it.`); },
      removeOwn: removeOwnParts,
    });
    return reply(res, 'exists' in done ? 409 : 200, 'exists' in done ? { ...done, error: `“${done.title}” is here already.` } : done);
  }

  const m = /^\/api\/storyboards\/([^/]+)\/(project|project\.zip)$/.exec(url);
  if (!m || req.method !== 'GET') return false;
  const board = decodeURIComponent(m[1]);
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  if (m[2] === 'project') return reply(res, 200, await projectSummary(board));

  const asked = (new URLSearchParams(query ?? '').get('parts') ?? '').split(',').filter(Boolean);
  const unknown = asked.filter(p => !(PROJECT_PARTS as readonly string[]).includes(p));
  if (unknown.length) throw fail(400, `No part ${unknown.map(p => `"${p}"`).join(', ')}: the parts are ${PROJECT_PARTS.join(', ')}.`);
  // everything checked before the first byte goes, so a refusal still reads as one
  const project = await prepareProject(board, asked as ProjectPart[]);
  res.writeHead(200, {
    'Content-Type': 'application/zip',
    'Content-Disposition': `attachment; filename="${board}.motion-project.zip"`,
    'Cache-Control': 'no-store',
  });
  // a failure half way can only cut the download short: the browser shows it as failed
  try { await writeProject(project, res); }
  catch (e) { if (!res.destroyed) res.destroy(e as Error); }
  return true;
};
