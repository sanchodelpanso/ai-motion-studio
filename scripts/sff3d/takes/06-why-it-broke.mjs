// v4 SC 06 · why-it-broke (references 6a–6d): back on the sunlit page, the bars against the bell (fat tails), the
// independent pushes against the herd, the storms of the Dow's own sigma, and the nine drops since.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'why-it-broke', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Travels back right along the ruler to the bars as the page lights again; then straight down.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'Obsidian, back to the desk\'s paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'edges', type: 'edges', about: 'SC 05\'s ruler, spike and waits on obsidian, left behind.', at: { x: 800, y: 450 } });
  X.node({ id: 'fat', type: 'fat', about: 'The bars and the cobalt bell: a crimson wash where the middle bars stand over the curve, crimson on both tails with the days out there, FAT TAILS.', means: 'the histogram warned us: a taller middle and fatter edges than the bell', at: { x: 800, y: 450 } });
  X.node({ id: 'herding', type: 'herding', about: 'Two boxes of card arrows: INDEPENDENT, stone arrows pointing every way; HERDING, the arrows turning down and crimson one after its neighbour; at the right the candlestick chart of the day they watch, −5% before lunch and then on down.', means: 'people sell because others sell: the pushes line up', at: { x: 800, y: 450 } });
  X.node({ id: 'storms', type: 'storms', about: 'The Dow\'s own sigma over a rolling sixty days, between 0.5% CALM and 1.7% STORM, the storms washed crimson.', means: 'wild days cluster', at: { x: 800, y: 450 } });
  X.node({ id: 'drops', type: 'drops', about: 'A line from 1987 to TODAY with nine crimson spikes hanging from it, each a fall of 7% or more, all crossing the dashed line of the bell\'s seven sigma; 9 DROPS OF −7% OR MORE.', means: 'it was not a one-time glitch', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });

  // SC 05's end, left behind: back along the ruler as the page lights
  for (const [ch, v] of [['in', 1], ['dark', 1], ['ruler', 1], ['spike', 1], ['lab', 1], ['w7', 1], ['w20', 1], ['wu', 1], ['dim', 1], ['dots', 3], ['tall', 7], ['axis', 0], ['d7', 1], ['d20', 1], ['du', 1], ['seg', 2]]) k('edges', ch, 0, v);
  const look = T('look');
  k('camera', 'view', 0, [-1982, 556, 1.02]); k('camera', 'view', .2, [-1982, 556, 1.02]); k('camera', 'view', 2.6, [800, 450, 1], 'eio');
  k('desk', 'gx', 0, 2970); k('desk', 'gx', .2, 2970); k('desk', 'gx', 2.6, 0, 'eio');
  go('edges', 'in', 1.0, 1.9, 1, 0); go('desk', 'dark', 1.5, 2.3, 1, 0); k('light', 'k', 0, 0); go('light', 'k', 1.6, 2.6, 0, 1);
  k('fat', 'in', 0, 0); go('fat', 'in', 2.15, 2.8, 0, 1);   // (only once the black sheet has slid off: comment 79)
  // the page is never still while the histogram is recalled: its bars rise from the middle outwards, the curve is drawn over them again
  k('fat', 'grow', 0, 0); go('fat', 'grow', 2.3, 5.2, 0, 1, 'linear'); k('fat', 'curve', 0, 0); go('fat', 'curve', 4.6, look + 2.2, 0, 1, 'linear');
  X.beat(0, ['fat'], 'back to the ten-year histogram, before Black Monday');
  // 6a · the middle, the edges, fat tails
  const mid = T('middle'), taller = T('taller'), edg = T('edges'), stick = T('stick'), fat = T('fat');
  k('camera', 'view', mid - .3, [800, 442, 1.07], 'linear'); k('camera', 'view', taller, [800, 330, 1.5], 'eio'); k('camera', 'view', edg - .7, [800, 330, 1.5]); k('camera', 'view', edg + .6, [800, 462, .9], 'eio');   // (a step back, so both tails and their slips lie inside the frame)
  go('fat', 'mid', taller - .2, taller + 1.2, 0, 1, 'linear'); go('fat', 'tails', stick - .3, stick + 1.2, 0, 1, 'linear'); k('fat', 'lab', 0, 0); k('fat', 'lab', T('violent') - .1, 0); k('fat', 'lab', T('violent') + .5, .5, 'linear'); k('fat', 'lab', fat - .2, .5); k('fat', 'lab', fat + .3, 1, 'linear');
  go('fat', 'extra', T('more', 0, 'p0602') - .2, T('days', 0, 'p0602') + .4, 0, 1, 'linear'); k('fat', 'xout', 0, 0); go('fat', 'xout', edg - .6, edg, 0, 1); k('fat', 'check', 0, 0); k('fat', 'check', T('math', 0, 'p0603') - .1, 0); k('fat', 'check', T('arithmetic') - .3, 2, 'linear');
  X.beat(mid - .3, ['fat'], 'taller in the middle, higher at the edges: fat tails');
  // 6b · independence, and what people do
  const broke = T('broke'), indep = T('independence'), people = T('people'), watch = T('watching'), sell = T('sell'), line = T('line'), dir = E('direction');
  go('fat', 'at.x', broke - 1.3, broke - .2, 800, -1100, 'eio'); go('fat', 'in', broke - .2, broke - .1, 1, 0);
  k('herding', 'in', 0, 0); go('herding', 'in', broke - .9, broke - .3, 0, 1);
  go('herding', 'top', broke - .5, broke + 1.0, 0, 1, 'linear'); go('herding', 'lab1', indep - .2, indep + .4, 0, 1);
  // people watch the market: the day falls 5% before lunch; one after another they sell too, and it goes on falling
  const lunch = T('lunch'), heading = T('heading'), instead = T('instead');
  go('herding', 'bot', people - .4, people + .9, 0, 1, 'linear'); go('herding', 'chart', people - .2, people + .9, 0, 1, 'linear');
  k('herding', 'day', 0, 0); k('herding', 'day', watch - .2, 0); k('herding', 'day', lunch + .3, 10, 'linear'); k('herding', 'day', heading - .2, 10.6, 'linear'); k('herding', 'day', sell, 15, 'linear'); k('herding', 'day', dir + .3, 26, 'ein');
  go('herding', 'five', lunch - .6, lunch + .4, 0, 1); go('herding', 'turn', heading - .3, line + .2, 0, 1, 'linear');
  go('herding', 'lab2', line - .2, line + .4, 0, 1); go('herding', 'surge', line + .3, dir + .4, 0, 1, 'linear');
  // the first box alone, close; then back for the whole: the boxes at the left, the day at the right
  k('camera', 'view', broke - 1.3, [800, 462, .9]); k('camera', 'view', broke - .1, [460, 246, 1.62], 'eio'); k('camera', 'view', people - 1.0, [460, 240, 1.68], 'linear'); k('camera', 'view', people + .3, [804, 446, 1], 'eio');
  X.beat(broke - .9, ['herding'], 'the assumption that broke: independent pushes; people herd');
  // 6c · wild days cluster
  const wild = T('wild'), across = T('across'), half = T('half', 0, 'p0606'), s17 = T('17'), storms = T('storms');
  go('herding', 'at.x', wild - .6, wild + .5, 800, -1300, 'eio'); go('herding', 'in', wild + .5, wild + .6, 1, 0);
  k('storms', 'in', 0, 0); go('storms', 'in', wild, wild + .6, 0, 1);
  go('storms', 'line', wild + .3, half - .4, 0, 1, 'linear'); go('storms', 'calm', half - .2, half + .7, 0, 1, 'linear'); go('storms', 'storm', s17 - .2, s17 + .7, 0, 1, 'linear'); go('storms', 'wash', storms - .4, storms + .7, 0, 1, 'linear');
  X.beat(wild - .3, ['storms'], 'the Dow\'s own sigma swung from 0.5% to 1.7%: wild days cluster');
  // 6d · nine drops since
  const wasnt = T('wasn\'t'), s7 = T('seven-sigma'), since = T('since'), nine = T('nine');
  go('storms', 'at.x', wasnt - .6, wasnt + .5, 800, -1300, 'eio'); go('storms', 'in', wasnt + .5, wasnt + .6, 1, 0);
  k('drops', 'in', 0, 0); go('drops', 'in', wasnt, wasnt + .6, 0, 1);
  go('drops', 'line', wasnt - .1, wasnt + 1.2, 0, 1, 'eio'); const glitch = T('glitch'); go('drops', 'bm', glitch - .2, glitch + 1.2, 0, 1, 'linear'); go('drops', 'level', s7 - .2, s7 + 1.6, 0, 1, 'linear');
  const rem = T('remember'); go('drops', 'bellv', rem - .2, T('curve', 0, 'p0607') + .4, 0, 1, 'linear'); go('drops', 'bellv', T('7', 0, 'p0607') - .4, T('7', 0, 'p0607') + .2, 1, 0); go('drops', 'l7', T('7', 0, 'p0607') - .2, T('bigger') + .2, 0, 1, 'linear');
  k('drops', 'drops', 0, 0); k('drops', 'drops', since - .1, 0); k('drops', 'drops', nine + .2, 9, 'linear'); go('drops', 'text', nine - .2, nine + .5, 0, 1);
  X.beat(wasnt, ['drops'], 'nine falls of 7% or more since Black Monday, each past the bell\'s seven sigma');
  k('camera', 'view', wasnt, [800, 450, 1]); k('camera', 'view', L, [800, 452, 1.02], 'linear');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 480, 960);
  X.light(taller - .6, 800, 260, 600); X.light(edg - .6, 800, 620, 1080); X.light(broke - 1.2, 460, 240, 720); X.light(people - .7, 800, 450, 1000, 1.2); X.light(watch - .2, 1234, 420, 640, 1.0); X.light(heading - .2, 800, 520, 1040, 1.2); X.light(wild - .5, 800, 450, 1000); X.light(wasnt - .5, 800, 420, 1000); X.light(nine - .4, 800, 600, 1000);
  return { key: `why-it-broke@${style || 'desk'}`, graph: X.done('v4 SC 06 staged by hand after the creator\'s reference sheet 6 (scripts/sff3d/takes/06-why-it-broke.mjs).') };
}
