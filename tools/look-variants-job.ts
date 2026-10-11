// Writing art directions to try, one request at a time, in the dev server so it survives the page closing. It is
// a text-only call (with the look references and any pictures given for it), so it runs beside a Blender run rather than waiting
// for it. The variants are saved in the storyboard, newest first, for the page to test and apply.
import type { VariantsDone, VariantsJob, VariantsJobRequest, VariantsStatus } from '../src/storyboard/api.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { LOOK_VARIANTS_SYSTEM, normalizeVariants, variantsPrompt } from '../src/storyboard/look-variants.ts';
import type { LookVariant, StoryboardDoc } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { readRef } from './shot-agent.ts';
import { updateStoryboard } from './storyboard-store.ts';
import { hold } from './busy.ts';

/** Variants kept per storyboard. */
export const KEEP_VARIANTS = 24;

interface Live extends VariantsJob { controller: AbortController }

let job: Live | null = null;
let last: VariantsDone | null = null;

const publicJob = ({ controller: _, ...j }: Live): VariantsJob => j;

/** The chat client for an engine: the CLI's for Claude and Codex, the local server's for Ollama. */
export function clientFor(r: Pick<VariantsJobRequest, 'engine' | 'effort'>): ChatClient {
  if (r.engine === 'claude') return new NodeClaudeClient((r.effort ?? 'low') as ClaudeEffort);
  if (r.engine === 'claude-docker') return new NodeClaudeClient((r.effort ?? 'low') as ClaudeEffort, true);
  if (r.engine === 'codex') return new NodeCodexClient((r.effort ?? 'low') as CodexEffort);
  if (r.engine === 'gemini') return new NodeGeminiClient();
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

export interface VariantsJobInput extends Omit<VariantsJobRequest, 'board'> {
  doc: StoryboardDoc;
  /** The engine's client, replaceable by a scripted one in tests. */
  client?: ChatClient;
  onSaved?(board: string): void;
}

export function startVariantsJob(input: VariantsJobInput): VariantsJob {
  if (job) throw Object.assign(new Error('Art directions are already being written. Wait for them or stop.'), { status: 409 });
  const { doc } = input;
  if (input.read && !doc.look?.refs.length && !input.refs?.length) throw Object.assign(new Error('Add a look reference to read the look from.'), { status: 400 });
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    board: doc.id, count: input.read ? 1 : input.count, ...(input.read && { read: true }), engine: input.engine, model: input.model, started: Date.now(), phase: 'thinking', chars: 0, controller: new AbortController(),
  };
  job = current;
  last = null;
  const client = input.client ?? clientFor(input);
  const finish = (done: Omit<VariantsDone, 'id' | 'board' | 'finished' | 'seconds'>) => {
    last = { id: current.id, board: doc.id, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, ...done };
    job = null;
  };

  hold((async () => {
    // The look references go along as pictures, then the ones given for this writing: the variants are written with them in view.
    const read = async (srcs: string[]) => (await Promise.all(srcs.map(readRef))).filter(r => r !== null);
    const refs = await read(doc.look?.refs ?? []), given = await read(input.refs ?? []);
    const images = [...refs, ...given].map(r => r.bytes.toString('base64'));
    const messages: ChatMessage[] = [
      { role: 'system', content: LOOK_VARIANTS_SYSTEM },
      { role: 'user', content: variantsPrompt({ doc, count: input.read ? 1 : input.count, ask: input.ask, pictures: refs.length, given: given.length, read: input.read }), ...(images.length && { images }) },
    ];
    let cost = 0;
    for (let attempt = 1; attempt <= 2; attempt++) {
      Object.assign(current, { phase: 'thinking', chars: 0 });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.9, numCtx: 16_384, numPredict: 4_000,
        onStatus: s => { current.phase = s; },
        onToken: (_, text) => { current.phase = 'writing'; current.chars = text.length; },
      });
      cost += reply.cost ?? 0;
      let errors: string[];
      try {
        const { variants, errors: problems } = normalizeVariants(extractJson(reply.content));
        errors = problems;
        if (variants.length) {
          const at = Date.now();
          const made: LookVariant[] = variants.slice(0, input.read ? 1 : input.count).map((v, i) => ({
            id: `${at.toString(36)}${i}${Math.random().toString(36).slice(2, 5)}`, ...v, at, ...(input.read && { read: true }), ...(input.ask?.trim() && { ask: input.ask.trim() }),
            ...(given.length && { refs: given.map(r => r.src) }), engine: input.engine, model: input.model,
          }));
          await updateStoryboard(doc.id, board => {
            if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
            return { ...board, lookVariants: [...made, ...(board.lookVariants ?? [])].slice(0, KEEP_VARIANTS) };
          });
          input.onSaved?.(doc.id);
          return finish({ ok: true, variants: made.map(v => v.id), ...(cost && { cost }) });
        }
      } catch (e) {
        errors = [(e as Error).message];
      }
      if (attempt === 2) throw new Error(`The art directions could not be used: ${errors.slice(0, 3).join(' ')}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${errors.join(' ')} Reply again with JSON only.` });
    }
  })().catch(e => finish({ ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

export function cancelVariantsJob() {
  if (!job) return false;
  job.controller.abort();
  return true;
}

export function variantsJobStatus(): VariantsStatus {
  return { job: job && publicJob(job), last };
}
