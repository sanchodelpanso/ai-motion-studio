**Session 0 — implementation and manual verification, 4 October 2026**

The prototype is not a comparison baseline or compatibility requirement. This work strengthens the new brief → plan → sketch → review flow and its handoff to the retained renderer and art directions. No automated test suites or fake-provider tests were added or run.

**Implemented**

- Rewrite responses carry their source board, scene, revision, original note and actual guidance stamp. The editor drops responses after navigating or changing revision. The save endpoint rejects mismatched provenance and stale revisions. Editing a proposal before saving preserves its origin.
- Imported changes include camera/focus, scene order, absolute timeline and board-level explanation fields. Local review and original guidance cannot be replaced by imported acceptance stamps. A changed brief requires a new board.
- New or reopened factual blockers and missing misconception findings clear acceptance. The UI also checks current blockers when interpreting older acceptance stamps. Misconception findings marked unaddressed remain allowed by the existing written review policy.
- Guidance is stored once per hash in `library/learning/snapshots/`, including exact assembled system instructions. Planning v4 includes card IDs and versions in those instructions so changing a card version changes its identity too. Missing cards/skill files fail explicitly. Rewriting uses current guidance, as the UI now states.
- Manual mock fixes save before/after JSON and the source plan revision atomically in `mockPlan.corrections`. The Plan tab displays this history. Stale mock saves are refused, and a changed picture clears acceptance. Subsequent sketch generation preserves correction history.
- Canvas system instructions and their example preserve accepted events, words, letter case, values and holds. Optional renderer effects are still available. Background and overlay instructions require a static finish so they cannot animate over holds.
- Session and working-plan documents now describe the new product rather than the discarded A/B design.

**Exercised**

A separate board, `storyboards/session-0-review-check.json`, copies the existing five-scene load-balancer plan. The original board is unchanged. The copy is a verification artifact, not final editorial approval of the example's technical claims.

| Check | Observation |
| --- | --- |
| Typecheck | `npx tsc --noEmit` passed after the implementation changes. |
| Whitespace/diff check | `git diff --check` passed. |
| Late rewrite after navigation | Requested a live rewrite of scene 1, immediately selected scene 2, and inspected the editor after the request. Scene 2 retained its own fields and no foreign proposal appeared. No browser errors were reported. |
| Live rewrite provenance | A later Claude opus/medium rewrite returned board ID, scene ID, revision 0, the original request and guidance `45e4b504931f` (planning v4). It preserved duration and cues and changed the requested opening sentence. Reported API-price estimate: about $0.064. |
| Wrong-scene save | Posting that actual rewrite for a different scene returned HTTP 409: the proposal belongs to a different board, scene or revision. |
| Stale scene save | Saving against revision 99 on revision 0 returned HTTP 409. |
| Acceptance invalidation | Added the required misconception finding, accepted r0, then added a factual finding. Acceptance disappeared. Resolving it allowed acceptance again. |
| Mock correction | Moved a label down 4px on the copy. Both mock JSON versions were saved and acceptance cleared. Replaying the old save was refused. The Plan tab displayed the retained correction. |
| Import comparison helper | In-memory inspection detected scene reordering, a focus-only change and a title-only change as distinct changes. Full import/save playback was not exercised in this pass. |
| Guidance snapshot | Loading the current guidance and reading its saved snapshot returned identical assembled instructions and all eight card identities. |

**End-to-end verification completed on the architecture board**

The creator subsequently completed `from-brief-to-video-inside-cs-motion`, a 27-scene board. Its saved history contains four rewrite revisions with guidance provenance, and revision 4 is accepted. All 27 scenes have the selected look with free staging. This supersedes the outstanding small-board workflow demonstration above; the older load-balancer proposal itself was not saved in that check.

The exported `renders/video/from-brief-to-video-inside-cs-motion-20261004-093247.mp4` was independently inspected with local ffprobe: H.264, 1920 × 1080, 30 fps, 523.5 seconds, AAC audio and an English `mov_text` subtitle stream. The creator reviewed extracted frames and reported every scene in the art direction. This follow-up did not independently watch the entire export.

S0 can close as the functional authoring baseline. Human review found remaining quality problems: schematic visual choices inherited from the mock, excessive waits, label collisions and abrupt conceptual transitions. These are recorded in [the Session 1 proposal](session-1-quality-direction-plan.md). A successful export is not a claim that those quality problems are solved.

**Remaining limits**

- Snapshot preservation starts with this work. An earlier hash cannot recover earlier uncommitted instructions unless that exact version is still available. These snapshots preserve system guidance, not every historical request/response or earlier-video summary.
- Board JSON and the separate storyboard revision log are individual atomic files, not a cross-file transaction. A process failure between writes remains a recovery limitation. Mock correction records are saved in the same atomic write as their changed board.
- Blender's prompt audit, voice alignment, final export, richer semantic MotionPlan fields and evaluation of learner outcomes remain later roadmap work.
