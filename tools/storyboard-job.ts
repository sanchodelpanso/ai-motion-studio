// Planning a new storyboard from a brief, one at a time, in the API process so it survives the page closing. The
// chosen engine writes it as one JSON object from the planning instructions and the guidance in library/learning
// (read fresh, and stamped on the board with a hash); it is normalized (src/storyboard/generate.ts), sent back once
// or twice with what was wrong if it cannot be used, runs past the length asked for or falls well short of it (the
// plan written closest to the length is the one kept), and saved as storyboards/<id>.json under a name of its own,
// with the brief, an empty review and the first entry of its revision log. Its mock is sketched (mock-job.ts) only
// when the creator asks, in the Sketch tab. The specialists (specialist-review.ts) review it only when the
// creator asks, in the Plan tab.
import type { BoardDone, BoardJob, BoardJobRequest, BoardStatus } from '../src/storyboard/api.ts';
import { PLANNING_VERSION, boardPrompt, extractJson, freeBoardId, lengthRepair, normalizeBoard, planTokens, repairPrompt } from '../src/storyboard/generate.ts';
import type { LookPick, StoryboardDoc } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { earlierVideos, loadGuidance } from './learning.ts';
import { explainFailure } from './limits.ts';
import { startRevisions } from './plan-review.ts';
import { listStoryboards, updateStoryboard } from './storyboard-store.ts';
import { hold } from './busy.ts';
import { slidePictureKey, slidePictures } from './slide-pictures.ts';
import { adoptSources } from './board-sources.ts';
import { startVersions } from './scene-versions.ts';
import { openingStretch } from '../src/storyboard/versions.ts';

/** Replies sent back with what was wrong before the run gives up. */
const REPAIRS = 2;

interface Live extends BoardJob { controller: AbortController }

let job: Live | null = null;
let last: BoardDone | null = null;

const publicJob = ({ controller: _, ...j }: Live): BoardJob => j;

function clientFor(r: BoardJobRequest): ChatClient {
  if (r.engine === 'claude') return new NodeClaudeClient((r.effort ?? 'medium') as ClaudeEffort);
  if (r.engine === 'codex') return new NodeCodexClient((r.effort ?? 'medium') as CodexEffort);
  if (r.engine === 'gemini') return new NodeGeminiClient();
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

export interface BoardJobInput extends Omit<BoardJobRequest, 'looks'> {
  /** The library looks picked to try it in first, with their names: kept on the board for Look & style. */
  lookPicks?: LookPick[];
  /** A planning procedure other than the usual one: a folder of library/learning/skills. */
  planningSkill?: string;
  /** The engine's client, replaceable by a scripted one in tests. */
  client?: ChatClient;
  /** Told when the new storyboard is saved. */
  onSaved?(name: string): void;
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
    const { system, hash, cards } = await loadGuidance(input.planningSkill);
    const earlier = await earlierVideos(input.brief?.buildsOn);
    // The deck's pictures go with the request: on many decks they are the content. A local model may not read pictures.
    const pictures = input.engine === 'ollama' ? { images: [], slides: [] } : await slidePictures(input.presentation ?? input.brief?.presentation);
    const messages: ChatMessage[] = [{ role: 'system', content: system }, {
      role: 'user', content: boardPrompt({ ...input, earlier, ...(pictures.images.length && { slidePictures: { count: pictures.images.length, key: slidePictureKey(pictures.slides) } }) }),
      ...(pictures.images.length && { images: pictures.images }),
    }];
    let cost = 0;
    // The usable plan closest to the length asked for: what is saved if none comes in within it.
    let closest: StoryboardDoc | null = null;
    const offBy = (d: StoryboardDoc) => Math.abs(d.duration - input.minutes * 60);
    const save = async (planned: StoryboardDoc) => {
      const id = planned.id;
      // The deck's pictures become the board's own: copied from where they waited into its sources folder.
      const deck = input.brief?.presentation ?? input.presentation;
      const brief = input.brief && deck ? { ...input.brief, presentation: await adoptSources(deck, id) } : input.brief;
      const doc: StoryboardDoc = {
        ...planned,
        ...(brief && { source: 'Planned from a brief on the storyboard page', brief, review: { revision: 0, findings: [] } }),
        ...(input.lookPicks?.length && { lookPicks: input.lookPicks }),
        guidance: { prompt: PLANNING_VERSION, hash, cards, engine: input.engine, model: input.model, ...(input.effort && { effort: input.effort }), at: Date.now(), ...(cost && { cost }) },
      };
      await updateStoryboard(id, () => doc);
      await startRevisions(id, doc.scenes, 'plan', doc.guidance);
      input.onSaved?.(id);
      finish({ ok: true, name: id, title: doc.title, scenes: doc.scenes.length, duration: doc.duration, ...(cost && { cost }) });
      // The other openings the creator picked are written as versions of the plan's opening while the page opens it
      // (by the engine that planned it: never behind a scripted client, which only answers the plan).
      const others = brief?.hook?.alternatives ?? [];
      if (others.length && !input.client) {
        const open = openingStretch(doc);
        startVersions(id, {
          from: doc.scenes[open.from].id, to: doc.scenes[open.to].id, title: 'Opening',
          directions: others.map(h => `Open with this instead, keeping close to its words, then hand over to the rest of the video as the opening does now: ${h}`),
        }).catch(() => undefined);
      }
    };
    for (let attempt = 1; attempt <= REPAIRS + 1; attempt++) {
      Object.assign(current, { attempt, phase: 'thinking', chars: 0, scenes: 0 });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.7, research: !!input.brief?.research,
        // A storyboard is long: leave room for it on a local model, and more for a longer video.
        numCtx: planTokens(input.minutes) + 8_768, numPredict: planTokens(input.minutes),
        onStatus: s => { current.phase = s; },
        onToken: (_, text) => {
          current.phase = 'writing';
          current.chars = text.length;
          current.scenes = (text.match(/"narration"\s*:/g) ?? []).length;
        },
      });
      cost += reply.cost ?? 0;
      current.phase = 'checking';
      let errors: string[] = [], repair: string;
      try {
        const raw = extractJson(reply.content);
        const taken = new Set((await listStoryboards()).map(b => b.name));
        const id = freeBoardId(String((raw as { title?: unknown }).title ?? input.prompt), taken);
        const result = normalizeBoard(raw, id, input.look, input.target);
        if (result.doc) {
          if (!closest || offBy(result.doc) < offBy(closest)) closest = result.doc;
          // A plan that runs past the length asked for is sent back to be cut, and one well short of it to be
          // filled, like one that cannot be used.
          const off = lengthRepair(result.doc, input.minutes);
          if (!off) return await save(result.doc);
          repair = off;
        } else {
          errors = result.errors;
          repair = repairPrompt(errors);
        }
      } catch (e) {
        errors = [(e as Error).message];
        repair = repairPrompt(errors);
      }
      if (attempt > REPAIRS) {
        // Still off the length after the last try: a plan the creator can cut or fill is worth more than none.
        if (closest) return await save(closest);
        throw new Error(`The storyboard could not be used: ${errors.slice(0, 3).join(' ')}`);
      }
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: repair });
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
