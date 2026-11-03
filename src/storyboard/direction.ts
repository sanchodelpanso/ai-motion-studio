// The visual director (Session 1, S1-06): one call that reads the accepted explanation and the look, and decides
// how the video is shown in that look: how each thing is depicted, once, and per scene the view, composition,
// camera, how each beat is staged and what it opens and closes on. 2D production reads it in place of the
// sketch mock, which stays for review only: the director never gets the mock's plan, frames or code.
import type { LookApplication } from '../looks/library.ts';
import { TRANSITIONS, lookLines, subjectSection, type Transition } from './animatic.ts';
import { contentHash } from './content-hash.ts';
import { beatsOf, durationOf, narrationLine, pad2, timecode, type LookSpec, type StoryboardDoc } from './types.ts';

export interface DirectedThing {
  /** An entity's id. */
  entity: string;
  /** How the look draws it, in a sentence: what it is pictured as, its shape, colour and scale. */
  depiction: string;
  /** How each of its states shows, as a change to that same depiction. */
  states?: Record<string, string>;
}

export interface SceneDirection {
  /** Overview, cutaway, close-up, process, comparison, interface… */
  view: string;
  /** Why that view serves the scene's purpose. */
  why: string;
  composition: string;
  /** "Holds wide; pushes in on the check at beat 3." */
  camera: string;
  /** How the scene opens from the one before: a cut unless another transition carries meaning. Left out: the plan's. */
  transition?: Transition;
  /** How each planned beat is staged, by its index. */
  beats: string[];
  /** Entities that continue from the scene before, in the same place and state. */
  carries?: string[];
  /** The boundary in and out: what is on screen, where, in what state, how framed. */
  opens: string;
  closes: string;
  /** The scene's contentHash when this was written. */
  hash: string;
}

export interface Direction {
  vocabulary: DirectedThing[];
  /** What holds across scenes in this look: where recurring things sit, what each colour means. */
  continuity: string[];
  scenes: Record<string, SceneDirection>;
  engine: string;
  model: string;
  at: number;
  cost?: number;
}

/**
 * Which scenes a call directs. A try directs only the scenes it draws (with the whole vocabulary: that is the look);
 * a later run directs the rest, keeping what was directed (`fixed`) as it is.
 */
export interface DirectionScope {
  only: string[];
  fixed?: Direction;
  /**
   * The things (entity ids) to depict: a try's are its scenes' alone; extending, those not depicted yet. Left out,
   * every thing of the video.
   */
  things?: string[];
  /** What the creator asks of the scenes being staged anew. */
  note?: string;
  /** Per scene staged anew, its staging as it is: kept except where the note asks for a change. */
  before?: Record<string, SceneDirection>;
}

/** The look as the director reads it. */
export interface DirectedLook {
  name: string; notes: string; spec?: LookSpec; pictures: number; examples?: LookApplication[];
  /** Pictures of the subject attached after the look's: the source slides, and which slide each is from. */
  subjects?: { count: number; key: string };
}


const CANVAS = `- HTML Canvas 2D on a 1600 × 900 frame, title safe x 80–1520, y 45–855; a kit of shapes, arrows, kinetic type, textures and grain.
- camera() pans and zooms a flat plane: push in, pull out, pan. Isometric, cutaway or pseudo-3D only as drawing.
- Each scene opens on a transition from the one before, drawn for it: cut; fade (up from the dark); dissolve (the scene before mixes into this one); slide (this scene pushes the one before out to the left); whip (a fast push with speed lines); wipe (left to right), clock (a clock wipe) and iris (a circle opening from the centre), each uncovering this scene over the last frame of the one before; punch (a zoom in with a flash).
- No images or photos: everything is drawn. The page's fonts only.`;

