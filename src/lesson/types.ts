// A lesson as the player reads it (built from a lesson board by src/lesson/build.ts, or from the spike's files by
// showcases/spike/build.ts): its stage (a take of the studio's, as a module), the controls the learner owns, what is
// pinned to the world, and its steps.
import type { ComponentDef, Sequence } from '../mg/types.ts';

/** A control the learner holds: a value on stops, driving channels of the stage's parts ("node.channel"). */
export interface Knob {
  label: string;
  stops: string[];
  /** The channels it drives, 0 at the first stop and 1 at the last. The take may not drive them too. */
  drives: string[];
  start?: string;
  /** What the two ends mean, under the scale. */
  ends?: [string, string];
  /** A few words for each stop, shown by its readout ("12.5 mm opening"); the light it lets in when left out. */
  notes?: string[];
  /** How long a change takes (ms), eased in and out: a thing carried from one place to another. A detent's spring when left out. */
  ms?: number;
  /** How it is drawn: the scale of stops (the default); a timeline of stops with a play button (`playMs` a stop); a row of chips. */
  style?: 'scale' | 'timeline' | 'chips';
  playMs?: number;
  /** Where an explore lesson shows it: in its counters' card (a filter), not the dock. */
  at?: 'counters';
  /** Values drawn as an area chart over a timeline's track, one a stop (the atlas chrome's month scrubber). */
  chart?: number[];
  /** Notes over the chart at stops (an index, a few words): the season's peak, the winter's dip. */
  chartNotes?: { at: number; text: string }[];
  /** The sound a press of it makes: a detent's click a stop (the default), a soft mechanical toggle (chips' default), a pencil's tick a stop (a scrubbed timeline), none. */
  sound?: 'clicks' | 'toggle' | 'tick' | 'none';
}

/**
 * A label pinned to a point of a part (its userData.anchors), with a tip it opens: a hotspot. The tip opens from the
 * label (a button) and from a click on the part's pieces named in `hit` (the anchor's name when left out).
 */
export interface Pin {
  on: string; anchor: string; text: string; tip?: string; offset?: [number, number]; hit?: string[];
  /** An explore lesson's card in place of a tip: a title, a few facts, a line, and a button that opens a step. */
  card?: { title: string; rows?: [string, string][]; body?: string; button?: { label: string; go: string; tone?: 'amber' } };
  /** How its label looks: 'place' (a name on a map, no "i"), 'amber' (the followed shipment), 'shield' (a road's number, centred on its point); the atlas chrome's 'spot' (a hotspot) and 'office' (a glass label over an amber pin). */
  look?: 'place' | 'amber' | 'shield' | 'spot' | 'office' | 'station' | 'info';
  /**
   * The drafting skin's hotspot (look 'info'): a mark that pulses until it is opened (then a checked pin), opening a card
   * beside it. Its words may name knobs: {{knob}} is its stop, {{knob|a;b;c}} the item for its stop (commas when no semicolon). `art`: a small
   * drawing (inline SVG markup) in a ruled box; `actions`: buttons that set knobs ("Load this config") or open a step.
   */
  info?: { kicker?: string; title: string; body?: string; rows?: [string, string][]; stamp?: string; art?: string; actions?: { label: string; set?: Record<string, string>; go?: string }[]; /** the side its card opens on (right when there is room, by default; up: above the mark, its right edge near it) */ side?: 'left' | 'right' | 'up' };
  /** A channel held while the pin is hovered or its card is open ("studio.hl", 3): the part shows what it is about. */
  hl?: [string, number];
  /** A hotspot whose name shows only on hover (several close together on one thing). */
  quiet?: boolean;
  /** A camera lesson's numbered hotspot (camera.ts): its number in the label and in its tip's title; ticked once opened. */
  n?: number;
  /** Knob values put in when the pin is opened (a lens's cutaway opened by the hotspots of what is inside it). */
  set?: Record<string, string>;
  /** A station kept at an edge of the picture (the next stage, always in one place) rather than at its point. */
  edge?: 'right';
  /** A card that pops up over its label on hover (the atlas chrome's preview badge): a round photo (a path under the lesson's root), a name, a line, its status (a live dot). */
  badge?: { photo: string; title: string; line?: string; status?: string; open?: boolean };
  /** A step a click on it opens (a hub's diorama, an office's dossier). */
  go?: string;
  /**
   * The atlas chrome's hotspot (look 'spot'): a pulsing amber + on the point, opening a dark card with a photo and one
   * figure, `at` px from the point (the card's top left), joined to it by a line; `open` when the step opens.
   */
  spot?: { photo: string; value: string; label: string; at: [number, number]; open?: boolean };
  /** An office pin's photo, beside its label while its step is open (look 'office'). */
  thumb?: string;
}

/**
 * The drafting skin's inspector: a drawer of specs on a step's right, as a drawing's schedule: a kicker, a headline, its
 * words ({{knob}} as Pin.info's), a QC stamp, time against the site-built way (ours, theirs), rows of figures, and the
 * steps either side of it (a line of stations walked one by one).
 */
export interface Inspector {
  kicker?: string; title: string; body: string; stamp?: string;
  saved?: { ours: string; theirs: string; k?: number; label?: string };
  rows?: [string, string][];
  /** A knob of two stops shown as a pair of tabs in it (the model, its CAD drawing). */
  tabs?: string;
  prev?: { label: string; go: string }; next?: { label: string; go: string };
}

