// The studio's chat (docs/chat-plan.md): a conversation with a model that can read everything the creator has made
// (storyboards, their scenes, assets and timeline, the look library and its showcases, machines) and change it the
// way the creator would. Small changes it makes at once, each with how to take it back; anything that spends money
// or deletes waits for the creator's OK, unless the chat is set to run by itself (then only deleting waits). Kept in src/ so the page and the server read the same shapes.
import type { EngineId } from '../agents/engines.ts';
import type { ChapterTheme, EditNote, SceneStills, StoryScene } from '../storyboard/types.ts';
import { lang } from '../i18n/index.ts';

/** Chats belong to a storyboard (its id), or to the library when no storyboard is open. */
export const LIBRARY_SCOPE = '_library';
export const CHAT_ID = /^[a-z0-9][a-z0-9-]{3,40}$/;
export const SCOPE = /^(?:_library|[a-z0-9][a-z0-9_-]{0,47})$/;
/** The longest message the creator can send, in characters. */
export const MAX_MESSAGE = 8000;

/** How big a picture of a message may be once decoded: a message carries as many as the creator adds. */
export const MAX_IMAGE_BYTES = 6_000_000;
/** The most a message may send, its pictures and files as base64 together: under the longest string Node reads. */
export const MAX_SEND_BYTES = 500_000_000;
/** A picture's file in the chat's images folder: "img-<id>.<ext>". */
export const IMAGE_FILE = /^img-[a-z0-9-]{4,40}\.(png|jpg|webp|gif)$/;

/** A picture the creator pasted or dropped into a message, kept in the chat's folder (images/<file>). */
export interface ChatImage { id: string; file: string; mime: string; name?: string }

/** Files of any other kind one message can carry (a PDF, a deck, a script, a clip), and how big each may be. */
export const MAX_FILES = 6;
export const MAX_FILE_BYTES = 25_000_000;
/** A clip (a video, or an animated picture) may be bigger: an animated WebP of a few seconds runs to tens of MB. */
export const MAX_CLIP_BYTES = 200_000_000;
/** A file's name in the chat's files folder: "file-<id>.<ext>", its extension as the creator's file had it. */
export const ATTACHED_FILE = /^file-[a-z0-9-]{4,40}(?:\.[a-z0-9]{1,10})?$/;

/** A file the creator attached to a message, kept in the chat's folder (files/<file>) under the name it had. */
export interface ChatFile { id: string; file: string; mime: string; name: string; bytes: number }

/**
 * An animated WebP, GIF or PNG, by its bytes: a clip rather than a picture. It goes as a file, kept whole, since a
 * picture is sent as its first frame.
 */
export function isAnimatedPicture(b: Uint8Array): boolean {
  const ascii = (at: number, s: string) => [...s].every((ch, i) => b[at + i] === ch.charCodeAt(0));
  // WebP: an extended header (VP8X) with its animation flag.
  if (ascii(0, 'RIFF') && ascii(8, 'WEBP')) return ascii(12, 'VP8X') && !!(b[20] & 0x02);
  // GIF: more than one frame, each led by a graphic control extension (21 F9 04).
  if (ascii(0, 'GIF8')) { let n = 0; for (let i = 0; i < b.length - 2; i++) if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 0x04 && ++n > 1) return true; return false; }
  // PNG: an animation control chunk (acTL) before the first image data.
  if (b[0] === 0x89 && ascii(1, 'PNG')) {
    for (let i = 8; i + 8 <= b.length;) {
      const len = ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
      if (ascii(i + 4, 'acTL')) return true;
      if (ascii(i + 4, 'IDAT')) return false;
      i += 12 + len;
    }
  }
  return false;
}

/** "820 KB", "3.4 MB": a file's size as the chat shows it. */
export const sizeText = (bytes: number) => bytes < 1000 ? `${bytes} B` : bytes < 1_000_000 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;

/** Who answers a chat: remembered per chat, so switching chats switches the model with it. */
export interface ChatEngine { engine: EngineId; model: string; effort?: string }

/** Where the creator was when they wrote a message: what "this scene" and "here" mean. */
export interface PageContext {
  page: 'storyboard' | 'looks' | 'storyboards' | 'other';
  board?: string;
  /** The selected scene, by id. */
  scene?: string;
  /** The playhead, in seconds of the video. */
  time?: number;
  /** The storyboard tab open (plan, animatic, voice…). */
  workspace?: string;
}

