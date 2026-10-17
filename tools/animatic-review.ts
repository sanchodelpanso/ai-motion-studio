import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import type { ShotEngine } from '../src/storyboard/api.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { durationOf } from '../src/storyboard/types.ts';
import { coldReadPrompt, readColdRead, readVisualReview, visualReviewPrompt, visualSource, type VisualReview, type VisualReviewJob, type VisualReviewRun } from '../src/storyboard/animatic-review.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { readStoryboard, storyboardPath } from './storyboard-store.ts';
import { RENDERS_DIR } from './scene-store.ts';
import { hold } from './busy.ts';
import { during } from './activity.ts';

const jobs = new Map<string, { job: VisualReviewJob; abort: AbortController }>();
const lasts = new Map<string, VisualReviewJob>();
const bad = (message: string, status = 400) => Object.assign(new Error(message), { status });
const ENGINES: ShotEngine[] = ['claude', 'codex', 'gemini', 'ollama'];
const ENGINE_NAME: Record<ShotEngine, string> = { claude: 'Claude', codex: 'Codex', gemini: 'Gemini', ollama: 'Ollama' };

/** The reviewer: any engine, reading the frames as pictures and answering in JSON, in one conversation per scene. */
function clientFor(engine: ShotEngine, effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort);
  if (engine === 'gemini') return new NodeGeminiClient();
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}
function file(board: string) { storyboardPath(board); return path.join(RENDERS_DIR, 'review', board, 'animatic-reviews.json'); }
export async function readVisualReviews(board: string): Promise<VisualReview[]> {
  try { return JSON.parse(await readFile(file(board), 'utf8')); }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
}
export async function visualReviewStatus(board: string) {
  return { job: jobs.get(board)?.job ?? null, last: lasts.get(board) ?? null, reviews: await readVisualReviews(board) };
}
export function cancelVisualReview(board: string) { jobs.get(board)?.abort.abort(); return { ok: true }; }

export async function startVisualReview(board: string, raw: unknown) {
  if (jobs.has(board)) throw bad('A visual review is already running for this storyboard.', 409);
  const input = raw as VisualReviewRun;
  if (!input || typeof input.look !== 'string' || !ENGINES.includes(input.engine) || typeof input.model !== 'string' || !input.model || input.model.length > 80
    || (input.effort !== undefined && (typeof input.effort !== 'string' || input.effort.length > 20))
    || !Array.isArray(input.scenes) || !input.scenes.length || input.scenes.length > 100) throw bad('Choose a look, an engine and model, and rendered scenes.');
  const doc = await readStoryboard(board), seen = new Set<string>();
  const sources = input.scenes.map(s => {
    if (!s || typeof s.id !== 'string' || seen.has(s.id)) throw bad('Scene ids must be unique.');
    seen.add(s.id);
    // Each scene in the look it is drawn in: its own, or the video's.
    if (s.look !== undefined && typeof s.look !== 'string') throw bad('A scene\'s look is a 2D look id.');
    const source = visualSource(doc, s.look ?? input.look, s.id), duration = durationOf(source.scene);
    if (s.hash !== source.hash) throw bad('The drawing or plan changed. Refresh before reviewing it.', 409);
    if (!Array.isArray(s.at) || !Array.isArray(s.frames) || s.at.length !== s.frames.length || s.at.length < 2 || s.at.length > 12
      || s.at.some(t => !Number.isFinite(t) || t < 0 || t >= duration)
      || s.frames.some(f => typeof f !== 'string' || f.length > 2_000_000 || !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(f))) throw bad('Send 2–12 timestamped JPEG or PNG frames per scene.');
    return source;
  });
  if (jobs.has(board)) throw bad('A visual review is already running for this storyboard.', 409);
  const abort = new AbortController();
  const job: VisualReviewJob = { look: input.look, started: Date.now(), total: sources.length, done: 0, phase: 'Starting', updated: Date.now(), failed: [], engine: input.engine, model: input.model };
  jobs.set(board, { job, abort });
  hold(during(board, `${ENGINE_NAME[input.engine]} reviewing 2D animatics`, async () => {
    const client = clientFor(input.engine, input.effort);
    for (const [i, source] of sources.entries()) {
      if (abort.signal.aborted) break;
      job.scene = source.scene.id; job.phase = 'Watching cold'; job.updated = Date.now();
      const timeout = setTimeout(() => abort.abort(), 15 * 60_000);
      try {
        const sample = input.scenes[i], duration = durationOf(source.scene);
        const ask = (messages: ChatMessage[]) => client.chat({ model: input.model, signal: abort.signal, messages,
          onStatus: phase => { job.phase = phase === 'thinking' ? 'Thinking' : 'Writing review'; job.updated = Date.now(); },
          onToken: () => { job.updated = Date.now(); },
        });
        /** Ask, and send a reply that cannot be used back once, with why. */
        const answer = async <T>(messages: ChatMessage[], read: (raw: unknown) => T, again: string): Promise<T> => {
          const reply = await ask(messages);
          try { return read(extractJson(reply.content)); } catch (e) {
            job.phase = 'Fixing its reply'; job.updated = Date.now();
            const retry = await ask([...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${(e as Error).message} ${again}` }]);
            return read(extractJson(retry.content));
          }
        };
        // The cold read first, from what a viewer gets alone; then the reveal, with the cold read as evidence.
        const watch: ChatMessage = { role: 'user', content: coldReadPrompt(source, sample.at, doc), images: sample.frames.map(f => f.slice(f.indexOf(',') + 1)) };
        const cold = await answer([watch], raw => readColdRead(raw, duration), 'Reply again with the whole JSON object, nothing else.');
        job.phase = 'Reviewing'; job.updated = Date.now();
        const read = await answer([watch, { role: 'assistant', content: JSON.stringify(cold) }, { role: 'user', content: visualReviewPrompt(source, sample.at, doc) }],
          raw => readVisualReview(raw, duration), 'Reply again with the whole JSON object, every check included, nothing else.');
        const review: VisualReview = { ...read, cold, id: randomUUID(), scene: source.scene.id, look: sample.look ?? input.look, hash: source.hash, at: Date.now(), engine: input.engine, model: input.model, moments: sample.at };
        const target = file(board), tmp = `${target}.${process.pid}.tmp`;
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(tmp, JSON.stringify([review, ...await readVisualReviews(board)], null, 2) + '\n');
        await rename(tmp, target);
        job.done++;
      } catch (e) { job.failed.push({ scene: source.scene.id, error: abort.signal.aborted ? 'Review cancelled or reached the 15-minute limit.' : (e as Error).message }); }
      finally { clearTimeout(timeout); }
    }
    job.phase = abort.signal.aborted ? 'Stopped' : 'Finished'; job.updated = Date.now();
  })).catch(e => { job.phase = 'Failed'; job.failed.push({ scene: job.scene ?? '', error: (e as Error).message }); })
    .finally(() => { lasts.set(board, job); jobs.delete(board); });
  return { started: true };
}
