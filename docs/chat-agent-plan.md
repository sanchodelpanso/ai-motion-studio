# The project as files: a chat that works as fast as Claude Code

Plan, 14 November 2026. Not built yet. Follows `docs/chat-plan.md` (the chat as it is) and `docs/motion-graph-plan.md`.

## Why

Three chat runs on chapter 2 of *Every Programming Language Explained, v3* took 68 minutes and about $23 for changes
Claude Code makes in a fraction of that. The traces (`renders/agent-runs/20261114-*`) show tools took 8–19 s per run;
the rest was the model writing, at its usual ~100 tokens/s. What it wrote too much of:

| Cause | What happened |
|---|---|
| Walls found by hitting them | No shell. `span` and `made` read-only in a shot's file. A take of one scene inside a shot refused (409) after it was written. A placed part can't gain a param. `remember` capped at 600 characters. |
| Typing in place of copying | No file copy: 63 KB typed to turn a take's own part into a board part. |
| Files too big | One part is one file (memcore 62 KB). One shot is one file for a chapter (75 KB, half whitespace: every number on its own line, so three edits missed). |
| Cold starts | Each turn reads ~200 KB to find its way and carries it in every later step. |

Baselines to beat: "fix 12 comments on scene 5" 24 min, $6.96, 92 steps; "scenes 6–9 on scene 5's desk" 39 min,
$13.88, 162 steps, 8 refusals.

## Decisions (the creator's, 14 November)

1. **The chat works inside the project folder only.** No access to the app's source: the packaged app has none, and
   the chat must work the same there. What it needs to know about the engine is written into the folder as reference
   files.
2. **The files are the store**, not a copy of it. The app, the chat and Claude Code work on the same files.
3. **Only three boards migrate:** `every-programming-language-explained-v3`, `the-blind-photographer-of-berlin`,
   `every-type-of-computer-memory-explained`, and boards made after. Older boards stay in the old format, read as
   today, never rewritten.
4. **Every job ends as a version** in the app's own versions (not git).

## 1. The store: one folder per board

`storyboards/motion/<board>/` becomes the whole motion store; `storyboards/motion/<board>.json` goes away for
migrated boards (kept once as `<board>.v1.json`).

```
project.json                     format: 2, the look it started from, play (scene → take), the look's turn
MAP.md                           the project's map of itself (section 3; generated)
look/style.js                    the video's look
parts/<type>/part.json           about, size, params, channels, files (their order)
parts/<type>/*.js                the part's code, split by object: layout.js, memory.js, cpu.js, buses.js …
parts/<type>/scenes/<NN-scene>.js   what one scene alone makes the part do
takes/<key>/take.json            scene, span, length, dim, transition, instances (the camera first), made
takes/<key>/<NN-scene>.clips.jsonl  that scene's clips, one per line
takes/<key>/parts/<type>/…       a take's own part
takes/<key>/overlay.js
stills/<id>.json, stills/<id>.js  a 3D still and its code
plan/scenes/NN-<scene>.json      the plan, as today: a file the app writes out, applied as a plan revision
voice/<scene>.txt, ref/*.md      read-only: the words with times; the graph format, the look's helpers with their
                                 signatures, the part contract, the commands
.scratch/                        frames, probes, scripts: never part of a version
.versions/                       versions.jsonl and blobs
```

- **One gate.** `readMotion`, `writeMotion` and `updateMotion` in `tools/motion/store.ts` are the only readers and
  writers. For a format-2 board they assemble the same `MotionDoc` from the folder (cached by file times) and write
  back only the files that changed. Pages, players, export and the ops log see no difference.
- **A part's files are joined** in `part.json`'s order into the one source the engine compiles today: no import
  system, one scope. A table of offsets turns an error's line back into file and line.
- **Clips by scene.** A clip goes in the file of the scene its word is in, or the scene its time falls in. The clock
  stays the take's, as today; each file's first line gives its scene's start on it. One clip per line, no defaults
  written.
- **Scripts that write the JSON directly** (`scripts/v3-*.mjs`, `scripts/memory-board.mjs`, `scripts/mg-chapter.ts`)
  go through the store or the API.
- **Migration:** `scripts/migrate-project.ts <board>`. Checked two ways: the doc assembled from the folder equals the
  old one, and sample frames of every played take are the same before and after.

After the move, memcore is split by hand into layout, memory, CPU, buses, tokens and one file per scene of chapter 2.
A bus-label fix then reads about 8 KB, not 90 KB.

## 2. The chat on the folder

- **Tools:** the CLI's own Read, Edit, Write, Glob, Grep and **a shell**, with the board's folder as working
  directory. Writes are held to that folder by the CLI's sandbox; nothing outside it is readable but what the shell
  needs to run. Scripts, copies and moves cost nothing.