/** What an answer did on the way, in order: the tools it called, and the pictures it drew. */
export type ChatPart =
  | { type: 'tool'; at: number; name: string; label: string; ok?: boolean; summary?: string }
  | { type: 'image'; at: number; src: string; caption: string; board?: string; asset?: string };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'note';
  at: number;
  text: string;
  parts?: ChatPart[];
  /** A message of the creator's: the page it was written on, and the pictures and files it carries. */
  context?: PageContext;
  images?: ChatImage[];
  files?: ChatFile[];
  /** An answer: the turn that wrote it, who wrote it, what it cost and how long it took. */
  turn?: string;
  engine?: ChatEngine;
  cost?: number;
  seconds?: number;
  error?: string;
  /** In a review loop's chat: the agent a message of the loop's is for (its task), or the agent that answered. */
  agent?: LoopAgent;
  /** A reviewer's task or answer: which of the loop's specialists it is (Specialist). */
  specialist?: Specialist;
  /**
   * A reviewer's task: the frames the loop drew for it (kept in the chat's images, in order), which go with the task
   * itself so it sees them without a call; what each shows is in the task's words.
   */
  frames?: ChatImage[];
  /** An answer that ends waiting on the creator: the choices it puts to them, shown as options to pick (or answer in their own words). */
  questions?: ChatQuestion[];
  /** A step of the chat's fix plan, put in by the app (not the creator's words): which one, of how many. */
  step?: { id: string; n: number; of: number };
}

/** The most steps a fix plan holds. */
export const MAX_PLAN_STEPS = 30;

/**
 * One job of a fix plan: the comments one change answers (overlapping ones, or ones about the same thing, together),
 * done as an answer of its own so it starts with a fresh context.
 */
export interface ChatPlanStep {
  id: string;
  title: string;
  /** What to change, in a few lines. */
  do: string;
  /** The comments it carries out: a timeline comment by its number, a review comment (a lesson's) by its id. */
  notes: (number | string)[];
  status: 'todo' | 'doing' | 'done' | 'skipped';
}

/**
 * Several comments fixed one job at a time: an answer reads them all and sets the steps (fix_plan), then the app runs
 * each step as an answer of its own and goes on to the next when one ends. It stops (paused, with why) at an error, a
 * stop, a question or a request waiting for the creator's OK, and goes on when they answer or say to.
 */
export interface ChatPlan {
  made: number;
  /** The board its comments are on. */
  board: string;
  steps: ChatPlanStep[];
  paused?: string;
  /** What it waits on: the creator deciding a request (it goes on once none waits), or their answer to a question (their next message). */
  waits?: 'ok' | 'answer';
}

/** The most questions one answer puts to the creator, and the most options each offers (besides their own words). */
export const MAX_QUESTIONS = 6;
export const MAX_OPTIONS = 5;

/**
 * A choice an answer leaves to the creator (the chat's ask tool): what it asks, a short label for it (a comment's
 * number, "Layout"), and the options it offers, the one it recommends first; the creator picks one (several when
 * multi) or writes their own, and their answers go back as their next message.
 */
export interface ChatQuestion {
  id: string;
  question: string;
  header?: string;
  options: { label: string; description?: string }[];
  multi?: boolean;
}

/** The creator's picks as their next message: one line per question, its label and what they chose. */
export function answersText(questions: ChatQuestion[], picked: Record<string, string[]>): string {
  return questions.flatMap(q => {
    const a = picked[q.id]?.map(x => x.trim()).filter(Boolean) ?? [];
    return a.length ? [`${q.header ?? q.question}: ${a.join('; ')}`] : [];
  }).join('\n');
}

/** The two agents of a review loop: one looks at the frames and comments on areas of them, the other carries the comments out. */
export type LoopAgent = 'reviewer' | 'fixer';
/**
 * The reviewer's specialists (2026-11-15), each a turn of its own with its own frames and eyes, and each judging only its
 * own comments: the teacher (does the scene explain, without sound: the cause and effect it shows, words against
 * picture, accuracy), the art director (the design language: one colour one meaning, the palette and finish, the same
 * thing drawn the same in every scene, the creator's pictures), staging (in 3D and in the frame: overlaps, floating,
 * clipped or torn words, tags off their things) and motion (between frames: pops, camera cuts, holds, time to read).
 * The teacher looks first; the others start once none of its comments is open (no polish on a scene that does not explain).
 */