/** The atlas chrome's dossier: the drawer on a step's right (showcases/logistics/PLAN-v2.md). Paths under the lesson's root. */
export interface Dossier {
  /** The photo at its head, its status pill ("Charlotte Hub · CLT-04") and the live word after it (in emerald). */
  photo: string; pill?: string; status?: string;
  title: string; place?: string;
  /** Figures in a 2×2 grid (`row`: a row of three): a value, its unit, a label, a delta badge ("↓ 3m"). */
  kpis?: { value: string; unit?: string; label: string; delta?: string }[];
  row?: boolean;
  badges?: string[];
  /** Two lines over the year (peak, current), the current one's marker at a knob's stop. */
  chart?: { title: string; peak: number[]; current: number[]; labels?: [string, string]; knob?: string };
  /** A bento of tiles: a close-up whose blank screen (x, y, w, h as parts of the photo) shows a reading; a live line. */
  display?: { photo: string; screen: [number, number, number, number]; text: string; sub?: string; aspect?: number };
  live?: { title: string; status: string; caption: string; values: number[] };
  /** A person who answers for it: a portrait, a name, a role, a line in their words. */
  person?: { photo: string; name: string; role: string; quote: string };
  note?: string;
  /** Its buttons: each fires a cta (a quote form when its id starts quote, book, contact, schedule; a spec sheet's for spec). */
  buttons?: { label: string; id: string; tone?: 'amber' | 'outline' }[];
}

/** Numbers over the picture, read by knobs' stops from a table nested in the knobs' order (a month's row, a cargo's column). */
export interface Counter { label: string; knobs: string[]; values: unknown; unit?: string; decimals?: number; millions?: boolean; /** Written before the number ("$"), and the unit put tight after it ("k"). */ prefix?: string; tight?: boolean; /** A small line of its values over the first knob's stops, beside it (the atlas chrome). */ spark?: boolean; /** Its label by a knob's stop (one a stop), where what it counts changes with that knob. */ labelBy?: { knob: string; labels: string[] }; /** Its unit by a knob's stop, where that knob is one its values are read by (the sheet's units). */ unitBy?: { knob: string; units: string[] } }

/**
 * A journey: its stops in order (a step each), for the panel its steps show. The atlas chrome's case study: its chip's
 * `label`, its `route`, its last stop's call to action, and at each stop a photo of the handoff, a title, its figures.
 */
export interface Track {
  title: string; ref?: string; label?: string; route?: string; cta?: { label: string; id: string };
  stops: { step: string; place: string; short?: string; time: string; note?: string; title?: string; photo?: string; kpis?: { value: string; label: string }[] }[];
}

/**
 * What passes a step. A knob's goals are judged once the hand lets go and the value holds (`hold`, s), or, with
 * `capture`, when the learner presses Capture: passing through the answer never counts.
 */
export type Goal =
  /** Reach this many different stops, or every one of `stops`. */
  | { kind: 'visited'; knob: string; count?: number; stops?: string[] }
  | { kind: 'equals'; knob: string; value: string; hold?: number; capture?: boolean }
  /** Anywhere from one stop to another, both counted. */
  | { kind: 'range'; knob: string; from: string; to: string; hold?: number; capture?: boolean }
  /** A click on the node (or its pin opened). */
  | { kind: 'clicked'; on: string }
  /**
   * Answer cards, one per option: right when it is `answer`, or else the knob's stop now (set at random with `set`,
   * and not shown).
   */
  | { kind: 'choice'; knob?: string; answer?: string; options: string[]; explain?: Record<string, string> }
  /**
   * Things to find in the picture, one after another: each a pin (its text the word asked for, `audio` the word said),
   * found by a click on the pin's pieces of its part. A click on another item names that one.
   */
  | { kind: 'find'; items: { pin: string; audio?: string }[] }
  /** Every phrase card heard (or `count` of them). */
  | { kind: 'listen'; count?: number }
  /** The conversation (Step.dialogue) played through to its last line. */
  | { kind: 'dialogue' }
  /** The speech check (Step.speak) tried once. */
  | { kind: 'speak' }
  /** Every round of the step's game answered right. */
  | { kind: 'rounds' }
  /** Every sentence of the step built. */
  | { kind: 'build' }
  /** The live conversation's tasks done. */
  | { kind: 'talk' }
  /** An editorial step's own task (Step.ed) run to its end. */
  | { kind: 'flow' }
  /**
   * A budget: `start` less what each knob at its last stop takes away (`parts`, by knob) must come to `atMost` or under
   * (a bag's weight as things are taken out). Judged as it changes.
   */
  | { kind: 'total'; start: number; parts: Record<string, number>; atMost: number; unit?: string; label?: string };

/**
 * A spoken line, by id (Lesson.audio): its file in the asset folder, its words as the subtitle shows them, how long it
 * runs (s), and when each of those words is said ([start, end] s; null where it was not found).
 */
export interface Line { file: string; text: string; seconds: number; words?: ([number, number] | null)[] }

/**
 * A line said in a step (Lesson.audio), by `who` ("Check-in agent"); the learner's own when `you` (in a conversation, a
 * turn to hear and repeat). `move`: a move (Lesson.moves) played as it starts, the passport handed over. `hidden`: its
 * words kept back until the task is done (a listening task), a waveform shown instead.
 */
