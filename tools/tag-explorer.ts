import type { ChatMessage } from '../src/agents/ollama.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { TAG_COUNT, TAG_SCORE_INTERVAL_MS, normalizeTags, type TagGenerateRequest, type TagGeneration, type TagScore, type TagScoreRequest } from '../src/storyboard/tag-explorer.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { clientFor } from './plan-review.ts';

const TAG_SYSTEM = `You are a YouTube SEO researcher. Generate highly relevant search tags from the complete content of one educational video. Return one JSON object only: {"tags":["tag one", "tag two", ...]}.

Tags are search phrases, not hashtags. Mix exact topic phrases, beginner questions, concepts explicitly taught, and natural long-tail queries. Prefer phrases a real viewer would type. Keep each tag under 70 characters. Do not use unrelated trending topics, misleading claims, duplicate wording, names absent from the video, or broad one-word tags unless they are central. Use the video's language.`;

function videoContent(doc: StoryboardDoc) {
  const narration = doc.scenes.flatMap(scene => scene.narration.flatMap(part => 'say' in part ? [part.say] : [])).join(' ');
  return [
    `TITLE: ${doc.title}`,
    doc.kicker && `KICKER: ${doc.kicker}`,
    doc.lede && `SUMMARY: ${doc.lede}`,
    doc.brief?.topic && `BRIEF: ${doc.brief.topic}`,
    `CHAPTERS:\n${doc.chapters.map(c => `- ${c.title}`).join('\n')}`,
    `SCENES:\n${doc.scenes.map(s => `- ${s.title}: ${s.short || s.purpose || ''}`).join('\n')}`,
    `NARRATION:\n${narration}`,
  ].filter(Boolean).join('\n\n').slice(0, 60_000);
}

/** Ask the selected studio model for an exact-size, deduplicated tag set. */
export async function generateVideoTags(doc: StoryboardDoc, request: TagGenerateRequest): Promise<TagGeneration> {
  const count = Math.max(10, Math.min(TAG_COUNT, Number(request.count) || TAG_COUNT));
  const client = clientFor(request.engine, request.effort);
  const messages: ChatMessage[] = [{ role: 'system', content: TAG_SYSTEM }];
  const tags: string[] = [];
  let cost = 0;
  const started = Date.now();
  for (let attempt = 0; attempt < 3 && tags.length < count; attempt++) {
    const missing = count - tags.length;
    messages.push({ role: 'user', content: attempt === 0
      ? `Generate exactly ${count} distinct tags for this video.\n\n${videoContent(doc)}`
      : `Generate exactly ${missing} additional distinct tags for the same video. Do not repeat any of these:\n${tags.join('\n')}` });
    const reply = await client.chat({ model: request.model, messages, temperature: 0.7, numCtx: 32_768, numPredict: 5_000 });
    cost += reply.cost ?? 0;
    const fresh = normalizeTags(extractJson(reply.content), missing);
    const have = new Set(tags.map(tag => tag.toLocaleLowerCase()));
    tags.push(...fresh.filter(tag => !have.has(tag.toLocaleLowerCase())));
    messages.push({ role: 'assistant', content: JSON.stringify({ tags: fresh }) });
  }
  if (tags.length < count) throw Object.assign(new Error(`The model returned ${tags.length} usable tags instead of ${count}. Try Generate again.`), { status: 422 });
  return { tags: tags.slice(0, count), engine: request.engine, model: request.model, seconds: (Date.now() - started) / 1000, ...(cost && { cost }) };
}

let queue = Promise.resolve();
let nextTubeBuddyCall = 0;
const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  if (signal?.aborted) return reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' }));
  const timer = setTimeout(done, ms);
  function done() { signal?.removeEventListener('abort', stop); resolve(); }
  function stop() { clearTimeout(timer); reject(Object.assign(new Error('Stopped.'), { name: 'AbortError' })); }
  signal?.addEventListener('abort', stop, { once: true });
});

/** Serialize TubeBuddy calls across open tabs and leave a conservative interval between starts. */
function throttled<T>(run: () => Promise<T>): Promise<T> {
  const task = queue.then(async () => {
    await wait(Math.max(0, nextTubeBuddyCall - Date.now()));
    nextTubeBuddyCall = Date.now() + TAG_SCORE_INTERVAL_MS;
    return run();
  });
  queue = task.then(() => undefined, () => undefined);
  return task;
}

const number = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? value : null;
const RETRY_DELAYS = [15_000, 30_000, 60_000];

interface TubeBuddyFailure extends Error { status?: number; retryAfter?: number }

