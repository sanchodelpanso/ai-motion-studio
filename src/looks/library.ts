// The look library: art directions kept across storyboards. A look is a name and its versions. A version is
// the art direction (words, reference pictures and its parts) and its showcase: ten applications of it, spread
// over perspectives and subjects, each drawn as a short 2D loop in the look. Iterating makes a new version, so
// every state of a look can be compared and gone back to, and a storyboard takes one version as its guide.
//
// A version's showcase is drawn as a small storyboard of its own (showcaseDoc): the applications are its
// scenes, so the 2D kit, its prompts, its sandbox check and its player draw a look exactly as they draw a video.
import type { LookPalette } from './recolor.ts';
import { normalizeSpec } from '../storyboard/look-spec.ts';
import { show3d } from '../storyboard/features.ts';
import type { ActivityStatus, ShotJob } from '../storyboard/api.ts';
import type { Cue, LookSpec, RestyleLayer, StoryboardDoc, StoryScene } from '../storyboard/types.ts';
import { apiFetch, serverError } from '../api-fetch.ts';

export const LIBRARY_LOOK_ID = /^[a-z0-9][a-z0-9-]{1,47}$/;
export const LOOK_VERSION_ID = /^v\d{1,4}$/;
/** Applications a showcase has. */
export const SHOWCASE_SIZE = 10;
export const MAX_LOOK_REFS = 8;
/** A look read from a presentation keeps this many of the deck's pictures as its own, spread over the deck. */
export const DECK_LOOK_PICTURES = 6;
/** Its showcase starts with this many applications, each a moment of the deck's own content; a showcase proposed from a deck plans this many. */
export const DECK_APPLICATIONS = 5;
/** A deck's words as a look keeps them and a run reads them. */
export const MAX_DECK_TEXT = 16_000;
/** A look made from a storyboard's plan starts with this many applications, each a moment of its scenes; a showcase proposed from a storyboard plans this many. */
export const BOARD_APPLICATIONS = 5;
/** The creator's words on the colours and style they want in a look made from a storyboard. */
export const MAX_LOOK_PREFS = 1000;

/** The presentation a version's applications are taken from: its words and pictures, kept with the version to propose from again. */
export interface LookDeck {
  filename: string;
  /** The deck's words, slide by slide (its summary as parsed). */
  text: string;
  slides?: number;
  /**
   * A few of its slides' pictures, spread over the deck. Kept with a version, they are copies among the style
   * references (refs/deck-…); sent with a deck just attached, they are where the deck keeps them (storyboards/sources/…).
   */
  pictures?: string[];
  /** What it is about, in a few words: the subject every application from it carries. */
  topic?: string;
}
/** The storyboard a look was made from: the video it was made for, and what the creator asked of its colours and style. */
export interface LookBoard {
  id: string;
  title: string;
  prefs?: string;
}

export const MAX_LOOK_NOTES = 3000;
export const MAX_FEEDBACK = 2000;

/** One application of the look: a moment of an explainer from some subject, seen some way. */
export interface LookApplication {
  /** Unique in its version: "iso-network", "macro-cell". */
  id: string;
  title: string;
  /** How it is seen: isometric, flat front-on, top-down, 3D perspective, close-up, wide, cutaway… */
  perspective: string;
  /** The subject it comes from: computer science, biology, finance… */
  domain: string;
  /** What it shows and how it moves, in a sentence or two. */
  brief: string;
  /** Its length in seconds, and what happens when (seconds into it). */
  d: number;
  beats: Cue[];
  /** Words on screen, when it has any. */
  type?: Cue[];
  /** What the director asked of this one for the version made from it. */
  note?: string;
}

/** The showcase as drawn in 2D: the style every application shares and each one's draw(c, s, d). */
export interface LookSketch {
  style: string;
  scenes: Record<string, string>;
  at: number;
  engine: string;
  model: string;
  /** Applications that could not be drawn, and why. */
  failed?: { scene: string; error: string }[];
  cost?: number;
  /** The style was extended with the look's manner (helpers and a recipe) by this engine, keeping the scenes. */
  taught?: { engine: string; model: string; at: number };
}

