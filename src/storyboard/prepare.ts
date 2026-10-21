// Preparing a plan written before planning v5 for review and visual direction: a model proposes what such plans
// lacked (the entities, each scene's purpose, assumptions, what it establishes and its link, the narration part
// each beat and type cue lands with, and a reason for each pause) without changing anything the plan
// says. It is a proposal, made against one revision of the plan and shown before it is kept; keeping it is one
// revision. Cue times stay as they are: anchoring a cue says what it lands with, the timing step moves it.
import { boardPrompt, slug, type BoardRequest } from './generate.ts';
import { PAUSE_REASONS, beatsOf, durationOf, isPause, pad2, pauseSeconds, type Cue, type CueAnchor, type Entity, type GuidanceStamp, type PauseReason, type StoryboardDoc, type StoryScene } from './types.ts';

/** A cue's anchor as proposed: the part it lands with, as it starts or ends, and where the eye goes. */
export type ProposedAnchor = Omit<CueAnchor, 'inferred'>;

export interface ScenePreparation {
  purpose: string;
  assumes: string[];
  establishes: string[];
  link: string;
  /** One per beat of the scene, in order. */
  beats: ProposedAnchor[];
  /** One per type cue, in order. */
  type: ProposedAnchor[];
  /** Per pause part id. */
  pauses: Record<string, { reason: PauseReason }>;
}

export interface Preparation {
  /** The exact proposal the creator reviewed, distinct from another proposal on the same plan revision. */
  id: string;
  board: string;
  /** The plan revision it was made against: keeping it is refused once the plan has moved on. */
  revision: number;
  at: number;
  entities: Entity[];
  scenes: Record<string, ScenePreparation>;
  guidance: GuidanceStamp;
  cost?: number;
}

/** Whether a board lacks what review and direction read: entities, or a scene without its purpose or link. */
export const needsPreparation = (doc: StoryboardDoc) => !doc.entities?.length || doc.scenes.some(s => !s.purpose || !s.link);

const cueLines = (cues: Cue[]) => cues.map(([t, what], k) => `  ${k}: at ${t.toFixed(1)} s · ${what}`).join('\n');

function sceneBlock(s: StoryScene, i: number): string {
  const beats = beatsOf(s);
  return [
    `## Scene ${pad2(i + 1)} "${s.id}": ${s.title} (${durationOf(s)} s)`,
    `Narration parts:\n${s.narration.map(n => isPause(n) ? `  ${n.id}: [pause: ${n.pause}] (now ≈ ${Math.round(pauseSeconds(n) * 10) / 10} s)` : `  ${n.id}: "${n.say}"`).join('\n')}`,
    beats.length ? `Beats:\n${cueLines(beats)}` : 'Beats: none',
    s.type?.length ? `Type cues:\n${cueLines(s.type)}` : '',
    s.keep?.length ? `Must keep:\n${s.keep.map(k => `  - ${k}`).join('\n')}` : '',
  ].filter(Boolean).join('\n');
}

/** The request: the brief as the planner reads it, every scene with its part ids, beats and type, and the reply's form. */
export function preparePrompt(request: BoardRequest, doc: StoryboardDoc): string {
  return [
    boardPrompt(request, 'revise'),
    `PREPARE THIS PLAN FOR REVIEW AND VISUAL DIRECTION
The plan below was written before plans named their entities, linked their scenes and anchored their beats to the narration. Add those, and change nothing the plan says: not a word of the narration, a beat, a type cue, a time or a "Must keep" line.`,
    `# ${doc.title}${doc.lede ? `\n${doc.lede}` : ''}`,
    ...doc.scenes.map(sceneBlock),
    `REPLY with one JSON object, nothing else:
{
  "entities": [{"id": "draft", "name": "Draft plan", "means": "model output nobody has checked yet", "states": ["unchecked", "checked"]}, …],
  "scenes": {
    "<scene id>": {
      "purpose": "…", "assumes": ["…"], "establishes": ["…"], "link": "…",
      "beats": [{"says": "<part id>", "at": "start", "attend": "<entity id>"}, …],
      "type": [{"says": "<part id>", "at": "start"}, …],
      "pauses": {"<pause part id>": {"reason": "${PAUSE_REASONS.join(' | ')}"}}
    },
    … every scene, by its id
  }
}
- "entities": the things the explanation talks about, 4 to 16, each with what it stands for and the states the explanation relies on. Ids are lowercase-with-dashes.
- "purpose", "assumes", "establishes": what the scene does for the argument, what the viewer must already know for it, what they know after it, in short lines.
- "link": how the scene leads into the next one, as the narration has it now. Where the narration makes no connection, begin with "No link:" and say what changes between them; the review decides what to do about it. For the last scene, how the video closes.
- "beats": exactly one per beat listed above, in the same order. "says" is the id of the narration part the beat lands with: the words it illustrates, which are usually the ones spoken at its time. "at": "end" when it lands as those words finish (a result after its explanation), otherwise "start". "attend": the entity the eye should go to, if one.
- "type": exactly one per type cue listed, the same way.
- "pauses": every pause part, with the reason it holds (the viewer reads, predicts, compares, observes a change, or moves to a new idea). Keep its current estimated duration; measured timing changes durations later.`,
  ].join('\n\n');
}

