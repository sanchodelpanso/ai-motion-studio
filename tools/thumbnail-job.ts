// Drawing thumbnails from a prompt in a 2D look, in the API process so it carries on when the page closes. Each
// version is written on the look's style, run in the sandbox and sent back with what failed until it runs, and
// saved on the storyboard as soon as it is drawn. A new run adds thumbnails beside the old; only the creator deletes.
import { ANIMATIC_SYSTEM, extractCode, repairCodePrompt } from '../src/storyboard/animatic.ts';
import { THUMBNAIL_SECONDS, thumbnailPrompt, type ThumbnailDone, type ThumbnailJob, type ThumbnailRequest } from '../src/storyboard/thumbnail.ts';
import type { StoryboardDoc, Thumbnail } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { checkAnimaticCode } from './animatic-check.ts';
import { hold } from './busy.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { explainFailure } from './limits.ts';
import { readRef } from './shot-agent.ts';
import { updateStoryboard } from './storyboard-store.ts';

const REPAIRS = 2;

interface Live extends ThumbnailJob { controller: AbortController; cost: number }
const jobs = new Map<string, Live>();
const lasts = new Map<string, ThumbnailDone>();

const publicJob = ({ controller: _, cost: __, ...j }: Live): ThumbnailJob => ({ ...j, failed: [...j.failed] });
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function clientFor(engine: ThumbnailRequest['engine'], effort?: string): ChatClient {
  if (engine === 'claude') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort);
  if (engine === 'claude-docker') return new NodeClaudeClient((effort ?? 'medium') as ClaudeEffort, true);
  if (engine === 'codex') return new NodeCodexClient((effort ?? 'medium') as CodexEffort, false);
  if (engine === 'gemini') return new NodeGeminiClient(false);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

export async function startThumbnailJob(doc: StoryboardDoc, input: ThumbnailRequest): Promise<ThumbnailJob> {
  if (jobs.has(doc.id)) throw fail(409, 'Thumbnails are already being drawn for this storyboard. Wait for them or stop it.');
  const look = doc.looks2d?.find(l => l.id === input.look);
  if (!look) throw fail(404, 'That look is gone from this storyboard. Reload the page.');
  if (!look.style.trim()) throw fail(409, 'This look has no style yet: try it in Look & style first.');
  const current: Live = { id: newId(), board: doc.id, look: look.id, prompt: input.prompt, count: input.count, done: 0, failed: [], started: Date.now(), controller: new AbortController(), cost: 0 };
  jobs.set(doc.id, current);
  lasts.delete(doc.id);
  const client = clientFor(input.engine, input.effort);
  const finish = (done: Pick<ThumbnailDone, 'ok' | 'error'>) => {
    lasts.set(doc.id, { id: current.id, board: doc.id, drawn: current.done, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, ...(current.cost && { cost: current.cost }), ...done });
    jobs.delete(doc.id);
  };

  const one = async (variant: number, refs: string[]) => {
    const spent = current.cost;
    let messages: ChatMessage[] = [{ role: 'system', content: ANIMATIC_SYSTEM },
      { role: 'user', content: thumbnailPrompt({ doc, look, prompt: input.prompt, variant, of: input.count }), ...(refs.length && { images: refs }) }];
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.8, numCtx: 32_768, numPredict: 10_000 });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? checkAnimaticCode(look.style, code, 'cut', THUMBNAIL_SECONDS, [0, THUMBNAIL_SECONDS]) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS)) {
        const thumb: Thumbnail = { id: newId(), prompt: input.prompt, look: look.id, lookName: look.name, style: look.style, code, at: Date.now(), engine: input.engine, model: input.model, ...(current.cost > spent && { cost: current.cost - spent }) };
        await updateStoryboard(doc.id, b => {
          if (!b) throw new Error(`The storyboard "${doc.id}" is gone.`);
          return { ...b, thumbnails: [thumb, ...(b.thumbnails ?? [])] };
        });
        current.done++;
        return;
      }
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
  };

  hold((async () => {
    const refs = (await Promise.all(look.refs.slice(0, 2).map(readRef))).filter(r => r !== null).map(r => r.bytes.toString('base64'));
    await Promise.all(Array.from({ length: input.count }, (_, i) => one(i, refs).catch(e => {
      if (current.controller.signal.aborted) throw e;
      current.failed.push(explainFailure((e as Error).message));
    })));
    finish(current.done ? { ok: true } : { ok: false, error: current.failed[0] ?? 'No thumbnail could be drawn.' });
  })().catch(e => finish({ ok: false, error: current.controller.signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}

export function cancelThumbnailJob(board: string) {
  const job = jobs.get(board);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export const thumbnailJobStatus = (board: string) => {
  const job = jobs.get(board);
  return { job: job ? publicJob(job) : null, last: lasts.get(board) ?? null };
};

/** The creator deleting a thumbnail. */
export async function deleteThumbnail(board: string, id: string): Promise<StoryboardDoc> {
  return (await updateStoryboard(board, doc => {
    if (!doc) throw fail(404, `No storyboard "${board}".`);
    const { thumbnails: _, ...rest } = doc, left = (doc.thumbnails ?? []).filter(t => t.id !== id);
    return { ...rest, ...(left.length && { thumbnails: left }) };
  })).doc;
}
