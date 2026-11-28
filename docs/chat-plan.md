# The studio's chat

A chat beside the work, used the way the creator uses Claude Code on this repository: ask for a change, point at
things, get it done. Built on 17 October 2026.

## What it is

- **A drawer on every page.** The top bar's *Chat* button opens it (`src/chat/ChatDrawer.tsx`, mounted by `TopBar`).
  Its chats belong to the storyboard open on the page, or to the library on pages without one.
- **History.** Every chat is kept (`renders/chats/<board or _library>/<chat>.json`) and listed by the title button.
- **A model per chat.** The engine, model and effort sit at the top of the drawer and are kept with the chat. A new chat
  starts from the app's choice in the top bar.
- **Where the creator is** goes with each message: the storyboard, the selected scene, the playhead and the tab
  (`src/chat/context.ts`, provided by `Board.tsx`). The composer adds the selected scene, or a stretch of the
  timeline, as a reference.
- **References with `@`.** These complete in the chat's field (`/api/chat/refs`) and are read into the prompt
  (`src/chat/refs.ts`, `tools/chat/index.ts`). In answers they show as chips; clicking one goes to the scene, the
  moment, the storyboard or the look.

  | Reference | Points to |
  |---|---|
  | `@board:<id>` | a storyboard: its chapters and scenes with times, its looks and its assets |
  | `@board:<id>/<scene>` | the whole plan of a scene, where it is drawn, and its open comments |
  | `@board:<id>/assets` | the storyboard's pictures |
  | `@board:<id>/asset:<asset>` or `@asset:<asset>` | one asset (`@asset:` on the storyboard the chat is on). Reading it shows the chat the picture, and for its own sketches the code they were drawn from. **Ask in chat** on an asset's card puts it in the field |
  | `@board:<id>/t:2:14-2:40` or `@t:2:14-2:40` | what plays in that stretch: narration, beats, type, notes |
  | `@<look>`, `@<look>/vN`, `@<look>/vN/<example>` | the look library, as before |
  | `@machine:<id>` | a machine |

- **The global index.** Each turn's system prompt has a catalog of everything the creator has made: every
  storyboard, the library looks with their versions and showcase, the machines, and the objects lifted into the
  library. The prompt also outlines the storyboard the chat is on. The tools `find` and `read` reach the rest.

## What it can do (mcp/chat-server.ts)

| Tool | When | |
|---|---|---|
| `find`, `grep`, `read`, `look_at`, `stills`, `canvas_guide`, `routes`, `api` GET | at once | search everything, search one storyboard whole (`grep`: every place it names a thing, in every plan field, chapter theme, drawing and shared code, so a change can be followed through the video; tools/chat/grep.ts), read by reference (with a scene's drawing code), see a scene as drawn in its 2D look (at moments, through a stretch, or across the cut into it with the pixel difference; more than four frames come as one contact sheet), see the stills (the Images view: which scenes have them, which are out of date, and the pictures with their briefs, shown in the chat on request), read the app's API docs (with the definitions of the requests the routes take), call any GET route |
| `edit_scene` | at once, can be taken back | a scene's plan, as a revision of it. Take back puts the whole scene back as it was, its cue times and voice timing included, as long as nobody has changed it since; otherwise it edits its old fields back |
| `remember` | at once, can be taken back | a decision the creator made about the storyboard (renders/chats/<scope>/decisions.json, tools/chat/decisions.ts), shared by every chat on it and put in every answer's system prompt: the chat's memory across conversations |
| `comment` | at once, can be taken back | a comment on a scene, for the "fix from comments" runs |
| `copy_assets` | at once, can be taken back | assets from one storyboard to another, files and credits included, mapped onto the other storyboard's scenes (`POST …/assets/copy`) |
| `sketch` | at once, can be taken back | a concept still drawn with canvas code in the storyboard's look, saved as an asset (`illustration`, PNG) so a scene can `pic()` it. The chat shows it, and its code is kept in the chat's folder |
| `set_stills` | at once, can be taken back | what a scene shows in the Images view: a sketch of the chat's held for the scene, pictures drawn from sketch code at each beat (saved as JPEGs in the board's stills folder), or none (`POST …/stills/place`). Take back puts the scene's earlier stills back; their files are kept for that. The first change in an answer saves the stills shown before it as a version (`POST …/stills/versions/save`, which the chat may also call at once), to show again from the Images view |
| `api` POST to a route ending in `/cancel`, `/stop` or `/pause` | at once | stopping a run: it spends nothing |
| `api` POST/PUT/PATCH/DELETE | **waits for the creator's OK** | anything else: runs that spend (voice, asset search, regeneration, export) and deletes. The request must be a route the docs name. Approving it runs it in the API process, and what came back is noted in the chat. Runs that draw with agents of their own are refused outright (see *No drawing agents* below) |
| `commit`, `versions` | at once, can be taken back | the storyboard's files applied to the app, and the versions they make (see *The storyboard as files* below) |

