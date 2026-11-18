// What a video is published with: its YouTube title, description, chapters, hashtags and tags, and its thumbnails.
import type { ShotEngine } from '../../src/storyboard/api.ts';
import { cancelThumbnailJob, deleteThumbnail, startThumbnailJob, thumbnailJobStatus } from '../thumbnail-job.ts';
import { MAX_THUMBNAIL_COUNT, MAX_THUMBNAIL_PROMPT } from '../../src/storyboard/thumbnail.ts';
import { generateVideoTags, scoreVideoTag, tagGenerateErrors, tagScoreErrors } from '../tag-explorer.ts';
import { generateYoutubeMeta, youtubeGenerateErrors } from '../youtube-meta.ts';
import { cancelVideoUpload, startVideoUpload, videoUploadErrors, videoUploadStatus, type VideoUploadRequest } from '../video-publish.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { readBody, reply, type Routes } from '../http.ts';
import { ENGINES } from './common.ts';

/**
 *   POST  /api/storyboards/<name>/youtube/generate {engine, model, effort?, only?: 'chapters', previous?}: titles, description,
 *         chapter titles, hashtags (or only new chapter titles)
 *   GET   /api/storyboards/<name>/youtube/upload  {job, last}: the long video's upload going (upload, process, thumbnail?, link)
 *   POST  …/youtube/upload {file, title, description, tags, privacy, thumbnail?: {type, data}}: send a whole-board export
 *         to YouTube as a new video and link the board to it; POST …/youtube/upload/cancel
 *   POST  /api/storyboards/<name>/tags/generate  generate 100 relevant YouTube tags with the selected AI model
 *   POST  /api/storyboards/<name>/tags/score      score one tag through TubeBuddy (server-throttled)
 *   POST  /api/storyboards/<name>/thumbnails      {look, prompt, count, engine, model, effort?}: draw thumbnails in a 2D look
 *   GET   …/thumbnails/status, POST …/thumbnails/cancel, POST …/thumbnails/delete {id}
 */
export const publishingRoutes: Routes = async (req, res, url, query) => {
  const youtube = /^\/api\/storyboards\/([^/]+)\/youtube\/generate$/.exec(url);
  if (youtube) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const body = JSON.parse(await readBody(req)), wrong = youtubeGenerateErrors(body);
    if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
    return reply(res, 200, await generateYoutubeMeta(await readStoryboard(decodeURIComponent(youtube[1])), body));
  }

  // The long video sent to YouTube: a job in this process, followed through its status.
  const upload = /^\/api\/storyboards\/([^/]+)\/youtube\/upload(\/cancel)?$/.exec(url);
  if (upload) {
    const name = decodeURIComponent(upload[1]);
    if (!upload[2] && req.method === 'GET') return reply(res, 200, videoUploadStatus(name));
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use GET for the status, POST to upload or cancel.' });
    if (upload[2]) return reply(res, 200, { ok: cancelVideoUpload(name) });
    const body = JSON.parse(await readBody(req, 4 * 1024 * 1024) || '{}') as Record<string, unknown>;
    const wrong = body && typeof body === 'object' && !Array.isArray(body) ? videoUploadErrors(body) : ['Send a JSON object.'];
    if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
    return reply(res, 202, await startVideoUpload(name, body as unknown as VideoUploadRequest));
  }

  const tags = /^\/api\/storyboards\/([^/]+)\/tags\/(generate|score)$/.exec(url);
  if (tags) {
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    const name = decodeURIComponent(tags[1]), action = tags[2], body = JSON.parse(await readBody(req));
    if (action === 'generate') {
      const wrong = tagGenerateErrors(body);
      if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
      return reply(res, 200, await generateVideoTags(await readStoryboard(name), body));
    }
    const wrong = tagScoreErrors(body);
    if (wrong.length) return reply(res, 400, { error: wrong.join(' ') });
    // The board lookup keeps this endpoint scoped to an open storyboard, like the rest of this API.
    await readStoryboard(name);
    const abort = new AbortController();
    req.once('aborted', () => abort.abort());
    res.once('close', () => { if (!res.writableFinished) abort.abort(); });
    return reply(res, 200, await scoreVideoTag(body, abort.signal));
  }

  // Thumbnails drawn from a prompt in one of the 2D looks.
  const thumbs = /^\/api\/storyboards\/([^/]+)\/thumbnails(?:\/(status|cancel|delete))?$/.exec(url);
  if (thumbs) {
    const name = decodeURIComponent(thumbs[1]), what = thumbs[2];
    if (what === 'status' && req.method === 'GET') return reply(res, 200, thumbnailJobStatus(name));
    if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
    if (what === 'cancel') return reply(res, 200, { ok: cancelThumbnailJob(name) });
    const body = JSON.parse(await readBody(req)) as Record<string, unknown>;
    if (what === 'delete') {
      if (typeof body.id !== 'string') return reply(res, 400, { error: 'Say which thumbnail.' });
      return reply(res, 200, await deleteThumbnail(name, body.id));
    }
    if (!ENGINES.includes(body.engine as ShotEngine)) return reply(res, 400, { error: 'Choose an engine: ollama, claude, codex or gemini.' });
    if (typeof body.model !== 'string' || !body.model) return reply(res, 400, { error: 'Choose a model.' });
    if (typeof body.look !== 'string') return reply(res, 400, { error: 'Say which look.' });
    if (typeof body.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > MAX_THUMBNAIL_PROMPT) return reply(res, 400, { error: `Describe the thumbnail in at most ${MAX_THUMBNAIL_PROMPT} characters.` });
    const count = body.count ?? 1;
    if (!Number.isInteger(count) || (count as number) < 1 || (count as number) > MAX_THUMBNAIL_COUNT) return reply(res, 400, { error: `count is 1 to ${MAX_THUMBNAIL_COUNT}.` });
    return reply(res, 202, await startThumbnailJob(await readStoryboard(name), {
      look: body.look, prompt: body.prompt, count: count as number, engine: body.engine as ShotEngine, model: body.model,
      ...(typeof body.effort === 'string' && { effort: body.effort }),
    }));
  }
  return false;
};
