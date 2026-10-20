// Lifting the objects out of a canvas 2D look's scenes into the look library (src/storyboard/canvas-objects.ts), in two
// steps with the creator between them, in the API process so it carries on when the page closes.
// Analyze: a model reads the scenes picked and names the things they draw, and the code that draws each (a function, or
// lines). Nothing is written to the library. The candidates are kept in renders/objects-review/ for the page, which runs
// the scenes to measure where each draws, and for the creator, who approves, discards or moves each.
// Extract: only the approved candidates. A model writes each as a library function from the code that draws it, checked
// in the sandbox on its own; they are saved to the library and copied into the board look's style. Then each scene is
// rewritten to call them, checked, and saved, its previous code kept to put back. A scene that cannot be rewritten keeps
// its code, which still runs.
//
// The parts are in tools/objects/: the library and the review on disk, the runs, and each kind of run.
export { OBJECTS_DIR, readObjects, syncObjects } from './objects/library.ts';
export { clearReview, mergeCandidates, patchReview, readReview } from './objects/review.ts';
export { cancelObjectsJob, objectsBusy, objectsJobStatus } from './objects/runs.ts';
export { startAnalyzeJob } from './objects/analyze.ts';
export { rewriteEffort, startExtractJob } from './objects/extract.ts';
export { removeThings, startHelpersJob, writeState } from './objects/things.ts';
export { keepObject, putBackObject, reviseObject } from './objects/revise.ts';
