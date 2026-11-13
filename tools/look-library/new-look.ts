// A new look written in one text call: mixed from looks, read from a presentation's pictures, or written for a
// storyboard from its plan and what the creator asks of its colours and style.
import path from 'node:path';
import { extractJson } from '../../src/storyboard/generate.ts';
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { BOARD_APPLICATIONS, DECK_APPLICATIONS, DECK_LOOK_PICTURES, MAX_DECK_TEXT, MAX_LOOK_PREFS, normalizeApplications, specOf, type LibraryLook, type LookBoard, type LookDeck, type LookJob, type LookRunRequest, type LookVersion } from '../../src/looks/library.ts';
import { boardPrompt, boardSystem, compactReasoning, deckPrompt, deckSystem, mixPrompt, mixSystem } from '../../src/looks/propose.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { createLibraryLook, deleteLibraryLook, updateLibraryLook } from '../look-library-store.ts';
import { hold } from '../busy.ts';
import { deckLookRefs } from '../slide-pictures.ts';
import { DATA_ROOT, SCENES_DIR } from '../paths.ts';
import { copyFile, mkdir } from 'node:fs/promises';
import { APP_REFS, begin, clientFor, end, pictures, publicJob } from './runs.ts';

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

/**
 * Pictures of a storyboard's stills (the chat's set_stills, scene by scene) as reference pictures for a look, copied
 * as refsFromAssets copies assets: a look made from stills learns from them as they are, never redrawn as sketches.
 */
export async function refsFromStills(doc: StoryboardDoc, scenes: string[]): Promise<string[]> {
  const out: string[] = [], dir = path.join(SCENES_DIR, 'refs'), from = path.join(DATA_ROOT, 'renders', 'stills', doc.id);
  if (!scenes.length) return out;
  await mkdir(dir, { recursive: true });
  for (const id of [...new Set(scenes)]) {
    const kept = doc.stills?.scenes[id];
    if (!kept?.frames.length) throw Object.assign(new Error(`"${doc.title}" has no stills of scene "${id}".`), { status: 400 });
    for (const f of kept.frames) {
      if (out.length >= MAX_ASSET_REFS) return out;
      const name = `look-${doc.id}-${id}-${String(f.t).replace('.', '_')}-${Date.now().toString(36)}${path.extname(f.file)}`.replace(/[^\w.-]/g, '-');
      await copyFile(path.join(from, f.file), path.join(dir, name));
      out.push(`refs/${name}`);
    }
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