async function requestScore(request: TagScoreRequest, signal?: AbortSignal): Promise<TagScore> {
  const response = await fetch('https://www.tubebuddy.com/api/tagscore/get', {
    method: 'POST',
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(30_000)]) : AbortSignal.timeout(30_000),
    headers: {
      accept: '*/*',
      'content-type': 'application/json',
      currentchannelid: request.channelId,
      currentchanneltoken: request.channelToken,
    },
    body: JSON.stringify({
      Region: (request.region || 'us').toLowerCase(),
      Tags: [],
      Language: (request.language || 'en').toLowerCase(),
      WeightScore: true,
      TagsWithExactCounts: [],
      TagsWithExactCountAndSearchResults: [{ Tag: request.tag, ExactCount: 0, SearchResults: [], TotalSearchResultCount: 0 }],
    }),
  });
  if (!response.ok) {
    const message = response.status === 401 ? 'TubeBuddy rejected the channel ID or token.' : `TubeBuddy returned ${response.status} ${response.statusText}.`;
    const retry = Number(response.headers.get('retry-after'));
    throw Object.assign(new Error(message), { status: response.status, ...(Number.isFinite(retry) && retry > 0 && { retryAfter: retry * 1000 }) });
  }
  const body = await response.json() as unknown;
  const raw = Array.isArray(body) ? body[0] : null;
  if (!raw || typeof raw !== 'object') throw Object.assign(new Error('TubeBuddy returned no score for this tag.'), { status: 502 });
  const row = raw as Record<string, unknown>;
  return {
    Tag: typeof row.Tag === 'string' ? row.Tag : request.tag,
    SearchVolume: number(row.SearchVolume), Competition: number(row.Competition), Score: number(row.Score), Volume: number(row.Volume),
    Trending: number(row.Trending), DateUpdated: typeof row.DateUpdated === 'string' ? row.DateUpdated : undefined,
    ScoreDescription: typeof row.ScoreDescription === 'string' ? row.ScoreDescription : undefined,
    WeightedScore: number(row.WeightedScore), WeightedScoreRating: typeof row.WeightedScoreRating === 'string' ? row.WeightedScoreRating : undefined,
    WeightedCompetition: number(row.WeightedCompetition), MedianViews: number(row.MedianViews), MedianChannelViews: number(row.MedianChannelViews),
    LowestViews: number(row.LowestViews), SearchVolumeEstimate: number(row.SearchVolumeEstimate),
  };
}

/** Score one tag. Credentials are request-only and are never written or logged by the server. */
export async function scoreVideoTag(request: TagScoreRequest, signal?: AbortSignal): Promise<TagScore> {
  let last: TubeBuddyFailure | undefined;
  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
    try { return await throttled(() => requestScore(request, signal)); }
    catch (e) {
      last = e as TubeBuddyFailure;
      if (last.name === 'AbortError' || signal?.aborted) throw last;
      const status = last.status;
      // Bad input and expired credentials will not improve with time. Server failures and connection errors often do.
      const transient = status === undefined || status === 408 || status === 429 || status >= 500;
      if (!transient || attempt === RETRY_DELAYS.length) throw last;
      await wait(Math.max(RETRY_DELAYS[attempt], last.retryAfter ?? 0), signal);
    }
  }
  throw last ?? new Error('TubeBuddy did not answer.');
}

export function tagGenerateErrors(raw: unknown): string[] {
  const r = raw as Partial<TagGenerateRequest>;
  const errors: string[] = [];
  if (!r || !['claude', 'claude-docker', 'codex', 'gemini', 'ollama'].includes(r.engine ?? '')) errors.push('Choose an AI engine.');
  if (typeof r?.model !== 'string' || !r.model.trim()) errors.push('Choose an AI model.');
  return errors;
}

export function tagScoreErrors(raw: unknown): string[] {
  const r = raw as Partial<TagScoreRequest>, errors: string[] = [];
  if (typeof r?.tag !== 'string' || r.tag.trim().length < 2 || r.tag.length > 70) errors.push('A tag is 2 to 70 characters.');
  if (typeof r?.channelId !== 'string' || r.channelId.trim().length < 5 || r.channelId.length > 100) errors.push('Enter the TubeBuddy channel ID.');
  if (typeof r?.channelToken !== 'string' || r.channelToken.trim().length < 8 || r.channelToken.length > 2000) errors.push('Enter the TubeBuddy channel token.');
  if (r.region !== undefined && (typeof r.region !== 'string' || !/^[a-z]{2}$/i.test(r.region))) errors.push('Region must be a two-letter country code.');
  if (r.language !== undefined && (typeof r.language !== 'string' || !/^[a-z]{2,3}$/i.test(r.language))) errors.push('Language must be a two or three-letter code.');
  return errors;
}
