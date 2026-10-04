**Session 1 — explanation continuity, visual direction and pacing**

Status: proposal for review, 4 October 2026. No application implementation in this pass. Builds on the human review of `from-brief-to-video-inside-cs-motion-20261004-093247.mp4`. Preserve the creator's uncommitted fixes. No automated test-suite work or engineering time estimates.

**Evidence and scope**

S0's authoring and production flow has now been exercised through an exported video. The architecture board has 27 scenes, four saved rewrite revisions with guidance provenance, acceptance at revision 4, and all 27 scenes in its selected look with `staging: free`. Local ffprobe reports 523.5 seconds, 1920 × 1080 at 30 fps, AAC audio and an English subtitle stream.

The successful export does not establish explanation quality. The human review identifies four priorities: schematic visuals inherited from the mock, excessive empty time, label collisions and abrupt conceptual transitions. Loudness, ending fade and quota ergonomics remain separate follow-ups.

Code/data support these findings:

- `generate.ts` tells the explanation planner to plan in boxes, cells, arrows and simple icons before a look is selected. It also commits to composition, camera and exact beat seconds early.
- `look2d-job.ts::thingsOf` derives the production asset inventory from mock objects. Even free staging sends full mock JSON and, when supplied, mock images to production. The downstream direction is therefore already strongly constrained.
- `scenePrompt` preserves every mock beat time and every empty interval as a hold. It allows new staging but still supplies the schematic choices it is trying to supersede.
- `normalizeBoard` estimates duration from 2.4 words/second, weighted pauses and padding. `narrationParts` distributes words across the allocated duration; actual voice is generated later into those slots.
- The exported voice manifest has 394.35 seconds of audio clips in a 523.5-second timeline: 129.15 seconds outside clips, about 24.7%. Thirty of 41 clips leave more than two seconds unused in their slots. These are candidate review intervals, not proof that all of that time is wasted or visually static. Clips can also contain internal silence.
- Scene 3 ends with treating output like untrusted form input. Scene 4 opens with JSON storage. The narrative does not explicitly connect the checked plan to its stored representation. A seamless visual cut alone cannot supply that reasoning.

**D1 · Separate explanation intent from visual direction**

The explanation plan owns the audience, learning objective, causal steps, narration, required evidence, misconceptions and semantic constraints. A visual director chooses the depiction, composition, camera and visual treatment within the selected production profile. Rendering implements that direction.

Offer production target and optional look selection early: Canvas 2D (including isometric/pseudo-3D treatments) or Blender 3D. If undecided, an explanation draft can still be made; select a target before production direction. The target supplies real capability constraints. The look supplies reference images, projection, materials, typography and depiction examples. Learning objectives remain independent of appearance.

Do not force the explanation planner to describe everything as a member of the mock kit. Semantic constraints should preserve the fact being taught: e.g. distinguish an unvalidated draft from a checked result. Specific colours or geometric arrangements are mandatory only when the explanation itself depends on them.

The director receives the explanation, selected target/look, relevant look-library examples, and whole-video continuity context. It builds a coherent visual vocabulary across the video while choosing useful variation: overview, cutaway, close-up, process, comparison or interface view as the idea requires. Variation must serve understanding rather than becoming a quota of different camera angles.

**D2 · Make the cheap concept mock optional and non-authoritative**

The default production path must not consume the cheap mock's coordinates, primitive kinds, code, images or step schedule. Its source is the explanation and approved visual direction. Preserve a creator's deliberate staging only through an explicit choice, rather than as an inherited default.

A cheap concept sketch can remain an optional branch for checking reasoning. A production preview is rendered from the chosen visual direction; it should preview the intended design. Corrections to meaning belong in the explanation plan. Corrections to arrangement belong in the visual direction. A cheap sketch should not become a second source of truth.

Do not simply remove the sketch and send the same box-based plan to a more expensive renderer: the schematic constraints already exist upstream.

**D3 · Review logic before expensive drawing**

A dedicated explanation/continuity pass reads the whole outline, audience knowledge, objective, narration and semantic beats. It checks prerequisites, causal links, omissions, repetition, unexplained topic changes and whether each scene advances the argument. Review adjacent scenes together; an isolated scene cannot establish its own transition.

Generate minimal inspectable metadata as part of planning: each scene's teaching purpose, what it assumes, what it establishes and its link to the next scene. Beats identify the concept/evidence and narration segment they serve. The model writes this; the creator is not required to manually annotate every beat.