/**
 * The showcase built in Blender from source (library/looks/<look>/<version>/src → showcase.blend): a still of
 * every application and short loops of a few, rendered to renders/library/<look>/<version>/.
 */
export interface LookBlender {
  at: number;
  engine: string;
  model: string;
  ok: boolean;
  error?: string;
  /** Application id → its still, and → its loop (paths from the project root, served as they are). */
  stills: Record<string, string>;
  loops: Record<string, string>;
  /** Applications the build left without a file: not rendered, and built by carrying on. */
  unbuilt?: string[];
  /** What this build was asked: a layer of the look restyled, what to change, notes on applications. */
  layer?: RestyleLayer;
  ask?: string;
  summary?: string;
  seconds?: number;
  cost?: number;
}

/** Loops a 3D showcase renders at most: a loop costs a few minutes of rendering. */
export const MAX_LOOPS = 3;

export interface LookVersion {
  id: string;
  at: number;
  /** The version it was made from, and what the director asked of it then. */
  from?: string;
  ask?: string;
  notes: string;
  refs: string[];
  spec?: LookSpec;
  applications: LookApplication[];
  /** The presentation its applications were taken from, if they were. */
  deck?: LookDeck;
  /** The storyboard the look was made from, if it was: its showcase is proposed from that video's scenes by default. */
  board?: LookBoard;
  /** Drawn: from then on the version is kept as it is, and a change makes a new one. */
  sketch?: LookSketch;
  /** Other palettes proposed for its drawing (src/looks/recolor.ts), newest first: previewed at once, kept as a version. */
  palettes?: LookPalette[];
  /** Built in 3D. */
  blender?: LookBlender;
  /** Applications a 3D session was cut off part way through: read from the build's folder when served, not kept. */
  cut?: string[];
}

export interface LibraryLook {
  id: string;
  name: string;
  at: number;
  /** The version boards take by default: the one the director settled on. */
  current?: string;
  /** Newest first. */
  versions: LookVersion[];
}

export interface LibraryLookSummary {
  id: string; name: string; at: number; versions: number; current?: string; refs: string[];
  /** The version shown (current, else newest), and the 3D stills and loops of the newest version built in 3D, if any. */
  version: string;
  stills: string[];
  loops: string[];
  /** Applications of the version shown drawn in 2D (0: not drawn), and when its drawing was made. */
  drawn: number;
  drawnAt?: number;
}

/** A version can change in place until it is drawn or built; after that, a change makes a new version. */
export const isDraft = (v: LookVersion) => !v.sketch && !v.blender;

/** The storyboard id a look's 3D showcase runs under, as shot jobs name their board. */
export const showcaseBoard = (look: string) => `look-${look}`;

/** The version boards and the page show for a look: the current one, else the newest. */
export const currentVersion = (look: LibraryLook) => look.versions.find(v => v.id === look.current) ?? look.versions[0];

/** A version as a storyboard whose scenes are its applications, for the 2D kit, its prompts and its player. */
export function showcaseDoc(look: Pick<LibraryLook, 'id' | 'name'>, v: LookVersion): StoryboardDoc {
  let t = 0;
  const scenes: StoryScene[] = v.applications.map(a => {
    const start = t;
    t += a.d;
    return {
      id: a.id, title: a.title, short: a.title, start, end: t, category: 'showcase', chapter: 'showcase',
      camera: { shot: a.perspective, angle: a.perspective, move: '', transition: 'cut' },
      narration: [], visuals: [a.brief], motion: [], onScreen: (a.type ?? []).map(([, w]) => w),
      composition: `${a.perspective}; ${a.domain}`, focus: [0.5, 0.5], thumb: 0.7, beats: a.beats, ...(a.type?.length && { type: a.type }),
    };
  });
  return {
    version: 1, id: `look-${look.id}`, title: `${look.name}: showcase`,
    lede: `${v.applications.length} applications of one art direction, each from another subject and seen another way: what the look does to anything an explainer shows.`,
    duration: t, legend: (v.spec?.palette?.inks ?? []).map(i => ({ color: i.color, label: i.role || 'ink' })),
    categories: { showcase: { label: 'Showcase', color: '#888888' } }, chapters: [{ id: 'showcase', name: 'Showcase', title: 'Showcase' }], scenes,
    look: { notes: v.notes, refs: v.refs, ...(v.spec && { spec: v.spec }) },
    ...(v.sketch && { animatic: { style: v.sketch.style, scenes: v.sketch.scenes, at: v.sketch.at, engine: v.sketch.engine, model: v.sketch.model, kind: 'look' as const } }),
  };
}

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const str = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';

