// Exploring in a 2D look: a thing's depiction or a scene's staging drawn as ideas side by side, and chapters drawn
// freestyle from a brief.
import { cancelExplore, exploreStatus, pickExploreOption, startExplore } from '../explore-job.ts';
import { cancelChapterDraft, chapterDraftStatus, deleteChapterDraft, startChapterDraft } from '../chapter-draft-job.ts';
import { readBody, reply, type Routes } from '../http.ts';

/**
 *   GET   /api/storyboards/<name>/explore         the exploration running and those kept; POST ExploreRequest starts one,
 *                                                 …/explore/pick {exploration, option} uses one, …/explore/cancel stops it
 *   GET   /api/storyboards/<name>/chapter-drafts  the chapter draft running and those kept; POST ChapterDraftRequest starts one,
 *                                                 …/chapter-drafts/cancel stops it, …/chapter-drafts/delete {draft} removes one
 */
export const exploreRoutes: Routes = async (req, res, url, query) => {
  // Exploring a thing's depiction or a scene's staging in a 2D look: ideas drawn side by side, one picked.
  const explore = /^\/api\/storyboards\/([^/]+)\/explore(?:\/(cancel|pick))?$/.exec(url);
  if (explore) {
    const name = decodeURIComponent(explore[1]), what = explore[2];
    if (!what && req.method === 'GET') return reply(res, 200, await exploreStatus(name));
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (what === 'cancel') return reply(res, 200, cancelExplore(name));
    const body = JSON.parse((await readBody(req)) || '{}') as { exploration?: unknown; option?: unknown };
    if (what === 'pick') {
      if (typeof body.exploration !== 'string' || typeof body.option !== 'string') return reply(res, 400, { error: '{exploration, option}: the ids of an exploration and one of its options.' });
      return reply(res, 200, await pickExploreOption(name, body.exploration, body.option));
    }
    return reply(res, 202, await startExplore(name, body));
  }

  // A chapter drawn freestyle from a brief and a look, for exploring ideas: drafts kept beside the storyboard.
  const drafts = /^\/api\/storyboards\/([^/]+)\/chapter-drafts(?:\/(cancel|delete))?$/.exec(url);
  if (drafts) {
    const name = decodeURIComponent(drafts[1]), what = drafts[2];
    if (!what && req.method === 'GET') return reply(res, 200, await chapterDraftStatus(name));
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (what === 'cancel') return reply(res, 200, cancelChapterDraft(name));
    const body = JSON.parse((await readBody(req)) || '{}') as { draft?: unknown };
    if (what === 'delete') {
      if (typeof body.draft !== 'string') return reply(res, 400, { error: '{draft}: the id of a chapter draft.' });
      return reply(res, 200, await deleteChapterDraft(name, body.draft));
    }
    return reply(res, 202, await startChapterDraft(name, body));
  }
  return false;
};
