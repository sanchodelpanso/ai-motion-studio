// SC 14 · the-handover (docs/buffett/plans/05-16-staging.md, round 4): he does it slowly: a timeline, Abel on JAN 2026,
// Howard taking the chair on SEP 2026; the house in the evening, a TV behind the glass: YouTube, 1950s ADS; 392 dots for
// the people, a dive into one dot: HEAD OFFICE · 25; the railroad, the insurers and See's, each run from its own town,
// still running. Scene 13's panel is held until the timeline covers it.
import { take } from '../../sff3d/kit.mjs';
import { S13_CAM, S13_END } from './13-the-fright.mjs';
export const BOARD = 'why-berkshire-didnt-crash';
export const S14_CAM = [800, 456, 1.03];

export function build(style = 'collage') {
  const X = take(BOARD, 'the-handover', style), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; to January, to September; a push on the lit pane; the dive into one dot; back for the three businesses.', at: { x: 0, y: 0 }, params: { view: S13_CAM } });
  X.node({ id: 's13', type: 's13', about: 'Scene 13 as it ended: the navy panel, the fall, the +0.39% card.', at: { x: 800, y: 450 } });
  X.node({ id: 's14', type: 's14', about: 'Everything of scene 14, by channels (scripts/buffett/parts/s14.js).', means: 'he handed over slowly; the businesses run themselves', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  for (const [ch, v] of Object.entries(S13_END)) k('s13', ch, 0, v);
  for (const ch of ['navy', 'arena', 'builder', 'card']) { k('s13', ch, .68, 1); k('s13', ch, .7, 0, 'linear'); }
  k('s14', 'tt', 0, 0); k('s14', 'tt', L, L, 'linear');
  // then he does it slowly: the timeline
  go('s14', 'paper', 0, .65, 0, 1, 'linear'); go('s14', 'tl', T('does'), T('in') + .05, 0, 1, 'eio');
  go('s14', 'jan', T('january') - .1, T('january') + .3, 0, 1, 'linear'); go('s14', 'abel', T('january') + .05, T('greg') + .15, 0, 1, 'linear');
  go('s14', 'energy', T('energy') - .1, T('energy') + .3, 0, 1, 'linear'); go('s14', 'ceo', T('becomes') - .1, T('becomes') + .35, 0, 1, 'linear');
  X.beat(0, ['s14'], 'a timeline MAY 2025 → DEC 2026; JAN 2026: Greg Abel, ENERGY · 2008–2018, GREG ABEL · CEO');
  go('s14', 'sep', T('september') - .1, T('september') + .3, 0, 1, 'linear'); go('s14', 'buff', T('buffett') - .15, T('buffett') + .25, 0, 1, 'linear');
  go('s14', 'aside', T('howard') - .2, T('howard') + .35, 0, 1, 'linear'); go('s14', 'howard', T('howard') - .1, T('howard') + .35, 0, 1, 'linear'); go('s14', 'chair', T('howard') + .2, T('howard') + .55, 0, 1, 'linear');
  X.beat(T('september') - .1, ['s14'], 'SEP 2026: Buffett\'s cut-out steps aside, Howard\'s print lands: HOWARD BUFFETT · CHAIRMAN');
  // and goes home: the house; evening; the TV
  go('s14', 'house', T('home') + .05, T('home') + .7, 0, 1, 'linear'); go('s14', 'omaha', T('home') + .6, T('home') + .95, 0, 1, 'linear');
  go('s14', 'eve', T('evenings') - .4, T('evenings') + .5, 0, 1, 'linear'); go('s14', 'yt', T('youtube') - .1, T('youtube') + .3, 0, 1, 'linear'); go('s14', 'ads', T('nineteen-fifties') - .1, T('nineteen-fifties') + .3, 0, 1, 'linear');
  X.beat(T('home'), ['s14'], 'the house rises; evening; a TV glows behind the glass: YouTube, 1950s ADS');
  // and nothing stops: the dots; the dive into one
  const n0 = T('and', 1) - .3;
  go('s14', 'navy', n0, n0 + .65, 0, 1, 'linear');
  k('s14', 'fill', 0, 0); k('s14', 'fill', n0 + .55, 0); k('s14', 'fill', T('nearly'), .4, 'linear'); k('s14', 'fill', T('thousand') + .45, 1, 'eout');   // (one sweep that never stops: nothing stops)
  go('s14', 'total', T('people') - .1, T('people') + .3, 0, 1, 'linear'); go('s14', 'key', T('berkshire') - .1, T('berkshire') + .3, 0, 1, 'linear');
  go('s14', 'pickRing', T('its') - .15, T('its') + .25, 0, 1, 'linear'); go('s14', 'dive', T('head') - .05, T('office') + .45, 0, 1, 'eio'); go('s14', 'oneDot', T('office') + .3, T('office') + .6, 0, 1, 'linear');
  go('s14', 'amber', T('has') - .05, T('has') + .4, 0, 1, 'linear'); go('s14', 'head', T('about') - .1, T('about') + .3, 0, 1, 'linear');
  X.beat(n0, ['s14'], '392 dots fill: 392,400 PEOPLE, 1 DOT = 1,000; into one dot: a thousand pinpoints, 25 amber, HEAD OFFICE · 25');
  // never run from Omaha: the three, each from its own town; the float arrives; the businesses earn
  const r0 = T('railroad') - .05;
  go('s14', 'paper2', r0, r0 + .6, 0, 1, 'linear');
  go('s14', 'rail', T('railroad') + .35, T('railroad') + .7, 0, 1, 'linear'); go('s14', 'ins', T('insurers') - .1, T('insurers') + .3, 0, 1, 'linear'); go('s14', 'candy', T('candy') - .1, T('candy') + .3, 0, 1, 'linear');
  go('s14', 'c1', T('never') - .1, T('never') + .25, 0, 1, 'linear'); go('s14', 'c2', T('run') - .05, T('run') + .3, 0, 1, 'linear'); go('s14', 'c3', T('from') - .05, T('from') + .3, 0, 1, 'linear'); go('s14', 'hq', T('omaha') - .05, T('omaha') + .35, 0, 1, 'linear');
  const f0 = T('float') - .1; go('s14', 'floatIn', f0, f0 + .5, 0, 1, 'linear'); k('s14', 'run', 0, 0); k('s14', 'run', f0, 0); k('s14', 'run', L, L - f0, 'linear');
  const e0 = T('businesses', 1) - .1; go('s14', 'earn', e0, e0 + .3, 0, 1, 'linear'); k('s14', 'earnRun', 0, 0); k('s14', 'earnRun', e0, 0); k('s14', 'earnRun', L, L - e0, 'linear');
  X.beat(r0, ['s14'], 'BNSF, the tank, See\'s: FORT WORTH, CHEVY CHASE, SOUTH SAN FRANCISCO; premiums flow in, bills rise off the businesses');
  // the camera
  k('camera', 'view', 0, S13_CAM); k('camera', 'view', .7, [800, 560, 1.12], 'eio'); k('camera', 'view', T('january') - .3, [790, 556, 1.12], 'linear'); k('camera', 'view', T('greg') + .2, [770, 440, 1.05], 'eio');
  k('camera', 'view', T('september') - .2, [775, 442, 1.05], 'linear'); k('camera', 'view', T('buffett'), [880, 445, 1.03], 'eio'); k('camera', 'view', T('home'), [875, 448, 1.03], 'linear'); k('camera', 'view', T('home') + .7, [800, 460, 1.0], 'eio');
  k('camera', 'view', T('evenings') - .4, [800, 460, 1.0], 'linear'); k('camera', 'view', n0, [760, 420, 1.12], 'linear'); k('camera', 'view', n0 + .65, [780, 450, 1.0], 'eio');
  k('camera', 'view', T('head'), [770, 452, 1.02], 'linear'); k('camera', 'view', T('office') + .6, [880, 450, 1.0], 'eio'); k('camera', 'view', r0, [890, 452, 1.03], 'linear');
  k('camera', 'view', r0 + .6, [800, 456, 1.0], 'eio'); k('camera', 'view', L, S14_CAM, 'linear');
  return { key: 'the-handover@collage', graph: X.done('Buffett SC 14 staged by hand (scripts/buffett/takes/14-the-handover.mjs), round 4.') };
}
