// One shot build at a time, held in the dev server so it survives the page being closed or reloaded, the
// same shape as a Blender build. When it ends, the run is recorded in the storyboard: which scene file the
// shot is, what the agent said, and the renderer features it reported missing.
//
// A run on the whole video (every scene in one Blender sequence) takes the same one place: the two would
// fight over the same Blender and the same shots.
import { stat } from 'node:fs/promises';
import { scriptHeadline, viewedAt, type AgentEvent, type AgentProgress } from '../src/agents/agent-events.ts';
import type { ShotDone, ShotJob, ShotStatus } from '../src/storyboard/api.ts';
import { parseNoteReplies, shotName, type LookTest, type ShotRun, type ShotTarget, type StoryboardDoc } from '../src/storyboard/types.ts';
import { runBlenderSequenceBuild, runBlenderShotBuild, type SequenceOptions } from './blender-shot-agent.ts';
import { startSequenceRender, startTakeRender } from './blender-shot-render.ts';
import { ensureVersion, saveVersion, shotFileInfo, type BlenderProject } from './blender-shot-store.ts';
import { lookFile, lookRefs, removeLookTest, runLookTest, type LookOptions } from './look-test.ts';
import { runShotBuild, type ShotOptions, type ShotResult } from './shot-agent.ts';
import { scenePath } from './scene-store.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { showcaseDoc, type LookBlender } from '../src/looks/library.ts';
import { runShowcaseBuild, type ShowcaseOptions } from './look-library-3d.ts';
import { showcaseFile, updateLibraryLook, versionOf } from './look-library-store.ts';
import { hold } from './busy.ts';

/** Enough log for a long run without letting one runaway agent eat the server's memory. */
const MAX_EVENTS = 2000;
/** Runs kept per shot. */
const KEEP_RUNS = 12;
/** Look tests kept per storyboard; an older one's files go with it. */
export const KEEP_LOOK_TESTS = 12;

interface Live extends ShotJob { controller: AbortController }

let job: Live | null = null;
let last: ShotDone | null = null;

const publicJob = (j: Live, since: number): ShotJob => ({
  id: j.id, board: j.board, scene: j.scene, name: j.name, engine: j.engine, model: j.model, direction: j.direction, ...(j.target && { target: j.target }),
  ...(j.sequence && { sequence: true }), ...(j.shots && { shots: j.shots }), ...(j.look && { look: true }), ...(j.variant && { variant: j.variant }),
  ...(j.batch && { batch: j.batch }), started: j.started,
  events: j.events.slice(Math.max(0, since)), ...(j.activity && { activity: j.activity }),
});

/** A run's tool calls as one line each ("patch_scene · 148 changes", "write_scene refused: …"), the newest last. */
export function stepsOf(events: AgentEvent[], max = 40): string[] {
  const lines: string[] = [];
  const open: number[] = [];
  for (const e of events) {
    if (e.type === 'tool') {
      const a = e.arguments;
      const detail = Array.isArray(a.changes) ? `${a.changes.length} change${a.changes.length === 1 ? '' : 's'}`
        : Array.isArray(a.ids) ? `${a.ids.length} objects` : a.scene !== undefined ? 'the whole scene'
          : typeof a.code === 'string' ? scriptHeadline(a.code) : viewedAt(a);
      open.push(lines.push(`${e.name}${detail ? ` · ${detail}` : ''}`) - 1);
    } else if (e.type === 'result') {
      const i = open.findLastIndex(k => lines[k].startsWith(e.name));
      if (i < 0) continue;
      const k = open.splice(i, 1)[0];
      if (!e.ok) lines[k] += ` · refused: ${(e.detail.split('\n').find(l => l.startsWith('- '))?.slice(2) ?? e.summary).slice(0, 120)}`;
    }
  }
  // A call with no result is the one the run stopped in.
  for (const k of open) lines[k] += ' · unfinished';
  return lines.length > max ? [`… ${lines.length - max} earlier steps`, ...lines.slice(-max)] : lines;
}

/** Whether the run tried to save the scene and every attempt was refused (by validation, the lock or its CLI). */
export function refusedWrites(events: AgentEvent[]) {
  const writes = events.filter(e => e.type === 'result' && (e.name === 'write_scene' || e.name === 'patch_scene')) as Extract<AgentEvent, { type: 'result' }>[];
  return writes.length > 0 && writes.every(e => !e.ok);
}

