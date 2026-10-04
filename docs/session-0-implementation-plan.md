**Session 0 — brief → plan → sketch mock → review**

Status: **Implemented; review-integrity and Canvas handoff refinements on 4 October 2026.** See [the verification record](session-0-verification-2026-10-04.md) for exercised paths and remaining limits. The prototype was a feasibility exercise; the renderer and art directions are reusable foundations, not an obligation to retain its authoring workflow.

Plans carry no engineering time estimates. Work follows [the roadmap](../ROADMAP.md) in order, and the next session is chosen when this one is done. The [working plan](weekly-plan-2026-10-03.md) records the current sequence of work. Section and decision IDs are stable so comments can refer to them.

**S0-01 · Outcome and scope**

This iteration replaces how storyboards are planned and mocked. Little has been made with the old flow, so nothing is kept for compatibility. The old storyboard prompt, and the Canvas-code mock drawn when a board is created, are replaced rather than run alongside the new ones.

```text
Brief (topic, audience, builds on, objective, misconceptions, facts, leave out, length)
  → one plan from the new planning prompt → saved as the board
  → sketch mock drawn automatically: one cheap call; silent playback and scrubbing
  → review on the board: edit narration, beats, on-screen text and durations;
    rewrite a scene from a note; changed scenes are sketched again; every change is logged
  → accept → Look & style → 2D production (existing restyle keeps the blocking) or Blender
```

Session 0 is done when, starting from New storyboard, the creator can:

1. Fill a brief from a saved audience profile and get one plan, saved as a board.
2. Watch the board's sketch mock and scrub it, silently, without having asked for it.
3. Edit one scene by hand and rewrite another from a note, see both sketched again, and find both changes in the revision log after a reload.
4. Record the misconception findings, resolve factual blockers and accept the board.
5. Continue to Look & style and production on the existing paths.

Arrays is the first brief and the test case. Nothing in the prompts, cards, profiles or code may be specific to arrays. The tool has to serve a weekly video on varied tech topics from January 2027 and, later, visual explanation in any domain.

Not in Session 0:

- comparing prompts or generating competing candidates
- automated tests (MVP rule)
- voice during review
- the Blender prompt audit (S0-12); Canvas look instructions have been refined alongside Session 0 review fixes
- a visual editor for the mock
- MotionPlan beyond the mock plan
- the native Three.js engine

Boards without a brief (the existing ones) keep loading and playing, and they can get a sketch mock. They have no Review panel, and nothing else is kept for them.

**S0-02 · Decisions**

| ID | Decision | Comments |
| --- | --- | --- |
| D01 | One plan per brief, from the new planning prompt. The old prompt and the creation-time Canvas mock are replaced. No comparison and no legacy paths. | |
| D02 | Audience is set per video: a reusable profile plus per-video adjustments. The default profile is tech viewers, from CS beginners to professionals, who know programming basics. Advanced topics (Kafka, the Linux kernel) state their extra prerequisites. | |
| D03 | A brief can build on earlier videos; their objectives count as known. | |
| D04 | Prompts are domain-neutral: the model acts as a visual explanation designer, not a CS explainer. The format is "educational video" for now; presentations and client reports come later. | |
| D05 | Eight active evidence cards: P01–P03 and P05–P09. P04 is deferred. | |
| D06 | Review uses a cheap, silent sketch mock: a model writes a small plan of objects and timed steps, and a fixed compiler draws it. | |
| D07 | Review consists of editing, rewriting a scene from a note, findings and acceptance. One audience per video; a part pitched too basic or too advanced is edited or rewritten. | |
| D08 | The default engine is Claude through the CLI on a subscription: opus at medium effort for the plan. Reported cost is an estimate, and usage limits are the real constraint. | |
| D09 | No automated tests. The flow is verified by trying it (S0-11). | |
| D10 | No engineering time estimates in plans. | |

**S0-03 · Existing code this changes**

Checked against the working tree on 3 October 2026, which includes uncommitted API-process and look/Blender work that must be preserved.