export const DIRECTOR_SYSTEM = `You are the visual director of a short explainer video. The explanation is accepted: what each scene teaches, its narration, its beats and their times, the words on screen and what each scene must keep true. The art direction is chosen. You decide how the video is shown in that look, so that it is visually interesting and every frame still explains.

Rules:
- Depict each entity once, in the look, and reuse that depiction in every scene. A state change shows as a change to the same depiction.
- The look decides how things are drawn (palette, line, shading, texture, projection, type, and how attention, labels and links are shown), never what they are. A thing with a real form the audience knows (an organ, a cell, a molecule, a body, a device, a building) is drawn as itself: its true silhouette, proportions and parts, simplified and rendered in the look's hand, so a specialist in the subject recognises it at once. Never replace it with a primitive solid or with the objects the look's references and showcase drew for their own subjects.
- An abstract idea (a process, a quantity, a relation, a risk) gets a picture from the subject's own world that shows what it means, when one reads at once, rather than a labelled box; otherwise a plain shape in the look.
- Choose each scene's view from what its purpose needs: an overview to set up; a cutaway to show what is inside; a close-up for a detail that matters; a comparison side by side; a process for a flow; an interface view where the real interface is the evidence. Vary the view where the idea changes; there is no quota of angles.
- Each beat has one thing to look at: its attention target. Stage the beat so the eye goes there, with restraint. A beat adds no event, label or motion the plan does not have.
- Every label, number and sign gets clear space of its own.
- An entity carries across a cut only where the scene's link says the idea continues. Where it does, the scene opens exactly on the frame the scene before closes on: the same framing (zoom and pan), the same projection (isometric stays isometric, flat stays flat), the same things in the same places and states. A change of framing, projection or arrangement happens as camera or object motion inside the scene, never at the cut.
- Choose how each scene opens from the one before ("transition"). A cut, unless another transition says something about how the two scenes relate: a dissolve where the same idea goes on in a new view or time passes; a slide to the next of a series (the next item, step or case); a wipe where one state replaces another; a clock wipe for time going round (a cycle, a tick); an iris to close in on one thing or open a new part; a whip for a jump somewhere else; a punch for a sudden emphasis; a fade up from the dark to open the video or a new part. A transition used at every cut says nothing: most cuts are cuts. An entity carried over keeps its place across a cut, a dissolve, a wipe, a clock wipe or an iris, never across a slide or a whip, which push the scene before away.
- Write each scene's opens and closes concretely (what is on screen, where in the frame, in what state, how it is framed), so a neighbour can be drawn from the boundary alone.
- Stay within what the medium can draw, and keep every line of each scene's "Must keep".

Reply with one JSON object, nothing else.`;

/** The director's request: the explanation, the look and the medium; never the sketch mock. */
/** The things a reply depicts: the scope's (less those depicted already), or, with no scope, every one. */
const toDepict = (doc: StoryboardDoc, scope?: DirectionScope) => {
  const all = (doc.entities ?? []).map(e => e.id), wanted = scope?.things ?? (scope?.fixed ? [] : all);
  return wanted.filter(id => all.includes(id) && !scope?.fixed?.vocabulary.some(v => v.entity === id));
};

/** The reply's shape: the vocabulary for the things to depict, the continuity (when nothing is fixed), every scene asked for. */
export function directionReplySchema(doc: StoryboardDoc, scope?: DirectionScope): string {
  const asked = scope ? doc.scenes.filter(s => scope.only.includes(s.id)) : doc.scenes, depict = toDepict(doc, scope), fixed = scope?.fixed;
  return `{${depict.length ? `"vocabulary": [{"entity": "<entity id>", "depiction": "how the look draws it", "states": {"<state>": "how it shows"}}],
 ` : ''}${fixed ? '' : `"continuity": ["what holds across scenes in this look"],
 `}"scenes": {${asked.map(s => `"${s.id}": {…}`).join(', ')}}}
Each scene: {"view": "overview, cutaway, close-up…", "why": "a sentence", "composition": "a sentence", "camera": "a sentence, e.g. holds wide; pushes in on the gate at beat 3", "transition": one of ${TRANSITIONS.map(t => `"${t}"`).join(', ')}, "beats": [one line per beat above, in order: how it is staged], "carries": [entity ids continuing from the scene before], "opens": "a sentence", "closes": "a sentence"}. Every value is text, not code or keyframes. ${depict.length ? `The vocabulary has ${depict.map(id => `"${id}"`).join(', ')}, each once, and no other thing; ` : ''}every scene ${scope ? 'asked for ' : ''}once.`;
}

