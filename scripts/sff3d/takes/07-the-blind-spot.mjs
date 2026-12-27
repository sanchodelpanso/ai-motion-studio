// v4 SC 07 · the-blind-spot (references 7a–7d): the fact sheet again with the notes in the hand, ordinary days against
// extreme crashes, a coin against October 1987, and the bridge to episode 2.
import { take } from '../kit.mjs';
export const BOARD = 'sff-1-is-the-stock-market-random-v4';

export function build(style = '') {
  const X = take(BOARD, 'the-blind-spot', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down on the desk.', at: { x: 0, y: 0 }, params: { view: [800, 450, 1] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', space: 'screen', at: { x: 800, y: 450 } });
  X.node({ id: 'drops', type: 'drops', about: 'SC 06\'s nine drops, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'teaser', type: 'teaser', about: 'On ruled paper: ordinary swings drifting lower, then a stone block up +50% and a crimson block down −50%, ending in the hatched gap −25%; EPISODE 2.', means: 'even without a crash, the swings themselves cost: next episode', at: { x: 800, y: 450 } });
  X.node({ id: 'signoff', type: 'signoff', about: 'Thanks for watching! in the hand; a button of cut red paper, Subscribe, pressed to Subscribed; the bell curve becomes a bell that rings; at the lower right the Dow\'s line, and its fall.', means: 'the end', at: { x: 800, y: 450 } });
  X.node({ id: 'limits', type: 'limits', about: 'Two sheets: a stone bell braced ORDINARY DAYS in cobalt; a crimson question mark braced EXTREME CRASHES.', means: 'volatility is a ruler for ordinary days, and says nothing of the worst', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund', about: 'The opening\'s fact sheet: the loop round 15.8%, then ≈ 1.0% a day in the hand, and (ASSUMES BELL) in crimson.', means: 'how to read the number', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one window light, same angle all video; its place and size follow the words.', at: { x: 800, y: 450 } });
  X.node({ id: 'split', type: 'split', about: 'On obsidian, the frame in two: the nickel coin large in the dark, lit along its rim; Monday\'s fall lit crimson down to a ring.', means: 'a coin has no October 1987 inside it', at: { x: 800, y: 450 } });

  // SC 06's end leaves; the fact sheet returns
  for (const [ch, v] of [['in', 1], ['line', 1], ['level', 1], ['bm', 1], ['drops', 9], ['text', 1], ['l7', 1]]) k('drops', ch, 0, v);
  go('drops', 'at.x', .1, 1.2, 800, -1300, 'eio'); go('drops', 'in', 1.2, 1.3, 1, 0);
  go('fund', 'top', T('see') - .3, T('see') + .5, 0, 1, 'linear'); k('fund', 'in', 0, 1); go('fund', 'at.x', .2, 1.4, 2500, 800, 'eio'); k('light', 'k', 0, 1);
  const vol = T('volatility'), rough = T('roughly'), div = T('divide', 0, 'p0701'), ord1 = T('ordinary', 0, 'p0701');
  go('fund', 'loop', vol - .2, vol + .8, 0, 1, 'eio'); go('fund', 'arrow', div - .3, div + .3, 0, 1); go('fund', 'div', div - .1, div + .6, 0, 1); go('fund', 'note', rough, rough + 1.5, 0, 1, 'linear'); go('fund', 'bell', rough + 1.4, rough + 2.4, 0, 1, 'linear'); go('fund', 'bell', T('never') - 1.0, T('never') - .9, 1, 0);
  k('camera', 'view', 0, [800, 452, 1.02]); k('camera', 'view', 1.2, [800, 450, 1], 'eio'); k('camera', 'view', vol - .3, [800, 450, 1]); k('camera', 'view', rough + 1.6, [822, 452, 1.05], 'eio');
  X.beat(.2, ['fund'], 'volatility 15.8% a year is about 1% a day, and assumes the bell');
  // what it measures, and what it cannot
  const its = S('p0702').t, ord = T('ordinary', 0, 'p0702'), cannot = T('cannot'), worst = T('worst'), get = T('get');
  go('fund', 'at.x', its - .2, its + .9, 800, -1300, 'eio'); go('fund', 'in', its + .9, its + 1.0, 1, 0); k('camera', 'view', its - .2, [822, 452, 1.05]); k('camera', 'view', its + .9, [800, 450, 1], 'eio');
 
  go('limits', 'left', its + .3, its + 1.2, 0, 1, 'linear'); go('limits', 'edge', its + .5, its + 1.5, 0, 1, 'linear'); go('limits', 'ord', ord - .3, ord + .5, 0, 1);
  go('limits', 'right', cannot - .1, cannot + .8, 0, 1, 'linear'); go('limits', 'q', worst - .1, worst + .4, 0, 1, 'eout'); go('limits', 'ext', get - .1, get + .7, 0, 1); go('limits', 'coin', T('quietly') - .2, T('quietly') + .6, 0, 1, 'linear'); go('limits', 'toss', T('baked') - .1, T('baked') + 1.2, 0, 1, 'linear');
  X.beat(its, ['limits'], 'a ruler for ordinary days; no word on the worst ones');
  // a coin has no October 1987 inside it: the camera comes down to the desk's level, the dark board stands before it
  const coin = T('coin', 1, 'p0703'), oct = T('october'), never = T('never'), heres = S('p0705').t;   // (re-cut of 2026-12-07: p0704 is out; the card comes in on "In the next episode")
  if (X.style === 'collage') {
    // the second style: the camera slides right along the desk onto the black sheet that lies there
    k('split', 'at.x', 0, 2440); k('split', 'in', 0, 1); go('split', 'paper', its + .5, its + 1.5, 0, 1); k('split', 'lines', 0, 0); go('split', 'lines', coin - 1.0, coin - .4, 0, 1); go('light', 'k', coin - 1.0, coin - .2, 1, 0);
    k('camera', 'view', coin - 1.2, [800, 450, 1]); k('camera', 'view', coin - .1, [2440, 450, 1], 'eio'); k('camera', 'view', never - .9, [2446, 450, 1.02], 'linear');
  } else {
    k('split', 'in', 0, 0); go('split', 'in', coin - .7, coin - .2, 0, 1); go('light', 'k', coin - .7, coin - .3, 1, 0); go('desk', 'dark', coin - .9, coin - .3, 0, 1);
    k('camera', 'view', coin - 1.1, [800, 450, 1]); k('camera', 'view', coin - .1, [800, 450, 1, 12, 0, 24, 640], 'eio'); k('camera', 'view', never - .9, [800, 450, 1.025, 12, 0, 24, 640], 'linear');
  }
  go('split', 'coin', coin - (X.style ? .05 : .3), coin + .5, 0, 1, 'linear'); go('split', 'line', oct - .2, oct + .9, 0, 1, 'ein'); go('limits', 'in', coin + (X.style ? .3 : -.2), coin + (X.style ? .4 : -.1), 1, 0);
  X.beat(coin - .7, ['split'], 'a coin, and October 1987');
  // so never read it alone: back above the fact sheet, the worst drop looped, the slip of calm and storm
  const worst2 = T('worst', 0, 'p0706'), hist = T('history'), calm = T('calm');
  if (X.style === 'collage') { go('split', 'lines', never - 1.0, never - .6, 1, 0); go('split', 'paper', never - .7, never + .5, 1, 0); go('split', 'in', never + .5, never + .6, 1, 0); go('light', 'k', never - .6, never + .1, 0, 1); }
  else { go('split', 'in', never - .7, never, 1, 0); go('desk', 'dark', never - .7, never, 1, 0); go('light', 'k', never - .6, never + .1, 0, 1); }
  k('camera', 'view', never + .3, [838, 462, 1.01], 'eio');
  go('fund', 'in', never - .9, never - .8, 0, 1); if (X.style === 'collage') { k('fund', 'at.x', never - 1.0, -1300); k('fund', 'at.x', never - .95, 800); } else go('fund', 'at.x', never - .7, never + .3, -1300, 800, 'eio');   // (in the second style it already lies where the camera slides back to)
  go('fund', 'worst', worst2 - .3, worst2 + .7, 0, 1, 'eio'); go('fund', 'hist', hist - .3, hist + .9, 0, 1, 'linear'); go('fund', 'calm', calm - .4, calm + .3, 0, 1, 'linear'); go('fund', 'draw', calm, T('nothing') + .2, 0, 1, 'linear'); k('fund', 'clus', 0, 0); go('fund', 'clus', T('wild', 0, 'p0706') - .2, T('clusters') + .4, 0, 1, 'linear'); go('fund', 'dd', T('actually', 0, 'p0706') - .4, T('through') + .6, 0, 1, 'linear');
  X.beat(never - .5, ['fund'], 'read it with the worst drop it has lived through, and remember calm does not last');
  // the bridge to episode 2
  const f50 = T('50', 0, 'p0705'), l50 = T('50', 1, 'p0705'), doesnt = T('doesn\'t', 0, 'p0705'), hidden = T('hidden');
  k('teaser', 'in', 0, 0); k('teaser', 'in', heres - .3, 1); go('fund', 'at.x', heres - .4, heres + .6, 800, -1300, 'eio'); go('fund', 'in', heres + .6, heres + .7, 1, 0);
  go('teaser', 'base', heres + .2, heres + 1.6, 0, 1, 'linear'); go('teaser', 'swing', heres + .7, f50 + .1, 0, 1, 'linear');
  go('teaser', 'up', f50 - .3, f50 + .6, 0, 1, 'linear'); go('teaser', 'down', l50 - .3, l50 + .7, 0, 1, 'linear'); go('teaser', 'gap', doesnt, doesnt + 1.2, 0, 1, 'linear'); go('teaser', 'ep', T('episode') - .2, T('episode') + .5, 0, 1); go('teaser', 'tax', hidden - .1, T('year', 0, 'p0705') + .5, 0, 1, 'linear');
  X.beat(heres, ['teaser'], 'next: why +50% then −50% leaves you at −25%');
  k('camera', 'view', heres - .4, [838, 462, 1.01]); k('camera', 'view', heres + .6, [800, 450, 1], 'eio');
  // the end: the card draws back to the upper right; thanks in the hand, the button pressed on its word, the bell; at the
  // lower right the Dow's line, and its fall. YouTube's end screen (at least 5 s; 3 s of them silent) goes over the card and the line
  const last = E('year', 0, 'p0705'), thx = T('thanks', 0, 'p0708'), and = T('and', 0, 'p0708'), sub = T('subscribe', 0, 'p0708');
  go('teaser', 'out', last + .05, last + 1.0, 0, 1, 'linear');
  go('signoff', 'line', last + .9, L - 1.15, 0, 1, 'linear'); go('signoff', 'fall', L - 1.1, L - .55, 0, 1, 'linear'); go('signoff', 'thanks', thx - .02, E('watching', 0, 'p0708') + .15, 0, 1, 'linear');
  go('signoff', 'button', and - .15, and + .6, 0, 1, 'linear'); go('signoff', 'press', sub + .05, sub + .95, 0, 1, 'linear');
  go('signoff', 'bell', sub + .5, sub + 1.4, 0, 1, 'linear'); go('signoff', 'ring', sub + 1.45, L, 0, 1, 'linear');
  k('camera', 'view', last + .2, [800, 450, 1]); k('camera', 'view', L, [800, 450, 1.012], 'linear');
  X.beat(thx, ['signoff'], 'thanks for watching'); X.beat(sub, ['signoff'], 'subscribe');
  // the window light: where it lies and how wide, following the words
  X.lightFrom(800, 600, 1000);
  X.light(.3, 700, 440, 980); X.light(vol - .4, 980, 385, 560); X.light(rough - .5, 1260, 430, 640, 1.0); X.light(its - .2, 420, 450, 780); X.light(cannot - .3, 1112, 450, 780);
  X.light(never - .7, 720, 480, 1000); X.light(worst2 - .5, 1120, 740, 600); X.light(calm - .6, 290, 700, 620); X.light(heres - .4, 800, 480, 960); X.light(f50 - .4, 520, 450, 620, 1.0); X.light(l50 - .5, 1080, 520, 620, 1.0); X.light(doesnt - .3, 900, 560, 760, 1.0); X.light(hidden - .3, 820, 480, 1000, 1.2); X.light(thx - .5, 800, 460, 1180, 1.2);
  return { key: `the-blind-spot@${style || 'desk'}`, graph: X.done('v4 SC 07 staged by hand after the creator\'s reference sheet 7 (scripts/sff3d/takes/07-the-blind-spot.mjs).') };
}
