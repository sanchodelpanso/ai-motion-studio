// Runs on the look library, in the dev server so they carry on when the page closes: mixing looks into a new one (its
// words and parts, one text call), reading one from a presentation's pictures (the same), writing one for a storyboard
// from its plan and what the creator asks of its colours and style (the same), proposing a version's showcase (its parts and ten applications, one text call),
// and drawing it in 2D (the style once, then each
// application, a few at a time, each checked in the sandbox and sent back until it runs, and saved as soon as it
// does). One run per look at a time.
//
// A drawn version is kept as it is. Iterating on it makes the next version: the style is redone with what the
// director asked and every application revised from its own code, keeping its blocking, so versions compare
// like for like; an application with a note of its own is revised with that note too.
import { ANIMATIC_SYSTEM, extractCode, missingSkills, repairCodePrompt, scenePrompt, styleUseWarnings, stylePrompt, teachStylePrompt, transitionOf, type SceneExample } from '../src/storyboard/animatic.ts';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { extractJson } from '../src/storyboard/generate.ts';
import { beatsOf, durationOf } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import type { ClaudeEffort } from '../src/agents/claude.ts';
import type { CodexEffort } from '../src/agents/codex.ts';
import { BOARD_APPLICATIONS, DECK_APPLICATIONS, DECK_LOOK_PICTURES, MAX_DECK_TEXT, MAX_LOOK_PREFS, normalizeApplications, showcaseDoc, specOf, type LibraryLook, type LookApplication, type LookBoard, type LookDeck, type LookJob, type LookJobDone, type LookJobStatus, type LookRunRequest, type LookSketch, type LookVersion } from '../src/looks/library.ts';
import { addPrompt, addSystem, boardPrompt, boardSystem, compactReasoning, deckPrompt, deckSystem, mixPrompt, mixSystem, proposeCount, proposePrompt, proposeSystem, showcaseIndex } from '../src/looks/propose.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { checkAnimaticCode, probeTimes, type CodeCheck } from './animatic-check.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { createLibraryLook, deleteLibraryLook, readLibraryLooks, updateLibraryLook, versionOf } from './look-library-store.ts';
import { readRef } from './image-store.ts';
import { hold } from './busy.ts';
import { deckLookRefs } from './slide-pictures.ts';
import type { Activity, ActivityStatus } from '../src/storyboard/api.ts';
import { DATA_ROOT, RENDERS_DIR, SCENES_DIR } from './scene-store.ts';
import { copyFile, mkdir } from 'node:fs/promises';

/** Replies sent back with what failed before an application is given up on. */
const REPAIRS = 2;
/** Look references an application being drawn sees; the style sees them all. */
const APP_REFS = 2;
/** A presentation's pictures a proposal from it reads for its content, spread over the deck. */
const DECK_PICTURES = 6;
/** A picture among the style references, as a version keeps a deck's. */
const REF_PICTURE = /^refs\/[\w.-]{1,200}\.(png|jpe?g|webp)$/i;

/**
 * A deck's pictures as a version keeps them: a deck just attached has a few of its pictures (spread over it)
 * copied among the style references, since its own wait in the deck's drafts and are cleared; a deck kept with a
 * version has its copies already.
 */
async function keptDeckPictures(pictures: string[] = []): Promise<string[]> {
  const drafts = pictures.filter(p => p.startsWith('storyboards/sources/')), kept = pictures.filter(p => REF_PICTURE.test(p));
  return [...new Set([...(drafts.length ? await deckLookRefs(drafts, DECK_PICTURES) : []), ...kept])].slice(0, DECK_PICTURES);
}
/** Worked examples a local model is shown per application, and the longest scene code shown as one. */
const EXAMPLES = 2;
const EXAMPLE_MAX = 9000;

interface Live extends LookJob { controller: AbortController; cost: number }

const jobs = new Map<string, Live>();
const lasts = new Map<string, LookJobDone>();
const LAST_DIR = path.join(RENDERS_DIR, 'look-jobs');

const lastPath = (look: string) => path.join(LAST_DIR, `${encodeURIComponent(look)}.json`);
const readLast = (look: string): LookJobDone | null => {
  try {
    const done = JSON.parse(readFileSync(lastPath(look), 'utf8')) as LookJobDone;
    return done.look === look && typeof done.id === 'string' && typeof done.finished === 'number' ? done : null;
  } catch { return null; }
};
const persistLast = (done: LookJobDone) => {
  try {
    mkdirSync(LAST_DIR, { recursive: true });
    const target = lastPath(done.look), temp = `${target}.${process.pid}.tmp`;
    writeFileSync(temp, JSON.stringify(done));
    renameSync(temp, target);
  } catch { /* Losing monitoring state must never make a completed look job fail. */ }
};
const clearLast = (look: string) => {
  lasts.delete(look);
  try { rmSync(lastPath(look), { force: true }); } catch { /* The next run can still begin. */ }
};

