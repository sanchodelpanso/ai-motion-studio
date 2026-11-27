# Staging checks and video-wide rules: implementation plan

Written 2026-11-27 for the model that implements it. Read this file whole, then the three part files in order:

1. [1-measures.md](1-measures.md): checks that run with no model when a 3D take is made (app code).
2. [2-rulebook-kit-parts.md](2-rulebook-kit-parts.md): the AI app v2 board's rulebook, its staging helpers and its parts.
3. [3-restage.md](3-restage.md): the creator's 33 comments one by one, then the same rules swept over the other ten chapters.

Nothing in this plan is built yet. Every file path, function name and line number below was read on 2026-11-27 at commit
`96e70c9e`; check each still holds before you rely on it.

## What the creator asked for

On the board `i-scaled-an-ai-app-to-a-million-users-v2` ("I Scaled an AI App From 1 to 1,000,000 Users (v2)", 47 scenes,
18:03) the creator left 33 comments on the first 2:20 and asked two things:

1. Apply the rules behind those comments to the whole video, not only the frames commented.
2. Find out why there are so many overlaps and badly placed cameras, and give the agent that makes a scene mechanical
   information at the moment of creation: overlaps, things not visible, a heatmap of where the picture's weight sits, and
   whether what the narration is about is where the viewer looks.

## What was found (the cause)

1. **No check ran when this video was made.** The app has measures for overlaps, things off the frame, still stretches
   and words said but not shown. They are wired into two places only: the review loop
   (`tools/chat/review-loop.ts` `measureFaults`) and the chat's look tool (`mcp/chat-server.ts`, about line 559). The
   twelve takes of this video were written by a staging script (`scripts/ai-app-v2.mjs`), whose `frames()` posts
   `{times, width}` to the frames route and gets pictures only.
2. **The pre-review lint skips 3D.** `src/mg/lint.ts:72` returns `continuity()` alone when `seq.dim === '3d'`; the
   off-frame, overlap and stillness checks above it are 2D only.
3. **An agent-written 3D take is not looked at either.** `tools/motion/sequence-agent.ts:281` skips "look at its own
   frames" when the take is a 3D world (`!world`).
4. **The camera framed what was listed by hand.** `fit()` in `scripts/ai-app-v2/stage.mjs:40` takes points typed by the
   author (box corners, label ends) and centres all of them. Whatever was not listed (logos, a crowd, a check coin) is
   outside the framing, and nothing asks what the voice is on.
5. **The existing measures are rectangle based, which is too rough for an isometric look.** `Renderer3D.nodes()`
   (`src/mg/render3d.ts:316`) gives each node the bounding rectangle of its projected box, and `craftFound()`
   (`tools/motion/watch.ts:392`) compares rectangles. Run on the commented frames (see Evidence) they are noisy and blind
   at once.
6. **This board has no rulebook.** `storyboards/motion/<board>/look/rules.json` is what chats, fixers and reviewers work
   from (`tools/motion/rules.ts`). The v3 board has one; this board's `look/` folder is empty.

## Evidence (measured 2026-11-27 on the takes as they are)

Existing measures (frames route with `rects`, `crossings`, `words`, then `craftFound`), on frames the creator commented.
Times are video time.

| Time | Comment | What the existing measures said | Verdict |
|---|---|---|---|
| 0:34.5 | 3 "fix overlaps" | each `scar-N` coin 100% covered by its `logo-N` tile; logo-3 / logo-4 overlap 34% | caught |
| 0:40.1 | 7 "move phone in the middle" | nothing; the phone's rectangle comes back as `[0,0,1200,900]` | missed |
| 0:58.9 | 13 "why people behind phone" | only `phone` (whole frame) and the status tag listed; the crowd and "10 friends" are dropped as covered, not reported | missed |
| 1:02.0 | 24 placeholders take attention | "tag2 and tag3 overlap 31%" (they do not touch) | false, and missed |
| 1:09.8 | 14, 15, 18 | logos overlap each other 59% and the server 27–35% (they stand beside it) | mostly false |
| 1:13.5 | (none) | "2" and "3" cut by the frame's right edge | caught, uncommented |
| 1:55.7 | 29 "fix camera and placing" | 10 overlap lines, most false (Postgres / bucket "43%": they do not touch) | noise |
| 2:11.8 | 32 | 19 lines, most false; misses the check coin covering the start of "Object Storage" | noise, and missed |