| Code | What happens |
| --- | --- |
| [generate.ts](../src/storyboard/generate.ts) | `STORYBOARD_SYSTEM`, `STYLE` and `boardPrompt` are replaced by the planning prompt (S0-05). `extractJson`, `normalizeBoard`, `freeBoardId` and `repairPrompt` stay, because the output keeps today's storyboard JSON shape. `normalizeBoard` rebuilds timing from the narration and rejects a scene with no spoken sentence. |
| [storyboard-job.ts](../tools/storyboard-job.ts) | Keeps its job lifecycle: one job at a time, `hold`, cancel, up to two repairs. It takes the brief, saves it and the guidance stamp on the board, and after saving starts the sketch job instead of `startAnimaticJob`. |
| [api.ts](../src/storyboard/api.ts) | `BoardJobRequest` gains the brief; `prompt` becomes the topic. |
| [NewStoryboard.tsx](../src/storyboard/NewStoryboard.tsx) | Becomes the brief form: a profile picker, required topic, audience and length, and optional fields folded away. The engine picker stays, defaulting to Claude. |
| [types.ts](../src/storyboard/types.ts) | `StoryboardDoc` gains `brief`, `guidance`, the mock plan and `review`. `checkStoryboard` validates them. `carryProduction` must carry them on import, because it rebuilds the board from the imported cut and would drop them. The field name `sketch` is already taken by hand-made animatics, so the mock plan needs another name. |
| [animatic.ts](../src/storyboard/animatic.ts), [animatic-job.ts](../tools/animatic-job.ts) | The compiled mock is stored as `doc.animatic` with `kind: 'mock'`. The player, keyframes, look tests, restyle with kept blocking, and Blender builds from frames therefore keep working. `ANIMATIC_SYSTEM` stays for producing a board in a look; it no longer draws the mock. |
| [AnimaticPanel.tsx](../src/storyboard/AnimaticPanel.tsx) | Its plain redraw becomes "Redraw sketch", for the whole board or one scene. Restyle stays. |
| [vite-storyboard.ts](../tools/vite-storyboard.ts), [api-process.ts](../tools/api-process.ts) | New routes go under `/api/storyboards…`, which the API process already forwards, so forwarding doesn't change. New jobs wrap their work in `hold`. |
| [storyboard-store.ts](../tools/storyboard-store.ts) | Same atomic, serialized writes. The revision log lives in `storyboards/revisions/<board>.json`: the storyboard watcher only reacts to files directly in `storyboards/`, and `listStoryboards` doesn't look in subfolders. |
| [claude-cli.ts](../tools/claude-cli.ts) | Passes only model, effort and cancellation; there is no `format` and no `temperature`. The JSON contract therefore goes in the prompt and is validated locally. Every call runs with `--max-budget-usd 2`, and a missing cost is reported as 0. |
| [skills.ts](../tools/skills.ts), [blender-shot-agent.ts](../tools/blender-shot-agent.ts), [blender-server.ts](../mcp/blender-server.ts) | Everything in `library/skills` reaches every Blender run and turns on `skill_read`. Planning guidance therefore lives in `library/learning/` instead. |

**S0-04 · The brief and audience profiles**

| Field | Required | Notes |
| --- | --- | --- |
| Topic | yes | What the video explains, in the creator's words. |
| Audience | yes | A profile from `library/learning/audiences/` (default: tech viewers), plus this video's adjustments: what they already know and what is new to them. |
| Builds on | no | Earlier boards. Their titles and objectives are sent as known, and the plan may refer back to them. |
| Objective | no | What the viewer can explain afterwards. If it's empty, the plan states the objective it chose, and review checks it. |
| Misconceptions | no | Each one needs a review finding before acceptance. |
| Facts | no | A statement, a source or verification note, and a status: `checked` or `supplied`. The plan must agree with them. |
| Leave out | no | Topics the plan must not cover. |
| Hook | no | `auto` (the default), `supplied` (with text) or `none`. |
| Length | yes | The existing minute choices. |
| Language | no | English by default. |
| Art direction | no | The existing look field. It is stored on the board for Look & style and is **not** sent to the planning prompt: the plan decides what is shown and why, and the look decides how it looks. |
| Check question | no | A question the viewer should be able to answer afterwards, with the expected reasoning. Never sent to the planner; shown during review. |

A profile is a small JSON file: `id`, `name`, what this audience knows, what is usually new to them, and notes. Profiles are global, like looks, and a brief's audience can be saved as a new profile.

The brief is stored on the board and stays fixed for the plan made from it. A changed brief means a new storyboard.

The first test brief, `library/learning/briefs/arrays.json`, uses the default profile. Its facts use an explicit model (equal-sized contiguous elements, zero-based offsets) and qualify absolute words such as "instant".

**S0-05 · The planning prompt**

The planning prompt replaces `STORYBOARD_SYSTEM`, `STYLE` and `boardPrompt`. It keeps the storyboard JSON shape, so normalization, validation and the player stay as they are.