const publicJob = ({ controller: _, cost: __, ...j }: Live): LookJob => ({ ...j, todo: [...j.todo], drawing: [...j.drawing], done: [...j.done], failed: [...j.failed] });
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

/** The chat client for an engine; Codex answers JSON when asked to, and code in a fenced block otherwise. */
function clientFor(r: LookRunRequest, json: boolean): ChatClient {
  if (r.engine === 'claude') return new NodeClaudeClient((r.effort ?? 'medium') as ClaudeEffort, json);
  if (r.engine === 'codex') return new NodeCodexClient((r.effort ?? 'medium') as CodexEffort, json);
  if (r.engine === 'gemini') return new NodeGeminiClient(json);
  return new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
}

function begin(look: LibraryLook, version: string, kind: LookJob['kind'], r: LookRunRequest): Live {
  if (jobs.has(look.id)) throw fail(409, `"${look.name}" is already being worked on. Wait for it or stop it.`);
  const current: Live = {
    id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, look: look.id, version, kind, engine: r.engine, model: r.model,
    started: Date.now(), phase: kind === 'sketch' || kind === 'teach' ? 'style' : 'thinking', todo: [], drawing: [], done: [], failed: [], controller: new AbortController(), cost: 0,
  };
  jobs.set(look.id, current);
  clearLast(look.id);
  return current;
}

function end(current: Live, done: { ok: boolean; error?: string; suggestion?: LookApplication }) {
  const result: LookJobDone = {
    id: current.id, look: current.look, version: current.version, kind: current.kind, finished: Date.now(), seconds: (Date.now() - current.started) / 1000,
    ...(current.cost && { cost: current.cost }), ...done,
  };
  lasts.set(current.look, result);
  persistLast(result);
  jobs.delete(current.look);
}

const pictures = async (refs: string[]) => (await Promise.all(refs.map(readRef))).filter(r => r !== null);

export interface ProposeInput extends LookRunRequest {
  look: LibraryLook; version: string; ask?: string; keep?: string[]; topics?: boolean; domain?: string;
  /** Take every application from this presentation; its pictures are read for its content, and kept with the version. */
  deck?: LookDeck;
  /** Take every application from this storyboard's scenes. */
  board?: StoryboardDoc;
  client?: ChatClient;
}