export const SPECIALISTS = ['teacher', 'art', 'staging', 'motion'] as const;
export type Specialist = typeof SPECIALISTS[number];
export const SPECIALIST_LABEL: Record<Specialist, string> = { teacher: 'Teacher', art: 'Art director', staging: 'Staging', motion: 'Motion' };
/** The tag a specialist's comments begin with ("[Teacher] …"), which says whose it is to check. */
export const specialistTag = (s: Specialist) => `[${SPECIALIST_LABEL[s]}]`;
export const specialistOf = (text: string): Specialist | undefined => SPECIALISTS.find(s => text.startsWith(specialistTag(s)));
/** How many times the fixer works through the reviewer's comments at most; the reviewer checks once after the last. */
export const LOOP_ROUNDS = 3;

/**
 * A chapter reviewed and improved by two agents in turn (tools/chat/review-loop.ts), in a chat of its own: the reviewer
 * looks at each scene's important frames and leaves comments on areas of them (edit notes by NOTE_REVIEWER); the fixer
 * carries them out and answers each; the reviewer checks the fixes against its comments, accepting each or opening it
 * again, for one more round, at most LOOP_ROUNDS. Run by a process of its own, which outlives the API's restarts.
 */
export type LoopScope = 'scene' | 'chapter' | 'video';
/** The most pictures the creator gives a review loop as its target, and the most words of its aim. */
export const LOOP_REFS = 6;
export const MAX_LOOP_BRIEF = 2000;

export interface ChatLoop {
  kind: 'review';
  /** What it reviews: one scene, a chapter (left out on loops started before scopes), or the whole video. */
  scope?: LoopScope;
  /** The chapter, for a chapter's loop. */
  chapter?: string;
  /** Its scenes when it started, in order (a whole video's: those drawn by then). */
  scenes: string[];
  /**
   * The take it works on, when one version is reviewed rather than the takes that play: its scenes are those of the
   * scope it plays, the reviewer looks at it, and the fixer changes it alone (its graph, its own copies of parts, its own
   * turn of the look), never what the version that plays draws with too (the tools refuse it).
   */
  take?: string;
  /** The creator's aim for it, in their words: what the reviewer judges the frames against, besides their faults. */
  brief?: string;
  /** The pictures the creator gave as the target, kept in the chat's images. */
  refs?: ChatImage[];
  /** The specialists that review, in the order they look (SPECIALISTS); left out, all four. */
  specialists?: Specialist[];
  /** The specialists that have made their first review; the others review in a round still to come. */
  reviewed?: Specialist[];
  /** The round each specialist made its first review in: its rounds (max of them, fixes and their check) count from there,
   *  so a specialist that reviews after the teacher's comments are settled still gets its fixes. */
  reviewedIn?: Partial<Record<Specialist, number>>;
  /** The reviewer's own engine (it looks and judges, so it may be a stronger model than the fixer's); left out, the chat's. */
  reviewer?: ChatEngine;
  /** What it works on now, for the line under the chat: "chapter 2 of 9, Machine code and assembly". */
  on?: string;
  /** The round it is in, from 1: a round is a review (or a check of the fixes) and the fixes after it. */
  round: number;
  max: number;
  /** What it does now: the first review, the fixes, or a check of them. */
  step: 'review' | 'fix' | 'check';
  /** accepted: the reviewer has nothing open; rounds: out of rounds, with comments left open for the creator. */
  status: 'running' | 'accepted' | 'rounds' | 'stopped' | 'failed';
  pid?: number;
  started: number;
  ended?: number;
  error?: string;
}

/**
 * What a request of the chat's api reaches past the take a review loop on one version works on (ChatLoop.take), in
 * words, or null when it stays inside it: a write to that take's graph, its own parts or its own look (with its key), or
 * one that only adds (a still, a picture traced, frames drawn). Anything else the version that plays draws with too.
 */
export function pastTake(take: string, method: string, path: string, body: unknown): string | null {
  if (method === 'GET') return null;
  const bare = path.split('?')[0], what = /^\/api\/storyboards\/[^/]+\/motion\/(.+)$/.exec(bare)?.[1] ?? '', key = (body as { key?: unknown } | null | undefined)?.key;
  if (/^(ops|type|component|code|fork|local|overlay|scene-look|history\/restore)$/.test(what)) return key === take ? null : `a change to ${typeof key === 'string' && key ? key : 'the board\'s own'}`;
  return method === 'POST' && /^(still|compare|vector|vector\/parts|measure|[^/]+\/frames)$/.test(what) ? null : `${method} ${bare}`;
}

