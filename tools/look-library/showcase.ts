// A version's showcase: proposed (its parts and ten applications, one text call), and applications added to it.
import { extractJson } from '../../src/storyboard/generate.ts';
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import { MAX_DECK_TEXT, normalizeApplications, specOf, type LibraryLook, type LookApplication, type LookDeck, type LookJob, type LookRunRequest } from '../../src/looks/library.ts';
import { addPrompt, addSystem, compactReasoning, proposeCount, proposePrompt, proposeSystem, showcaseIndex } from '../../src/looks/propose.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { readLibraryLooks, updateLibraryLook, versionOf } from '../look-library-store.ts';
import { hold } from '../busy.ts';
import { deckLookRefs } from '../slide-pictures.ts';
import { fail } from '../http.ts';
import { begin, clientFor, end, pictures, publicJob } from './runs.ts';
import { startSketch } from './sketch.ts';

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
