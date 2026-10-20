import type { ChatRequest, ChatResult } from './ollama.ts';

export interface ModelRun {
  id: string; revision: number; board?: string; engine: string; model: string; source: string; started: number; updated: number;
  finished?: number; state: 'running' | 'completed' | 'failed' | 'stopped'; phase: string;
  input: string; thinking: string; output: string; logs: string; error?: string; historical?: boolean;
}
export type ModelRunSummary = Omit<ModelRun, 'input' | 'thinking' | 'output' | 'logs'> & { historyId: string };
export interface ModelObserver {
  phase(value: string): void;
  append(field: 'thinking' | 'output' | 'logs', text: string): void;
  /** An agent's event as the CLI sent it (its tool calls and their results, pictures and all): for the training log. */
  event?(value: unknown): void;
  finish(result?: unknown, error?: unknown): void;
}
let observe: ((engine: string, model: string, input: unknown) => ModelObserver) | undefined;
/** Installed only in the API process; browser clients and standalone scripts remain unchanged. */
export function setModelObserver(next: typeof observe) { observe = next; }
export function observeModel(engine: string, model: string, input: unknown) { return observe?.(engine, model, input); }

let expand: ((req: ChatRequest) => Promise<ChatRequest>) | undefined;
/** Installed only in the API process: what a request is turned into before any engine reads it (the look library's @references). */
export function setRequestExpander(next: typeof expand) { expand = next; }

export async function observedChat(engine: string, req: ChatRequest, run: (req: ChatRequest) => Promise<ChatResult>): Promise<ChatResult> {
  if (expand) req = await expand(req);
  const live = observeModel(engine, req.model, { messages: req.messages, tools: req.tools, format: req.format, temperature: req.temperature, numCtx: req.numCtx, numPredict: req.numPredict, think: req.think, reasoningEffort: req.reasoningEffort });
  if (!live) return run(req);
  let wrote = false, thought = false;
  try {
    const result = await run({ ...req,
      onStatus: status => { live.phase(status); req.onStatus?.(status); },
      onThinking: (delta, text) => { thought = true; live.phase('thinking'); live.append('thinking', delta); req.onThinking?.(delta, text); },
      onToken: (delta, text) => { wrote = true; live.phase('writing'); live.append('output', delta); req.onToken?.(delta, text); },
    });
    if (!wrote) live.append('output', result.content);
    if (!thought && result.thinking) live.append('thinking', result.thinking);
    live.finish({ ...result, content: undefined, thinking: undefined });
    return result;
  } catch (error) { live.finish(undefined, error); throw error; }
}