/** Plan a draft version's showcase: its spec and its applications, around the ones the director keeps. */
export function startPropose(input: ProposeInput): LookJob {
  const { look } = input, v = versionOf(look, input.version);
  if (v.sketch) throw fail(409, `${v.id} is drawn and kept as it is: make a new version from it to change its applications.`);
  const kept = v.applications.filter(a => input.keep?.includes(a.id));
  const current = begin(look, v.id, 'propose', input);
  const client = input.client ?? clientFor(input, true);

  hold((async () => {
    const { deck, board } = input, want = proposeCount(kept.length, deck ? 'deck' : board ? 'board' : undefined);
    const refs = await pictures(v.refs), index = showcaseIndex(await readLibraryLooks(), { look: look.id, version: v.id });
    // A look read from this deck has some of its pictures as its own: those are not sent twice.
    const deckRefs = deck ? await keptDeckPictures(deck.pictures) : [], shared = deckRefs.some(r => v.refs.includes(r));
    const slides = await pictures(deckRefs.filter(r => !v.refs.includes(r)));
    const images = [...refs, ...slides].map(r => r.bytes.toString('base64'));
    const messages: ChatMessage[] = [
      { role: 'system', content: proposeSystem(!!input.topics, input.domain, !!deck, !!board) },
      {
        role: 'user', content: proposePrompt({
          name: look.name, notes: v.notes, pictures: refs.length, ask: input.ask, keep: kept, topics: input.topics, domain: input.domain, index,
          ...(deck && { deck: { filename: deck.filename, text: deck.text, topic: deck.topic, pictures: slides.length, shared } }), ...(board && { board }),
        }), ...(images.length && { images }),
      },
    ];
    for (let attempt = 1; attempt <= 2; attempt++) {
      Object.assign(current, { phase: 'thinking' });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.9, numCtx: 16_384, numPredict: 6_000,
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const raw = extractJson(reply.content) as { topic?: unknown };
        // From a presentation, every application carries its topic: the one it had, else the one the model names.
        const topic = deck && (deck.topic || (typeof raw.topic === 'string' && raw.topic.trim()) || deck.filename || 'the presentation').slice(0, 60);
        const subject = topic || board?.title.slice(0, 60) || input.domain?.slice(0, 60);
        const made = normalizeApplications(raw, kept.map(a => a.id)).slice(0, want)
          .map(a => subject ? { ...a, domain: subject } : a), spec = specOf(raw);
        if (made.length) {
          // The version keeps the deck's words and its pictures' copies, to propose from again as it was.
          const from: LookDeck | undefined = deck && {
            filename: deck.filename, text: deck.text.slice(0, MAX_DECK_TEXT), ...(deck.slides && { slides: deck.slides }),
            ...(deckRefs.length && { pictures: deckRefs }), topic: topic || deck.filename,
          };
          await updateLibraryLook(look.id, l => ({
            ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, applications: [...kept, ...made], ...(spec && { spec }), ...(from && { deck: from }) }),
          }));
          return end(current, { ok: true });
        }
        problem = 'It has no applications with a title and a brief.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The applications could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  })().catch(e => end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

export interface MixInput extends LookRunRequest {
  /** The new look, made for this run with the parents' names, to write. */
  look: LibraryLook;
  parents: { look: LibraryLook; version: LookVersion }[];
  ask?: string;
  client?: ChatClient;
}

/**
 * Write a new look mixed from two or three of the library's: its name, its art direction in words (starting "Mix:
 * A × B.") and its parts, with no pictures of its own. The parents' pictures are shown so the words can carry them.
 */
export function startMix(input: MixInput): LookJob {
  const { look } = input, v = look.versions[0], names = input.parents.map(p => p.look.name);
  const current = begin(look, v.id, 'mix', input);
  const client = input.client ?? clientFor(input, true);

  hold((async () => {
    const refs = await Promise.all(input.parents.map(p => pictures(p.version.refs.slice(0, APP_REFS))));
    const images = refs.flat();
    const messages: ChatMessage[] = [
      { role: 'system', content: mixSystem },
      { role: 'user', content: mixPrompt(input.parents.map((p, i) => ({ name: p.look.name, notes: p.version.notes, spec: p.version.spec, pictures: refs[i].length })), input.ask), ...(images.length && { images: images.map(r => r.bytes.toString('base64')) }) },
    ];
    for (let attempt = 1; attempt <= 2; attempt++) {
      Object.assign(current, { phase: 'thinking' });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.8, numCtx: 16_384, numPredict: 4_000,
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const raw = extractJson(reply.content) as { name?: unknown; notes?: unknown };
        const notes = typeof raw.notes === 'string' ? raw.notes.trim() : '', spec = specOf(raw);
        const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
        if (notes && spec) {
          await updateLibraryLook(look.id, l => ({
            ...l, ...(name && { name }),
            versions: l.versions.map(x => x.id !== v.id ? x : { ...x, notes: `Mix: ${names.join(' × ')}.\n\n${notes}`, spec }),
          }));
          return end(current, { ok: true });
        }
        problem = notes ? 'Its spec has no usable family.' : 'It has no notes.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The mix could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  })().catch(e => end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

/** A presentation's file name as a look says it. */
const deckName = (filename: string) => filename.replace(/\.pptx$/i, '').trim().slice(0, 80);

/**
 * A new look made from a presentation, for a run to write: a few of the deck's pictures (spread over it) copied in as
 * its own, and the deck itself kept with its version from the start, so its showcase is proposed from the deck with
 * nothing attached again. Null when none of the deck's pictures can be read.
 */
export async function createDeckLook(deck: LookDeck): Promise<LibraryLook | null> {
  const refs = await deckLookRefs(deck.pictures ?? [], DECK_LOOK_PICTURES);
  if (!refs.length) return null;
  const name = deckName(deck.filename);
  const look = await createLibraryLook(`Look of ${name || 'a presentation'}`.slice(0, 80), `From the presentation${name ? ` "${name}"` : ''}.`, refs);
  const kept: LookDeck = { ...deck, text: deck.text.slice(0, MAX_DECK_TEXT), pictures: refs };
  return updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.map(v => v.id === look.versions[0].id ? { ...v, deck: kept } : v) }));
}

export interface DeckLookInput extends LookRunRequest {
  /** The new look, made with createDeckLook: its pictures and the deck it keeps are what the run reads. */
  look: LibraryLook;
  client?: ChatClient;
}

/**
 * Write a new look read from a presentation: its name, its art direction in words (starting "From the
 * presentation …"), its parts, and its first applications, each a moment of the deck's own content, from the deck's
 * pictures it was made with and the deck's words. A run that fails or is stopped takes the look back: it was made
 * for this run, and a second try makes it again.
 */
export function startDeckLook(input: DeckLookInput): LookJob {
  const { look } = input, v = look.versions[0];
  const current = begin(look, v.id, 'deck', input);
  const client = input.client ?? clientFor(input, true);

  hold((async () => {
    const refs = await pictures(v.refs), filename = deckName(v.deck?.filename ?? '');
    if (!refs.length) throw new Error('The presentation\'s pictures are gone.');
    const messages: ChatMessage[] = [
      { role: 'system', content: deckSystem },
      { role: 'user', content: deckPrompt({ filename, pictures: refs.length, text: v.deck?.text }), images: refs.map(r => r.bytes.toString('base64')) },
    ];
    for (let attempt = 1; attempt <= 2; attempt++) {
      Object.assign(current, { phase: 'thinking' });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 16_384, numPredict: 6_000,
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const raw = extractJson(reply.content) as { name?: unknown; notes?: unknown; topic?: unknown };
        const notes = typeof raw.notes === 'string' ? raw.notes.trim() : '', spec = specOf(raw);
        const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
        // Every application is the deck's: its topic is the subject they all come from.
        const topic = ((typeof raw.topic === 'string' && raw.topic.trim()) || filename || 'the presentation').slice(0, 60);
        const made = normalizeApplications(raw).slice(0, DECK_APPLICATIONS).map(a => ({ ...a, domain: topic }));
        // A look whose applications could not be read twice is still a look: they are proposed like any other's.
        if (notes && spec && (made.length || attempt === 2)) {
          await updateLibraryLook(look.id, l => ({
            ...l, ...(name && { name }),
            versions: l.versions.map(x => x.id !== v.id ? x : {
              ...x, notes: `${x.notes}\n\n${notes}`.trim(), spec, applications: made,
              ...(x.deck && { deck: { ...x.deck, topic } }),
            }),
          }));
          return end(current, { ok: true });
        }
        problem = !notes ? 'It has no notes.' : !spec ? 'Its spec has no usable family.' : 'It has no applications with a title and a brief.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The look could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  })().catch(async e => {
    await deleteLibraryLook(look.id).catch(() => undefined);
    end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message });
  }));
  return publicJob(current);
}

/**
 * A new look made for a storyboard, for a run to write: no pictures, its words saying the video it was made for and
 * what the creator asked of its colours and style, and the storyboard kept with its version, so its showcase is
 * proposed from that video's scenes by default.
 */
/** The most reference pictures a look takes from a storyboard's assets. */
export const MAX_ASSET_REFS = 8;

/**
 * Pictures of a storyboard's assets (its sketches, say) as reference pictures for a look: copied into scenes/refs/,
 * where a look's pictures are kept. An SVG or an asset with no picture is passed over.
 */
export async function refsFromAssets(doc: StoryboardDoc, ids: string[]): Promise<string[]> {
  const out: string[] = [], dir = path.join(SCENES_DIR, 'refs');
  await mkdir(dir, { recursive: true });
  for (const id of [...new Set(ids)].slice(0, MAX_ASSET_REFS)) {
    const a = doc.assets?.find(x => x.id === id);
    if (!a) throw Object.assign(new Error(`"${doc.title}" has no asset "${id}".`), { status: 400 });
    const ext = a.file && ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as Record<string, string>)[a.file.mime];
    if (!a.file || !ext) continue;
    const name = `look-${doc.id}-${id}-${Date.now().toString(36)}.${ext}`.replace(/[^\w.-]/g, '-');
    await copyFile(path.join(DATA_ROOT, a.file.src), path.join(dir, name));
    out.push(`refs/${name}`);
  }
  return out;
}

export async function createBoardLook(doc: StoryboardDoc, prefs = '', refs: string[] = []): Promise<LibraryLook> {
  const title = doc.title.trim().slice(0, 80) || doc.id, asked = prefs.trim().slice(0, MAX_LOOK_PREFS);
  const look = await createLibraryLook(`Look of ${title}`.slice(0, 80), [`From the storyboard "${title}".`, asked && `Asked for: ${asked}`].filter(Boolean).join('\n'), refs);
  const board: LookBoard = { id: doc.id, title, ...(asked && { prefs: asked }) };
  return updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.map(v => v.id === look.versions[0].id ? { ...v, board } : v) }));
}

