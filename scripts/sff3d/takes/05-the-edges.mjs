// v4 SC 05 · the-edges (references 5a–5d): the test at the tails, the counts on a slip, Friday the 16th; then obsidian,
// the sigma ruler travelled left in one move, Monday's spike at 24.6σ and the waits.
import { take } from '../kit.mjs';
import { END16 } from './04b-the-rule-of-16.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'the-edges', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down; on obsidian it travels left along the sigma ruler in one move, to Monday.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s paper, dissolving to obsidian on "Monday".', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'rule16', type: 'rule16', about: 'The Rule of 16\'s end (the rule, the square of days, the coin), leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'edges', type: 'edges', about: 'The bars and the bell stretched tall so the tails show; 3σ 4σ 5σ on both sides; the twenty days beyond three sigma as crimson balls; a slip over the middle with the counts as they are said (beyond 3σ: the bell expects about 7 days, the Dow had 20; beyond 4σ: once in 63 years, 8; beyond 5σ: once in 7,000 years, 3) and FRI 16 OCT 1987 looped; then, on obsidian, the lit sigma ruler running left past 20σ, Monday\'s crimson spike at 24.6σ, and the waits.', means: 'the bell fails at its edges, and Monday is off its ruler', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 04's end: the washed bell gives way to the bars and the curve again
  for (const [ch, v] of END16) k('rule16', ch, 0, v);
  k('edges', 'axis', 0, 0); go('edges', 'axis', .6, 1.5, 0, 1);
  go('rule16', 'at.x', .1, 1.1, 800, -1300, 'eio'); go('rule16', 'in', 1.1, 1.2, 1, 0); k('edges', 'in', 0, 1); go('edges', 'bars', .5, 1.5, 0, 1); go('edges', 'curve', .7, 1.6, 0, 1);
  k('light', 'k', 0, 1); k('edges', 'ck', 0, 0); go('edges', 'ck', .8, T('gorgeous') + 1.0, 0, 1, 'linear'); go('edges', 'n7', T('seven', 0, 'p0502') + .3, T('decade') + .6, 0, 1, 'linear');
  k('camera', 'view', 0, [800, 452, 1.02]); k('camera', 'view', 1.4, [800, 450, 1], 'eio');
  // 5a · look at the edges: the picture stretches tall, the tails rise into view
  const test = T('test'), edges = T('edges'), bold = T('boldest');
  k('edges', 'tall', 0, 1); k('edges', 'tall', test - .2, 1); k('edges', 'tall', edges + 1.3, 7, 'eio');
  go('edges', 'sig', edges + .5, bold + .6, 0, 1, 'linear'); k('edges', 'dots', 0, 0); k('edges', 'dots', bold, 0); k('edges', 'dots', bold + .9, .99, 'linear');
  // down beside the right tail, close, while the days out there are laid on the page (reference 5a); back above for the counts
  k('camera', 'view', edges + .3, [800, 450, 1]); k('camera', 'view', edges + 1.7, [1330, 690, 2.0, 34, 8], 'eio'); k('camera', 'view', T('seven', 0, 'p0502') - 1.7, [1350, 690, 2.1, 34, 4], 'linear'); k('camera', 'view', T('seven', 0, 'p0502') - .8, [800, 450, 1], 'eio');
  X.beat(test - .2, ['edges'], 'the tails, where the bell makes its boldest promises');
  // 5b · the counts
  const b3 = T('beyond', 0, 'p0502'), seven = T('seven', 0, 'p0502'), twenty = T('twenty', 0, 'p0502'), single = T('sixty-three'), eight = T('eight'), th7 = T('seven', 0, 'p0504'), three = T('three', 0, 'p0504'), fri = T('friday');
  go('edges', 'slip', seven - .9, seven - .1, 0, 1, 'linear');
  k('edges', 'rows', 0, 0);
  for (const [t, v] of [[seven, 1], [twenty, 2], [single, 3], [eight, 4], [th7, 5], [three, 6]]) { if (v !== 3 && v !== 5) k('edges', 'rows', t - .15, v - 1); k('edges', 'rows', t + .25, v, 'linear'); }
  k('edges', 'rows', T('beyond', 0, 'p0503') - .1, 2); k('edges', 'rows', T('beyond', 0, 'p0503') + .4, 2.3, 'linear'); k('edges', 'rows', single - .16, 2.3); k('edges', 'rows', T('beyond', 0, 'p0504') - .1, 4); k('edges', 'rows', T('beyond', 0, 'p0504') + .4, 4.3, 'linear'); k('edges', 'rows', th7 - .16, 4.3);
  k('edges', 'dots', twenty + .4, 1); k('edges', 'dots', eight - .1, 1); k('edges', 'dots', eight + .5, 2, 'linear'); k('edges', 'dots', three - .1, 2); k('edges', 'dots', three + .5, 3, 'linear');
  // the waits on a strip: 63 years, our ten; 7,000 years, writing, our ten
  k('edges', 'dec', 0, 0); k('edges', 'dec', single + .2, 0); k('edges', 'dec', single + 1.2, .5, 'linear'); k('edges', 'dec', T('most') - .2, .5); k('edges', 'dec', T('single') + .4, 1, 'linear'); k('edges', 'dec', T('ten', 0, 'p0503') - .4, 1); k('edges', 'dec', eight + .5, 2, 'linear');
  const thou7 = T('thousand'), wrt = T('recorded'); go('edges', 'stripOut', T('beyond', 0, 'p0504') - .3, T('beyond', 0, 'p0504') + .3, 0, 1); k('edges', 'stripOut', thou7 - .2, 1); k('edges', 'stripOut', thou7 - .15, 0); k('edges', 'wri', 0, 0); k('edges', 'wri', thou7 - .1, 0); k('edges', 'wri', thou7 + .8, 1, 'linear'); k('edges', 'wri', wrt - .5, 1); k('edges', 'wri', wrt + .6, 2, 'linear'); k('edges', 'wri', three - .2, 2); k('edges', 'wri', three + .6, 3, 'linear'); go('edges', 'stripOut', T('landed') - .2, T('landed') + .4, 0, 1); go('edges', 'last', T('third') - .2, fri + .6, 0, 1, 'linear');
  go('edges', 'fri', fri - .3, fri + 2.4, 0, 1, 'linear');
  X.beat(b3 - .4, ['edges'], 'beyond 3σ: 20 days where the bell expects 7; beyond 4σ: 8; beyond 5σ: 3, the last on Friday 16 October');
  // 5c · Monday: obsidian, and the ruler travelled left
  const next = T('next'), prices = T('prices'), close = T('close'), p226 = T('226');
  go('edges', 'slip', next - .5, next + .4, 1, 0, 'ein'); go('edges', 'fri', next - .5, next, 1, 0);
  go('edges', 'bars', next - .6, next - .1, 1, 0); go('edges', 'curve', next - .5, next, 1, 0); go('edges', 'sig', next - .6, next - .2, 1, 0);
  go('desk', 'dark', next - .1, next + .4, 0, 1); go('light', 'k', next - .1, next + .3, 1, 0); go('edges', 'dark', next - .1, next + .4, 0, 1);
  // the day itself, as it is told: down from the opening bell, steady late in the morning, then gone; −22.6% at the close
  const our = T('our', 0, 'p0508'), t24 = T('twenty-four'), monW = T('monday'), isnt = T('isn\'t', 0, 'p0508'), over = T('over', 0, 'p0508');
  go('edges', 'monA', monW - .5, monW + .2, 0, 1);
  k('edges', 'mon', 0, 0); k('edges', 'mon', prices - .1, 0); k('edges', 'mon', T('steadied') - .2, 3 / 13, 'linear'); k('edges', 'mon', T('morning') + .4, 5 / 13, 'linear'); k('edges', 'mon', T('then', 0, 'p0507') - .1, 5.4 / 13, 'linear'); k('edges', 'mon', close + .3, 1, 'linear');
  go('edges', 'monF', p226 - .3, p226 + .4, 0, 1);
  X.beat(next - .2, ['edges'], 'Monday\'s price: down from the bell, steady, then gone: −22.6%');
  // on the sigma ruler: not five; the light runs left along it, and the camera with it, to 24.6
  go('edges', 'monA', our - .5, our + .2, 1, 0); k('edges', 'ruler', 0, 0); k('edges', 'ruler', our + .05, 0); k('edges', 'ruler', our + .7, .3, 'eout'); k('edges', 'ruler', t24 - .2, 1, 'eio');
  k('edges', 'run', 0, 0); k('edges', 'run', our + .3, 0); k('edges', 'run', isnt, 4.9, 'eio'); k('edges', 'run', over - .6, 5.1, 'linear'); k('edges', 'run', t24 + .6, 24.6, 'eio');
  k('camera', 'view', our - .3, [800, 450, 1]); k('camera', 'view', isnt + .1, [300, 560, 1], 'eio'); k('camera', 'view', over - .6, [290, 560, 1], 'linear'); k('camera', 'view', t24 + .6, [-2140, 660, 1], 'eio');
  k('desk', 'gx', 0, 0); k('desk', 'gx', our - .3, 0); k('desk', 'gx', isnt + .1, 500, 'eio'); k('desk', 'gx', over - .6, 510, 'linear'); k('desk', 'gx', t24 + .6, 2940, 'eio');
  X.beat(our - .3, ['edges'], 'on the ruler: past 5σ, 10σ, 15σ, 20σ, to 24.6σ');
  // 5d · the spike, and what the model says about it
  const s7 = T('seven-sigma'), t20 = T('twenty', 0, 'p0509'), uni = T('universe'), so = T('so', 0, 'p0510');
  go('edges', 'spike', t24 + .3, t24 + .9, 0, 1, 'linear'); go('edges', 'lab', t24 + .4, t24 + 1.0, 0, 1, 'linear');
  const persp = T('perspective'); go('edges', 'w7', s7 - .2, s7 + .4, 0, 1); go('edges', 'd7', T('take', 0, 'p0509') - .2, T('billion') + .6, 0, 1, 'linear'); go('edges', 'w20', t20 - .2, t20 + .3, 0, 1); go('edges', 'd20', t20 + .4, T('number', 0, 'p0509') + .6, 0, 1, 'linear'); go('edges', 'wu', uni - .2, uni + .4, 0, 1); go('edges', 'du', T('five', 0, 'p0509') - .1, T('13') + .1, 0, 1, 'linear');
  go('edges', 'dim', so, so + .6, 0, 1); k('edges', 'seg', 0, 0); k('edges', 'seg', T('underestimate') - .5, 0); k('edges', 'seg', T('underestimate') + .6, 1, 'linear'); k('edges', 'seg', T('mathematically') - .3, 1); k('edges', 'seg', T('impossible') + 1.0, 2, 'linear');
  k('camera', 'view', Math.max(persp - .1, t24 + .9), [-2140, 660, 1]); k('camera', 'view', persp + 1.1, [-1990, 560, 1], 'eio');
  X.beat(t24 + .3, ['edges'], 'Monday 19 October 1987: −22.6%, 24.6σ; the model calls it impossible');
  k('camera', 'view', so - .2, [-1990, 560, 1]); k('camera', 'view', L, [-1982, 556, 1.02], 'linear'); k('desk', 'gx', so, 2940); k('desk', 'gx', L, 2970, 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 470, 980);
  X.light(.2, 800, 480, 960); X.light(edges + .3, 1330, 660, 640); X.light(seven - 1.0, 800, 400, 960); X.light(fri - .5, 780, 520, 700);
  return { key: `the-edges@${style || 'desk'}`, graph: X.done('v4 SC 05 staged by hand after the creator\'s reference sheet 5 (scripts/sff3d/takes/05-the-edges.mjs).') };
}