export interface Said {
  audio: string; who: string; you?: boolean; move?: string; hidden?: boolean;
  /** How the other side sounds (a face in its bubble): warm to a polite learner, cool to a rude one. */
  mood?: 'warm' | 'neutral' | 'cool';
  /** Something that happens as the line starts: a boarding pass printed and flown up to the header. */
  fx?: 'print';
  /** A coach's word on the learner's line (shown under it). */
  note?: string;
  /**
   * The learner's turn as a choice (in a conversation): each option a line of its own (heard, then said), the other
   * side's reply to it (in place of the next line) and how it sounds, a coach's note on the choice, the facts it sets
   * (the seat chosen), the points it earns.
   */
  choose?: { label: string; audio: string; reply?: string; mood?: 'warm' | 'neutral' | 'cool'; note?: string; sets?: Record<string, string>; points?: number }[];
}

/** A live conversation (tools/lesson-talk.ts): a character played by Claude Haiku, the learner typing; tasks to do in it. */
export interface Talk {
  /** Who the model plays, and the name on its bubble. */
  persona: string; who: string;
  situation: string;
  /** What the character knows and keeps to. */
  facts: string;
  /**
   * The tasks: `bonus` ones are not needed to pass; `sets` are facts earned when it is done (a time on the pass);
   * `model`, a line that does it (the microphone's demo "hears" it); `answer`, the character's reply to it when there is
   * no backend (an export with live conversations off: the learner picks the tasks' lines, the answers are these).
   */
  goals: { id: string; text: string; bonus?: boolean; sets?: Record<string, string>; model?: string; answer?: string }[];
  /** The character's first line: a recorded line's id (Lesson.audio), else words said by the browser's voice. */
  opening: string;
  suggestions?: string[];
  maxTurns?: number;
}

/** A round of a game: hear a line (one of several at random, its answer with it), tap the right chip. */
export interface Round {
  audio: string | string[];
  prompt: string;
  chips: string[];
  /** The right chip's place (one per line when there are several). */
  answer: number | number[];
  /** Said once it is answered right. */
  explain?: string;
  /** Chips as the parts of one word (syllables, letters), joined; else set apart (choices). */
  word?: boolean;
}

/** A sentence to build from tiles: the blunt way shown struck through, the polite one built, its line heard once right. */
export interface Build { from: string; tiles: string[]; extra?: string[]; audio: string; note?: string }

/** A card to hear and to say: its line (Lesson.audio), its sounds (/aɪl/), a note on saying it, the blunter way it replaces (struck through). */
export interface Phrase { audio: string; ipa?: string; note?: string; instead?: string }

/**
 * A short animation of channels only the lesson drives (never the take, never a knob): values over seconds, eased
 * between keys. A step plays moves when it opens (`enter`), while the learner has not touched it (`idle`, looping, let
 * go of on the first touch), or when its task is passed (`onPass`). Channels several moves drive add up.
 */
export interface Move { drives: string[]; keys: [number, number][]; loop?: boolean; hold?: boolean }

/**
 * A knob on the picture (the drafting skin): a dimension line from one of a part's points to another, a tick at each stop,
 * the stops' names beside it (every `every`th), a handle at the knob's stop (or at the part's point `now`, where the part
 * says it is) that is dragged along it. `side` puts the names on the line's left (-1) or right (1, the default).
 */
export interface Handle {
  knob: string; on: string; from: string; to: string; label?: string; now?: string; every?: number; side?: 1 | -1;
  /** Its title past the line's far end (`to`), not before its start. */
  titleEnd?: boolean;
  /** Milestones on the line: a mark at a stop that jumps there when pressed; the last one passed shows its title and words over the line ({{knob}} as Pin.info's). */
  marks?: { stop: string; title: string; label?: string; text?: string; /** what the mark and its caption show for it, in place of the stop (a number) */ tag?: string }[];
}

/**
 * A balloon on an assembly drawing (the drafting skin): a number and a name beside a part's named point, shown while the
 * part gives the point, filled while its handle's line stands at it (`stop`, on the handle of `knob`).
 */
export interface Balloon { on: string; anchor: string; n: string; text: string; knob?: string; stop?: string; side?: 'left' | 'right' }

/**
 * A drawing a part makes (its userData.drawings[name](ch), an SVG), laid over the picture as a sheet of its own while a
 * knob stands at a stop: the CAD of the module the step shows. Dragged to pan, the wheel zooms.
 */
export interface DrawnSheet { on: string; drawing: string; knob: string; stop: string; label?: string }

/**
 * A mark on the picture at a part's named point: sharp or soft by the knob's stop (sharp from `sharpFrom` to `sharpTo`).
 * In a camera lesson it is read from the picture itself (the point's depth against the focus and the stop): sharp, soft,
 * or blurred (melted away); `want` is what the step asks of it.
 */
export interface Reticle { on: string; anchor: string; label: string; sharpFrom?: string; sharpTo?: string; want?: 'sharp' | 'soft' | 'blurred'; /** its label over its mark, not under it (clear of a neighbour's) */ up?: boolean }

/**
 * A line of the agent's in her speech bubble (Lesson.audio): its words underlined (`mark`), lit (`hl`) or warned of
 * (`warn`); `amy`, the state she says it in (the stage's rig); `gloss`, words of it explained in a note over them.
 */
