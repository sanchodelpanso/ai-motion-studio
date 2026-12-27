import { MAX_DELIVERY_CHARS, VOICE_ENGINES, validVoice, type ElevenSettings, type VoiceEngine } from '../voice/engines.ts';
// A storyboard: the plan for a whole video, scene by scene, imported from a storyboard artifact. Each of its
// scenes can be built as a 3D shot in Blender (blender/shots/<shot>/shot.blend). The storyboard file
// (storyboards/<id>.json) holds the plan and, per scene, the production state of its shot.
import type { MeasuredTiming, VisualClock } from './voice-timing.ts';
import type { ConvertTo } from '../voice/recording.ts';
import type { Direction, SceneDirection } from './direction.ts';

/** Why the narration holds: the viewer reads, predicts, compares, watches a change, or moves to a new idea. */
export type PauseReason = 'read' | 'predict' | 'compare' | 'observe' | 'transition';
export const PAUSE_REASONS: PauseReason[] = ['read', 'predict', 'compare', 'observe', 'transition'];

/**
 * One part of a scene's narration: a spoken sentence, or a pause. Its id stays with it through edits (rewording
 * keeps it), so cues anchored to it and the voice clip spoken from it follow it: `m<n>` for parts from before
 * ids (given by position, the same on every read until saved), `p<random>` for every part since.
 */
export interface SpokenPart { id: string; say: string; speed?: number; }
export interface StoryPause {
  id: string;
  /** What happens while nothing is said. */
  pause: string;
  reason?: PauseReason;
  /** How long it holds. */
  seconds?: number;
  /** Plans from before pauses had seconds: the words it stood in for. */
  weight?: number;
}
export type NarrationItem = SpokenPart | StoryPause;

export interface StoryCamera { shot: string; angle: string; move: string; transition: string }

/** One agent run on a shot, newest first in `Shot.runs`. */
export interface ShotRun {
  at: number;
  engine: string;
  model: string;
  direction: string;
  fresh: boolean;
  ok: boolean;
  /** What the agent said it did, without its "Missing:" list. */
  summary: string;
  error?: string;
  seconds: number;
  cost?: number;
  /** What it did, one line per tool call, so a run that stopped can be continued. */
  steps?: string[];
  /** The `at` of the stopped run this one continued. */
  continues?: number;
  /** What the run built: the Blender shot. Left out on runs from before shots were built in Blender alone. */
  target?: ShotTarget;
  /** The version of the Blender shot the run left behind. */
  version?: string;
  /** The scenes a whole-video run was asked to work on (their ids); left out, every one of them. */
  shots?: string[];
  /** The edit notes a whole-video run was asked to address (their ids). */
  notes?: string[];
}

/**
 * What a run built: a Blender project the API process renders to frames, which the page plays as video. 'scene'
 * (a CS Motion scene the page rendered live) is only in the record of runs from before.
 */
export type ShotTarget = 'scene' | 'blender';
export type TakeQuality = 'draft' | 'final';

/**
 * A Blender shot rendered to frames, 0001.<ext>… plus preview.mp4, in renders/blender/<shot>/takes/<id>/. Takes
 * from before every take was kept have no id and live in renders/blender/<shot>/<quality>/.
 */
export interface BlenderTake {
  id?: string;
  /**
   * The version of the .blend it was rendered from: the shot's own (blender/shots/<shot>/versions/<version>.blend),
   * or the whole-video sequence's when `from` says so.
   */
  version?: string;
  /** Rendered from this scene's frames of the whole-video sequence (blender/sequences/<board>/sequence.blend). */
  from?: 'sequence';
  quality: TakeQuality;
  /** When it finished rendering (epoch ms), which also busts caches of its files. */
  at: number;
  fps: number;
  frames: number;
  width: number;
  height: number;
  ext: 'jpg' | 'png';
  engine: string;
  seconds: number;
  /** When the .blend it was rendered from was last saved (epoch ms): a later save makes the take stale. */
  source: number;
}

export interface BlenderShot {
  /** Every take rendered and kept, newest first. */
  takes?: BlenderTake[];
  /** The take the storyboard plays (its takeKey). Left out, or gone: the newest. */
  take?: string;
}

/** A scene's 3D shot: what it should look like, its runs, and its Blender project. */
export interface Shot {
  /** The name of the CS Motion scene it was first built as, from before shots were built in Blender alone: its files keep it (shotName). */
  scene?: string;
  /** Style references for this shot alone, as paths under scenes/ ("refs/<file>"). */
  refs?: string[];
  runs?: ShotRun[];
  /** The Blender project of this shot (blender/shots/<shot>/shot.blend) and its renders. */
  blender?: BlenderShot;
}

export interface StoryScene {
  voiceTiming?: MeasuredTiming;
  visualClocks?: VisualClock[];
  /** Only in a dub as it plays (src/storyboard/dub.ts): how its scene, slowed for longer speech, samples the board's. Never saved. */
  dubClock?: DubClock;
  id: string;
  title: string;
  short: string;
  /** Seconds from the start of the video. */
  start: number;
  end: number;
  category: string;
  chapter: string;
  hero?: boolean;
  new?: boolean;
  camera: StoryCamera;
  narration: NarrationItem[];
  visuals: string[];
  motion: string[];
  onScreen: string[];
  composition: string;
  /** What the scene does for the argument. */
  purpose?: string;
  /** What the viewer must already know: from the brief, an earlier video or an earlier scene. */
  assumes?: string[];
  /** What the viewer knows after it. */
  establishes?: string[];
  /** How it leads into the next scene; for the last, how the video closes. */
  link?: string;
  /**
   * What any picture of the scene must keep true for the explanation to work (counts, order, values, the words that
   * must read, an analogy it relies on). The mock is one plain picture of it; a look is free to stage everything else.
   */
  keep?: string[];
  /** Where the eye should land, as fractions of the frame. Plans since planning v5 leave it to the visual direction. */
  focus?: [number, number];
  /** The moment the scene's card shows, as a fraction of the scene. */
  thumb: number;
  /** What happens when, in seconds into the scene: the beats, the sound cues and the type on screen. */
  beats?: Cue[];
  sfx?: Cue[];
  type?: Cue[];
  shot?: Shot;
  /**
   * The draft of the scene's motion graph (MG-20), on a board planned as one (doc.plan "graph"): the things on screen
   * and when each changes, landing on the narration's words. The planner writes it; the sequence agent completes it
   * into a take (positions, camera, lengths, the component contracts). Until a take plays, the scene plays its draft as
   * placeholders (src/mg/draft.ts).
   */
  draft?: SceneDraft;
}

/** A thing on screen in a scene's draft: a node of a type the video names once (its entities), or of the kit. */
export interface DraftNode {
  id: string;
  /** An entity id of the board (a kind of thing the video shows), or a kit type: text, media, tag, flow, focus, group. */
  type: string;
  /** What this one is here, in a sentence: its state, the words it shows. Never where it sits or how it is drawn. */
  about: string;
  params?: Record<string, string | number | boolean>;
  /**
   * A set piece: one thing that owns a whole change from its first state to its last (letters gathering into a shape,
   * a grid opening out into a map), drawn as one continuous picture rather than two things swapped.
   */
  set?: boolean;
}
/** What happens to a node, and the word it lands on: the scene's narration with its tags (src/storyboard/graph-plan.ts). */
export interface DraftClip {
  target: string;
  verb: 'enter' | 'exit' | 'drive';
  /** For drive: the channel ("open", "lit"), and the value it goes to (1 when left out). */
  channel?: string;
  to?: number;
  /** The narration part it lands in (a sentence or a pause), and the word it lands on there, counted on spaces from 0. */
  part: string;
  word: number;
  /** As the word ends: a tag after a sentence's last word. */
  end?: true;
}
export interface SceneDraft {
  nodes: DraftNode[];
  clips: DraftClip[];
  /** A world in 3D (MG-19), on a board whose approach mixes 2D and 3D, or is all 3D. */
  dim?: '3d';
}

/** [seconds into the scene, what happens then, and the narration part it lands with]. */
export type Cue = [number, string, CueAnchor?];

/**
 * The narration part a beat or type cue lands with: as the part starts or as it ends, and the entity the eye goes
 * to. Its time follows the part. `inferred`: worked out from the cue's time on a board from before anchors, not
 * yet confirmed, so it does not move the cue.
 */
export interface CueAnchor { part: string; at?: 'start' | 'end'; attend?: string; inferred?: true }

/** A thing the explanation talks about, and the states it relies on (unchecked → checked). */
export interface Entity { id: string; name: string; means: string; states?: string[] }

/** What the video is produced in: Canvas 2D (isometric and pseudo-3D drawn in 2D included) or Blender 3D. */
export type ProductionTarget = 'canvas' | 'blender';

export interface StoryChapter { id: string; name: string; title: string }

/**
 * A chapter's own accent inside the video's look: its scenes keep the look's line, type and ground, and add what the
 * theme names (Claude's chapter in its orange, with Claude as the orange mascot). Every run that draws, fixes or
 * connects one of its scenes is given it, and it wins over the look's palette there.
 */
export interface ChapterTheme {
  /** What the chapter's scenes show their own way: "Claude is the orange mascot; Anthropic's cards and pills are orange". */
  brief: string;
  /** Its colours, written into its scenes as they are, each with what it is for. */
  colours: { hex: string; means: string }[];
}

export const MAX_THEME_CHARS = 600;
export const MAX_THEME_COLOURS = 4;

/** What is wrong with a chapter theme, or null. */
export function themeProblem(t: unknown): string | null {
  const v = t as Partial<ChapterTheme> | null;
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'A chapter theme is {brief, colours}.';
  if (typeof v.brief !== 'string' || !v.brief.trim() || v.brief.length > MAX_THEME_CHARS) return `A theme's brief is 1 to ${MAX_THEME_CHARS} characters.`;
  if (!Array.isArray(v.colours) || v.colours.length > MAX_THEME_COLOURS
    || !v.colours.every(c => c && typeof c.hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.hex) && typeof c.means === 'string' && c.means.trim() && c.means.length <= 120))
    return `A theme's colours are at most ${MAX_THEME_COLOURS} {hex: "#rrggbb", means}, each meaning up to 120 characters.`;
  return null;
}

/** The theme of the chapter a scene is in, with that chapter. */
export function themeOf(doc: Pick<StoryboardDoc, 'scenes' | 'chapters' | 'themes'>, sceneId: string): { chapter: StoryChapter; theme: ChapterTheme } | undefined {
  const id = doc.scenes.find(s => s.id === sceneId)?.chapter, theme = id ? doc.themes?.[id] : undefined, chapter = doc.chapters.find(c => c.id === id);
  return theme && chapter ? { chapter, theme } : undefined;
}

/** At most this many reference pictures go with a plan. */
export const MAX_PLAN_REFS = 8;

/**
 * A reference picture attached on New storyboard (scenes/refs/…), with what the creator says it shows. The planner
 * looks at it to name the things in it, their real sizes against each other and where they stand.
 */
export interface PlanRef { src: string; note?: string }

export interface StoryboardDoc {
  version: 1;
  /** Also the prefix of its shots' scene files. */
  id: string;
  title: string;
  kicker?: string;
  lede?: string;
  /** Where the storyboard came from, such as the artifact it was imported from. */
  source?: string;
  /** The 2D animatic that draws its scenes (src/storyboard/sketches). Without one, scenes draw as text cards. */
  sketch?: string;
  /** A 2D animatic a model wrote for it, which draws the scenes it has in place of `sketch`. */
  animatic?: Animatic;
  duration: number;
  /** Where the playhead starts. */
  start?: number;
  legend: { color: string; label: string; ghost?: boolean }[];
  categories: Record<string, { label: string; color: string }>;
  chapters: StoryChapter[];
  scenes: StoryScene[];
  production?: { heroShots?: { title: string; text: string }[]; continuity?: string[]; openQuestions?: string[] };
  /** The things the explanation talks about: what the visual direction decides how to depict. */
  entities?: Entity[];
  /** What it will be produced in, when decided. */
  target?: ProductionTarget;
  /** The look every shot shares: art direction in words, and style references. */
  look?: StoryLook;
  /** The voice-over: its script and how it is spoken. The audio itself is in renders/voice/<id>/. */
  voice?: VoiceSettings;
  /** The whole video built as one Blender project, every scene a shot on one timeline. */
  sequence?: BlenderSequence;
  /** Tries of the art direction as still frames, newest first. */
  lookTests?: LookTest[];
  /** Art directions a model wrote for this video, to test and apply, newest first. */
  lookVariants?: LookVariant[];
  /** What it was planned from on New storyboard: the topic, the sources, the length and the notes to the planner. */
  brief?: ExplanationBrief;
  /** What the video goes up to YouTube with, written into the board so the YouTube tab and its tags open on it. */
  youtube?: YoutubeDraft;
  /**
   * Planned as a motion graph (MG-20): each scene's narration with tags and the draft of its graph, no prose about the
   * picture. Boards from before have no such mark and keep their fields as they are.
   */
  plan?: 'graph';
  /** How the video is shown: an approach of the library (library/approaches/<id>), read by the planner and both agents. */
  approach?: string;
  /**
   * What the board makes: a video when left out; "lesson", an interactive lesson (showcases/PLAN.md), its scenes the
   * steps, its stage one take spanning them, and lesson.json in its folder saying what the learner does (src/lesson).
   */
  kind?: 'lesson';
  /**
   * A video drawn as an HTML stage (showcases/videos/<video>/stage): a 1920 × 1080 page whose window.__stage.seek(t)
   * draws the video at t seconds once window.__stage.ready has settled. The board's frame shows it on the video's
   * clock for the scenes it draws; its takes are builds of the same stage, the first playing unless another is picked.
   * The video export draws the take picked there, photographed frame by frame by the API (tools/stage-frames.ts); a
   * Short does not.
   */
  stage?: { scenes: string[]; takes: { id: string; label: string; src: string }[] };
  /**
   * The frame in frame px, [width, height]: [1600, 900] (16:9) when left out, [900, 1600] for a vertical video (9:16:
   * reels, shorts). Its scenes are drawn, looked at and exported in it (frameOf).
   */
  frame?: [number, number];
  /**
   * Frames a second the video is made at (FPS_CHOICES): the timeline's frame grid and frame steps, and the rate an
   * export starts on. 24 when left out (fpsOf).
   */
  fps?: number;
  /** The creator's reference pictures the plan was written from: the things' looks, sizes and placement. */
  planRefs?: PlanRef[];
  /** The planning prompt and the guidance the plan was written with. */
  guidance?: GuidanceStamp;
  /** The plan's review: findings, the newest revision of the plan, and whether it is accepted. */
  review?: BoardReview;
  /** What the sketch mock in `animatic` was compiled from, scene by scene. */
  mockPlan?: StoryMockPlan;
  /** Looks tried in 2D on this video's own scenes, newest first: each a style and scenes drawn in it from the mock. */
  looks2d?: Look2D[];
  /** The one of them the video is produced in (a Look2D id): the 2D in its look, scene by scene. */
  look2d?: string;
  /**
   * Scenes produced in another of the 2D looks than look2d, by scene id: each is drawn, connected, played and
   * exported in its own look (sceneLookOf), and a cut between two looks is connected as a move from one into the other.
   */
  sceneLooks?: Record<string, string>;
  /** Chapters with an accent of their own inside the look, by chapter id. */
  themes?: Record<string, ChapterTheme>;
  /** The library look picked on New storyboard (MAX_LOOK_PICKS); storyboards from before kept up to STORED_LOOK_PICKS. */
  lookPicks?: LookPick[];
  /** Thumbnails drawn from a prompt in one of the 2D looks, newest first; only the creator deletes one. */
  thumbnails?: Thumbnail[];
  /** The sketch as still pictures in its look, one per beat, placed by the chat (set_stills; tools/stills-store.ts). */
  stills?: StoryStills;
  /** Sets of stills saved to go back to, newest first (src/storyboard/stills-versions.ts). */
  stillsVersions?: StillsVersion[];
  /** The real-world pictures the video shows (logos, photos), proposed from the script and found by a model (src/storyboard/assets.ts). */
  assets?: StoryAsset[];
  /** The folders the creator sorts assets into, in their order; kept even while empty. */
  assetFolders?: string[];
  /** The creator's edits to the cut, made in the Editor: intents only, resolved into a Program (src/editor/program.ts). */
  edit?: StoryEdit;
  /** Other ways to tell stretches of the video, played one at a time in their place (src/storyboard/versions.ts). */
  versions?: VersionSet[];
  /** The narration in other languages, each spoken by a voice of its own over the same pictures (src/storyboard/dub.ts). */
  dubs?: Dub[];
}

/** Who wrote a version: the plan as it stood, a model from the creator's direction, or the opening or closing specialist. */
export type VersionAuthor = 'plan' | 'versions' | 'opening' | 'closing';

/** One way to tell a stretch of the video. */
export interface SceneVersion {
  id: string;
  /** What the creator calls it: "As planned", "One ancestor". */
  label: string;
  /** What it tries, in a sentence: the direction it was written from. */
  note?: string;
  author: VersionAuthor;
  /**
   * Its scenes, in order. The version playing has its scenes in the board's, where they are edited, voiced and
   * drawn; here they are as they were when another version last took their place.
   */
  scenes: StoryScene[];
  at: number;
  guidance?: GuidanceStamp;
}

/**
 * Versions of one stretch of the video, side by side. One plays, its scenes in the board's in their place in the
 * whole video; the others wait here under scene ids of their own, so each keeps its voice, sketch and drawings for
 * when it plays again. The creator plays each in turn, then keeps one.
 */
