**Array Studio — creator MVP implementation plan**

**Product correction.** The primary product is a web tool for preparing, rehearsing, and recording educational animations. The first user is the video creator. Interactive lessons are a future presentation of the same scene model. This document takes precedence over the broader product roadmap in array-learning-design-plan.md for the current implementation.

**The first release.** Deliver one finished, editable sequence about arrays, approximately one minute long, with six short scenes. The creator can change the example, jump between scenes, scrub to any moment, adjust playback speed, and enter a clean presentation suitable for external recording. A browser-based recorder, video editor, and learning assessment system are separate future work.

**1. Creator workflow**

1. Open the workspace and see the first composed frame immediately.
2. Inspect six scenes in the storyboard. Each has a name, duration, purpose, and narration cue.
3. Customize the array values, focus index, replacement value, and illustrative starting address.
4. Adjust the selected scene's narration cue or duration. Changes apply to the sequence and save locally.
5. Rehearse using play/pause, previous/next scene, restart, and playback speed.
6. Scrub backward or forward without leaving stale values or highlights behind.
7. Enter a clean 16:9 presentation. Controls appear on interaction and disappear when playback begins or the pointer becomes idle.
8. Capture that view using an external screen recorder. Escape returns to the workspace.
9. Export the sequence settings as JSON for backup and import a previously exported project.

The application should never imply that it has recorded video when it has only played a preview. Label the action “Present” and explain recording in concise help text.

**2. The learning sequence**

The initial example is [18, 7, 42, 11, 26]. Five signed 32-bit integers occupy four bytes each in this illustrative model. The base address is 1000; the initial focus index is 2; the replacement is 99. The search looks for the value at the focus index, so the direct-read and search scenes can answer the same question using different information.

| Scene | Default duration | Visual sequence | Teaching point |
| --- | --- | --- | --- |
| A place for every value | 10 s | A row of equal lockers reveals the five values | A collection has distinct positions and contents |
| Count from the beginning | 9 s | Ordinary position labels give way to indices 0–4; highlight the selected index | Index is the element offset from the beginning |
| Beneath the surface | 12 s | Cells reveal four byte subdivisions and starting addresses; build the selected address calculation | Equal element sizes make addresses predictable |
| Go straight there | 10 s | Highlight the chosen index directly; copy its value into a result card | Reading a known position does not require scanning earlier values |
| Find what you need | 12 s | Inspect values one by one until the first matching value; count comparisons | Searching by value is a different operation |
| Change the contents | 10 s | Target the selected cell, replace its value, and hold the result | A write changes the value while keeping its position and address |

Default duration totals 63 seconds. Each scene starts from its own canonical state; editing or replaying a scene does not depend on the previous animation completing. The final write is a demonstration inside that scene and does not silently replace the saved baseline array.

Use a deliberate reveal, a visible operation, then a hold. Five elements are enough to teach the mechanism while remaining legible. Support three to eight elements in the MVP and adapt cell sizes consistently. A later large-array overview is a different visual composition.

**3. UI composition**

The desktop workspace consists of a compact top bar, a left storyboard rail, a large central preview and transport, and a right settings panel. A quiet warm palette and bold typography make the stage feel like a designed educational film. Use a restrained orange accent for creator actions, dark ink for controls, blue for a read target, and violet for memory annotations.

The preview uses a 1280 × 720 SVG coordinate space. Everything needed in the recording lives inside that frame: chapter label, headline, array, visual annotations, a takeaway, and a subtle progress indicator. Editor controls stay outside the frame.

The storyboard presents all six scenes with numbered miniature diagrams, duration, and selected/playing state. The selected scene also exposes its narration cue and timing. A horizontal sequence timeline lets the creator review pacing and jump between beats.

The inspector includes the global array example, focus index, replacement value, base address, scene duration, and narration cue. Forms need validation and useful errors. Invalid edits preserve the last valid sequence. There are no nonfunctional decorative controls.

On medium screens, move the inspector beneath the stage. On narrow screens, use a horizontal storyboard and full-width preview. The main authoring target is desktop; the layout should remain usable on a phone without pretending a tiny widescreen stage is a finished mobile learning experience.

**4. Visual and motion rules**

- Keep index above the cell, stored value inside, address below.
- Explain the chosen four-byte integer model in the memory scene.
- Keep slot geometry stable through read, search, and write.
- A read copies a value; it does not remove the source.
- Searching counts inspected elements and stops at the first matching value, including when values repeat.
- Use a direct target highlight for indexed access, never an animated scan past earlier cells.
- Distinguish index, comparison count, and address with labels as well as color.
- Animate spatial changes from timeline progress. Avoid independent CSS loops inside the recording stage.
- In reduced-motion mode, replace travel with discrete state changes and retain all explanations.
- Every scene has a readable opening frame and a held conclusion.

The palette, typography, and controls should be judged together in a real browser. The initial goal is a coherent, recordable sequence rather than a large component library.

**5. Implementation architecture**

