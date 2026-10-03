**Weekly plan — establish a usable explanation-planning loop, then verify a faithful Canvas mock**

Status: **Revised proposal, 3 October 2026. Documentation only; no application implementation has started.** This replaces the earlier five-session plan. Details and open preferences are in [Session 0](session-0-implementation-plan.md). Archive folders are excluded.

The first priority is a usable **brief → compare → edit → accepted storyboard** flow. Then verify that a policy-aware plain Canvas mock preserves the accepted explanation. The overall creator path remains **plain 2D Canvas mock → look → 2D or Blender production**, but look/voice/export is now a later session. This funds the editor and mock integration instead of retaining an unrealistic finished-clip promise.

**Constraints carried into this revision**

- No automated tests during MVP: no new unit/job/browser suites, fake-provider harness, `npm test` work or repairing the seven previously observed Blender test failures. Use manual review and focused manual walkthroughs. Runtime validation remains part of the product.
- Reuse existing providers and rendering paths. No native Three.js compiler, MotionPlan compiler or shared renderer abstraction this week.
- Explanation guidance stays outside global Blender skill discovery.
- Production versus Guided is the first comparison; there is no newly invented neutral baseline or third generated candidate.
- Actual creator edits, misconception review and storyboard handoff are core. Exhaustive per-beat patterns, entity/state annotations and narration mappings are deferred until they have a consumer.
- One 35-hour allocation includes Session 0 and creator review; there is no second full week hidden underneath it.

**Existing functionality to build on**

| Area | Present capability | This week's use |
| --- | --- | --- |
| Storyboard creation | Prompt → normalized storyboard with narration, visual beats, timing, camera/composition, continuity and on-screen text; New storyboard dialog and multiple providers. | Add optional comparison/review before saving a new board. Keep direct creation available. |
| Canvas animatics | Generated scene drawing code, runtime checks/repair, progressive saves, per-scene revision, restyle support and previous-version restoration. | Add the accepted-board prompt policy, draw a plain mock and inspect it. Apply a look in the later production session. |
| Looks | Versioned library, 2D previews, Blender showcases, references, still review and export gallery. | Use after blocking review in the later production session; no library expansion this week. |
| Blender | Source-based shots/sequences, form/surface/motion/world layers, references, continuation, revisions and takes. | Available production route after the Canvas mock. Not the dependency for finishing this pilot. |
| Voice/export | Existing voice generation, changed-clip regeneration, playback, video export and subtitles. | Reuse in the later finishing session; no implementation allocation this week. |
| Native scene engine | Three.js scenes, primitives/verbs, deterministic sampling and patch support. | Preserve existing capability; no new compiler target this week. |
| History | Scene backups, Blender versions and pruned CLI traces. | Add durable explanation comparisons and creator correction records, reusing atomic JSON conventions. |

Relevant entry points: [NewStoryboard.tsx](../src/storyboard/NewStoryboard.tsx), [generate.ts](../src/storyboard/generate.ts), [animatic-job.ts](../tools/animatic-job.ts), [storyboard-store.ts](../tools/storyboard-store.ts), [blender-shot-agent.ts](../tools/blender-shot-agent.ts), [LookTestPanel.tsx](../src/storyboard/LookTestPanel.tsx), [export-video.ts](../src/storyboard/export-video.ts), [skills.ts](../tools/skills.ts).

Current source includes ongoing local API-process and look/Blender changes. Preserve them. Earlier build/test results are historical observations, not a requirement to repeat or repair the suite. Browser production, voice and export readiness must be established by the actual manual pilot, not inferred from old test counts.

**One schedule, including review**

These are focused person-hour allocations, not elapsed model/render time or a delivery guarantee. Work can be arranged into five sessions around generation waits. The creator's review budget is separate from implementation but included in the total.

| Work block | Allocation | Completion evidence |
| --- | --- | --- |
| Session 0A · evidence, brief, contract and prompts | 6 h engineering | Concise source-backed rules, isolated skill, array preset, canonical plan and explicit Production/Guided prompt differences. |
| Session 0B · generation and persistence | 5 h engineering | One real pair persists, with cancellation/recovery and accurate cost labels. |
| Session 0C · comparison, editing and history | 9 h engineering | Cue-based edits stay synchronized; plain history/version panes and research-case save work. |
| Session 0D · handoff and manual walkthrough | 4 h engineering | Accepted plan creates a new storyboard with lineage and unchanged accepted content. |
| Session 1 · policy-aware Canvas mock | 4 h engineering | System/style/scene/repair prompts follow accepted content; real mock inspected. |
| Creator review throughout | 3 h creator | Review two pairs, approve corrections/rules and inspect final playback. |
| Contingency | 4 h | Observed integration defects, source-rule clarification, provider interruption or review overrun. |
| **Total** | **35 h** | **32 h engineering/contingency + 3 h creator review** |