export interface VersionSet {
  id: string;
  /** What the stretch is: "Opening", "Scenes 12–14". */
  title: string;
  /** The version playing now. */
  active: string;
  versions: SceneVersion[];
  at: number;
}

/** A still 1600 × 900 frame drawn in a 2D look: the look's style as it was, and the frame's draw code on it. */
export interface Thumbnail {
  id: string;
  prompt: string;
  /** The Look2D it was drawn in, and its name then (the look may change or be deleted since). */
  look: string;
  lookName: string;
  style: string;
  code: string;
  at: number;
  engine: string;
  model: string;
  cost?: number;
}

/** What an asset is: a company's or product's logo, a photo of a real person, place or thing, a simple icon, a screenshot. */
export const ASSET_KINDS = ['logo', 'photo', 'icon', 'screenshot', 'illustration', 'other'] as const;
export type AssetKind = typeof ASSET_KINDS[number];
/** The file an asset should end as: a vector, a picture with a transparent background, or a photo. */
export const ASSET_FORMATS = ['svg', 'png', 'jpg'] as const;
export type AssetFormat = typeof ASSET_FORMATS[number];
export const ASSET_STATUSES = ['proposed', 'accepted', 'rejected'] as const;
export type AssetStatus = typeof ASSET_STATUSES[number];
/**
 * Where a picture came from: Simple Icons' brand marks, Wikipedia's page images, Wikimedia Commons, Openverse, the web,
 * or the image model on this Mac (generated: never a real person, logo or product, which are always found).
 */
export const ASSET_SOURCES = ['simpleicons', 'wikipedia', 'commons', 'openverse', 'web', 'generated'] as const;
export type AssetSource = typeof ASSET_SOURCES[number];
export const ASSET_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
/** A folder the creator sorts assets into: a name of its own, shown as it is typed. */
export const MAX_ASSET_FOLDER_CHARS = 40;
export const MAX_ASSET_FOLDERS = 100;
export const isAssetFolder = (f: unknown): f is string => typeof f === 'string' && f.trim() === f && f.length > 0 && f.length <= MAX_ASSET_FOLDER_CHARS && !/[\u0000-\u001f]/.test(f);
/** An asset's file, relative to the project's data: kept with the storyboard's own pictures. */
export const ASSET_SRC = /^scenes\/assets\/[a-z0-9][a-z0-9_-]{0,47}\/[a-z0-9][a-z0-9.-]{0,80}\.(svg|png|jpg|webp)$/;

/** A picture found for an asset, not kept yet. */
export interface AssetCandidate {
  id: string;
  source: AssetSource;
  /** The file it would keep: an SVG as it is, a picture at most about 1600 px across. */
  url: string;
  /** A small raster of it (about 400 px) for the page and the model to look at; an SVG without one is read as markup. */
  preview?: string;
  title: string;
  /** Where it is described: its author and licence. */
  page?: string;
  license?: string;
  author?: string;
  mime?: string;
  width?: number;
  height?: number;
  /** A one-colour mark's brand colour (Simple Icons), filled in when it is kept. */
  color?: string;
}

/** How a file came to be: found and chosen by a model, chosen by the creator, uploaded, cut out of its background, redrawn as a vector, or generated on this Mac. */
export type AssetHow = 'found' | 'picked' | 'upload' | 'transparent' | 'vector' | 'generated';

/**
 * What a generated picture is (tools/imagegen.ts): each kind its prompt's frame, size and whether it is cut out of its
 * ground. paper: a blank sheet, card or scrap (aged, stained, torn); map: an old map sheet; blueprint: a technical
 * drawing on its sheet; photo: a generic archival photograph (never of a real person); object: one generic thing, cut
 * out; texture: a surface filling the frame.
 */
export const GEN_KINDS = ['paper', 'map', 'blueprint', 'photo', 'object', 'texture'] as const;
export type GenKind = typeof GEN_KINDS[number];
/** How an asset's pictures were generated, to generate it again or more like it. */
export interface AssetGen {
  kind: GenKind;
  /** What it shows, as asked; the kind's frame is added to it. */
  prompt: string;
  size: [number, number];
  cut: boolean;
  /** The seeds of the last candidates, in order. */
  seeds: number[];
  model: string;
  at: number;
}

/** One plane of a sliced photo: its file, and how near it is (0 the back, 1 the front). */
export interface AssetPlane { src: string; depth: number }

/** How a clip's frames sit in its sheet. */
export interface AssetClip { frames: number; cols: number; fps: number }

/** A file of an asset, in the project. */
export interface AssetFile {
  src: string;
  mime: 'image/svg+xml' | 'image/png' | 'image/jpeg' | 'image/webp';
  /** The picture's size; a clip's is one frame's. */
  width: number;
  height: number;
  /** A stretch of a recording: the file is a sheet of its frames in order, cols across, fps of them a second; pic()'s o.at picks one. */
  clip?: AssetClip;
  bytes: number;
  how: AssetHow;
  at: number;
  /** A PNG or WebP that can be see-through (an alpha channel or a transparent colour); an SVG always is. */
  transparent?: boolean;
  /**
   * The photo sliced into flat planes (tools/motion/photo_planes.py), back to front, each a PNG its size: the back one
   * whole, the others see-through around what they hold. pic() slides them apart as the picture moves on screen.
   */
  planes?: AssetPlane[];
  /** Where the picture came from, for the credits: the source, its title, page, licence and author. */
  credit?: Pick<AssetCandidate, 'source' | 'title' | 'page' | 'license' | 'author'>;
  /** What the model said about it: why it chose this one, what it redrew. */
  note?: string;
  engine?: string;
  model?: string;
  cost?: number;
}

/**
 * A real-world picture the video shows and its look does not draw: proposed from the script by a model (or added by
 * the creator), accepted or rejected by the creator, then found among free sources and kept in the project.
 */
export interface StoryAsset {
  id: string;
  name: string;
  kind: AssetKind;
  /** Exactly what it must show: "OpenAI's current logo, the knot mark beside the wordmark". */
  description: string;
  /** The scenes it is meant for, by id. */
  scenes: string[];
  format: AssetFormat;
  /** What to search for. */
  query: string;
  /** The company, product, person or place it is of, as its Wikipedia article is called. */
  subject?: string;
  /** The subject's own website, where its press kit or brand page is. */
  website?: string;
  /** Why the video needs it. */
  why?: string;
  status: AssetStatus;
  by: 'model' | 'creator';
  at: number;
  /** Pictures the last search found, and when it ran. */
  candidates?: AssetCandidate[];
  searched?: number;
  /** The file the video uses, and the ones it replaced (newest first). */
  file?: AssetFile;
  earlier?: AssetFile[];
  /** What the last search or redraw said when it kept nothing: why nothing fit, what failed. */
  note?: string;
  /** The creator's folder it is sorted into (one of the board's assetFolders); none: unsorted. Only for finding it. */
  folder?: string;
  /** A generated asset: how its pictures were made. */
  gen?: AssetGen;
}

/** A library look (and the version shown when it was picked) to try this video in. */
export interface LookPick { look: string; version: string; name: string }
/** One look per video: to use more than one, they are mixed into a new look in the library first. */
export const MAX_LOOK_PICKS = 1;
/** What a storyboard may keep: picked before one look per video, up to three. */
const STORED_LOOK_PICKS = 3;

/**
 * A look in 2D motion graphics on this video: a style written in the look (as the look library draws its
 * showcase) and scenes redrawn in it from the mock, keeping its blocking. A try draws a few scenes; the one the
 * video is produced in gets them all, and its scenes can be connected so cuts read as one video.
 */
export interface Look2D {
  id: string;
  /** What it is called: the library look's name, or "Art direction". */
  name: string;
  /** The library look and version it was drawn from, when it was. */
  library?: { look: string; version: string };
  /** The look as it was drawn: its words, pictures and parts. */
  notes: string;
  refs: string[];
  spec?: LookSpec;
  /**
   * How the scenes are drawn from the mock: staged anew in the look (its own depictions, camera and composition,
   * keeping the beats and each scene's keep), or in the mock's own layout. Left out: in the mock's layout.
   */
  staging?: Staging;
  /**
   * Each scene is drawn from the board's stills (with the mock's layout staging): their composition, things and
   * labels are kept, drawn in this look. Stills in another look give only their structure, never their colours.
   */
  fromStills?: boolean;
  /**
   * How the video is shown in this look, written by the visual director from the explanation (never the mock):
   * what each thing is depicted as, and each scene's view, camera, staging and boundaries. Free staging reads it.
   */
  direction?: Direction;
  /** JavaScript: P, LOOK, background, overlay and the helpers, in the look. The mock's scenes run on it too. */
  style: string;
  /** Styles it had before a thing was drawn anew in it, newest first: what each changed, to put one back. */
  earlierStyles?: { style: string; at: number; thing: string; change: string }[];
  /**
   * The things (entity ids) the style has helpers for, when it was written for only some: a try's are its scenes'
   * things, and drawing more scenes adds the rest on top. Left out: the style has every thing it needs.
   */
  made?: string[];
  /**
   * Drawn as scene graphs (src/sg/) instead of canvas code: the board's own copy of the library look's graph theme,
   * and the objects made for this video. Its scenes' code is each a SceneDoc as JSON; style is empty.
   */
  graph?: GraphLook;
  scenes: Record<string, Look2DScene>;
  /**
   * Code several of its scenes draw with (a world, a map, a thing that comes back), by id: kept once here, and copied
   * into each scene that runs on it between marker lines (src/storyboard/shared-code.ts), so changing it changes them all.
   */
  shared?: Record<string, Look2DShared>;
  /**
   * Scenes cleared from the look to be drawn from scratch, with the drawing each had (and every one before it): they
   * count as left to draw; drawn again, it joins their earlier drawings; until then it can be put back.
   */
  cleared?: Record<string, Look2DScene>;
  /** Library objects (src/storyboard/canvas-objects.ts) copied into the end of its style, by name. */
  objects?: string[];
  /**
   * Scenes that depict things their own way (a staging picked from an exploration): the style's helpers are not
   * required of them, so a redraw does not pull them back to the video's depictions.
   */
  freeScenes?: string[];
  /** Combined from other 2D looks of the board, one per role (src/storyboard/look-compose.ts): which played which, and when. */
  composed?: { roles: Record<'ground' | 'things' | 'type' | 'motion', string>; at: number };
  at: number;
  engine: string;
  model: string;
  /** What the runs on it reported, in USD: estimates at API prices. And the tokens they used. */
  cost?: number;
  usage?: import('../agents/spend.ts').Spend;
  /** Scenes the last run could not draw, and why. */
  failed?: { scene: string; error: string }[];
}

export type Staging = 'free' | 'keep';

/** A 2D look drawn as scene graphs on a board: everything it draws with, kept on the board. */
export interface GraphLook {
  /** The global graph theme it was copied from (library/sg/looks/<from>/theme.json), and when. */
  from: string;
  at: number;
  theme: import('../sg/types.ts').Theme;
  kit: import('../sg/types.ts').Kit;
  /** Prefabs and materials made for this video's scenes. */
  objects: Record<string, import('../sg/types.ts').Prefab>;
  materials?: Record<string, import('../sg/types.ts').Material>;
  /** Objects moved to the global look, and when. */
  promoted?: Record<string, number>;
}

export interface Look2DScene {
  /** draw(c, s, d) in the look's style. */
  code: string;
  /** The scene content it was drawn for (contentHash): a scene edited since is out of date in the look. */
  hash: string;
  at: number;
  /** Its opening was made to carry on from the scene before it. */
  connected?: boolean;
  /** The scene as it was drawn for (contentParts), to show what changed since, field by field. Drawings before it have only the hash. */
  drawnFor?: Record<string, unknown>;
  /** Every drawing it had before this one, newest first: a run on it keeps the one it replaces. */
  earlier?: Look2DEarlier[];
  /** Boards from before every drawing was kept: the one before the last run (earlier replaces it on the next run). */
  previous?: string;
  /** The run that drew it: a run that draws a scene and then connects it leaves two drawings. Older drawings have none. */
  run?: string;
  /** The staging it was drawn from, once the scene was staged anew and before it is drawn again: put back with it. */
  shot?: SceneDirection;
}

/** Code a look's scenes share. */
export interface Look2DShared {
  /** What it draws, in a line: its copies open with it. */
  about: string;
  code: string;
  at: number;
  /** Its code before each change, newest first, with what the change did. */
  earlier?: { code: string; at: number; change?: string }[];
}

/** A scene's drawing in a look from before a later run, kept to put back. */
export interface Look2DEarlier {
  code: string; at: number; hash?: string; run?: string;
  /** The staging it was drawn from, where the scene has been staged anew since: putting it back puts that back too. */
  shot?: SceneDirection;
}

/** A scene's earlier drawings in a look, newest first. */
export const earlierDrawings = (s: Look2DScene): Look2DEarlier[] => s.earlier ?? (s.previous ? [{ code: s.previous, at: 0 }] : []);

/**
 * Which earlier drawing undoes the run that drew this one: the newest a different run drew (a drawing from before
 * runs were recorded counts as its own). -1 when the scene had no drawing before that run.
 */
export const beforeItsRun = (s: Look2DScene): number => earlierDrawings(s).findIndex(e => !s.run || e.run !== s.run);

/** Who a video is for: a profile from library/learning/audiences, adjusted for the video. */
export interface Audience {
  /** The profile it started from. */
  profile?: string;
  name: string;
  /** What a viewer can be assumed to know. */
  knows: string[];
  /** What is usually new to them, and so introduced before anything relies on it. */
  newTo: string[];
  /** About them, one point to a line. */
  notes?: string;
}

export interface AudienceProfile extends Omit<Audience, 'profile'> { id: string }

/** A fact the plan must agree with: checked by the creator, or supplied and taken as given. */
export interface BriefFact { statement: string; source?: string; status: 'checked' | 'supplied' }

export type HookMode = 'auto' | 'supplied' | 'none';
/** The most other openings a brief asks to be written as versions of the plan's opening. */
export const MAX_HOOK_ALTERNATIVES = 2;

export interface PresentationSlide {
  number: number;
  title: string;
  bullets: string[];
  notes?: string;
  text: string;
  /** The slide's pictures, kept with the storyboard's sources (storyboards/sources/<board>/…) and sized for a model, in the order the slide draws them. */
  pictures?: string[];
  /** The pictures' alt text, where the deck gives it. */
  pictureAlts?: string[];
}

export interface PresentationAttachment {
  /** A Markdown document attached in a deck's place (src/storyboard/markdown-source.ts); a .pptx deck when left out. */
  kind?: 'markdown';
  filename: string;
  slideCount: number;
  slides: PresentationSlide[];
  summaryText: string;
  /**
   * Kept whole beside the board (storyboards/sources/<board>/source.json, MG-20): this copy keeps each slide's title and
   * pictures, and the jobs that read the text load it from there (tools/board-sources.ts fullSource).
   */
  stored?: string;
}

/** What a video is to explain and to whom: the New storyboard form, kept on the board planned from it. */
export interface ExplanationBrief {
  topic: string;
  /** Who it is for, on briefs from before MG-20; a brief since says so in a note, when it matters. */
  audience?: Audience;
  /** What the planner must say, must not say or must correct, one point to a line (MG-20: the brief's one list). */
  notes?: string[];
  /** Earlier storyboards (ids) whose objectives this video can take as known. */
  buildsOn?: string[];
  /** What the viewer can explain afterwards, one point to a line. Left out, the plan chooses one and says so. */
  objective?: string;
  /** Mistaken ideas the plan must correct; each needs a review finding before the plan is accepted. */
  misconceptions?: string[];
  facts?: BriefFact[];
  /** Topics the plan must not cover. */
  leaveOut?: string[];
  /**
   * How it opens: the planner's choice, none, or the creator's own lines. `alternatives`: other openings the creator
   * picked to try too, written after the plan as versions of its opening (src/storyboard/versions.ts).
   */
  hook?: { mode: HookMode; text?: string; alternatives?: string[] };
  minutes: number;
  language?: string;
  /**
   * Check what can change on the web while planning and reviewing (on Claude): the planner, the versions, the
   * regenerated plan and the educator search and read sources rather than rely on what they remember.
   */
  research?: boolean;
  /** PowerPoint presentation outline attached to guide the video plan. */
  presentation?: PresentationAttachment;
  /** A question the viewer should be able to answer afterwards. Never sent to the planner; shown at review. */
  check?: { question: string; reasoning?: string };
  /**
   * The narration, word for word, when the creator has written it (at most MAX_SCRIPT_CHARS, as a voice script is). The planner keeps every
   * sentence as written and adds what is its: the scenes, the kinds of thing, the nodes and the tags on the words.
   * [pause n] tags in it are kept. The video is then as long as the script, and the length asked for is not a limit.
   */
  script?: string;
}

/** What a plan was written with, to tell plans made with different guidance apart. */
export interface GuidanceStamp {
  /** The planning prompt's version (PLANNING_VERSION in generate.ts). */
  prompt: number;
  /** A short hash of the prompt, the active evidence cards and the planning skill. */
  hash: string;
  /** The active evidence cards, as id@version. */
  cards: string[];
  engine: string;
  model: string;
  effort?: string;
  at: number;
  /** What the CLI reported, in USD: an estimate at API prices, not money spent on a subscription. */
  cost?: number;
}

/** The exact source of a rewrite proposal; kept even if the creator edits the proposal before saving. */
export interface RewriteOrigin {
  board: string;
  scene: string;
  revision: number;
  note: string;
  guidance: GuidanceStamp;
}