Use React and TypeScript for the workspace, Vite for the local development/build workflow, and selected D3 utilities for scales/easing/interpolation. React owns the SVG nodes. D3 supplies numeric animation calculations; there is no competing DOM ownership.

| Layer | Responsibility | Future reuse |
| --- | --- | --- |
| Project model | Values, focus index, byte size, base address, replacement, scene durations, narration | Editable and serializable lesson example |
| Sequence definitions | Stable scene IDs, labels, objectives, default cues | Learning chapter definitions |
| Pure timeline sampler | Given a project and time, return current scene and visual/semantic state | Interactive lessons can select the same state by action or step |
| Playback controller | Play, pause, speed, seek, restart, scene changes | Shared rehearsal and lesson controls |
| SVG stage | Render deterministic scene state | Clean recording and learner visualization |
| Workspace | Storyboard, inspector, save/import/export, presentation | Creator-only interface |

Calculate animation state from absolute sequence time. RequestAnimationFrame advances the clock while playing; pausing or seeking produces a stable state immediately. Backgrounding the tab should pause rehearsal so returning to it does not unexpectedly skip the sequence.

All sequence-dependent quantities come from one project configuration: labels, narration templates, calculated addresses, comparison count, replacement value, and total duration. A creator edit pauses playback and seeks to the selected scene's beginning to prevent half-applied changes.

Keep schema version 1 in exported projects. Validate imports fully: supported version, known scenes, correct scene count, numeric ranges, array length, integer type, focus index, durations, and bounded strings. Failed import must keep the existing project intact.

Local storage persists only validated creator settings, not continuous playback frames. Handle unavailable storage gracefully and tell the creator if automatic saving is unavailable. Export remains available for backup.

**6. Playback and presentation behavior**

| Action | Result |
| --- | --- |
| Play at the end | Restart from the beginning and play |
| Pause | Freeze at the exact sequence time |
| Select scene | Pause and seek to its starting point |
| Previous/next | Pause and select the adjacent scene; clamp at ends |
| Scrub | Pause and seek to the selected absolute time |
| Change speed | Preserve position; update the rate of subsequent playback |
| Restart | Pause at sequence time zero |
| Present | Show the stage against a quiet letterboxed background |
| Escape | Exit presentation without resetting the current position |
| Reset example | Restore the default project deliberately; retain a recoverable previous project if practical |

Support Space for play/pause, left/right arrows for a short time seek, and Escape to leave presentation. Shortcuts must not hijack typing in inputs or textareas. Include visible shortcut guidance and accessible names.

Presentation does not need to invoke the Fullscreen API automatically; browser permissions and platform variations should not block a usable clean stage. A separate fullscreen button can request it where supported, with a fallback to the presentation view.

**7. Scope boundaries**

Included: six polished scenes, real playback and seeking, adjustable example and scene timing, narration notes, validated local persistence, JSON project backup/restore, clean presentation, keyboard operation, reduced motion, responsive workspace, and concise usage documentation.

Deferred: inserted/deleted elements, dynamic-array growth, freeform animation authoring, accounts, server persistence, generated voiceover, direct MP4/WebM export, caption-file export, question scoring, progress tracking, 3D, and mobile-specific video compositions.

The existing detailed design brief remains the source for future array insertion and growth lessons. This release should prove that preparing and recording a short lesson feels useful.

**8. Implementation order**

1. Create the project scaffold, typed project schema, scene definitions, and pure timeline calculations.
2. Build the six SVG scenes with fixed geometry and time-derived animation states.
3. Add the creator workspace, storyboard, transport, and timeline.
4. Wire example editing, scene timing, narration, persistence, and project import/export.
5. Add presentation mode, recording-friendly controls, keyboard shortcuts, and reduced motion.
6. Build and run focused model tests; inspect the app in the real browser at desktop and narrow sizes.
7. Exercise the end-to-end rehearsal workflow, correct visual/behavioral issues, and leave the app available for evaluation.

**9. Verification and acceptance criteria**

Model tests should assert exact scene boundaries, total duration, clamped seeking, address calculations, direct-read result, first-match search with duplicates, comparison counts, before/after write state, and valid/invalid import handling. These verify educational and project-integrity behavior rather than mirroring component implementation.

Browser checks should cover all six scenes; playback advancing; pause stability; backward seeking restoring pre-write values; changing inputs; persistence after reload; scene duration changing total time; invalid inputs preserving valid state; project export/import controls; presentation entry/exit; and narrow-layout usability. Check keyboard focus and use the visible DOM or screenshot to verify outcomes.

The MVP is ready when a creator can load it, change the example, rehearse the whole sequence, seek to a specific explanation, and present a clean recording surface without changing source code. The app must communicate its current local-save state and avoid claiming video export support.

**10. Next iteration toward interactive learning**

Add a learner shell that consumes the same project and timeline sampler. Replace automatic advancement at selected beats with a prediction prompt. Feed a learner-selected index or value into the existing model, then show the corresponding animation. Add meaningful checkpoints and hints only after the creator sequence proves clear. No separate array implementation should be needed.
