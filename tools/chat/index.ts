// The index of everything the creator has made, for the chat (docs/chat-plan.md): storyboards and their scenes,
// assets, comments and looks; the look library, its versions and showcase examples, and the objects lifted into it;
// the machines. The catalog is a page of it the chat always has; search finds things by words; describe reads
// one thing by its @reference, as much of it as a model needs to talk about it or change it.
import { existsSync } from 'node:fs';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { currentVersion, type LibraryLook } from '../../src/looks/library.ts';
import { refText } from '../../src/looks/refs.ts';
import { GROUPS, PERSPECTIVE_LIST, perspectiveOf, perspectiveRef, type Perspective } from '../../src/looks/perspectives.ts';
import type { Machine } from '../../src/machine/types.ts';
import { assetRef, boardRef, noteRef, type ChatRef, type ChatRefOption } from '../../src/chat/refs.ts';
import { timeText } from '../../src/chat/types.ts';
import { beatsOf, fpsOf, framesWords, isPause, noteFrameList, noteFrames, noteImages, noteLookFrames, partText, sceneLookOf, type ChapterTheme, type Finding, type StoryScene, type StoryboardDoc } from '../../src/storyboard/types.ts';
import { clipSeconds } from '../../src/storyboard/assets.ts';
import { shownThings } from '../../src/storyboard/look-helpers.ts';
import { lookThings } from '../../src/storyboard/look-things.ts';
import { readLibraryLooks } from '../look-library-store.ts';
import { describeLookRef } from '../look-refs.ts';
import { DATA_ROOT } from '../paths.ts';
import { CHATS } from './store.ts';
import { STORYBOARDS_DIR, listStoryboards, readStoryboard } from '../storyboard-store.ts';

const MACHINES_DIR = path.join(DATA_ROOT, 'library', 'machines');
const OBJECTS_DIR = path.join(DATA_ROOT, 'library', 'objects');
const r1 = (n: number) => Math.round(n * 10) / 10;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const line = (s: string) => s.replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------------------------------------------------------
// Reading: boards once per change of their file, the library once per call.

const boards = new Map<string, { mtime: number; doc: StoryboardDoc }>();
export async function board(name: string): Promise<StoryboardDoc> {
  const file = path.join(STORYBOARDS_DIR, `${name}.json`), mtime = (await stat(file).catch(() => null))?.mtimeMs;
  if (mtime === undefined) throw Object.assign(new Error(`No storyboard "${name}". The storyboards are: ${(await listStoryboards()).map(b => b.name).join(', ')}.`), { status: 404 });
  const hit = boards.get(name);
  if (hit && hit.mtime === mtime) return hit.doc;
  const doc = await readStoryboard(name);
  boards.set(name, { mtime, doc });
  return doc;
}

async function machines(): Promise<Machine[]> {
  if (!existsSync(MACHINES_DIR)) return [];
  const out: Machine[] = [];
  for (const f of (await readdir(MACHINES_DIR)).filter(f => f.endsWith('.json'))) {
    try { out.push(JSON.parse(await readFile(path.join(MACHINES_DIR, f), 'utf8')) as Machine); } catch { /* not a machine */ }
  }
  return out;
}

async function objects(): Promise<{ look: string; objects: { name: string; means: string; params: string }[] }[]> {
  if (!existsSync(OBJECTS_DIR)) return [];
  const out = [];
  for (const f of (await readdir(OBJECTS_DIR)).filter(f => f.endsWith('.json'))) {
    try { const lib = JSON.parse(await readFile(path.join(OBJECTS_DIR, f), 'utf8')) as { look: string; objects: { name: string; means: string; params: string }[] }; if (lib.objects?.length) out.push(lib); } catch { /* not a library */ }
  }
  return out;
}

const looks = () => readLibraryLooks().catch(() => [] as LibraryLook[]);

// ---------------------------------------------------------------------------------------------------------------
// The catalog: a page the chat always has.

const scenesOf = (doc: StoryboardDoc, chapter: string) => doc.scenes.filter(s => s.chapter === chapter);
const lookName = (doc: StoryboardDoc) => doc.looks2d?.find(l => l.id === doc.look2d)?.name;

