// Planning a new storyboard from a brief, one at a time, in the API process so it survives the page closing. The
// chosen engine writes it as the draft of a motion graph (MG-20: src/storyboard/graph-plan.ts) from the planner's
// form, the guidance in library/learning and the approach (read fresh, and stamped on the board with a hash); it is
// normalized, sent back once or twice with what was wrong if it cannot be used, runs past the length asked for or
// falls well short of it (the plan written closest to the length is the one kept), and saved as storyboards/<id>.json
// under a name of its own, with the brief (its source kept whole beside it), the first entry of its revision log, and
// its motion graph in the look and world picked, so its scenes play at once as placeholders.
import type { BoardDone, BoardJob, BoardJobRequest, BoardStatus } from '../src/storyboard/api.ts';
import { extractJson, freeBoardId, lengthRepair, planTokens, repairPrompt } from '../src/storyboard/generate.ts';
import { GRAPH_PLANNING_VERSION, graphBoardPrompt, normalizeGraphBoard } from '../src/storyboard/graph-plan.ts';
import type { MotionDoc } from '../src/mg/types.ts';
import { readMotion, writeMotion } from './motion/store.ts';
import { FRAME, MAX_PLAN_REFS, type LookPick, type PlanRef, type StoryboardDoc } from '../src/storyboard/types.ts';
import { readRef } from './image-store.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { earlierVideos, loadGraphGuidance } from './learning.ts';
import { explainFailure } from './limits.ts';
import { startRevisions } from './plan-review.ts';
import { listStoryboards, updateStoryboard } from './storyboard-store.ts';
import { hold } from './busy.ts';
import { slidePictureKey, slidePictures } from './slide-pictures.ts';
import { adoptSources, keepSource } from './board-sources.ts';
import { engineClient } from './engine-client.ts';

/** Larger than this, a reference picture is more than a request should carry, and is left out. */
const MAX_REF_BYTES = 4_500_000;

/** The reference pictures a model can read, in order, each with its note; one that is gone or too big is left out. */
async function planRefPictures(refs: PlanRef[] = []): Promise<(PlanRef & { b64: string })[]> {
  const read = await Promise.all(refs.slice(0, MAX_PLAN_REFS).map(async r => {
    const got = await readRef(r.src);
    return got?.ext && got.bytes.length <= MAX_REF_BYTES ? { ...r, b64: got.bytes.toString('base64') } : null;
  }));
  return read.filter(r => r !== null);
}

/** Replies sent back with what was wrong before the run gives up. */
const REPAIRS = 2;

interface Live extends BoardJob { controller: AbortController }

let job: Live | null = null;
let last: BoardDone | null = null;

const publicJob = ({ controller: _, ...j }: Live): BoardJob => j;

function clientFor(r: BoardJobRequest): ChatClient { return engineClient(r.engine, { effort: r.effort }); }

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
    const { system, hash, cards, approach } = await loadGraphGuidance(input.approach, input.planningSkill);
    const earlier = await earlierVideos(input.brief?.buildsOn);
    // The deck's pictures go with the request: on many decks they are the content. A local model may not read pictures.
    const pictures = input.engine === 'ollama' ? { images: [], slides: [] } : await slidePictures(input.presentation ?? input.brief?.presentation);
    // The creator's reference pictures follow the slides', numbered after them: what the things look like and how big.
    const refs = input.engine === 'ollama' ? [] : await planRefPictures(input.refs);
    const images = [...pictures.images, ...refs.map(r => r.b64)];
    const messages: ChatMessage[] = [{ role: 'system', content: system }, {
      role: 'user', content: graphBoardPrompt({
        ...input, earlier, approach: { name: approach.name, medium: approach.medium },
        ...(pictures.images.length && { slidePictures: { count: pictures.images.length, key: slidePictureKey(pictures.slides) } }),
        ...(refs.length && { refPictures: { first: pictures.images.length + 1, notes: refs.map(r => r.note ?? '') } }),
      }),
      ...(images.length && { images }),
    }];
    let cost = 0;
    // The usable plan closest to the length asked for: what is saved if none comes in within it.
    let closest: StoryboardDoc | null = null;
    const offBy = (d: StoryboardDoc) => Math.abs(d.duration - input.minutes * 60);
    const save = async (planned: StoryboardDoc) => {
      const id = planned.id;
      // The deck's pictures become the board's own, and its text is kept whole beside the board, not in it.
      const deck = input.brief?.presentation ?? input.presentation;
      const brief = input.brief && (deck ? { ...input.brief, presentation: await keepSource(await adoptSources(deck, id), id) } : input.brief);
      const doc: StoryboardDoc = {
        ...planned,
        approach: approach.id,
        ...(input.refs?.length && { planRefs: input.refs }),
        ...(input.frame && (input.frame[0] !== FRAME[0] || input.frame[1] !== FRAME[1]) && { frame: input.frame }),
        ...(brief && { source: 'Planned from a brief on the storyboard page', brief }),
        review: { revision: 0, findings: [] },
        ...(input.lookPicks?.length && { lookPicks: input.lookPicks }),
        guidance: { prompt: GRAPH_PLANNING_VERSION, hash, cards, engine: input.engine, model: input.model, ...(input.effort && { effort: input.effort }), at: Date.now(), ...(cost && { cost }) },
      };
      await updateStoryboard(id, () => doc);
      await startRevisions(id, doc.scenes, 'plan', doc.guidance);
      // Its motion graph in the look and world picked: the scenes play at once, as their drafts' placeholders.
      const pick = input.lookPicks?.[0], look2d = pick && { library: pick.look, version: pick.version };
      const world = input.world ? { library: input.world, version: 'v1', dim: '3d' as const } : undefined;
      const look: MotionDoc['look'] | undefined = approach.medium === '3d' ? world ?? look2d : look2d ?? world;
      if (look && !await readMotion(id)) await writeMotion(id, { version: 1, look, ...(approach.medium === 'mixed' && world && look !== world && { look3d: world }), components: {}, sequences: {} });
      input.onSaved?.(id);
      finish({ ok: true, name: id, title: doc.title, scenes: doc.scenes.length, duration: doc.duration, ...(cost && { cost }), ...(current.sentBack?.length && { sentBack: current.sentBack }) });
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
        const script = input.brief?.script?.trim();
        const result = normalizeGraphBoard(raw, id, { medium: approach.medium, look: input.look, target: input.target, ...(script && { script }) });
        if (result.doc) {
          if (!closest || offBy(result.doc) < offBy(closest)) closest = result.doc;
          // A plan that runs past the length asked for is sent back to be cut, and one well short of it to be
          // filled, like one that cannot be used. A plan from the creator's script is as long as the script.
          const off = script ? null : lengthRepair(result.doc, input.minutes);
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
      // what was wrong, kept on the job so the page (and a log) can say why it is trying again
      current.sentBack = [...current.sentBack ?? [], errors.length ? errors.slice(0, 12) : [repair.split('\n')[0]]];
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
