// SC 01 · the-prediction (docs/buffett/plans/01-04-pilot.md, scene 1): the 2017 meeting full screen and his answer (round
// 4: footage edge to edge, the shot ft-2017-died, his line 9.58 s into it); it freezes and shrinks onto the desk; the day he died;
// the next day's price on an ordinary day; his cut-out lifts away; the mill arrives.
import { take } from '../../sff3d/kit.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
const CLIP = 8.01, AT = 9.58 - CLIP;   // AT: shot seconds = scene seconds + AT (the shot plays at its own speed under the voice)
// CLIP: his voice starts here (the Editor's cut: the pause, then 0.45 s in); his words inside it, by Whisper
const SAID = [0, .18, .28, .44, .66, .8, .9, 1.02, 1.22, 1.4, 1.54, 1.8];

export function build(style = 'collage') {
  const X = take(BOARD, 'the-prediction', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down at the page, still while the 2017 meeting fills the screen; then along the price card and its line, back for his cut-out and the mill.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's1', type: 's1', about: 'Everything of scene 1, by channels (scripts/buffett/parts/s1.js).', means: 'he predicted a rise after his death; it came, on an ordinary day', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // the 2017 meeting, full screen from the first frame; dated; the plate
  k('s1', 'ft', 0, 1); go('s1', 'play', 0, CLIP + 2.72, AT, CLIP + 2.72 + AT, 'linear'); go('s1', 'push', 0, T('on', 1), 0, 1, 'linear');
  go('s1', 'omaha', T('omaha') + .05, T('omaha') + .55, 0, 1, 'linear'); go('s1', 'date', T('seventeen') - .1, T('seventeen') + .4, 0, 1, 'linear');
  go('s1', 'plate', T('warren') - .1, T('buffett') + .3, 0, 1, 'linear');
  X.beat(.2, ['s1'], 'Omaha, 2017: the meeting, full screen');
  // the question
  go('s1', 'q', T('if', 0) - .1, T('stock') + .2, 0, 1, 'linear'); go('s1', 'qDrop', T('falls') - .05, T('falls') + .5, 0, 1, 'eio'); go('s1', 'qMark', T('dies') - .05, T('dies') + .45, 0, 1, 'linear');
  X.beat(T('if', 0), ['s1'], 'the question: does the stock fall on the day he dies?');
  // his answer: the clip plays; his words print as he says them; the swatch under go up tomorrow; the dashes turn up
  go('s1', 'slip', CLIP - .45, CLIP + .2, 0, 1, 'eout'); go('s1', 'low', CLIP - .6, CLIP, 0, 1, 'linear');
  k('s1', 'words', 0, 0); SAID.forEach((s, i) => { k('s1', 'words', CLIP + s, i); k('s1', 'words', CLIP + s + .12, i + 1, 'linear'); });
  go('s1', 'sw', CLIP + 1.4, CLIP + 2.4, 0, 1, 'linear'); go('s1', 'qUp', CLIP + 1.8, CLIP + 2.5, 0, 1, 'eio');
  X.beat(CLIP, ['s1'], 'his own answer: the stock would go up tomorrow');
  // 1 December: the footage freezes into a halftone and shrinks to a print on the desk; his slip drops away; the navy panel, the date, the headlines, his age
  go('s1', 'ht', T('on', 1) - .15, T('on', 1) + .35, 0, 1, 'linear'); go('s1', 'go', T('on', 1) - .05, T('december') + .15, 0, 1, 'eio'); go('s1', 'slipOut', T('on', 1) - .25, T('on', 1) + .35, 0, 1, 'eio'); go('s1', 'navy', T('on', 1) - .1, T('december') - .05, 0, 1, 'eio');
  go('s1', 'band', T('december') - .05, T('december') + .45, 0, 1, 'linear');
  k('s1', 'news', 0, 0); k('s1', 'news', T('died') - .1, 0); k('s1', 'news', T('died') + .95, 3, 'linear');
  go('s1', 'aged', T('ninety-six') - .05, T('ninety-six') + .45, 0, 1, 'linear');
  X.beat(T('on', 1), ['s1'], '1 December 2026: he died, at 96');
  // the next morning: the card, yesterday's close, $1.2 trillion
  go('s1', 'frameOut', T('next') - .25, T('next') + .7, 0, 1, 'eio'); go('s1', 'card', T('next') - .2, T('next') + .7, 0, 1, 'eout');
  go('s1', 'close', T('company') - .05, T('worth') + .1, 0, 1, 'eio'); go('s1', 'co', T('company') - .1, T('company') + .35, 0, 1, 'linear'); go('s1', 'tril', T('one') - .1, T('one') + .4, 0, 1, 'linear'); go('s1', 'trilBack', T('dollars') - .05, T('opened') + .15, 0, 1, 'eio');
  X.beat(T('next') - .15, ['s1'], '2 December: the price against the day before');
  // opened lower, and by the close it was up: the line dips on lower, turns on close, ends on up; his words come back
  k('s1', 'line', 0, 0); k('s1', 'line', T('opened') - .05, 0); k('s1', 'line', T('lower') + .25, .1, 'eout'); k('s1', 'line', T('close') - .05, .16, 'linear'); k('s1', 'line', T('up') + .05, 1, 'eio');
  go('s1', 'up', T('up') + .02, T('up') + .5, 0, 1, 'linear'); go('s1', 'bit', T('up') + .05, T('up') + .55, 0, 1, 'linear'); go('s1', 'tick', T('up') + .1, T('up') + .5, 0, 1, 'linear');
  X.beat(T('opened'), ['s1'], 'opened lower, closed up: as he said');
  // an ordinary day: the bars, staggered; today's green, as tall, on day
  k('s1', 'bars', 0, 0); k('s1', 'bars', T('an', 0) - .2, 0); k('s1', 'bars', T('day', 0, 'p0105') - .05, 10, 'linear'); k('s1', 'bars', T('day', 0, 'p0105') + .3, 11, 'eout'); k('s1', 'bars', T('day', 0, 'p0105') + .7, 12, 'linear');
  X.beat(T('an', 0), ['s1'], 'an ordinary day: the same volume as the ten before');
  // he had spent sixty years: his cut-out arrives on He, named; it lifts away on need him; the line runs on
  go('s1', 'cut', T('he', 2) - .45, T('he', 2) + .05, 0, 1, 'eout'); go('s1', 'cutPlate', T('he', 2) - .05, T('had') + .4, 0, 1, 'linear'); go('s1', 'years', T('sixty') - .05, T('sixty') + .4, 0, 1, 'linear');
  go('s1', 'cutOff', T('need') - .1, E('him', 0, 'p0105') + .15, 0, 1, 'eio'); go('s1', 'lineOn', T('need'), T('began') + .2, 0, 1, 'eio');
  go('s1', 'machine', T('building') - .4, T('building') + .1, 0, 1, 'linear'); go('s1', 'partsTag', T('building') + .05, T('building') + .45, 0, 1, 'linear'); go('s1', 'parts', T('building') + .05, T('machine') + .65, 0, 7, 'linear');   // (the teaser: what the machine is made of)
  X.beat(T('he', 2), ['s1'], 'he built a machine that would not need him: its parts, as company cards');
  // and it began with a dying textile mill
  go('s1', 'away', T('with') - .2, T('mill') - .05, 0, 1, 'eio'); go('s1', 'mill', T('dying') - .05, T('mill') - .02, 0, 1, 'eout'); go('s1', 'millLabel', T('mill') - .02, T('mill') + .45, 0, 1, 'linear');
  X.beat(T('dying'), ['s1'], 'the mill');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', T('on', 1) - .05, [800, 450, 1]); k('camera', 'view', T('ninety-six') + .5, [806, 452, 1.005], 'eio');
  k('camera', 'view', T('next') + .7, [900, 460, 1.02], 'eio'); k('camera', 'view', T('opened') - .1, [910, 455, 1.05], 'linear'); k('camera', 'view', T('up') + .3, [930, 440, 1.07], 'eio');
  k('camera', 'view', T('ordinary') + .2, [910, 470, 1.03], 'eio'); k('camera', 'view', T('he', 2) - .5, [880, 462, 1.02], 'linear'); k('camera', 'view', T('he', 2) + .3, [800, 455, 1], 'eio');
  k('camera', 'view', T('and', 1) - .2, [820, 452, 1], 'linear'); k('camera', 'view', T('mill') + .1, [800, 450, 1], 'eio'); k('camera', 'view', L, [800, 450, 1]);
  return { key: 'the-prediction@collage', graph: X.done('Buffett SC 01 staged by hand (scripts/buffett/takes/01-the-prediction.mjs), plan v2.') };
}
