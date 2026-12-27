// A board's HTML stage (doc.stage) photographed, for the video export (tools/stage-frames.ts).
import { BOARD_NAME } from '../../src/storyboard/types.ts';
import { fail, readBody, reply, type Routes } from '../http.ts';
import { stageFrames, stageTakeOf } from '../stage-frames.ts';
import { readStoryboard } from '../storyboard-store.ts';

/** The most frames one call photographs: about half a second of video, a few MB of JPEG. */
export const MAX_STAGE_FRAMES = 30;

/**
 *   POST /api/storyboards/<board>/stage/frames  {times: seconds[] (≤ 30), take?: id, width?: 640–3840, quality?: 50–100}
 *        → {take, frames: JPEG data URLs}: the stage take (the first unless named) at each time on the video's clock,
 *        drawn `width` px wide (1920 by default) at 16:9
 */
export const stageRoutes: Routes = async (req, res, url) => {
  const m = /^\/api\/storyboards\/([^/]+)\/stage\/frames$/.exec(url);
  if (!m) return false;
  if (req.method !== 'POST') return false;
  const board = decodeURIComponent(m[1]);
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  const body = JSON.parse(await readBody(req) || '{}') as { times?: unknown; take?: unknown; width?: unknown; quality?: unknown };
  const { times, take } = body, width = body.width ?? 1920, quality = body.quality ?? 92;
  if (!Array.isArray(times) || !times.length || times.length > MAX_STAGE_FRAMES || !times.every(t => typeof t === 'number' && Number.isFinite(t) && t >= 0)) {
    throw fail(400, `times is a list of 1 to ${MAX_STAGE_FRAMES} times in seconds.`);
  }
  if (take !== undefined && typeof take !== 'string') throw fail(400, 'take is a stage take id.');
  if (typeof width !== 'number' || !Number.isInteger(width) || width < 640 || width > 3840) throw fail(400, 'width is a whole number of pixels from 640 to 3840.');
  if (typeof quality !== 'number' || quality < 50 || quality > 100) throw fail(400, 'quality is from 50 to 100.');
  const t = stageTakeOf(await readStoryboard(board), take as string | undefined);
  return reply(res, 200, { take: t.id, frames: await stageFrames(t.src, times as number[], width, Math.round(quality)) });
};