export interface ShotJobInput extends Omit<ShotOptions, 'signal' | 'onEvent' | 'onProgress'> {
  /** Build a CS Motion scene (left out) or the Blender shot. */
  target?: ShotTarget;
  /** The stopped run this one continues, recorded with the new run. */
  continues?: number;
  /** Told when the storyboard file has recorded the run. */
  onRecorded?(board: string): void;
}

/** The run options every job passes on to its agent. */
type RunHooks = Pick<ShotOptions, 'signal' | 'onEvent' | 'onProgress'>;

/** What sets one kind of job apart: what it builds, how it runs, where its run is recorded. */
interface JobSpec {
  doc: StoryboardDoc;
  /** The scene it builds, or '' for the whole video. */
  scene: string;
  /** The scene file or Blender project it writes. */
  name: string;
  input: Pick<ShotJobInput, 'engine' | 'model' | 'direction' | 'fresh' | 'continuing' | 'continues' | 'onRecorded'>;
  target?: ShotTarget;
  /** The whole video, the scenes it was asked to work on (empty for all), and the edit notes it addresses. */
  sequence?: { shots: string[]; notes: string[] };
  /** The scenes a run that is not the whole video builds, when not all of them: a showcase's applications. */
  shots?: string[];
  /** A look test, the generated art direction it tests, and its place in a run of several. */
  look?: true;
  variant?: string;
  batch?: { index: number; of: number };
  /** Told once the run has ended and been recorded, and the next job may start. */
  after?(done: ShotDone): void;
  /** The Blender project a run changes: kept as a version before it starts and after it ends. */
  project?: BlenderProject;
  run(o: RunHooks): Promise<ShotResult>;
  /** Whether the run saved what it builds since this time. */
  savedSince(since: number): Promise<boolean>;
  /** The storyboard with the run written into it. */
  record?(board: StoryboardDoc, run: ShotRun, done: ShotDone): StoryboardDoc;
  /** Where a run is kept when it is not a storyboard's (a library look's showcase): in place of `record`. */
  persist?(run: ShotRun, done: ShotDone): Promise<unknown>;
  /** Start the draft render a changed Blender project gets. */
  draft?(): Promise<unknown>;
}