**Scenes and chapters** (splitting, merging, adding, dropping or moving scenes; adding, splitting, merging, renaming or
reordering chapters) are the planner's work, not `edit_scene`'s. The chat writes the planner a brief and asks for
`POST …/regenerate {extra: <the brief>, notes: false}`. `notes: false` leaves the review notes the creator accepted
out of it. The brief may run to 6000 characters (`MAX_EXTRA_CHARS`); the tool server sends a longer one back to the
chat to shorten before it is put to the creator, so an approved request cannot fail on its length. The planner, the model that wrote the plan with its own instructions, replies with every scene in order:
`{id}` for a scene kept word for word, `{id, chapter}` for one kept but moved to another chapter, and a whole scene
for one it splits, merges, changes or adds. It sends `chapters` whole when they change
(`src/storyboard/regenerate.ts`). The reply waits as a proposal, and the plan changes only when it is kept
(`…/regenerate/keep`), as one revision. The chat follows the run (`runs.json`, kind `plan`). When the proposal is
ready, a note tells the chat what it adds, drops and changes, how long it runs, and how to keep it; a chat that runs
by itself is woken to keep it if it does what was asked. The creator can also keep or discard it in the Plan tab,
under *Regenerate the plan*.

Every small change is listed under its answer with **Take back**. Each request waiting for an OK is a card with
**Approve** and **Decline**.

**Run by itself** (the checkbox beside the model, kept per chat) skips the OK: the tool server sends each request
to `POST /api/chat/<scope>/<chat>/run`, which runs it at once in the API process; only deleting (`DELETE`, or a
route ending in `/delete` or `/remove`) still waits. A 2D run a request starts, approved or run by itself, is
followed to its end from the chat's `runs.json`, so a restarted API follows it on, and its end is noted in the
chat once no answer is being written (the chat no longer starts drawing runs; the creator's, a plan revision, a
voice and a look drawing are followed). In a chat that runs by itself, that note also wakes a new answer, which reads
what happened since its last one and takes the next step. It stops when it starts nothing more, or after 12 answers since
the creator's last message.

## The storyboard as files (14 November 2026)

A chat on Claude works on its storyboard the way Claude Code works on a repository: as files it reads and edits, then
commits. Before each answer `tools/chat/workspace.ts` writes the board out to `renders/workspaces/<board>/files/`
(files the chat changed and did not commit are left as they are), and the Claude CLI runs with that folder as its
working directory and its own file tools (`Read`, `Edit`, `Write`, `Glob`, `Grep`; `Edit(./**)` lets it write inside
the folder and nowhere else).

| File | What it is | A commit of it |
|---|---|---|
| `plan/scenes/NN-<scene>.json` | a scene's plan, the fields `edit_scene` takes | a plan revision (`POST …/edit`) |
| `stills/<scene>.js` | the code the scene's stills are drawn from | the stills drawn again at their moments and in their look |
| `look/style.js` | the video's look as its parts draw on it (P, LOOK, helpers) | the video's own look (`POST …/motion/look/own`); a library look it started from is never changed |
| `motion/types/<type>.js` + `.json` | a board part's code and description | code checked on its specimen sheet (`…/motion/code`); a new pair is a new part (`…/motion/type/new`); the .json's about and channels via `…/motion/type` |
| `motion/graph/<scene>@<take>.json` | a take's graph (instances, clips, length, transition) | diffed into ops (`…/motion/ops`); a new file is a new take (`…/motion/take`, checked like the sequence agent's) |
| `motion/takes/<take>/<type>.js`, `overlay.js` | a take's own part, a 3D take's overlay | as `edit_motion` code and overlay |
| `scenes/<scene>.js`, `shared/<id>.js` | a canvas look's scenes and shared code | as `edit_drawing` and `edit_shared` |
| `README.md`, `GRAPH.md`, `voice/<scene>.txt` | the guide, the graph format, each scene's numbered words with times | read-only, never committed |