export interface BoardLookInput extends LookRunRequest {
  /** The new look, made with createBoardLook: what the creator asked of it is kept with its version. */
  look: LibraryLook;
  /** The storyboard it is made for, as the run reads its plan. */
  doc: StoryboardDoc;
  client?: ChatClient;
}

/**
 * Write a new look for a storyboard from its plan: its name, its art direction in words (after "From the storyboard
 * …" and what the creator asked for), its parts, and its first applications, each a moment of the video's scenes. A
 * run that fails or is stopped takes the look back: it was made for this run, and a second try makes it again.
 */
export function startBoardLook(input: BoardLookInput): LookJob {
  const { look, doc } = input, v = look.versions[0];
  const current = begin(look, v.id, 'board', input);
  const client = input.client ?? clientFor(input, true);

  hold((async () => {
    // Its pictures (sketches of the video it was asked to look like): read with the plan, and copied.
    const refs = await pictures(v.refs);
    const messages: ChatMessage[] = [
      { role: 'system', content: boardSystem + (input.reasoning === 'compact' ? compactReasoning : '') },
      { role: 'user', content: boardPrompt({ doc, prefs: v.board?.prefs, pictures: refs.length }), ...(refs.length && { images: refs.map(r => r.bytes.toString('base64')) }) },
    ];
    // Every application is the video's: its title is the subject they all come from.
    const subject = (v.board?.title ?? doc.title).slice(0, 60);
    for (let attempt = 1; attempt <= 2; attempt++) {
      Object.assign(current, { phase: 'thinking' });
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.8, numCtx: 16_384, numPredict: 6_000,
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const raw = extractJson(reply.content) as { name?: unknown; notes?: unknown };
        const notes = typeof raw.notes === 'string' ? raw.notes.trim() : '', spec = specOf(raw);
        const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
        const made = normalizeApplications(raw).slice(0, BOARD_APPLICATIONS).map(a => ({ ...a, domain: subject }));
        // A look whose applications could not be read twice is still a look: they are proposed like any other's.
        if (notes && spec && (made.length || attempt === 2)) {
          await updateLibraryLook(look.id, l => ({
            ...l, ...(name && { name }),
            versions: l.versions.map(x => x.id !== v.id ? x : { ...x, notes: `${x.notes}\n\n${notes}`.trim(), spec, applications: made }),
          }));
          return end(current, { ok: true });
        }
        problem = !notes ? 'It has no notes.' : !spec ? 'Its spec has no usable family.' : 'It has no applications with a title and a brief.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The look could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  })().catch(async e => {
    await deleteLibraryLook(look.id).catch(() => undefined);
    end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message });
  }));
  return publicJob(current);
}