function launch(spec: JobSpec): ShotJob {
  // `last` is set exactly when the current job ends, so an unfinished job is the only thing in the way.
  // The job stays after it ends, with its events, and `last` keeps the newest result even as the next job starts:
  // a page polling a moment late still sees how its run ended when another one (the next of a batch) has begun.
  if (running()) throw Object.assign(new Error('A shot is already being built. Wait for it or stop it.'), { status: 409 });
  const { doc, input } = spec, blender = !!spec.project;
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    board: doc.id, scene: spec.scene, name: spec.name, engine: input.engine, model: input.model, direction: input.direction,
    ...(spec.target && { target: spec.target }), ...(spec.sequence && { sequence: true, ...(spec.sequence.shots.length && { shots: spec.sequence.shots }) }),
    ...(spec.shots?.length && { shots: spec.shots }),
    ...(spec.look && { look: true }), ...(spec.variant && { variant: spec.variant }), ...(spec.batch && { batch: spec.batch }),
    started: Date.now(), events: [], controller: new AbortController(),
  };
  job = current;
  // A finished message is an event; what came before it was the progress towards it.
  const push = (e: AgentEvent) => { current.activity = undefined; if (current.events.length < MAX_EVENTS) current.events.push(e); };
  const progress = (p: AgentProgress) => {
    const same = current.activity && current.activity.phase === p.phase && current.activity.tool === p.tool && p.chars >= current.activity.chars;
    current.activity = { ...p, since: same ? current.activity!.since : Date.now() };
  };
  const tags = { ...(spec.target && { target: spec.target }), ...(spec.sequence && { sequence: true as const }), ...(spec.look && { look: true as const }) };

  /** What a Blender run left behind, kept as a version to come back to, named for what the run did. */
  const keep = async (done: ShotDone) => {
    if (!spec.project || !done.written) return undefined;
    const said = done.summary.split(/(?<=[.!?])\s/)[0] ?? '';
    const asked = input.direction.trim();
    const label = done.ok ? said || asked || 'Built by a run' : `Stopped (${done.error ?? 'unfinished'}): ${asked || 'the storyboard'}`;
    return (await saveVersion(spec.project, { label, kind: 'run', run: current.started }).catch(() => null))?.id;
  };

  const record = async (done: ShotDone, version?: string) => {
    const steps = stepsOf(current.events);
    const run: ShotRun = {
      // A continuation carries on its stopped run's ask, so continuing it again still knows what was wanted.
      at: current.started, engine: current.engine, model: current.model, fresh: input.fresh,
      direction: input.continuing ? [input.continuing.direction.trim(), current.direction.trim()].filter(Boolean).join('\n\n') : current.direction,
      ok: done.ok, summary: done.summary, ...(done.error && { error: done.error }), seconds: Math.round(done.seconds), ...(done.cost !== undefined && { cost: done.cost }),
      ...(steps.length && { steps }), ...(input.continues !== undefined && { continues: input.continues }), ...(spec.target === 'blender' && { target: 'blender' as const }),
      ...(version && { version }), ...(spec.sequence?.shots.length && { shots: spec.sequence.shots }),
      ...(spec.sequence?.notes.length && { notes: spec.sequence.notes }),
    };
    const saved = spec.persist ? spec.persist(run, done) : updateStoryboard(doc.id, board => {
      if (!board) throw new Error(`The storyboard "${doc.id}" is gone.`);
      return spec.record!(board, run, done);
    });
    await saved.then(() => input.onRecorded?.(doc.id), e => push({ type: 'text', text: `Could not record the run: ${(e as Error).message}` }));
  };

  /** A Blender project that changed is rendered as a draft straight away, so the storyboard plays the new version. */
  const draft = async () => {
    try { await spec.draft!(); return true; }
    catch (e) { push({ type: 'text', text: `The draft render did not start: ${(e as Error).message}` }); return false; }
  };

  const options = { signal: current.controller.signal, onEvent: push, onProgress: progress };
  // A Blender run changes the project's file: whatever is in it now (edits made by hand in Blender) is kept first.
  hold((spec.project ? ensureVersion(spec.project, 'Before a run: edits made outside a run').then(() => spec.run(options)) : spec.run(options)).then(
    async r => {
      // An answer is not a finished shot when every save was refused: the agent gave up on writing, or was not
      // allowed to. That run stopped short, so it can be continued.
      const refused = !blender && !r.written && refusedWrites(current.events);
      const done: ShotDone = {
        id: current.id, board: doc.id, scene: spec.scene, name: r.name, finished: Date.now(), ok: !refused, written: r.written, summary: r.summary, gaps: r.gaps, seconds: r.seconds,
        ...(refused && { error: 'It could not save the scene: every write it tried was refused.' }), ...(r.cost !== undefined && { cost: r.cost }), ...tags,
      };
      await record(done, await keep(done));
      if (spec.draft && r.written && await draft()) done.rendering = true;
      last = done;
      spec.after?.(done);
    },
    async e => {
      const stopped = current.controller.signal.aborted;
      push({ type: 'done', reason: stopped ? 'stopped' : 'answered', text: '' });
      // A run stopped or failed after a write still leaves a shot behind.
      const written = await spec.savedSince(current.started);
      const done: ShotDone = {
        id: current.id, board: doc.id, scene: spec.scene, name: current.name, finished: Date.now(), ok: false, written, summary: '', gaps: [],
        error: stopped ? 'Stopped.' : (e as Error).message, seconds: (Date.now() - current.started) / 1000, ...tags,
      };
      await record(done, await keep(done));
      last = done;
      spec.after?.(done);
    },
  ));
  return publicJob(current, 0);
}

export function startShotJob(input: ShotJobInput): ShotJob {
  const { doc, index } = input, scene = doc.scenes[index], blender = input.target === 'blender', name = shotName(doc, index);
  return launch({
    doc, scene: scene.id, name, input, ...(blender && { target: 'blender' as const, project: name }),
    run: o => blender ? runBlenderShotBuild({ ...input, ...o }) : runShotBuild({ ...input, ...o }),
    /** Whether the run saved its shot: the scene file, or the Blender project. */
    savedSince: since => blender
      ? shotFileInfo(name).then(f => (f.modified ?? 0) > since)
      : stat(scenePath(name)).then(s => s.mtimeMs > since, () => false),
    record: (board, run, done) => ({
      ...board,
      scenes: board.scenes.map(s => s.id !== scene.id ? s : {
        ...s,
        shot: {
          ...s.shot,
          // The shot is its scene file once one has been written; a failed first run leaves it unbuilt.
          ...(!blender && done.written && { scene: done.name }),
          // Only an answered run knows what was missing; a stopped or failed one keeps the last list.
          ...(!blender && done.ok && { gaps: done.gaps }),
          runs: [run, ...(s.shot?.runs ?? [])].slice(0, KEEP_RUNS),
        },
      }),
    }),
    ...(blender && { draft: () => startTakeRender({ doc, index, quality: 'draft', onRecorded: input.onRecorded }) }),
  });
}

