// SC 12 · spite (Act 3, the $200B mistake): a 1948 film of a New England textile mill, full screen; the mill's boss as a
// print, his promise of $11.50; the offer in the mail, $11 3/8; the half quarter; REFUSED; the share certificates until
// Buffett controls it; the boss crossed out; then his own verdict, the 2010 interview, full screen.
import { take } from '../../sff3d/kit.mjs';
import { reel, CLIP_AT, SAID, words, LEAD, pauseAt } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';
export const SPITE_CAM = [812, 452, 1.09];

export function build(style = 'collage') {
  const X = take(BOARD, 'spite', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Still on the film; the whole page, close on the letter\'s price line, back for the refusal; a slow push through the clip.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 's3', type: 's3', about: 'The boss, the letter, the half quarter, the certificates, the 2010 clip (scripts/buffett2/parts/s3.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'A 1948 film of a textile mill.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // 1964, a dying New England textile mill: the film, full screen, two cuts
  const s0 = T('the') - .1;
  reel(X).shot(0, T('new') - .05, 12, .2, { z0: .1, z1: .4 }).shot(T('new') - .05, s0, 12, 5.8, { z0: .2, z1: .45 }).done();   // (two shots of three seconds and more, cut on "New")
  X.beat(0, ['reel'], '1964: a New England textile mill, on film');
  // the boss promised $11.50
  k('s3', 'side', 0, 0); go('s3', 'side', T('promised') - .35, T('promised') + .2, 0, 1, 'linear'); go('s3', 'stanton', s0, s0 + .35, 0, 1, 'linear');   /* (centred while he is the subject, aside as his promise comes) */ go('s3', 'splate', s0 + .15, s0 + .5, 0, 1, 'linear'); go('s3', 'splate2', T('boss') + .2, T('boss') + .55, 0, 1, 'linear');
  go('s3', 'scrap', T('promised') - .1, T('buy') + .2, 0, 1, 'linear'); go('s3', 'note', T('eleven') - .1, T('fifty') + .15, 0, 1, 'linear'); go('s3', 'ring', T('fifty') + .15, T('fifty') + .45, 0, 1, 'linear');
  X.beat(s0, ['s3'], 'the boss, Seabury Stanton, as a print; his promise: $11.50');
  // then lowballed him in the mail: the letter, $11 3/8
  go('s3', 'pull', T('lowballed') + .05, T('lowballed') + .5, 0, 1, 'linear');   /* (the promise stays readable until the letter is up) */ go('s3', 'letter', T('then') + .1, T('lowballed') + .45, 0, 1, 'linear'); go('s3', 'aside', T('then') + .1, T('lowballed') + .35, 0, 1, 'linear');
  go('s3', 'ring38', T('mail') + .05, T('mail') + .5, 0, 1, 'linear');
  X.beat(T('then'), ['s3'], 'the letter in the mail says $11 3/8');
  // by twelve and a half cents: half a quarter
  go('s3', 'agreed', T('by') - .1, T('twelve'), 0, 1, 'linear'); go('s3', 'coin', T('twelve') - .05, T('twelve') + .3, 0, 1, 'linear');
  go('s3', 'cut', T('half') - .05, T('cents') + .2, 0, 1, 'linear'); go('s3', 'oval', T('twelve') - .05, T('half') + .1, 0, 1, 'linear');   // (the gap up as its number is said, held to "Buffett": three seconds)
  X.beat(T('twelve'), ['s3'], 'the difference: a quarter sawn in half, 12.5 cents');
  // out of pure spite: REFUSED
  const o1 = T('out', 1), b0 = T('buffett');
  go('s3', 'strike', o1 - .05, o1 + .3, 0, 1, 'linear'); go('s3', 'refused', T('pure') - .05, T('pure') + .35, 0, 1, 'linear');   // (still close on the letter and the gap)
  go('s3', 'aside', b0 - .3, b0 + .1, 1, 0, 'linear'); go('s3', 'away', b0 - .1, b0 + .4, 0, 1, 'linear'); go('s3', 'buffett', b0 - .05, b0 + .35, 0, 1, 'linear');
  X.beat(o1, ['s3'], 'out of spite: the price struck, REFUSED');
  // he bought the whole company: the certificates, May 1965; just to fire him: the boss crossed out
  go('s3', 'off', T('bought') - .15, T('bought') + .35, 0, 1, 'linear'); go('s3', 'ruler', T('bought') + .1, T('bought') + .55, 0, 1, 'linear');
  k('s3', 'certs', 0, 0); k('s3', 'certs', T('bought') + .3, 0); k('s3', 'certs', T('company') + .3, 11, 'linear'); go('s3', 'may', T('company') - .05, T('company') + .35, 0, 1, 'linear');
  X.beat(T('buffett'), ['s3'], 'he buys until he controls it: May 1965');
  go('s3', 'xout', T('fire') - .05, T('fire') + .3, 0, 1, 'linear'); go('s3', 'fired', T('him', 2) - .02, T('him', 2) + .5, 0, 1, 'linear');
  X.beat(T('fire'), ['s3'], 'the boss crossed out and dropped');
  // his own verdict, 2010: the clip, full screen, with its own sound
  const C = pauseAt(X, 'p1204') + LEAD, at = CLIP_AT['ft-2010-cnbc'];
  go('s3', 'gone', C - .35, C + .3, 0, 1, 'linear'); go('s3', 'frame', C - .35, C + .2, 0, 1, 'linear'); go('s3', 'play', C - .35, L, at - .35, at + (L - C), 'linear');
  go('s3', 'cnbc', C + .25, C + .65, 0, 1, 'linear');   // (his words are heard, never subtitled)
  X.beat(C, ['s3'], 'his own verdict, 2010');
  // the camera
  k('camera', 'view', 0, [800, 450, 1]); k('camera', 'view', s0 - .01, [800, 450, 1]); k('camera', 'view', s0, [800, 452, 1.02]); k('camera', 'view', T('then'), [806, 454, 1.04], 'linear');
  k('camera', 'view', T('mail') + .1, [930, 500, 1.38], 'eio'); k('camera', 'view', T('twelve') + .1, [1026, 502, 1.4], 'eio'); k('camera', 'view', b0 - .2, [1032, 502, 1.42], 'linear');
  k('camera', 'view', b0 + .45, [800, 455, 1], 'eio'); k('camera', 'view', T('fire'), [812, 457, 1.035], 'linear');
  k('camera', 'view', C + .3, [812, 452, 1.055], 'eio'); k('camera', 'view', L, SPITE_CAM, 'linear');
  return { key: 'spite@collage', graph: X.done('Buffett recut SC 12 (scripts/buffett2/takes/12-spite.mjs).') };
}