export type FindingKind = 'factual' | 'misconception' | 'note';
export const FINDING_KINDS: FindingKind[] = ['factual', 'misconception', 'note'];

export type CommentSection = 'scene' | 'role' | 'narration' | 'visuals' | 'onScreen' | 'keep';
/** What each part of a scene a comment can be about is called. */
export const COMMENT_SECTION_LABELS: Record<CommentSection, string> = {
  scene: 'Scene', role: 'Role in the explanation', narration: 'Narration', visuals: 'What viewers see', onScreen: 'On-screen text', keep: 'Must preserve',
};
/** A line of a scene's visuals, with the seconds into the scene it starts with when it has them ("3.5 s A logo appears"). */
export function visualLine(value: string): { at?: number; text: string } {
  const match = /^\s*(\d+(?:\.\d+)?)\s*s?\s+(.+)$/.exec(value);
  return match ? { at: Number(match[1]), text: match[2] } : { text: value };
}
export interface FindingAnchor {
  section: CommentSection;
  /** The item in a list section. Narration without an item anchors to the whole passage. */
  item?: number;
  /** The text the creator selected or commented on, kept even when the scene later changes. */
  quote?: string;
  /** A comment on the picture: the seconds into the scene it was paused at, and the part of the frame marked. */
  at?: number;
  area?: FrameArea;
}
/** A part of the frame, as fractions of its width and height from the top left; no size is a spot. */
export interface FrameArea { x: number; y: number; w: number; h: number }
export const isFrameArea = (a: unknown): a is FrameArea => {
  const v = a as FrameArea, unit = (n: unknown) => typeof n === 'number' && n >= 0 && n <= 1;
  return !!v && typeof v === 'object' && unit(v.x) && unit(v.y) && unit(v.w) && unit(v.h) && v.x + v.w <= 1.0001 && v.y + v.h <= 1.0001;
};
/** A marked part of the frame in words, for whoever reads the comment without the picture. */
export function frameAreaWords(a: FrameArea): string {
  const p = (n: number) => Math.round(n * 100);
  return a.w || a.h
    ? `the marked area ${p(a.x)}–${p(a.x + a.w)}% from the left, ${p(a.y)}–${p(a.y + a.h)}% from the top`
    : `the spot ${p(a.x)}% from the left, ${p(a.y)}% from the top`;
}
/** A reply; `by` and `invite` name a guest who wrote it through an invite link (the creator's own have neither). */
export interface FindingReply { id: string; text: string; at: number; by?: string; invite?: string }
/** The sentence to shorten (a narration part of the comment's scene) and the seconds it should run when spoken. */
export interface ShortenAsk { part: string; seconds: number }
/** The sentence a comment from the Editor is about (a narration part of the comment's scene): the agent rewords it by the comment. */
export interface RewordAsk { part: string }

/** Something the creator noticed reviewing the plan. An open factual finding blocks acceptance. */
export interface Finding {
  id: string;
  kind: FindingKind;
  text: string;
  /** A misconception finding: which of the brief's misconceptions (its index), and whether the plan addresses it. */
  misconception?: number;
  addressed?: boolean;
  /** The scenes it is about (ids). */
  scenes?: string[];
  /** A document-style comment anchored to part of a scene. */
  anchor?: FindingAnchor;
  /** A sentence dragged shorter in the Editor: the agent rewrites it to run this long spoken (tools/shorten.ts). */
  shorten?: ShortenAsk;
  /** A comment on one sentence in the Editor ("Nvidia is said too often"): the agent rewords that sentence by it, its
   *  words only (tools/shorten.ts runs both kinds together). */
  reword?: RewordAsk;
  replies?: FindingReply[];
  at: number;
  /** A comment a guest wrote through an invite link: the name they gave, and the invite's id. */
  by?: string;
  invite?: string;
  /** Settled: by the revision that fixed it, or with why no change was needed. */
  resolved?: { at: number; revision?: number; why?: string };
}

export interface BoardReview {
  /** The newest entry of the plan's revision log (storyboards/revisions/<id>.json); 0 is the plan as written. */
  revision: number;
  findings: Finding[];
  /** Accepted at this revision; an edit since makes it stale. */
  accepted?: { at: number; revision: number };
}

/** One change to a board's plan, as its revision log keeps it. */
export interface Revision {
  n: number;
  /** The revision it was made on; none for the first. */
  parent: number | null;
  at: number;
  /** The plan as the model wrote it, an edit by hand, a scene a model rewrote from a note, or a newer cut imported. */
  author: 'plan' | 'creator' | 'rewrite' | 'import' | 'review' | 'timing';
  /** Why: the creator's reason, or the note a rewrite was asked with. */
  note?: string;
  scenes: string[];
  /** What changed, field by field. */
  changes: SceneChange[];
  /** The first entry only: the scenes as written. */
  plan?: StoryScene[];
  guidance?: GuidanceStamp;
  rewrite?: RewriteOrigin;
}

export interface SceneChange { scene: string; field: string; before: unknown; after: unknown }

export interface RevisionLog { board: string; revisions: Revision[] }

/** A scene's sketch: the plan it was compiled from, and the scene content it was drawn for (contentHash). */
/** A legacy sketch mock's plan (the Sketch tab's, removed in MG-20): kept as it was saved, never written again. */
export interface MockScene { objects: unknown[]; steps: unknown[] }
export interface MockPlanEntry {
  plan: MockScene;
  hash: string;
  at: number;
  /** Fixed by hand: drawn again by a model only once the scene itself changes. */
  hand?: boolean;
  /** Things that still overlap without being meant to, after the plan was sent back once (layoutProblems). */
  issues?: string[];
  /** What the check put right without asking: a label set smaller, a thing moved back onto the frame, a move dropped. */
  fixed?: string[];
}

/** A scene the model gave up on: its last plan, if it sent one, and what was wrong, for the creator to fix by hand. */
export interface MockDraft {
  plan?: unknown;
  errors: string[];
  /** The scene content it was planned for (contentHash). */
  hash: string;
  at: number;
  engine: string;
  model: string;
}

export interface StoryMockPlan {
  engine: string;
  model: string;
  effort?: string;
  at: number;
  scenes: Record<string, MockPlanEntry>;
  /** Scenes that could not be sketched, by id, until they are sketched or fixed by hand. */
  drafts?: Record<string, MockDraft>;
  /** Human corrections survive subsequent model sketches. Stored atomically with the corrected plan. */
  corrections?: { scene: string; revision: number; at: number; before: MockScene; after: MockScene }[];
}

/**
 * 2D motion graphics a model wrote for the storyboard, as canvas code (src/storyboard/animatic.ts has the kit it
 * is written against). It plays in the 2D view, and 3D shots are built from its frames.
 */
export interface Animatic {
  /** JavaScript: the palette P, background(c, s) and the helpers every scene shares. */
  style: string;
  /** Per scene id, JavaScript defining that scene's draw(c, s, d). A scene without one draws as before. */
  scenes: Record<string, string>;
  /**
   * The plain schematic mock every storyboard starts with (left out: one from before there was a choice), or the
   * video produced in its art direction.
   */
  kind?: 'mock' | 'look';
  /** Sketched: every scene compiled from its mock plan (`mockPlan`), not written as code. */
  compiled?: boolean;
  /** Drawn in a scene graph look: its scenes that are graphs (JSON) draw with this; the rest run on `style`. */
  graph?: GraphLook;
  /** Drawn as the video plays it (drawnInLook with video): only there does a scene whose motion graph take is chosen play from its graph. */
  video?: boolean;
  /** Scenes drawn in a look of their own (sceneLooks), by scene id: their code is in `scenes`, and runs on this style. */
  styles?: Record<string, { look: string; style: string }>;
  /** The art direction it was drawn in (lookStamp), to tell when that has changed since; empty for the mock. */
  look?: string;
  /** What the last run on it was asked to change. */
  direction?: string;
  at: number;
  engine: string;
  model: string;
  /** The animatic as it was before the last run, to go back to. */
  previous?: Omit<Animatic, 'previous'>;
}

/**
 * A still of one beat: from `t` seconds into its scene until the next one. `prompt` is its brief, what it shows;
 * `options` are the variations drawn of it, `file` the one picked (files under renders/stills/<board>/).
 */
export interface StillFrame { t: number; file: string; prompt: string; options?: string[] }
/**
 * A scene's stills, and what they were drawn from (contentHash of the scene), to tell when it changed since; the
 * direction they explored, and who wrote their briefs ('plan': from the plan's words, without a model). `code`: the
 * file (beside the pictures) of the chat's draw(c, s, d) they were drawn from, which can be the scene's drawing as it is.
 */
/** look: the look the chat's code was drawn in, as it named it ("@<look>", a board look's id), so a change of the code draws in it again. */
export interface SceneStills { frames: StillFrame[]; hash: string; at: number; model: string; direction?: string; writer?: string; code?: string; look?: string }
export interface StoryStills { model: string; at: number; scenes: Record<string, SceneStills> }
/**
 * A set of the storyboard's stills saved to go back to: a copy of them as they were, its pictures copies of their own
 * (files named …__v<id>.<ext> under renders/stills/<board>/) that no run or change to the current stills deletes.
 */
export interface StillsVersion { id: string; name: string; at: number; stills: StoryStills }
/** The most stills versions a storyboard keeps: each is a copy of every picture. */
export const MAX_STILLS_VERSIONS = 20;

/**
 * How a look is rendered, which decides the recipes, the engine and the words every run is given:
 * - realistic: modeled objects with physical materials and light (Principled BSDF, Cycles for the final)
 * - toon: the same forms shaded in a few flat bands with ink outlines
 * - print: forms printed in a few inks on paper, shading as grain or halftone (risograph, screen print)
 * - flat: flat fills with no shading, as vector illustration
 * Every family but realistic needs EEVEE: its shading is built on Shader to RGB, which Cycles lacks.
 */
export type LookFamily = 'realistic' | 'toon' | 'print' | 'flat';
export const LOOK_FAMILIES: LookFamily[] = ['realistic', 'toon', 'print', 'flat'];
export const FAMILY_LABEL: Record<LookFamily, string> = { realistic: 'Realistic 3D', toon: 'Toon', print: 'Print', flat: 'Flat' };
export const familyOf = (doc: Pick<StoryboardDoc, 'look'>): LookFamily => doc.look?.spec?.family ?? 'realistic';
/** Whether the video has a look of its own, so the animatic's colours only mark meanings: its frames go to Blender runs muted. */
export const animaticMuted = (doc: Pick<StoryboardDoc, 'look'>) => !!(doc.look?.notes.trim() || doc.look?.refs.length || doc.look?.spec);
/** The engine a family renders with: its own when it needs one, else the preset's. */
export const familyEngine = <E extends string>(family: LookFamily, preset: E): E | 'BLENDER_EEVEE' => family === 'realistic' ? preset : 'BLENDER_EEVEE';

/**
 * An art direction as parts a run can check itself against, beside its words: what makes the look this look.
 * Written with the words, by reading the look references or when art directions are written to try.
 */
export interface LookSpec {
  family: LookFamily;
  /** What the picture is, as a medium: "two-ink risograph print of an isometric 3D diagram". */
  medium?: string;
  /** The background and the inks or key colours, as hex, each with what it is used for. */
  palette?: { paper: string; inks: { color: string; role: string }[]; limit?: number };
  /** Grain, halftone, paper tooth or none, and its scale. */
  texture?: string;
  /** How light shows: grain density, bands, gradients. */
  shading?: string;
  /** How shadows are drawn: their colour and edge. */
  shadows?: string;
  /** Outlines and other line work. */
  line?: string;
  camera?: { projection: 'perspective' | 'orthographic' | 'isometric'; lens?: number; note?: string };
  composition?: string;
  type?: string;
  /** The few traits that make it this look: what a still is checked against. */
  signatures: string[];
  avoid: string[];
  /** How each meaning of the colour language is shown in this look, when it is not the legend's own colour. */
  meanings?: { label: string; treatment: string }[];
}

/** The look a storyboard's runs read: its words, its pictures, its parts, and the Blender kit an applied test made. */
export interface StoryLook {
  notes: string;
  refs: string[];
  spec?: LookSpec;
  /** The look test whose world, materials and settings every shot and the sequence load (blender/looks/<board>/<test>/kit.blend). */
  kit?: { test: string; at: number };
  /** The library look (and its version) these words, pictures and parts were taken from. */
  library?: { look: string; version: string; name: string; at: number };
}

/** An art direction written by a model for the director to try: one of several, each a different look. */
export interface LookVariant {
  id: string;
  /** A short name for the look ("Gallery glass"). */
  name: string;
  /** The art direction itself, written as the Art direction field is. */
  notes: string;
  /** Its parts: the family, palette and signatures a test is checked against. */
  spec?: LookSpec;
  /** Written by reading the look references closely, rather than as one of several looks to try. */
  read?: boolean;
  at: number;
  /** What the director asked the variants to explore, if anything. */
  ask?: string;
  /** Pictures the director gave for writing it (refs/…), beside the look references: its tests see them too. */
  refs?: string[];
  engine: string;
  model: string;
}

/** A moment of the video a look test renders as a still: a scene, and seconds into it. */
export interface LookMoment { scene: string; t: number }
export type LookRender = 'eevee' | 'cycles';

/**
 * A look test: the art direction tried out before anything is animated. A Blender run builds a few moments of
 * the video as still frames (blender/looks/<board>/<id>/look.blend, one frame each), and they are rendered to
 * renders/looks/<board>/<id>/0001.jpg… for the page to compare against other tests.
 */
export interface LookTest {
  id: string;
  /** When it started (epoch ms). */
  at: number;
  /** The art direction and look references as they were tested. */
  notes: string;
  refs: string[];
  moments: LookMoment[];
  engine: string;
  model: string;
  render: LookRender;
  /** It restyled the stills of this earlier test instead of building the sets again. */
  from?: string;
  /** The generated art direction it tested (a LookVariant id); left out, the Art direction field. */
  variant?: string;
  ok: boolean;
  error?: string;
  summary: string;
  /** What the art direction left open, which the run had to decide itself: what to write into it next. */
  decided?: string[];
  /** Stills rendered, in the order of `moments`: fewer than the moments when the run stopped short. */
  stills: number;
  seconds: number;
  cost?: number;
  /** The art direction's parts as tested. */
  spec?: LookSpec;
  /** How the stills compare with the look references, after any fix pass. */
  review?: LookReview;
  /** Its look as a kit (kit.blend beside look.blend) that shots load once the test is applied. */
  kit?: LookKitInfo;
}

/** What a look test's stills were checked for against the look references, by measure and by eye. */
export interface LookReview {
  /** match: it is the look; close: the look with flaws; off: another look. */
  verdict: 'match' | 'close' | 'off';
  /** Out of 10. */
  score: number;
  /** Each signature of the look, and whether the stills have it. */
  traits: { trait: string; pass: boolean; seen: string }[];
  /** What to change, in Blender terms. */
  fixes: string[];
  /** Measured on the pictures; the reference side is the look references together. */
  metrics?: LookMetrics;
  /** Fix passes run after the first review, and the score before them. */
  passes: number;
  first?: number;
  cost?: number;
}

export interface LookMetrics {
  /** The most common colour of each, and how far apart they are (CIE76 ΔE; under about 3 is the same to the eye). */
  paper: { still: string; ref: string; delta: number };
  /** The main colours of each, as hex with their share of the picture. */
  palette: { still: [string, number][]; ref: [string, number][] };
  /** Main colours of the stills that no reference has. */
  foreign: string[];
  /** Fine-scale texture: mean contrast of each pixel with its neighbours, 0–255, at the same picture width. */
  grain: { still: number; ref: number };
}

/** What a look kit holds, by name, as written beside the look test it was made from. */
export interface LookKitInfo {
  materials: string[];
  nodeGroups: string[];
  world?: string;
  /** The compositor node group, when the look has one. */
  compositor?: string;
  engine: string;
  view: { transform: string; look: string; exposure: number; gamma: number };
  freestyle?: { thickness: number; color: string };
  /** The first still's camera: how shots should frame. */
  camera?: { type: string; lens?: number; orthoScale?: number; rotation: number[] };
}

/**
 * The whole video as one Blender project (blender/sequences/<board>/sequence.blend): one timeline at
 * BLENDER_FPS in which each scene is a frame range, so a set, a material or a camera move can carry from one
 * shot into the next. Rendered shot by shot, each scene's frames become a take of that scene.
 */
export interface BlenderSequence {
  /** Agent runs on the sequence, newest first. */
  runs?: ShotRun[];
  /** Comments on ranges of the video, for runs to address. In the order they were written. */
  notes?: EditNote[];
  /** The highest number a note has been given, so a deleted note's number is never given again. */
  lastNote?: number;
}

/**
 * A comment on a range of the video, marked on the storyboard's timeline while watching it: what to change
 * there. The next run on the whole video is given its range in frames and addresses it.
 */
export interface EditNote {
  id: string;
  /** Its number, from 1, never reused: "Note 3" in a brief and in the run's answer. */
  n: number;
  /** The range it is about, in seconds of the video. */
  start: number;
  end: number;
  text: string;
  /** Attached reference picture (path under refs/ or URL): the first of `images` where it has several. */
  image?: string;
  /** Every picture attached to it, in order (image is the first, for what reads only one). */
  images?: string[];
  /** When it was written (epoch ms). */
  at: number;
  /**
   * Addressed: by a run (its `at`) and what that run said it changed, or marked done by hand. A comment with a picture,
   * closed by a fixer, carries its proof: the frame's area beside the picture (proof, under scenes/refs/) and what a
   * model that can see found held up to it (check); it then waits for the creator to accept it (awaitsCreator).
   */
  done?: { at: number; run?: number; reply?: string; proof?: string; check?: NoteCheck };
  /** The last run left it open on purpose: why it did not make the change. Cleared when a run addresses it. */
  declined?: { at: number; reason: string };
  /** Who wrote it, when not the creator: the review loop's reviewer (NOTE_REVIEWER). */
  by?: string;
  /** What was said on it after: the reviewer's verdict on a fix, in order. */
  replies?: NoteReply[];
  /** Earlier comments this one asks again (same take, overlapping area): their fixes missed (repeatsOf). */
  repeats?: number[];
}