/** `reply: false` leaves the reply's shape out, for a request that asks for more than the direction. */
export function directorPrompt(doc: StoryboardDoc, look: DirectedLook, scope?: DirectionScope & { reply?: boolean }): string {
  const brief = doc.brief, fixed = scope?.fixed, depict = toDepict(doc, scope);
  const asked = scope ? doc.scenes.filter(s => scope.only.includes(s.id)) : doc.scenes;
  const scene = (i: number) => {
    const s = doc.scenes[i], beats = beatsOf(s), shot = fixed?.scenes[s.id];
    // Outside the scope, a scene is context: a line, or the direction it was given, which its neighbours meet.
    if (scope && !scope.only.includes(s.id)) return shot
      ? `### ${pad2(i + 1)} "${s.id}": ${s.title} (directed already, kept as it is)
View: ${shot.view}. Opens: ${shot.opens} Closes: ${shot.closes}${shot.carries?.length ? ` Carries over: ${shot.carries.join(', ')}.` : ''}`
      : `### ${pad2(i + 1)} "${s.id}": ${s.title} (${durationOf(s)} s; not directed in this reply)${s.purpose ? `\nPurpose: ${s.purpose}` : ''}`;
    return [
      `### ${pad2(i + 1)} "${s.id}": ${s.title} (${durationOf(s)} s${s.hero ? ', hero shot' : ''})`,
      s.purpose && `Purpose: ${s.purpose}`,
      s.establishes?.length && `Establishes: ${s.establishes.join('; ')}`,
      s.link && `Link to the next scene: ${s.link}`,
      `Narration: ${narrationLine(s.narration)}`,
      beats.length && `Beats:\n${beats.map(([t, what, a], k) => `  ${k}. ${t.toFixed(1)} s ${what}${a?.attend ? ` (eye on: ${a.attend})` : ''}`).join('\n')}`,
      s.type?.length && `Words on screen:\n${s.type.map(([t, what]) => `  - ${t.toFixed(1)} s "${what}"`).join('\n')}`,
      s.keep?.length && `Must keep:\n${s.keep.map(k => `  - ${k}`).join('\n')}`,
      scope?.before?.[s.id] && `Staged as it is (keep it, changing only what the creator asks):\n${JSON.stringify((({ hash: _, ...x }) => x)(scope.before[s.id]))}`,
    ].filter(Boolean).join('\n');
  };
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    doc.lede ?? '',
    `${timecode(doc.duration)} long, ${doc.scenes.length} scenes.`,
    brief?.audience && `## Who it is for\n${brief.audience.name}: knows ${brief.audience.knows.join('; ') || 'the basics'}; new to ${brief.audience.newTo.join('; ') || 'the topic'}.${brief.objective ? `\nObjective: ${brief.objective}` : ''}`,
    depict.length ? `## ${fixed ? 'Things to depict now (depict each once)' : 'Entities (depict each once)'}\n${(doc.entities ?? []).filter(e => depict.includes(e.id)).map(e => `- ${e.id}: ${e.name}, ${e.means}${e.states?.length ? `; states: ${e.states.join(', ')}` : ''}`).join('\n')}` : '',
    doc.legend.length ? `## Colour language (each colour means one thing in every scene)\n${doc.legend.map(l => `- ${l.label}`).join('\n')}` : '',
    doc.production?.continuity?.length ? `## Continuity rules from the plan\n${doc.production.continuity.map(c => `- ${c}`).join('\n')}` : '',
    `## The medium\n${CANVAS}`,
    `## The look: ${look.name}\n${[look.notes.trim(), look.spec ? lookLines(look.spec, doc.legend).join('\n') : ''].filter(Boolean).join('\n\n') || 'None written.'}${look.pictures ? `\nThe ${look.subjects ? 'first ' : ''}${look.pictures === 1 ? 'picture attached is its look reference' : `${look.pictures} pictures attached are its look references`}.` : ''}\nThis is how the look draws. Where it names objects of its own (props, stands, pipes, solids), they come from the subjects it was made for: at most ground and connectors here, never a stand-in for a thing of this video.`,
    look.examples?.length ? `## How this look has shown other subjects (its treatment, not its objects: this video's things are drawn as themselves)\n${look.examples.map(a => `- ${a.title} (${a.perspective}): ${a.brief}`).join('\n')}` : '',
    look.subjects?.count ? subjectSection(look.subjects, look.pictures) : '',
    fixed ? `## Decided already (keep it: depict every thing this way)\n${vocabularyLines(doc, fixed).map(l => `- ${l}`).join('\n')}${fixed.continuity.length ? `\nContinuity:\n${fixed.continuity.map(c => `- ${c}`).join('\n')}` : ''}` : '',
    `## The scenes\n${doc.scenes.map((_, i) => scene(i)).join('\n\n')}`,
    scope?.note?.trim() ? `## What the creator asks of these scenes\n${scope.note.trim()}\nStage them to do this. It never changes the narration, the beats, their times or the words on screen. A thing decided already keeps its depiction: where the note asks to show it otherwise, choose the view, framing and staging that serve the note within that depiction (a close-up on the part that matters, say).` : '',
    scope ? `## Direct only these scenes\n${asked.map(s => `"${s.id}"`).join(', ')}. ${fixed ? 'Their neighbours that are directed already stay as they are: open and close on what they close and open on.' : 'The others are directed later, from this reply: decide the continuity for the whole video; the other things are depicted when their scenes are.'}` : '',
    scope?.reply === false ? '' : `## Reply\n${directionReplySchema(doc, scope)}`,
  ].filter(Boolean).join('\n\n');
}