`commit {message}` applies each changed file through the same routes and checks the old tools used. A file that
fails stays changed with the reason; one the app changed since it was written is refused; `discard` puts files back.
Each applied file is also a chat change (Take back works as before), and the commit is a version in
`renders/workspaces/<board>/meta/` (`versions.jsonl`, texts in `blobs/`): `versions` lists, shows and reverts them.
The old tools stay for what a file cannot do: fork, copy, vector, measure, stills from an asset, 3D stills.

## The board's folder (14 November 2026)

A board kept as files (docs/chat-agent-plan.md) is not checked out: the chat works in `storyboards/motion/<board>/`
itself, live, with a sandboxed shell and the `studio` command (`bin/studio.mjs`: frames, check, play, promote, api),
reading `.studio/` (its guide, the graph format, the words, the plan) and keeping its own things in `.scratch/`. What an
answer changes is kept as a version when it ends, with Take back; `commit` keeps one mid-answer. A part whose code
does not parse plays on with its last good code. `tools/chat/project.ts`; details in docs/chat-agent-plan.md, step 3.
Its system prompt is short (`projectSystemFor`, `PROJECT_CORE` in tools/chat/prompt.ts): the guide's workflows are
files in `.studio/guide/`, read by topic (`guideTopics`); other boards through find, and the tools it cannot use are not sent
(`projectTools`). A rule every answer needs goes in the core; a workflow goes in its topic (docs/chat-agent-plan.md,
step 5).

## No drawing agents (14 November 2026)

The chat changes code directly; it never hands a scene, a part or a look to agents that work without its stills and
the conversation. `agentRun` in `mcp/chat-server.ts` refuses, from the `api` tool, `…/motion/write`, `write-many`,
`components`, `component` and `produce`, 2D runs (`…/look2d`, `…/look2d/resume`) and look runs (`/api/library/looks`
with board/mix/deck, and `…/sketch`, `propose`, `add`, `teach`, `palettes`, `build3d`). The creator can still start
any of them from the app. The guide's flow for a scene is: a still in code → the look's helpers, the parts and the
graph written in the files in one pass, ported from the still's code → commit → look_at beside the stills → play.
What the video draws more than once goes into `look/style.js` or a board part once, so later scenes reuse it.

Why: on *The Blind Photographer of Berlin* scene 1 (13 November) about $12 of $25 went on work thrown away: the
stills were rewritten as sketches for a look run, the look's 21-minute showcase, and a component job whose parts
drifted from the stills because it got only one-line descriptions of them. Porting the stills' code by hand worked
the first time.

## Several comments: a plan, then one answer per step (28 November 2026)

"Fix comments" used to be one answer working through every comment. Each comment's reading, code and frames stayed in
its context for all the ones after it, so a long pass re-read its whole history at every step: on Claude, "fix all
comments" (23 November) re-read 23.8M cached tokens for $8.48, against 1.5–7M for one comment; on Gemini, 21 comments
used up the 5-hour allowance after four. Now (`tools/chat/plan.ts`):

