// Filling in a brief from what the video explains: a fast model suggests who the viewer is (what they know, what
// is new to them, about them), the objective and the facts the plan must agree with. The creator's own points are
// sent along and stay theirs: only new points come back, and the page adds them as suggestions to keep or drop.
// Nothing is saved here; the brief is still the creator's to plan from.
import type { BriefPoints, BriefSuggestRequest, BriefSuggestion } from '../src/storyboard/api.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { MAX_BOARD_MINUTES, MAX_BRIEF_CHARS, MAX_TOPIC_CHARS } from '../src/storyboard/types.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import { NodeClaudeClient } from './claude-cli.ts';
import { NodeCodexClient } from './codex-cli.ts';
import { NodeGeminiClient } from './gemini-cli.ts';
import { OllamaClient } from '../src/agents/ollama.ts';
import { earlierVideos } from './learning.ts';
import { explainFailure } from './limits.ts';
import { hold } from './busy.ts';
import { slidePictureKey, slidePictures } from './slide-pictures.ts';

/** Suggesting is a short reply: a fast model, so the form fills in while the creator is still on it. */
export const SUGGEST_ENGINE = { engine: 'claude', model: 'sonnet', effort: 'low' } as const;
/** A brief section holds at most this many points (MAX_BRIEF_ITEMS in types.ts). */
const MAX_POINTS = 20;
const MAX_POINT_CHARS = 300;

const SYSTEM = `You help a creator write the brief for a short educational explainer video. From what the video explains, you suggest the brief's points: who the viewer is, and what the plan of the video must get right. Reply with one JSON object and nothing else:
{"knows": ["…"], "newTo": ["…"], "about": ["…"], "objective": ["…"], "facts": [{"statement": "…", "source": "…"}]}

- knows: what this audience can be assumed to know that the explanation relies on: its prerequisites. 3 to 6 points.
- newTo: the ideas, terms and notation this video introduces, which the plan explains before relying on them, in the order they are needed. 2 to 6 points.
- about: who they are and why they watch: their context, what they want from the video, what tends to trip them up. 1 to 3 points.
- objective: what the viewer can explain or do afterwards, each starting with a verb ("Explain why…", "Predict…", "Choose…"). 1 or 2 points that one video of this length can achieve.
- facts: precise, checkable statements the explanation must agree with: definitions, numbers, complexities, units, how real systems behave. 3 to 8 points. Only facts you are certain of, with their exact conditions ("on average", "in CPython 3.12", "for a 64-bit integer"). "source" says where to check it (a standard, the official documentation, a textbook and its chapter) only when you know one; otherwise leave "source" out. Never invent a source.

Each point is one short sentence of at most 140 characters, plain text, without bullets or numbering. Write the points in the language the description is written in.
The creator's points so far are given. They are theirs: never repeat, reword or contradict one; add only what is missing. A section that already has what it needs gets an empty list.
Scale to the length: a 1-minute video introduces one or two new things; an 8-minute one can introduce more.`;

/** The description is not written yet: the presentation is all there is to go on. */
const fromDeck = (r: Pick<BriefSuggestRequest, 'topic' | 'presentation'>) => r.topic.trim().length < 8 && !!r.presentation;

/** What the reply also says when the description comes from the deck. */
const TOPIC_TASK = `The creator has not described the video yet: the attached presentation is what it explains. Add "topic" to the JSON: what the video explains, in one to three sentences, as the creator would describe it (its subject, the argument it makes and where it ends up), in the language the points are written in. Take the points from the presentation too.`;

const listOf = (items: string[]) => items.length ? items.map(x => `- ${x}`).join('\n') : '- (none yet)';

export function userPrompt(r: BriefSuggestRequest, earlier: { title: string; objective: string }[], pictures?: { count: number; key: string }) {
  const c = r.current;
  const isUk = r.language?.trim() && /ukrainian|українськ|ukr/i.test(r.language.trim());
  const langPrompt = isUk
    ? 'LANGUAGE: Write all suggested points in Ukrainian (Українська).'
    : r.language?.trim() && !/^english$/i.test(r.language.trim())
      ? `LANGUAGE: Write all suggested points in ${r.language.trim()}.`
      : '';
  return [
    fromDeck(r) ? `WHAT THE VIDEO EXPLAINS: not described yet. ${TOPIC_TASK}` : `WHAT THE VIDEO EXPLAINS: ${r.topic.trim()}`,
    pictures && `THE PRESENTATION'S PICTURES: the ${pictures.count} pictures attached are its slides' pictures (${pictures.key}). Where a slide's words are few, its content is in its picture: read it there.`,
    r.presentation && `ATTACHED POWERPOINT PRESENTATION ("${r.presentation.filename}", ${r.presentation.slideCount} slides):\n${r.presentation.summaryText}\n\nUse this presentation to formulate relevant audience points, prerequisites, new concepts, objective, and facts.`,
    `AUDIENCE: ${r.audience?.trim() || 'not named: infer it from the description'}`,
    `LENGTH: ${r.minutes} minute${r.minutes === 1 ? '' : 's'}`,
    langPrompt,
    earlier.length && `EARLIER VIDEOS THEY HAVE SEEN (what these explained counts as known):\n${earlier.map(e => `- ${e.title}${e.objective ? `: ${e.objective.replace(/\n/g, ' ')}` : ''}`).join('\n')}`,
    `THE CREATOR'S POINTS SO FAR
They know:
${listOf(c.knows)}
New to them:
${listOf(c.newTo)}
About them:
${listOf(c.about)}
Objective:
${listOf(c.objective)}
Facts:
${listOf(c.facts.map(f => f.source ? `${f.statement} (${f.source})` : f.statement))}`,
  ].filter(Boolean).join('\n\n');
}