It is assembled from:

- the role: a visual explanation designer for any domain, making an educational video
- the brief, rendered as plain sections, with the audience profile and summaries of the videos it builds on
- the active cards' authoring rules and boundaries (not their full source records)
- the planning skill
- the output contract and example

The rules it states, drawn from the cards:

- **Pitch to the stated audience.** Don't explain what they know, and introduce what is new before relying on it. Show a step-by-step sequence where the idea is new to them, and only the key step and its consequence where it isn't (P01, P02).
- **Everything serves the objective.** Every scene, visual and sentence must; use a hook or analogy only when it helps (P03).
- **Animate only meaningful change.** Animate a change only when the change is the point; a still hold is a valid beat (P05).
- **Direct attention.** Point attention at the part that matters, with restraint (P06).
- **Keep words and visuals in step.** Put each visual event at the words that explain it, and keep needed context on screen (P07).
- **On-screen words are labels.** Use labels and key terms, not the narration repeated; there is no fixed word count or letter case (P08).
- **Correct each misconception from the brief.** Show the wrong prediction, contrast it with what happens, then give the mechanism (P09).
- **Facts.** Facts agree with the brief's facts, numbers are worked out, and the plan claims no absolutes the facts don't support.
- **Simple diagrams only.** Visuals are described as simple diagrams the mock can draw: objects, labels, arrows, groups. Style belongs to the look stage.
- **Every scene is narrated.** Every scene has at least one spoken sentence, and holds sit inside narrated scenes.
- **Respect "leave out".** Topics listed there are not covered.

The JSON example is rewritten as well, because models copy it more closely than they follow rules:

- no arc categories (hook, analogy, mechanism, cost, payoff)
- `heroShots` is optional
- labels use ordinary case
- no compulsory overshoot, squash, sound hits or camera spectacle
- the example shows one purposeful change and one hold

Field names and types stay. `camera` and `composition` stay plain, and empty `sfx`, `type` and `motion` lists are allowed.

The skill, `library/learning/skills/explanation-planning/SKILL.md`, is the procedure:

1. Read the audience and objective.
2. List prerequisites, split into known and new.
3. Choose an explanation structure (roadmap §5 patterns).
4. Write the narration with the visual evidence for each beat.
5. Place attention and timing.
6. Handle the brief's misconceptions.
7. Check the plan against the cards.

It allows justified exceptions. The prompt includes its text directly, since CLI runs have no tools. Follow the skill-creator guidance when writing it.

Every generated board records a `guidance` stamp:

- the prompt version
- a short hash of the prompt text, cards and skill
- the active card IDs
- engine, model and effort
- the time
- the estimated cost

Each guidance version is stored once in `library/learning/snapshots/<hash>.json`, containing the prompt version, exact assembled system instructions, card rules and skill. Commit these snapshots with the boards that use them; this preserves uncommitted guidance variations too. Earlier boards without snapshots retain their original stamp, but the old text cannot be reconstructed from a hash alone. Rewrites use current guidance, show that choice in the UI, and store its stamp and source board/scene/revision with the accepted edit.

**S0-06 · Evidence cards**

Eight cards are active. P04 is deferred, with its source notes kept for later.