export interface AddInput extends LookRunRequest {
  look: LibraryLook;
  version: string;
  domain: string;
  perspective?: string;
  ask?: string;
  /** The application to add as it is (a suggestion the director kept, maybe edited): nothing is planned. */
  app?: LookApplication;
  /** Only plan it: nothing is saved, and the run ends with it as its suggestion. */
  suggest?: boolean;
  /** The version was made for this run from a drawn one: removed again if nothing is added to it. */
  branched?: boolean;
  client?: ChatClient;
}

/**
 * One more application of a version, from the domain asked for: planned around the ones it has (or given), and
 * added. A version with a drawing (one made from a drawn version for this) then draws just the new one, in the
 * style it has. A suggestion is planned the same way and only handed back.
 */
export function startAdd(input: AddInput): LookJob {
  const { look } = input, v = versionOf(look, input.version);
  const current = begin(look, v.id, 'add', input);

  const plan = async (): Promise<LookApplication> => {
    const client = input.client ?? clientFor(input, true);
    const refs = await pictures(v.refs), index = showcaseIndex(await readLibraryLooks(), { look: look.id, version: v.id });
    const messages: ChatMessage[] = [
      { role: 'system', content: addSystem + (input.reasoning === 'compact' ? compactReasoning : '') },
      { role: 'user', content: addPrompt({ name: look.name, notes: v.notes, pictures: refs.length, have: v.applications, domain: input.domain, perspective: input.perspective, ask: input.ask, index }), ...(refs.length && { images: refs.map(r => r.bytes.toString('base64')) }) },
    ];
    for (let attempt = 1; ; attempt++) {
      current.phase = 'thinking';
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.9, numCtx: 16_384, numPredict: 2_000,
        reasoningEffort: 'low',
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const [made] = normalizeApplications(extractJson(reply.content), v.applications.map(a => a.id));
        if (made) return { ...made, domain: input.domain.slice(0, 60), ...(input.perspective && { perspective: input.perspective.slice(0, 60) }) };
        problem = 'It has no application with a title and a brief.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The application could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  };

  hold((async () => {
    const app = input.app ?? await plan();
    if (input.suggest) return end(current, { ok: true, suggestion: app });
    const saved = await updateLibraryLook(look.id, l => ({
      ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, applications: [...x.applications, ...normalizeApplications([app], x.applications.map(a => a.id))] }),
    }));
    end(current, { ok: true });
    if (versionOf(saved, v.id).sketch) startSketch({ engine: input.engine, model: input.model, ...(input.effort && { effort: input.effort }), look: saved, version: v.id });
  })().catch(async e => {
    if (input.branched) await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.filter(x => x.id !== v.id) })).catch(() => undefined);
    end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message });
  }));
  return publicJob(current);
}