export interface SequenceJobInput extends Omit<SequenceOptions, 'signal' | 'onEvent' | 'onProgress'> {
  /** The stopped run this one continues, recorded with the new run. */
  continues?: number;
  /** Told when the storyboard file has recorded the run (and each shot of the draft that follows). */
  onRecorded?(board: string): void;
}

/**
 * Build or revise the whole video as one Blender sequence; the shots it worked on render as a draft after. A run
 * that answered and changed the file has addressed the notes it was given, each with what it said about it.
 */
export function startSequenceJob(input: SequenceJobInput): ShotJob {
  const { doc } = input, project = { sequence: doc.id }, notes = input.notes ?? [];
  return launch({
    doc, scene: '', name: doc.id, input, target: 'blender', sequence: { shots: input.focus, notes: notes.map(n => n.id) }, project,
    run: o => runBlenderSequenceBuild({ ...input, ...o }),
    savedSince: since => shotFileInfo(project).then(f => (f.modified ?? 0) > since),
    record: (board, run, done) => {
      const replies = parseNoteReplies(done.summary), addressed = done.ok && done.written;
      return {
        ...board,
        sequence: {
          ...board.sequence,
          runs: [run, ...(board.sequence?.runs ?? [])].slice(0, KEEP_RUNS),
          ...(board.sequence?.notes && {
            notes: board.sequence.notes.map(n => !addressed || n.done || !run.notes?.includes(n.id) ? n
              : { ...n, done: { at: Date.now(), run: run.at, ...(replies.has(n.n) && { reply: replies.get(n.n)!.slice(0, 1000) }) } }),
          }),
        },
      };
    },
    draft: () => startSequenceRender({ doc, quality: 'draft', scenes: input.focus, onRecorded: input.onRecorded }),
  });
}

export interface LookJobInput extends Omit<LookOptions, 'signal' | 'onEvent' | 'onProgress' | 'onStills' | 'from'> {
  /** The earlier test whose stills this one restyles. */
  from?: LookTest;
  /** The generated art direction it tests; `notes` is its text. */
  variant?: string;
  batch?: { index: number; of: number };
  onRecorded?(board: string): void;
  /** Told once it has ended and been recorded. */
  after?(done: ShotDone): void;
}

/**
 * Test the art direction as stills. It takes the one place shot runs take: both drive Blender. When it ends the
 * test is recorded in the storyboard, newest first, with the art direction and references it was given, so
 * tests can be compared; the oldest beyond KEEP_LOOK_TESTS are dropped with their files.
 */
export function startLookJob(input: LookJobInput): ShotJob {
  const { doc, from } = input;
  let stills = 0, decided: string[] = [], review: LookTest['review'], kit: LookTest['kit'];
  return launch({
    doc, scene: '', name: input.id, input: { ...input, direction: '', fresh: !from }, target: 'blender', look: true,
    ...(input.variant && { variant: input.variant }), ...(input.batch && { batch: input.batch }), ...(input.after && { after: input.after }),
    run: async o => {
      const r = await runLookTest({ ...input, ...o, ...(from && { from: { id: from.id, notes: from.notes } }), onStills: n => { stills = n; } });
      ({ decided, review, kit } = r);
      return r;
    },
    savedSince: since => stat(lookFile(doc.id, input.id)).then(s => s.mtimeMs > since, () => false),
    record: (board, run, done) => {
      const test: LookTest = {
        id: input.id, at: run.at, notes: input.notes, refs: lookRefs(board, input.refs), moments: input.moments, engine: run.engine, model: run.model, render: input.render,
        ...(from && { from: from.id }), ...(input.variant && { variant: input.variant }), ok: done.ok && stills > 0, ...(done.error ? { error: done.error } : !stills && done.ok ? { error: 'The run built nothing to render.' } : {}),
        summary: done.summary, ...(decided.length && { decided }), stills, seconds: run.seconds, ...(run.cost !== undefined && { cost: run.cost }),
        ...(input.spec && { spec: input.spec }), ...(review && { review }), ...(kit && { kit }),
      };
      const tests = [test, ...(board.lookTests ?? []).filter(t => t.id !== test.id)];
      for (const old of tests.slice(KEEP_LOOK_TESTS)) removeLookTest(doc.id, old.id).catch(() => undefined);
      return { ...board, lookTests: tests.slice(0, KEEP_LOOK_TESTS) };
    },
  });
}