/** A fix held up to the comment's picture: what defines the thing in the picture, and whether the frame has each. */
export interface NoteCheck {
  /** match: it is the thing in the picture; close: it is, with small differences; off: it is not yet. */
  verdict: 'match' | 'close' | 'off';
  features: { feature: string; pass: boolean; seen: string }[];
  /** What looks broken at full size (a seam, a hard step, a pinch, parts not joined): any one makes it off. */
  faults?: string[];
  /** What still differs, in the creator's words, for the reply. */
  differs: string[];
  at: number;
}
/** The creator, as their own replies on a comment name them (accepting a fix, or opening it again). */
export const NOTE_CREATOR = 'Creator';

/** The reviewer of a chapter's review loop (tools/chat/review-loop.ts), as its notes and replies name it. */
export const NOTE_REVIEWER = 'Reviewer';
/**
 * A word on an edit note after it was written: the reviewer accepting a fix, opening the note again with what is still
 * wrong, or handing it to the creator (`creator`: right, but only they can settle it, a re-voice or against one of
 * their decisions; it stays open for them and holds up no one in the loop).
 */
export interface NoteReply { by: string; at: number; text: string; verdict?: 'accepted' | 'reopened' | 'creator' }

export interface VoiceSettings {
  /** Missing on older boards means Kokoro. */
  engine?: VoiceEngine;
  /** Delivery direction sent to Qwen, separate from the spoken text. */
  instructions?: string;
  /**
   * What is spoken: the scenes' own narration (one clip per scene, split around a pause), or `script`. Left out,
   * it is the script when there is one.
   */
  source?: VoiceSource;
  /** Clip blocks ("--- CLIP 01 · Title · starts at 00:00.0 ---") or a timestamped narration script (src/voice/script.ts). */
  script: string;
  /** A Kokoro voice: af_/am_ American, bf_/bm_ British. */
  voice: string;
  speed: number;
  /** The fastest a clip that overruns its slot may be spoken again; none to leave it long. */
  fit?: number;
  /** Speak numbers of four digits or more as quantities ("1016" → "one thousand sixteen"). */
  numbers?: boolean;
  /** Noise heard in the pauses of a clip is taken out as soon as it is spoken (tools/voice-noise.ts); left out, only when asked. */
  clean?: boolean;
  /** ElevenLabs: the model, and how the voice is spoken (ED-16). VoiceStudio: the engine it speaks with (voxcpm2, omnivoice, …). */
  model?: string;
  eleven?: ElevenSettings;
  /** With the microphone (`mic`): the voice engine and its settings before it, to go back to. */
  generated?: Pick<VoiceSettings, 'engine' | 'voice' | 'speed' | 'fit' | 'instructions' | 'model' | 'eleven'>;
  /** With the microphone: the voice the recordings are heard in, the narrator's reading kept (speech to speech); none for the narrator's own. */
  convert?: ConvertTo;
}

export type VoiceSource = 'narration' | 'script';

/**
 * The video's narration in another language (src/storyboard/dub.ts). Only the translation and how it is spoken are
 * kept: where each sentence plays, and how much the picture slows down for it, are worked out from its audio.
 */
export interface Dub {
  /** A short lowercase code, such as "ru": its audio is in renders/voice/<board>/dubs/<id>/. */
  id: string;
  /** As the page names it: "Russian". */
  language: string;
  voice: DubVoice;
  /** The translation, by voice clip id (<scene>__<part>). A sentence without one is not spoken. */
  lines: Record<string, string>;
  /** Where a sentence runs longer than the English: the picture slows down evenly (the default), or holds before its next beat. */
  pacing?: DubPacing;
}
export type DubPacing = 'slow' | 'hold';
export type DubVoice = Pick<VoiceSettings, 'engine' | 'voice' | 'speed' | 'instructions' | 'model' | 'eleven' | 'numbers'>;
/** [board scene seconds, dub scene seconds] points, as a VisualClock's; `duration` is the board's scene. */
export interface DubClock { duration: number; points: [number, number][]; fill?: 'stretch' }
/** A dub to add whole, or its fields to change: a line of null removes it. */
export type DubPatch = Partial<Omit<Dub, 'id' | 'lines'>> & { lines?: Record<string, string | null> };
export const DUB_ID = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/;
export const MAX_DUB_LINE = 2000;

const unit = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 1;
const isDub = (x: Dub) => !!x && typeof x === 'object' && typeof x.id === 'string' && DUB_ID.test(x.id)
  && typeof x.language === 'string' && !!x.language.trim() && x.language.length <= 40
  && !!x.voice && typeof x.voice.voice === 'string' && (x.voice.engine === undefined || VOICE_ENGINES.includes(x.voice.engine)) && validVoice(x.voice.engine ?? 'kokoro', x.voice.voice)
  && typeof x.voice.speed === 'number' && x.voice.speed >= 0.5 && x.voice.speed <= 2
  && (x.voice.eleven === undefined || isElevenSettings(x.voice.eleven)) && (x.voice.instructions === undefined || typeof x.voice.instructions === 'string' && x.voice.instructions.length <= MAX_DELIVERY_CHARS)
  && !!x.lines && typeof x.lines === 'object' && !Array.isArray(x.lines)
  && Object.entries(x.lines).every(([k, v]) => /^[a-z0-9][a-z0-9_-]{0,150}$/i.test(k) && typeof v === 'string' && v.length <= MAX_DUB_LINE)
  && (x.pacing === undefined || x.pacing === 'slow' || x.pacing === 'hold');
export const isConvertTo = (v: unknown): v is ConvertTo => !!v && typeof v === 'object' && typeof (v as ConvertTo).engine === 'string'
  && VOICE_ENGINES.includes((v as ConvertTo).engine!) && (v as ConvertTo).engine !== 'mic' && typeof (v as ConvertTo).voice === 'string' && validVoice((v as ConvertTo).engine!, (v as ConvertTo).voice!)
  && ((v as ConvertTo).eleven === undefined || isElevenSettings((v as ConvertTo).eleven));
export const isElevenSettings = (v: unknown): v is ElevenSettings => !!v && typeof v === 'object'
  && unit((v as ElevenSettings).stability) && unit((v as ElevenSettings).similarity) && unit((v as ElevenSettings).style)
  && typeof (v as ElevenSettings).speakerBoost === 'boolean'
  && ((v as ElevenSettings).language === undefined || /^[a-z]{2,3}$/.test((v as ElevenSettings).language!));

/**
 * The cut as the creator edited it in the Editor (docs/editor-implementation-plan.md, ED-04). It holds intents
 * only: what was decided by hand. What a solver works out from them (condensed pauses, clock points, ducking
 * curves) is never stored; resolveProgram works it out again, so the cut survives a regenerated voice.
 * A board without it plays exactly as it did before the Editor.
 */
export interface StoryEdit {
  version: 1;
  /** Bus levels in dB. Left out, a bus plays at the level the board had before it was edited. */
  buses?: Partial<Record<EditBus, number>>;
  /** Music lowered under the voice. */
  duck?: DuckSettings;
  /** By voice clip id (<scene>__<part>). */
  clips?: Record<string, ClipEdit>;
  /** By scene id. */
  scenes?: Record<string, SceneEdit>;
  /** Music laid out in sections. Left out, the board's one music track loops under the whole video, as before. */
  music?: MusicCue[];
  /** By sound effect id (<scene>-<cue>). */
  effects?: Record<string, EffectEdit>;
  /** Points marked on the timeline (M), to find again and to step between; they change nothing that plays. */
  markers?: EditMarker[];
}
export interface EditMarker { id: string; t: number; text?: string }
export type EditBus = 'voice' | 'music' | 'effects' | 'master';
export const EDIT_BUSES: EditBus[] = ['voice', 'music', 'effects', 'master'];
export interface DuckSettings {
  on: boolean;
  /** dB the music goes down by, a negative number. */
  amount: number;
  /** Seconds: the ramp down, how early it starts before the voice, and the recovery after it. */
  attack: number;
  lookahead: number;
  release: number;
}
/** ED-15 #5: on for an edited board, at −11 dB, 150 ms attack with 50 ms look-ahead, 350 ms release. */
export const DEFAULT_DUCK: DuckSettings = { on: true, amount: -11, attack: 0.15, lookahead: 0.05, release: 0.35 };
export interface ClipEdit {
  /** dB. */
  gain?: number;
  /** Seconds the clip is moved from where the layout puts it. */
  offset?: number;
  /** Seconds trimmed from its start and its end. */
  trimIn?: number;
  trimOut?: number;
  fadeIn?: number;
  fadeOut?: number;
  /** The take that plays, when it has several (ED-16); left out, the one spoken last. */
  take?: number;
  /** Pause lengths set by hand, by silence anchor ("phrase:2@1.42"): seconds of silence kept. */
  gaps?: Record<string, { keep: number }>;
}
export interface SceneEdit {
  /** The length asked for, in seconds; left out, the natural length from its audio. */
  duration?: number;
  /** How the picture fills a longer scene: holding before beats, or slowing evenly. */
  fill?: 'hold' | 'stretch';
  /**
   * Part of the scene given a length: from one narration item to another (ids, both included). Its pauses are
   * condensed or lengthened to fit, as for the whole scene. Held by item, so it survives the voice being spoken again.
   */
  ranges?: { from: string; to: string; length: number }[];
  /**
   * Silences of the layout set by hand, in seconds: a written pause by its id, the breath after a sentence as
   * "breath:<part id>", the silence before the first sentence as "lead", and the scene's ending as "tail".
   */
  gaps?: Record<string, number>;
  /**
   * Animations played longer by hand, over the still time beside them (src/editor/retime.ts): [scene seconds as
   * played, as laid out] points. Kept only while the scene is laid out on the voice and drawn with the drawing it was
   * made on (retimeKey); after either changes, it lapses and the scene plays as laid out.
   */
  retime?: { points: [number, number][]; voice: string; code: string };
}
/** A stretch of the video by what it holds: a scene, or a chapter (from its first scene to its last). */
export interface SectionRef { scene?: string; chapter?: string }
export interface MusicCue {
  id: string;
  /** A file in the board's sound folder. */
  asset: string;
  /** Timeline seconds; with an anchor, where the section was when the cue was placed (the anchor wins while it holds). */
  start: number;
  end: number;
  /** The section it covers, from the start of `from` to the end of `to` (or of `from`): it moves when the cut moves. */
  anchor?: { from: SectionRef; to?: SectionRef };
  /** Seconds into the asset where the cue starts. */
  srcIn?: number;
  loop?: boolean;
  gain?: number;
  fadeIn?: number;
  fadeOut?: number;
  /** Seconds of crossfade with the cue before it. */
  crossfade?: number;
  /** Lowered under the voice; on unless false. */
  duck?: boolean;
}
export interface EffectEdit { gain?: number; offset?: number; mute?: boolean }

const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const optionalNumber = (v: unknown, min = -Infinity, max = Infinity) => v === undefined || (finite(v) && (v as number) >= min && (v as number) <= max);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** What is wrong with an edit layer read from a file or a patch; empty when it is sound. */
export function editErrors(raw: unknown): string[] {
  if (!record(raw)) return ['edit must be an object.'];
  const e = raw as Partial<StoryEdit>, errors: string[] = [];
  if (e.version !== 1) errors.push('edit.version must be 1.');
  if (e.buses !== undefined && !(record(e.buses) && Object.entries(e.buses).every(([k, v]) => EDIT_BUSES.includes(k as EditBus) && finite(v) && (v as number) >= -60 && (v as number) <= 12))) {
    errors.push('edit.buses must be {voice?, music?, effects?, master?} in dB, −60 to 12.');
  }
  if (e.duck !== undefined && !(record(e.duck) && typeof e.duck.on === 'boolean' && finite(e.duck.amount) && e.duck.amount <= 0 && e.duck.amount >= -40
    && [e.duck.attack, e.duck.lookahead, e.duck.release].every(v => finite(v) && v >= 0 && v <= 5))) {
    errors.push('edit.duck must be {on, amount −40 to 0 dB, attack, lookahead, release in seconds}.');
  }
  if (e.clips !== undefined && !(record(e.clips) && Object.values(e.clips).every(c => record(c) && optionalNumber(c.gain, -60, 12)
    && optionalNumber(c.offset, -30, 30) && [c.trimIn, c.trimOut, c.fadeIn, c.fadeOut].every(v => optionalNumber(v, 0, 60))
    && (c.take === undefined || (Number.isInteger(c.take) && (c.take as number) >= 0 && (c.take as number) < 1000))
    && (c.gaps === undefined || (record(c.gaps) && Object.values(c.gaps).every(g => record(g) && finite(g.keep) && (g.keep as number) >= 0 && (g.keep as number) <= 30)))))) {
    errors.push('edit.clips must map clip ids to {gain?, offset?, trimIn?, trimOut?, fadeIn?, fadeOut?, take?, gaps?}.');
  }
  const ranges = (v: unknown) => v === undefined || (Array.isArray(v) && v.every(r => record(r) && typeof r.from === 'string' && typeof r.to === 'string' && finite(r.length) && (r.length as number) > 0 && (r.length as number) <= 3600));
  const seconds = (v: unknown) => v === undefined || (record(v) && Object.values(v).every(x => finite(x) && (x as number) >= 0 && (x as number) <= 60));
  const retime = (v: unknown) => v === undefined || (record(v) && typeof v.voice === 'string' && typeof v.code === 'string' && Array.isArray(v.points)
    && v.points.length >= 2 && v.points.length <= 400 && v.points.every((p, i, all) => Array.isArray(p) && p.length === 2 && finite(p[0]) && finite(p[1])
      && p[0] >= 0 && p[1] >= 0 && p[0] <= 3600 && p[1] <= 3600 && (i === 0 || (p[0] >= all[i - 1][0] && p[1] >= all[i - 1][1]))));
  if (e.scenes !== undefined && !(record(e.scenes) && Object.values(e.scenes).every(s => record(s) && optionalNumber(s.duration, 0.1, 3600)
    && (s.fill === undefined || s.fill === 'hold' || s.fill === 'stretch') && ranges(s.ranges) && seconds(s.gaps) && retime(s.retime)))) {
    errors.push('edit.scenes must map scene ids to {duration?, fill? "hold" or "stretch", ranges? [{from, to, length}], gaps? {<key>: seconds}, retime? {points, voice, code}}.');
  }
  const keys = [e.clips, e.scenes, e.effects, ...Object.values(e.clips ?? {}).map(c => (c as ClipEdit)?.gaps), ...Object.values(e.scenes ?? {}).map(s => (s as SceneEdit)?.gaps)];
  if (keys.some(r => r && Object.keys(r).some(k => k === '__proto__' || k === 'constructor' || k === 'prototype'))) errors.push('edit has a key that is not allowed.');
  const section = (v: unknown) => record(v) && (typeof v.scene === 'string' || typeof v.chapter === 'string') && Object.keys(v).every(k => (k === 'scene' || k === 'chapter') && typeof v[k] === 'string');
  if (e.music !== undefined && !(Array.isArray(e.music) && e.music.every(m => record(m) && typeof m.id === 'string' && typeof m.asset === 'string' && !m.asset.split('/').includes('..')
    && finite(m.start) && finite(m.end) && m.end > m.start && m.start >= 0 && optionalNumber(m.srcIn, 0) && optionalNumber(m.gain, -60, 12)
    && [m.fadeIn, m.fadeOut, m.crossfade].every(v => optionalNumber(v, 0, 60)) && (m.loop === undefined || typeof m.loop === 'boolean') && (m.duck === undefined || typeof m.duck === 'boolean')
    && (m.anchor === undefined || (record(m.anchor) && section(m.anchor.from) && (m.anchor.to === undefined || section(m.anchor.to)))))
    && new Set(e.music.map(m => m.id)).size === e.music.length)) {
    errors.push('edit.music must be music cues ({id, asset, start < end, srcIn?, loop?, gain?, fadeIn?, fadeOut?, crossfade?, duck?, anchor? {from, to?}}), each id once.');
  }
  if (e.effects !== undefined && !(record(e.effects) && Object.values(e.effects).every(f => record(f) && optionalNumber(f.gain, -60, 12) && optionalNumber(f.offset, -30, 30) && (f.mute === undefined || typeof f.mute === 'boolean')))) {
    errors.push('edit.effects must map effect ids to {gain?, offset?, mute?}.');
  }
  if (e.markers !== undefined && !(Array.isArray(e.markers) && e.markers.every(m => record(m) && typeof m.id === 'string' && finite(m.t) && (m.t as number) >= 0 && (m.text === undefined || (typeof m.text === 'string' && m.text.length <= 200)))
    && new Set(e.markers.map(m => m.id)).size === e.markers.length)) {
    errors.push('edit.markers must be {id, t, text?} with each id once.');
  }
  return errors;
}

export const VOICE_NAME = /^[ab][fm]_[a-z]+$/;
export const MAX_SCRIPT_CHARS = 200_000;

export const BOARD_NAME = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const SCENE_NAME = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const REF_PATH = /^refs\/[a-z0-9][a-z0-9_.-]{0,120}\.(png|jpe?g|webp|gif)$/;