A whole-frame attention map prototyped on the same frames (ink against the paper colour, colour, fine detail; no owner
map, the status tag included, so numbers are rough):

| Time | Centre of mass | Box holding 90% of the mass | Left / middle / right third |
|---|---|---|---|
| 0:40.1 | x 27%, y 52% | 9% of the frame | 89 / 11 / 0 |
| 0:58.9 | x 63%, y 47% | 37% | 0 / 69 / 31 |
| 1:02.0 | x 53%, y 41% | 53% | 43 / 12 / 45 |
| 1:09.8 | x 50%, y 46% | 50% | 28 / 42 / 30 |
| 2:11.8 | x 64%, y 49% | 46% | 15 / 26 / 59 |

So the heatmap alone flags 0:40 and 0:58 (an empty third, a small box) and 1:02 (an empty middle). It needs the owner
map to say *which* thing holds the weight and to leave the held status tag out, and it needs to know what the voice is
on. Those three pieces are part 1.

## What gets built

```
staging script / sequence agent / chat edit
        │  writes a 3D take
        ▼
frames route  ──►  render page  (src/mg/render3d-page.ts)
   own: true        ├─ picture                                  (exists)
                    ├─ words, crossings, + words covered         (src/mg/crossings.ts, extended)
                    ├─ owner map: who shows in every pixel       (src/mg/own.ts, new)
                    └─ attention map: where the weight sits      (src/mg/attention.ts, new)
        ▼
compose measures  (tools/motion/compose.ts, new; Node)
   + the take's graph sampled on the voice (tools/motion/watch.ts, exists)
   + focus: what the voice is on, declared per beat or guessed
   + relations: a name and what it names, an arrow and its two ends
        ▼
findings: keyed, hard or soft, with numbers  ──►  a short text report + one annotated picture per failing beat
        │
        ├─► the staging script (`check`, run after every `write`; hard findings stop the chain)
        ├─► the sequence agent, sent back once (3D takes whose types all have code)
        ├─► the chat's look tool
        ├─► the review loop's gate and its reviewers' tasks
        └─► renders/compose/<board>/<take>.json for a later panel in the app
```

Then, for this board: a rulebook (`look/rules.json`), each rule put into one helper of the shared staging kit
(`scripts/ai-app-v2/stage.mjs`) or one part, the 33 comments carried out on the first two takes, and the same rules
swept over the other ten.

## Working rules in this repository (the creator's standing instructions)

These come from the creator's earlier feedback. Follow them without being reminded.

- **The API restarts on every `.ts` / `.tsx` save under `tools/` or `src/`** (about a second later) and kills running
  jobs. Before the first such save, check nothing is running (the app's run lists; `renders/*runs*/*.state.json` with
  status `running`); if something is, stop and ask. Batch your saves.