/** Every storyboard, look, machine and object library in a few lines each. */
export async function catalog(): Promise<string> {
  const out: string[] = [];
  const list = await listStoryboards();
  out.push(`STORYBOARDS (${list.length}; read one with @board:<id>, a scene with @board:<id>/<scene>)`);
  for (const b of list) {
    if (b.error) { out.push(`- ${b.name}: unreadable (${clip(b.error, 80)})`); continue; }
    const doc = await board(b.name).catch(() => null);
    const bits = [`${b.scenes} scenes`, timeText(b.duration ?? 0)];
    if (doc) {
      if (lookName(doc)) bits.push(`produced in ${lookName(doc)}`);
      else if (doc.looks2d?.length) bits.push(`${doc.looks2d.length} 2D looks tried`);
      if (doc.assets?.length) bits.push(`${doc.assets.length} assets`);
      if (doc.voice) bits.push('voiced');
    }
    out.push(`- ${b.name} "${b.title}": ${bits.join(', ')}`);
  }
  const lib = await looks();
  out.push('', `LOOK LIBRARY (${lib.length}; @<look> its current version, @<look>/vN a version, @<look>/vN/<example> a showcase example)`);
  for (const l of lib) {
    const v = currentVersion(l), apps = v?.applications ?? [];
    out.push(`- @${l.id} "${l.name}": ${l.versions.map(x => x.id).join(', ')}${v ? ` (current ${v.id}${v.sketch ? ', drawn' : ''})` : ''}${apps.length ? `; showcase: ${apps.slice(0, 6).map(a => a.id).join(', ')}${apps.length > 6 ? `, +${apps.length - 6}` : ''}` : ''}`);
  }
  const ms = await machines();
  if (ms.length) {
    out.push('', `MACHINES (${ms.length}; @machine:<id>)`);
    for (const m of ms) { const v = m.versions.find(x => x.id === m.current) ?? m.versions[m.versions.length - 1]; out.push(`- @machine:${m.id} "${m.name}": ${clip(line(v?.explains ?? ''), 120)}`); }
  }
  out.push('', `PERSPECTIVES, the ways of seeing a moment (${PERSPECTIVE_LIST.length}; @perspective:<id>)`);
  for (const g of GROUPS) out.push(`- ${g.label.toLowerCase()}: ${PERSPECTIVE_LIST.filter(p => p.group === g.id).map(p => `${p.id} (${p.name})`).join(', ')}`);
  const objs = await objects();
  if (objs.length) {
    out.push('', 'OBJECTS lifted into the look library (functions a look\'s scenes call)');
    for (const o of objs) out.push(`- ${o.look}: ${o.objects.map(x => x.name).join(', ')}`);
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------------------------------------------
// One thing, by its reference.

const sceneLine = (doc: StoryboardDoc, s: StoryScene) => {
  const i = doc.scenes.indexOf(s), look = sceneLookOf(doc, s.id), drawn = look?.scenes[s.id] ? ` · drawn in ${look.name}` : '';
  return `- ${timeText(s.start)}–${timeText(s.end)} ${s.id} (${i + 1}) "${s.title}"${drawn}`;
};

function describeBoard(doc: StoryboardDoc): string {
  const open = (doc.review?.findings ?? []).filter(f => !f.resolved);
  const out = [
    `## ${boardRef(doc.id)}: "${doc.title}"`,
    [`${timeText(doc.duration)}`, `${doc.scenes.length} scenes`, `${doc.chapters.length} chapters`, `plan revision ${doc.review?.revision ?? 0}${doc.review?.accepted ? ' (accepted)' : ''}`,
      doc.target ? `made in ${doc.target}` : '', lookName(doc) ? `produced in the 2D look ${lookName(doc)}` : 'no 2D look chosen yet',
      doc.voice ? 'voiced' : 'not voiced', `${doc.assets?.length ?? 0} assets`, open.length ? `${open.length} open comments on the plan` : ''].filter(Boolean).join(' · '),
    doc.kicker || doc.lede ? line(`${doc.kicker ?? ''} ${doc.lede ?? ''}`) : '',
    doc.brief ? `Brief: ${clip(line(JSON.stringify(doc.brief)), 600)}` : '',
    openNotesText(doc, doc.kind === 'lesson' ? 60 : 8),
  ];
  for (const c of doc.chapters) {
    const ss = scenesOf(doc, c.id);
    if (!ss.length) continue;
    out.push(`\n### Chapter ${c.id}: ${c.title}`, doc.themes?.[c.id] ? themeLine(doc.themes[c.id]) : '', ...ss.map(s => sceneLine(doc, s)));
  }
  if (doc.looks2d?.length) out.push('\n2D looks on it (id: name, scenes drawn):', ...doc.looks2d.map(l => `- ${l.id}: ${l.name}${l.library ? ` (from @${l.library.look}/${l.library.version})` : ''}${l.graph ? ', scene graphs' : ''}, ${Object.keys(l.scenes).length} drawn${l.id === doc.look2d ? ' — the video\'s look' : ''}`));
  if (doc.assets?.length) out.push(`\nAssets: ${doc.assets.map(a => `${a.id} (${a.kind}, ${a.status}${a.file ? '' : ', no file'})`).join(', ')}. Read them all with ${boardRef(doc.id)}/assets, one with ${assetRef(doc.id, '<id>')}.`);
  return out.filter(Boolean).join('\n');
}

/** A chapter's theme, as every run drawing its scenes is given it. */
const themeLine = (t: ChapterTheme) => `Chapter theme (edit_chapter): ${t.brief}${t.colours.length ? ` Colours: ${t.colours.map(c => `${c.hex} ${c.means}`).join('; ')}.` : ''}`;

const cue = (s: StoryScene, [t, what]: [number, string, unknown?], abs = false) => `${abs ? timeText(s.start + t) : `${r1(t)} s`} ${what}`;

function describeScene(doc: StoryboardDoc, s: StoryScene): string {
  const i = doc.scenes.indexOf(s), chapter = doc.chapters.find(c => c.id === s.chapter);
  const look = sceneLookOf(doc, s.id), drawnIn = (doc.looks2d ?? []).filter(l => l.scenes[s.id]).map(l => `${l.name} (${l.id})${l.id === look?.id ? ', the one it plays in' : ''}`);
  const comments = (doc.review?.findings ?? []).filter(f => !f.resolved && (f.scenes?.includes(s.id)));
  const assets = (doc.assets ?? []).filter(a => a.scenes.includes(s.id));
  const beats = beatsOf(s);
  return [
    `## ${boardRef(doc.id, s.id)}: "${s.title}"`,
    `Scene ${i + 1} of ${doc.scenes.length} in "${doc.title}", chapter ${chapter ? `${chapter.id} (${chapter.title})` : s.chapter}; ${timeText(s.start)}–${timeText(s.end)} (${r1(s.end - s.start)} s).`,
    doc.themes?.[s.chapter] ? themeLine(doc.themes[s.chapter]) : '',
    s.purpose ? `Purpose: ${s.purpose}` : '',
    s.assumes?.length ? `Assumes: ${s.assumes.join('; ')}` : '',
    s.establishes?.length ? `Establishes: ${s.establishes.join('; ')}` : '',
    `Narration (part id: words):\n${s.narration.map(n => `- ${n.id}${isPause(n) ? ` [pause${n.seconds ? ` ${n.seconds} s` : ''}${n.reason ? `, ${n.reason}` : ''}]` : ''}: ${partText(n)}`).join('\n')}`,
    beats.length ? `Beats (seconds into the scene):\n${beats.map(b => `- ${cue(s, b)}`).join('\n')}` : `Visuals:\n${s.visuals.map(v => `- ${v}`).join('\n')}`,
    s.type?.length ? `On screen:\n${s.type.map(b => `- ${cue(s, b)}`).join('\n')}` : s.onScreen.length ? `On screen: ${s.onScreen.join(' · ')}` : '',
    s.sfx?.length ? `Sound: ${s.sfx.map(b => cue(s, b)).join(' · ')}` : '',
    s.motion.length ? `Motion: ${s.motion.join(' · ')}` : '',
    s.composition ? `Composition: ${s.composition}` : '',
    `Camera: ${[s.camera.shot, s.camera.angle, s.camera.move, s.camera.transition].filter(Boolean).join(' · ')}`,
    s.keep?.length ? `Must keep:\n${s.keep.map(k => `- ${k}`).join('\n')}` : '',
    s.link ? `Into the next scene: ${s.link}` : '',
    assets.length ? `Assets it shows: ${assets.map(a => `${a.id} (${a.name}${a.file ? '' : ', no file yet'})`).join(', ')}` : '',
    doc.stills?.scenes[s.id]?.writer === 'chat' ? `It has stills you drew (the stills tool shows them): draw it close to them.${doc.stills.scenes[s.id].code ? ` Only if the creator asks for the still's own code as its drawing: POST /api/storyboards/${doc.id}/look2d/from-sketch {"look": <look>, "scene": "${s.id}", "stills": true}.` : ''}` : '',
    drawnIn.length ? `Drawn in: ${drawnIn.join('; ')}` : 'Not drawn in a 2D look yet.',
    comments.length ? `Open comments on the plan:\n${comments.map(f => `- ${f.id}${f.anchor ? ` on ${f.anchor.section}` : ''}: ${f.text}`).join('\n')}` : '',
    timelineComments(doc, s),
    lookThingsText(doc, s),
  ].filter(Boolean).join('\n');
}

/** The frames a comment is about, as the chat says them: "frame 149" or "frames 149–163", at the board's rate. */
const framesText = (n: { start: number; end: number; text: string }, fps: number) => { const f = noteFrames(n, fps), list = noteFrameList(n.text); return `${list ? framesWords(list) : f.first === f.last ? `frame ${f.first}` : `frames ${f.first}–${f.last}`} at ${fps} fps`; };
/** A timeline comment as the chat reads it: its number, id, where it lies (in time and frames), what it asks, and how it stands. */
const noteLine = (n: NonNullable<NonNullable<StoryboardDoc['sequence']>['notes']>[number], fps: number) =>
  `- Comment ${n.n} (id ${n.id}, ${timeText(n.start)}–${timeText(n.end)}, ${framesText(n, fps)}${noteImages(n).length ? `, with the picture${noteImages(n).length > 1 ? 's' : ''} ${noteImages(n).join(', ')}` : ''}): ${clip(line(n.text), 600)}\n  ${n.done ? `Done: ${n.done.reply ?? 'marked done'}` : n.declined ? `Declined by the last fix run (still open): ${n.declined.reason}` : 'Open: no fix run has addressed it yet.'}`;

type TimelineNote = NonNullable<NonNullable<StoryboardDoc['sequence']>['notes']>[number];
/** The scene a timeline comment is on: the one it starts in, else the first it overlaps. */
const noteScene = (doc: StoryboardDoc, n: TimelineNote) => doc.scenes.find(x => n.start >= x.start && n.start < x.end) ?? doc.scenes.find(x => n.start < x.end && n.end > x.start);

/**
 * The timeline comments still open on a board, newest first, one line each: its number, moment, scene and the take
 * it was written on (a take can span scenes, so the scene the creator has selected may not be the comment's).
 */
export function openNotesText(doc: StoryboardDoc, max = 8): string {
  if (doc.kind === 'lesson') return openFindingsText(doc, max);
  // open as the app's comment list says it: not done and not declined ("Not applied")
  const open = (doc.sequence?.notes ?? []).filter(n => !n.done && !n.declined).sort((a, b) => b.n - a.n);
  if (!open.length) return '';
  const one = (n: TimelineNote) => {
    const s = noteScene(doc, n), take = /take ([\w-]+@[\w-]+)/.exec(n.text)?.[1];
    return `- ${noteRef(doc.id, n.n)}, ${timeText(n.start)}–${timeText(n.end)}${s ? ` on ${boardRef(doc.id, s.id)} "${s.title}"` : ''}${take ? `, take ${take}` : ''}${n.by ? `, by ${n.by}` : ''}: ${clip(line(n.text.replace(/\[Area:[^\]]*\]\s*$/, '')), 200)}`;
  };
  return `Open comments on the timeline (${open.length}${open.length > max ? `, the ${max} newest` : ''}; read one by its reference):\n${open.slice(0, max).map(one).join('\n')}`;
}

/** A board's review comments still open (on a lesson, its comments: the visual review's and the creator's), in the steps' order. */
export function openFindings(doc: StoryboardDoc): Finding[] {
  const order = (f: Finding) => { const i = doc.scenes.findIndex(s => f.scenes?.includes(s.id)); return i < 0 ? doc.scenes.length : i; };
  return (doc.review?.findings ?? []).filter(f => !f.resolved).sort((a, b) => order(a) - order(b) || a.at - b.at);
}

/** One review comment in a line: its reference (by id), its step, who wrote it, what it asks and the state it was seen in. */
export const findingLine = (doc: StoryboardDoc, f: Finding, n = 320) =>
  `- ${noteRef(doc.id, f.id)}${f.scenes?.length ? ` on ${f.scenes.join(', ')}` : ''}${f.by ? `, by ${f.by}` : ''}${f.replies?.length ? `, answered ${f.replies.length}×` : ''}: ${clip(line(`${f.text} ${f.anchor?.quote ?? ''}`), n)}`;

/** A lesson's open comments, one line each by id: the ones answer_note and fix_plan take. */
function openFindingsText(doc: StoryboardDoc, max: number): string {
  const open = openFindings(doc);
  if (!open.length) return '';
  return `Open comments on the lesson (${open.length}${open.length > max ? `, the first ${max}; read ${boardRef(doc.id)} for all` : ''}; each by its id: read one, answer_note it):\n${open.slice(0, max).map(f => findingLine(doc, f)).join('\n')}`;
}

/**
 * The studio shots command that shows a lesson comment as it was seen: its step in the state its line names ("[Lesson:
 * step N “title” (id), hour 16:00, wind 0; at x 61%, …]", each knob a word and its stop the rest), and a close-up
 * around its spot.
 */
function shotsCommand(f: Finding, step: string): string {
  const knobs = new RegExp(`\\(${step.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\), ([^;]+);`).exec(f.anchor?.quote ?? '')?.[1];
  const state = knobs?.split(', ').map(kv => kv.trim().replace(' ', '=')).filter(kv => kv.includes('=')).join(',');
  const a = f.anchor?.area, box = (v: number) => Math.round(Math.max(0, Math.min(76, v * 100 - 12)));
  return `studio shots ${step}${state ? ` --state '${state}'` : ''}${a ? ` --area ${box(a.x)},${box(a.y)},24,24` : ''} (Read the JPEGs it writes; --name to keep a before and an after apart)`;
}

/** A review comment by its id: what it asks, where and in what state, how it stands, and how to see it and answer it. */
function describeFinding(doc: StoryboardDoc, f: Finding): string {
  const step = f.scenes?.[0], lesson = doc.kind === 'lesson';
  return [
    `## ${noteRef(doc.id, f.id)}: a comment${f.by ? ` by ${f.by}` : ''} on ${step ? (lesson ? `step ${step}` : boardRef(doc.id, step)) : `"${doc.title}"`}`,
    f.resolved ? `Resolved${f.resolved.why ? `: ${f.resolved.why}` : ''}.` : 'Open.',
    f.text,
    f.anchor?.quote ? `Where: ${f.anchor.quote}` : '',
    ...(f.replies ?? []).map(r => `Reply${r.by ? ` by ${r.by}` : ''}: ${r.text}`),
    lesson && step ? `To see it as the comment saw it: ${shotsCommand(f, step)}` : '',
    `When it is carried out: answer_note {board: "${doc.id}", note: "${f.id}", done: what you changed} (or declined: why not).`,
  ].filter(Boolean).join('\n');
}

/** A timeline comment by its number: what it asks and how it stands, the scene it is on and the moment in it to look at. */
function describeNote(doc: StoryboardDoc, n: TimelineNote): string {
  const s = noteScene(doc, n);
  const into = s ? Math.round((n.start - s.start) * 10) / 10 : 0, fps = fpsOf(doc), r3 = (v: number) => Math.round(v * 1000) / 1000;
  // its frames as moments into the scene it starts on (look_at sees one scene), each frame drawn at its start
  const list = noteFrameList(n.text);
  const looks = s ? noteLookFrames({ ...noteFrames(n, fps), list }).map(f => r3(f / fps - s.start)).filter(t => t >= 0 && t < s.end - s.start) : [];
  const { first, last } = noteFrames(n, fps), past = s && n.end > s.end + 1e-3;
  return [`## ${noteRef(doc.id, n.n)}: a comment on ${s ? `${boardRef(doc.id, s.id)} "${s.title}", ${into} s into it` : `"${doc.title}"`}`, noteLine(n, fps),
    s ? `To see ${list ? (looks.length === list.length ? 'each of the frames it names' : `the frames it names (${looks.length} of the ${list.length}, spread evenly)`) : first === last ? 'that frame (and the ones either side, for its motion)' : looks.length === last - first + 1 ? 'every one of its frames' : `its frames (${looks.length} of the ${last - first + 1}, spread evenly)`} as drawn: look_at {board: "${doc.id}", scene: "${s.id}", times: [${looks.join(', ')}]}${past ? `; it runs on past the scene's end into the next one, so look there too` : ''}. Compare them frame to frame: what jumps, flickers or moves the wrong way between them is what it is about. The [Area: …] at the end of its words is the part of the frame it is about.` : ''].filter(Boolean).join('\n');
}

/** The comments on the video's timeline over a scene and the cut into it, newest last, with what fix runs made of them. */
function timelineComments(doc: StoryboardDoc, s: StoryScene): string {
  const notes = (doc.sequence?.notes ?? []).filter(n => n.start < s.end && n.end > s.start - 0.5).sort((a, b) => a.n - b.n).slice(-12);
  return notes.length ? `Comments on its drawing (the timeline), with what fix runs made of them:\n${notes.map(n => noteLine(n, fpsOf(doc))).join('\n')}` : '';
}

/**
 * The things the scene's look draws for this video: each with its helper and its states, so a comment can ask for a
 * state by name. The things the scene shows come with what each state means; the rest by name only.
 */
function lookThingsText(doc: StoryboardDoc, s: StoryScene): string {
  const look = sceneLookOf(doc, s.id);
  if (!look?.direction?.vocabulary?.length) return '';
  const shown = new Set(shownThings(doc, look, s.id)), things = lookThings(doc, look);
  const one = (t: ReturnType<typeof lookThings>[number]) => {
    const states = Object.entries(t.states);
    const head = `- ${t.name}${t.helper ? `, drawn by ${t.helper}()` : ', no helper of its own'}`;
    if (!shown.has(t.entity)) return `${head}${states.length ? `; states: ${states.map(([k]) => k).join(', ')}` : ''}`;
    return `${head}: ${clip(line(t.depiction), 300)}${states.map(([k, v]) => `\n  · ${k}: ${clip(line(v), 400)}`).join('')}`;
  };
  return `How ${look.name} draws this video's things (the ones in this scene in full):\n${[...things.filter(t => shown.has(t.entity)), ...things.filter(t => !shown.has(t.entity))].map(one).join('\n')}`;
}

function describeAssets(doc: StoryboardDoc): string {
  const list = doc.assets ?? [];
  if (!list.length) return `## ${boardRef(doc.id)}/assets\n"${doc.title}" has no assets yet.`;
  return [`## ${boardRef(doc.id)}/assets: ${list.length} pictures of "${doc.title}"`, ...list.map(a => {
    const f = a.file;
    return `- ${a.id} "${a.name}" (${f?.clip ? `a clip, ${clipSeconds(f.clip)} s` : a.kind}, ${a.format}, ${a.status}, by ${a.by}): ${clip(line(a.description), 200)}. Scenes: ${a.scenes.join(', ') || 'none'}.${f ? ` File ${f.src} (${f.width}×${f.height}${f.credit ? `, from ${f.credit.source}` : ''}).` : ' No file yet.'}`;
  })].join('\n');
}

/** Where the chat kept the code of a sketch it drew as this asset, if it did: renders/chats/<board>/<chat>/sketches/. */
export async function sketchCode(board: string, asset: string): Promise<string | null> {
  const dir = path.join(CHATS, board);
  if (!existsSync(dir)) return null;
  for (const chat of await readdir(dir)) {
    const code = await readFile(path.join(dir, chat, 'sketches', `${board}-${asset}.js`), 'utf8').catch(() => null);
    if (code) return code;
  }
  return null;
}

async function describeAsset(doc: StoryboardDoc, a: NonNullable<StoryboardDoc['assets']>[number]): Promise<string> {
  const f = a.file, scenes = a.scenes.map(id => { const s = doc.scenes.find(x => x.id === id); return s ? `${id} (${doc.scenes.indexOf(s) + 1} "${s.title}")` : id; });
  const code = await sketchCode(doc.id, a.id);
  return [
    `## ${assetRef(doc.id, a.id)}: "${a.name}", an asset of "${doc.title}"`,
    `${a.kind}, wanted as ${a.format}, ${a.status}, added by ${a.by === 'creator' ? 'the creator' : 'a model'}${code ? ' (a sketch the chat drew)' : ''}.`,
    a.description,
    a.why ? `Why the video needs it: ${a.why}` : '',
    `Scenes it is for: ${scenes.join(', ') || 'none yet'}.`,
    f?.clip ? `A clip: ${f.clip.frames} frames of ${Math.round(f.width)} × ${Math.round(f.height)} at ${f.clip.fps} a second, ${clipSeconds(f.clip)} s at its own speed, kept as a sheet of its frames in rows (${f.src}). A scene plays it with pic(c, '${a.id}', x, y, w, h, {at}), at being seconds into it: at: (s - t0) / 4 plays it from s = t0 at a quarter speed; past its end it holds its last frame. read shows you the sheet.`
      : f ? `Its picture: ${f.src}, ${f.mime}, ${Math.round(f.width)} × ${Math.round(f.height)}${f.credit ? `, from ${f.credit.source}${f.credit.license ? ` (${f.credit.license})` : ''}` : ''}. A scene shows it with pic(c, '${a.id}', x, y, w, h). read shows you the picture${code ? ', and with code: true the code it was drawn from' : ''}.` : 'It has no picture yet.',
  ].filter(Boolean).join('\n');
}

function describeRange(doc: StoryboardDoc, from: number, to: number): string {
  const end = Math.max(to, from), hit = doc.scenes.filter(s => s.end > from && s.start <= end);
  if (!hit.length) return `Nothing plays at ${timeText(from)}${end > from ? `–${timeText(end)}` : ''} in "${doc.title}" (${timeText(doc.duration)} long).`;
  const out = [`## ${timeText(from)}${end > from ? `–${timeText(end)}` : ''} in ${boardRef(doc.id)} "${doc.title}"`];
  for (const s of hit) {
    const inside = (t: number) => s.start + t >= from - 0.01 && s.start + t <= end + 0.01;
    const beats = beatsOf(s).filter(b => end === from ? true : inside(b[0]));
    out.push(`\n### ${s.id} (${doc.scenes.indexOf(s) + 1}) "${s.title}", ${timeText(s.start)}–${timeText(s.end)}`,
      `Narration: ${s.narration.filter(n => !isPause(n)).map(n => partText(n)).join(' ')}`,
      beats.length ? `Beats here (time in the video): ${beats.map(b => cue(s, b, true)).join(' · ')}` : '',
      s.type?.filter(b => inside(b[0])).length ? `On screen here: ${s.type.filter(b => inside(b[0])).map(b => cue(s, b, true)).join(' · ')}` : '');
  }
  const notes = (doc.sequence?.notes ?? []).filter(n => n.end >= from && n.start <= end).sort((a, b) => a.n - b.n).slice(-12);
  if (notes.length) out.push('', `Comments on the timeline over it:\n${notes.map(n => noteLine(n, fpsOf(doc))).join('\n')}`);
  return out.filter(Boolean).join('\n');
}

function describeMachine(m: Machine): string {
  const v = m.versions.find(x => x.id === m.current) ?? m.versions[m.versions.length - 1];
  if (!v) return `## @machine:${m.id}: "${m.name}" has no version.`;
  return [
    `## @machine:${m.id}: "${m.name}", version ${v.id} of ${m.versions.length}`,
    `Explains: ${v.explains}`,
    v.board ? `Made for ${boardRef(v.board)}${v.scenes?.length ? `, scenes ${v.scenes.join(', ')}` : ''}.` : '',
    `${v.parts.length} parts${v.parts.length ? `: ${v.parts.slice(0, 40).map(p => p.id).join(', ')}` : ' (not built yet)'}.`,
    v.maps?.length ? `What its parts stand for: ${v.maps.map(x => JSON.stringify(x)).join('; ')}` : '',
    v.truth?.tests?.length ? `Its model's tests: ${v.truth.tests.map(t => t.name ?? JSON.stringify(t).slice(0, 60)).join('; ')}` : '',
    v.audit ? `Audit: ${v.audit.ok ? 'passes' : `${v.audit.findings.length} findings`}.` : '',
  ].filter(Boolean).join('\n');
}

/** A way of seeing: what it shows, how it is drawn in canvas code, and the library's examples drawn that way. */
async function describePerspective(p: Perspective): Promise<string> {
  const seen: string[] = [];
  for (const l of await looks()) for (const v of l.versions) for (const a of v.applications) {
    if (v.sketch?.scenes[a.id] && perspectiveOf(a.perspective)?.id === p.id) seen.push(`- ${refText(l.id, v.id, a.id)}: "${a.title}" (${a.domain})`);
  }
  return [
    `## ${perspectiveRef(p.id)}: "${p.name}", a way of seeing (${GROUPS.find(g => g.id === p.group)?.hint.toLowerCase() ?? p.group})`,
    `What it shows: ${p.meaning}`,
    `In 2D canvas code: ${p.canvas}`,
    `A showcase application seen this way has "perspective": "${p.name}" (also when adding one: POST /api/library/looks/<look>/add {…, "perspective": "${p.name}"}). A storyboard scene is seen this way through its camera (shot and angle) and composition.`,
    seen.length ? `Drawn this way in the look library (read one with code: true to see how):\n${seen.slice(0, 8).join('\n')}${seen.length > 8 ? `\n…and ${seen.length - 8} more` : ''}` : 'Nothing in the look library is drawn this way yet.',
  ].join('\n\n');
}

/** What a reference points to, for a model; `here` is the storyboard a bare @t: range is on. */
export async function describeRef(ref: ChatRef, here?: string): Promise<string> {
  if (ref.kind === 'look') return describeLookRef(ref, await looks()) ?? `${ref.raw}: no such look in the library.`;
  if (ref.kind === 'perspective') {
    const p = perspectiveOf(ref.perspective);
    return p ? describePerspective(p) : `${ref.raw}: no such perspective. The perspectives are ${PERSPECTIVE_LIST.map(x => x.id).join(', ')}.`;
  }
  if (ref.kind === 'machine') {
    const m = (await machines()).find(x => x.id === ref.machine);
    return m ? describeMachine(m) : `${ref.raw}: no such machine. The machines are ${(await machines()).map(x => x.id).join(', ') || 'none yet'}.`;
  }
  const name = ref.kind === 'range' || ref.kind === 'asset' ? ref.board ?? here : ref.board;
  if (!name) return `${ref.raw}: ${ref.kind === 'asset' ? 'an asset' : 'a stretch of the timeline'} needs a storyboard: write it as @board:<id>/${ref.kind === 'asset' ? 'asset:' : 't:'}… outside a storyboard.`;
  const doc = await board(name);
  if (ref.kind === 'board') return describeBoard(doc);
  if (ref.kind === 'assets') return describeAssets(doc);
  if (ref.kind === 'range') return describeRange(doc, ref.from, ref.to);
  if (ref.kind === 'asset') {
    const a = doc.assets?.find(x => x.id === ref.asset);
    return a ? describeAsset(doc, a) : `${ref.raw}: "${doc.title}" has no asset "${ref.asset}". Its assets: ${(doc.assets ?? []).map(x => x.id).join(', ') || 'none'}.`;
  }
  if (ref.kind === 'finding') {
    const f = doc.review?.findings.find(x => x.id === ref.finding);
    return f ? describeFinding(doc, f) : `${ref.raw}: "${doc.title}" has no comment "${ref.finding}" (it may have been removed when its step was reviewed again).${doc.kind === 'lesson' ? ` ${openFindingsText(doc, 60)}` : ''}`;
  }
  if (ref.kind === 'note') {
    const n = doc.sequence?.notes?.find(x => x.n === ref.note);
    return n ? describeNote(doc, n) : `${ref.raw}: "${doc.title}" has no comment ${ref.note} on its timeline (it may have been deleted).`;
  }
  const s = doc.scenes.find(x => x.id === ref.scene);
  return s ? describeScene(doc, s) : `${ref.raw}: "${doc.title}" has no scene "${ref.scene}". Its scenes are ${doc.scenes.map(x => x.id).join(', ')}.`;
}

// ---------------------------------------------------------------------------------------------------------------
// Search, and what the page completes a reference to.

interface Entry { ref: string; kind: ChatRefOption['kind'] | 'asset' | 'object'; label: string; text: string }

async function entries(): Promise<Entry[]> {
  const out: Entry[] = [];
  for (const b of await listStoryboards()) {
    const doc = await board(b.name).catch(() => null);
    if (!doc) continue;
    out.push({ ref: boardRef(doc.id), kind: 'board', label: doc.title, text: `${doc.title} ${doc.kicker ?? ''} ${doc.lede ?? ''} ${doc.chapters.map(c => c.title).join(' ')}` });
    for (const s of doc.scenes) out.push({ ref: boardRef(doc.id, s.id), kind: 'scene', label: `${doc.title} · ${doc.scenes.indexOf(s) + 1} ${s.title}`, text: `${s.title} ${s.short} ${s.narration.map(partText).join(' ')} ${beatsOf(s).map(c => c[1]).join(' ')} ${s.onScreen.join(' ')} ${[...(s.keep ?? []), s.purpose ?? '', ...(s.assumes ?? []), ...(s.establishes ?? []), s.link ?? ''].join(' ')}` });
    if (doc.assets?.length) {
      out.push({ ref: `${boardRef(doc.id)}/assets`, kind: 'assets', label: `${doc.title} · ${doc.assets.length} assets`, text: doc.assets.map(a => a.name).join(' ') });
      for (const a of doc.assets) out.push({ ref: assetRef(doc.id, a.id), kind: 'asset', label: `${doc.title} · asset "${a.name}"`, text: `${a.name} ${a.description} ${a.subject ?? ''}` });
    }
  }
  for (const l of await looks()) {
    const cur = currentVersion(l);
    out.push({ ref: refText(l.id), kind: 'look', label: `${l.name}${cur ? ` (${cur.id})` : ''}`, text: `${l.name} ${cur?.notes ?? ''}` });
    for (const v of l.versions) {
      out.push({ ref: refText(l.id, v.id), kind: 'version', label: `${l.name} ${v.id}`, text: `${l.name} ${v.ask ?? ''} ${v.notes}` });
      if (v.sketch || v.id === cur?.id) for (const a of v.applications) out.push({ ref: refText(l.id, v.id, a.id), kind: 'example', label: `${l.name} ${v.id} · ${a.title}`, text: `${a.title} ${a.brief} ${a.domain} ${a.perspective}` });
    }
  }
  for (const m of await machines()) out.push({ ref: `@machine:${m.id}`, kind: 'machine', label: m.name, text: `${m.name} ${m.versions.map(v => v.explains).join(' ')}` });
  for (const p of PERSPECTIVE_LIST) out.push({ ref: perspectiveRef(p.id), kind: 'perspective', label: `${p.name} · ${p.meaning}`, text: `${p.name} ${p.meaning} ${p.canvas}` });
  for (const o of await objects()) for (const x of o.objects) out.push({ ref: `@${o.look}`, kind: 'object', label: `object ${x.name} of ${o.look}`, text: `${x.name} ${x.means}` });
  return out;
}

const words = (q: string) => q.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1);

/** What matches the words, best first: how many of them each has, its label's counting double. */
export async function search(query: string, kinds?: string[], limit = 25): Promise<string> {
  const ws = words(query);
  if (!ws.length) return 'Say what to look for.';
  const scored = (await entries()).filter(e => !kinds?.length || kinds.includes(e.kind)).map(e => {
    const label = e.label.toLowerCase(), text = e.text.toLowerCase();
    return { e, score: ws.reduce((n, w) => n + (label.includes(w) ? 2 : 0) + (text.includes(w) ? 1 : 0), 0) };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, limit);
  if (!scored.length) return `Nothing matches "${query}".`;
  return scored.map(({ e }) => `- ${e.ref} (${e.kind}) ${e.label}${e.kind === 'scene' || e.kind === 'asset' || e.kind === 'example' ? `: ${clip(line(e.text), 140)}` : ''}`).join('\n');
}

/** Every reference the chat's field completes: storyboards, their scenes and assets (all and each), looks, versions, examples, machines, perspectives. */
export async function refOptions(): Promise<ChatRefOption[]> {
  return (await entries()).filter((e): e is Entry & { kind: ChatRefOption['kind'] } => e.kind !== 'object').map(e => ({ ref: e.ref, label: e.label, kind: e.kind }));
}
