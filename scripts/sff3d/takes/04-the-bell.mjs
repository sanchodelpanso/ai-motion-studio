// v4 SC 04 · the-bell (references 4a–4d): the coin's twenty flips a day on vellum over the Dow's bars, the independent
// pushes, the cobalt bell with μ and σ, then the bell as a wash with its odds.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'the-bell', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk; drifts towards the right tail at the end.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'decade', type: 'decade', about: 'The Dow\'s bars from SC 03, on their axis.', means: 'the market\'s ten years', at: { x: 800, y: 450 } });
  X.node({ id: 'coinday', type: 'coinday', about: 'A pane of glass over the Dow\'s bars, marked in felt pen: the two bars of one flip a day (tails red, heads blue), then the coin\'s ten years of twenty flips a day, each drawn as a marker coin, the same shape as the bars under it.', means: 'a coin makes almost the same shape', at: { x: 800, y: 450 } });
  X.node({ id: 'pushes', type: 'pushes', about: 'INDEPENDENT PUSHES: small stone arrows, left and right, gathered round zero on an axis, each turning on its own clock; a bell\'s outline where they add up.', means: 'many small independent pushes pile into a bell', at: { x: 800, y: 450 } });
  X.node({ id: 'bell', type: 'bell', about: 'The cobalt bell over the bars: μ +0.04%, the width arrow, a small drawing of how sigma is made (gaps, squares, root), σ 0.92%; then the bell as a cobalt wash with the tags 1σ · 2 IN 3 DAYS and 3σ · 1 IN 370 DAYS.', means: 'the bell is two numbers, and sigma hands out exact odds', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 03's end: the bars with their average
  for (const [ch, v] of [['in', 1], ['grid', 0], ['line', 1], ['ticks', 1], ['stack', 1], ['slab', 1], ['axis', 1], ['title', 1], ['avg', 1], ['tag', 1], ['tripled', 1], ['grow', 1]]) k('decade', ch, 0, v); go('decade', 'grow', .1, .7, 1, 0);
  go('decade', 'tag', .1, .7, 1, 0); go('decade', 'tripled', .1, .7, 1, 0); go('decade', 'avg', .6, 1.3, 1, 0);
  k('light', 'k', 0, 1);
  // 4a · the coin through the same setup
  const run = T('run'), two = T('two', 0, 'p0401'), twenty = T('twenty', 0, 'p0401'), up = E('up', 1, 'p0401'), drop = T('drop'), same = T('same', 1, 'p0402'), shape = E('shape');
  go('coinday', 'vel', run - .2, run + .9, 0, 1, 'linear'); go('decade', 'title', run - .2, run + .4, 1, 0);
  // one flip a day: seven days fall one by one onto two piles, then ten years of them at once: two bars
  k('coinday', 'flip', 0, 0); k('coinday', 'flip', run + 1.0, 0); k('coinday', 'flip', two + .1, 7, 'linear'); go('coinday', 'two', two + .1, two + 1.0, 0, 1, 'eio');
  // twenty small flips a day: the row is drawn coin after coin, its total is marked as a box; six days one by one, then all ten years
  go('coinday', 'twoOut', twenty - .5, twenty + .1, 0, 1); go('coinday', 'head', twenty - .2, twenty + .4, 0, 1); go('coinday', 'many', twenty, twenty + .3, 0, 1, 'linear');
  k('coinday', 'days', 0, 0); k('coinday', 'days', twenty + .3, 0); k('coinday', 'days', drop - .1, 6, 'linear');
  k('coinday', 'bars', 0, 0); k('coinday', 'bars', drop, 0); k('coinday', 'bars', same - .3, 1, 'eio');
  go('coinday', 'clear', same - .2, shape, 0, 1);
  X.beat(run - .3, ['coinday'], 'a coin of twenty small flips a day makes almost the same shape as the Dow');
  // 4b · why: many small independent pushes
  const when = T('whenever'), sum = T('sum'), nudg = T('nudging', 0, 'p0403'), pile = T('pile'), cond = T('condition'), indep = T('independent'), did = E('did');
  go('coinday', 'at.y', when - .8, when + .1, 450, -400, 'ein'); go('coinday', 'in', when + .1, when + .2, 1, 0); go('decade', 'in', when - .6, when + .1, 1, 0);
 
  k('pushes', 'in', 0, 0); go('pushes', 'in', when - .1, when + .4, 0, 1); go('pushes', 'n', when + .2, nudg + .8, 0, 1, 'linear');
  go('pushes', 'bell', pile - .2, pile + 1.3, 0, 1, 'linear'); go('pushes', 'head', cond - .4, cond + .3, 0, 1); k('pushes', 'coins', 0, 0); k('pushes', 'coins', T('flip', 0, 'p0404') - .8, 0); k('pushes', 'coins', T('flip', 0, 'p0404') + .1, 1, 'linear'); k('pushes', 'coins', T('idea') - .1, 1); k('pushes', 'coins', did + .2, 2, 'linear'); go('pushes', 'under', indep, indep + .7, 0, 1);
  X.beat(when - .3, ['pushes'], 'sums of many small pushes pile into a bell, if the pushes are independent');
  // 4c · the bell is two numbers
  const once = T('once', 0, 'p0408'), acc = T('accept'), bellw = T('bell', 0, 'p0405'), numbers = T('numbers'), center = T('center'), wide = T('wide');
  go('pushes', 'in', acc - .3, acc + .5, 1, 0); go('decade', 'in', acc + .1, acc + .9, 0, 1);
  const descr = T('describing'); go('bell', 'curve', descr - .3, bellw + 1.3, 0, 1, 'eio'); k('bell', 'handles', 0, 0); k('bell', 'handles', numbers - .7, 0); k('bell', 'handles', numbers + .1, 1, 'linear'); k('bell', 'handles', numbers + .9, 2, 'linear'); k('bell', 'handles', wide + .3, 2); k('bell', 'handles', wide + .9, 3, 'linear'); go('desk', 'grid', acc + .2, acc + 1.2, 0, .8); go('desk', 'grid', once - .6, once + .4, .8, 0); go('bell', 'mu', center - .2, center + .9, 0, 1, 'linear'); go('bell', 'wide', wide - .2, wide + .7, 0, 1, 'linear');
  go('decade', 'title', acc + .3, acc + .9, 0, 1);
  X.beat(acc, ['bell', 'decade'], 'a bell is two numbers: its centre and its width');
  // sigma: gaps, squared, then the root
  const far = T('far'), sqw = T('squares'), root = T('root'), s092 = T('092'), typ = T('typical');
  go('bell', 'gaps', far - .4, far + 1.4, 0, 1, 'linear'); go('bell', 'sq', sqw - .1, sqw + 2.6, 0, 1, 'linear'); go('bell', 'root', root - .5, root + .7, 0, 1, 'linear');
  go('bell', 'gone', E('percentages') + .5, E('percentages') + 1.2, 0, 1); go('bell', 'sig', s092 - .3, s092 + .9, 0, 1, 'linear');
  k('camera', 'view', 0, [800, 448, 1.015]); k('camera', 'view', 1.0, [800, 450, 1], 'eio'); k('camera', 'view', run + 1.6, [800, 474, .99, 74, 3], 'eio'); k('camera', 'view', twenty - .5, [800, 472, 1.0, 76, 2], 'linear'); k('camera', 'view', twenty + .9, [800, 450, .985, 80, 0], 'eio'); k('camera', 'view', drop, [800, 452, .99, 80, 0], 'linear'); k('camera', 'view', same + .2, [800, 450, 1], 'eio'); k('camera', 'view', far - .6, [800, 450, 1]); k('camera', 'view', far + 1.2, [1090, 397, 1.18], 'eio'); k('camera', 'view', E('percentages') + .3, [1090, 397, 1.18]); k('camera', 'view', E('percentages') + 1.5, [800, 450, 1], 'eio');
  // (the LAST FLIP card rises at the foot: the camera leans down with it, so its coins stay clear of the frame's edge)
  { const fl = T('flip', 0, 'p0404'); k('camera', 'view', fl - .8, [800, 450, 1]); k('camera', 'view', fl + .4, [800, 468, 1], 'eio'); k('camera', 'view', acc - .3, [800, 471, 1], 'linear'); k('camera', 'view', acc + .6, [800, 450, 1], 'eio'); }
  go('bell', 'sw', T('spread', 0, 'p0406') - .2, T('spread', 0, 'p0406') + .6, 0, 1); go('bell', 'sname', T('sigma', 0, 'p0406') - .1, T('sigma', 0, 'p0406') + .5, 0, 1, 'linear'); go('bell', 'swOut', far - .9, far - .3, 0, 1);
  go('bell', 'heavy', T('heavier') - .4, T('heavier') + .4, 0, 1, 'linear'); go('bell', 'val', T('percentages') - .5, T('percentages') + .2, 0, 1);
  k('bell', 'typ', 0, 0); k('bell', 'typ', typ - .3, 0); k('bell', 'typ', T('little') + .9, 1, 'linear'); k('bell', 'typ', T('up', 0, 'p0407') - .1, 1); k('bell', 'typ', T('down', 0, 'p0407') + .7, 2, 'linear'); k('bell', 'typ', T('here\'s') + .1, 2); k('bell', 'typ', T('here\'s') + .6, 3, 'linear');
  X.beat(far - .5, ['bell'], 'sigma: the gaps from the centre, squared, averaged, and the root: 0.92%');
  // 4d · the odds
  const here = T('here\'s'), odds = T('odds'), one = T('one', 0, 'p0409'), b2 = T('beyond', 0, 'p0409'), beyond = T('beyond', 1, 'p0409'), past = T('past');
  go('bell', 'mu', here - .2, here + .5, 1, 0); go('bell', 'sig', here - .1, here + .6, 1, 0); go('bell', 'wide', here - .2, here + .5, 1, 0);
  go('bell', 'axis', once - .6, once, 0, 1); go('decade', 'in', once - .5, once + .1, 1, 0);
  go('bell', 'wash', once + .2, odds + .6, 0, 1, 'linear');
  go('bell', 'sax', once + .5, odds + .9, 0, 1, 'linear'); k('bell', 'band', 0, 0); k('bell', 'band', one - .2, 0); k('bell', 'band', one + .9, 1, 'linear'); go('bell', 't1', one + .3, one + .9, 0, 1); go('bell', 't1', past, past + .6, 1, 0);
  go('bell', 'band2', b2 - .1, b2 + .7, 0, 1); go('bell', 't2', b2 + .3, b2 + 1.1, 0, 1, 'linear');
  go('bell', 't3', beyond + .3, beyond + 1.3, 0, 1, 'linear');
  X.beat(once - .4, ['bell'], 'sigma hands out exact odds: 2 days in 3 within one sigma, 1 day in 370 beyond three');
  k('bell', 'odd', 0, 0); k('bell', 'odd', T('two', 0, 'p0409') - .2, 0); k('bell', 'odd', T('three', 0, 'p0409') + .4, 1, 'linear'); k('bell', 'odd', T('one', 1, 'p0409') - .1, 1); k('bell', 'odd', T('twenty', 0, 'p0409') + .9, 2, 'linear'); k('bell', 'odd', T('up', 0, 'p0409') - .1, 2); k('bell', 'odd', T('year', 0, 'p0409') + .6, 3, 'linear');
  // never still while the odds are handed out: a slow push in, then out to the whole curve
  k('camera', 'view', once - .3, [800, 450, 1]); k('camera', 'view', beyond - .3, [800, 478, 1.07], 'linear'); k('camera', 'view', past - .3, [800, 450, 1], 'eio'); k('camera', 'view', past + .9, [1230, 660, 1.75, 46, 8], 'eio'); k('camera', 'view', L, [1400, 690, 1.85, 40, 8], 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 470, 940);
  X.light(run - .2, 800, 470, 900); X.light(twenty - .3, 800, 300, 820); X.light(drop - .2, 800, 480, 960);
  X.light(when - .6, 800, 480, 960); X.light(cond + 1.6, 800, 300, 900);
  X.light(acc - .3, 800, 460, 960); X.light(center - .4, 820, 300, 600); X.light(wide - .4, 800, 520, 720, 1.0); X.light(far - .5, 1300, 420, 720); X.light(s092 - .8, 960, 460, 900);
  X.light(once - .5, 800, 500, 920); X.light(one - .4, 806, 540, 560); X.light(b2 - .3, 960, 500, 860); X.light(beyond - .2, 800, 560, 1080);
  return { key: `the-bell@${style || 'desk'}`, graph: X.done('v4 SC 04 staged by hand after the creator\'s reference sheet 4 (scripts/sff3d/takes/04-the-bell.mjs).') };
}