const str = (v: unknown) => typeof v === 'string' && v.trim() ? v.trim() : '';
/**
 * A scene's field as text: a sentence as it is, and anything given as data (camera keyframes, a list) kept as its
 * JSON. A model that also knows the canvas kit can answer the camera as keyframes; that says as much, more exactly.
 */
const field = (v: unknown) => str(v) || (v !== null && typeof v === 'object' && Object.keys(v).length ? JSON.stringify(v) : typeof v === 'number' ? String(v) : '');

/** A reply as a direction for `doc`, or what is wrong with it. */
/** With a scope, only its scenes are read; extending (`fixed`), they join the direction kept, with its vocabulary. */
export function readDirection(raw: unknown, doc: StoryboardDoc, meta: Pick<Direction, 'engine' | 'model' | 'at'>, scope?: DirectionScope): { direction?: Direction; errors: string[] } {
  const errors: string[] = [];
  const r = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const fixed = scope?.fixed, depict = toDepict(doc, scope);
  const given_: DirectedThing[] = (Array.isArray(r.vocabulary) ? r.vocabulary : []).flatMap((v: unknown) => {
    const o = v && typeof v === 'object' ? v as Record<string, unknown> : {}, entity = str(o.entity), depiction = str(o.depiction);
    if (!entity || !depiction) return [];
    const states = o.states && typeof o.states === 'object' ? Object.fromEntries(Object.entries(o.states as Record<string, unknown>).filter(([, x]) => str(x)).map(([k, x]) => [k, str(x)])) : {};
    return [{ entity, depiction, ...(Object.keys(states).length && { states }) }];
  });
  // Extending keeps every depiction decided and adds the new ones; otherwise the reply's are the vocabulary.
  const vocabulary = fixed ? [...fixed.vocabulary, ...given_.filter(v => depict.includes(v.entity))] : given_;
  const missing = depict.filter(id => !vocabulary.some(v => v.entity === id));
  if (missing.length) errors.push(`The vocabulary has no depiction of ${missing.map(id => `"${id}"`).join(', ')}.`);
  const given = r.scenes && typeof r.scenes === 'object' ? r.scenes as Record<string, unknown> : {};
  const scenes: Record<string, SceneDirection> = { ...fixed?.scenes };
  doc.scenes.filter(s => !scope || scope.only.includes(s.id)).forEach(s => {
    const o = given[s.id] && typeof given[s.id] === 'object' ? given[s.id] as Record<string, unknown> : null;
    if (!o) return void errors.push(`Scene "${s.id}" is missing.`);
    const need = ['view', 'why', 'composition', 'camera', 'opens', 'closes'].filter(k => !field(o[k]));
    if (need.length) return void errors.push(`Scene "${s.id}" lacks ${need.join(', ')}.`);
    const beats = Array.isArray(o.beats) ? o.beats.map(str) : [];
    if (beats.length !== beatsOf(s).length) errors.push(`Scene "${s.id}" stages ${beats.length} beats; it has ${beatsOf(s).length}.`);
    const carries = Array.isArray(o.carries) ? o.carries.map(str).filter(Boolean) : [];
    const transition = str(o.transition).toLowerCase();
    if (transition && !(TRANSITIONS as readonly string[]).includes(transition)) errors.push(`Scene "${s.id}": transition "${str(o.transition)}" is not one of ${TRANSITIONS.join(', ')}.`);
    else if ((transition === 'slide' || transition === 'whip') && carries.length) errors.push(`Scene "${s.id}" carries ${carries.join(', ')} over from the scene before, so it cannot open on a ${transition}, which pushes that scene away: open it on a cut or a dissolve, or carry nothing over.`);
    scenes[s.id] = { view: field(o.view), why: field(o.why), composition: field(o.composition), camera: field(o.camera), ...(transition && { transition: transition as Transition }), beats, ...(carries.length && { carries }), opens: field(o.opens), closes: field(o.closes), hash: contentHash(s) };
  });
  if (errors.length) return { errors };
  const continuity = fixed ? fixed.continuity : Array.isArray(r.continuity) ? r.continuity.map(str).filter(Boolean) : [];
  return { direction: { vocabulary, continuity, scenes, ...meta }, errors };
}