/**
 * Test several art directions on the same stills, one after another: the first builds them (or restyles `from`),
 * every next one restyles the first one's file, so the sets are built once and each look starts from the same
 * place. A test that is stopped, or leaves nothing to restyle, ends the run of them.
 */
export function startLookBatch(inputs: LookJobInput[]): ShotJob {
  const of = inputs.length;
  const next = (k: number, base: LookTest | undefined) => {
    const input = inputs[k];
    return startLookJob({
      ...input, ...(base && { from: base }), batch: { index: k + 1, of },
      after: done => {
        if (k + 1 >= of || /^Stopped/.test(done.error ?? '')) return;
        readStoryboard(input.doc.id).then(board => {
          const made = board.lookTests?.find(t => t.id === input.id);
          const first = base && k > 0 ? base : made;
          if (!first?.stills) return;
          next(k + 1, first);
        }).catch(() => undefined);
      },
    });
  };
  return next(0, inputs[0].from);
}

export interface ShowcaseJobInput extends Omit<ShowcaseOptions, 'signal' | 'onEvent' | 'onProgress' | 'onRendered'> {}

/**
 * Build a library look's showcase in 3D. It takes the one place shot runs take (both drive Blender), and is
 * kept in the look's version rather than a storyboard: its stills, its loops, and how the run went.
 */
export function startShowcaseJob(input: ShowcaseJobInput): ShotJob {
  const { look } = input, v = versionOf(look, input.version), doc = showcaseDoc(look, v), file = showcaseFile(look.id, v.id);
  let rendered: { stills: Record<string, string>; loops: Record<string, string> } = { stills: v.blender?.stills ?? {}, loops: v.blender?.loops ?? {} };
  let unbuilt: string[] = [];
  const keep = (blender: LookBlender) => updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.map(x => x.id === v.id ? { ...x, blender } : x) }));
  return launch({
    doc, scene: '', name: `${look.name} ${v.id}`, target: 'blender', ...(input.only?.length && { shots: input.only }),
    input: { engine: input.engine, model: input.model, direction: input.ask ?? '', fresh: false },
    run: async o => {
      const r = await runShowcaseBuild({ ...input, ...o, onRendered: x => { rendered = x; } });
      unbuilt = r.unbuilt;
      return r;
    },
    savedSince: since => stat(file).then(s => s.mtimeMs > since, () => false),
    persist: (run, done) => keep({
      at: run.at, engine: run.engine, model: run.model, ok: done.ok && Object.keys(rendered.stills).length > 0,
      ...(done.error ? { error: done.error } : !Object.keys(rendered.stills).length ? { error: 'Nothing was rendered.' } : {}),
      stills: rendered.stills, loops: rendered.loops, ...(unbuilt.length && { unbuilt }), ...(input.layer && { layer: input.layer }), ...(input.ask?.trim() && { ask: input.ask.trim() }),
      ...(done.summary && { summary: done.summary.slice(0, 4000) }), seconds: run.seconds, ...(run.cost !== undefined && { cost: run.cost }),
    }),
  });
}

/** The job that has not ended yet, if any. */
const running = () => job && last?.id !== job.id ? job : null;

/** The run going now, for what must wait for it: shotJobStatus().job is also the last one, once it has ended. */
export function runningShotJob(): ShotJob | null {
  const j = running();
  return j && publicJob(j, Number.MAX_SAFE_INTEGER);
}

export function cancelShotJob() {
  const j = running();
  if (!j) return false;
  j.controller.abort();
  return true;
}

export function shotJobStatus(since = 0): ShotStatus {
  return { job: job && publicJob(job, since), last };
}