export interface SketchInput extends LookRunRequest {
  look: LibraryLook;
  version: string;
  /** Draw it afresh: not revised from the drawing of the version it came from. */
  fresh?: boolean;
  /**
   * Draw every application anew on the style the version has (a redraw on a kept style): none is revised from the
   * code of the version it came from, which is shown only as examples of other applications.
   */
  redraw?: boolean;
  client?: ChatClient;
}

/**
 * Draw a draft version's showcase in 2D. A draft made from a drawn version revises that version's drawing: the
 * style redone with what was asked (or in the changed words), and each application from its own code, keeping
 * its blocking. One that is new, or whose plan changed, is drawn afresh.
 */
export function startSketch(input: SketchInput): LookJob {
  const { look } = input, v = versionOf(look, input.version);
  // A drawing that stopped part way carries on with the applications it is missing, on the style it has.
  const resume = !!v.sketch, missing = v.applications.filter(a => !v.sketch?.scenes[a.id]);
  if (resume && !missing.length) throw fail(409, `${v.id} is drawn already: iterate on it to make the next version.`);
  if (!v.applications.length) throw fail(400, 'Plan the applications first.');
  const prev: LookVersion | undefined = v.from && !input.fresh ? look.versions.find(x => x.id === v.from) : undefined;
  const before = prev?.sketch;
  const doc = showcaseDoc(look, v);
  const ask = v.ask?.trim() ?? '';
  const wordsChanged = !!prev && (prev.notes !== v.notes || prev.refs.join() !== v.refs.join());
  // Unchanged since the version it came from: same plan, no note of its own, nothing asked of the whole look.
  const same = (a: LookApplication) => {
    const was = prev?.applications.find(x => x.id === a.id);
    return !!was && was.title === a.title && was.brief === a.brief && was.perspective === a.perspective && JSON.stringify(was.beats) === JSON.stringify(a.beats) && JSON.stringify(was.type ?? []) === JSON.stringify(a.type ?? []);
  };
  const restyle = !resume && (!before || !!ask || wordsChanged);
  const todo = resume ? missing : v.applications.filter(a => restyle || !!a.note || !same(a) || !before?.scenes[a.id]);
  const current = begin(look, v.id, 'sketch', input);
  current.phase = restyle ? 'style' : 'applications';
  current.todo = todo.map(a => a.id);
  const client = input.client ?? clientFor(input, false);
  const meta = { at: Date.now(), engine: input.engine, model: input.model };
  // Local models are shown finished scenes of this look as worked examples. Only scenes that run on the style this
  // run draws on: the version's own when carrying on, the earlier version's when the style is kept, and the ones
  // this run has drawn. Those drawn in an earlier run come first (often by a stronger model).
  const examples = input.engine === 'ollama';
  const sameStyle = !!before && !!v.sketch && before.style === v.sketch.style;
  const drawnEarlier: Record<string, string> = resume ? { ...(sameStyle ? before!.scenes : {}), ...v.sketch!.scenes } : !restyle && before ? { ...before.scenes } : {};
  const drawnNow: Record<string, string> = {};
  const examplesFor = (app: LookApplication): SceneExample[] => {
    const pool = [...Object.entries(drawnEarlier).map(([id, code]) => ({ id, code, earlier: true })), ...Object.entries(drawnNow).map(([id, code]) => ({ id, code, earlier: false }))]
      .filter(e => e.id !== app.id && e.code.length <= EXAMPLE_MAX)
      .map(e => ({ ...e, app: v.applications.find(a => a.id === e.id) ?? prev?.applications.find(a => a.id === e.id) }))
      .filter(e => e.app);
    const score = (e: typeof pool[number]) => (e.app!.perspective === app.perspective ? 2 : 0) + (e.earlier ? 1 : 0) + Math.min(1, e.code.length / EXAMPLE_MAX);
    return pool.sort((a, b) => score(b) - score(a)).slice(0, EXAMPLES)
      .map(e => ({ title: e.app!.title, note: `${e.app!.perspective} · ${e.app!.domain}`, code: e.code }));
  };

  /** Ask for code until it runs: errors are always sent back, warnings while there are repairs left. */
  const write = async (messages: ChatMessage[], check: (code: string) => CodeCheck, numPredict: number) => {
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.6, numCtx: 32_768, numPredict });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS)) return code;
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
  };
  const save = (change: (s: LookSketch) => LookSketch) => updateLibraryLook(look.id, l => ({
    ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, sketch: change(x.sketch ?? { style: '', scenes: {}, ...meta }) }),
  }));
  const checkApp = (style: string, code: string, index: number): CodeCheck => {
    const scene = doc.scenes[index], d = durationOf(scene);
    const run = checkAnimaticCode(style, code, transitionOf(scene), d, probeTimes(d, beatsOf(scene).map(([t]) => t)));
    return { errors: run.errors, warnings: [...run.warnings, ...styleUseWarnings(style, code)] };
  };
  /** The style on its own, and with every application it keeps as it was drawn: they run on it unrevised. */
  const checkStyle = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    if (!before || own.errors.length) return own;
    const broken = doc.scenes.flatMap((s, i) => {
      const was = before.scenes[s.id];
      const { errors } = was && !todo.some(a => a.id === s.id) ? checkApp(code, was, i) : { errors: [] };
      return errors.length ? [`Application ${s.id}, which runs on this style unrevised, fails with it: ${errors[0]}`] : [];
    });
    return { errors: broken.slice(0, 6), warnings: own.warnings };
  };

  hold((async () => {
    const system: ChatMessage = { role: 'system', content: ANIMATIC_SYSTEM };
    const refs = await pictures(v.refs);
    const images = (n: number) => refs.slice(0, n).map(r => r.bytes.toString('base64'));
    let style = resume ? v.sketch!.style : before?.style ?? '';
    if (restyle) {
      const direction = [ask, wordsChanged ? 'The art direction has changed since this style was written: redo the look in the words and pictures as they are now.' : ''].filter(Boolean).join('\n\n');
      const prompt = stylePrompt({ doc, direction: direction || undefined, current: before?.style, pictures: refs.length, restyle: 'scenes' });
      style = await write([system, { role: 'user', content: prompt, ...(refs.length && { images: images(refs.length) }) }], checkStyle, 12_000);
    }
    // The applications it keeps as they were, then the style they run on.
    const kept = Object.fromEntries(v.applications.filter(a => !todo.includes(a) && before?.scenes[a.id]).map(a => [a.id, before!.scenes[a.id]]));
    await save(s => resume ? { ...s, failed: [] } : { ...s, ...meta, style, scenes: kept, failed: [] });
    current.phase = 'applications';
    const queue = todo.map(a => a.id);
    const one = async (id: string) => {
      const index = doc.scenes.findIndex(s => s.id === id), app = v.applications[index];
      current.drawing.push(id);
      try {
        // Revised from its own code, keeping its blocking, unless its plan changed: then drawn afresh.
        const was = !input.redraw && before?.scenes[id] && same(app) ? before.scenes[id] : undefined;
        const direction = [ask, app.note ? `For this application: ${app.note}` : ''].filter(Boolean).join('\n\n');
        const looks = images(APP_REFS);
        const shown = examples ? examplesFor(app) : [];
        const prompt = scenePrompt({ doc, index, style, direction: direction || undefined, current: was, keepBlocking: !!was && !app.note, refs: looks.length, styled: true, ...(shown.length && { examples: shown }) });
        const code = await write([system, { role: 'user', content: prompt, ...(looks.length && { images: looks }) }], c => checkApp(style, c, index), 10_000);
        await save(s => ({ ...s, scenes: { ...s.scenes, [id]: code } }));
        drawnNow[id] = code;
        current.done.push(id);
      } catch (e) {
        if (current.controller.signal.aborted) throw e;
        current.failed.push({ scene: id, error: (e as Error).message });
        await save(s => ({ ...s, failed: [...(s.failed ?? []), { scene: id, error: (e as Error).message }] }));
      } finally {
        current.drawing = current.drawing.filter(x => x !== id);
      }
    };
    // One application at a time: each is shown the others already drawn, so drawing in parallel would have them
    // miss each other as worked examples and race to save the same version.
    for (let id = queue.shift(); id; id = queue.shift()) await one(id);
    await save(s => ({ ...s, ...(current.cost && { cost: current.cost }) }));
    end(current, current.done.length || !todo.length ? { ok: true } : { ok: false, error: 'No application could be drawn.' });
  })().catch(e => end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

export interface TeachInput extends LookRunRequest { look: LibraryLook; version: string; client?: ChatClient }

/** Scenes a style is taught from: the version's longest drawn applications, its fullest use of the look. */
const TEACH_EXAMPLES = 3;

/**
 * Extend a version's style with the look's manner (helpers every scene can compose, and a recipe), learnt from its
 * drawn applications. Run on a version just branched from a drawn one with its drawing: its scenes are kept, and
 * must still run on the extended style. It is removed again if the style cannot be taught.
 */
export function startTeach(input: TeachInput): LookJob {
  const { look } = input, v = versionOf(look, input.version), sketch = v.sketch;
  if (!sketch) throw fail(400, 'Draw it in 2D first: a style is taught from its drawn applications.');
  const current = begin(look, v.id, 'teach', input);
  const client = input.client ?? clientFor(input, false);
  const doc = showcaseDoc(look, v);
  const examples: SceneExample[] = v.applications.filter(a => sketch.scenes[a.id]).sort((a, b) => sketch.scenes[b.id].length - sketch.scenes[a.id].length)
    .slice(0, TEACH_EXAMPLES).map(a => ({ title: a.title, note: `${a.perspective} · ${a.domain}`, code: sketch.scenes[a.id] }));
  const check = (code: string): CodeCheck => {
    const own = checkAnimaticCode(code, null, 'cut', 6, [0, 1.7, 5]);
    const lacking = missingSkills(code);
    const broken = doc.scenes.flatMap((sc, i) => {
      const was = sketch.scenes[sc.id], d = durationOf(sc);
      const { errors } = was ? checkAnimaticCode(code, was, transitionOf(sc), d, probeTimes(d, beatsOf(sc).map(([t]) => t))) : { errors: [] };
      return errors.length ? [`Application ${sc.id}, which runs on this style unchanged, fails with it: ${errors[0]}`] : [];
    });
    return { errors: [...own.errors, ...(lacking.length ? [`The style does not define ${lacking.join(', ')}.`] : []), ...broken.slice(0, 6)], warnings: own.warnings };
  };
  hold((async () => {
    let messages: ChatMessage[] = [{ role: 'system', content: ANIMATIC_SYSTEM }, { role: 'user', content: teachStylePrompt({ name: look.name, notes: v.notes, style: sketch.style, examples }) }];
    let style = '';
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: input.model, messages, signal: current.controller.signal, temperature: 0.4, numCtx: 32_768, numPredict: 16_000,
        onStatus: st => { current.phase = st === 'writing' ? 'writing' : 'thinking'; } });
      current.cost += reply.cost ?? 0;
      const code = extractCode(reply.content);
      const { errors, warnings } = code ? check(code) : { errors: ['The reply has no code in it.'], warnings: [] };
      if (!errors.length && (!warnings.length || attempt >= REPAIRS)) { style = code; break; }
      if (attempt >= REPAIRS) throw new Error(errors.slice(0, 2).join(' '));
      messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...errors, ...warnings]) }];
    }
    await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.map(x => x.id !== v.id || !x.sketch ? x : {
      ...x, sketch: { ...x.sketch, style, taught: { engine: input.engine, model: input.model, at: Date.now() }, ...(current.cost && { cost: (x.sketch.cost ?? 0) + current.cost }) } }) }));
    end(current, { ok: true });
  })().catch(async e => {
    await updateLibraryLook(look.id, l => ({ ...l, versions: l.versions.filter(x => x.id !== v.id) })).catch(() => undefined);
    end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message });
  }));
  return publicJob(current);
}