Example repair to inspect on scenes 3→4: end the checking discussion by establishing that the checked plan is saved, then reveal the storyboard JSON as that saved plan. Carry the checked document through the transition. Verify the wording against the actual architecture before accepting it.

**D4 · Measure timing before committing final visual production**

Bring draft local narration generation forward, after reviewing the script and before expensive scene generation. Use actual clip durations to propose scene lengths and cue positions. Keep the requested video length as a target/budget; do not pad scenes merely to reach it.

Replace unexplained pause weight as the final timing authority with explicit pauses carrying a reason: reading, prediction, comparison, observing a transformation or a transition. Keep enough time for that task, with an editable duration. A still hold is valid, but needs a purpose.

Anchor visual events to identifiable narration segments, then resolve them onto the measured timeline. Start with clip/sentence anchors supported by the audio data; do not present approximate timing as measured word alignment. Timing changes retime dependent cues and invalidate affected renders explicitly.

Combine deterministic measurements with editorial review. Show time outside voice clips, overflow, and intervals without planned visual activity. The reviewer decides whether the interval serves understanding or should be shortened. These metrics do not establish that an arbitrary hold length is universally wrong. Do not add decorative motion or accelerate narration merely to hide a pacing defect.

**D5 · Review actual rendered results**

A visual reviewer receives rendered contact sheets, readable full-resolution frames/crops, narration, beat intent and required labels/values. Inspect after labels arrive, at dense states, during movement/camera changes and at both sides of a cut. Use timed frame sequences or clips for motion judgments; one still cannot establish pacing or continuity.

Its rubric covers important information having clear space, label/object associations, clipping, contrast, size at delivery resolution, hierarchy, correct counts/values, and whether the picture explains the narration. Repeated labels are flagged when they create ambiguity, not merely because text repeats.

Use deterministic text bounds and safe-area checks where the renderer exposes geometry. Free Canvas code and screenshots still need visual inspection; a model critic can also miss defects. A successful sandbox run is execution evidence, not a visual-quality pass.

Retain separate findings for narrative continuity and visual continuity. Shared labels/entities can nominate candidate cuts for inspection, but string equality alone must not decide which cuts need work. The existing connector becomes a late visual finishing operation after the narrative link has been established.

**D6 · Critics produce findings; editors propose bounded patches**

These are roles/passes, not a requirement for different providers, fine-tuning or a new multi-agent framework. Initially the same capable model can perform explanation review, direction and visual review with appropriate contexts.

Use the existing findings and revision system. Extend findings with stage, category, scene/beat references, time range, observed evidence and a proposed correction. An editor proposes a patch to the responsible source: narration/logic, measured timing, visual direction or rendering. Show the patch before acceptance and re-render only affected material. Check boundaries with neighbouring scenes after a patch.

Preserve provenance and dependencies: explanation revision, direction/look revision and voice timing version used by an artifact. Change one and the dependent output becomes stale. Keep critique/patch history. Limit automatic repair attempts and surface unresolved issues; no unbounded model-to-model loop.

**Implementation order and review gates**

1. Define the explanation/direction boundary and production profile. Extend the canonical board rather than duplicating its narration into competing editable plans. Add a direction record consumed by production; keep renderer-specific code in the renderer artifact.
2. Remove mock-derived defaults from planning and free production. Build the director input from semantic entities and look references/examples. Inspect the outgoing request to confirm it contains no cheap-mock layout or code.
3. Add the whole-plan and adjacent-scene explanation review, with proposed patches and existing revision logging.
4. Add draft-voice timing and a pacing review view. Inspect the architecture board's longest gaps and decide which are justified before changing them.
5. Add rendered visual review and patch handling. Inspect the scene 18 label/frame collision, scene 21 repeated label, and scenes 3→4 as regression examples from real creator feedback.
6. Run a small representative section in the existing art direction first. Verify meaningful visual variety, logical linkage, measured timing and readable labels. Only then regenerate the whole video if the creator accepts the direction.

Manual completion criteria: the director is free of accidental mock constraints; scene purposes and links are inspectable; visual events follow measured narration; long silent/static intervals are justified or fixed; reported layout defects receive evidence-backed findings and reviewable patches; the finished section remains accurate and coherent in the chosen look. No improvement in learner outcomes is claimed from a creator's preference alone.