/** A request the chat may not make by itself: it runs when the creator approves it. */
export interface ChatApproval {
  id: string;
  turn: string;
  at: number;
  /** What it does, in the creator's words: "Redraw scene 12 in Two-Ink Riso". */
  title: string;
  why?: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: unknown;
  status: 'waiting' | 'running' | 'done' | 'failed' | 'declined';
  /** Ran without asking: the chat was set to run its requests by itself. */
  auto?: boolean;
  /** What the app answered, in short. */
  result?: string;
  decided?: number;
}

/** How a small change is taken back. */
export type ChatUndo =
  /**
   * A scene's edit: the whole scene before it and after it, put back whole while the scene is still as the edit left
   * it; otherwise its fields as they were, as an edit (which works anchored cue times out again).
   */
  | { kind: 'scene'; scene: string; edit: Record<string, unknown>; was?: StoryScene; after?: StoryScene }
  | { kind: 'assets'; remove: string[] }
  /** A scene's stills as they were (null: it had none). */
  | { kind: 'stills'; scene: string; was: SceneStills | null }
  | { kind: 'finding'; remove: string }
  /** A sketch made a scene's drawing in a look (code), or the chat's hand edit of it (hand): the drawing before it
   *  put back, or none if it had none. */
  | { kind: 'drawing'; look: string; scene: string; code: string; had: boolean; hand?: boolean }
  /** A look's shared code changed by hand: the scenes it changed put back while still as it left them, and its code
   *  before (null: it made it). */
  | { kind: 'shared'; look: string; id: string; code: string; was: string | null; scenes: { scene: string; code: string; joined?: boolean }[] }
  /** A comment left on the video's timeline (an edit note), by id. */
  | { kind: 'note'; remove: string }
  /** A chapter's theme as it was (null: it had none). */
  | { kind: 'theme'; chapter: string; was: ChapterTheme | null }
  /** A review comment answered (answer_note on a finding): reopened if the answer resolved it, its reply taken off if
   *  the answer was one. */
  | { kind: 'finding-edit'; id: string; reopen?: boolean; reply?: string }
  /** A timeline comment changed: its words, picture and done as they were. */
  | { kind: 'note-edit'; id: string; was: { text: string; image: string | null; images?: string[] | null; done: EditNote['done'] | null } }
  /** A decision the chat kept for every chat on its storyboard (tools/chat/decisions.ts): what it said before (null:
   *  the chat added it). */
  | { kind: 'decision'; scope: string; id: string; was: string | null }
  /** A motion graph changed by hand (edit_motion): each file it wrote as it was (null: it made it) and as it left it;
   *  put back only while still as the change left it. Paths are under storyboards/motion/. */
  | { kind: 'motion-files'; files: { path: string; was: KeptText; after: KeptText }[] };

/**
 * A file's text an undo puts back or compares with: kept in the chat's own folder (kept/<its sha-1>, each text once:
 * a change's after is the next one's was), so a motion graph's megabytes are not in the chat file once per change;
 * written inline by chats from before, null when there was no file.
 */
export type KeptText = string | { kept: string } | null;

/** A small change the chat made at once. */
export interface ChatChange {
  id: string;
  turn: string;
  at: number;
  board: string;
  /** "Scene 12, narration: tightened to two sentences". */
  what: string;
  undo: ChatUndo;
  undone?: number;
  /** Why taking it back failed, when it did. */
  error?: string;
}

export interface Chat {
  id: string;
  scope: string;
  title: string;
  at: number;
  updated: number;
  engine: ChatEngine;
  messages: ChatMessage[];
  approvals: ChatApproval[];
  changes: ChatChange[];
  /** What its answers cost together, in US dollars (an estimate on a subscription). */
  cost: number;
  /**
   * Runs its requests without asking (deleting still waits for the OK), and carries on by itself when a run it
   * started ends.
   */
  auto?: boolean;
  /** A review loop's chat: how it stands. */
  loop?: ChatLoop;
  /** Comments being fixed one step at a time (ChatPlan). */
  plan?: ChatPlan;
}

/** A request an auto chat still puts to the creator: anything that deletes. */
export const alwaysAsks = (method: string, path: string) => method === 'DELETE' || /\/(delete|remove)$/.test(path.split('?')[0]);