export interface EdLine { audio: string; mark?: string[]; hl?: string[]; warn?: string[]; amy?: string; gloss?: { words: string; text: string }[] }

/** A phrase the learner says: its model line (Lesson.audio), the stressed words marked, the voice's rise and fall. */
export interface EdPhrase {
  audio: string;
  /** Words with their stress written over them ("Lisbon." → "LIS-bon"); `tone` navy for a second one. */
  stress?: { word: string; mark: string; tone?: 'navy' }[];
  /** The intonation, as heights 0 … 1 along the line. */
  curve?: number[];
  /** Under which name the learner's recording is kept for the recap ("fly"). */
  rec?: string;
}

/**
 * An editorial step's layout and task (Lesson.chrome "editorial", src/lesson/editorial.ts), by `kind`: the queue (a
 * welcome and the way in); a phrase said to the agent (speak); an announcement and the board (board: minimal pairs,
 * the flight's row, its gate); polite requests built from tiles (build); a request said and granted (request); a bag
 * repacked under its limit (repack); a reply chosen and said (reply); questions asked aloud (ask); a last call caught
 * (call); the recap.
 */
export interface Ed {
  kind: 'queue' | 'speak' | 'board' | 'build' | 'request' | 'repack' | 'reply' | 'ask' | 'call' | 'recap';
  /** The step pill's words ("At the Desk"); the step's title when left out. */
  pill?: string;
  /** The sage pill's words on this step ("BA502 · 10:10"); the seat when left out. */
  chip?: string;
  /** The pass's button on this step: its words, and what it does (next: the way on; speak: the microphone; act: the step's own). */
  cta?: { label: string; kind?: 'next' | 'speak' | 'act'; then?: string };
  /** A word under the pass's button while it is the way on. */
  fine?: string;
  /** Where the agent's bubble is on the card (left, top, width px); none where she is not in the picture. */
  bubble?: [number, number, number];
  /** Her state as the step opens. */
  amy?: string;
  /** The agent's opening line. */
  say?: EdLine[];
  title?: string;
  // speak, request: the learner's phrase; what the agent answers; what is hers to hand over
  phrase?: EdPhrase;
  task?: string;
  reply?: EdLine; brisk?: EdLine; sets?: Record<string, string>;
  /** Things of the picture that say their word when tapped (a pin, its word's line). */
  props?: { pin: string; word: string }[];
  /** The fact the learner's own words are kept under ("said-window"). */
  said?: string;
  // board, call: an announcement
  audio?: string; label?: string;
  /** Pairs of sounds to compare, each side with its label, how it is said and its line. */
  pairs?: { a: { label: string; say: string; audio: string }; b: { label: string; say: string; audio: string } }[];
  /** The board's row to find (a region of the stage named row-<flight>), the words when another is tapped. */
  row?: { q: string; answer: string; wrong?: Record<string, string>; explain?: string; /** Every row that can be pressed (the answer and `wrong`'s when left out); the words hung under the board. */ rows?: string[]; tap?: string };
  questions?: { q: string; chips: string[]; answer: number; explain?: string; wrong?: string }[];
  /** The announcement's words that matter (lit sage) and those of another flight (greyed), once caught. */
  key?: string[]; dim?: string[];
  /** A time said two ways, to hear again. */
  drill?: { label: string; text: string; audio: string };
  // build
  sentences?: { from: string; tiles: string[]; extra?: string[]; audio: string; note?: string; use?: string; bracket?: [number, number]; rule?: string }[];
  softer?: string;
  /** The blunt way tried on the agent: the learner's line, her answer, the note. */
  blunt?: { label: string; audio: string; react: EdLine; note: string };
  // repack
  weight?: number; limit?: number; fee?: string;
  things?: { knob: string; label: string; kg: number; done?: string; flag?: string; fact?: Record<string, string>; say?: EdLine }[];
  /** Word partnerships to notice: each lit while the bag is over or within the limit, said when tapped. */
  vocab?: { text: string; audio: string; when: 'over' | 'under' }[];
  under?: EdLine;
  // reply
  /** The replies to choose and say: the agent's answer to each, why it is or is not the one, what a slip should have been. */
  replies?: { text: string; react?: EdLine; better?: string; why?: string }[];
  /** What the agent remembers from an earlier step (a fact at a value): her line, the note, the facts it changes. */
  callback?: { fact: string; is: string; line: EdLine; note: string; sets?: Record<string, string> };
  // ask
  /** The questions to ask aloud (a task of the step's talk by its id): the keywords shown when recalling, the model line, her recorded answer, the pins it puts on the map. */
  asks?: { id: string; keys: string[]; audio?: string; answer?: EdLine; pins?: string[] }[];
  /** The concourse's little map: its places (where, 0 … 1 across and down; the pin's words). */
  map?: { title: string; places: { id: string; label: string; at: [number, number]; note?: string }[] };
  fillers?: string[];
  // recap
  /** The phrases said, each with its model line and the learner's recording (EdPhrase.rec). */
  phrases?: { text: string; audio: string; rec?: string; fact?: string }[];
  /** Phrases to keep for review. */
  save?: { label: string; phrases: string[] };
  level?: string; again?: string;
}