- **`studio`**, a command on the run's PATH, a thin client of the local API (the same in the packaged app):
  `frames <take> <times…>` (JPEGs into `.scratch/`, opened with Read), `check [paths]`, `commit -m`, `versions`,
  `where <words>`, `at <scene> <seconds>`, `words <scene>`, `promote <take> <type>` (a take's own part made the
  board's: a server-side copy), `take new|copy|play`.
- **The MCP tools stay** for what has a face in the chat: `ask`, `comment`, `answer_note`, `remember` (longer notes
  trimmed, not refused), `look_at`, `still3d`. Probes go to `.scratch/`, not into the board's assets.
- **The guide shrinks:** the rules that exist only to steer round the walls go; `ref/` holds what the source used to
  explain.

## 3. The map

`MAP.md`, regenerated on every write, small enough for every prompt (the whole board in short, the scene the creator
is on in full):

- each scene: when it plays, its take, its clips file, the parts placed in it;
- each part: its files with sizes, its functions with line numbers, its channels, which clips drive each channel,
  which scenes and takes use it (what an edit touches);
- the rules as facts on the thing they hold for: "scenes 5–9 are one shot: change `takes/in-memory@ch/`".

Two questions answered by command instead of by reading: `studio where "ADDRESS BUS"` (file, line, the scenes and
times it shows) and `studio at in-memory 9.05` (the clips running and every channel's value at that moment).

## 4. Versions that never refuse

- **Live files, last good build.** The app plays the files as they are. A part that fails to compile, or a graph
  that fails its check, keeps its last good build on screen and is flagged; nothing half-written breaks the page.
- **A version is a snapshot of what changed** (by hash, however it changed: shell included), made by `commit` and
  by itself when a turn ends. Take back and revert put files back, as now.
- **Checks report, never block.** `studio check` runs at any time, cheaply, before anything long is written; a
  version carries its open problems. Which take plays still changes only when asked.
- **Fewer rules:** `span` and `made` are ordinary fields (a span must be scenes in a row); a placed part can gain a
  param (its default fills in).

## Order

1. **Done 14 November.** The store and the migration of the three boards: no change on screen (see *Step 1 as built*).
2. **Done 14 November.** The split: code beside its part or take, memcore in six files, a shot's clips by scene (see *Step 2 as built*).
3. **Done 14 November.** The chat on the folder: shell, `studio`, `.studio/` references, live files with last good
   build, versions by themselves (see *Step 3 as built*). The guide is not shortened yet.
4. **Done 14 November.** The map, `where` and `at` (see *Step 4 as built*).
5. Measure on a copy of v3: the two baseline jobs again. Targets: under 10 minutes and $3 each, no refusals, under
   60 KB read.

The store comes first because every later step is written against where the files end up.

## Step 1 as built (14 November)

- `tools/motion/project-files.ts`: the format, pure (node built-ins only, so `scripts/*.mjs` import it as it is on
  Node 24). A large field of the graph is replaced, where it stood, by where it is kept: `{"$files": "takes/*/take.json",
  "order": […]}`, `{"$file": "look/patch.json"}`, `{"$lines": "look/history.jsonl"}`; each item's file names its key as
  `"$name"`. Read back, the graph is exactly the old one (same keys, same order). Lists of objects are one per line;
  texts are cached by size and time, so a read of v3 (178 files) takes ~10 ms. Writing touches only files whose text
  changed, `project.json` last: one graph op is one changed line of one `clips.jsonl`.
- `tools/motion/store.ts`: `readMotion`/`writeMotion` go to the folder when it holds `project.json` (a board with no
  graph yet starts there); `readMotionFile`/`writeMotionFile` give undo the whole graph as one text at the old path,
  so chat changes are taken back as before (`mcp/chat-server.ts`, `tools/vite-chat.ts`). The board card reads `play`
  from `project.json` (`tools/storyboard-store.ts`).
- `scripts/migrate-project.ts <board…>`: moves a board, checks the graph read back equals the old one and one frame
  of every played take draws the same (PSNR ≥ 40 dB; a frame drawn twice is ~49), keeps the old file as
  `renders/migrations/<board>.v1.json`. Run on the three boards: 6, 18 and 178 files, every played take the same.
- `scripts/v3-takes.mjs`, `v3-desk.mjs`, `memory-takes.mjs`, `berlin-takes.mjs` read and write through
  `readGraph`/`writeGraph`.
- Not moved yet (step 2): parts' code stays where `code.file` says (`<type>.js` at the folder's top, a take's own in
  `<key>/`), the ops log stays `storyboards/motion/<board>.ops.jsonl`, and clips are one file per take, not per scene.

## Step 2 as built (14 November)

- **Code beside what it draws.** A board part's code in `parts/<type>/` with its `part.json`, a take's own code and
  overlay in `takes/<key>/` beside its `take.json` (`codeFile`, `overlayFile` in `tools/motion/store.ts`). Moved on the
  three boards by `scripts/migrate-split.ts`: 3, 13 and 62 files, every reference rewritten (stills included) and
  `_history/` renamed with them; every played take (and v3's `jumps@mem`) drew the same before and after.
- **Parts in several files.** A part's `code.file` may name a folder (`parts/memcore/`): `readCode` joins its `.js`
  files in name order, each after a `//# file: <name>.js` line, into the one source the engine compiles; `writeCode`
  splits a text at those lines back into its files (a text with none becomes one file). Every code reader and writer
  goes through them (edits, workspace, component and produce jobs, share, chapter copies), and undo keeps the joined
  text (`readMotionFile`/`writeMotionFile`). An edit through the API lands in the one file it touches.
- **memcore** (v3's chapter 2 part, 62 KB) is six files: `10-model.js` (8 KB), `20-helpers.js` (6), `30-prints.js`
  (10), `40-wires.js` (3), `50-build.js` (18), `60-update.js` (17), cut at its top-level boundaries with no code changed
  (same frame, PSNR ∞). Splitting `build`/`update` further, one file per scene, needs their sections turned into
  functions sharing state: left for when a scene of chapter 2 is next changed. Scene 5 still plays its take's own
  older copy (`takes/in-memory@silent/memcore.js`); scenes 6–9 do not play memcore yet.
- **A shot's clips by scene.** A take spanning several scenes keeps its clips in `takes/<key>/clips/01-<scene>.jsonl` …,
  each clip in the scene it starts in (on the voice, or by its layout when the shot cannot be timed); `take.json` lists
  them with each scene's start (`{"$scenes": [{scene, at, file}]}`). Read back they are one list in scene order, which
  plays the same (clips on a channel are taken in start order). A shot whose span cannot be placed (v3's
  `in-memory@ch` skips `jumps`) keeps one `clips.jsonl`. One graph op on a shot rewrote one scene file.
- Not done: an error naming the file and line inside a split part (the joined text has its `//# file:` lines, so the
  line can be found); the ops log still one file per board.

## Step 3 as built (14 November)

- **Where it works.** A chat on Claude on a board kept as files runs in the board's folder (`tools/chat/turn.ts`,
  `tools/chat/project.ts`): no workspace copy, no checkout, nothing to apply. Before each answer `.studio/` is written
  (README.md with the folder's guide, GRAPH.md, `voice/<scene>.txt`, `plan/NN-<scene>.json`, read-only) and `.scratch/`
  made; both are left out of versions, git and the pages' reload. Older boards keep the workspace.
- **Its tools.** Read, Edit, Write, Glob, Grep and Bash (`tools/cli-agent.ts` `shell`), the shell in the CLI's sandbox:
  writes in the folder alone, `tools/`, `src/`, `mcp/`, `scripts/`, `electron/`, `tests/` unreadable, only the API on
  this computer reachable. Tested: an edit, a `cp`, `studio` work; reading the app's code and writing outside the folder
  are refused ("Operation not permitted").
- **`studio`** (`bin/studio`, `bin/studio.mjs`, on the shell's PATH, packaged with the app): `frames <take> <s…>` (JPEGs
  into `.scratch/frames/`, ~0.7 s a frame), `check [names]` (`POST …/motion/check`: each part parses, with
  file:line in a part of several files; each take's graph holds; words found; v3 whole in 0.5 s), `play`, `promote`,
  `api`.
- **Last good build.** A part whose code does not parse is drawn with its last code that did (`goodCode` in
  `tools/motion/store.ts`, kept in `renders/good-code/`); frames and checks say so. Tested by breaking memcore's
  update file: the take drew on, the warning named `60-update.js:8`.
- **Versions by themselves.** A turn's start marks the folder; its end keeps what changed, however (shell included), as a
  version in the board's versions with Take back in the chat (the `motion-files` undo). `commit {message}` keeps a
  version mid-answer and checks the parts and takes it touched; `versions revert` puts files back, leaving (and naming)
  any changed again since. A decision longer than 600 characters is cut, not refused.
- **Tested** on a throwaway copy of v3 with three Sonnet turns: one clip edited, a file copied, a frame drawn and read,
  the sandbox held (12.6 s, $0.24); commit, versions, revert (10.7 s, $0.06 each).
- **Found by `studio check` on v3:** the shots of chapters 3–11 still name scenes and channels the 15-minute rewrite
  removed (24 problems), and `in-memory@ch` skips `jumps`: the chapters still to be rebuilt.

## Step 4 as built (14 November)

`tools/motion/project-map.ts`, routes `GET …/motion/map`, `POST …/motion/where`, `POST …/motion/at`, and `studio map`,
`studio where <text>`, `studio at <scene|take> <seconds>`. Each answers on v3 in about 30 ms.

- **The map.** Short form (9 KB on v3) in every chat prompt on a board kept as files: each scene's times, the take it
  plays, the file its clips are in and the parts it places; each part's code (files, size), channel count and the scenes
  it plays in; what holds (the shots, spans out of step with the plan, takes that play nowhere, parts on their last
  good code). The whole (47 KB) in `.studio/MAP.md`: each part's files with every top-level function and constant by
  line, and for each channel the takes that drive it (or "driven nowhere").
- **where** greps the board's files and names each hit: a part's file with the takes that place it and the scenes it
  plays in; a clip line with its window on the voice, on the take's clock and into its scene.
- **at** gives the clips playing and starting within 1.5 s, and every node's channels and moved transform, at a
  scene's second (through the take that plays it) or a take's.

## Measured (14 November)

The baseline job ("fix comments on scene 5", Opus 5.5 xhigh) run again on `zz-bench-a`, v3 rebuilt as it stood before
the first run (the chat's versions' before-texts, its ALU copy and probes taken away, comments 202–213 reopened):

| | Workspace (12:23) | Board folder |
|---|---|---|
| Time | 24.0 min | 19.9 min |
| Cost | $6.96 | $6.96 |
| Steps | 92 | 95 |
| Output | 142k (95k thinking) | 113k (73k thinking) |
| Whole-file rewrites | 2 (50 KB) | 0 |
| Walls hit | several | none |
| Context re-read | 7.9M tokens | 12.3M tokens |

All 12 comments were carried out, about as well (frames side by side), with no wall and no rewrite. Faster, but no
cheaper: the context each step re-reads grew more than the output shrank. What filled it: thinking (73k, kept for the
turn), the 84 KB system prompt read again at each of 96 steps, the whole of scene 5's own 42 KB memcore read (scene 5
plays its take's unsplit copy, not the split board part), shell dumps (`.studio/README.md`, which repeats the prompt,
and a whole clips file). About ten of the twenty minutes were two stretches of thinking over that code before the
first edit. Next levers: scene 5 on the split board part; the system prompt cut to what a chat in the folder needs; no
README repeating it; reads by slice.

## Step 5: the short prompt (14 November)

What each step re-reads, for a chat's own answer in the folder (review loops keep their guide):

- `projectSystemFor` (tools/chat/prompt.ts): `PROJECT_CORE` (the studio, what is at once and what waits, the whole
  video, how to answer), the engine line, web and auto when they apply, the board, the creator's decisions. Then
  `projectGuide` (the folder, an index of the guide's topics, how to work in it) and the short map.
- The rest of the guide goes to `.studio/guide/` by topic (`guideTopics`: stills, edits, shots, look in a 3D world,
  plan), cut from the same texts, so there is one copy to maintain. Read when a task calls for one. Workflows only:
  what each tool does is in its own description (no app topic), and other boards are found with find (no catalog).
- `.studio/README.md` only lists `.studio/`; the guide says to read big files in slices and never to cat a whole
  part, clips file or `.studio/` file (shell output stays in context for every step after).
- The short map folds scenes no take plays into runs, and parts placed in no played scene into one line.
- `projectTools` (tools/chat/turn.ts): no grep, canvas_guide, sketch, edit_drawing or edit_shared (the files and
  the shell do their work; the canvas ones are for boards drawn as canvas code); still3d only in a 3D world.

On v3 (zz-bench-a): system prompt 84k → 27.6k characters (decisions 14.8k of it, the core 6k, the folder 4.5k, the
map 4.2k); tool definitions 50k → 41k; first-step context 63.0k → 36.9k tokens. A test turn (Sonnet, "which take
plays scene 6, how to make a camera clip 2 s") answered right in 2 steps, grepping the topic file.

## Open

- The sandbox on Windows (the packaged app there is untested as it is).
- The plan itself (`storyboards/<board>.json`) stays one file with `plan/scenes/` written out of it; it moves into
  the folder only if editing it turns out to cost.
- Whether a take's clips may also be kept as a short script that writes them (how Claude Code built scene 5). Not
  planned: timing stays data; the shell lets a run script it when that is shorter.