export async function cancelLookJob(look: string) {
  const job = jobs.get(look);
  if (!job) return false;
  job.controller.abort();
  return true;
}

export function lookJobStatus(look: string): LookJobStatus {
  const job = jobs.get(look);
  const last = lasts.get(look) ?? readLast(look);
  if (last) lasts.set(look, last);
  return { job: job ? publicJob(job) : null, last };
}

const KIND_TITLE: Record<LookJob['kind'], string> = { mix: 'Mixing a look', deck: 'Reading a look from a presentation', board: 'Writing a look for a storyboard', propose: 'Planning the showcase', add: 'Adding an application', sketch: 'Drawing the showcase in 2D', teach: 'Teaching the style' };

/** Every run going now across looks, and how each look's last one ended, in the storyboard page's activity shape. */
export function lookActivity(names: Map<string, string>): ActivityStatus {
  // Completed look work remains visible after the API worker reloads.
  for (const look of names.keys()) if (!lasts.has(look)) {
    const last = readLast(look);
    if (last) lasts.set(look, last);
  }
  const title = (kind: LookJob['kind'], look: string, version: string) => `${KIND_TITLE[kind]} · ${names.get(look) ?? look} ${version}`;
  const running: Activity[] = [...jobs.values()].map(j => ({
    id: j.id, kind: 'look2d', title: title(j.kind, j.look, j.version), started: j.started,
    phase: j.kind === 'sketch' ? (j.phase === 'style' ? 'writing the style' : 'drawing') : j.phase,
    ...(j.kind === 'sketch' && j.phase !== 'style' && { progress: { done: j.done.length + j.failed.length, of: j.todo.length, unit: 'applications' } }),
    ...(j.failed.length && { failed: [...j.failed] }),
  }));
  const finished: Activity[] = [...lasts.values()].sort((a, b) => b.finished - a.finished).map(l => ({
    id: l.id, kind: 'look2d', title: title(l.kind, l.look, l.version), finished: l.finished, ok: l.ok, seconds: l.seconds,
    ...(l.error && { error: l.error }), ...(l.cost && { cost: l.cost }),
  }));
  return { running, finished };
}

export const lookBusy = (look: string) => jobs.has(look);