/** A point as the page shows it: one line, no list marker, within bounds. */
const clean = (v: unknown) => typeof v === 'string' ? v.replace(/\s+/g, ' ').replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim().slice(0, MAX_POINT_CHARS) : '';
const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** The reply's points, leaving out any the creator has (or the reply repeats) and what a section has no room for. */
export function suggestedPoints(raw: unknown, current: BriefPoints): BriefPoints {
  const r = (raw ?? {}) as Record<string, unknown>;
  const fresh = (values: unknown, have: string[]) => {
    const seen = new Set(have.map(key)), out: string[] = [];
    for (const v of Array.isArray(values) ? values : []) {
      const point = clean(v);
      if (!point || seen.has(key(point))) continue;
      seen.add(key(point));
      out.push(point);
    }
    return out.slice(0, Math.max(0, MAX_POINTS - have.length));
  };
  const facts = (Array.isArray(r.facts) ? r.facts : []).map(f => typeof f === 'string' ? { statement: f } : (f ?? {}) as { statement?: unknown; source?: unknown });
  const statements = fresh(facts.map(f => f.statement), current.facts.map(f => f.statement));
  return {
    knows: fresh(r.knows, current.knows),
    newTo: fresh(r.newTo, current.newTo),
    about: fresh(r.about, current.about),
    objective: fresh(r.objective, current.objective),
    facts: statements.map(statement => {
      const source = clean(facts.find(f => clean(f.statement) === statement)?.source);
      return { statement, ...(source && { source }) };
    }),
  };
}

const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
const strings = (v: unknown) => Array.isArray(v) && v.every(x => typeof x === 'string' && x.length <= MAX_BRIEF_CHARS);

/** What is wrong with a request to fill in a brief, in words; none when it can be sent. */
export function suggestErrors(raw: unknown): string[] {
  const r = raw as Partial<BriefSuggestRequest>, c = r?.current;
  if (!r || typeof r !== 'object') return ['A request is an object.'];
  const errors: string[] = [];
  const deck = r.presentation as Partial<BriefSuggestRequest['presentation']> | undefined;
  if (deck !== undefined && !(deck && typeof deck.filename === 'string' && typeof deck.summaryText === 'string' && Array.isArray(deck.slides))) errors.push('The presentation is the one attached: {filename, slideCount, slides, summaryText}.');
  if (typeof r.topic !== 'string' || (r.topic.trim().length < 8 && !deck)) errors.push('Say what the video explains, in a sentence or two, or attach a presentation, first.');
  else if (r.topic.length > MAX_TOPIC_CHARS) errors.push(`What the video explains is at most ${MAX_TOPIC_CHARS} characters.`);
  if (!(typeof r.minutes === 'number' && r.minutes > 0 && r.minutes <= MAX_BOARD_MINUTES)) errors.push('The length is a number of minutes.');
  if (r.audience !== undefined && (typeof r.audience !== 'string' || r.audience.length > MAX_BRIEF_CHARS)) errors.push('The audience is a name.');
  if (r.buildsOn !== undefined && !strings(r.buildsOn)) errors.push('The earlier videos are storyboard ids.');
  if (!c || !strings(c.knows) || !strings(c.newTo) || !strings(c.about) || !strings(c.objective)
    || !(Array.isArray(c.facts) && c.facts.every(f => f && typeof f.statement === 'string' && (f.source === undefined || typeof f.source === 'string')))) {
    errors.push('current must be the brief\'s points: {knows, newTo, about, objective, facts: [{statement, source?}]}.');
  }
  return errors;
}

/** New points for the brief: the reply is sent back once when it is not the JSON asked for. */
export function suggestBrief(request: BriefSuggestRequest): Promise<BriefSuggestion> {
  return hold((async () => {
    let client: ChatClient;
    if (request.engine === 'ollama') client = new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
    else if (request.engine === 'codex') client = new NodeCodexClient((request.effort ?? 'medium') as any);
    else if (request.engine === 'gemini') client = new NodeGeminiClient();
    else client = new NodeClaudeClient((request.effort ?? 'medium') as any);

    const started = Date.now();
    // A deck's content is often in its pictures: they go along, as they do to the planner (not to a local model).
    const slides = request.engine === 'ollama' || !request.presentation ? { images: [], slides: [] } : await slidePictures(request.presentation, 8);
    const seen = slides.images.length ? { count: slides.images.length, key: slidePictureKey(slides.slides) } : undefined;
    const messages: ChatMessage[] = [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: userPrompt(request, await earlierVideos(request.buildsOn), seen), ...(slides.images.length && { images: slides.images }) },
    ];
    let cost = 0;
    try {
      for (let attempt = 0; ; attempt++) {
        const reply = await client.chat({ model: request.model, messages, temperature: 0.4, numCtx: 8_192, numPredict: 4_000 });
        cost += reply.cost ?? 0;
        try {
          const raw = extractJson(reply.content) as { topic?: unknown };
          const points = suggestedPoints(raw, request.current);
          const topic = fromDeck(request) && typeof raw.topic === 'string' ? raw.topic.trim().slice(0, MAX_TOPIC_CHARS) : '';
          return { ...points, ...(topic && { topic }), engine: request.engine, model: request.model, seconds: (Date.now() - started) / 1000, ...(cost && { cost }) };
        } catch (e) {
          if (attempt >= 1) throw fail(422, `The suggestions could not be read: ${(e as Error).message}`);
          messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: 'Reply with only the JSON object asked for: {"knows": [...], "newTo": [...], "about": [...], "objective": [...], "facts": [{"statement": ..., "source": ...}]}.' });
        }
      }
    } catch (e) {
      const err = e as Error & { status?: number };
      throw Object.assign(new Error(explainFailure(err.message)), { status: err.status ?? 502 });
    }
  })());
}
