# Programming Languages v3: build brief

For whoever builds the video (Opus). The plan was written on 2026-11-11 and lives in the board; this page says how to
build it and what to reuse. It does not repeat the script.

## What v3 is

The viewer likes this very video (the count goes 41 → 42). That one like is followed down through a phone taken apart
on a sheet of graph paper, to the patterns its chip understands, and back up through every family of languages. Each
chapter: where the like meets the language, its one idea shown working, its cost shown breaking, then its card in
"the stack". About 14 minutes, 38 scenes, 11 chapters.

It replaces v2's row of eight sockets, the pixel fire and the one-shot staging. The creator's reasons, from the review
of v2: the opening showed nothing to stay for, only the camera moved, new ideas arrived as labelled boxes, and type was
too small for a phone. v3 is judged on those four things first.

## The 15-minute rewrite (2026-11-12)

The creator rewrote the script at 15 minutes and 40 scenes (voiced at 13:34, Kokoro af_heart 0.82, 152 words a
minute). The 10:49 cut told seven mechanisms in one sentence each; the new cut shows each one working or failing:
jumps by row number breaking when rows are inserted (assembly), scratchpad rows versus lockers (why C needs pointers),
a C++ call compiled away into plain C, and templates, bytecode and runtimes, Swift's reference counter and Go's
scheduler, Rust freeing at the end of a scope, and immutable pipelines. The plan is data in `scripts/v3-plan.mjs`
(`put` writes it, `restore` puts the visual notes back if a voice run cuts them, `check` prints the lengths). The board,
its parts and its desk stay; the takes of chapters 2–11 are superseded and get rebuilt on the new words.

The look changed with it (the creator's Switch teardown page and their blue blueprint picture):

- **Blueprint blue.** A blue sheet with a faint pale grid; ink is pale. Hardware stays 3D in real colours. Flat
  drawings come in two kinds: blueprint line drawings, and flat filled illustrations with dimension lines and arrows.
- **Type is split.** Explanation (headings, callouts, notes, panels) is flat to the screen; a label that belongs to a
  part or a cell lies on that face in perspective. This replaces "all type flat to the screen".
- **Horizontal explodes.** The phone lies flat for the tap, then stands up and comes apart sideways into three standing
  layers, each a language: display (Swift), logic board with the SoC (C and C++), and the bottom layer, the case with
  its battery, camera module, USB-C port, 5G modem and Wi-Fi module (assembly, for driver-like code). No glass layer.
  Everything else that opens slides apart sideways too.
- **3D → flat by camera move.** Where a flat drawing explains better (Core 1, the memory array, the crate, the index
  tree, the GPU block), the camera goes square-on and the object itself becomes the drawing. Never a drawing from
  nowhere.

The rules are in the board's decisions file; the brief's notes say the same for the planner.

How it is built (chapter 1 done as the pilot, 2026-11-12):

- **The look's turn** is data in the repo: `scripts/v3-look.mjs` (palette, tune; `apply` keeps it as the board's turn)
  and `scripts/v3-look-turn.js` (its code: the blue paper, only orange glows, `ink(…, {face: true})` to lift a print's
  words to the screen, the flat-drawing helpers `bpLine`, `bpArrow`, `bpDim`, `bpHatch`, `bpBox`, navy number discs).