- **No tests.** Do not write or run test suites. Verify by one real run and by looking at frames. A typecheck is fine
  (`npx tsc --noEmit -p .` if the repo's config allows it; there is no script for it).
- **Commit straight to `main`**, no branches. Other sessions edit this checkout live: never `git stash`, `git reset` or
  check out files; commit only files or hunks you changed. Commit after each phase.
- **No video export and no full-take Blender render.** Check single frames and contact sheets. The app picks saved
  takes up by itself.
- **At most 12 frames per frames-route call** (the route enforces it; `sig` allows 600).
- **Chain commands with `&&`, read the write's summary line, delete old sheets first.** A failed `write` leaves the old
  take on the board and frames drawn after it look fine but show the old staging.
- **After any change to a scene, run visual reviewer agents on contact sheets before reporting** (part 3 says how), and
  after a look-wide or part-wide change, a contact sheet across every scene.
- **Composition is judged per frame**: the subject of the sentence central and largest, understood things cleared,
  nothing cramped at an edge, no empty third.
- **A few comments are a pattern**: fix each literally, then apply its intention to the whole video.
- **Reference pictures are the target.** Frame at the reference's own scale; compare side by side.
- **Real logos, in their own colours.** Strong colour belongs to companies and to meaning, never to decoration.
- **No human finger or hand.** A tap is shown on the UI itself (the button sinks, a ripple, a count).
- **No chapter label and no wordmark on screen** (removed 2026-10-24). A heading in a reference is not a request.
- **Numbers on screen only need to be plausible.** Never run tools to measure them.
- **No frozen frames and no hard cuts inside a take**: a held view creeps; the camera travels.
- **Readable without sound**: values and state on screen, one big event at a time.
- **Engagement before polish**: what happens on screen and whether it explains comes before colour and rendering.
- **Do not give the creator frame paths.** They watch in the app. Say what changed.
- **Comments are closed in the board**: after fixing one, mark it done with a short reply (part 3, "Closing comments"),
  and re-read the notes before finishing; new ones arrive while you work.
- **Never lower a run's effort to save cost**; cut what is sent instead. Agents are only started where this plan says.
- Before adding any element, read the done comments' replies for removals, so nothing the creator removed comes back
  (in this pass: the "50 TOOLS", "10" and "1M" labels and the teal coin by the phone).

## Words used in this plan

- **Take**: a 3D sequence that plays on one or more scenes (`storyboards/motion/<board>/takes/<key>/take.json` and
  `clips.jsonl`). This board has twelve, one a chapter: `open@paper` … `close@paper`.
- **Node**: one thing in a take (an instance of a part), with channels moved by clips.
- **Part**: a 3D component: `storyboards/motion/<board>/parts/<type>/<type>.js` (`build(p)`, `update(o, p, ch)`) and
  `part.json`.
- **Kit**: the shared staging helpers in `scripts/ai-app-v2/stage.mjs` that every chapter file uses.
- **Station**: a place on the one sheet of paper where a panel is drawn; the camera hops between stations.
- **Held**: a thing keyed to the camera so it keeps its place in the frame (the status tag at the top right).
- **Beat**: a stretch of a take during which the voice is on one thing. **Focus**: the nodes it is on.
- **Finding**: one measured fault, with a stable key, a level (hard or soft) and numbers.

## Order of work and checkpoints

Do the phases in order. Stop at each checkpoint and tell the creator in a few lines what was built and what the
numbers say; carry on with whatever does not depend on an answer.

| Phase | What | Where it is specified | Checkpoint |
|---|---|---|---|
| 0 | Safety: nothing running; takes not edited in the app; baseline frames kept | below | none |
| 1 | Owner map, words covered, attention map in the render page; `own` on the frames route | part 1, A1–A4 | one frame's numbers match what you see |
| 2 | Focus and relations in the take; compose measures, report, route, CLI | part 1, A5–A9 | **baseline report of the video as it is**; the acceptance table passes |
| 3 | Wiring: staging script, 3D lint path, sequence agent, look tool, review loop | part 1, A10 | none |
| 4 | Rulebook for the board; limits tuned on the baseline | part 2, B | **the creator confirms the rule list** (it is drafted; proceed on the defaults meanwhile) |
| 5 | Kit helpers and parts | part 2, C and D | parts checked on the Objects sheet |
| 6 | Pilot: `open@paper` and `launch@paper` re-staged, all 33 comments carried out, reviewed | part 3, E1–E3 | **the creator looks at the pilot in the app** |
| 7 | Sweep: the other ten takes, rule by rule; whole-video sheet; reviewers | part 3, E4–E5 | final report with before / after counts |

### Phase 0 in detail

1. `git status` and `git log -3 -- storyboards/motion/i-scaled-an-ai-app-to-a-million-users-v2/takes`. On 2026-11-27
   the takes were exactly what `scripts/ai-app-v2.mjs write` wrote (no uncommitted change under `takes/`). If a take was
   edited in the app since (a diff under `takes/<key>/`), do not re-stage it from the script: move that edit into the
   chapter file first, or ask.
2. The board's JSON (`storyboards/…-v2.json`) has the creator's comments uncommitted. Leave them; they are committed
   with your first board change.
3. Keep a baseline to compare against: `node --import tsx scripts/ai-app-v2.mjs strip <take> 1.5` for the twelve takes
   writes contact sheets under `renders/ai-app-v2/`; copy them to `renders/ai-app-v2/baseline-2026-11-27/`.
4. The API for this checkout listens on `http://127.0.0.1:5845` (`API` in `scripts/ai-app-v2.mjs`).

## Definition of done

- `node --import tsx scripts/compose.ts i-scaled-an-ai-app-to-a-million-users-v2` prints a report for the whole video
  with **no hard finding left** that is not listed in a take's `allow` with a reason, and the soft findings read and
  either fixed or left with a sentence why.
- The acceptance table in part 1 (A12) passed on the baseline: the measures flagged the commented faults before any
  fix, and reported fewer than the stated number of false findings.
- `write` in the staging script runs the checks by itself and stops on a hard finding.
- A 3D take written by the sequence agent is checked the same way, and the look tool and the review loop use the owner
  map in place of rectangles for overlaps.
- The board has `look/rules.json`; `GET /api/storyboards/<board>/motion/rules` returns it as text.
- All 33 comments are done in the board with a reply each, or declined with the reason.
- The other ten takes follow the same rules (the sweep table in part 3 is filled in).
- Reviewer agents have looked at contact sheets of every changed scene, and their must-fix findings are fixed.
- `docs/ai-app-million-users-v2/README.md` says what changed, including the decisions this pass overturned (logos in
  one ink; the bucket alone for object storage).

## Open decisions, with the default this plan takes

The creator was asked two of these and has not answered; go ahead on the defaults and list them in your report.

| | Decision | Default taken |
|---|---|---|
| D1 | Does "float in, then leave" (comment 14) apply to component names too, or only to tool and framework logos? | Only logos. Names such as "API Server" stay, at the front edge of their component. |
| D2 | If the check coin means only "verified" (comment 32), what shows "healthy" or "done"? | The piece itself glows teal on its word, and the pieces glide into a tidy row while the camera pulls back. |
| D3 | The response's "different colour" (comment 23). | Soft ink (`P.inkSoft`), as the creator's trace reference draws its second line; the payload is a picture tile. |
| D4 | The "CHAPTER 01 · MVP" card in the layout reference (comment 27). | Not drawn: no chapter labels on screen is a standing rule. |
| D5 | The "VibeLens" name plate lying in front of the phone in the same reference. | Not drawn: the phone's screen already says VibeLens, and no word is shown twice. |
| D6 | The phone's kickstand: comment 6 removes it; the later layout reference draws one. | Removed (the comment is explicit; the reference is about layout). |
| D7 | Logo tags: tile in the brand colour with the logo knocked out in cream, or a pale tile with the logo in its colours? | Brand-colour tile, logo in cream; a pale tile only where the brand colour is nearly black or white. |
| D8 | How strict the gate is. | Hard findings stop the staging chain and are sent back to an agent once; soft ones are listed. |

## Risks and what to do about them

- **The owner pass hits something a look draws oddly** (a skinned model, a custom shader). Hide that mesh from the pass,
  log it once, and carry on; part 1 gives a CPU fallback (a grid of rays) if the GPU pass cannot be made to work at all.
- **Too many findings to be useful.** Part 1 fixes a budget (A12): tune limits on the baseline until the commented
  faults are caught and the rest stays under the budget. A measure that cannot be made quiet enough ships as soft, or not
  at all; say which.
- **Re-staging breaks sync.** Every time in the chapter files comes from the voice's word times (`T(scene, word, n)`);
  keep it so. Read a scene's word list before writing a lookup: `T` counts earlier uses of the word.
- **Parts changed for one scene change every scene.** After a part change, draw the Objects sheet
  (`scripts/ai-app-v2.mjs sheet`, then frames of `objects@sheet` at 0.5, 1.5, 2.5, 3.5, 4.5) and a contact sheet across
  every chapter that uses the part.
- **Cost of the checks.** One measured frame is about three full draws plus one small draw per node. Sample as part 1
  says (a dozen moments a scene), at width 640.