export interface Step {
  id: string;
  title: string;
  /** An editorial lesson's layout and task for the step. */
  ed?: Ed;
  /** Where the step rests on the take's clock: moving to it plays the take there. */
  at: number;
  /** lab: the stage full width, the reading card over it, the controls docked below; split: a reading panel on the left. */
  layout: 'lab' | 'split';
  card?: { title: string; body: string };
  /** Where a lab step's card floats over the picture: its top left (the default) or its top right. */
  cardSide?: 'right';
  /** "after": the card waits until the task is done (try it first, then read why). */
  reveal?: 'after';
  prompt?: string;
  hint?: string;
  controls?: string[];
  pins?: string[];
  goal?: Goal;
  passed?: string;
  retry?: { below?: string; above?: string; other?: string };
  /** Knob values put in when the step is entered while its task is open (not when a saved place is restored); a list: one of them at random. */
  set?: Record<string, string | string[]>;
  checklist?: string[];
  xp?: number;
  cta?: { label: string; id: string };
  /** A second button on the last step, opening another step (a hidden one, as a sandbox). */
  secondary?: { label: string; go?: string; /** a call to action's id, in place of a step to open */ id?: string };
  end?: boolean;
  /** Not in the rail and not counted: reached only by a button's `go`. */
  hidden?: boolean;
  /** Moves (Lesson.moves) played when the step opens, while it is untouched, when its task is passed. */
  enter?: string[];
  idle?: string;
  onPass?: string[];
  /** A move played while the pointer is over a node (a lens's blades breathing as it is hovered). */
  hover?: { on: string; move: string };
  /** A round magnifier the learner drags over the picture (after: once the task is passed). */
  loupe?: { zoom?: number; size?: number; at?: [number, number]; after?: boolean };
  /** The picture at another stop of a knob beside the live one, split by a divider the learner drags. */
  compare?: { knob: string; with: string; after?: boolean; /** where its divider starts, as a fraction of the picture's width (.62) */ x?: number };
  /** A light meter for a knob: exposure values from its `zero` stop, one per stop (+ wider, − narrower). */
  meter?: { knob: string; zero: string };
  /** The knob turned by dragging round a part's axis (its anchor), by the wheel over it, or by ← → on its readout. */
  ring?: { knob: string; on: string; axis: string; deg?: number; rim?: string };
  /** The picture as a camera's viewfinder: corner marks, a thirds grid, the knob's stop as a badge, reticles. */
  viewfinder?: { knob?: string; grid?: boolean; badge?: boolean; reticles?: Reticle[] };
  /** Buttons that take the camera to other steps' views (by step id). */
  views?: { label: string; step: string }[];
  /** The ending: a ribbon, a trophy, the progress filling, the points counting up. */
  celebrate?: boolean;
  /** Lines said once the camera has arrived, in order: speech bubbles over the picture, their words lit as they are spoken. */
  say?: Said[];
  /** Lines said once the task is passed (the right answer said, the reply to it). */
  passSay?: Said[];
  /** A conversation in turns: the other side's lines played as bubbles, each of the learner's (`you`) heard and then a pause to say it. */
  dialogue?: Said[];
  /** Where speech bubbles point: a part's named point (the agent's place behind the desk); the picture's top when left out. */
  speaker?: { on: string; anchor: string; side?: 'left' | 'on'; below?: string };
  /** Phrases or words to hear and say, as a list in a split step's panel; the last one heard says its note under the list. */
  phrases?: Phrase[];
  /**
   * The speech check (a demo: nothing is listened to): the line to say, and the result it shows: a score, the words
   * marked (by their place in the line: good, or close with the tip), and a tip.
   */
  speak?: { audio: string; score: number; close?: number[]; tip?: string };
  /**
   * Things to move from one place to another (a suitcase's into a carry-on): a row each in a split step's panel, to tap;
   * each a knob of two stops (its first: where it starts), with a picture (an asset) and its weight (the total goal's part).
   */
  pack?: { from: string; to: string; items: { knob: string; label: string; img?: string }[]; at?: { on: string; anchor: string }; fee?: string };
  /** Pieces of the picture that turn a knob when clicked: a piece's name → the knob, and the stop it goes to (its other end when left out). */
  taps?: { on: string; map: Record<string, { knob: string; to?: string }> };
  /** Facts the learner earns when the step is passed (a seat, a gate), for a ticket to show; "{total}" is a total goal's sum. */
  sets?: Record<string, string>;
  /** The story's time as the step opens ("09:41"): the header counts down to the lesson's deadline. */
  clock?: string;
  /** Points for passing the step (half again on a first try). */
  points?: number;
  /** Confetti when the step is passed (or opens, on the last step). */
  confetti?: boolean;
  /** A game of rounds in the panel: hear, then tap the right chip. */
  rounds?: Round[];
  /** Sentences to build from word tiles. */
  build?: Build[];
  /** A live conversation with a character Claude plays. */
  talk?: Talk;
  /** A ticket of the facts (a boarding pass): its title, its fields (a fact's value, or a fixed one; `was`: the value it replaced, struck through), a stamp. */
  ticket?: { title: string; stamp?: string; from?: [string, string]; to?: [string, string]; fields: { label: string; value?: string; fact?: string; was?: string }[] };
  /** An explore lesson's step: a stop of a journey (Lesson.tracks), whose panel it shows. */
  track?: string;
  /** The move into it always plays from the step before, however far (a journey's leg): never a flight or a dissolve. */
  travel?: boolean;
  /** Its counters (Lesson.counters) show over the picture. */
  counters?: boolean;
  /** Facts under its card's title, as rows (a place's numbers). */
  facts?: [string, string][];
  /** The atlas chrome's drawer on the right: one dossier, or one for each stop of a knob. */
  dossier?: Dossier | { knob: string; each: Dossier[] };
  /**
   * The drafting skin's opening: the piece's title set large on the paper at the left over a close view (the left of the
   * picture washed back to paper), a primary button that opens a step and a second that fires a call to action (the
   * tour). A step with one shows no card, no way back, no marks.
   */
  opening?: { kicker?: string; title: string; body?: string; primary: { label: string; go: string }; secondary?: { label: string; id: string } };
  /** How long the flight into or out of this step takes (s), whatever Lesson.flight says (a slow pull back from an opening). */
  flight?: number;
  /** The drafting skin's drawer on the right: one sheet of specs, or one for each stop of a knob. */
  inspector?: Inspector | { knob: string; each: Inspector[] };
  /** Callouts on a model: a label at a place of the picture (frame px, its middle), a line to a part's point; hovering one holds a channel ("fleet.hl", 2). */
  callouts?: { on: string; anchor: string; text: string; at: [number, number]; tone?: 'amber' | 'cyan'; hl?: [string, number]; knob?: string; stops?: number[] }[];
  /** The drafting skin's controls drawn on the picture: a knob as a dimension line between two of a part's points. */
  handles?: Handle[];
  /** The drafting skin's numbered marks on an assembly's pieces while they are apart. */
  balloons?: Balloon[];
  /** The drafting skin's drawing over the picture (a module's CAD), while its knob says so. */
  sheet?: DrawnSheet;
  /** A turntable: the camera turned round a point by dragging the picture, to preset angles (degrees) by buttons, swaying gently while idle (`idle` degrees either way). */
  orbit?: { pivot: [number, number, number]; presets?: { label: string; deg: number }[]; idle?: number; zoom?: [number, number]; dolly?: number };
  /** Free looking on a step's view: dragging pans (`pan`, km either way at most) or turns (`turn`, degrees either way), the wheel zooms (`zoom`: the nearest and furthest, as parts of the view's distance). Reset when the step changes. */
  look?: { pan?: number; turn?: number; zoom?: [number, number] };
  /** A row of sibling views at the top left (the offices): a label, and each view's label and step. */
  switcher?: { label: string; items: { label: string; go: string; /** shown only while a knob stands at one of these stops (a module the home has) */ when?: { knob: string; stops: string[] } }[] };
  /** What the step waits for before its picture is whole (an asset path's part, as "models/charlotte"): a loading note shows until it lands. */
  needs?: string;
  /** Reached by a dissolve, not a flight (a place apart from the map: a studio). */
  arrive?: 'dissolve';
  /** What the step is about, for the quote form it opens (hub, origin, destination, lane). */
  context?: Record<string, string>;
  /** A camera lesson's (camera.ts): the focus point over a part's named point, confirmed with a beep as the camera settles. */
  af?: { on: string; anchor: string };
  /** A camera lesson's picture in picture: the photo another step's view shows, at the knobs' stops now (the lens's ring turned beside it). */
  pip?: { step: string; label?: string };
  /** A camera lesson's print on Capture: its verdict when the task is passed, and when it is not. */
  print?: { ok?: string; no?: string };
  /** Knob values put in every time the step opens, passed or not (the camera's mode, an aid switched off). */
  hold?: Record<string, string>;
  /** A second half of the step before it: it shares that step's number and its place in the rail. */
  sub?: boolean;
  /** A camera lesson's (camera.ts): a knob moved by dragging across a part (an iris opened and closed by a drag over the lens), a stop each `px`; `note`: the stop's note shown over the picture. */
  scrub?: { knob: string; on: string; px?: number; note?: boolean };
  /** A camera lesson's switches over the picture: each a knob of two stops (an aid: zebra stripes, the slice in focus, a cutaway); `tip`: what it shows, said under it while it is on. */
  switches?: { knob: string; label: string; tip?: string }[];
  /** A camera lesson's readout in the dock pressed toggles a knob of two stops (a caliper across the opening); `on`/`anchor`: where its measure is labelled on the picture. */
  caliper?: { knob: string; on: string; anchor: string };
  /** A camera lesson's picture taps: a tap on a node's things focuses there (the focus point moves, the blur follows). */
  tapFocus?: boolean;
  /** A camera lesson's exposure mode shown in its telemetry can be switched by the learner (M: the shutter locked; A: the camera compensates). */
  modes?: boolean;
  /** A camera lesson's reference to match: the step's own view at this stop, shown in the panel with no settings; after a capture it is wiped across the learner's own shot. */
  target?: { stop: string; label?: string; caption?: string; /** a knob of two stops that lays the reference over the live picture, half through */ ghost?: string };
  /**
   * A camera lesson's live checks beside the task: each holds while the reticles it names are as wanted (`reticles`: their
   * labels), the exposure stays within `ev` stops of balanced, or (`sweep`) the step's spinning thing turns no further than
   * its `sweep.max` while the shutter is open; `ok` and `no` are its words either way ({ev}: the exposure now; {shutter}:
   * the shutter speed; {deg}: the angle turned); `miss` is its sentence after a capture it failed, in place of `no`.
   */
  checks?: { label: string; reticles?: string[]; ev?: [number, number]; sweep?: boolean; miss?: string; ok: string; no: string; under?: string; over?: string }[];
  /** A camera lesson's shutter dial in the panel: how far a thing that spins `turns` times a second turns while the shutter is open, drawn with its `blades`; frozen up to `max` degrees. */
  sweep?: { turns: number; max: number; blades?: number; name?: string };
  /** A camera lesson's filmstrip in the panel: the keepers captured so far. */
  film?: boolean;
  /** A camera lesson's portfolio: the learner's keepers under the picture, two of them compared across a divider; `fill`: shots it makes itself for a step never captured (its id, the stop, a label). */
  portfolio?: { labels?: Record<string, string>; fill?: { step: string; stop: string; /** what it is focused on (mm), where the step opens focused elsewhere */ focus?: number }[]; /** each step's view by name: two photos of one view are wiped across each other, two of different views stand side by side */ views?: Record<string, string> };
  /** A camera lesson's second line under the task: what to try next, not needed to pass. */
  also?: string;
  /** Words under a pin-less step's dock (a camera lesson's strip): a line shown where a scale would be. */
  dockNote?: string;
}