/**
 * A message the creator wrote to go later: at a time they picked, or once Claude's 5-hour window resets. Kept beside
 * the chat (scheduled.json, written by the API process alone). It goes when it is due and no answer is being written;
 * then it is followed: when its answer (or, in a chat that runs by itself, an answer after it) stops at the engine's
 * usage limit, that answer is tried again once the limit resets, up to MAX_RETRIES times. So a night's work carries on.
 */
export interface ChatScheduled {
  id: string;
  /** When it goes (ms). */
  at: number;
  made: number;
  text: string;
  context?: PageContext;
  images?: ChatImage[];
  files?: ChatFile[];
  /** Set for when the usage limit resets, rather than for a time. */
  reset?: boolean;
  /** Not a message: the answer the usage limit stopped, tried again (the how-many-th retry). */
  retry?: number;
  /** That answer: its turn, and what the engine said. */
  stopped?: { turn: string; error: string };
  /** Gone: its message is in the chat, and its answers are followed for the usage limit. */
  sent?: { at: number; turn: string };
}
/** How many times an answer stopped at the usage limit is tried again before the chat waits for the creator. */
export const MAX_RETRIES = 6;
/** How far ahead a message can be scheduled. */
export const MAX_SCHEDULE_MS = 7 * 864e5;

/** "03:31", "tomorrow 09:00", "Thu 09:00": when a scheduled message goes, as the chat says it. */
export function whenText(at: number, now = Date.now()): string {
  const d = new Date(at), time = d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(d) - day(new Date(now))) / 864e5);
  return days === 0 ? time : days === 1 ? `tomorrow ${time}` : `${d.toLocaleDateString(lang, { weekday: 'short' })} ${time}`;
}

export interface ChatSummary {
  id: string;
  scope: string;
  title: string;
  at: number;
  updated: number;
  messages: number;
  engine: ChatEngine;
  running: boolean;
  /** Approvals waiting for the creator. */
  waiting: number;
  auto?: boolean;
  /** Messages scheduled to go later, not gone yet. */
  scheduled?: number;
}

/** The answer being written now, as the page follows it. */
export interface ChatTurn {
  chat: string;
  turn: string;
  phase: 'starting' | 'working' | 'done' | 'failed' | 'stopped';
  pid?: number;
  started: number;
  finished?: number;
  /** The answer so far. */
  text: string;
  parts: ChatPart[];
  /** What the model is doing this moment: "thinking", "read @board:…". */
  doing?: string;
  error?: string;
}

/** What one effect line of a turn says (written by the chat's tool server as it works, read by the turn and the page). */
export type ChatEffect =
  | { type: 'part'; part: ChatPart }
  | { type: 'approval'; approval: ChatApproval }
  | { type: 'change'; change: ChatChange }
  /** The questions the answer ends on (ask): the last ones it put are the ones it shows. */
  | { type: 'questions'; questions: ChatQuestion[] }
  /** The fix plan set (its steps not done yet replaced), carried on, or dropped (fix_plan). */
  | { type: 'plan'; action: 'set'; board: string; steps: Pick<ChatPlanStep, 'title' | 'do' | 'notes'>[] }
  | { type: 'plan'; action: 'resume' | 'cancel' };

export interface ChatSend { text: string; context?: PageContext; engine?: ChatEngine; auto?: boolean }

/** A chat's title from its first message: its first line, cut at a word. */
export function titleOf(text: string): string {
  const line = text.replace(/@[^\s]+/g, m => m.replace(/^@(board:|machine:|t:|asset:|perspective:)?/, '').split('/').pop() ?? m).split('\n').find(l => l.trim())?.trim() ?? 'New chat';
  if (line.length <= 60) return line;
  const cut = line.slice(0, 60), space = cut.lastIndexOf(' ');
  return `${(space > 30 ? cut.slice(0, space) : cut).trim()}…`;
}

/** "2:14", "2:14.5", "1:02:03": a time in the video. */
export function timeText(seconds: number): string {
  const s = Math.max(0, seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s - h * 3600 - m * 60;
  const sec = Number.isInteger(Math.round(r * 10) / 10) ? String(Math.round(r)).padStart(2, '0') : (Math.round(r * 10) / 10).toFixed(1).padStart(4, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** "2:14", "134", "134.5" or "1:02:03" as seconds, or NaN. */
export function parseTime(text: string): number {
  const parts = text.trim().split(':');
  if (!parts.length || parts.length > 3 || parts.some(p => !/^\d+(?:\.\d+)?$/.test(p))) return NaN;
  return parts.reduce((n, p) => n * 60 + Number(p), 0);
}
