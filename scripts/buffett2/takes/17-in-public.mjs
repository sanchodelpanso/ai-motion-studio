// SC 17 · in-public (Act 4, why nobody copied him): his letter to the shareholders, the float line highlighted; the
// letters stack up, one a year, 1967 … 2025; the trading floor; then his own voice, PBS 1985, walking in Omaha, full
// screen, the floor cut in under his first sentence; his last line on the slip as he says it.
import { take } from '../../sff3d/kit.mjs';
import { reel, CLIP_AT, SAID, words, LEAD, pauseAt } from '../kit2.mjs';
export const BOARD = 'buffett-legal-loophole';

export function build(style = 'collage') {
  const X = take(BOARD, 'in-public', style), { T, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Close on the letter; back as they stack; still on the footage.', at: { x: 0, y: 0 }, params: { view: [800, 470, 1.08] } });
  X.node({ id: 'v2', type: 'v2', about: 'His letters, one a year.', at: { x: 800, y: 450 } });
  X.node({ id: 's11', type: 's11', about: 'PBS, 1985: Buffett in Omaha, his own voice (scripts/buffett2/parts/s11.js).', at: { x: 800, y: 450 } });
  X.node({ id: 'reel', type: 'reel', about: 'The trading floor.', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'Even light over the desk (no sun band).', at: { x: 800, y: 450 } });
  // the strangest part: his letter lands; he didn't hide it: the float line highlighted
  go('v2', 'lt', 0, .35, 0, 1, 'linear'); go('v2', 'lhi', T('loophole') - .1, T('loophole') + .5, 0, 1, 'linear');
  X.beat(0, ['v2'], 'his letter, 1967; the float line highlighted');
  // in public letters, every single year: they stack up, 1967 … 2025
  k('v2', 'lt', T('public') - .2, 1); k('v2', 'lt', T('single') - .2, 59, 'ein');
  X.beat(T('public'), ['v2'], 'a letter a year, 1967 … 2025');
  // so why didn't Wall Street copy him? the floor
  const C = pauseAt(X, 'p1702') + LEAD, at = CLIP_AT['ft-1985-omaha'], f0 = T('year') - .2, c0 = C - .3;   // (the floor three seconds; him, the floor again, him: each three or more)
  const r = reel(X); r.shot(f0, c0, 16, 2.7, { z0: .2, z1: .55, tag: true });   // (from 2.7 s: the film's own cut at 2.55 s split the shot in two under three seconds)
  // his own voice, 1985, Omaha: full screen; the floor cut in under "Unlike Wall Street … fifty people whispering"
  r.shot(C + 2.7, C + 5.8, 16, 13.4, { z0: .3, z1: .6 }); r.done();
  k('s11', 'clip', 0, 0); k('s11', 'clip', c0 - .001, 0); k('s11', 'clip', c0, 1);
  go('s11', 'play', c0, L, at - .3, at + (L - C), 'linear'); go('s11', 'push', c0, L, 0, 1, 'linear'); go('s11', 'tag', c0 + .2, c0 + .55, 0, 1, 'linear');
  // (his words are heard, never subtitled)
  X.beat(f0, ['reel'], 'Wall Street: the floor'); X.beat(c0, ['s11'], 'PBS, 1985: Buffett in Omaha, his own voice; "facts, not stimulation"');
  // the camera
  k('camera', 'view', 0, [800, 440, .96]); k('camera', 'view', T('loophole') + .3, [760, 440, 1.0], 'eio'); k('camera', 'view', T('public') - .2, [770, 440, 1.0], 'linear');
  k('camera', 'view', f0 - .01, [850, 432, .955], 'eio'); k('camera', 'view', f0, [800, 450, 1]);   /* (the pull back ends at the cut: the footage always fills the frame) */ k('camera', 'view', L, [800, 450, 1]);
  return { key: 'in-public@collage', graph: X.done('Buffett recut SC 17 (scripts/buffett2/takes/17-in-public.mjs).') };
}