| ID | Source and access | Authoring rule and boundary |
| --- | --- | --- |
| P01 · Prior knowledge | [How People Learn II, chapter 5](https://www.nationalacademies.org/read/24783/chapter/7), Conclusions 5-1 and 5-4; full chapter available. Research synthesis. | Use the stated audience and builds-on knowledge; introduce missing prerequisites before relying on them. A label like "beginner" alone does not establish what someone knows. |
| P02 · Expertise and guidance | [Sweller, van Merriënboer & Paas, 2019](https://link.springer.com/article/10.1007/s10648-019-09465-5); full review accessible, including worked examples, expertise reversal and guidance fading. | Match step-by-step guidance to what the audience knows. Detail that helps novices can slow down or lose experts. |
| P03 · Relevance | [Mayer, Fiorella & Stull, 2020, full article](https://learningglass.eu/de/wp-content/uploads/sites/4/Mayer2020_5-ways-to-increase-the-effectiveness-of-instructional-video.pdf) (16 pages), especially seductive details. The FutureLearn PDF is only a one-page summary. | Keep details tied to understanding or a stated motivational purpose. This is not a ban on appeal, humour or hooks. |
| P05 · Meaningful change | [Ploetzner, Berney & Bétrancourt, 2020](https://onlinelibrary.wiley.com/doi/10.1111/jcal.12476); full article accessible. Systematic review and reanalysis. | Animate when the features of a change matter to the objective; allow a still or a hold. This does not establish an ideal cut frequency. |
| P06 · Signaling | [Richter, Scheiter & Eitel, 2016](https://www.sciencedirect.com/science/article/pii/S1747938X15000664); abstract and introduction. Meta-analysis. | Direct attention to the relevant correspondence with restrained highlights, labels or pointers. The benefit varies with prior knowledge, and more highlighting is not better. |
| P07 · Temporal coordination | [Ginns, 2006](https://doi.org/10.1016/j.learninstruc.2006.10.001); abstract and publisher excerpts. Meta-analysis. | Put the visual event near the words explaining it, and keep necessary context visible. Exact offsets and hold lengths are design choices, not sourced constants. |
| P08 · Spoken and on-screen words | [Adesope & Nesbit, 2012](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Verbal-Redundancy-in-Multimedia-Learning-Environments/99900601157101842); abstract. Meta-analysis. | Prefer purposeful labels and key terms over repeating the narration on screen. Accessibility captions are separate from on-screen text. |
| P09 · Misconception correction | [Schroeder & Kucera, 2022](https://link.springer.com/article/10.1007/s10648-021-09656-z); publisher abstract ([repository copy](https://pmc.ncbi.nlm.nih.gov/articles/PMC8784251/)). Meta-analysis of refutation text. | Our adaptation: name the mistaken prediction, contrast it with evidence, then state the mechanism. The evidence comes from text, not animation. |

Cards live in `library/learning/principles/*.json`, with conventions in `library/learning/README.md`. Each card holds:

- ID and version
- the source-supported claim and the evidence type
- citation and locator, with access level
- applicability and limitations
- our authoring rule
- an example, a counterexample and a review question

Whether a claim was checked against its source and whether the creator approved the rule are separate fields. The creator approves the authoring rules before the first real plan.

**S0-07 · Sketch mock**

A model writes a small mock plan for each scene, and a fixed compiler turns it into the canvas code the board already plays.

The format for one scene:

```json
{
  "objects": [
    {"id": "client", "kind": "box", "text": "Client", "at": [260, 450]},
    {"id": "lb", "kind": "box", "text": "Load balancer", "at": [800, 450]},
    {"id": "servers", "kind": "group", "title": "Servers", "at": [1340, 450], "size": [300, 420]},
    {"id": "req", "kind": "arrow", "from": "client", "to": "lb", "text": "request"}
  ],
  "steps": [
    [0.0, "show", "client"],
    [1.5, "show", "lb"],
    [3.0, "show", "req"],
    [4.0, "highlight", "lb"],
    [7.0, "show", "servers"]
  ]
}
```

- **Kinds (first set):**
  - `box`: an object with a label
  - `cells`: a row or grid of values, with optional index labels; its parts are addressable as `id.N`
  - `label` and `number`
  - `arrow`: from one object to another, optionally labelled
  - `group`: a titled frame around objects
  - `icon`: a small fixed set — person, server, database, file, chip, memory, cloud, gear, lock, network, clock
  - `plot`: axes with points or a line
- **Verbs:**
  - `show`, `hide`
  - `move`: to a position
  - `highlight`, `unhighlight`
  - `set`: change a text or value
  - `point`: a marker on an object or part
  - `count`: a number counting over a span of time
- **Time and position:** times are seconds within the scene, and an interval with no steps is a hold. Positions are on the kit's 1600 × 900 frame.
- **Style:** fixed and plain, with the same colour rule as today's mock: neutral greys, and the board's legend colours as the only colour. Simple fades and slides; no idle motion and no overshoot.

When the model is called:

- Right after a board is saved, one call covers every scene: it gets the scenes' narration, beats, on-screen text, durations, focus and composition, plus the legend.
- After a scene is edited or rewritten, one call covers that scene, with the final state of its neighbours for continuity.

The mock model is cheap by default: try Claude Sonnet at low effort first, then Haiku. The setting is saved with the mock.

Validation catches:

- unknown kinds, verbs or object IDs
- steps outside the scene
- objects off the frame
- a beat with no step near it (a warning only)

Errors go back to the model for one repair. A scene that still fails shows as a text card with its error, and the other scenes are kept.

The compiler:

- Is deterministic: the same plan always produces the same code.
- Emits each scene's `draw(c, s, d)` using only the kit and the palette, with no helpers defined in the style, so a later restyle that rewrites the style still runs every scene.
- Stores the result as `doc.animatic` with `kind: 'mock'`, keeping `previous` as today.
- Passes it through the existing sandbox check in `animatic-check.ts` as a safety net.

The mock plan is stored on the board: for each scene, the plan and a hash of the scene content it was drawn from. When the scene content changes, the hash stops matching and that scene is sketched again.

A plain JSON editor per scene allows hand fixes, such as a label or a timing; it validates and compiles on save. A hand-fixed scene is sketched again by the model only when its content changes, and the editor says so before that happens. Each hand fix saves the before/after JSON and source plan revision atomically with the board, in `mockPlan.corrections`; the Plan tab shows it even after a later sketch. Stale saves are refused. Fixing the sketch clears acceptance because the reviewed picture changed.

Playback is silent, using the existing player and scrubbing, with the narration shown as text.

**S0-08 · Review on the board**

Boards with a brief get a Review panel on the storyboard page. It shows:

- the brief summary and audience
- the check question
- the guidance stamp
- findings
- acceptance status
- the scene editor and the revision log

The scene editor has one editable copy of each thing. It never offers competing editors for duplicated fields:

- **Beats are the source of truth.** Timed `beats` are authoritative for visual events, and `visuals` is derived from them on save; `visuals` still matters because the style and neighbour summaries read it.
- **Type cues work the same way.** Timed `type` cues are authoritative for on-screen words, and `onScreen` is derived from them. Clearing every cue clears `onScreen` too, or the fallback would bring back old text. Letter case is kept exactly.
- **Durations are edited, not absolute times.** Every save rebuilds `start`, `end` and the board `duration`. Cues stay scene-local, so extending an early scene shifts later scenes without moving their cues.
- **Shortening a scene can't strand cues.** If any beat, type or sound cue would fall outside the new duration, the save is rejected with the cues listed. Nothing is clipped or rescaled silently.
- **Narration edits don't change durations.** They produce timing warnings, using the existing words-per-second estimate.
- **Other fields stay as they are.** Narration pauses, `motion`, `sfx`, camera, composition and focus keep their existing form, and empty lists are valid.
- **One shared helper.** These rules live in one edit helper, used by preview and save. Editing never goes through `normalizeBoard`.

Rewriting a scene works like this:

1. The creator writes a note, such as "too basic, they know pointers".
2. One model call gets the current planning rules, the brief, the plan context and that scene, and returns the scene in the same shape, bound to the source board, scene and revision. The current rules are snapshotted; this can differ from the original board's guidance.
3. The creator sees it before and after. Accepting saves a revision whose author is the rewrite, with the note; discarding changes nothing.
4. Other scenes are untouched, and the accepted scene is sketched again.

Rewriting needs a brief, so boards without one can only be edited by hand.

Findings come in three kinds:

- **`factual`** blocks acceptance until resolved.
- **`misconception`** is one per misconception in the brief: where and how it is addressed, or that it isn't.
- **`note`** is anything else.

A finding can point to scenes and beats. A resolved finding points to the revision that fixed it, or says why no change was needed.

Acceptance:

- It is possible once no factual finding is open and every misconception in the brief has a finding.
- It is stored as `review.accepted` with the time and revision.
- Any later plan edit marks it stale. A new/reopened factual blocker, a missing misconception finding, or a hand-fixed mock clears acceptance and requires review again. Recording a misconception as unaddressed remains permitted by the original review policy; this is an editorial decision, not automatic proof of learning quality.
- Look & style and production show a warning on an unaccepted board, but don't block.

The revision log, `storyboards/revisions/<board>.json`, is committed with the board:

- **Append-only.** Each entry records ID, parent, time, author (the creator or a rewrite), note or reason, scene IDs, and the changed fields before and after. Entry 0 is the generated plan.
- **Stale saves are refused.** Saves check the board's revision number; a stale save gets `409` and the newer content is kept.
- **No restore button yet.** An earlier value is copied into a new edit.

**S0-09 · Running jobs on a Claude subscription**

- **Jobs.** The plan job uses the existing storyboard job lifecycle. The sketch job runs one at a time per board, in the API process, inside `hold`. A scene rewrite is one call, also inside `hold`.
- **Cost.** Shown as an estimate ("≈ $") next to the call count and time, never as money spent. A reported 0 may mean the cost was unavailable, so it is not added up as a known value.
- **Usage limits.** When the CLI fails on a usage or session limit, the job stops, everything already saved stays, and the CLI's message is shown plainly. There is no automatic retry.
- **Per-call cap.** Each call keeps `--max-budget-usd 2`. If a plan for a long board (5–8 minutes) hits it, the call shows as failed; watch for this on the first long brief.

**S0-10 · Files**

| Area | Files |
| --- | --- |
| Guidance | `library/learning/README.md`, `principles/*.json`, `skills/explanation-planning/SKILL.md`, `audiences/*.json`, `briefs/arrays.json` |
| Loading guidance | a small loader in `tools/` for cards, skill and profiles, with the guidance hash |
| Brief and board types | `src/storyboard/types.ts`, `src/storyboard/api.ts` |
| Planning prompt | `src/storyboard/generate.ts` (replaced prompt and example) |
| Generation | `tools/storyboard-job.ts` |
| Sketch mock | a module for the mock plan format, validation and compiler in `src/storyboard/`; a mock job and its prompt in `tools/` |
| Review | the edit helper and Review panel in `src/storyboard/`; revision log storage and routes in `tools/` (`vite-storyboard.ts`) |
| Existing UI | `NewStoryboard.tsx`, `AnimaticPanel.tsx`, `Storyboard.tsx` |
| Docs | `README.md` |

No `package.json` test changes, no new HTML entry, no Zod, and no change to the shared Claude client or the Blender skill loader.

**S0-11 · Trying it**

There are no automated tests. Work through these and note what was actually exercised:

- **First board.** Create a storyboard from the arrays brief with the default profile. The board is saved with its brief and guidance stamp; the sketch appears without being asked for; playback and scrubbing are silent.
- **Planning prompt.** Read the outgoing prompt once. The cards and skill are present; the example has no arc categories, uppercase labels, overshoot or sound hits; nothing arrays-specific appears outside the brief; the check question is absent.
- **A second topic.** Create a second board on a different topic, such as a request through a load balancer, to see that the prompt and the mock aren't shaped by arrays.
- **Editing.**
  - Edit narration, a beat and a type cue.
  - Clear all type and check that no stale on-screen text comes back.
  - Extend an early scene: later scenes shift and their local cues don't.
  - Try a shortening that strands a cue: it is rejected.
- **Rewriting.** Rewrite a scene from a note and accept it; discard another rewrite.
- **Re-sketching.** Edited and rewritten scenes are sketched again and the others aren't. Hand-fix a label in one scene's mock plan and see it survive an edit to another scene.
- **Reload.** Revisions and findings are still there after a reload, and a stale save from a second tab gets `409`.
- **Acceptance.** An open factual finding blocks it, and so does a missing misconception finding. Then accept, and check that a later edit marks it stale.
- **Restyle.** Restyle the mock in a look on the existing path, and check that every scene still runs.
- **Import.** Import a newer cut of the board: its brief, mock plan and review survive.
- **Cancel.** Cancel a plan generation and a sketch run; nothing is left half-written.
- **Old boards.** Old boards without a brief still load and play, and can get a sketch.
- **Typecheck.** `npx tsc --noEmit` passes.

**S0-12 · Known follow-ups after Session 0**

- **Producing in a look.** Canvas system, style and scene instructions now preserve accepted words, holds and events. The system example uses a planned transfer followed by a hold. Backgrounds and overlays stay static. A complete styled result still needs manual visual review; prompt instructions alone do not guarantee faithful output.
- **Blender prompts.** They need the same audit.
- **Toward MotionPlan.** The mock plan grows toward the roadmap's MotionPlan: explanation patterns, entity identities, and what enters, leaves and changes at each beat.
- **Later additions.** "Another take" for a weak plan, a visual mock editor, a restore button, and more kinds and icons as videos need them.
- **Voice.** Voice and real spoken timing come at production.

**S0-13 · Defaults to confirm**

These defaults were chosen in this document; comment to change any of them.

| # | Default | Comments |
| --- | --- | --- |
| 1 | Art direction is stored but not sent to the planning prompt. | |
| 2 | The sketch mock uses Sonnet at low effort, with Haiku as fallback. | |
| 3 | Acceptance warns but doesn't block Look & style and production. | |
| 4 | The brief is fixed after generation; a changed brief means a new storyboard. | |
| 5 | Mock positions use 1600 × 900 frame coordinates, not a coarse layout grid. | |
| 6 | The revision log is committed to Git with the board. | |
| 7 | The sketch mock is drawn automatically after every new plan. | |

Additional comments:

Add comments beside any section, decision or default before implementation.
