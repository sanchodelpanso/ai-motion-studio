// SC 20 · the-keys: a timeline on cream, MAY 2025 → DEC 2026; Greg Abel's print on JAN 2026, GREG ABEL · CEO; Buffett's
// cut-out steps aside; a navy panel: 392 dots, one per thousand people; a dive into one: HEAD OFFICE · 25; a BNSF train,
// full screen; the railroad, the insurers' tank and See's, each from its own town, still running.
import { take } from '../../sff3d/kit.mjs';
export const BOARD = 'buffett-legal-loophole';
/** the scene as it ends: the three businesses on the cream sheet, running */
export const KEYS_END = ['paper2', 'rail', 'ins', 'candy', 'c1', 'c2', 'c3', 'hq', 'floatIn', 'earn'];

export function build(style = 'collage') {
  const X = take(BOARD, 'the-keys', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Along the timeline; the dots; a dive into one; still on the footage; the three businesses.', at: { x: 0, y: 0 }, params: { view: [800, 552, 1.08] } });
  X.node({ id: 's14', type: 's14', about: 'The handover, the people, the businesses (scripts/buffett2/parts/s14.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  k('s14', 'tt', 0, 0); k('s14', 'tt', L, L, 'linear');
  // he handed the keys to Greg Abel: the timeline; Abel on JAN 2026, CEO
  k('s14', 'paper', 0, 1); go('s14', 'tl', 0, T('greg'), .18, 1, 'eout');   // (the first frame already has MAY 2025 and the line's start)
  go('s14', 'jan', T('keys') - .1, T('keys') + .3, 0, 1, 'linear'); go('s14', 'abel', T('greg') - .15, T('greg') + .25, 0, 1, 'linear'); go('s14', 'ceo', T('abel') - .05, T('abel') + .3, 0, 1, 'linear');
  X.beat(0, ['s14'], 'the timeline; Greg Abel on JAN 2026: GREG ABEL · CEO');
  // and walked away: his cut-out on SEP 2026 steps aside
  go('s14', 'sep', T('handed') - .2, T('handed') + .15, 0, 1, 'linear'); go('s14', 'buff', T('handed') - .15, T('handed') + .2, 0, 1, 'linear'); go('s14', 'aside', T('walked') + .05, T('away') + .6, 0, 1, 'linear');   // (he stands on SEP 2026 from "handed" and steps aside on "walked away": three seconds on screen)
  X.beat(T('and'), ['s14'], 'Buffett\'s cut-out steps aside');
  // nearly 400,000 people: a crowd fills the navy; the Omaha head office: a tower lands among them, 25 windows light
  const n0 = T('nearly') - .3;
  go('s14', 'navy', n0, n0 + .5, 0, 1, 'linear');
  k('s14', 'fill', 0, 0); k('s14', 'fill', n0 + .4, 0); k('s14', 'fill', T('nearly') + .2, .35, 'linear'); k('s14', 'fill', T('thousand') + .45, 1, 'eout');
  go('s14', 'total', T('four') - .1, T('four') + .3, 0, 1, 'linear');
  go('s14', 'dive', T('omaha') - .1, T('headquarters') + .3, 0, 1, 'eio');   // (the crowd steps back and dims; the tower lands)
  go('s14', 'amber', T('headquarters') + .2, T('twenty-five') + .55, 0, 1, 'linear'); go('s14', 'head', T('twenty-five') - .1, T('twenty-five') + .3, 0, 1, 'linear');   // (its windows light, a person in each, to 25)
  X.beat(n0, ['s14'], '392,400 people, a crowd; the head office, a tower: 25 windows lit, a person in each');
  // the trains: a BNSF train, full screen; the insurers, the candy shops: each from its own town, still running
  const r0 = T('trains') - .08, r1 = T('the', 2) - .08;
  // (no train flash: it was 0.6 s; the page lands, the train on it)
  go('s14', 'paper2', r0 - .1, r0 + .4, 0, 1, 'linear'); go('s14', 'rail', r0 + .05, r0 + .45, 0, 1, 'linear'); go('s14', 'c1', r0 + .25, r0 + .6, 0, 1, 'linear');
  go('s14', 'ins', r1 + .02, r1 + .3, 0, 1, 'linear'); go('s14', 'c2', r1 + .2, r1 + .5, 0, 1, 'linear');
  go('s14', 'candy', T('candy') - .1, T('candy') + .25, 0, 1, 'linear'); go('s14', 'c3', T('shops') - .1, T('shops') + .25, 0, 1, 'linear');
  go('s14', 'hq', T('none') - .05, T('none') + .35, 0, 1, 'linear');
  const f0 = T('needed') - .1; go('s14', 'floatIn', f0, f0 + .45, 0, 1, 'linear'); k('s14', 'run', 0, 0); k('s14', 'run', f0, 0); k('s14', 'run', L, L - f0, 'linear');
  const e0 = T('him') - .1; go('s14', 'earn', e0, e0 + .3, 0, 1, 'linear'); k('s14', 'earnRun', 0, 0); k('s14', 'earnRun', e0, 0); k('s14', 'earnRun', L, L - e0, 'linear');
  X.beat(r0, ['s14'], 'the trains: the railroad on its own page'); X.beat(r1, ['s14'], 'the railroad, the insurers, See\'s: each from its own town, running');
  // the camera
  k('camera', 'view', 0, [800, 552, 1.08]); k('camera', 'view', T('keys'), [795, 550, 1.08], 'linear'); k('camera', 'view', T('greg') + .2, [770, 440, 1.05], 'eio');
  k('camera', 'view', T('and') - .1, [775, 442, 1.05], 'linear'); k('camera', 'view', T('walked') + .2, [880, 445, 1.04], 'eio'); k('camera', 'view', n0, [870, 440, 1.06], 'linear'); k('camera', 'view', n0 + .5, [780, 450, 1.0], 'eio');
  k('camera', 'view', T('omaha') - .1, [770, 452, 1.02], 'linear'); k('camera', 'view', T('headquarters') + .6, [990, 482, 1.08], 'eio'); k('camera', 'view', r0 - .1, [885, 451, 1.02], 'linear');
  k('camera', 'view', r0 + .6, [800, 454, 1.0], 'eio'); k('camera', 'view', r1 + .3, [800, 456, 1.0], 'linear'); k('camera', 'view', L, [800, 456, 1.04], 'linear');
  return { key: 'the-keys@collage', graph: X.done('Buffett recut SC 20 (scripts/buffett2/takes/20-the-keys.mjs).') };
}