export interface Lesson {
  id: string;
  title: string;
  /** The folder its paths (assets, parts' files) are relative to, from the lesson file. */
  root: string;
  stage: { module: string; frame: [number, number]; scene: { seq: Sequence; defs: Record<string, ComponentDef> } };
  /** Pictures by id, for parts that print them (globalThis.__ASSETS). */
  assets?: Record<string, string>;
  knobs: Record<string, Knob>;
  pins?: Record<string, Pin>;
  moves?: Record<string, Move>;
  /** Spoken lines and words, by id, loaded with the lesson. */
  audio?: Record<string, Line>;
  /**
   * The interface's colours by token (canvas, surface, subtle, border, ink, ink2, teal, teal-strong, teal-soft, blue,
   * amber, coral, mint, mint-soft): the design system the lesson wears; Optical Daylight's where left out.
   */
  theme?: Record<string, string>;
  /**
   * How the lesson is framed: "card", a header above the picture (the aperture lesson); "immersive", the picture fills
   * the card and the header, panels and controls float on it as frosted glass; "editorial", a 16:9 card: an ivory bar
   * over a full photo, warm cards on it, a paper boarding pass (editorial.ts).
   */
  chrome?: 'card' | 'immersive' | 'editorial' | 'atlas' | 'camera';
  /** The atlas chrome redrawn: "drafting", a drafting sheet (cream paper, ruled border, title-block bar, terracotta labels; drafting.ts). */
  skin?: 'drafting';
  /** The drafting skin's words: a line under the wordmark, the link back to the whole sheet, the loading screen's line. */
  drafting?: {
    tagline?: string; home?: string; loading?: string;
    /** A stamp in the title block ("CAD · SCALE 1:50") that toggles a knob of two stops (a blueprint mode). */
    stamp?: { text: string; knob: string };
    /** A SOUND: OFF / ON switch in the title block. */
    sound?: boolean;
    /** A units switch in the title block, in the sound switch's place: a knob of two stops, both named on it (the sound stays off). */
    units?: string;
    /** The knob whose far stops darken the paper (the evening): the words over the picture turn light. */
    night?: string;
  };
  /** How long a flight between two steps' views may take (s): its least and its most. */
  flight?: [number, number];
  /**
   * The card's size in CSS px, [width, height] (size.ts): the page scales it to the width it is given. Its chrome's own
   * (960 × 600, an editorial one 960 × 540) when left out. Panels keep their size; the picture takes the rest.
   */
  viewport?: [number, number];
  /** The card takes the shape of the place it is given (a full window): its height the viewport's (or 600), its width as the place's shape asks; a tall narrow place gets the narrow layout. */
  fill?: boolean;
  /**
   * Where a live conversation's lines go (Step.talk): an address, relative to the lesson file. The studio's own route when
   * left out; an export sets it to its server's, or `false` when it has none (the conversation plays from its tasks'
   * written answers). A `talk-endpoint` attribute on the player wins over both.
   */
  endpoints?: { talk?: string | false };
  /** A camera lesson's camera (camera.ts): its lens, its ISO, the shutter speed for each stop as it sets them itself, the speed locked (a meter's step), the knob that is its aperture. */
  camera?: {
    focal?: string; iso?: number; shutter?: string[]; locked?: string; knob?: string;
    /** The knob of two stops that is its exposure mode (A, M): at M the shutter is locked and the picture follows the stops. `zero`: the stop that is balanced at the locked speed. */
    mode?: string; zero?: string;
    /** The node a tap focuses on (Step.tapFocus), and the largest circles of confusion (as fractions of the picture's width) that still read sharp, and from which a thing reads blurred away. */
    scene?: string; sharp?: number; blurred?: number;
    /** The optics' node whose focus channel a tap sets ("fx.focus"), and its blur's law: coc (the largest circle, as a part of the picture's width), band (the thin slice kept sharp) and the widest stop's f-number. */
    focus?: string; coc?: number; band?: number; widest?: number;
    /** Knobs put back to their starts every time a step opens, unless the step holds them elsewhere (Step.hold): the camera's aids and its mode. */
    reset?: string[];
  };
  /** An editorial lesson's own things: the route (the bar's ends), the agent's name, her face (for a portrait), the pass. */
  editorial?: {
    route?: [string, string]; agent?: string;
    /** The pass: the flight, the seat before and after, the three goals on it (each ticked by a fact), its stamp. */
    pass?: { title: string; flight?: string; to?: string; seatWas?: string; seatNew?: string; stamp?: string; goals?: { text: string; fact: string; icon?: string }[] };
    /** The agent's states by name, as the stage's rig numbers them. */
    states?: string[];
    /** Who may check what the learner says (recognise.ts): an engine on their own device (the default), a service online as well ('any'), or nobody. */
    speech?: 'device' | 'any' | 'off';
    /** The lesson over: said so over the last step when its way on is pressed. */
    end?: { title: string; text?: string; again?: string; back?: string };
  };
  /** Any step opens at any time from the chapter menu (a pitch walks straight to a moment). */
  free?: boolean;
  /** The room's tone under the whole lesson: a looping file of the board's assets, quiet (0 … 1), silent while muted. */
  ambience?: { file: string; volume?: number };
  /** A time the story runs to ("Boarding", "10:10"): the header counts the steps' clocks down to it. */
  deadline?: { label: string; at: string };
  /**
   * 'explore': a piece to explore (a product's showcase), not a lesson: no rail, no score, no Continue; any step opens at
   * any time, a far one by flying the camera there; the header's back button returns to `home` (the first step).
   */
  mode?: 'explore';
  home?: string;
  /** The name over its counters (the carrier's), the lesson's title when left out. */
  brand?: string;
  /** 'off': it starts muted unless the visitor has chosen otherwise before (a piece on a company's site). */
  sound?: 'off';
  /** The atlas chrome's top bar: its tabs (each opens a step; one with no step is shown, not pressable) and its buttons (each fires a cta event). */
  nav?: { label: string; go?: string; match?: string }[];
  actions?: { label: string; id: string; tone?: 'dark' | 'outline' }[];
  /** Moves that always play (traffic on a map), whatever is touched: drawn about 30 times a second while nothing else moves. */
  ambient?: string[];
  counters?: Counter[];
  tracks?: Record<string, Track>;
  /** The atlas chrome's guided tour (its "tour" action): steps in order, each held so many seconds, a hotspot opened, a knob set; at the end the quote form when `quote`. */
  tour?: { step: string; hold: number; spot?: string; set?: Record<string, string>; title?: string; text?: string; quote?: boolean; /** a move played for this stop (in place of the step's idle one) */ play?: string }[];
  /** The atlas chrome's quote form: its title and line, the desks a request goes to (the first whose words match its context), the cargo and volume choices. */
  quote?: {
    title: string; intro?: string; desks: { name: string; match: string[] }[]; cargo: string[]; volumes?: string[];
    /** The form's own words for its fields (company, email, origin, destination, cargo, volume, send, reply); an empty one leaves its field out. */
    labels?: Record<string, string>;
    /**
     * A live estimate over the form, from the knobs: rows of a label, words ({{knob}} as Pin.info's) and a cost (a table
     * read by the knobs in order, as a counter's; 0 or none: "Included"; `plus`: shown as an extra), and the total of the
     * costs as a range (`spread` [low, high] as fractions of it) with a line of what it leaves out.
     */
    estimate?: { title?: string; rows: { label: string; text: string; cost?: { knobs: string[]; values: unknown }; plus?: boolean; est?: boolean }[]; total: { label: string; spread: [number, number]; note?: string } };
    /** What it is filled with from the knobs: its context's key → a knob's name (the cargo select picks the stop named by `cargo`). */
    knobs?: Record<string, string>;
  };
  steps: Step[];
}

