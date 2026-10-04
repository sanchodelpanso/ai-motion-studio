**Session 1 — explanation continuity, visual direction and pacing**

Status: **Implementation plan and progress record, 4 October 2026; revised the same day after review.** It was checked against the working tree at `b46d747`; build steps 0 and 1 are now implemented, while the later steps remain planned. It builds on the creator's review of `renders/video/from-brief-to-video-inside-cs-motion-20261004-093247.mp4` and on [the Session 0 verification record](session-0-verification-2026-10-04.md).

The review revision added:

- the voice-over publishing path (S1-08)
- version checks on every proposal (S1-10)
- an explicit dependency model in place of a fixed staleness rule (S1-10)
- persistent narration part IDs (S1-05)
- entities in the preparation of older boards (S1-05)
- a palette contract in place of the sketch's style code (S1-06)
- a final review after connecting (S1-09)
- a build order that follows the flow, with a preserved baseline (S1-13)

A second review tightened four contracts:

- deterministic migration IDs (S1-05)
- named hashes for every version check (S1-10)
- invalidating every drawing when a shared style changes (S1-10)
- explicit scene boundaries as the only neighbour input to a drawing (S1-06)

**Progress, 4 October 2026: build steps 0 and 1 are implemented** and waiting for the creator's step 1 gate (S1-13).

- **Working copy.** `from-brief-to-video-s1` was copied from the baseline.
- **Planning v5.** New plans carry entities, scene links, narration parts with ids, and anchored beats and type cues. A plan from the arrays brief, `one-step-or-every-step`, followed the contract and sketched with no layout issues.
- **Older boards.** Every existing board loads through the upgrade with its sketch and look hashes still matching, and its voice clips unchanged.
- **Preparation.** One run on the working copy flagged only scene 3's missing link into scene 4. The proposal is left unkept for the creator.
- **Keep path.** Keeping a preparation was checked on a throwaway copy, which was then deleted.
- **Step 1 review fixes.** Browser imports use the same legacy upgrade as the server; a preparation keeps existing pause timing; keeping or discarding names the exact proposal reviewed; incomplete v5 replies enter the repair turn.

Plans carry no engineering time estimates. Work follows [the roadmap](../ROADMAP.md) in order. Section and decision IDs are stable so comments can refer to them.

**S1-01 · Outcome and scope**

Session 0 produced a board that can be planned, reviewed and exported. Session 1 is about making it explain well:

- The explanation is checked as a whole before anything expensive is drawn.
- The picture is designed for the chosen look, not inherited from the review sketch.
- Timing comes from the voice the viewer will hear.
- Rendered frames are reviewed for what a viewer actually sees.

```text
Brief (+ optional production target and look)
  → plan: narration, entities, each scene's purpose / assumes / establishes / link,
    beats anchored to sentences, pauses with a reason, keep
  → sketch mock, drawn automatically, for review only: nothing downstream reads it
  → explanation review: the whole plan and every adjacent pair → findings with plan patches → accept
  → draft voice into a speech cache (local Kokoro, one clip per sentence) → measured timing proposal
    → preview → pacing review → accept: the board is retimed and the voice-over and subtitles are republished
  → visual direction for the target and look: how each entity is depicted, and per scene the view,
    composition, camera, how each beat is staged and what carries across the cut → review
  → Canvas production from the explanation, the direction and the measured timing
  → visual review of rendered frames and text bounds → findings with direction or redraw patches
  → connect the cuts whose narrative link already holds → final review of what connecting changed → export
```

Session 1 works on `from-brief-to-video-s1`, a copy of the architecture board. The original board stays untouched as the Session 0 baseline (S1-13). Session 1 is done when, on the working copy:

1. A request to draw a free-staged scene contains no mock plan, mock frames, mock code (the sketch's style included) or planner composition. This is checked in the saved request, not assumed.
2. The board has entities, and every scene shows its purpose, what it assumes, what it establishes and its link to the next. The 3→4 transition has a finding with evidence and a patch, and the patch is accepted as a revision. Record whether the review found it or the creator added it.
3. Scene lengths and cue times come from measured clip durations. Every pause shows its reason. The board's longest silent intervals are listed, and each is either kept with a reason or shortened. After timing is accepted, the voice-over track, its manifest and the exported subtitles all follow the accepted timing.
4. On a copy of the baseline's original drawings, the scene 18 label/frame collision and the scene 21 repeated label each get a finding with frame evidence and a proposed patch. Record whether the critic, the deterministic checks or the creator found each one: this measures detection. On the regenerated section, findings are judged on their merits. Each has evidence and a patch, and accepting a patch redraws only the scenes it affects.
5. A proposal made before a conflicting change is refused when it is accepted, never applied over the newer work.
6. Editing one scene's narration marks stale exactly the artifacts whose recorded inputs changed (S1-10), each with its cause:
   - that scene's timing, direction and drawing
   - a neighbour's direction or drawing, when the link or boundary it used changed, and a connection, when either drawing or the style changed
   - the assembled timeline, when a duration changed

   Later scenes' drawings stay reusable when only their position on the timeline moves.
7. The creator accepts the representative section (S1-13), produced after the explanation review and measured timing, in the board's art direction. Only then is the whole video produced again.

Not in Session 1:

- Blender reading the direction record. The record is target-aware so Blender can read it later; the Blender prompt audit stays a follow-up (S0-12).
- Word-level alignment or a forced aligner. Anchors are sentences.
- Loudness normalization, the ending fade and quota ergonomics. These are separate follow-ups.
- MotionPlan beyond what this needs, and the native renderer.
- Claims about learner outcomes. A creator's preference is not evidence of learning.
- Automated tests (MVP rule) and engineering time estimates.

**S1-02 · Evidence**

The export works. The board has 27 scenes and four rewrite revisions with guidance provenance, and it was accepted at revision 4. Every scene is in the board's art direction with free staging. ffprobe reports 523.5 s at 1920 × 1080 and 30 fps, with AAC audio and an English subtitle stream.

None of that establishes explanation quality. The creator's review found four problems, and the code explains each one:

| Problem | Where it comes from |
| --- | --- |
| Schematic pictures | `STORYBOARD_SYSTEM` ([generate.ts](../src/storyboard/generate.ts)) tells the planner its plan "is drawn first as a plain mock for review: labelled boxes, rows of cells, arrows…". The planner also commits each scene to a `composition`, `camera` and `focus`. In free staging, [look2d-job.ts](../tools/look2d-job.ts) still builds the look's vocabulary from mock objects (`thingsOf`). `scenePrompt` still sends the full mock plan JSON, the mock frames, and the planner's composition, camera and focus point. The prompt asks for new staging while handing over the schematic it is meant to replace. |
| Empty time | See the timing breakdown below. Most of it comes from the planner's words-per-second estimate, not from holds anyone chose. |
| Label collisions | Free Canvas code is checked only for whether it runs ([animatic-check.ts](../tools/animatic-check.ts)). Nothing inspects rendered text. `layoutProblems` checks only the mock. |
| Abrupt transitions | Scene 3 ends on "input typed by a stranger into a web form". Scene 4 opens on JSON storage. Nothing in the plan says how one leads to the next, and no step reviews adjacent scenes together. A seamless visual cut cannot supply the missing reasoning. |

Timing on the architecture board, from `renders/voice/from-brief-to-video-inside-cs-motion/manifest.json`:

- **Time outside clips.** 41 clips hold 394.35 s of audio in a 523.5 s timeline, which leaves 129.15 s (24.7%) outside clips. 30 of the 41 clips leave more than 2 s of their slot unused, and none overruns. The largest unused slots are 14a (6.7 s), 18 (5.6 s), 01a (5.4 s), 15b (5.1 s) and 10 (5.1 s).
- **Narration rate.** The narration is 1,099 words. `normalizeBoard` timed it at 2.4 words a second, which gives 457.9 s. Kokoro spoke it in 394.4 s of audio, about 2.8 words a second including clip edges. That difference alone is about 63 s.
- **Pauses and minimums.** Pause weights add 51 words, about 21 s at 2.4 words a second. Every scene is also at least 1.5 s longer than its spoken estimate: about 40 s over 27 scenes, wherever the model's own seconds were not longer.
- **Summary.** Together these roughly account for the 129 s. About half of the empty time is an estimating error, not a hold anyone chose. These are candidate intervals, not proof of waste: a clip can contain silence, and a hold can be the point.

**S1-03 · Decisions**

| ID | Decision | Comments |
| --- | --- | --- |
| D01 | The explanation plan owns the audience, objective, causal steps, narration, entities, what each beat shows and proves, misconceptions and `keep`. It stops writing composition, camera and screen position. Specific colours or arrangements are required only when the explanation depends on them. Narration parts (sentences and pauses) have persistent IDs: cues anchor to them, and voice clips are named by them. | |
| D02 | A visual director writes a direction record for the chosen target and look. The record says how each entity is depicted, and, per scene, the view, composition, camera, how each beat is staged and what carries across the cut. Canvas production reads it. | |
| D03 | The sketch mock is still drawn automatically after every plan, for review only. Production never reads its layout, primitive kinds, code, frames or step times. Keeping the sketch's layout is an explicit staging choice (`keep`), not a default. *Creator decision, 4 October 2026.* The look's style is generated from a palette-key contract, not from the sketch's style code. Checking that undrawn sketch scenes still play on it is a separate step after generation. | |
| D04 | A correction goes to the source responsible for it: meaning to the plan, arrangement to the direction, a drawing defect to the scene's code, timing to the measured timeline. | |
| D05 | An explanation review reads the whole plan and every adjacent pair before anything expensive is drawn. The model writes each scene's purpose, assumptions, what it establishes and its link; the creator doesn't annotate beats by hand. | |
| D06 | Timing is measured from a local draft voice before production. Pauses carry a reason and a length in seconds. The requested length is a budget, and scenes are not padded to reach it. A timing proposal never changes the active voice-over. Accepting it retimes the board and republishes the voice track, manifest and subtitles from cached speech. | |
| D07 | Visual review uses rendered frames, readable crops and text bounds. A sandbox pass shows only that code runs, not that the frame reads well. One still frame says nothing about motion. | |
| D08 | Critics write findings, and editors propose patches that are shown before acceptance. Every proposal records the versions it was made against and is refused at acceptance if they have changed. Each finding gets at most one automatic repair. Unresolved findings stay visible. There is no model-to-model loop. | |
| D09 | Every produced artifact records the named inputs it was made from: the scene's explanation, its neighbours' links, the vocabulary, its direction, scene-local timing, the style, the neighbouring drawing. Staleness follows those recorded inputs, not a fixed rule. Redrawing a scene and rebuilding the assembled timeline are separate operations. | |
| D10 | Critic, director and editor are passes of the same model with different context: Claude through the CLI (S0 D08). No new provider, fine-tuning or agent framework. | |
| D11 | No automated tests, and no engineering time estimates (S0 D09, D10). | |

**S1-04 · Existing code this changes**

Checked against the working tree at `b46d747` on 4 October 2026.

| Code | What happens |
| --- | --- |
| [generate.ts](../src/storyboard/generate.ts) | `STORYBOARD_SYSTEM` and its example are rewritten to the S1-05 contract: no mock kit, no composition, camera or focus, plus entities, scene links, anchored beats and reasoned pauses. `PLANNING_VERSION` becomes 5. `sceneFrom` and `normalizeBoard` read the new fields, assign narration part IDs and turn `says` into anchors. The 2.4 words-a-second duration stays only as a placeholder until timing is measured. `rewritePrompt`'s outline includes each scene's purpose and link, and the scene being rewritten shows its part IDs. |
| [explanation-planning/SKILL.md](../library/learning/skills/explanation-planning/SKILL.md) | Step 7 ("The plan is drawn first as a plain mock…") is rewritten around entities and `keep`. A step is added for each scene's purpose and link to the next. The guidance hash and snapshot change by themselves. |
| [types.ts](../src/storyboard/types.ts) | `StoryboardDoc` gains `entities`, `target` and `timing`. `StoryScene` gains `purpose`, `assumes`, `establishes` and `link`. Narration items become `{id, say}` and `{id, pause, …}` with persistent IDs, and a board with plain strings is upgraded once on load. Beat and type cues gain an optional anchor to a part ID. `StoryPause` gains `reason` and `seconds`. `Finding` gains stage, category, evidence and a patch, and a patch gains its base (S1-10). `Revision.author` gains `review` and `timing`. `Look2D` gains `direction`. `Look2DScene` gains named `inputs` and the code hash of the drawing it was connected to. `checkStoryboard` validates the new fields, and `carryProduction` carries them on import. |
| new `src/storyboard/direction.ts` | The direction types, including each scene's `opens` and `closes` boundaries; the director's instructions and request; target capabilities; normalization; and each scene direction's recorded inputs. |
| new `src/storyboard/staleness.ts` | `explanationHash`, `sceneTimingHash`, `directionVersion`, `boundaryHash`, `styleHash` and `codeHash`. `staleness(doc)` compares the current input hashes of every artifact with the recorded ones and lists stale artifacts with their causes (S1-10). Pure. |
| [animatic.ts](../src/storyboard/animatic.ts) | `stylePrompt` takes the direction's vocabulary in place of `depict`, and a palette-key contract in place of the sketch's style code (`current`). `scenePrompt` gains a `direction` input. For free staging it drops the plan JSON, mock frames, `Composition:`, `Camera:` and "The eye lands at". Neighbour context comes from the scene boundaries (the previous scene's `closes`, the next scene's `opens`) and both links, instead of `visuals[0]`. The schematic-mock paragraph in `ANIMATIC_SYSTEM` is limited to the review sketch. `connectPrompt` adds the previous scene's `closes`, this scene's `opens` and the link between them. |
| [look2d-job.ts](../tools/look2d-job.ts) | A `direction` phase is added before `style`. `thingsOf` is deleted. The mock plan and frames are sent only for `keep` staging, and the sketch's style code never is. `keep()` records the drawing's named inputs. Today `connected` survives as long as the scene's own hash is unchanged; instead, a connection records the previous scene's code hash. Every outgoing request is written to the run's trace folder. `checkStyle` still runs undrawn sketch scenes on the new style after generation, as a playback check, and its repair message names only the missing keys. Connecting is followed by a final probe and review (S1-09). |
| [Look2D.tsx](../src/storyboard/Look2D.tsx) | A try becomes "Write the direction", then review and edit, then "Draw N scenes". `mockFrames` is sent only for `keep` staging. Stale scenes show their cause. |
| [NewStoryboard.tsx](../src/storyboard/NewStoryboard.tsx) | An optional "Produce in" field next to the art direction: Canvas 2D, Blender 3D or decide later. |
| [mock-job.ts](../tools/mock-job.ts), [mock-plan.ts](../src/storyboard/mock-plan.ts) | The contract is unchanged. The sketch prompt omits "The eye lands at" when a scene has no focus of its own, so the sketch lays itself out from the explanation. `contentHash` is unchanged: new plans leave composition empty and focus at its default. |
| [plan-review.ts](../tools/plan-review.ts) | Gains `reviewExplanation` and `prepareForReview` (entities, links, beat attention and anchors, pause reasons). `editPlan` applies several scene edits as one revision, because a transition patch spans two scenes. Rewrites keep their strict revision check. Review patches are checked against their base scene hashes (S1-10). Accepting a patch records the finding it came from. |
| [edit.ts](../src/storyboard/edit.ts) | `applySceneEdit` handles the new fields. Anchors refer to part IDs. Deleting an anchored part is refused with the cues listed, and nothing is matched by text or position. A measured retime is applied as an edit through `retime`. |
| [PlanPanel.tsx](../src/storyboard/PlanPanel.tsx), [SceneEditor.tsx](../src/storyboard/SceneEditor.tsx) | The outline shows the entities and each scene's purpose, assumptions, what it establishes and its link, with findings shown on the cut between two scenes. Finding cards show evidence and a patch before and after, and a stale patch offers "Propose again". A Pacing section is added. The editor edits narration as one row per part, keeping IDs, with a part picker per beat and a reason and seconds per pause. |
| [narration.ts](../src/storyboard/narration.ts), `narrationParts` in types.ts | One voice clip per spoken part, with ID `<scene id>/<part id>`. Part spans come from measured durations when `doc.timing` matches, otherwise from the estimate with pause seconds. |
| [voice.ts](../tools/voice.ts), [kokoro.py](../tools/voice/kokoro.py), [VoicePanel.tsx](../src/storyboard/VoicePanel.tsx) | Speech goes into a cache keyed by text and voice settings, separate from the active voice-over. Publishing remixes cached clips at the accepted starts without loading the model, and swaps the track and manifest atomically; the manifest records the timing hash. The panel groups clips by scene and shows when the voice-over is out of date. With measured timing, `fit` retakes are off: the slot is the clip. |
| [video-export.ts](../tools/video-export.ts) | Refuses to export with a voice-over whose manifest timing doesn't match the board, and says how to rebuild it. Subtitles already follow the manifest's clip starts. Warns when a scene's drawing has not passed visual review. |
| new `src/storyboard/timing.ts` | The measured layout and pacing report: pure functions. |
| new `src/storyboard/frame-probe.ts` | In the browser: probe times, contact sheets, motion strips, the text-bounds recorder and deterministic layout checks. |
| new `tools/visual-review.ts` | The render-stage critic job. |
| [vite-storyboard.ts](../tools/vite-storyboard.ts), [vite-voice.ts](../tools/vite-voice.ts) | Routes for preparation, review, the timing proposal and its acceptance, direction edits, visual review and staleness, under `/api/storyboards/…`, which the API process already forwards. Cached clips are served for the timing preview. |
| [prompt.ts](../src/storyboard/prompt.ts) (Blender) | Unchanged in Session 1. It still tells Blender runs that "blocking frames drawn from the 2D animatic" give composition and timing. That is the Blender follow-up. |

**S1-05 · The explanation plan and the production profile** (build step 1)

The planner writes what must be understood and what proves it, not where things sit. Planning v5 adds this to the contract:

```json
{
  "entities": [
    {"id": "draft", "name": "Draft plan", "means": "model output nobody has checked yet", "states": ["unchecked", "checked"]},
    {"id": "board-file", "name": "Storyboard file", "means": "the saved plan: one JSON file per video"}
  ],
  "scenes": [{
    "id": "checked-not-trusted",
    "purpose": "Show that model output is a draft until it is checked",
    "assumes": ["a model writes the plan"],
    "establishes": ["output is checked, rebuilt or compiled before it is used"],
    "link": "The checked plan is saved; the next scene opens that saved plan.",
    "narration": [
      "You might expect the model's answer to go straight into the video.",
      {"pause": "the draft heads for the video and is stopped", "reason": "predict", "seconds": 1.5},
      "Instead, the answer is treated as a draft."
    ],
    "beats": [
      {"says": 0, "shows": "the draft taking the direct path to the video", "attend": "draft"},
      {"says": 1, "shows": "the direct path ruled out"},
      {"says": 2, "shows": "the draft diverted to be checked", "attend": "draft", "at": "end"}
    ],
    "type": [{"says": 2, "text": "Draft"}],
    "keep": ["An unchecked draft is distinguishable from a checked result", "The direct path is shown and ruled out"]
  }]
}
```

The example uses the architecture board to show the shape. The prompt's own example stays domain-neutral, because models copy it more closely than they follow rules.

- **Entities.** These are the things the explanation talks about, with the states it relies on. They replace deriving a vocabulary from mock objects. They also let `keep` say "unchecked vs checked" without naming a colour.
- **Scene links.** `purpose`, `assumes`, `establishes` and `link` are one short line each. The last scene's `link` says how the video closes.
- **Narration.** One sentence per string. A pause is `{pause, reason, seconds}`, where `reason` is one of `read`, `predict`, `compare`, `observe` or `transition`.
- **Beats and type.** Each beat or type cue says which narration item it lands with (`says`, the item's index as written). `at: "end"` lands it as the words finish, for a result that should follow its explanation. Times come from the timeline, not the planner. The planner never sees or writes part IDs; normalization assigns them and turns `says` into an anchor.
- **Dropped from the contract.** `composition`, camera shot, angle and move, `focus`, `motion` and `visuals`. Transitions go to the director too.

Stored form:

- **Old fields stay.** The fields dropped from the contract stay in the type, because old boards, the sketch and Blender read them. New plans fill them with neutral defaults: composition empty, focus `[0.5, 0.5]`, camera blank, transition `Cut`. Readers stop treating those defaults as instructions (S1-06).
- **Narration parts with persistent IDs.** Each narration item is one part: `{id, say}` for a sentence, or `{id, pause, reason?, seconds?}` for a pause. IDs are short, random, unique within the scene and never reused, so a deleted part's ID cannot come back and catch an old anchor. Normalization assigns them to new plans and splits a string of several sentences into one part each.
- **Upgrade on load, with deterministic IDs.** A board saved with plain strings is upgraded whenever it is read: strings are split into sentences, and each part gets a migration ID from its position, `m1`, `m2` and so on within the scene.
  - `readStoryboard` reads the file afresh on every request, so the IDs have to come from the unchanged file to be the same each time. They do: opening the editor and requesting a proposal see the same IDs for the same sentences.
  - The upgrade is saved with the board's next write, which runs the same upgrade on the file it reads before applying its change.
  - Reading never writes. That keeps the untouched baseline board untouched; it simply yields the same IDs on every read.
  - New parts get random IDs of another form (`p` and six base-36 characters), so they never collide with a migration ID, and no part ever gets an `m` ID again.
  - Hashes are computed over the upgraded form, so they don't change when the upgrade is saved.
  - The working copy of the architecture board gets its IDs this way. There is no other migration.
- **Anchors.** A beat or type cue keeps its time and gains an optional third element: `[t, text, {part, at?, attend?, inferred?}]`, where `part` is a part ID. Every existing reader destructures `[t, what]` and keeps working. The timeline resolves `t` from the anchor (S1-08); before timing is measured, `t` is the estimate.
- **Inferred anchors.** A cue without a valid anchor gets one from its time: the part whose estimated span contains it, marked `inferred`. Preparation (below) proposes real anchors in their place, and an inferred anchor is shown for review until it is confirmed.
- **Anchors through edits.** The narration editor edits parts as rows. Rewording a row keeps its ID, a new row gets a new ID, and deleting a row deletes its ID. Deleting an anchored part refuses the save, listing its cues, until each is re-anchored or removed. Nothing in the editor matches parts by text or position, so a deletion, a replacement and a repeated sentence can't be confused.
- **Anchors in model rewrites.** Rewrites and review patches see narration with its part IDs and return them for every part they keep or reword. If a reply drops an anchored ID or invents an unknown one, the before/after view lists the affected cues, and they must be re-anchored by hand before the proposal can be saved.
- **Pause seconds.** `StoryPause.seconds` is used when present. Old boards' `weight` becomes weight ÷ 2.4 seconds, shown as "no reason given".

Preparing a board planned before v5:

- **What it proposes.** `prepareForReview(board)` makes one opus/medium call that proposes everything the director and the review need from an older plan: board-level entities with their states; each scene's purpose, assumptions, what it establishes and its link; each beat's attention entity and its anchor, in place of the inferred one; and each pause's reason. The old estimated pause duration stays unchanged until measured timing.
- **How it is saved.** It is a proposal with a unique id and a base (S1-10), shown before and after. Keeping or discarding names that id, so another proposal made on the same revision cannot be accepted unseen. Accepting it saves one revision with author `review`. Entities are recorded under `$board`, as `planChanges` already does for board-level fields, and scene fields are recorded per scene.
- **Why it matters.** The director requires entities, so a board without them cannot get a direction. This is how the working copy of the architecture board acquires the director's input contract instead of being planned again.

The production profile:

- **Target.** `doc.target` is `canvas` or `blender`, picked in the brief form or later in Look & style. "Decide later" leaves it unset, and a plan can still be made. Like the art direction, it is not sent to the planner.
- **Look.** The look stays where it is: the board's art direction, a library look version, or a 2D try. The profile is the target plus the look, and a direction is written for one profile.
- **Capabilities.** Each target's capabilities are prompt text in `direction.ts`. Canvas: the kit's 2D drawing; `camera()` pans and zooms a flat plane; isometric or pseudo-3D only as drawing; no images; the page's fonts; 1600 × 900 with title safe. Blender: a perspective camera, lights, materials and the csm library. Blender's text is written now and used once Blender reads directions.

**S1-06 · The direction, and production without mock defaults** (build step 4)

The direction record lives in `direction.ts` and is stored on the look it serves, as `Look2D.direction`. Blender will keep its own on the sequence later.

```ts
interface Direction {
  target: 'canvas' | 'blender';
  look: string;            // lookStamp hash of the look it was written for
  revision: number;        // the plan revision it was written from
  timing?: string;         // the timing hash, when timing was measured first
  vocabularyHash: string;  // what the style's helpers were written from
  vocabulary: { entity: string; depiction: string; states?: Record<string, string> }[];
  continuity: string[];    // what holds across scenes in this look: where recurring things sit, what each colour means
  scenes: Record<string, SceneDirection>;
  engine: string; model: string; effort?: string; at: number; cost?: number;
}
interface SceneDirection {
  view: string;            // overview, cutaway, close-up, process, comparison, interface…
  why: string;             // why this view serves the scene's purpose
  composition: string;
  camera: string;          // "holds wide; pushes in on the check at beat 3"
  beats: string[];         // how each planned beat is staged, by index
  carries?: string[];      // entities that continue from the previous scene, in the same place and state
  opens: string;           // the boundary in: what is on screen at the start, where, in what state, how framed
  closes: string;          // the boundary out: the same, at the end
  transition: string;
  inputs: Record<string, string>;  // named hashes it was written from (S1-10)
  hand?: true;             // edited by the creator
  previous?: Omit<SceneDirection, 'previous'>;
}
```

The director's request:

- **What it gets.** The title, lede, objective and audience; the entities; every scene's purpose, assumptions, what it establishes, link, narration, beats (what each shows, its attention target and anchor), `keep` and duration (measured, when it is). It also gets the target's capabilities, the look (notes, `lookLines` of its spec, and its references as images) and the board's continuity. For a library look, it gets that version's showcase applications as depiction examples: title, perspective and brief, not their code.
- **What it never gets.** The mock plan, mock frames, mock code (the sketch's style included), or an older plan's composition, camera or focus.
- **One call per profile.** One call covers the whole video, so the vocabulary is consistent and variation is chosen across scenes, not scene by scene. "Direct again" redoes one scene with its neighbours' boundaries (the previous scene's `closes`, the next scene's `opens`) and links as context, and keeps the previous version.

The director's rules:

- Depict each entity once, in the look, and reuse that depiction. A state change shows as a change to the same depiction.
- Choose each scene's view from what its purpose needs: an overview to set up; a cutaway to show what's inside; a close-up for a detail that matters; a comparison side by side; a process for a flow; an interface view where the real interface is the evidence.
- Vary where the idea changes. There is no quota of angles.
- Each beat's attention target is where the eye goes, and the eye gets there with restraint.
- Every label, number and sign has clear space of its own.
- An entity carries across a cut only where the scene's link says the idea continues.
- Write each scene's `opens` and `closes` concretely (what is on screen, where, in what state, how it is framed), so a neighbour can be drawn from the boundary alone. Where an entity carries across a cut, a scene's `opens` matches the previous scene's `closes`.
- Stay within the target's capabilities, and keep every line of `keep`.

How production changes:

- **Two-step try.** A try writes the direction and stops. The creator reads the vocabulary and the per-scene table (view, why, composition, camera, staging per beat), edits it or directs a scene again, then draws the picked scenes. Reviewing the direction as text costs far less than reviewing drawings.
- **Style.** The style writes one helper per vocabulary entry and begins with `// Depicts:` lines, as now. Its scene list shows each scene's purpose and view instead of its first four visuals.
- **A palette contract, not the sketch's style code.** Undrawn scenes play their sketch on the look's style, and the sketch needs only names from it: the keys of P (`PALETTE_KEYS` plus one per colour meaning) and the fields of `LOOK`. `paletteContract(doc)` lists those names with what each means, and that list is all the request gets. `stylePrompt`'s `current` is not passed for a direction try, so no sketch code reaches generation. Running the undrawn sketch scenes on the new style stays a separate check after generation (`checkStyle`), and its repair message names the missing keys only.
- **Scenes.** A scene is drawn from "What it explains" (purpose, narration, beats with what each shows and its time, type cues, `keep`, entities and states), "Its direction", and "Around it": the previous scene's `closes`, the next scene's `opens` and both links. It never sees a neighbour's full direction, so the boundary it used is all it depends on.
- **Boundaries in the editor.** When a scene direction is edited by hand, its `opens` and `closes` are shown beside the edit, to confirm or update. A neighbour depends on them, not on the composition, so a composition change that leaves the boundaries as they are doesn't reach the neighbour. Connecting compares real drawn frames and catches a boundary that no longer describes the drawing. `keep` staging keeps today's mock-plan section; that is the explicit "use the sketch's layout" choice.
- **Saved requests.** Each outgoing request of a look job is written to its run folder, `renders/agent-runs/<stamp>-look2d/`, through `tools/agent-trace.ts`. The step 4 gate is then a search through saved files, not an assumption.

**S1-07 · Explanation and continuity review** (build step 2)

`reviewExplanation(board)` in `plan-review.ts` runs one review at a time per board, inside `hold`, with Claude opus at medium effort and the current guidance (stamped as rewrites are). Nothing is drawn first.

- **What it gets.** The brief (audience, what they know and what's new to them, objective, misconceptions, facts, leave out), the entities, every scene in order (purpose, assumptions, what it establishes, link, narration, beats with what they show) and the open findings.
- **How it reads.** It reads the whole outline first, then goes pair by pair (1→2, 2→3, …), because a scene cannot establish its own transition.
- **Categories.** `prerequisite` (relied on before it is introduced, or beyond the audience), `causal-gap`, `topic-jump`, `omission`, `repetition`, `no-advance` (the scene doesn't move the argument), `misconception` and `fact`.
- **What each finding holds.** Its scenes (a pair for a transition), beats, the quoted narration as evidence, why it matters, and a proposed patch. A patch is a set of scene edits, at most two scenes, through the existing edit helper.
- **Nothing applied automatically.** The Plan tab shows each patch before and after, using the rewrite view. The creator accepts it, edits and then accepts it, discards it, or marks it as not needed and says why.

Accepting a patch:

- The patch is checked against its base first (S1-10). Every scene it edits or quotes must still have the explanation hash it was proposed against, and every scene it edits the same timing hash (S1-10). If one has changed, the patch is refused with a 409 and marked `stale`, and "Propose again" reruns the review for that finding's scenes only. The plan's revision may have moved on through edits to other scenes; rewrites keep their stricter check that the revision is unchanged.
- `editPlan` applies the edits as one revision with author `review`, the finding's text as its note, and the finding's ID.
- The changed scenes are sketched again, as today.
- One automatic re-check covers the pairs touching the changed scenes, in a small request with only those scenes. Its findings are shown, never applied.
- `fact` findings are `factual` and block acceptance. Misconception findings use the existing `misconception` kind, and everything else is a `note`.

Older boards are prepared first (S1-05), so the review reads entities, links and anchors on the working copy of the architecture board just as it would on a v5 plan.

Example to inspect, scenes 3→4. The checking scene ends by establishing that the checked plan is saved, and scene 4 reveals the storyboard JSON as that saved plan, carrying the checked document through the cut. Verify the wording against the actual architecture before accepting it: the checked output becomes a board through `normalizeBoard` and `storyboard-store.ts`.

**S1-08 · Measured timing and pacing review** (build step 3)

Measuring never touches the active voice-over. Today `runVoice` speaks the clips, mixes the track and writes the manifest in one run, and export reads that track and the manifest's clip starts for the audio and subtitles. Running it for a proposal would change playback before anything is accepted. So measuring, previewing and publishing are separate:

1. **Speak into a cache.** "Measure timing" (in the Plan tab's Pacing section, and in Voice-over) speaks locally, with the board's voice settings, every spoken part that has no cached clip yet. There is no model call and no cost. Clips go to `renders/voice/<board>/cache/<key>.wav`, where the key is a hash of the speakable text, voice, speed, model and number setting. Nothing else is written: no track and no manifest. A sentence that is moved, or whose scene is reordered, is never spoken again.
2. **Propose.** `timing.ts` lays the board out from the cached durations (below). The proposal and its base (the plan revision, each scene's narration hash, the voice settings) are saved as `renders/voice/<board>/timing-proposal.json`, so the proposal survives an API restart.
3. **Preview.** "Preview timing" plays the cached clips at the proposed starts in the browser (Web Audio), with the pacing strips and the narration highlight. The board and the active voice-over don't change.
4. **Accept.** The proposal is refused if its base has changed; measuring again is cheap, because the cache holds every unchanged sentence. Otherwise the board gets one revision with author `timing`, and `doc.timing` records the accepted durations and their hash.
5. **Publish.** The voice-over is rebuilt from the cached clips at the accepted starts, without loading the model: `kokoro.py` skips loading it when there are no clips to speak, or a small Node mixer does the same job. The new track is written under a new file name. Then `manifest.json` (each clip's start, seconds, text and cached file, plus the timing hash) is replaced by an atomic rename, and the old track is deleted. Export only ever sees a track and manifest that belong together, and its subtitles follow the accepted starts, because export reads them from the manifest.
6. **If publishing fails.** The board and the manifest are separate files, a limit already noted in Session 0. If publishing fails after the board is saved, the manifest's timing hash no longer matches `doc.timing`. Voice-over then shows "out of date: Rebuild voice-over", and export refuses with the same message until the voice-over is rebuilt.

The clips:

- **One clip per spoken part.** The clip ID is `<scene id>/<part id>`, so an inserted sentence doesn't shift the IDs of later sentences. The panel labels clips by position ("03 · 2"). This replaces the per-scene `12a`/`12b` clips, and subtitles become one per sentence. Old manifests are spoken again; there is no compatibility path.
- **Each duration is the audio that plays.** Each part's measured duration is exactly the audio that plays. A pause's part is its own seconds.
- **Stored on the board.** `doc.timing` is `{voice, speed, model, at, parts: {sceneId: {partId: seconds}}, hash}`, small enough to commit with the board.
- **Script boards.** Measured timing applies to voice-overs spoken from the scenes' narration. A board using a separate script keeps today's path.

The layout, in `timing.ts` (pure):

- **Scene length.** A scene is a lead-in, its parts back to back, and a tail. The clips' own edge silence gives the breath between sentences. The lead-in and tail have board defaults and can be edited per scene.
- **Cue times.** Beat, type and sound cues resolve to the start, or `at: "end"`, of their anchored part.
- **A proposal, not an edit.** The result is shown as a proposal: each scene's old and new length, and the cues that move. Accepting it applies it as one revision with author `timing`, through `retime`, then publishes the voice-over.
- **Budget.** The total is shown against the requested length as a budget ("7:02 of 8:00"). Nothing is padded to reach it.
- **Highlighting.** `narrationParts` uses the measured spans when `doc.timing` matches a scene's narration, so the page's narration highlighting follows the real voice.
- **Narration edits.** After timing is accepted, a narration edit to a scene speaks only its changed sentences into the cache and proposes new timing for that scene. Accepting it retimes that scene and republishes the voice-over. Cue times are scene-local, so later scenes move on the timeline without their drawings becoming stale (S1-10).

The Pacing section shows one strip per scene: speech, pauses coloured by reason, lead-in and tail, with beats as ticks. Below it are lists, longest first:

- **Silence.** Time outside voice longer than 2 s, with its reason or "no reason given".
- **No planned activity.** Stretches longer than 4 s with no beat or type cue, with what the last beat put on screen.
- **Overflow.** A cue anchored past its scene's end, or a type cue that appears after its sentence has ended.
- **Budget.** The total against the budget.

Each item offers keep (with a reason), shorten (by editing the pause or tail) and go to the scene. These metrics nominate intervals; they don't decide them. Nothing is shortened automatically. Narration is not sped up and decorative motion is not added to hide a gap.

On the working copy, measuring removes the slack that came from the rate estimate, leaving lead-ins, tails and pauses. Start with scenes 14, 18, 01, 15 and 10, where the baseline had its largest unused slots (clips 14a, 18, 01a, 15b and 10), and decide each before changing anything.

**S1-09 · Visual review of rendered frames** (build step 5)

Probes, in `frame-probe.ts` in the browser:

- **Probe times.** For each scene in the look: each beat plus a settle time, the densest moment (the most text drawn), the last frame, and the first frame of the next scene.
- **Motion strips.** For motion, a strip of six frames over 1.5 s after each beat that moves something, and over each cut (±0.75 s).
- **What is sent.** A contact sheet, a grid of small frames composed on a canvas, plus full-resolution 1600 × 900 JPEGs of the probe frames.
- **Who captures.** The page captures them, as it does for connecting cuts. The job carries on if the page closes afterwards.

Text bounds and the checks on them:

- **The recorder.** While probe frames are drawn, the context is wrapped. `fillText` and `strokeText` record the text, the font, `measureText`'s actual bounding box and `getTransform()`, which gives a box in frame space. `kin` and `pill` go through `fillText`, so they are covered.
- **Overlap.** Two different texts overlapping.
- **Title safe.** Text outside title safe (x 80–1520, y 45–855).
- **Size.** Text smaller than 24 px on the 1600-wide frame, which is under 29 px at 1080p.
- **Missing words.** A type cue's words not drawn after its time.
- **Repeats.** The same text drawn in two places at once. This is a candidate ambiguity, not a defect by itself.
- **Beyond these checks.** Free Canvas code exposes no geometry for its shapes, so a label crossing a frame line (scene 18) is the critic's to find, from a crop.

The critic, in `tools/visual-review.ts` (Claude opus at medium effort, with images, a few scenes per call):

- **What it gets.** The contact sheet, the full-resolution frames, 2× crops around every flagged box, the motion strips, the narration and beats with what each shows, `keep`, type cues, the scene's direction (when there is one; the baseline copy has none) and the deterministic findings.
- **Rubric.** Important information has clear space; labels sit with their objects; nothing is clipped; contrast and size work at delivery resolution; the attention target reads first; counts, values and words are correct; the picture explains the narration at each beat; shared entities stay continuous across the cut. Repeated labels are flagged only when they create ambiguity.
- **Findings.** Stage `render`. Categories: `collision`, `clipping`, `contrast`, `size`, `hierarchy`, `value`, `mismatch`, `ambiguity` and `cut`. Each holds the scene, time, frame evidence and crop, and a patch. An arrangement problem gets a direction edit followed by a redraw. A drawing defect gets a redraw with a note, through the existing look draw and its `direction` text.
- **After a patch.** Only the affected scene is redrawn. Its frames and the frames at its cuts are probed again, and the deterministic checks rerun. The critic is asked again at most once per finding.
- **A pass belongs to a drawing.** A scene's visual pass is recorded against its code hash. Any change to the code (a redraw, a connect, a restore) clears the pass. Export warns about scenes in the look without a pass for their current code.

Continuity:

- **Two kinds, kept apart.** Narrative continuity findings come from S1-07; visual ones come from here.
- **Connecting comes after review.** The connector (`connectPrompt`) is a finishing step, run after the visual patches and only where the narrative link holds.
- **Candidate cuts.** Cuts are nominated by the direction's `carries`, not by labels with matching strings.
- **A final review after connecting.** Connecting rewrites a scene's code, so it can bring in a new collision or hide information the critic had already passed. After a connect run, every connected scene, and both sides of every cut it changed, is probed again. The deterministic checks rerun, and the critic reviews those frames. A defect that connecting introduced gets a patch: either a redraw of the connected scene with a note, or a restore of its pre-connect code (`previous`), which drops the connection.

Regression examples from the creator's review: the scene 18 label/frame collision, the scene 21 repeated label, and the 3→4 cut.

- **Detection is checked on the original drawings.** The new director may already avoid these defects, so they are checked on the drawings that had them. The visual review runs on scenes 18 and 21 of `from-brief-to-video-s0-check`, a copy of the untouched Session 0 baseline (S1-13), and records what it reports and what it misses.
- **Regenerated drawings are judged on their merits.** The regenerated scenes are reviewed for what they actually show; a regenerated scene isn't expected to repeat the old defect.
- **The 3→4 cut.** It is a narrative finding (S1-07), checked on the working copy before its patch is accepted.

**S1-10 · Findings, patches and provenance**

The same findings and revision system serves every stage.

```ts
interface Finding {                     // existing fields stay: id, kind, text, scenes, at, resolved…
  stage?: 'explanation' | 'timing' | 'direction' | 'render';
  category?: string;
  beats?: { scene: string; index: number }[];
  range?: [number, number];             // seconds on the board's timeline
  evidence?: string;                    // quoted narration, or what a frame shows
  frames?: string[];                    // under renders/review/<board>/
  patch?: Patch;
  by?: 'creator' | 'review';
  run?: string;                         // the review run that wrote it
}
type Patch = { status: 'proposed' | 'accepted' | 'discarded' | 'failed' | 'stale'; base: PatchBase } & (
  | { target: 'plan'; edits: { scene: string; edit: SceneEdit }[] }
  | { target: 'timing'; scene: string; change: { part?: string; seconds?: number; lead?: number; tail?: number } }
  | { target: 'direction'; look: string; scene: string; change: Partial<SceneDirection> }
  | { target: 'render'; look: string; scene: string; note: string });
interface PatchBase {                   // what the proposal was made against
  board: string;
  revision: number;                     // the plan revision
  scenes?: Record<string, { explanation: string; timing?: string }>;  // every scene it edits or quotes; timing for those it edits
  timing?: string;                      // doc.timing hash
  directions?: Record<string, { inputs: string; version: string }>;   // each scene direction it relies on
  code?: Record<string, string>;        // code hash of each drawing it was reviewed on
  style?: string;                       // the style hash the drawings were reviewed with
}
```

The hashes, all in `staleness.ts` except the first:

| Hash | Covers | Used for |
| --- | --- | --- |
| `contentHash(scene)` (existing, mock-plan.ts) | What the sketch is drawn from. Unchanged by Session 1. | The sketch only. |
| `explanationHash(scene)` | What the scene says and shows, without times: the title, narration with part IDs and pause reasons, beat and type texts with their anchors and attention, sound cue texts, `keep`, `purpose`, `assumes`, `establishes`, `link` and `hero`. | Plan patches, timing proposals, direction and drawing inputs. |
| `sceneTimingHash(scene)` | The duration, resolved cue times, pause seconds, lead-in and tail. | Plan patches that edit the scene, timing patches, drawing inputs. |
| `doc.timing.hash` | The whole board's accepted timing. | Timing patches, the voice-over manifest. |
| `directionVersion(scene direction)` | The direction's own content: view, why, composition, camera, beats, carries, `opens`, `closes` and transition. It changes on every hand edit and every "Direct again". | Direction patches, drawing inputs. |
| `boundaryHash(look, scene)` | The previous scene's `closes`, the next scene's `opens`, and this scene's and the previous scene's links. | Drawing inputs. |
| `styleHash(look)`, `codeHash(drawing)` | The look's style code, and a scene's code. | Drawings, connections, visual passes, render patches. |

The existing `contentHash` leaves out `purpose`, `assumes`, `establishes` and `link`. A plan patch is therefore checked against `explanationHash`, so an older patch cannot overwrite a newer link correction undetected.

Every proposal records its base, and acceptance checks it before anything is written, as `editPlan` already does for rewrites (board, scene, revision). If the base has changed, the response is a 409 and the patch becomes `stale`. "Propose again" reruns the critic on that finding's scope only. What each target checks:

| Target | Accepted only if |
| --- | --- |
| Plan patch | Every scene in `base.scenes` still has that explanation hash, and every scene it edits that timing hash. The revision may have moved on through edits to other scenes. |
| Preparation (S1-05) | The revision is unchanged: it touches every scene. |
| Timing proposal (whole board) | The revision, every scene's explanation hash and the voice settings are unchanged. Measuring again is cheap. |
| Timing patch (one pause, lead-in or tail) | The scene's explanation and timing hashes, and `doc.timing`'s hash, are unchanged. |
| Direction patch | The scene direction's inputs hash and `directionVersion` are unchanged. The version catches a hand edit, which changes the direction without changing its inputs. |
| Render patch | The drawing's code hash is unchanged, and so is the neighbour's for a cut finding. So are the style hash, the direction version and the scene timing hash it was reviewed against. |
| Rewrite (existing) | The board, scene and revision are unchanged, as now. |

- **Acceptance.** `kind` keeps its acceptance meaning: factual blocks, misconception is required, note is anything else.
- **History.** Plan and timing patches become revisions. Direction edits keep `previous` per scene. Redraws keep `Look2DScene.previous`, as now. Discarded and failed patches stay on their finding.
- **Bounds.** One automatic repair per render finding and one re-check of neighbours after a plan patch. Everything else waits for the creator.

Dependencies and staleness. Every artifact records the named input hashes it was made from. `staleness(doc)` computes the current hashes and reports each stale artifact with the inputs that changed. A scene's drawing and its place on the timeline are separate, because cue times are scene-local: shortening scene 3 changes scene 3's local timing, so it is redrawn, and every later scene's start, so the timeline is reassembled. It does not change later scenes' drawings.

| Artifact | Records | Stale when | Redone by |
| --- | --- | --- | --- |
| Scene sketch (review only) | The scene's content hash: narration, beats and times, type, duration, `keep` (existing). | The scene's content changes, including a timing acceptance that retimes it. | Sketched again by the existing cheap path. |
| Style (one per look) | The vocabulary hash and the look stamp. | An entity is added, removed or changed, a vocabulary entry is edited, or the look changes. | The style is written again, after a warning that every drawn scene will need redrawing. |
| Scene direction | The scene's explanation hash; the previous scene's `link` and `establishes`; the next scene's `purpose`; the previous scene's `closes` and the next scene's `opens`, as written against; the vocabulary entries of its entities; the look stamp and target. Not timing: durations are context for the director, not inputs. | Any of these changes. A change to scene 3's link or exit boundary therefore reaches scene 4's direction. Directions can be invalidated per entity, because each scene's direction is a separate record. | "Direct again" on that scene, with its neighbours' boundaries as context. |
| Scene drawing | The scene's explanation hash, its `directionVersion`, its `boundaryHash`, its scene timing hash and the style hash. | Any of these changes. A style change therefore makes every drawing in the look stale: all the scenes share one style. | A redraw of that scene. |
| Connection (a scene's opening matched to the scene before) | Its own code hash, the previous scene's code hash and the style hash. | Either drawing or the style changes: unchanged code can render differently on a changed style. | Connecting again, followed by the final review (S1-09). |
| Visual pass | The code hash of the scene, the neighbour's code hash for a cut, and the style hash. | The drawing or the style changes: a redraw, a connect, a restore or a new style. | Probing and reviewing again. |
| Assembled timeline: voice track, manifest, subtitles, export | `doc.timing`'s hash, scene order and durations, and the clip cache keys. | Any duration or the order changes, or a clip is spoken again. | Remixing and republishing the voice-over (S1-08). Never a redraw. |

Look2D.tsx and the Plan tab group the report by action: Direct again (N), Redraw (N), Connect again (N), Review again (N) and Rebuild voice-over. Each item shows its cause, such as "scene 3's link changed" or "vocabulary: Draft plan". The completion criterion (S1-01 item 6) is checked against this report.

**S1-11 · Jobs and cost**

- **Preparation and explanation review.** One opus/medium call each per board, plus one small call for a pair re-check.
- **Direction.** One opus/medium call per profile, and one per "Direct again".
- **Draft voice.** Local Kokoro, at no cost.
- **Visual review.** opus/medium with images, a few scenes per call, to stay under `--max-budget-usd 2` and the image limit.
- **Usage.** Cost is shown as an estimate, as now. The full creator run hit the subscription's session limit after 20 scenes, so visual review and redraw runs work per section by default.

**S1-12 · Files**

| Area | Files |
| --- | --- |
| Planning contract and guidance | `src/storyboard/generate.ts`, `library/learning/skills/explanation-planning/SKILL.md` |
| Board types and dependencies | `src/storyboard/types.ts`, `src/storyboard/api.ts`, `src/storyboard/staleness.ts` (new) |
| Direction | `src/storyboard/direction.ts` (new), `src/storyboard/animatic.ts`, `tools/look2d-job.ts`, `src/storyboard/Look2D.tsx` |
| Explanation review | `tools/plan-review.ts`, `src/storyboard/edit.ts`, `src/storyboard/PlanPanel.tsx`, `src/storyboard/SceneEditor.tsx` |
| Timing and voice publishing | `src/storyboard/timing.ts` (new), `src/storyboard/narration.ts`, `tools/voice.ts`, `tools/voice/kokoro.py`, `src/storyboard/VoicePanel.tsx`, `tools/video-export.ts` |
| Visual review | `src/storyboard/frame-probe.ts` (new), `tools/visual-review.ts` (new) |
| Routes | `tools/vite-storyboard.ts`, `tools/vite-voice.ts` |
| Brief form | `src/storyboard/NewStoryboard.tsx` |
| Docs | `README.md`, this plan, a Session 1 verification record |

No `package.json` test changes, no new HTML entry, and no change to the shared Claude client or the Blender skill loader.

**S1-13 · Build order and gates**

There are no automated tests. The build follows the flow, so every gate exercises real upstream inputs and nothing is drawn before the explanation has been reviewed and the timing measured. This changes the proposal's order, which built the direction first. Each step ends with a gate, and the next step starts only after the creator has tried it. Note what was actually exercised. `npx tsc --noEmit` passes at every gate.

Step 0, the baseline (before any Session 1 change):

- **Working copy.** Copy `storyboards/from-brief-to-video-inside-cs-motion.json` and its revision log to `from-brief-to-video-s1`, the working copy. The copy holds the 2D look's drawings too, because they live in the board.
- **Baseline.** The original board, its voice-over in `renders/voice/from-brief-to-video-inside-cs-motion/` and the exported MP4 stay untouched as the Session 0 baseline. Its drawings of scenes 18 and 21 are the preserved defect examples, and its manifest is the timing evidence in S1-02.
- **Precedent.** This is the same approach as `session-0-review-check.json`. Session 1 work never writes to the baseline board; that is a convention, recorded here.
- **Detection copy.** When step 5 is reached, the baseline is copied again to `from-brief-to-video-s0-check` for the detection run, so its findings have a board to live on.

Step 1 (S1-05), the explanation contract, part IDs and preparation:

- **New plan.** Plan a new board from the arrays brief. It has entities, every scene has a purpose and link, narration parts have IDs, and there is no composition, camera or focus. The sketch still appears without being asked for.
- **Prepare the working copy.** Its plain-string narration is upgraded to parts with IDs. Before anything is saved, open the editor and request a proposal: the same sentences carry the same `m` IDs in both. "Prepare for review" proposes entities, links, beat attention, anchors and pause reasons. Accept it as one revision, with entities recorded under `$board`.
- **Anchors.** Reword an anchored sentence: its cue keeps its anchor. Delete an anchored sentence: the save is refused and lists the cue. Insert a sentence before it: no anchor moves.

Step 2 (S1-07), explanation review:

- **Review.** Run it on the working copy. Check the 3→4 finding and record whether the review or the creator found it.
- **Patch.** Accept its patch: one revision with both scenes, both sketched again, and one re-check of the pairs.
- **Stale patch.** Edit scene 4 by hand, then try to accept an older patch that touches it. It is refused (409), shown as stale, and "Propose again" works.
- **Discard.** Discard another patch: nothing changes.

Step 3 (S1-08), measured timing:

- **Measure.** Measure timing. The active voice-over's manifest and track are byte-identical before and after.
- **Listen and preview.** Listen to the cached clips: does per-sentence speech sound acceptable next to the old per-scene clips? Then preview the proposal.
- **Gaps.** Go through scenes 14, 18, 01, 15 and 10 in the pacing list and keep or shorten each interval.
- **Accept.** Accept the timing. The board gets one revision. The track and manifest are republished with the timing hash. The total is shown against the budget, with no padding.
- **Export a range.** Its audio and subtitles land at the accepted starts.
- **Out of date.** Interrupt a publish, or edit `doc.timing` by hand on a scratch copy. Voice-over shows "out of date" and export refuses.
- **One-scene edit.** Edit one scene's narration. Only its changed sentences are spoken. Its timing proposal covers that scene, and accepting it republishes the voice-over without marking any later scene's drawing stale.

Step 4 (S1-06), direction and production:

- **Direction.** Write the direction for the board's art direction. Recurring entities keep one depiction, and views change where the idea changes, not on a schedule.
- **Saved requests.** Draw one free-staged scene, then search its saved requests for the mock plan JSON, `The eye lands`, `Composition:`, attached sketch frames and the sketch's style code. None should appear.
- **Keep staging.** It still uses the sketch's layout.
- **Dependencies.**
  - Change scene 3's link: scene 4's direction is reported stale, with that cause.
  - Edit scene 3's `closes` by hand: scene 4's drawing is reported stale (boundary changed). Change only scene 3's composition and confirm its boundaries unchanged: scene 4 stays current.
  - Edit a vocabulary entry: the directions of scenes that depict that entity are reported stale. After the warning, the style is rewritten, and every drawing, connection and visual pass in the look is reported stale.

Step 5 (S1-09), visual review and connecting:

- **Detection.** On `from-brief-to-video-s0-check`, run the review on the original scenes 18 and 21. Record whether each defect was reported, and by what: the critic, the deterministic checks or neither. Keep the frames and crops.
- **On the working copy.** Review the drawn scenes, judging findings on their merits. Accept a patch: only that scene is redrawn and probed again. Accept a patch made before a redraw of the same scene: it is refused.
- **Connect.** Connect a cut. The final review probes the connected scene and both sides of the changed cut, and the connected scene's earlier visual pass is cleared.
- **Text bounds.** The deterministic checks report what they can see; a label crossing a shape is left to the critic.

Step 6, the representative section: scenes 01–06 (the opening and the 3→4 link), plus 14, 18 and 21 (the longest gap and the two reported defects). They are produced on the working copy in the board's existing art direction, after its explanation review, measured timing and direction. Then visual review, connecting and the final review run. The creator checks visual variety, logical linkage, measured timing and readable labels. Only if the creator accepts the direction is the whole video produced again.

**S1-14 · Known follow-ups after Session 1**

- **Blender.** Blender reads the direction record in place of mock blocking frames: the prompt audit from S0-12.
- **Headless probes.** Frame probes could run headless through `render-service.ts` (Playwright and Chrome), so a review can run without the page.
- **Word anchors.** Kokoro's pipeline gives each token a start and end from its predicted durations, which are what the audio is synthesized from. It is not an independent alignment, so check it against the audio before using it for word-level anchors.
- **Separate follow-ups.** Loudness normalization (the proposed `loudnorm` option in `video-export.ts`, not built), the ending fade and quota ergonomics.
- **Old test.** `tests/storyboard-new.test.ts` still asserts the old prompt. It is left alone under the MVP rule.
- **Selective style invalidation.** Redrawing only the scenes that use a changed helper needs helpers that are isolated and hashed separately, each scene recording the helpers it calls. Until then, any style change invalidates every drawing in the look (S1-10).

**S1-15 · Defaults to confirm**

These defaults were chosen in this document; comment to change any of them.

| # | Default | Comments |
| --- | --- | --- |
| 1 | The sketch is still drawn automatically and is review-only (creator decision). | Decided 4 Oct 2026 |
| 2 | New plans stop writing composition, camera, focus, motion and visuals. The fields stay in the type for old boards, the sketch and Blender. | |
| 3 | A direction lives on the look it was written for (`Look2D.direction`). One director call covers the whole video. | |
| 4 | A try stops after the direction for review; drawing is a second click. | |
| 5 | The target is chosen in the brief form (optional) or in Look & style. Only Canvas reads the direction in Session 1. | |
| 6 | Anchors are narration part IDs (sentences and pauses), not words. Narration is edited as rows so IDs persist; nothing is matched by text or position. | |
| 7 | The draft voice is one clip per sentence, cached by text and voice settings, with the board's voice settings. The published voice-over is remixed from that cache. | |
| 8 | Pauses carry a reason and seconds. Old boards' weights become seconds and show as "no reason given". | |
| 9 | The pacing lists start at 2 s of silence and 4 s without a planned event. Text under 24 px on the 1600-wide frame is flagged. | |
| 10 | Frames for visual review are captured by the page, not headless. | |
| 11 | Explanation review, direction and visual review use Claude opus at medium effort. | |
| 12 | One automatic repair per render finding, and one neighbour re-check per plan patch. | |
| 13 | The representative section is scenes 01–06 plus 14, 18 and 21. | |
| 14 | Session 1 works on the copy `from-brief-to-video-s1`; the original board is the untouched Session 0 baseline. | |
| 15 | A plan patch is accepted if the scenes it edits or quotes are unchanged, even if the revision moved on through other scenes. Rewrites keep their strict revision check. | |
| 16 | Export refuses a voice-over whose timing doesn't match the board, and warns about drawings without a visual pass. | |
| 17 | After timing is accepted, retimed scenes are sketched again by the existing cheap path. The sketch is not remapped by formula. | |
| 18 | The build order follows the flow: contract and preparation, explanation review, timing, direction and production, visual review. | |
| 19 | Migration IDs are deterministic (`m1`, `m2`… by position) and are saved with the next write; reading never writes. New parts get random `p…` IDs. | |
| 20 | Any change to a look's style invalidates every drawing, connection and visual pass in that look. Scene directions are still invalidated per entity. | |
| 21 | A drawing sees its neighbours only through explicit boundaries (`closes` of the scene before, `opens` of the scene after) and the links. These are hashed as one of its inputs. | |

Additional comments:

Add comments beside any section, decision or default before implementation.