Session 0 is now 24 engineering hours, including handoff. Step C increases from 6 to 9 hours for synchronized editing and plain history/comparison views; the previous three-hour look/voice/export slot is removed from this week. The annotation inspector remains out of scope. Budget the three review hours explicitly: 45–60 minutes reading four drafts, 15 minutes reviewing rules/brief, 45–60 minutes correcting selected content and recording two misconception findings, and 15–30 minutes accepting/reviewing playback. This totals 120–165 minutes; remaining time is review headroom. Exhaustive annotation, estimated by the creator at 1–2 hours per accepted short plan, is deferred, not hidden in these estimates. Use contingency or defer finishing if actual correction time exceeds the budget. The twelve-draft study is outside this week and needs **2–3 hours of reading alone**, plus corrections and generation waits.

**Session 0A — evidence and a fair production comparison**

Build seven compact active cards: prior knowledge, relevance, meaningful motion, signaling, temporal coordination, on-screen/spoken redundancy and misconception correction. Keep worked examples and DeFT as deferred references/variations. Preserve exact source access and boundaries; cards are conditional authoring policies, not universal laws.

Place the procedural skill in `library/learning/skills/explanation-planning/`, explicitly loaded by the comparison job. Do not add it under `library/skills`: that would change every Blender source session and enable its skill tool.

Use a 60-second arrays excerpt with explicit equal-sized contiguous-element assumptions. Reuse terminology and checked facts from the existing boards; qualify misleading absolute wording rather than calling existing prose gold. Audience defaults to beginner programmers familiar with lists and arithmetic; English is the pilot language, not an assumed channel-wide policy. Include omissions, an optional hook, misconceptions and a held-out transfer question.

Define a minimal `ExplanationPlan` wrapper around editable storyboard content, brief, review and provenance, using handwritten validation. Defer per-beat patterns, entity attention targets, state transitions and explicit narration-span links alongside the consumer that would use them. No exhaustive annotation is required for acceptance.

Compare the real production prompt to a guided alternative using the **same existing storyboard output shape**. The model is not asked to fill rich pedagogical annotations in the production baseline. Snapshot all instructions and example values. Replace Guided's production-style JSON example too: no prescribed arc categories, showpiece count, uppercase text, overshoot/squash or mandatory sound hits. Keep the field/type contract and shared validator; empty optional arrays are valid. Production remains unchanged. Default to Claude opus/medium for both; billing mode is unconfirmed.

Done when: the creator can inspect what is being compared and what evidence supports each proposed rule. No app-wide prompt default changes occur on the strength of one pair.

**Session 0B–0D — a useful creator workflow**

Integrate an optional Compare explanations route into New storyboard. Use an expanded comparison panel and history on the existing storyboard page, with history reachable from the Looks top bar too. Preserve direct creation and existing provider options outside the new Claude-only comparison path.

Use one active job, serialized atomic experiment JSON, immutable candidate/edit revisions and a small stale-save check. Avoid file-hash infrastructure and general transactions. Save curated research cases, including informative failures, under `library/learning/cases/` so they can be committed with source provenance. Keep transient runs local.

The review consists of a pick/tie/neither, reasons and per-beat findings. Build actual narration and timed cue edits, plus one review finding per in-scope misconception. `beats` and `type` are authoritative; derive `visuals` and `onScreen` in the same save because style/neighbor prompts and fallback paths also read them. Edit duration and rebuild all absolute scene start/end times and board duration; keep cues scene-local and reject stranded cues on shortening. Do not build a semantic annotation inspector. A notes field is not a correction history. Keep original candidate quality distinct from the corrected accepted result.

Run Production P versus Guided G1, then the same P versus Guided G2 with one documented guidance change (for example, keeping the address calculation visible through the spoken result). This is a revision demonstration, not unchanged-guidance replication. Support selecting these two experiments to inspect the actual non-empty guidance difference and outputs. Warn when brief, model or other factors changed too. No model-based semantic diff, blind-review machinery or mandatory numeric rubric.

Make accepted-plan handoff deterministic and core: create a new board from the exact accepted content, save plan/scene/beat lineage, and preserve it through reload/import. Do not generate the narration again or renormalize accepted timings. Model generation of the Canvas mock is a subsequent creator action.

Done when: the first comparison, real edit, reload, version comparison, research-case save and board handoff work through a manual walkthrough. Record any unexercised recovery paths honestly; no paid calls solely to manufacture every possible failure.