/** Where a learner is: one plain object, saved as it changes. */
export interface State {
  v: 1;
  step: string;
  /** Each knob's stop. */
  knobs: Record<string, number>;
  passed: string[];
  /** The stops reached by the learner's own hand, by step. */
  visited: Record<string, number[]>;
  attempts: Record<string, number>;
  started: number;
  completed?: number;
  /** By step: the pins found, the phrases heard. */
  found?: Record<string, string[]>;
  heard?: Record<string, string[]>;
  /** What the learner has earned (Step.sets). */
  facts?: Record<string, string>;
  /** Turns said aloud (an editorial lesson's recap counts them). */
  spoken?: number;
  /** A camera lesson's keepers: the step each was shot in, the knobs' stops and the focus it was shot with (the photo is drawn again from these). */
  shots?: { step: string; knobs: Record<string, number>; focus?: number; ok: boolean }[];
  /** A camera lesson's hotspots opened, by step. */
  seen?: Record<string, string[]>;
  /** Points, the run of right answers now, and the longest run. */
  score?: number;
  streak?: number;
  best?: number;
}

export type LessonEventType = 'ready' | 'step-started' | 'input' | 'attempt' | 'step-passed' | 'completed' | 'cta' | 'reset' | 'hint' | 'hotspot' | 'view';
export interface LessonEventDetail { type: LessonEventType; lesson: string; step: string; at: number; [k: string]: unknown }