- A message asking for several comments ("comments", "all", "every", "the rest", typos of "comments" too; not "comment
  48", "1 more comment" or two named ones) on a board with 3 or more open is a planning answer: it has only the tools
  that read and look, `fix_plan` and `ask`, and no workspace. It reads the comments and sets the steps with `fix_plan`:
  comments that overlap or one change answers in one step, a change others build on first, each step's `do` written
  for an answer that starts fresh.
- When an answer ends, its turn process marks the step and starts the next as an answer of its own: a message put in
  by the app (`step` on the message; folded in the chat as "Fix plan · step 2 of 5"). Each starts from the system
  prompt and the conversation's words alone, and the prompt shows the plan and how it stands.
- It stops at a stop, a failure (a usage limit), a question or a request waiting for the OK, and says why
  (`plan.paused`). A request decided goes on by itself; a question goes on after the creator's answer; otherwise
  "carry on" (`fix_plan` resume). No cap on what a step spends.
- Tested on a throwaway copy of a board: three comments (two overlapping) became two steps, run one after the other
  by themselves, $0.19 in all on Sonnet.

## How a turn runs

1. `POST /api/chat/<scope>/send` (`tools/vite-chat.ts`) adds the message and starts `tools/chat/turn.ts` as a
   detached process, so an answer survives the API restarting on code changes.
2. The turn builds the system prompt and the prompt (`tools/chat/prompt.ts`): the guide, this chat's engine for any
   runs it asks for, the catalog, the conversation so far (recent turns in full, older ones shortened), where the
   creator is, and their references already read. It then runs the engine with the chat's tool server: Claude,
   Codex or Gemini through `agentRunner`, or Ollama through `runToolAgent`. A turn may spend at most $5. Longer work, such as drawing every scene, carries on in the next answer of the same chat.
3. The tool server records what it did in `effects-<turn>.jsonl`: pictures, changes, requests for approval. The
   turn writes its progress to `turn.json`, which the page polls about once a second. At the end, both go into the
   chat as one answer.
4. **Stop** sends SIGTERM to the turn. It stops the engine, and what was done before stays.

## Tested

- `src/storyboard/storyboard.test.ts`: a chapter split by the planner, with kept scenes moved by id, a dropped scene, and
  a reply whose `chapters` leaves a kept scene without its chapter (refused).
- `tests/chat.test.ts` covers:
  - parsing references, one asset's among them;
  - checking a route against the docs, and the request shapes that come with them;
  - copying assets, with files and credits;
  - the index;
  - a scripted turn that merges steps, pictures, changes and approvals, plus a failed turn;
  - Take back of a scene edit leaving the plan exactly as it was;
  - pictures set as a scene's stills, and taken back;
  - stills saved as versions, shown again (the set shown before kept), renamed and deleted.
- End to end on a scratch storyboard:
  - every tool;
  - a real Haiku turn;
  - decline, take back and stop.
- First real use: all 18 assets of *Every AI Model, Explained* were brought into V2, mapped onto V2's scenes (37 s,
  about $0.28 on Opus). It is the first chat in V2's history.

## Not done yet

- Gemini through Antigravity (`agy`) is back in the chat since 28 November, held to the chat's tools. Until then it
  was refused: Antigravity never loaded the chat's tool server (it reads MCP servers only from
  `$HOME/.gemini/config/mcp_config.json`, not the settings files the run wrote) and answered with its own shell,
  file-writing and browser tools, permissions skipped. The first Gemini turn (17 October) wrote its own scripts
  against `tools/chat/` and changed two scenes. Every Gemini agent run (`agyLockedRun` in `tools/gemini-cli.ts`) now
  answers as a custom agent with `excludeDefaultComponents: true` and no tools, from a HOME of its own that holds
  only its server (sign-in linked in from the auth directory's keychain). It reaches the chat's tools through
  `call_mcp_tool` alone, with their schemas in the prompt. Checked on agy 1.5.19: asked to write a file with
  permissions skipped, it has no tool to do it; a read-only chat turn answered through `read` with no changes.
  Gemini's plain text generator (`runGemini`) is not locked yet: its pictures reach the model through agy's file
  tool.
- Codex and Ollama answer through the same code paths as the other agent runs, but no chat turn has run on them yet.
- No streaming of the answer's words: the page shows each step as it happens, and the text when a block is done.
- Attached files (any kind, at most 6 of 25 MB each, kept in the chat's `files/` folder) are read only: the
  `attachment` tool gives their words (text and code, PDF, Word, PowerPoint, Excel, RTF), a clip's frames, or what
  they are. Speech in a sound or clip is not transcribed, a file larger than 25 MB is refused (it is sent as base64
  in the message's JSON), and an attached deck or document cannot yet become a storyboard's source.
- A kept change of the plan's shape cannot be taken back from the chat: the revision log has the plan as it was, but
  nothing puts it back whole yet.
- Sketches are single stills. A sketch can be redrawn (`replace`), but a moving sketch is not made yet.
