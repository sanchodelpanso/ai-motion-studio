// Planning a new storyboard from a brief, one at a time, in the API process so it survives the page closing. The
// chosen engine writes it as one JSON object from the planning instructions and the guidance in library/learning
// (read fresh, and stamped on the board with a hash); it is normalized (src/storyboard/generate.ts), sent back once
// or twice with what was wrong if it cannot be used, and saved as storyboards/<id>.json under a name of its own,
// with the brief, an empty review and the first entry of its revision log. Then its mock is sketched (mock-job.ts),
// cheaply, scene by scene, while the page shows it, and the specialists review its opening and the connections
// between its scenes (specialist-review.ts), proposing edits the creator keeps or discards in the Plan tab.
import type { BoardDone, BoardJob, BoardJobRequest, BoardStatus } from '../src/storyboard/api.ts';
import { PLANNING_VERSION, boardPrompt, extractJson, freeBoardId, normalizeBoard, repairPrompt } from '../src/storyboard/generate.ts';
import type { LookPick, StoryboardDoc } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { earlierVideos, loadGuidance } from './learning.ts';
import { explainFailure } from './limits.ts';
import { startMockJob } from './mock-job.ts';
import { startRevisions } from './plan-review.ts';
import { startSpecialists } from './specialist-review.ts';
import { listStoryboards, updateStoryboard } from './storyboard-store.ts';
import { hold } from './busy.ts';

/** Replies sent back with what was wrong before the run gives up. */
const REPAIRS = 2;

interface Live extends BoardJob { controller: AbortController }

let job: Live | null = null;
let last: BoardDone | null = null;

const publicJob = ({ controller: _, ...j }: Live): BoardJob => j;

function clientFor(r: BoardJobRequest): ChatClient {
  if (r.engine === 'claude') return new NodeClaudeClient((r.effort ?? 'medium') as ClaudeEffort);
  if (r.engine === 'codex') return new NodeCodexClient((r.effort ?? 'medium') as CodexEffort);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

export interface BoardJobInput extends Omit<BoardJobRequest, 'looks'> {
  /** The library looks picked to try it in first, with their names: kept on the board for Look & style. */
  lookPicks?: LookPick[];
  /** The engine's client, replaceable by a scripted one in tests. */
  client?: ChatClient;
  /** Told when the new storyboard is saved, and as its sketch is. */
  onSaved?(name: string): void;
  /** Sketch its mock once it is saved (the default). */
  animate?: boolean;
  /** Have the specialists review it once it is saved: the default, unless the client is a scripted one. */
  specialists?: boolean;
}

export function startBoardJob(input: BoardJobInput): BoardJob {
  if (job) throw Object.assign(new Error('A storyboard is already being written. Wait for it or stop it.'), { status: 409 });
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    prompt: input.prompt, minutes: input.minutes, engine: input.engine, model: input.model,
    started: Date.now(), phase: 'thinking', attempt: 1, chars: 0, scenes: 0, controller: new AbortController(),
  };
  job = current;
  last = null;
  const client = input.client ?? clientFor(input);

  const finish = (done: Omit<BoardDone, 'id' | 'finished' | 'seconds'>) => {
    last = { id: current.id, finished: Date.now(), seconds: (Date.now() - current.started) / 1000, ...done };
    job = null;
  };

  hold((async () => {
    // The guidance as it is now: an edit to a card or the skill reaches the next plan, never this one.
    const { system, hash, cards } = await loadGuidance();
    const earlier = await earlierVideos(input.brief?.buildsOn);
    const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: boardPrompt({ ...input, earlier }) }];
    let cost = 0;
    for (let attempt = 1; attempt <= REPAIRS + 1; attempt++) {
      Object.assign(current, { attempt, phase: 'thinking', chars: 0, scenes: 0 });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.7,
        // A storyboard is long: leave room for it on a local model.
        numCtx: 32_768, numPredict: 24_000,
        onStatus: s => { current.phase = s; },
        onToken: (_, text) => {
          current.phase = 'writing';
          current.chars = text.length;
          current.scenes = (text.match(/"narration"\s*:/g) ?? []).length;
        },
      });
      cost += reply.cost ?? 0;
      current.phase = 'checking';
      let errors: string[];
      try {
        const raw = extractJson(reply.content);
        const taken = new Set((await listStoryboards()).map(b => b.name));
        const id = freeBoardId(String((raw as { title?: unknown }).title ?? input.prompt), taken);
        const result = normalizeBoard(raw, id, input.look, input.target);
        if (result.doc) {
          const doc: StoryboardDoc = {
            ...result.doc,
            ...(input.brief && { source: 'Planned from a brief on the storyboard page', brief: input.brief, review: { revision: 0, findings: [] } }),
            ...(input.lookPicks?.length && { lookPicks: input.lookPicks }),
            guidance: { prompt: PLANNING_VERSION, hash, cards, engine: input.engine, model: input.model, ...(input.effort && { effort: input.effort }), at: Date.now(), ...(cost && { cost }) },
          };
          await updateStoryboard(id, () => doc);
          await startRevisions(id, doc.scenes, 'plan', doc.guidance);
          input.onSaved?.(id);
          let animating = false;
          if (input.animate !== false) {
            try {
              startMockJob({ doc, ...(input.onSaved && { onSaved: input.onSaved }) });
              animating = true;
            } catch { /* the board is saved; its sketch can be drawn from the page */ }
          }
          if (input.specialists ?? !input.client) {
            try { startSpecialists(id); } catch { /* the board is saved; the Plan tab can run them */ }
          }
          finish({ ok: true, name: id, title: doc.title, scenes: doc.scenes.length, duration: doc.duration, animating, ...(cost && { cost }) });
          return;
        }
        errors = result.errors;
      } catch (e) {
        errors = [(e as Error).message];
      }
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: repairPrompt(errors) });
      if (attempt > REPAIRS) throw new Error(`The storyboard could not be used: ${errors.slice(0, 3).join(' ')}`);
    }
  })().catch(e => finish({ ok: false, error: current.controller.signal.aborted ? 'Stopped.' : explainFailure((e as Error).message) })));
  return publicJob(current);
}

export function cancelBoardJob() {
  if (!job) return false;
  job.controller.abort();
  return true;
}

export function boardJobStatus(): BoardStatus {
  return { job: job && publicJob(job), last };
}
