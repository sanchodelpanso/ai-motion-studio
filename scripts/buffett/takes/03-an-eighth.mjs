// SC 03 · an-eighth (docs/buffett/plans/01-04-pilot.md, scene 3, round 2): he bought the company in anger over an eighth
// of a dollar, and later called it his worst buy. Scene 2's things leave by scene 2's own part (node s2, at its end).
import { take } from '../../sff3d/kit.mjs';
import * as S2 from './02-cigar-butt.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
const CLIP = 26.20;   // his voice starts here (the pause at 25.75, then 0.45 s in); his words inside it, by Whisper
const SAID = [0, .44, .8, 1.12, 1.66, 1.8, 2.12, 3.52, 4.34, 4.58, 5.44, 5.7];
/** Scene 3 as it ends: the 2010 frame and his words (scene 4 holds them until its navy panel covers them). */
export const S3_END = { frame: 1, play: 8.75, cnbc: 1, slip: 1, words: 12, sw: 1, under: 1, low: 1 };
export const S3_CAM = [812, 452, 1.09];

export function build(style = 'collage') {
  const X = take(BOARD, 'an-eighth', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  const cam0 = S2.S2_CAM ?? [800, 450, 1];
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; from where scene 2 left it to the whole page, close on the letter\'s price line, back for the difference and the ruler, a slow push through the clip.', at: { x: 0, y: 0 }, params: { view: cam0 } });
  if (S2.S2_END) { X.node({ id: 's2', type: 's2', about: 'Scene 2 as it ended; it leaves to the left.', at: { x: 800, y: 450 } }); for (const [ch, v] of Object.entries(S2.S2_END)) k('s2', ch, 0, v); go('s2', 'exit', .05, .8, 0, 1, 'linear'); }
  X.node({ id: 's3', type: 's3', about: 'Everything of scene 3, by channels (scripts/buffett/parts/s3.js).', means: 'an eighth of a dollar, and the dumbest stock he ever bought', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // two years on: Stanton
  go('s3', 'y1964', .75, 1.15, 0, 1, 'linear'); go('s3', 'side', T('asks') - .2, T('asks') + .4, 0, 1, 'linear'); go('s3', 'stanton', .35, .85, 0, 1, 'linear');
  go('s3', 'splate', T('seabury') - .05, T('seabury') + .35, 0, 1, 'linear'); go('s3', 'splate2', T('stanton') + .25, T('stanton') + .65, 0, 1, 'linear');
  go('s3', 'back', T('wants') - .1, T('shares') + .35, 0, 3.2, 'linear'); go('s3', 'backOut', T('asks') - .3, T('asks') + .2, 0, 1, 'linear');
  X.beat(T('two'), ['s3'], '1964: the mill\'s boss, Seabury Stanton, as a print; the shares he wants back');
  // Buffett's price; Stanton's answer
  go('s3', 'scrap', T('asks') + .25, T('buffett') + .25, 0, 1, 'linear'); go('s3', 'note', T('eleven') - .05, T('fifty') + .35, 0, 1, 'linear'); go('s3', 'ring', T('fifty') + .3, T('fifty') + .7, 0, 1, 'linear');
  X.beat(T('asks'), ['s3'], 'Buffett\'s price: $11.50 a share');
  go('s3', 'deal', T('stanton', 1) - .1, T('stanton', 1) + .4, 0, 1, 'linear');
  go('s3', 'dealSw', T('fine') - .05, T('deal') + .3, 0, 1, 'linear');
  X.beat(T('fine'), ['s3'], 'Stanton\'s answer, highlighted in Buffett\'s own 2014 letter: "Fine, we have a deal."');
  // the offer in the mail: $11 3/8
  go('s3', 'pull', T('then') + .05, T('offer') + .3, 0, 1, 'linear'); go('s3', 'letter', T('then') + .15, T('offer') + .45, 0, 1, 'linear'); go('s3', 'aside', T('then') + .15, T('offer') + .35, 0, 1, 'linear'); go('s3', 'aside', T('short') + .2, T('buffett', 1) + .1, 1, 0, 'linear');
  go('s3', 'ring38', T('three-eighths') + .1, T('three-eighths') + .6, 0, 1, 'linear');
  X.beat(T('then'), ['s3'], 'the letter says $11 3/8');
  // twelve and a half cents: half a quarter
  go('s3', 'agreed', T('three-eighths') + .55, T('twelve') + .1, 0, 1, 'linear'); go('s3', 'coin', T('twelve') - .05, T('twelve') + .35, 0, 1, 'linear');
  go('s3', 'cut', T('half') - .05, T('cents') + .2, 0, 1, 'linear'); go('s3', 'oval', T('cents') - .02, T('cents') + .38, 0, 1, 'linear');
  X.beat(T('twelve'), ['s3'], 'the difference: a quarter sawn in half, twelve and a half cents');
  // Buffett refuses
  go('s3', 'away', T('he', 1) - .4, T('he', 1) + .2, 0, 1, 'linear'); go('s3', 'buffett', T('buffett', 1) - .02, T('buffett', 1) + .4, 0, 1, 'linear');
  go('s3', 'strike', T('furious') - .02, T('furious') + .4, 0, 1, 'linear'); go('s3', 'refused', T('not') - .02, T('not') + .45, 0, 1, 'linear');
  X.beat(T('buffett', 1), ['s3'], 'Buffett is furious: the price struck, REFUSED');
  // he buys control
  go('s3', 'off', T('he', 1) - .35, T('he', 1) + .3, 0, 1, 'linear'); go('s3', 'ruler', T('starts') - .15, T('starts') + .45, 0, 1, 'linear');
  k('s3', 'certs', 0, 0); k('s3', 'certs', T('buying') - .05, 0); k('s3', 'certs', T('company') + .1, 11, 'linear'); go('s3', 'may', T('controls') - .05, T('controls') + .4, 0, 1, 'linear');
  X.beat(T('he', 1), ['s3'], 'he buys until he controls it: May 1965');
  go('s3', 'xout', T('fires') - .02, T('fires') + .34, 0, 1, 'linear'); go('s3', 'fired', T('stanton', 2) - .02, T('stanton', 2) + .58, 0, 1, 'linear');
  X.beat(T('fires'), ['s3'], 'Stanton crossed out and dropped');
  // the 2010 interview: the dumbest stock he ever bought
  go('s3', 'gone', CLIP - .35, CLIP + .3, 0, 1, 'linear'); go('s3', 'frame', CLIP - .35, CLIP + .2, 0, 1, 'linear'); go('s3', 'play', CLIP - .35, CLIP + 6.33, 2.42 - .35, 2.42 + 6.33, 'linear'); go('s3', 'low', CLIP - .1, CLIP + .4, 0, 1, 'linear');   // (shot seconds: his line 2.42 s in)
  go('s3', 'cnbc', CLIP + .25, CLIP + .65, 0, 1, 'linear'); go('s3', 'slip', CLIP - .2, CLIP + .3, 0, 1, 'linear');
  k('s3', 'words', 0, 0); SAID.forEach((s, i) => { k('s3', 'words', CLIP + s, i); k('s3', 'words', CLIP + s + .12, i + 1, 'linear'); });
  go('s3', 'sw', CLIP + .44, CLIP + 2.12, 0, 1, 'linear'); go('s3', 'under', CLIP + 5.44, CLIP + 6.1, 0, 1, 'linear');
  X.beat(CLIP, ['s3'], 'his own verdict, 2010');
  // the camera
  k('camera', 'view', 0, cam0); k('camera', 'view', 1, [800, 450, 1], 'eio'); k('camera', 'view', T('deal') + .5, [812, 454, 1.035], 'linear');
  k('camera', 'view', T('offer') + .1, [812, 454, 1.035], 'linear'); k('camera', 'view', T('eleven', 1) - .15, [930, 500, 1.38], 'eio'); k('camera', 'view', T('three-eighths') + .5, [934, 501, 1.39], 'linear'); k('camera', 'view', T('twelve') + .15, [1026, 502, 1.4], 'eio'); k('camera', 'view', T('short') + .2, [1028, 502, 1.4], 'linear');
  k('camera', 'view', T('buffett', 1) + .15, [800, 455, 1], 'eio'); k('camera', 'view', T('starts'), [804, 455, 1.015], 'linear'); k('camera', 'view', T('stanton', 2), [816, 458, 1.04], 'linear');
  k('camera', 'view', CLIP + .3, [812, 452, 1.055], 'eio'); k('camera', 'view', L, S3_CAM, 'linear');
  return { key: 'an-eighth@collage', graph: X.done('Buffett SC 03 staged by hand (scripts/buffett/takes/03-an-eighth.mjs), round 2: real pictures, larger.') };
}
