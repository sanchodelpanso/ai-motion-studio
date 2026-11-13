// Runs on the look library, in the API process so they carry on when the page closes: mixing looks into a new one (its
// words and parts, one text call), reading one from a presentation's pictures (the same), writing one for a storyboard
// from its plan and what the creator asks of its colours and style (the same), proposing a version's showcase (its parts and ten applications, one text call),
// and drawing it in 2D (the style once, then each
// application, a few at a time, each checked in the sandbox and sent back until it runs, and saved as soon as it
// does). One run per look at a time.
//
// A drawn version is kept as it is. Iterating on it makes the next version: the style is redone with what the
// director asked and every application revised from its own code, keeping its blocking, so versions compare
// like for like; an application with a note of its own is revised with that note too.
//
// Other palettes for a drawn version are proposed in one text call too, and kept as the next version with its
// drawing recoloured, nothing drawn again.
//
// The parts are in tools/look-library/: the runs, new looks, the showcase, drawing in 2D, teaching a style, and palettes.
export { cancelLookJob, lookActivity, lookBusy, lookJobStatus } from './look-library/runs.ts';
export { MAX_ASSET_REFS, createBoardLook, createDeckLook, refsFromAssets, refsFromStills, startBoardLook, startDeckLook, startMix, type BoardLookInput, type DeckLookInput, type MixInput } from './look-library/new-look.ts';
export { startAdd, startPropose, type AddInput, type ProposeInput } from './look-library/showcase.ts';
export { startSketch, styleByHand, type SketchInput } from './look-library/sketch.ts';
export { startTeach, type TeachInput } from './look-library/teach.ts';
export { keepPalette, startPalettes, type PalettesInput } from './look-library/palettes.ts';