Step C's nine hours are allocated to compare/pick (2), synchronized editing (3), read-only revision evidence (1), plain two-run comparison (1), research-case save (1), and integration fixes (1). Defer one-click restore, rich diff highlighting, semantic alignment, advanced controls and filtering. Preserve correct field/timeline updates. Use contingency if necessary; if the minimum still overruns, report a completed board/research-case milestone and carry the mock forward. See S0-11 for the detailed cut order.

**Session 1 — inspect the explanation as a Canvas mock**

First implement the bounded consumer described in S0-09. Handoff carries the frozen brief context and `follow-accepted-board-v1` policy for either selected candidate. The job must use this policy for system, style, scene, revision and repair prompts; a missing policy must not silently fall back to legacy choreography. Preserve legacy behavior for other boards.

Retain technical Canvas/kit requirements, but replace forced motion/type rules and the animated code example. Permit genuine still holds, exact approved text/casing, no sound hits unless planned, and a final hold without inventing a payoff. Ensure style/background/overlay generation cannot reintroduce idle motion. Send the actual accepted cue fields and brief context; saving intent in an unread sidecar is insufficient. Capture outgoing prompts with the run.

Draw the accepted storyboard's plain mock only after this adapter works. Manually inspect a still interval and an approved mixed-case label longer than four words, including style/repair context, and check that the generated frames follow the accepted choices. Review playback and representative moments for these questions:

- Are positions and values distinguishable, and does the visual read preserve the source?
- Does address calculation explain access without implying a scan or uniform physical latency?
- Does searching an unsorted array visibly require discovering an unknown position?
- Are important labels and visual events present when the narration refers to them?
- Are persistent objects stable, with enough time to follow the causal steps?

Make one meaningful correction in the plan, record why, and carry it into a new explicit handoff revision rather than silently overwriting an already-produced board. Regenerate only the necessary mock content where the existing path supports it. Preserve older work and record differences from the original export.

Look selection follows blocking approval in the next production session. Canvas restyle must preserve the same policy when used; audit its moving-background instruction. Blender policy propagation is a separate follow-up, not an assumed feature of this mock adapter.

Done when: a reviewed mock expresses the teaching objective and preserves accepted cues, wording and holds through the new prompt path. A structured plan alone is not evidence that generated drawing code followed it.

**Later session — apply a look and finish one clip (outside this week)**

Start with an established **2D Canvas look** after a faithful mock. Estimate look integration, voice and export then; no finishing hours are included in this week. Blender remains an available production route after its prompts are checked for the same policy conflicts. No requirement ties the look to the native Three.js renderer.

Apply the chosen look while preserving the mock's conceptual blocking. Generate voice with the existing pipeline and inspect the real spoken timing. Update holds and cue placement explicitly; estimated narration duration is not measured alignment.

Export through the existing supported path and watch the saved video for missing frames, readable labels, continuity, final holds, subtitle behavior and audio sync. Keep subtitles separate from decorative on-screen text: the redundancy guidance is not a reason to remove accessibility captions.

Save the board, accepted plan revision, correction history and final output reference. Record the next few concrete bottlenecks and whether the guided alternative reduced correction work; do not claim improved learner understanding from creator preference alone.

Done when: the creator accepts playback of the short clip and can trace it to the chosen and corrected explanation. This is a later completion criterion, not part of the 35-hour commitment.

**What happened to the previous sessions**

| Earlier work | Revised disposition |
| --- | --- |
| Session 1 · repair failing Blender tests | Removed under the MVP rule. Fix only product defects observed during the manual pilot. |
| Session 2 · ExplanationPlan contract | Minimal content/review wrapper in Session 0A. Rich pattern/entity/state schema deferred until an adapter or MotionPlan consumes it. |
| Session 2 · MotionPlan/native compiler | Deferred. The creator flow remains Canvas mock → look → Canvas or Blender. |
| Session 3 · planning generation and skill | Absorbed into Session 0A–0C with a planning-only skill root. |
| Session 4 · correction/history storage | Absorbed into Session 0B–0D; no second history system. |
| Session 5 · native-compatible look and final checks | Replaced by existing look/production routes and manual saved-video review. |
| Extra transfer fixtures and twelve-draft study | Deferred. A longer real brief is required before proposing a global prompt replacement. |

**Scope controls and first implementation task**

Protect the review loop, real corrections, version inspection, research record and storyboard handoff. Polished export is already deferred. Apply Step C's local cut order before expanding scope; keep extra experiments outside the allocation. Fine-tuning, automated vision critics, backend compilers, renderer rewrites, gallery expansion and broad new provider support stay outside this week.

After plan review, start with the array brief, concise evidence cards and inspectable Production/Guided prompt packages. Then implement the canonical record and one vertical slice through comparison, correction and handoff. Do not start by repairing the automated suite or writing a new renderer.