export const pad2 = (n: number) => String(n).padStart(2, '0');

/** The scene's beats: its own list, or the times its visuals start with ("2.5s Punch-in…"). */
export function beatsOf(scene: StoryScene): Cue[] {
  if (scene.beats?.length) return scene.beats;
  return scene.visuals.flatMap(v => { const m = /^(\d+(?:\.\d+)?)\s*s\s+(.+)$/.exec(v.trim()); return m ? [[Number(m[1]), m[2]] as Cue] : []; });
}

/**
 * The moments of a scene worth a picture, as fractions of it: each beat once it has landed (most of a second in,
 * or halfway to the next beat), and the end. Evenly spaced when the scene has no beats.
 */
export function keyMoments(scene: StoryScene, max = 10): number[] {
  const dur = durationOf(scene), beats = beatsOf(scene).filter(([t]) => t >= 0 && t < dur).sort((a, b) => a[0] - b[0]);
  if (!beats.length) return [0.1, 0.38, 0.66, 0.94];
  const at = beats.map(([t], i) => Math.min(t + 0.8, (t + (beats[i + 1]?.[0] ?? dur)) / 2));
  if (dur - at[at.length - 1] > 1.5) at.push(dur - 0.3);
  const picked = at.length <= max ? at : Array.from({ length: max }, (_, i) => at[Math.round(i * (at.length - 1) / (max - 1))]);
  return picked.map(t => Math.round(t / dur * 1000) / 1000);
}

/** The beat a moment belongs to: the last one that has started by then. */
export function beatAt(scene: StoryScene, seconds: number): Cue | null {
  return beatsOf(scene).filter(([t]) => t <= seconds + 1e-6).sort((a, b) => b[0] - a[0])[0] ?? null;
}
export const timecode = (s: number) => `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`;
/** m:ss.s, for a moment chosen on the timeline. */
export const timecodeTenths = (s: number) => { const t = Math.round(s * 10) / 10; return `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`; };
export const durationOf = (s: StoryScene) => s.end - s.start;

export function sceneAt(doc: StoryboardDoc, t: number) {
  for (let i = doc.scenes.length - 1; i >= 0; i--) if (t >= doc.scenes[i].start) return i;
  return 0;
}

/** The name a shot's files go by: the one it already has, or `<board>-<nn>-<scene>`. */
export function shotName(doc: StoryboardDoc, index: number) {
  const scene = doc.scenes[index];
  return scene.shot?.scene ?? `${doc.id}-${pad2(index + 1)}-${scene.id}`.slice(0, 64).replace(/-+$/, '');
}

/** Blender shots run at one rate; an export at another picks the nearest rendered frame. */
export const BLENDER_FPS = 30;
export const blenderFrames = (scene: StoryScene) => Math.max(1, Math.round(durationOf(scene) * BLENDER_FPS));

/** One scene's place in the whole-video sequence: the frames it covers there, 1-based. */
export interface SequenceShot {
  id: string;
  /** Its number in the storyboard, from 1. */
  n: number;
  title: string;
  /** Its first frame on the sequence's timeline. */
  start: number;
  /** As many as its own shot would have (blenderFrames), so its range renders as a take of exactly its length. */
  frames: number;
}

/** The storyboard laid end to end on one timeline: every scene's frame range in the sequence. */
export function sequenceShots(doc: StoryboardDoc): SequenceShot[] {
  let next = 1;
  return doc.scenes.map((s, i) => {
    const shot = { id: s.id, n: i + 1, title: s.title, start: next, frames: blenderFrames(s) };
    next += shot.frames;
    return shot;
  });
}
export const sequenceFrames = (doc: StoryboardDoc) => doc.scenes.reduce((n, s) => n + blenderFrames(s), 0);

/** The three ways a restyle changes a video built from source: what things are made of, how they are shaped, how they move. */
export type RestyleLayer = 'surface' | 'form' | 'motion';
export const RESTYLE_LABEL: Record<RestyleLayer, string> = { surface: 'Shaders, background & VFX', form: 'Geometry', motion: 'Animation' };

/** A shot's named moments as frames of its Blender file: what its build keys to (sh.beat(2), sh.sfx("tick", 3)). */
export interface ShotCues { beats: [number, string][]; sfx: [number, string][]; type: [number, string][] }

/** A scene's beats, sound effects and on-screen type as frames of a file where it starts on `start`. */
export function shotCues(scene: StoryScene, start = 1): ShotCues {
  const frames = blenderFrames(scene);
  const at = (cues: Cue[] = []) => cues.map(([t, text]) => [start + Math.min(frames - 1, Math.max(0, Math.round(t * BLENDER_FPS))), text] as [number, string]);
  return { beats: at(scene.beats), sfx: at(scene.sfx), type: at(scene.type) };
}

/** A moment of the video (seconds) as a frame of the sequence's timeline: its scene's range, that far into it. */
export function videoFrame(doc: StoryboardDoc, t: number) {
  const i = sceneAt(doc, t), shot = sequenceShots(doc)[i];
  return shot.start + Math.min(shot.frames - 1, Math.max(0, Math.round((t - doc.scenes[i].start) * BLENDER_FPS)));
}

/** The scenes a range of the video touches, by index. */
export function scenesIn(doc: StoryboardDoc, start: number, end: number): number[] {
  const a = sceneAt(doc, start), b = sceneAt(doc, Math.max(start, end - 1e-3));
  return Array.from({ length: b - a + 1 }, (_, k) => a + k);
}

export const openNotes = (doc: StoryboardDoc) => (doc.sequence?.notes ?? []).filter(n => !n.done);

/** Seconds of a note inside the scene it starts in, past which that scene is revised too, not only the cut connected. */
const NOTE_INSIDE = 2;

/**
 * What fixing a note in a drawing touches: the scenes it lies in, revised over its range in their own seconds, and
 * the cuts it spans, by the scene after each, which is connected to the one before. Where a note runs across a
 * cut, the scene before is revised only when more than a moment of the note is in it.
 */
export function noteWork(doc: StoryboardDoc, note: Pick<EditNote, 'start' | 'end'>): { revise: { scene: string; from: number; to: number }[]; cuts: string[] } {
  const idx = scenesIn(doc, note.start, note.end), revise: { scene: string; from: number; to: number }[] = [], cuts: string[] = [];
  idx.forEach((i, k) => {
    const s = doc.scenes[i], from = Math.max(0, note.start - s.start), to = Math.min(durationOf(s), note.end - s.start);
    if (k > 0) cuts.push(s.id);
    if (k === 0 ? idx.length === 1 || to - from > NOTE_INSIDE : k < idx.length - 1) revise.push({ scene: s.id, from: Math.round(from * 10) / 10, to: Math.round(to * 10) / 10 });
  });
  return { revise, cuts };
}

/**
 * The timeline's notes moved with the scenes they were left on, when a change of the plan or the voice moves or
 * retimes those scenes: each end keeps its place in its scene, as a share of the scene's length, so a fix run still
 * revises the scene the note was written about. A note whose scene is gone stays where it was; a note the change
 * itself adds or moves is kept as it is set.
 */
export function notesFollowScenes(before: StoryboardDoc, after: StoryboardDoc): StoryboardDoc {
  const notes = after.sequence?.notes;
  if (!notes?.length || !before.scenes.length) return after;
  const was = new Map((before.sequence?.notes ?? []).map(n => [n.id, n])), placed = new Map(after.scenes.map(s => [s.id, s]));
  const follow = (t: number, end: boolean) => {
    const s = before.scenes[sceneAt(before, end ? t - 1e-3 : t)], now = placed.get(s.id);
    if (!now) return undefined;
    if (now.start === s.start && now.end === s.end) return t;
    const share = Math.min(1, Math.max(0, (t - s.start) / (durationOf(s) || 1)));
    return Math.round((now.start + share * durationOf(now)) * 100) / 100;
  };
  let moved = false;
  const next = notes.map(n => {
    const old = was.get(n.id);
    if (!old || old.start !== n.start || old.end !== n.end) return n;
    const start = follow(n.start, false), end = follow(n.end, true);
    if (start === undefined || end === undefined || (start === n.start && end === n.end)) return n;
    moved = true;
    // Ends that land apart in the wrong order (a cut whose two scenes no longer meet) keep the note's length.
    return { ...n, start, end: end > start ? end : Math.round((start + n.end - n.start) * 100) / 100 };
  });
  return moved ? { ...after, sequence: { ...after.sequence, notes: next } } : after;
}

const COUNTS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
/**
 * Other scenes a note points to, from the scene at `index` it lies in: by number ("SC 03", "scene 3"), or by where they
 * are ("the previous scene", "the scene before", "2 scenes before", "the next scene"). In the order they are named.
 */