- **The phone** (`phone.js`): channels `stand` (lying → standing on its bottom edge, leaning back 18°) and `open`
  (sideways apart, display two steps, board one); `chip` slides the LPDDR5 package off the SoC and out to the side;
  `modem` lights the modem, Wi-Fi and antenna. `phonePoint` / `at3` in `scripts/v3-desk.mjs` mirror its geometry, so a
  take can follow any point of any layer (the like's dot rides the page while the phone stands and opens).
- **3D → flat** is a part's own channel: `silicon.flat` sinks the solid die into the paper while its blueprint drawing,
  at the same coordinates, comes up through it; Core 1 in the drawing is driven by the same channels (cells, path, op,
  a, b, res). Pair it with a camera move to square-on (pitch 88).
- **Chapter 1's take** is `scripts/v3-hook.mjs` (`node scripts/v3-takes.mjs write hook`); the key stills are
  `node scripts/v3-desk.mjs save tap teardown chip-open die-3d die-mid die-flat stack` ("Blueprint 1 … 5" on the board).
  Only chapter 1 plays a take; chapters 2–11 show the plan until they are rebuilt (their old takes are still stored).

## Where everything is

| What | Where |
|---|---|
| The plan: narration, cues on words, composition, labels, purpose per scene | board `every-programming-language-explained-v3` (`storyboards/…-v3.json`) |
| The things of the world and their states | the board's `entities` |
| Key frames, continuity, open questions | the board's `production` |
| Direction and the facts to check | the board's `brief.notes`, `brief.facts` |
| Standing rules (16), which the in-app chat is given on every answer | `renders/chats/every-programming-language-explained-v3/decisions.json` |
| Style references, compare only | assets `ref-teardown-infographic-game-boy`, `ref-teardown-infographic-switch` |
| Logos already copied from v2 (26) | the board's assets |
| v2's 3D code, the stock to start from | `storyboards/motion/every-programming-language-explained-v2/*.js`, and the light take's own copies in `…/four-codes@light/` |

Each scene's `visuals` line starts with its time and the words it lands on (`On "…":`); `beats` carry the narration
part. Clips start on those words.

## The desk

One stage for the whole video, seen isometric with a long lens. Everything is on it from the frame it first appears,
and only changes state.

- **Centre:** the phone. It lies whole for the opening, then comes apart in five layers (glass, display, frame with
  battery, logic board, back shell) and stays apart until the finale closes it.
- **Right of the phone:** the detail views. The chip opens on the logic board (shield, memory package, lid), and its
  silicon is drawn out along two projection lines and set on the paper enlarged; the memory package follows and
  unfolds into the memory table. All chip-level explaining happens here. It is the same model moved and scaled, not a
  copy.
- **Front:** code cards and the compiler, printed on the paper.
- **Left:** the stack, a column of trade cards (eight floors, the fourth two cards wide, one tall card beside it).
- **Upper right:** the phone inset, a flat drawing of what the viewer would see on the screen.
- **Far right:** the data-centre inset, joined to the phone's antenna by a dotted line. It unfolds into the database
  table, the model and the field of GPU blocks. Flat ink only.

The last-but-one scene shows all of this in one frame with the like's dot running through it, so lay the desk out for
that frame first.

## The look

Make a new library look, `library/looks3d/teardown`, and make the board a motion graph in it
(`POST …/motion/look {look: {library: "teardown", dim: "3d"}}`).

- Start from Black Studio's render code (`library/looks3d/black-studio/look.js`: materials, edges, depth of field,
  knobs) and the light take's turn of it (`sequences["four-codes@light"].look` in v2's motion file: the cream palette
  and the even outline pass).
- The ground is paper with a grid, not an endless board: Graph Paper Board has both the grid and ink callouts
  (`library/looks3d/graph-paper-board/look.js`, `labels.js`).
- Hardware is neutral, and the logic board must separate clearly from the paper (v2's light take failed on this: board,
  parts and copper sat at one brightness). Orange is the like, red is wrong, green is fixed; logos keep their colours.
- A highlight is the accent colour with the rest dimmed. No glow on this look.
- Colours come from the palette only. v2's light take recoloured the finished frame in a last pass, so palette changes
  did nothing there; do not carry that over.

## Parts: what to reuse