/** Cues kept inside d, in order, each with words. */
function cues(raw: unknown, d: number, max: number): Cue[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap(c => {
    const [t, what] = Array.isArray(c) ? c : [(c as { t?: unknown })?.t, (c as { what?: unknown; text?: unknown })?.what ?? (c as { text?: unknown })?.text];
    const at = Number(t), words = str(what, 160);
    return Number.isFinite(at) && words ? [[Math.min(Math.max(0, Math.round(at * 10) / 10), d - 0.2), words] as Cue] : [];
  }).sort((a, b) => a[0] - b[0]).slice(0, max);
}

/** Applications from a model's reply (or a director's edit), cleaned up, with ids unique among `taken`. */
export function normalizeApplications(raw: unknown, taken: string[] = []): LookApplication[] {
  const list = (raw as { applications?: unknown })?.applications ?? raw;
  if (!Array.isArray(list)) return [];
  const ids = new Set(taken);
  return list.flatMap(a => {
    const r = a as Record<string, unknown>;
    const title = str(r?.title, 80), brief = str(r?.brief, 400);
    if (!title || !brief) return [];
    const d = Math.min(8, Math.max(3, Math.round(Number(r.d) || 5)));
    let id = slug(str(r.id, 40) || title) || 'application';
    for (let k = 2; ids.has(id); k++) id = `${slug(title).slice(0, 36) || 'application'}-${k}`;
    ids.add(id);
    const type = cues(r.type, d, 2);
    return [{ id, title, perspective: str(r.perspective, 60) || 'front-on', domain: str(r.domain, 60) || 'general', brief, d, beats: cues(r.beats, d, 5), ...(type.length && { type }), ...(str(r.note, 600) && { note: str(r.note, 600) }) }];
  });
}

/** The look's parts from a reply, when it has usable ones. */
/** A deck's picture as a request may name it: where the deck keeps it, or a copy a version kept among the references. */
const DECK_PICTURE = /^(?:storyboards\/sources\/(?:_drafts\/[a-f0-9]{16}|[a-z0-9][a-z0-9_-]{0,47})\/[a-z0-9-]+|refs\/[\w.-]{1,200})\.(?:png|jpe?g|webp)$/i;