const text = (v: unknown) => typeof v === 'string' ? v.trim() : '';
const lines = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x.trim()).map(x => x.trim()) : [];

/** A reply as a preparation of `doc`, or what is wrong with it, for one more try. */
export function readPreparation(raw: unknown, doc: StoryboardDoc): { entities?: Entity[]; scenes?: Record<string, ScenePreparation>; errors: string[] } {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, errors: string[] = [];
  const seen = new Set<string>();
  const entities: Entity[] = (Array.isArray(r.entities) ? r.entities as Record<string, unknown>[] : []).flatMap(e => {
    const id = slug(text(e?.id) || text(e?.name), 40), name = text(e?.name) || text(e?.id);
    if (!id || !name || seen.has(id)) return [];
    seen.add(id);
    const states = lines(e?.states);
    return [{ id, name, means: text(e?.means), ...(states.length && { states }) }];
  });
  if (!entities.length) errors.push('"entities" is missing or empty.');
  const given = (r.scenes && typeof r.scenes === 'object' ? r.scenes : {}) as Record<string, Record<string, unknown>>;
  const scenes: Record<string, ScenePreparation> = {};
  for (const s of doc.scenes) {
    const p = given[s.id], where = `Scene "${s.id}"`;
    if (!p || typeof p !== 'object') { errors.push(`${where} is missing.`); continue; }
    const ids = new Set(s.narration.map(n => n.id));
    const anchors = (v: unknown, count: number, what: string): ProposedAnchor[] => {
      const list = Array.isArray(v) ? v as Record<string, unknown>[] : [];
      if (list.length !== count) { errors.push(`${where} has ${count} ${what}${count === 1 ? '' : 's'}, but ${list.length} ${list.length === 1 ? 'anchor was' : 'anchors were'} given.`); return []; }
      return list.flatMap((a, k) => {
        const part = text(a?.says);
        if (!ids.has(part)) { errors.push(`${where}: ${what} ${k} says "${part}", which is not one of its narration parts.`); return []; }
        const attend = text(a?.attend);
        return [{ part, ...(a?.at === 'end' && { at: 'end' as const }), ...(attend && seen.has(attend) && { attend }) }];
      });
    };
    const pauses: ScenePreparation['pauses'] = {};
    for (const n of s.narration) {
      if (!isPause(n)) continue;
      const q = ((p.pauses && typeof p.pauses === 'object' ? p.pauses : {}) as Record<string, Record<string, unknown>>)[n.id];
      const reason = PAUSE_REASONS.find(x => x === q?.reason);
      if (!reason) { errors.push(`${where}: pause ${n.id} needs a reason (${PAUSE_REASONS.join(', ')}).`); continue; }
      pauses[n.id] = { reason };
    }
    const purpose = text(p.purpose), link = text(p.link);
    if (!purpose || !link) errors.push(`${where} needs a purpose and a link.`);
    scenes[s.id] = { purpose, link, assumes: lines(p.assumes), establishes: lines(p.establishes), beats: anchors(p.beats, beatsOf(s).length, 'beat'), type: anchors(p.type, s.type?.length ?? 0, 'type cue'), pauses };
  }
  return errors.length ? { errors } : { entities, scenes, errors };
}

/** `doc` with a preparation kept: entities, links, anchors and pause reasons added; every word and time as it was. */
export function applyPreparation(doc: StoryboardDoc, prep: Pick<Preparation, 'entities' | 'scenes'>): StoryboardDoc {
  const anchored = (cues: Cue[], anchors: ProposedAnchor[] | undefined): Cue[] => cues.map((c, k) => anchors?.[k] ? [c[0], c[1], { ...anchors[k] }] : c);
  return {
    ...doc,
    entities: prep.entities,
    scenes: doc.scenes.map(s => {
      const p = prep.scenes[s.id];
      if (!p) return s;
      const beats = beatsOf(s);
      return {
        ...s,
        purpose: p.purpose,
        link: p.link,
        ...(p.assumes.length ? { assumes: p.assumes } : {}),
        ...(p.establishes.length ? { establishes: p.establishes } : {}),
        // Keep the existing weight/seconds exactly: preparation explains a hold, while measured timing sizes it.
        narration: s.narration.map(n => !isPause(n) || !p.pauses[n.id] ? n : { ...n, reason: p.pauses[n.id].reason }),
        ...(beats.length && { beats: anchored(beats, p.beats) }),
        ...(s.type?.length && { type: anchored(s.type, p.type) }),
      };
    }),
  };
}