| v3 part | Start from (v2) | What changes |
|---|---|---|
| Processor package | `qfp` (opens in stacked order) | add the shield and the memory package as layers; a phone chip has no legs |
| Silicon | `die` (cores round a cache band; Core 1's readable datapath and its channels) | six cores and one block of tiny identical cores (the GPU: a lit wave, a rule stamped on all at once); ADD / SUBTRACT with 41 and 1 through params; five large labels, not eleven |
| Memory table | `ram` (rows of eight cells with addresses) | blocks with a tint and a label, the 28-cell crate, values in rows |
| Bit cells | `byte`, `move`, `packet` | as they are: lit or dark, no digits |
| The like's dot, buses | `bus`, `sparks`, `trace` | one orange dot; short buses between detail views |
| Counter plate | `ip` | shows a row number |
| Coding sheet, assembler, listing | `sheet`, `assembler`, `listing` (light copies) | larger cells and type; the assembler shows its lookup |
| Code cards, spec cards, numerals | `screen` (its text drawing), `caption` | a plain paper card, six lines at most; drop panes, boot and fire |
| Logic board | light `mobo`, `populate`, `routes`, `silk` | a phone board: small, dense, real parts (processor under its shield, storage, radio, power) |
| Phone | new (`phone` in v2 is only a sketch) | five layers with one `open` channel; the display draws this video's page (count and thumb fill as channels) |
| Phone inset | new | the same drawing function as the phone's display |

New flat mechanisms, printed on the paper: the note, the compiler (three stages, two exits, later one more stage and a
gate), the runtime rail with its inspector, the frame strip, the JavaScript engine, the runner and its queue, the
database table with its index and planner, the lanes and podium, the model's grid of weights, the stack, the
data-centre inset. Build them as a small family that shares one drawing kit, not as one large part.

Not carried over: `fire`, `galaxy`, `scope`, `strata`, `beam`, `shell`, `crowd`, `estate`, `fanout`, `gate`, `alu`,
`multicore`, `code`, `chip`.

Logos still to fetch (Wikimedia Commons or the owner's site): Arm, Intel, MySQL, Firefox, and Ruby if the Python card
shows siblings.

## How a scene has to work

The decisions file is the rule book; these are the ones that failed in v2.

- **An event on the word.** Each cue in the plan is something that changes state or goes wrong. If a stretch is only
  the camera moving over a still picture, it is not built yet.
- **Mechanisms, not boxes.** The assembler takes a word in and gives cells out. The compiler cuts, hangs a tree,
  flattens, and sends cells out by two exits. If a part could be replaced by a rectangle with its name on it, redo it.
- **State from channels alone.** A part draws the same picture for the same channel values at any time. v2's bus and
  die did not, so stills and review frames showed no signal and an empty RESULT.
- **Phone test.** Look at frames 400 px wide. What must be read, reads.
- **One picture per idea.** The note, the frame strip, the memory table and the lost-like counter come back in later
  chapters exactly as they first looked.

## Order of work

1. **Look and key frames.** The look, then the eight frames in `production.heroShots` as stills (`still3d`), each
   beside a reference. Include the opening both ways (the phone coming apart, and a dive through the glass): the
   creator was unsure. Nothing is animated until the creator has picked.
   *Done 2026-11-11, waiting for the creator's pick:* look `library/looks3d/teardown`; 14 parts made by hand beside the
   graph (phone, silicon, memtable, note, codecard, numeral, inset, stack, pixels, strip, callout, route, like,
   datacentre); the desk and the nine stills (`Key frame 1 … 8`, plus `2b`, the dive) in `scripts/v3-desk.mjs`
   (`node scripts/v3-desk.mjs probe|save <shot|all>`). The tap is shown on the screen alone (thumb fills, ripple,
   41 → 42, the dot): no finger, by the creator's call.
   *2026-11-12, overnight:* the creator chose the teardown opening and asked for the whole video at once, one reviewer
   pass per chapter. All 11 chapters are takes (one shot each, `<first scene>@ch`), written by
   `node scripts/v3-takes.mjs write <chapter|all>` from `scripts/v3-chapters.mjs` on the desk in `scripts/v3-desk.mjs`;
   frames with `… frames <chapter>` and `scripts/v3-sheet.sh <chapter>`; one Fable reviewer pass with
   `… review <chapter>` (stopped before its fixer; the comments fixed by hand). Voice: Kokoro af_heart at 0.82
   (about 156 words a minute, AI Explained's pace + 3%), word-aligned.
2. **The opening as a pilot.** One take for the `hook` chapter (4 scenes, about a minute), with the voice (Kokoro
   `af_heart` at 0.8). Watch it with the sound off, then on. The creator decides here whether the direction holds.
3. **One take per chapter**, in order. Parts as stills first, then the take, then a review loop held to that take
   with the Fable reviewer. Cut between chapters on the stack.
4. **The finale**, then the whole video once through, the facts in the brief checked, and the creator's own voice.

Keep the desk's layout (positions of every instance) as data in one script in the repo and write the takes from it.
v2's staging scripts lived in a session's scratch folder and were lost.

## Traps

- Editing anything under `tools/` or `src/` restarts the API and kills running jobs. Check for runs first.
- Parts written by hand are marked made by hand, so the component job does not rewrite them.
- To read a value a picture cannot show (materials, a composed shader), use `still3d`'s `probe`. Never paint it onto a
  still.
- Years in narration are written in words; the voice reads digits as a quantity.
- Do not export the video after each change. Look at frames.
- Other sessions edit this checkout. Commit your own files to main; never stash or reset.

## The opening is done when

- With the sound off, someone who has not seen it can say what happened in each of the four scenes.
- With the frame 400 px wide, every label and numeral reads.
- The like's dot can be followed by eye from the glass to RESULT.
- The stack's empty outlines make it plain how much is to come.

## Style finalized: field manual (2026-11-13)

The creator picked the final look from three references: their 10 s animated teardown (cream paper, inked isometric parts, orange tap rings, teal packet to a server drawer), an "anatomy of a horizontally split phone" page (palette, details, overall style), and a dark picture for its plain server and boxed tags.

- **Look** (`scripts/v3-look.mjs`, `scripts/v3-look-turn.js`): cream paper backdrop (TUNE.backdrop 7, the other presets stay in the look panel's list), the teardown look's ink line on every part (edge 1), even matte light, warm studio reflections, no grade. Palette from the video: green board with gold traces, slate case, charcoal chips and die; coral `#ff6a3d` for the like, teal `#2fd3b0` (`P.net`) for the network. Only those two glow.
- **Tags** (`callout.js`): logo + name in a thin rounded box on a cream card, flat to the screen, a thin line to a dot.
- **Server** (`datacentre.js`): three plain charcoal units; `lit` slides the middle one out as a drawer glowing teal. The road (`beam` with `col: 'net'`) rises beside the stack into the drawer.
- **Overlay** (`scripts/v3-takes.mjs`): notes in dark ink on cream cards (`leadOn` holds a leader until its camera arrives, leaders have a cream halo); the stack's floors filled in the anatomy page's muted colours.

Later the same day: no blueprint on blue anywhere. Blueprint marks are only extra ink on the cream paper. Abstract mechanisms are 3D isometric illustrations standing on cream, reached through the camera.

- **ALU** (`gates.js`, at `DESK.alu`, far out on clear paper): the creator's "3D logic gate cascade" reference. A sage slab in three tiers, eight switches (coral on, slate off), cream gates, gold ADD/SUB, a RESULT display with LED digits, coral trace bundles. Channels: `build`, `path` 0→3, `a`/`b`/`res`, `op`, `pat`, `flip`. Ink dimension lines and two gate schematics lie on the paper round it.
- **Into the core and out** (overlay `iris` panel): the paper's cream opens as a circle from Core 1 at the micro view, the camera cuts to the cascade under it, and the cream clears. On "Nobody" it comes back, the camera cuts to the micro view, and the cream closes into Core 1 before the pull-out.
- **Stack** (`tower.js`, at `DESK.tower`, where the phone lay): the creator's exploded-tower reference. Board and chip, machine code, assembly, C/C++/Rust, glass managed/JS-TS/Python/SQL, and the GPU tower. The phone closes, lifts (`at.y`) and lies on top as the floors drop in (`built` 0→8). The `climb` beam runs from the chip to the like button, and `lit` rings each floor as the like passes it.
- **Ground** (`v3-look-turn.js`): the paper writes no depth, and the shadow plane has a depth offset. Only 0.03 mm apart, they fought in the depth buffer on wide shots, so shadows flickered in bands.
