// SC 02 · cigar-butt (docs/buffett/plans/01-04-pilot.md, scene 2, round 2): price is not value: the mill cost less than what was inside it.
import { take } from '../../sff3d/kit.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
/** Scene 2 as it ends (scene 3 keys these on its own s2 node and slides it off). */
export const S2_END = { millOut: 1, navy: 2, small: 1, millOut2: 1, bal: 1, price: 1, tagFly: 1, aside: 1, tilt: .12, lblL: 1, lblR: 1, cash: 1, cloth: 1, owed: 1, worth: 1, shrink: 1, pad: 1, cigar: 1, butts: 1, stub: 1, smoke: 1, gain: 1, sum: 1 };
export const S2_CAM = [792, 456, 1.035];

export function build(style = 'collage') {
  const X = take(BOARD, 'cigar-butt', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down at the page; a slow push on each subject: Buffett in 1962, Graham, the mill on its panel, the balance, the cigar butt.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's2', type: 's2', about: 'Everything of scene 2, by channels (scripts/buffett/parts/s2.js).', means: 'the mill cost less than the cash, cloth and unpaid bills inside it', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // 1962: the mill leaves; BUFFETT, 32; the house in Omaha; the partnership's card
  go('s2', 'millOut', .1, 1.05, 0, 1, 'linear'); go('s2', 'y1962', T('nineteen') + .1, T('sixty-two') + .25, 0, 1, 'linear'); go('s2', 'card', T('buffett') - .05, T('buffett') + .45, 0, 1, 'linear');
  go('s2', 'house', T('sixty-two') + .25, T('sixty-two') + .75, 0, 1, 'linear'); go('s2', 'houseTag', T('omaha') - .1, T('omaha') + .3, 0, 1, 'linear'); go('s2', 'biz', T('partnership') - .1, T('partnership') + .35, 0, 1, 'linear');
  X.beat(.1, ['s2'], '1962: Buffett, 32, a small partnership in Omaha');
  // his teacher: Graham, the book; the companies nobody wants, one picked
  go('s2', 'aOut', T('and') - .25, T('and') + .45, 0, 1, 'linear'); go('s2', 'graham', T('teacher') - .6, T('teacher') - .05, 0, 1, 'linear'); go('s2', 'gplate', T('benjamin') - .05, T('benjamin') + .4, 0, 1, 'linear');
  go('s2', 'book', T('taught') - .1, T('taught') + .35, 0, 1, 'linear'); go('s2', 'note', T('taught') + .3, T('find') - .05, 0, 1, 'linear');
  k('s2', 'certs', T('find') - .1, 0); k('s2', 'certs', T('find') + .25, 1, 'linear'); k('s2', 'certs', T('companies') - .05, 1); k('s2', 'certs', T('companies') + .3, 2, 'linear'); k('s2', 'certs', T('nobody') - .1, 2); k('s2', 'certs', T('nobody') + .25, 3, 'linear');
  // buy them for less than they are worth: the red stickers, one a certificate, and why in pencil
  k('s2', 'stick', T('buy') - .05, 0); k('s2', 'stick', T('buy') + .2, 1, 'linear'); k('s2', 'stick', T('less') - .1, 1); k('s2', 'stick', T('less') + .15, 2, 'linear'); k('s2', 'stick', T('than') + .05, 2); k('s2', 'stick', T('than') + .3, 3, 'linear');
  go('s2', 'why', T('they') - .05, T('worth') + .3, 0, 1, 'linear'); go('s2', 'pick', T('one') - .05, T('one') + .5, 0, 1, 'eio');
  X.beat(T('teacher'), ['s2'], 'his teacher, Benjamin Graham: buy what nobody wants');
  // Berkshire Hathaway: the mill on the navy panel, named; its plants closing; $7.50 a share
  go('s2', 'navy', T('berkshire') - .45, T('berkshire') + .4, 0, 1, 'linear'); go('s2', 'label', T('berkshire') + .15, T('berkshire') + .6, 0, 1, 'linear'); go('s2', 'label2', T('textile') - .05, T('mill') + .3, 0, 1, 'linear');
  go('s2', 'aside', T('that') - .3, T('that') + .3, 0, 1, 'linear'); go('s2', 'minis', T('that') + .1, T('closing') - .05, 0, 6, 'linear'); go('s2', 'plants', T('plants') - .15, T('plants') + .25, 0, 1, 'linear'); go('s2', 'shut', T('closing') - .05, T('plants') + .9, 0, 5, 'linear');
  go('s2', 'price', T('seven') - .1, T('seven') + .4, 0, 1, 'linear');
  X.beat(T('berkshire'), ['s2'], 'a New England textile mill, closing its plants, at $7.50 a share');
  // the balance: the price against the cash, the cloth and the unpaid bills inside
  k('s2', 'navy', T('but') - .1, 1); k('s2', 'navy', T('but') + .75, 2, 'linear'); go('s2', 'small', T('but') - .1, T('but') + .8, 0, 1, 'linear'); go('s2', 'bal', T('but') + .1, T('but') + .95, 0, 1, 'linear');
  go('s2', 'tagFly', T('count') + .15, T('inside') + .55, 0, 1, 'linear'); go('s2', 'lblL', T('inside') + .5, T('inside') + .9, 0, 1, 'linear'); go('s2', 'lblR', T('cash') - .25, T('cash') + .15, 0, 1, 'linear');
  k('s2', 'tilt', T('inside') + .4, 0); k('s2', 'tilt', T('inside') + 1, -.13, 'eio');
  go('s2', 'cash', T('cash') - .15, T('cash') + .6, 0, 1, 'linear'); k('s2', 'tilt', T('cash') + .3, -.13); k('s2', 'tilt', T('cash') + .75, -.06, 'eio');
  go('s2', 'cloth', T('unsold') - .05, T('cloth') + .35, 0, 1, 'linear'); k('s2', 'tilt', T('cloth') + .15, -.06); k('s2', 'tilt', T('cloth') + .6, .03, 'eio');
  go('s2', 'owed', T('bills') - .1, T('bills') + .65, 0, 1, 'linear'); k('s2', 'tilt', T('bills') + .45, .03); k('s2', 'tilt', T('bills') + .95, .12, 'eio');
  go('s2', 'worth', T('ten') - .1, T('ten') + .4, 0, 1, 'linear');
  X.beat(T('but'), ['s2'], 'what is inside comes to more: $10.25 against $7.50');
  // cigar butts: one free puff
  go('s2', 'millOut2', T('buffett', 1) - .1, T('buffett', 1) + .75, 0, 1, 'linear');   // (the balance holds its answer through "had a name for", then makes room)
  go('s2', 'shrink', T('stocks') - .25, T('like') + .25, 0, 1, 'linear'); go('s2', 'pad', T('like') - .1, T('this') + .25, 0, 1, 'linear');
  go('s2', 'cigar', T('cigar') - .08, T('cigar') + .3, 0, 1, 'linear'); go('s2', 'butts', T('butts') - .08, T('butts') + .3, 0, 1, 'linear'); go('s2', 'stub', T('find', 1) - .1, T('street') + .15, 0, 1, 'linear');
  go('s2', 'smoke', T('one', 2) - .1, T('puff') + .3, 0, 1, 'eio'); go('s2', 'gain', T('free') - .05, T('free') + .35, 0, 1, 'linear'); go('s2', 'sum', T('free') + .3, T('puff') + .35, 0, 1, 'linear');
  X.beat(T('cigar'), ['s2'], 'a cigar butt: one free puff, the $2.75');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', 1.2, [800, 412, 1.12], 'eio'); k('camera', 'view', T('small') - .2, [802, 414, 1.14], 'linear'); k('camera', 'view', T('partnership') + .2, [800, 450, 1], 'eio'); k('camera', 'view', T('and') - .1, [808, 446, 1.02], 'linear'); k('camera', 'view', T('one') + .3, [812, 452, 1.03], 'linear');
  k('camera', 'view', T('berkshire') + .5, [800, 450, 1], 'eio'); k('camera', 'view', T('england'), [800, 462, 1.05], 'linear'); k('camera', 'view', T('that') + .3, [800, 450, 1.01], 'eio'); k('camera', 'view', T('but') - .15, [812, 454, 1.04], 'linear');
  k('camera', 'view', T('but') + .9, [800, 450, 1], 'eio'); k('camera', 'view', T('buffett', 1) - .15, [806, 454, 1.025], 'linear'); k('camera', 'view', T('stocks') - .25, [840, 456, 1.04], 'linear');
  k('camera', 'view', T('this') + .3, [800, 450, 1], 'eio'); k('camera', 'view', T('butts') + .5, [800, 452, 1.01], 'linear'); k('camera', 'view', T('but', 1) + .1, [790, 462, 1.04], 'linear');   // (a slow push while the butt lies there: ugly, and soggy; the balance stays whole in the frame)
  k('camera', 'view', T('free') + .1, [800, 452, 1.02], 'eio'); k('camera', 'view', L, S2_CAM, 'linear');
  return { key: 'cigar-butt@collage', graph: X.done('Buffett SC 02 staged by hand (scripts/buffett/takes/02-cigar-butt.mjs), round 3: re-cut in short sentences.') };
}
