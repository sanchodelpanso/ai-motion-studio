// A board's videos on YouTube: the long video it went up as, and each Short as uploaded, linked by their YouTube ids
// and their numbers read again on demand (tools/youtube-api.ts). They are kept with the Shorts (renders/shorts/<board>/
// shorts.json): the long video's retention is what the Shorts are picked from, and the upload's edits (setup.pieces)
// say where each of its points lands on the board.
import type { ShortsState } from '../src/storyboard/shorts.ts';
import { youtubeId } from '../src/storyboard/upload.ts';
import { fail } from './http.ts';
import { readShorts, updateShorts } from './shorts.ts';
import { videoMetrics, type VideoMetrics } from './youtube-api.ts';

const idOf = (text: string) => {
  const id = youtubeId(text);
  if (!id) throw fail(400, 'That is not a YouTube link or video id.');
  return id;
};

/** The long video's numbers and retention into the setup (fields of the older CSV setup dropped). */
const withLong = (s: ShortsState, m: VideoMetrics): ShortsState => {
  const { files: _, curvesFrom: __, views: ___, ...setup } = s.setup as ShortsState['setup'] & { files?: unknown; curvesFrom?: unknown; views?: unknown };
  return { ...s, setup: { ...setup, video: m.video, stats: m.stats, curves: m.curves, updated: Date.now() } };
};

/** Links the board to its long video on YouTube (a link or an id) and reads its numbers; null unlinks it. */
export async function linkVideo(board: string, text: string | null): Promise<ShortsState> {
  if (text === null) return updateShorts(board, s => { const { video: _, stats: __, ...setup } = s.setup; return { ...s, setup: { ...setup, curves: [], updated: Date.now() } }; });
  const m = await videoMetrics(idOf(text));
  return updateShorts(board, s => withLong(s, m));
}

/** Links one Short to its upload and reads its numbers; null unlinks it. */
export async function linkShort(board: string, id: string, text: string | null): Promise<ShortsState> {
  if (!(await readShorts(board)).shorts.some(p => p.id === id)) throw fail(404, 'That Short is gone. Reload the page.');
  const m = text === null ? null : await videoMetrics(idOf(text), { audiences: false });
  return updateShorts(board, s => ({
    ...s, shorts: s.shorts.map(p => {
      if (p.id !== id) return p;
      if (!m) { const { youtube: _, ...rest } = p; return rest; }
      return { ...p, youtube: { video: m.video, stats: m.stats, ...(m.curves[0] && { retention: m.curves[0].values, ...(m.curves[0].relative && { relative: m.curves[0].relative }) }) } };
    }),
  }));
}

/** Everything linked read again: the long video and every Short on YouTube, or one Short. What fails is said; the rest is kept. */
export async function refreshYoutube(board: string, short?: string): Promise<ShortsState & { errors: string[] }> {
  const state = await readShorts(board), errors: string[] = [];
  if (short) {
    const plan = state.shorts.find(p => p.id === short);
    if (!plan?.youtube) throw fail(404, 'That Short is not linked to a YouTube video.');
    return { ...await linkShort(board, short, plan.youtube.video.id), errors };
  }
  if (!state.setup.video && !state.shorts.some(p => p.youtube)) throw fail(409, 'Link the video on the YouTube tab first.');
  let last = state;
  if (state.setup.video) {
    try { const m = await videoMetrics(state.setup.video.id); last = await updateShorts(board, s => withLong(s, m)); }
    catch (e) { errors.push(`The long video: ${(e as Error).message}`); if ((e as { status?: number }).status === 401) throw e; }
  }
  for (const p of state.shorts.filter(x => x.youtube)) {
    try { last = await linkShort(board, p.id, p.youtube!.video.id); }
    catch (e) { errors.push(`“${p.title}”: ${(e as Error).message}`); }
  }
  return { ...last, errors };
}