/** A presentation as a request gives it, its words cut to what a run reads; null when it has neither words nor pictures. */
export function normalizeDeck(v: unknown): LookDeck | null {
  const d = (v ?? {}) as Record<string, unknown>;
  const pictures = Array.isArray(d.pictures) ? [...new Set(d.pictures.filter((p): p is string => typeof p === 'string' && DECK_PICTURE.test(p)))].slice(0, 64) : [];
  const text = typeof d.text === 'string' ? d.text.slice(0, MAX_DECK_TEXT).trim() : '';
  if (!text && !pictures.length) return null;
  const filename = typeof d.filename === 'string' ? d.filename.replace(/["\n]/g, ' ').trim().slice(0, 120) : '';
  const topic = typeof d.topic === 'string' ? d.topic.trim().slice(0, 60) : '';
  const slides = typeof d.slides === 'number' && Number.isInteger(d.slides) && d.slides > 0 ? d.slides : 0;
  return { filename, text, ...(pictures.length && { pictures }), ...(topic && { topic }), ...(slides && { slides }) };
}

export const specOf = (raw: unknown) => normalizeSpec((raw as { spec?: unknown })?.spec) ?? undefined;

// ---- what the page asks the dev server ----

/** A run on a look: mixing it from others, reading it from a presentation, writing it for a storyboard, proposing its applications, adding one, or drawing its showcase. */
export interface LookJob {
  id: string;
  look: string;
  version: string;
  kind: 'mix' | 'deck' | 'board' | 'propose' | 'add' | 'sketch' | 'teach' | 'palettes';
  engine: string;
  model: string;
  started: number;
  phase: 'thinking' | 'writing' | 'style' | 'applications';
  /** Applications this run draws (a drawing carried on, or one added, is just the ones missing). */
  todo: string[];
  /** Applications being drawn now, drawn, and given up on. */
  drawing: string[];
  done: string[];
  failed: { scene: string; error: string }[];
}
export interface LookJobDone {
  id: string; look: string; version: string; kind: LookJob['kind']; finished: number; ok: boolean; error?: string; seconds: number; cost?: number;
  /** What a suggest run planned: not saved until the director adds it. */
  suggestion?: LookApplication;
}
export interface LookJobStatus { job: LookJob | null; last: LookJobDone | null }

export interface LookRunRequest {
  engine: string;
  model: string;
  effort?: string;
  /** Ask the model to keep its private work terse without reducing its reasoning or answer budget. */
  reasoning?: 'compact';
}

/** How many looks one mix takes. */
export const MIX_LOOKS = { min: 2, max: 3 };

const json = async <T>(r: Response): Promise<T> => {
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error ?? serverError(r));
  return body as T;
};
const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const base = (id: string) => `/api/library/looks/${encodeURIComponent(id)}`;

export const libraryApi = {
  list: () => apiFetch('/api/library/looks').then(r => json<LibraryLookSummary[]>(r)),
  get: (id: string) => apiFetch(base(id)).then(r => json<LibraryLook>(r)),
  create: (b: { name: string; notes: string; refs: string[] }) => apiFetch('/api/library/looks', post(b)).then(r => json<LibraryLook>(r)),
  /** A new look mixed from two or three others (each at the version given): made at once, its words and parts written by a run. */
  mix: (b: LookRunRequest & { looks: { look: string; version: string }[]; ask?: string }) => apiFetch('/api/library/looks', post({ ...b, mix: b.looks })).then(r => json<{ look: LibraryLook; job: LookJob }>(r)),
  /**
   * A new look read from a presentation's pictures (as the deck keeps them: storyboards/sources/…): made at once with
   * a few of them as its own, its words, parts and first applications (moments of the deck's content, `text`: its
   * slides' words) written by a run. A run that fails or is stopped takes the look back.
   */
  fromDeck: (b: LookRunRequest & { filename: string; pictures: string[]; text?: string; slides?: number }) => { const { filename, pictures, text, slides, ...run } = b; return apiFetch('/api/library/looks', post({ ...run, deck: { filename, pictures, ...(text && { text }), ...(slides && { slides }) } })).then(r => json<{ look: LibraryLook; job: LookJob }>(r)); },
  /**
   * A new look made for a storyboard from its plan (its subject, audience, scenes and colour language), steered by
   * the creator's words on colours and style (prefs): made at once, its name, words, parts and first applications
   * (moments of the storyboard's scenes) written by a run. A run that fails or is stopped takes the look back.
   */
  fromBoard: (b: LookRunRequest & { board: string; prefs?: string }) => { const { board, prefs, ...run } = b; return apiFetch('/api/library/looks', post({ ...run, board: { id: board, ...(prefs?.trim() && { prefs: prefs.trim() }) } })).then(r => json<{ look: LibraryLook; job: LookJob }>(r)); },
  rename: (id: string, name: string) => apiFetch(`${base(id)}/rename`, post({ name })).then(r => json<LibraryLook>(r)),
  remove: (id: string) => apiFetch(`${base(id)}/delete`, post({})).then(r => json<{ ok: boolean }>(r)),
  /** Change a draft version in place. */
  edit: (id: string, b: { version: string; notes?: string; refs?: string[]; applications?: LookApplication[] }) => apiFetch(`${base(id)}/edit`, post(b)).then(r => json<LibraryLook>(r)),
  /** A new draft made from a version, to change its words, pictures or applications. */
  branch: (id: string, from: string) => apiFetch(`${base(id)}/branch`, post({ from })).then(r => json<LibraryLook>(r)),
  setCurrent: (id: string, version: string) => apiFetch(`${base(id)}/current`, post({ version })).then(r => json<LibraryLook>(r)),
  removeVersion: (id: string, version: string) => apiFetch(`${base(id)}/version-delete`, post({ version })).then(r => json<LibraryLook>(r)),
  /**
   * With deck, every application is a moment of that presentation (pictures: its slides' pictures, as it keeps them);
   * with board, a moment of that storyboard's scenes.
   */
  propose: (id: string, b: LookRunRequest & { version: string; ask?: string; keep?: string[]; topics?: boolean; domain?: string; deck?: LookDeck; board?: string }) => apiFetch(`${base(id)}/propose`, post(b)).then(r => json<LookJob>(r)),
  /**
   * Plan one more application from a domain. On a draft it is added in place; on a drawn version, to the next
   * version made from it, which then draws just that one (the version it lands in is returned). With app, that
   * application is added as it is; with suggest, it is only planned, and handed back as the run's suggestion.
   */
  add: (id: string, b: LookRunRequest & { version: string; domain: string; perspective?: string; ask?: string; app?: LookApplication; suggest?: boolean }) => apiFetch(`${base(id)}/add`, post(b)).then(r => json<LookJob>(r)),
  /** Draw a draft; on a drawn version, make the next version from it with this feedback and these notes. */
  sketch: (id: string, b: LookRunRequest & { version: string; feedback?: string; notes?: Record<string, string>; rebuild?: boolean; redraw?: boolean }) => apiFetch(`${base(id)}/sketch`, post(b)).then(r => json<LookJob>(r)),
  /** Every run going now across looks, and how each look's last one ended. */
  activity: () => apiFetch('/api/library/jobs').then(r => json<ActivityStatus>(r)),
  /** Extend a drawn version's style with the look's manner, as the next version: its scenes kept as they are. */
  teach: (id: string, b: LookRunRequest & { version: string }) => apiFetch(`${base(id)}/teach`, post(b)).then(r => json<LookJob>(r)),
  /** Propose other palettes for a drawn version: kept on it, newest first. */
  palettes: (id: string, b: LookRunRequest & { version: string; ask?: string }) => apiFetch(`${base(id)}/palettes`, post(b)).then(r => json<LookJob>(r)),
  /** Keep a drawn version in a palette as the next version: its drawing recoloured, nothing drawn again. */
  keepPalette: (id: string, b: { version: string; palette: LookPalette }) => apiFetch(`${base(id)}/palette-keep`, post(b)).then(r => json<LibraryLook>(r)),
  status: (id: string) => apiFetch(`${base(id)}/status`).then(r => json<LookJobStatus>(r)),
  /**
   * Build a version's showcase in 3D (the shot-job runs it: one Blender at a time). On a version built already:
   * with a layer, an ask or notes, the next version made from it; with renderOnly, its stills and loops again.
   */
  build3d: (id: string, b: LookRunRequest & { version: string; blocking: Record<string, { at: number[]; frames: string[] }>; loops: string[]; layer?: RestyleLayer; ask?: string; notes?: Record<string, string>; renderOnly?: boolean; rebuild?: boolean; only?: string[] }) =>
    apiFetch(`${base(id)}/build3d`, post(b)).then(r => json<ShotJob & { version: string }>(r)),
  /** Make a version a storyboard's look: its words, pictures and parts, and its 3D layers for a sequence not built yet. */
  /** With the 3D features off, the storyboard takes the look's words and pictures only: no 3D layers are copied into its sequence. */
  apply: (id: string, b: { version: string; board: string }) => apiFetch(`${base(id)}/apply`, post({ ...b, ...(!show3d() && { no3d: true }) })).then(r => json<{ ok: boolean; seeded: string[] }>(r)),
  cancel: (id: string) => apiFetch(`${base(id)}/cancel`, post({})).then(r => json<{ ok: boolean }>(r)),
};