export const directionRepairPrompt = (errors: string[]) =>
  `That direction is incomplete:\n${errors.slice(0, 10).map(e => `- ${e}`).join('\n')}\n\nReply with the whole corrected direction as one JSON object, nothing else.`;

/**
 * The things (entity ids) the given scenes show: the ones their beats and words put the eye on, the ones carried over
 * into them, and the ones their text or direction names. A try's helpers and objects are made for these alone.
 */
export function thingsIn(doc: StoryboardDoc, ids: string[], d?: Direction): string[] {
  const entities = doc.entities ?? [], found = new Set<string>();
  for (const s of doc.scenes.filter(x => ids.includes(x.id))) {
    for (const [, , a] of [...beatsOf(s), ...(s.type ?? [])]) if (a?.attend) found.add(a.attend);
    const x = d?.scenes[s.id];
    for (const c of x?.carries ?? []) found.add(c);
    const text = [s.title, ...(s.visuals ?? []), ...(s.establishes ?? []), ...(s.keep ?? []), ...beatsOf(s).map(b => b[1]),
      ...(x ? [x.composition, x.opens, x.closes, ...x.beats] : [])].join(' ').toLowerCase();
    for (const e of entities) if (text.includes(e.name.toLowerCase())) found.add(e.id);
  }
  return entities.filter(e => found.has(e.id)).map(e => e.id);
}

/** The things as the style is asked to depict them: each entity's name and meaning with its depiction. */
export function vocabularyLines(doc: StoryboardDoc, d: Direction): string[] {
  return d.vocabulary.map(v => {
    const e = doc.entities?.find(x => x.id === v.entity);
    return `${e ? `${e.name} (${e.means})` : v.entity} as ${v.depiction}${v.states ? `; ${Object.entries(v.states).map(([k, x]) => `${k}: ${x}`).join('; ')}` : ''}`;
  });
}