export function scenesPointedTo(doc: StoryboardDoc, index: number, text: string): number[] {
  const found: number[] = [], add = (i: number) => { if (i >= 0 && i < doc.scenes.length && i !== index && !found.includes(i)) found.push(i); };
  const t = text.toLowerCase();
  for (const m of t.matchAll(/\b(?:sc|scene|shot)\s*#?\s*0*(\d{1,3})\b/g)) add(Number(m[1]) - 1);
  for (const m of t.matchAll(/\b(\d|one|two|three|four|five|six)\s+scenes?\s+(before|back|earlier|ago|after|later|ahead)\b/g)) {
    const n = COUNTS[m[1]] ?? Number(m[1]);
    add(/before|back|earlier|ago/.test(m[2]) ? index - n : index + n);
  }
  if (/\b(prev|previous|last|prior)\s+scene\b|\bscene\s+before\b|\bone\s+before\b/.test(t)) add(index - 1);
  if (/\bnext\s+scene\b|\bscene\s+after\b|\bfollowing\s+scene\b/.test(t)) add(index + 1);
  return found;
}

/**
 * What a run said about each note it was given: its "Note 3: …" lines, as models write them ("- Note 3:",
 * "**Note 3**:", "Note 3 —").
 */
export function parseNoteReplies(text: string): Map<number, string> {
  const replies = new Map<number, string>();
  for (const m of text.matchAll(/^\s*[-*•]?\s*\**note\s*#?(\d+)\**\s*[:.—–-]\**\s*(.+)$/gim)) replies.set(Number(m[1]), m[2].replace(/\*\*/g, '').trim());
  return replies;
}

/** At most this many stills in a look test. */
export const MAX_LOOK_MOMENTS = 6;
export const LOOK_ID = /^[a-z0-9]{4,24}$/;

/**
 * Moments worth testing a look on: the hero shots first, then scenes spread across the video, each at the
 * moment its card shows. In the order of the video.
 */
export function defaultMoments(doc: StoryboardDoc, count = 4): LookMoment[] {
  const picked = new Set(doc.scenes.flatMap((s, i) => s.hero ? [i] : []).slice(0, count));
  for (let k = 0; picked.size < Math.min(count, doc.scenes.length); k++) {
    // The scene nearest each evenly spaced point of the video that is not taken yet.
    const want = doc.duration * (k % count + 0.5) / count;
    const free = doc.scenes.map((s, i) => ({ i, d: Math.abs((s.start + s.end) / 2 - want) })).filter(x => !picked.has(x.i)).sort((a, b) => a.d - b.d);
    picked.add(free[0].i);
  }
  return [...picked].sort((a, b) => a - b).map(i => ({ scene: doc.scenes[i].id, t: Math.round(doc.scenes[i].thumb * durationOf(doc.scenes[i]) * 10) / 10 }));
}

export const sameMoments = (a: LookMoment[], b: LookMoment[]) => a.length === b.length && a.every((m, i) => m.scene === b[i].scene && Math.abs(m.t - b[i].t) < 0.05);

/** Where a look test's still is served from; `at` makes a new test a new URL. */
export const lookStillUrl = (board: string, test: Pick<LookTest, 'id' | 'at'>, n: number) =>
  `/api/looks/${encodeURIComponent(board)}/${test.id}/${String(n).padStart(4, '0')}.jpg?v=${test.at}`;

/** A run's "Decided:" list: what it had to settle that the art direction did not say. */
export function parseDecided(text: string): { summary: string; decided: string[] } {
  const heading = /^\s*\**decided\**\s*:\**/im, at = text.search(heading);
  if (at < 0) return { summary: text.trim(), decided: [] };
  const decided = text.slice(at).replace(heading, '').split('\n').map(l => l.replace(/^\s*[-*•]\s*/, '').replace(/\*\*/g, '').trim()).filter(l => l && !/^nothing\.?$/i.test(l));
  return { summary: text.slice(0, at).trim(), decided };
}

/** A take's name among its shot's takes: its id, or its quality for a take from before ids. */
export const takeKey = (take: BlenderTake) => take.id ?? take.quality;

/** The take the storyboard plays for a scene: the one picked, else the newest. */
export function activeTake(shot: Shot | undefined): BlenderTake | null {
  if (!shot) return null;
  const takes = shot.blender?.takes ?? [];
  return takes.find(t => takeKey(t) === shot.blender?.take) ?? takes[0] ?? null;
}

/** The 1-based frame of a take showing `local` seconds into its scene; it holds its last frame past the end. */
export const takeFrame = (take: BlenderTake, local: number) => Math.min(take.frames, Math.max(1, Math.floor(local * take.fps + 1e-6) + 1));

/** Where a take's files are served from; `at` makes a re-render a new URL. */
export const takeUrl = (shot: string, take: BlenderTake, file: string) =>
  `/api/blender-shots/${encodeURIComponent(shot)}/${take.id ? `takes/${take.id}` : take.quality}/${file}?v=${take.at}`;
export const takeFrameUrl = (shot: string, take: BlenderTake, frame: number) => takeUrl(shot, take, `${String(frame).padStart(4, '0')}.${take.ext}`);

export interface NarrationPart {
  /** The narration item's id. */
  id: string;
  text: string;
  pause: boolean;
  /** Which paragraph it reads in: sentences run on together, a pause stands on its own. */
  para: number;
  /** Where it starts and ends, as fractions of the scene. */
  a: number;
  b: number;
}

/** Narration is spoken at about this many words a second, the estimate a plan is timed by until the voice is measured. */
export const WORDS_PER_SECOND = 2.4;
/** Ukrainian and Russian words are longer, so a voice says fewer of them a second (Silero mykyta, measured on a real board). */
export const CYRILLIC_WORDS_PER_SECOND = 2;
/** The rate a sentence is timed at, by the script it is written in. */
export const wordsPerSecond = (text: string) => /[а-яіїєґ]/i.test(text) ? CYRILLIC_WORDS_PER_SECOND : WORDS_PER_SECOND;
/** The frame a video is drawn in when its board names none (StoryboardDoc.frame): 1600 × 900 frame px, 16:9. */
export const FRAME: readonly [number, number] = [1600, 900];
/** A board's frame in frame px, [width, height] (an older board may name a preset instead, as "16:9"). */
export const frameOf = (doc?: { frame?: [number, number] } | null): [number, number] => {
  const f = doc?.frame as unknown;
  if (Array.isArray(f) && f.length === 2 && f[0] > 0 && f[1] > 0) return [f[0], f[1]];
  const named = typeof f === 'string' ? FRAMES.find(x => x.id === f) : undefined;
  return named ? [named.frame[0], named.frame[1]] : [FRAME[0], FRAME[1]];
};
/** A picture `long` px along the frame's longer side, in the frame's shape: [width, height], each even. */
export const frameSize = (frame: readonly [number, number], long: number): [number, number] => {
  const k = long / Math.max(frame[0], frame[1]);
  return [Math.round(frame[0] * k / 2) * 2, Math.round(frame[1] * k / 2) * 2];
};
/**
 * The frames a board can be made in, its shorter side always 900 frame px so type and margins keep their size: wide
 * for YouTube, vertical for reels and shorts, square and 4:5 for feeds.
 */
export const FRAMES = [
  { id: '16:9', frame: [1600, 900] as [number, number], name: 'Wide 16:9' },
  { id: '9:16', frame: [900, 1600] as [number, number], name: 'Vertical 9:16' },
  { id: '1:1', frame: [900, 900] as [number, number], name: 'Square 1:1' },
  { id: '4:5', frame: [900, 1125] as [number, number], name: 'Portrait 4:5' },
] as const;
/** The frame rates a board can be made at, the ones the export renders at. */
export const FPS_CHOICES = [24, 30, 60] as const;
/** The frames a comment on the timeline is about, both included: from the frame its start is in to the last one starting before its end. */
export function noteFrames(n: { start: number; end: number }, fps: number): { first: number; last: number } {
  // times are kept to the ms, so a frame's start may sit a hair before it: a twentieth of a frame either way is slack
  const first = Math.max(0, Math.floor(n.start * fps + 0.05));
  return { first, last: Math.max(first, Math.ceil(n.end * fps - 0.05) - 1) };
}
/** The frames a comment names one by one ("frames 146, 148, 152 at 24 fps" in its [Area: …] line: frames ⌘-clicked apart), or null. */
export function noteFrameList(text: string): number[] | null {
  const m = /frames (\d+(?:, \d+)+) at \d+ fps/.exec(text);
  return m ? m[1].split(', ').map(Number) : null;
}
/** Frames as a note says them: "frame 149", "frames 146–152", or one by one when they are not all in a row. */
export function framesWords(frames: number[]): string {
  const f = [...new Set(frames)].sort((a, b) => a - b);
  if (f.length === 1) return `frame ${f[0]}`;
  return f[f.length - 1] - f[0] === f.length - 1 ? `frames ${f[0]}–${f[f.length - 1]}` : `frames ${f.join(', ')}`;
}
/** Up to `max` of `frames`, spread evenly from the first to the last. */
const spread = (frames: number[], max: number) => frames.length <= max ? frames : [...new Set(Array.from({ length: max }, (_, k) => frames[Math.round(k * (frames.length - 1) / (max - 1))]))];
/**
 * The frames to look at to judge a comment's frames, at most `max`: every one of a short range (a single frame with
 * the frames either side, so its motion shows), else `max` spread evenly from the first to the last.
 */
export function noteLookFrames({ first, last, list }: { first: number; last: number; list?: number[] | null }, max = 12): number[] {
  if (list?.length) return spread([...new Set(list)].sort((a, b) => a - b), max);
  if (first === last) return [first - 1, first, first + 1].filter(f => f >= 0);
  const count = last - first + 1;
  if (count <= max) return Array.from({ length: count }, (_, k) => first + k);
  return [...new Set(Array.from({ length: max }, (_, k) => first + Math.round(k * (count - 1) / (max - 1))))];
}
/** The rate a board is made at when it names none (StoryboardDoc.fps). */
export const DEFAULT_FPS = 24;
/** A board's frames a second: its own, or 24. */
export const fpsOf = (doc?: { fps?: number } | null): number => FPS_CHOICES.includes(doc?.fps as typeof FPS_CHOICES[number]) ? doc!.fps! : DEFAULT_FPS;
/** Why a rate cannot be a board's, or null. */
export const fpsProblem = (fps: unknown): string | null => FPS_CHOICES.includes(fps as typeof FPS_CHOICES[number]) ? null : `fps must be one of ${FPS_CHOICES.join(', ')}.`;
/** The preset a frame is, or undefined for one of its own. */
export const framePreset =(frame: readonly [number, number]) => FRAMES.find(f => f.frame[0] === frame[0] && f.frame[1] === frame[1]);
/** Why a frame cannot be a board's ([width, height] in frame px, each 300–4000, at most 4:1 either way), or null. */
export function frameProblem(frame: unknown): string | null {
  if (!Array.isArray(frame) || frame.length !== 2 || !frame.every(v => Number.isInteger(v) && v >= 300 && v <= 4000)) return 'frame must be [width, height] in frame px, whole numbers from 300 to 4000.';
  return Math.max(frame[0], frame[1]) / Math.min(frame[0], frame[1]) > 4 ? 'frame can be at most 4 times as long as it is wide.' : null;
}
/** The CSS a page lays a board's frames out with: their aspect ratio, and width over height as a number. */
export const frameStyle = (doc?: { frame?: [number, number] } | null) => { const [w, h] = frameOf(doc); return { '--frame-aspect': `${w} / ${h}`, '--frame-ratio': String(w / h) } as Record<string, string>; };
/** The lengths a new storyboard can be asked for, in minutes. */
export const BOARD_MINUTES = [1, 2, 3, 5, 8, 10, 15, 20, 25, 30] as const;
/** The longest a brief can ask for. */
export const MAX_BOARD_MINUTES = BOARD_MINUTES[BOARD_MINUTES.length - 1];
/** How far past the length its brief asks for a plan may run: a small overshoot is fine, more is sent back to be cut. */
export const LENGTH_TOLERANCE = 1.15;
/** The most seconds a plan asked to run `minutes` may run. */
export const lengthLimit = (minutes: number) => minutes * 60 * LENGTH_TOLERANCE;
/**
 * How far short of its length a plan may fall: a title that says "20 minutes" over a 17-minute video loses the
 * viewer's trust as surely as one that runs long, so more is sent back to be filled.
 */
export const SHORT_TOLERANCE = 0.9;
/** The fewest seconds a plan asked to run `minutes` may run. */
export const lengthFloor = (minutes: number) => minutes * 60 * SHORT_TOLERANCE;
/** How many words a pause without seconds stands in for, about three seconds. */
export const PAUSE_WEIGHT = 7.5;
/** Where one sentence ends and the next begins. */
export const SENTENCE_BREAK = /(?<=[.?!]["”]?)\s+(?=["“A-Z0-9])/;

export const isPause = (n: NarrationItem): n is StoryPause => 'pause' in n;
export const partText = (n: NarrationItem) => isPause(n) ? n.pause : n.say;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
export const pauseSeconds = (p: StoryPause) => p.seconds ?? (p.weight ?? PAUSE_WEIGHT) / WORDS_PER_SECOND;
/** How long a part takes, by the estimate: its words at the rate of its language, or the pause's seconds. */
export const partSeconds = (n: NarrationItem) => isPause(n) ? pauseSeconds(n) : words(n.say) / ((n as SpokenPart).speed || 1) / wordsPerSecond(n.say);
/** The narration read through, a pause as [what happens in it]. */
export const narrationLine = (narration: NarrationItem[]) => narration.map(n => isPause(n) ? `[${n.pause}]` : n.say).join(' ');
export const spokenWords = (narration: NarrationItem[]) => narration.reduce((n, item) => n + (isPause(item) ? 0 : words(item.say)), 0);

/** A new part's id: random, never one a scene has had, so an anchor to a deleted part cannot catch a new one. */
export function newPartId(taken: Iterable<string>): string {
  const used = new Set(taken);
  for (;;) { const id = `p${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`; if (!used.has(id)) return id; }
}

/**
 * The narration as parts, each given a share of the scene by how long it takes: a sentence by its words, a pause
 * by its seconds. Without a measured voice-over this is the best timing there is.
 */
export function narrationParts(scene: StoryScene): NarrationPart[] {
  let para = -1;
  const parts = scene.narration.map((item, k) => {
    if (isPause(item) || !k || isPause(scene.narration[k - 1])) para++;
    return { id: item.id, text: partText(item), pause: isPause(item), para, w: partSeconds(item) };
  });
  const measured = scene.voiceTiming;
  if (measured && measured.signature === JSON.stringify(scene.narration) && Math.abs(measured.duration - durationOf(scene)) < 0.002
    && parts.every(p => measured.parts.some(m => m.id === p.id))) {
    return parts.map(({ w: _, ...p }) => { const m = measured.parts.find(m => m.id === p.id)!; return { ...p, a: m.start / measured.duration, b: m.end / measured.duration }; });
  }
  const total = parts.reduce((sum, p) => sum + p.w, 0) || 1;
  let acc = 0;
  return parts.map(({ w, ...p }) => { const a = acc / total; acc += w; return { ...p, a, b: acc / total }; });
}

/** When a cue anchored to a part lands, by the estimate: as the part starts, or as it ends, inside the scene. */
export function anchorTime(scene: StoryScene, anchor: Pick<CueAnchor, 'part' | 'at'>): number | null {
  const part = narrationParts(scene).find(p => p.id === anchor.part);
  if (!part) return null;
  const d = durationOf(scene), t = (anchor.at === 'end' ? part.b : part.a) * d;
  return Math.round(Math.min(Math.max(0, t), Math.max(0, d - 0.5)) * 10) / 10;
}

/**
 * Cues timed from the parts they are anchored to, by the estimate. Cues that land with the same part the same way
 * are spaced across it in their order, so three beats over one long sentence still come one after another: the
 * first as it starts (or the last as it ends). Unanchored and inferred cues keep their times.
 */
export function anchoredTimes(scene: StoryScene, cues: Cue[]): Cue[] {
  const parts = new Map(narrationParts(scene).map(p => [p.id, p])), d = durationOf(scene);
  const groups = new Map<string, number[]>();
  cues.forEach((c, k) => {
    if (!c[2] || c[2].inferred || !parts.has(c[2].part)) return;
    const key = `${c[2].part} ${c[2].at ?? 'start'}`;
    groups.set(key, [...(groups.get(key) ?? []), k]);
  });
  const out = [...cues];
  for (const [key, ks] of groups) {
    const [id, at] = key.split(' '), p = parts.get(id)!, n = ks.length;
    ks.forEach((k, j) => {
      const f = at === 'end' ? p.a + (p.b - p.a) * (j + 1) / n : p.a + (p.b - p.a) * j / n;
      const measured = scene.voiceTiming?.signature === JSON.stringify(scene.narration);
      const precision = measured ? 1000 : 10;
      out[k] = [Math.round(Math.min(Math.max(0, f * d), Math.max(0, d - (measured ? 0 : 0.5))) * precision) / precision, cues[k][1], cues[k][2]];
    });
  }
  return out;
}

/** The part whose estimated span holds `t`: what a cue from before anchors is taken to land with. */
export function partAt(scene: StoryScene, t: number): NarrationPart | null {
  const parts = narrationParts(scene), d = durationOf(scene) || 1;
  return parts.find(p => t / d < p.b) ?? parts.at(-1) ?? null;
}

export const wordCount = (doc: StoryboardDoc) => doc.scenes.reduce((sum, s) => sum + spokenWords(s.narration), 0);

/** Where a chapter starts: its first scene. */
export const chapterStart = (doc: StoryboardDoc, chapter: string) => doc.scenes.find(s => s.chapter === chapter)?.start ?? 0;
export const chapterEnd = (doc: StoryboardDoc, chapter: string) => doc.scenes.findLast(s => s.chapter === chapter)?.end ?? 0;

const strings = (v: unknown) => Array.isArray(v) && v.every(x => typeof x === 'string');
export const PART_ID = /^[mp][a-z0-9]{1,12}$/;
const isPart = (n: unknown) => {
  const p = n as Partial<SpokenPart & StoryPause>;
  if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !PART_ID.test(p.id)) return false;
  if (typeof p.pause === 'string') return (p.reason === undefined || PAUSE_REASONS.includes(p.reason)) && (p.seconds === undefined || (typeof p.seconds === 'number' && p.seconds > 0)) && (p.weight === undefined || (typeof p.weight === 'number' && p.weight > 0));
  return typeof p.say === 'string' && p.say.trim().length > 0;
};
const isAnchor = (a: unknown) => {
  const x = a as Partial<CueAnchor>;
  return !!x && typeof x === 'object' && typeof x.part === 'string' && (x.at === undefined || x.at === 'start' || x.at === 'end')
    && (x.attend === undefined || typeof x.attend === 'string') && (x.inferred === undefined || x.inferred === true);
};
/** A note's pictures, in order, whichever way it keeps them (several, or the one image of an older note). */
export const noteImages = (n: Pick<EditNote, 'image' | 'images'>): string[] => n.images?.length ? n.images : n.image ? [n.image] : [];
/** The take a comment was left on, as the player writes it ("…; take <key>]"). */
export const noteTake = (text: string): string | undefined => /;\s*take ([^\]\s;]+)\s*\]/.exec(text)?.[1];
/** A comment's area as fractions [x0, y0, x1, y1], read from its "[Area: x a–b%, y c–d% …]" line. */
export function noteBox(text: string): [number, number, number, number] | undefined {
  const m = /\[Area: x (\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)%, y (\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)%/.exec(text);
  return m ? [+m[1] / 100, +m[3] / 100, +m[2] / 100, +m[4] / 100] : undefined;
}
/** A fix with its proof that the creator has not accepted yet (nor opened again). */
export const awaitsCreator = (n: Pick<EditNote, 'done' | 'replies'>): boolean =>
  !!n.done?.proof && !(n.replies ?? []).some(r => r.by === NOTE_CREATOR && r.verdict === 'accepted' && r.at >= n.done!.at);
/**
 * The earlier comments a new one asks again: the creator's, on the same take, already worked on (closed, or opened
 * again after a fix), whose area overlaps the new one's by a quarter of the smaller, or, without areas, within 3 s.
 */
export function repeatsOf(notes: EditNote[], add: Pick<EditNote, 'text' | 'start' | 'by'>): number[] {
  if (add.by) return [];
  const take = noteTake(add.text), box = noteBox(add.text);
  if (!take) return [];
  const area = (b: number[]) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
  return notes.filter(n => !n.by && noteTake(n.text) === take && (n.done || n.replies?.some(r => r.verdict === 'reopened')) && (() => {
    const b = noteBox(n.text);
    if (!box || !b) return Math.abs(n.start - add.start) <= 3;
    const i = [Math.max(box[0], b[0]), Math.max(box[1], b[1]), Math.min(box[2], b[2]), Math.min(box[3], b[3])];
    return area(i) >= .25 * Math.min(area(box), area(b));
  })()).map(n => n.n);
}
/** Pictures as a note keeps them: all of them, and the first as its image. */
const pictures = (list: string[]): Pick<EditNote, 'image' | 'images'> => list.length ? { image: list[0], images: list } : {};
export const NOTE_ID = /^[a-z0-9]{4,24}$/;
export const MAX_NOTE_CHARS = 2000;
const isNote = (n: Partial<EditNote>) => !!n && typeof n.id === 'string' && NOTE_ID.test(n.id) && Number.isInteger(n.n) && n.n! > 0
  && typeof n.start === 'number' && typeof n.end === 'number' && n.start >= 0 && n.end > n.start
  && typeof n.text === 'string' && n.text.length <= MAX_NOTE_CHARS && typeof n.at === 'number'
  && (n.image === undefined || typeof n.image === 'string')
  && (n.images === undefined || (Array.isArray(n.images) && n.images.every(i => typeof i === 'string')))
  && (n.done === undefined || (!!n.done && typeof n.done.at === 'number'))
  && (n.by === undefined || typeof n.by === 'string')
  && (n.repeats === undefined || (Array.isArray(n.repeats) && n.repeats.every(r => Number.isInteger(r))))
  && (n.replies === undefined || (Array.isArray(n.replies) && n.replies.every(r => !!r && typeof r.by === 'string' && typeof r.text === 'string' && typeof r.at === 'number')));
const text = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
export const isSpec = (v: unknown): v is LookSpec => {
  const s = v as LookSpec;
  return !!s && typeof s === 'object' && LOOK_FAMILIES.includes(s.family) && strings(s.signatures) && strings(s.avoid);
};
const count = (v: unknown) => Number.isInteger(v) && (v as number) > 0;
export const TAKE_ID = /^[a-z0-9][a-z0-9-]{0,40}$/;
export const VERSION_ID = /^v\d{1,5}$/;
const isTake = (t: Partial<BlenderTake>) => !!t && (t.quality === 'draft' || t.quality === 'final') && (t.ext === 'jpg' || t.ext === 'png')
  && (t.id === undefined || TAKE_ID.test(t.id)) && (t.version === undefined || VERSION_ID.test(t.version)) && (t.from === undefined || t.from === 'sequence')
  && [t.fps, t.frames, t.width, t.height].every(count) && [t.at, t.seconds, t.source].every(v => typeof v === 'number') && typeof t.engine === 'string';

const isAnimatic = (a: Partial<Animatic>) => !!a && typeof a === 'object' && typeof a.style === 'string' && typeof a.at === 'number'
  && typeof a.engine === 'string' && typeof a.model === 'string' && (a.kind === undefined || a.kind === 'mock' || a.kind === 'look')
  && !!a.scenes && typeof a.scenes === 'object' && !Array.isArray(a.scenes) && Object.values(a.scenes).every(v => typeof v === 'string');

/** A brief field kept as text with one point to a line (an objective, notes about the audience), as its points. */
export const pointsOf = (text = '') => text.split('\n').map(l => l.trim()).filter(Boolean);

/** How long a brief's short fields may be: generous for a form, small enough for a prompt. */
export const MAX_BRIEF_CHARS = 4000;
/** What the video explains can be a whole plan or script pasted in, not just a sentence. */
export const MAX_TOPIC_CHARS = 20_000;
const MAX_BRIEF_ITEMS = 20;
const items = (v: unknown, max = MAX_BRIEF_ITEMS) => v === undefined || (strings(v) && (v as string[]).length <= max && (v as string[]).every(x => x.length <= MAX_BRIEF_CHARS));
const short = (v: unknown) => v === undefined || (typeof v === 'string' && v.length <= MAX_BRIEF_CHARS);

/** What is wrong with a brief, in words; none when it can be planned from. */
export function briefErrors(raw: unknown): string[] {
  const b = raw as Partial<ExplanationBrief>, a = b?.audience;
  if (!b || typeof b !== 'object' || Array.isArray(b)) return ['A brief is an object.'];
  const errors: string[] = [];
  if (!text(b.topic) || b.topic!.length > MAX_TOPIC_CHARS) errors.push('Say what the video explains.');
  if (a !== undefined && (!a || !text(a.name) || !items(a.knows) || !items(a.newTo) || !short(a.notes) || !short(a.profile))) errors.push('Say who the video is for: a name, what they know and what is new to them.');
  if (b.notes !== undefined && !(items(b.notes) && b.notes!.every(n => typeof n === 'string' && short(n)))) errors.push(`The notes to the planner are a list of at most ${MAX_BRIEF_ITEMS} short lines.`);
  if (!(typeof b.minutes === 'number' && b.minutes > 0 && b.minutes <= MAX_BOARD_MINUTES)) errors.push('The length is a number of minutes.');
  if (!short(b.objective) || !short(b.language)) errors.push('The objective and the language are short text.');
  if (!items(b.misconceptions) || !items(b.leaveOut) || !items(b.buildsOn)) errors.push(`Misconceptions, what to leave out and earlier videos are lists of at most ${MAX_BRIEF_ITEMS}.`);
  if (b.facts !== undefined && !(Array.isArray(b.facts) && b.facts.length <= MAX_BRIEF_ITEMS && b.facts.every(f => f && text(f.statement) && short(f.statement) && short(f.source) && (f.status === 'checked' || f.status === 'supplied')))) {
    errors.push('Each fact is a statement, an optional source, and "checked" or "supplied".');
  }
  if (b.hook !== undefined && !(b.hook && ['auto', 'supplied', 'none'].includes(b.hook.mode) && short(b.hook.text) && (b.hook.mode !== 'supplied' || text(b.hook.text)))) errors.push('The hook is auto, none, or supplied with its text.');
  if (b.hook?.alternatives !== undefined && !(Array.isArray(b.hook.alternatives) && b.hook.alternatives.length <= MAX_HOOK_ALTERNATIVES && b.hook.alternatives.every(h => text(h) && short(h)))) errors.push(`The hook's alternatives are at most ${MAX_HOOK_ALTERNATIVES} other openings, each in words.`);
  if (b.check !== undefined && !(b.check && text(b.check.question) && short(b.check.question) && short(b.check.reasoning))) errors.push('The check question needs its question.');
  if (b.research !== undefined && typeof b.research !== 'boolean') errors.push('research is true or false.');
  if (b.script !== undefined && !(typeof b.script === 'string' && b.script.length <= MAX_SCRIPT_CHARS)) errors.push(`The script is the narration as text, at most ${MAX_SCRIPT_CHARS} characters.`);
  return errors;
}

const isAssetFile = (f: Partial<AssetFile> | undefined) => !!f && typeof f.src === 'string' && ASSET_SRC.test(f.src) && typeof f.mime === 'string'
  && typeof f.width === 'number' && typeof f.height === 'number' && typeof f.bytes === 'number' && typeof f.how === 'string' && typeof f.at === 'number';
const isAsset = (a: Partial<StoryAsset>) => !!a && typeof a.id === 'string' && ASSET_ID.test(a.id) && text(a.name) && ASSET_KINDS.includes(a.kind as AssetKind)
  && typeof a.description === 'string' && strings(a.scenes) && ASSET_FORMATS.includes(a.format as AssetFormat) && typeof a.query === 'string'
  && ASSET_STATUSES.includes(a.status as AssetStatus) && (a.by === 'model' || a.by === 'creator') && typeof a.at === 'number'
  && (a.folder === undefined || isAssetFolder(a.folder))
  && (a.file === undefined || isAssetFile(a.file)) && (a.earlier === undefined || (Array.isArray(a.earlier) && a.earlier.every(isAssetFile)))
  && (a.candidates === undefined || (Array.isArray(a.candidates) && a.candidates.every(c => !!c && typeof c.id === 'string' && typeof c.url === 'string' && ASSET_SOURCES.includes(c.source))));

const isFinding = (f: Partial<Finding>) => !!f && typeof f.id === 'string' && NOTE_ID.test(f.id) && FINDING_KINDS.includes(f.kind as FindingKind)
  && typeof f.text === 'string' && f.text.length <= MAX_NOTE_CHARS && typeof f.at === 'number'
  && (f.misconception === undefined || Number.isInteger(f.misconception)) && (f.scenes === undefined || strings(f.scenes))
  && (f.shorten === undefined || (!!f.shorten && typeof f.shorten.part === 'string' && typeof f.shorten.seconds === 'number' && f.shorten.seconds > 0 && f.shorten.seconds < 600))
  && (f.resolved === undefined || (!!f.resolved && typeof f.resolved.at === 'number'));
const isReview = (r: Partial<BoardReview>) => !!r && Number.isInteger(r.revision) && r.revision! >= 0 && Array.isArray(r.findings) && r.findings.every(isFinding)
  && new Set(r.findings.map(f => f.id)).size === r.findings.length
  && (r.accepted === undefined || (!!r.accepted && typeof r.accepted.at === 'number' && Number.isInteger(r.accepted.revision)));
const isLook2D = (l: Partial<Look2D>) => !!l && typeof l.id === 'string' && LOOK_ID.test(l.id) && text(l.name) && typeof l.notes === 'string' && strings(l.refs)
  && (l.staging === undefined || l.staging === 'free' || l.staging === 'keep')
  && typeof l.style === 'string' && (l.made === undefined || strings(l.made)) && (l.graph === undefined || (!!l.graph && typeof l.graph.from === 'string' && !!l.graph.theme && !!l.graph.kit && !!l.graph.objects)) && typeof l.at === 'number' && typeof l.engine === 'string' && typeof l.model === 'string' && (l.spec === undefined || isSpec(l.spec))
  && !!l.scenes && typeof l.scenes === 'object' && !Array.isArray(l.scenes) && Object.values(l.scenes).every(s => !!s && typeof s.code === 'string' && typeof s.hash === 'string' && typeof s.at === 'number');
const isMockPlan = (m: Partial<StoryMockPlan>) => !!m && typeof m.at === 'number' && typeof m.engine === 'string' && typeof m.model === 'string'
  && !!m.scenes && typeof m.scenes === 'object' && !Array.isArray(m.scenes)
  && Object.values(m.scenes).every(e => !!e && typeof e.hash === 'string' && typeof e.at === 'number' && !!e.plan && typeof e.plan === 'object')
  && (m.corrections === undefined || (Array.isArray(m.corrections) && m.corrections.every(c => !!c && typeof c.scene === 'string'
    && Number.isInteger(c.revision) && c.revision >= 0 && typeof c.at === 'number' && Number.isFinite(c.at)
    && !!c.before && Array.isArray(c.before.objects) && Array.isArray(c.before.steps)
    && !!c.after && Array.isArray(c.after.objects) && Array.isArray(c.after.steps))));

/** Structural check of a storyboard file, with the problems in words. */
export function checkStoryboard(raw: unknown): { doc?: StoryboardDoc; errors: string[] } {
  const errors: string[] = [];
  const d = raw as Partial<StoryboardDoc>;
  if (!d || typeof d !== 'object' || Array.isArray(d)) return { errors: ['A storyboard is a JSON object.'] };
  if (d.version !== 1) errors.push('version must be 1.');
  if (typeof d.id !== 'string' || !BOARD_NAME.test(d.id)) errors.push('id must be lowercase letters, digits, - and _ (e.g. "arrays").');
  if (!text(d.title)) errors.push('title is missing.');
  if (typeof d.duration !== 'number' || d.duration <= 0) errors.push('duration must be a positive number of seconds.');
  if (!Array.isArray(d.legend)) errors.push('legend must be a list.');
  if (!d.categories || typeof d.categories !== 'object') errors.push('categories must be an object.');
  if (!Array.isArray(d.chapters) || !d.chapters.every(c => c && text(c.id) && text(c.name) && text(c.title))) errors.push('chapters must be a list of {id, name, title}.');
  if (!Array.isArray(d.scenes) || !d.scenes.length) errors.push('scenes must be a non-empty list.');
  if (d.kind !== undefined && d.kind !== 'lesson') errors.push('kind is "lesson" or left out (a video).');
  // (an older board names its frame's preset, as "16:9")
  const named = d.frame as unknown;
  if (named !== undefined && !(typeof named === 'string' && FRAMES.some(f => f.id === named))) { const bad = frameProblem(named); if (bad) errors.push(bad); }
  if (d.fps !== undefined) { const bad = fpsProblem(d.fps); if (bad) errors.push(bad); }
  if (d.voice && (typeof d.voice.script !== 'string' || d.voice.script.length > MAX_SCRIPT_CHARS || typeof d.voice.voice !== 'string' || !validVoice(d.voice.engine ?? 'kokoro', d.voice.voice)
    || (d.voice.engine !== undefined && !VOICE_ENGINES.includes(d.voice.engine))
    || (d.voice.model !== undefined && (typeof d.voice.model !== 'string' || !/^[a-z0-9_.-]{2,60}$/.test(d.voice.model)))
    || (d.voice.eleven !== undefined && !isElevenSettings(d.voice.eleven))
    || (d.voice.instructions !== undefined && (typeof d.voice.instructions !== 'string' || d.voice.instructions.length > MAX_DELIVERY_CHARS))
    || typeof d.voice.speed !== 'number' || !(d.voice.speed >= 0.5 && d.voice.speed <= 2)
    || (d.voice.fit !== undefined && (typeof d.voice.fit !== 'number' || !(d.voice.fit >= d.voice.speed && d.voice.fit <= 2)))
    || (d.voice.numbers !== undefined && typeof d.voice.numbers !== 'boolean')
    || (d.voice.clean !== undefined && typeof d.voice.clean !== 'boolean')
    || (d.voice.source !== undefined && d.voice.source !== 'narration' && d.voice.source !== 'script')
    || (d.voice.generated !== undefined && (!d.voice.generated || typeof d.voice.generated !== 'object' || d.voice.generated.engine === 'mic'
      || (d.voice.generated.engine !== undefined && !VOICE_ENGINES.includes(d.voice.generated.engine)) || typeof d.voice.generated.voice !== 'string' || typeof d.voice.generated.speed !== 'number'))
    || (d.voice.convert !== undefined && !isConvertTo(d.voice.convert)))) {
    errors.push('voice must be {script, engine? "kokoro", "qwen", "silero", "xtts", "voicestudio" or "elevenlabs", model?, eleven? {stability, similarity, style 0–1, speakerBoost, language?}, voice (a preset for that engine), instructions? up to 1000 characters, speed 0.5–2, fit? at least speed and at most 2, numbers?, clean?, source? "narration" or "script"}.');
  }
  if (d.dubs !== undefined && (!Array.isArray(d.dubs) || new Set(d.dubs.map(x => x?.id)).size !== d.dubs.length || !d.dubs.every(isDub))) {
    errors.push(`dubs must be a list of {id (unique, like "ru"), language, voice {engine?, voice (a preset for that engine), speed 0.5–2, …}, lines {<scene>__<part>: text up to ${MAX_DUB_LINE} characters}, pacing? "slow" or "hold"}.`);
  }
  if (d.look && (typeof d.look.notes !== 'string' || !strings(d.look.refs) || !d.look.refs.every(r => REF_PATH.test(r)))) errors.push('look must be {notes, refs} with refs like "refs/<file>.png".');
  else if (d.look?.spec !== undefined && !isSpec(d.look.spec)) errors.push(`look.spec must be {family: ${LOOK_FAMILIES.join(' | ')}, signatures: [...], avoid: [...], …}.`);
  else if (d.look?.kit !== undefined && !(d.look.kit && typeof d.look.kit.test === 'string' && LOOK_ID.test(d.look.kit.test) && typeof d.look.kit.at === 'number')) errors.push('look.kit must be {test, at}.');
  if (d.sequence !== undefined && (!d.sequence || typeof d.sequence !== 'object' || (d.sequence.runs !== undefined && !Array.isArray(d.sequence.runs))
    || (d.sequence.lastNote !== undefined && !Number.isInteger(d.sequence.lastNote)))) errors.push('sequence must be {runs?: [...], notes?: [...], lastNote?}.');
  else if (d.sequence?.notes !== undefined && (!Array.isArray(d.sequence.notes) || !d.sequence.notes.every(isNote) || new Set(d.sequence.notes.map(n => n.id)).size !== d.sequence.notes.length)) {
    errors.push(`sequence.notes must be edit notes ({id, n, start < end in seconds, text of at most ${MAX_NOTE_CHARS} characters, at, done?}), each id once.`);
  }
  if (d.lookTests !== undefined && (!Array.isArray(d.lookTests) || !d.lookTests.every(t => t && typeof t.id === 'string' && LOOK_ID.test(t.id) && typeof t.at === 'number'
    && typeof t.notes === 'string' && strings(t.refs) && Array.isArray(t.moments) && Number.isInteger(t.stills) && typeof t.ok === 'boolean'))) {
    errors.push('lookTests must be look tests ({id, at, notes, refs, moments, stills, ok, …}).');
  }
  if (d.lookVariants !== undefined && (!Array.isArray(d.lookVariants) || !d.lookVariants.every(v => v && typeof v.id === 'string' && LOOK_ID.test(v.id)
    && text(v.name) && text(v.notes) && typeof v.at === 'number'))) {
    errors.push('lookVariants must be art directions ({id, name, notes, at, …}).');
  }
  if (d.animatic !== undefined && (!isAnimatic(d.animatic) || (d.animatic.previous !== undefined && !isAnimatic(d.animatic.previous)))) {
    errors.push('animatic must be {style, scenes: {<scene id>: code}, at, engine, model, …}.');
  }
  if (d.brief !== undefined) errors.push(...briefErrors(d.brief).map(e => `brief: ${e}`));
  if (d.edit !== undefined) errors.push(...editErrors(d.edit));
  if (d.guidance !== undefined && !(d.guidance && typeof d.guidance.prompt === 'number' && typeof d.guidance.hash === 'string' && strings(d.guidance.cards)
    && typeof d.guidance.engine === 'string' && typeof d.guidance.model === 'string' && typeof d.guidance.at === 'number')) errors.push('guidance must be {prompt, hash, cards, engine, model, at}.');
  if (d.review !== undefined && !isReview(d.review)) errors.push('review must be {revision, findings: [{id, kind, text, at, …}], accepted?}, each finding id once.');
  if (d.mockPlan !== undefined && !isMockPlan(d.mockPlan)) errors.push('mockPlan must be {engine, model, at, scenes: {<scene id>: {plan, hash, at}}}.');
  if (d.looks2d !== undefined && !(Array.isArray(d.looks2d) && d.looks2d.every(isLook2D) && new Set(d.looks2d.map(l => l.id)).size === d.looks2d.length)) {
    errors.push('looks2d must be 2D looks ({id, name, notes, refs, style, scenes: {<scene id>: {code, hash, at}}, at, engine, model}), each id once.');
  }
  if (d.thumbnails !== undefined && !(Array.isArray(d.thumbnails) && d.thumbnails.every(t => !!t && text(t.id) && typeof t.prompt === 'string' && typeof t.look === 'string'
    && typeof t.lookName === 'string' && typeof t.style === 'string' && typeof t.code === 'string' && typeof t.at === 'number' && typeof t.engine === 'string' && typeof t.model === 'string'))) {
    errors.push('thumbnails must be {id, prompt, look, lookName, style, code, at, engine, model}.');
  }
  if (d.stills !== undefined && !(d.stills && typeof d.stills.model === 'string' && typeof d.stills.at === 'number' && d.stills.scenes && typeof d.stills.scenes === 'object'
    && Object.values(d.stills.scenes).every(v => !!v && typeof v.hash === 'string' && Array.isArray(v.frames) && v.frames.every(f => typeof f?.t === 'number' && typeof f.file === 'string')
      && (v.code === undefined || typeof v.code === 'string')))) {
    errors.push('stills must be {model, at, scenes: {<scene id>: {frames: [{t, file, prompt}], hash, at, model, code?}}}.');
  }
  if (d.stillsVersions !== undefined && !(Array.isArray(d.stillsVersions) && d.stillsVersions.every(v => !!v && text(v.id) && text(v.name) && typeof v.at === 'number'
    && !!v.stills && typeof v.stills.model === 'string' && !!v.stills.scenes && typeof v.stills.scenes === 'object'
    && Object.values(v.stills.scenes).every(x => !!x && Array.isArray(x.frames) && x.frames.every(f => typeof f?.t === 'number' && typeof f.file === 'string')))
    && new Set(d.stillsVersions.map(v => v.id)).size === d.stillsVersions.length)) {
    errors.push('stillsVersions must be {id, name, at, stills: {model, at, scenes}}, each id once.');
  }
  if (d.assets !== undefined && !(Array.isArray(d.assets) && d.assets.every(isAsset) && new Set(d.assets.map(a => a.id)).size === d.assets.length)) {
    errors.push('assets must be {id, name, kind, description, scenes, format, query, status, by, at, file?: {src: "scenes/assets/<board>/<file>", …}, …}, each id once.');
  }
  if (d.assetFolders !== undefined && !(Array.isArray(d.assetFolders) && d.assetFolders.length <= MAX_ASSET_FOLDERS && d.assetFolders.every(isAssetFolder) && new Set(d.assetFolders).size === d.assetFolders.length)) {
    errors.push(`assetFolders must be at most ${MAX_ASSET_FOLDERS} folder names, each once, at most ${MAX_ASSET_FOLDER_CHARS} characters.`);
  }
  if (d.assets?.some(a => a.folder !== undefined && !d.assetFolders?.includes(a.folder))) errors.push('An asset\'s folder must be one of assetFolders.');
  if (d.look2d !== undefined && !d.looks2d?.some(l => l.id === d.look2d)) errors.push('look2d must be the id of one of looks2d.');
  // Only the shape: a set whose stretch the plan has moved on from is still a board's, for the creator to remove.
  if (d.versions !== undefined && !(Array.isArray(d.versions) && d.versions.every(v => !!v && text(v.id) && text(v.title) && typeof v.at === 'number'
    && Array.isArray(v.versions) && v.versions.length > 0 && v.versions.some(x => x?.id === v.active)
    && v.versions.every(x => !!x && text(x.id) && text(x.label) && Array.isArray(x.scenes) && x.scenes.length > 0 && x.scenes.every(s => !!s && text(s.id)))))) {
    errors.push('versions must be sets of versions of a stretch ({id, title, active, at, versions: [{id, label, author, scenes, at}]}), the active one among them.');
  }
  if (d.lookPicks !== undefined && !(Array.isArray(d.lookPicks) && d.lookPicks.length <= STORED_LOOK_PICKS && d.lookPicks.every(p => p && text(p.look) && text(p.version) && text(p.name))
    && new Set(d.lookPicks.map(p => p.look)).size === d.lookPicks.length)) errors.push(`lookPicks must be at most ${STORED_LOOK_PICKS} library looks ({look, version, name}), each once.`);
  if (d.entities !== undefined && !(Array.isArray(d.entities) && d.entities.every(e => e && typeof e.id === 'string' && SCENE_NAME.test(e.id) && text(e.name) && typeof e.means === 'string' && (e.states === undefined || strings(e.states)))
    && new Set(d.entities.map(e => e.id)).size === d.entities.length)) errors.push('entities must be {id, name, means, states?}, each id once.');
  if (d.target !== undefined && d.target !== 'canvas' && d.target !== 'blender') errors.push('target must be "canvas" or "blender".');
  if (d.sceneLooks !== undefined && !(!!d.sceneLooks && typeof d.sceneLooks === 'object' && !Array.isArray(d.sceneLooks) && Object.values(d.sceneLooks).every(v => typeof v === 'string' && LOOK_ID.test(v)))) errors.push('sceneLooks must map scene ids to 2D look ids.');
  if (d.themes !== undefined) {
    const bad = !d.themes || typeof d.themes !== 'object' || Array.isArray(d.themes) ? 'themes must map chapter ids to chapter themes.' : Object.values(d.themes).map(themeProblem).find(Boolean);
    if (bad) errors.push(bad);
  }
  if (errors.length) return { errors };
  const ids = new Set<string>();
  d.scenes!.forEach((s, i) => {
    const at = `scenes[${i}]`;
    if (!s || typeof s !== 'object') { errors.push(`${at} is not an object.`); return; }
    if (typeof s.id !== 'string' || !SCENE_NAME.test(s.id)) errors.push(`${at}.id must be lowercase letters, digits and dashes.`);
    else if (ids.has(s.id)) errors.push(`${at}.id "${s.id}" is used twice.`);
    ids.add(s.id);
    if (!text(s.title) || !text(s.short)) errors.push(`${at} needs a title and a short title.`);
    if (typeof s.start !== 'number' || typeof s.end !== 'number' || s.end <= s.start) errors.push(`${at} needs start < end, in seconds.`);
    if (!d.categories![s.category]) errors.push(`${at}.category "${s.category}" is not one of the categories.`);
    if (!d.chapters!.some(c => c.id === s.chapter)) errors.push(`${at}.chapter "${s.chapter}" is not one of the chapters.`);
    if (!s.camera || ![s.camera.shot, s.camera.angle, s.camera.move, s.camera.transition].every(v => typeof v === 'string')) errors.push(`${at}.camera needs shot, angle, move and transition.`);
    if (!Array.isArray(s.narration) || !s.narration.every(isPart)) errors.push(`${at}.narration must be parts: {id, say} sentences and {id, pause, reason?, seconds?} pauses.`);
    else if (new Set(s.narration.map(n => n.id)).size !== s.narration.length) errors.push(`${at}.narration has a part id twice.`);
    if ((s.purpose !== undefined && typeof s.purpose !== 'string') || (s.link !== undefined && typeof s.link !== 'string')
      || (s.assumes !== undefined && !strings(s.assumes)) || (s.establishes !== undefined && !strings(s.establishes))) errors.push(`${at}: purpose and link are text, assumes and establishes lists of text.`);
    if (!strings(s.visuals) || !strings(s.motion) || !strings(s.onScreen)) errors.push(`${at} needs visuals, motion and onScreen lists.`);
    if (s.keep !== undefined && !strings(s.keep)) errors.push(`${at}.keep must be a list of text.`);
    if (typeof s.composition !== 'string') errors.push(`${at}.composition must be text.`);
    if (s.focus !== undefined && (!Array.isArray(s.focus) || s.focus.length !== 2 || !s.focus.every(v => typeof v === 'number'))) errors.push(`${at}.focus must be [x, y] fractions.`);
    if (typeof s.thumb !== 'number') errors.push(`${at}.thumb must be a fraction of the scene.`);
    for (const k of ['beats', 'sfx', 'type'] as const) {
      if (s[k] !== undefined && (!Array.isArray(s[k]) || !s[k]!.every(c => Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'string' && (c[2] === undefined || isAnchor(c[2]))))) errors.push(`${at}.${k} must be a list of [seconds, text, anchor?].`);
      else if (s[k]?.some(c => c[2] && Array.isArray(s.narration) && !s.narration.some(n => n?.id === c[2]!.part))) errors.push(`${at}.${k} has a cue anchored to a narration part the scene does not have.`);
    }
    if (s.shot) {
      if (s.shot.scene !== undefined && (typeof s.shot.scene !== 'string' || !SCENE_NAME.test(s.shot.scene))) errors.push(`${at}.shot.scene is not a scene name.`);
      if (s.shot.refs !== undefined && (!strings(s.shot.refs) || !s.shot.refs.every(r => REF_PATH.test(r)))) errors.push(`${at}.shot.refs must be paths like "refs/<file>.png".`);
      const takes = s.shot.blender?.takes;
      if (takes !== undefined && (!Array.isArray(takes) || !takes.every(isTake))) errors.push(`${at}.shot.blender.takes must be rendered takes ({quality, at, fps, frames, width, height, ext, engine, seconds, source}).`);
    }
  });
  return errors.length ? { errors } : { doc: d as StoryboardDoc, errors };
}

/** A change the page makes to a storyboard: the look, the voice-over, and per scene its shot's fields and narration. */
/** The longest a storyboard's title may be. */
export const MAX_BOARD_TITLE = 200;

export interface StoryboardPatch {
  /** The storyboard's new title; its id (and so its files) stays. */
  title?: string;
  /** The look's fields to change; a spec or kit of null removes it. */
  look?: Partial<Pick<StoryLook, 'notes' | 'refs'>> & { spec?: LookSpec | null; kit?: StoryLook['kit'] | null };
  /** Replaces the voice settings whole; `fit` left out means no retakes. */
  voice?: VoiceSettings;
  shots?: Record<string, Partial<Shot>>;
  /** Replaces a scene's narration whole. */
  narration?: Record<string, NarrationItem[]>;
  /** Edit notes on the video: new ones (numbered as they are added), changes by id, and ids to delete. */
  notes?: {
    add?: (Pick<EditNote, 'id' | 'start' | 'end' | 'text' | 'at'> & { image?: string; images?: string[]; by?: string })[];
    /** reply is added after the note's replies; declined null opens a declined note again. */
    change?: Record<string, { text?: string; image?: string | null; images?: string[] | null; done?: EditNote['done'] | null; declined?: EditNote['declined'] | null; reply?: NoteReply }>;
    remove?: string[];
  };
  /** Chapter themes to set, by chapter id; null removes one. */
  themes?: Record<string, ChapterTheme | null>;
  /** Dubs to add or change, by id; null removes one (its audio stays on disk). */
  dubs?: Record<string, DubPatch | null>;
  /** The frame to make it in, [width, height] in frame px (FRAMES); null goes back to 16:9. */
  frame?: [number, number] | null;
  /** The frames a second to make it at (FPS_CHOICES); null goes back to 24. */
  fps?: number | null;
}

/** The dubs after a patch: a new one needs its language and voice; none left is none at all. */
function mergeDubs(dubs: StoryboardDoc['dubs'], patch: NonNullable<StoryboardPatch['dubs']>): StoryboardDoc['dubs'] {
  const next = [...dubs ?? []];
  for (const [id, change] of Object.entries(patch)) {
    const at = next.findIndex(d => d.id === id);
    if (!change) { if (at >= 0) next.splice(at, 1); continue; }
    const was: Dub | undefined = next[at];
    if (!was && (!change.language || !change.voice)) throw Object.assign(new Error(`A new dub needs its language and voice: ${id}.`), { status: 400 });
    const lines = { ...was?.lines };
    for (const [clip, text] of Object.entries(change.lines ?? {})) if (text === null || !text.trim()) delete lines[clip]; else lines[clip] = text.trim();
    const { lines: _, ...fields } = change;
    const dub: Dub = { ...was!, ...fields, id, lines };
    if (at >= 0) next[at] = dub; else next.push(dub);
  }
  return next.length ? next : undefined;
}

/** The themes after a patch: none left is none at all. */
function mergeThemes(themes: StoryboardDoc['themes'], patch: NonNullable<StoryboardPatch['themes']>): StoryboardDoc['themes'] {
  const next = { ...themes };
  for (const [id, t] of Object.entries(patch)) if (t) next[id] = { brief: t.brief.trim(), colours: t.colours.map(c => ({ hex: c.hex.toUpperCase(), means: c.means.trim() })) }; else delete next[id];
  return Object.keys(next).length ? next : undefined;
}

export function mergeStoryboard(doc: StoryboardDoc, patch: StoryboardPatch): StoryboardDoc {
  const look = patch.look ? withLook(doc.look, patch.look) : doc.look;
  const scenes = doc.scenes.map(s => {
    const change = patch.shots?.[s.id], narration = patch.narration?.[s.id];
    if (!change && !narration) return s;
    // A cue anchored to a part the new narration no longer has keeps its time and lets go of the part.
    const loose = (cues?: Cue[]) => cues?.map((c): Cue => c[2] && narration && !narration.some(n => n.id === c[2]!.part) ? [c[0], c[1]] : c);
    return { ...s, ...(narration && { narration, ...(s.beats && { beats: loose(s.beats) }), ...(s.type && { type: loose(s.type) }), ...(s.sfx && { sfx: loose(s.sfx) }) }), ...(change && { shot: { ...s.shot, ...change } }) };
  });
  // a frame of null, or the 16:9 every board is made in unless it says otherwise, leaves the board without one
  if (patch.frame !== undefined) { const { frame: _, ...rest } = doc; const f = patch.frame && (patch.frame[0] !== FRAME[0] || patch.frame[1] !== FRAME[1]) ? patch.frame : null; doc = f ? { ...rest, frame: [f[0], f[1]] } : rest; }
  // likewise a rate of null, or the 24 a board is made at unless it says otherwise
  if (patch.fps !== undefined) { const { fps: _, ...rest } = doc; doc = patch.fps && patch.fps !== DEFAULT_FPS ? { ...rest, fps: patch.fps } : rest; }
  return { ...doc, ...(patch.title?.trim() && { title: patch.title.trim() }), ...(look && { look }), ...(patch.voice && { voice: patch.voice }), ...(patch.notes && { sequence: mergeNotes(doc.sequence ?? {}, patch.notes) }), ...(patch.themes && { themes: mergeThemes(doc.themes, patch.themes) }), ...(patch.dubs && { dubs: mergeDubs(doc.dubs, patch.dubs) }), scenes };
}

function withLook(look: StoryLook | undefined, patch: NonNullable<StoryboardPatch['look']>): StoryLook {
  const { spec, kit, ...words } = patch;
  const { spec: oldSpec, kit: oldKit, ...rest } = { notes: '', refs: [], ...look, ...words };
  const nextSpec = spec === null ? undefined : spec ?? oldSpec, nextKit = kit === null ? undefined : kit ?? oldKit;
  return { ...rest, ...(nextSpec && { spec: nextSpec }), ...(nextKit && { kit: nextKit }) };
}

/** Notes after a patch: added ones take the next numbers, so a number is never used twice. */
function mergeNotes(sequence: BlenderSequence, patch: NonNullable<StoryboardPatch['notes']>): BlenderSequence {
  const notes = sequence.notes ?? [];
  let next = notes.reduce((max, n) => Math.max(max, n.n), sequence.lastNote ?? 0);
  const added: EditNote[] = (patch.add ?? []).filter(a => !notes.some(n => n.id === a.id)).map(a => ({
    id: a.id,
    n: ++next,
    start: a.start,
    end: a.end,
    text: a.text,
    ...pictures(a.images ?? (a.image ? [a.image] : [])),
    at: a.at,
    ...(a.by && { by: a.by }),
  })).map(n => {
    // a comment asking again: every reader (the chat, a run, the player) sees which and what those fixes did
    const r = repeatsOf(notes, n);
    if (!r.length) return n;
    const fixes = r.map(k => notes.find(x => x.n === k)!).map(x => `${x.n}${x.done?.reply ? ` (its fix: ${x.done.reply.replace(/\s+/g, ' ').slice(0, 160)})` : ''}`).join('; ');
    const line = `[Repeats comment ${fixes}. That fix missed: build it again to the picture, not a tune of the last fix]`;
    const at = n.text.search(/\n?\[Area:/), text = (at >= 0 ? `${n.text.slice(0, at)}\n${line}${n.text.slice(at)}` : `${n.text}\n${line}`).slice(0, MAX_NOTE_CHARS);
    return { ...n, text, repeats: r };
  });
  const gone = new Set(patch.remove ?? []);
  const merged = [...notes, ...added].filter(n => !gone.has(n.id)).map(n => {
    const change = patch.change?.[n.id];
    if (!change) return n;
    const { done: _, declined: __, ...open } = n;
    return {
      ...open,
      ...(change.done !== null && n.done && { done: n.done }),
      ...(change.declined !== null && n.declined && { declined: n.declined }),
      ...(change.text !== undefined && { text: change.text }),
      ...(change.images !== undefined ? { image: undefined, images: undefined, ...pictures(change.images ?? []) } : change.image !== undefined && { image: change.image || undefined, images: change.image ? [change.image] : undefined }),
      ...(change.done && { done: change.done }),
      ...(change.declined && { declined: change.declined }),
      ...(change.reply && { replies: [...(n.replies ?? []), change.reply] }),
    };
  });
  return { ...sequence, notes: merged, ...(next && { lastNote: next }) };
}

/**
 * Bring production state across when a newer cut of a storyboard is imported: the look, the brief and review of
 * its plan, and each shot whose scene still exists (matched by id). Everything else comes from the new cut.
 */
export function carryProduction(next: StoryboardDoc, previous: StoryboardDoc | null): StoryboardDoc {
  if (!previous) return next;
  const shots = new Map(previous.scenes.map(s => [s.id, s.shot]));
  return {
    ...next,
    look: next.look?.notes || next.look?.refs.length ? next.look : previous.look,
    ...((next.voice ?? previous.voice) && { voice: next.voice ?? previous.voice }),
    ...((next.sequence ?? previous.sequence) && { sequence: next.sequence ?? previous.sequence }),
    ...((next.lookTests ?? previous.lookTests) && { lookTests: next.lookTests ?? previous.lookTests }),
    ...((next.lookVariants ?? previous.lookVariants) && { lookVariants: next.lookVariants ?? previous.lookVariants }),
    ...((next.animatic ?? previous.animatic) && { animatic: next.animatic ?? previous.animatic }),
    ...((next.brief ?? previous.brief) && { brief: next.brief ?? previous.brief }),
    ...((next.guidance ?? previous.guidance) && { guidance: next.guidance ?? previous.guidance }),
    ...((next.review ?? previous.review) && { review: next.review ?? previous.review }),
    // Scenes whose content changed in the new cut no longer match their sketch's hash, and are sketched again.
    ...((next.mockPlan ?? previous.mockPlan) && { mockPlan: next.mockPlan ?? previous.mockPlan }),
    ...((next.looks2d ?? previous.looks2d) && { looks2d: next.looks2d ?? previous.looks2d }),
    ...((next.look2d ?? previous.look2d) && { look2d: next.look2d ?? previous.look2d }),
    ...((next.sceneLooks ?? previous.sceneLooks) && { sceneLooks: next.sceneLooks ?? previous.sceneLooks }),
    ...((next.themes ?? previous.themes) && { themes: next.themes ?? previous.themes }),
    ...((next.lookPicks ?? previous.lookPicks) && { lookPicks: next.lookPicks ?? previous.lookPicks }),
    ...((next.thumbnails ?? previous.thumbnails) && { thumbnails: next.thumbnails ?? previous.thumbnails }),
    ...((next.stills ?? previous.stills) && { stills: next.stills ?? previous.stills }),
    ...((next.stillsVersions ?? previous.stillsVersions) && { stillsVersions: next.stillsVersions ?? previous.stillsVersions }),
    ...((next.assets ?? previous.assets) && { assets: next.assets ?? previous.assets }),
    ...((next.versions ?? previous.versions) && { versions: next.versions ?? previous.versions }),
    ...((next.entities ?? previous.entities) && { entities: next.entities ?? previous.entities }),
    ...((next.target ?? previous.target) && { target: next.target ?? previous.target }),
    scenes: next.scenes.map(s => s.shot || !shots.get(s.id) ? s : { ...s, shot: shots.get(s.id) }),
  };
}

/**
 * The 2D look a scene of the video is produced in: its own (sceneLooks) where that is a canvas look still on the
 * board and not the video's look, else the video's (look2d). Undefined with no look produced.
 */
export function sceneLookOf(doc: Pick<StoryboardDoc, 'look2d' | 'looks2d' | 'sceneLooks'>, sceneId: string): Look2D | undefined {
  const own = doc.sceneLooks?.[sceneId], main = doc.looks2d?.find(l => l.id === doc.look2d);
  // Before the video has a look, a scene can still be in one of its own: a look tried on it, or on its chapter.
  const other = own && own !== main?.id ? doc.looks2d?.find(l => l.id === own && !l.graph && !!l.style.trim()) : undefined;
  return other ?? main;
}

/** Whether a scene is produced in a look of its own, not the video's. */
export const hasOwnLook = (doc: Pick<StoryboardDoc, 'look2d' | 'looks2d' | 'sceneLooks'>, sceneId: string) => {
  const l = sceneLookOf(doc, sceneId);
  return !!l && l.id !== doc.look2d;
};

/**
 * A YouTube draft kept in the board (2026-11-19): the title, the titles to pick from, the description, chapter titles by
 * chapter id, hashtags and scored tags. The YouTube tab and the tag list keep their own copy on this device and adopt
 * this one whenever it is newer (`at`), so a draft written outside the app shows up there, and edits made in the app
 * after it win.
 */
export interface YoutubeDraft {
  at: number;
  title: string;
  titles?: string[];
  description: string;
  chapters?: Record<string, string>;
  hashtags?: string[];
  tags?: { tag: string; volume?: number; competition?: number; score?: number }[];
}
