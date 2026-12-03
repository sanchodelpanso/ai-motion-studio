// Ep 3 SC 09 · fact-sheet-beta: the fact sheet again, its fourth row read; three things to do with it, each worked beside
// the sheet and ticked on the checklist; the hook's two paths once more, falling together on the worst day; one row
// further down, the Sharpe ratio and a tossed coin; episode 4's card on the black sheet; the sign-off.
import { take } from '../../kit.mjs';
export const BOARD = 'sff-3-why-diversification-works';

export function build(style = 'collage') {
  const X = take(BOARD, 'fact-sheet-beta', style), { T, E, P: S, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Straight down: close on the fourth row, wide for the sheet and the checklist, the two paths, close on the row below, then the black sheet.', at: { x: 0, y: 0 }, params: { view: [544, 368, 1.27] } });
  X.node({ id: 'desk', type: 'desk', about: 'The desk\'s bare paper.', at: { x: 800, y: 450 } });
  X.node({ id: 'bc', type: 'betacloud', about: 'SC 08\'s squared paper, leaving.', at: { x: 800, y: 450 } });
  X.node({ id: 'fund', type: 'fund3', about: 'The fund\'s fact sheet: the fourth row tinted and looped; later the row below it, Sharpe ratio 0.54, with two strokes and a tossed coin.', means: 'beta is the row to read; the next row is the next episode', at: { x: 500, y: 450 } });
  X.node({ id: 'check', type: 'check3', about: 'Three workings beside the sheet (0.92 × −20% = −18%; a strip alone and in the mix, 71%; the root key, its slips and the small strips on the rule) and the checklist with its ticks.', means: 'three tools on one row', at: { x: 800, y: 450 } });
  X.node({ id: 'paths', type: 'paths3', about: 'The hook\'s picture: A and B at 20%, the mix at 14%; then all three fall together.', means: 'the mix is safer on every day they disagree, not on the worst one', at: { x: 800, y: 450 } });
  X.node({ id: 'teaser', type: 'teaser4', about: 'Episode 4\'s card on the black torn sheet: fifteen blue squares, one long red strip, −55%, and the question Skill or luck?', means: 'next: how many years it takes to tell skill from luck', at: { x: 800, y: 450 } });
  X.node({ id: 'signoff', type: 'signoff3', about: 'Thanks for watching, the pressed button, the ringing bell, 2008\'s seven red squares.', means: 'the end', at: { x: 800, y: 450 } });
  X.node({ id: 'light', type: 'light', about: 'The one sun band; its place and size follow the words.', at: { x: 800, y: 450 } });

  for (const [ch, v] of [['in', 1], ['split', 1], ['labO', 1], ['labS', 1], ['cancel', 1], ['keep', 1], ['pins', 1], ['measure', 1], ['name', 1], ['stage', 1], ['ask', 2], ['askOut', 1], ['days', 140], ['rule', 1], ['beta', .92], ['arc', 1], ['head', 1], ['val', 1], ['pair', 2], ['day10', 3], ['scatter', 1], ['wobble', 1], ['wave', 1], ['sum', 4]]) k('bc', ch, 0, v);
  go('bc', 'at.x', .4, 1.5, 800, -900, 'eio'); go('bc', 'in', 1.5, 1.55, 1, 0);
  // the fourth row
  const fourth = T('fourth'), row1 = T('row', 0, 'p0901'), n092 = T('092', 0, 'p0901'), three1 = T('three', 0, 'p0901');
  k('fund', 'in', 0, 1); k('fund', 'at.x', 0, 2500); go('fund', 'at.x', .4, 1.5, 2500, 500, 'eio'); k('check', 'in', 0, 1);
  go('fund', 'hl', fourth - .1, row1 + .3, 0, 1); go('fund', 'dim', fourth - .1, row1 + .4, 0, 1); go('fund', 'loopB', n092 - .15, n092 + .55, 0, 1, 'linear'); go('check', 'card', three1 - .2, three1 + .6, 0, 1, 'linear');
  X.beat(fourth, ['fund'], 'the fourth row: beta to the market, 0.92');
  // one: multiply
  const one2 = T('one', 0, 'p0902'), mult = T('multiply'), expect = T('expect', 0, 'p0902'), n092b = T('092', 0, 'p0902'), down2 = T('down', 0, 'p0902'), n20 = T('20'), around = T('around'), n18 = T('18');
  k('check', 'lines', 0, 0); k('check', 'lines', one2 - .05, 0); k('check', 'lines', one2 + .45, 1, 'linear'); go('check', 'arrow', mult - .1, mult + .8, 0, 1, 'linear'); go('check', 'slot', T('whatever', 0, 'p0902') - .1, T('does', 0, 'p0902') + .25, 0, 1, 'linear');
  k('check', 'mult', 0, 0); k('check', 'mult', expect + .2, 0); k('check', 'mult', n092b + .55, 1, 'linear'); k('check', 'mult', down2 - .1, 1); k('check', 'mult', n20 + .5, 2, 'linear'); k('check', 'mult', around - .1, 2); k('check', 'mult', n18 + .2, 3, 'linear');
  k('check', 'ticks', 0, 0); k('check', 'ticks', n18 + .2, 0); k('check', 'ticks', n18 + .6, 1, 'linear');
  X.beat(one2, ['check'], 'one: multiply: 0.92 × −20% = −18%');
  // two: alone, or in the mix
  const two3 = T('two', 0, 'p0903'), dont = T('don\'t', 0, 'p0903'), alone = T('alone'), ask2 = T('ask', 1, 'p0903'), rest = T('rest'), ignore = T('ignore'), other3 = T('other', 0, 'p0903'), keep3 = T('keep'), n71 = T('71'), swing3 = T('swing', 0, 'p0903');
  go('check', 'out1', T('before', 0, 'p0903') - .1, T('before', 0, 'p0903') + .45, 0, 1); k('check', 'lines', two3 - .05, 1); k('check', 'lines', two3 + .45, 2, 'linear');
  k('check', 'strips', 0, 0); k('check', 'strips', T('what', 0, 'p0903') - .1, 0); k('check', 'strips', T('own', 0, 'p0903') + .7, 1, 'linear'); k('check', 'lab1', 0, 0); k('check', 'lab1', T('risky', 0, 'p0903') - .1, 0); k('check', 'lab1', alone + .2, 1, 'linear'); k('check', 'strips', ask2 - .1, 1); k('check', 'strips', rest + .2, 2, 'linear');
  go('check', 'tag', ignore - .2, other3 + .3, 0, 1); go('check', 'cut', keep3 - .1, n71 + .6, 0, 1); k('check', 'ticks', swing3 + .1, 1); k('check', 'ticks', swing3 + .5, 2, 'linear');
  X.beat(two3, ['check'], 'two: not how risky alone, how it moves with the rest: at correlation 0 the mix keeps 71%');
  // three: the floor
  const three4 = T('three', 0, 'p0904'), find = T('find'), root = T('root'), corr4 = T('correlation', 0, 'p0904'), that4 = T('that', 0, 'p0904'), stays = T('stays'), however = T('however'), add4 = T('add', 0, 'p0904'), crash = T('crash'), expect4 = T('expect', 0, 'p0904'), corr4b = T('correlation', 1, 'p0904'), head = T('head'), one4 = T('one', 0, 'p0904');
  go('check', 'out2', three4 - .4, three4 + .05, 0, 1); k('check', 'lines', three4 - .05, 2); k('check', 'lines', three4 + .45, 3, 'linear'); go('check', 'key', find - .1, find + .6, 0, 1);
  k('check', 'press', 0, 0); k('check', 'press', root + .1, 0); k('check', 'press', corr4 + .1, 1, 'linear'); k('check', 'slips', 0, 0); k('check', 'slips', corr4 + .1, 0); k('check', 'slips', corr4 + .7, 1, 'linear');
  k('check', 'bars', 0, 0); k('check', 'bars', that4 - .1, 0); k('check', 'bars', stays + .3, 5, 'linear'); k('check', 'bars', however, 5); k('check', 'bars', add4 + .4, 7, 'linear');
  k('check', 'press', crash - .2, 1); k('check', 'press', crash + .35, 2, 'linear'); k('check', 'slips', crash + .3, 1); k('check', 'slips', expect4 + .2, 2, 'linear'); go('check', 'crash', corr4b - .2, one4 + .3, 0, 1, 'linear');
  k('check', 'ticks', head, 2); k('check', 'ticks', head + .45, 3, 'linear');
  X.beat(three4, ['check'], 'three: the floor is the root of the correlation; in a crash it heads for one and every strip is full again');
  k('camera', 'view', 0, [544, 368, 1.27]); k('camera', 'view', .35, [544, 368, 1.27]); k('camera', 'view', 1.5, [560, 756, 1.3], 'eio'); k('camera', 'view', three1 - .3, [566, 756, 1.31], 'linear'); k('camera', 'view', three1 + .9, [880, 612, .893], 'eio');
  // two risky stocks do make a safer one
  const two5 = T('two', 0, 'p0905'), safer = T('safer'), on5 = T('on', 0, 'p0905'), disagree = T('disagree'), disg = T('disagreeing'), worst = T('worst'), s5 = two5 - .1;
  k('camera', 'view', s5, [888, 616, .9], 'linear'); k('camera', 'view', s5 + 1.15, [800, 458, 1.0], 'eio');
  go('fund', 'at.x', s5, s5 + 1.15, 500, -1700, 'eio'); go('check', 'at.x', s5, s5 + 1.15, 800, -1400, 'eio'); go('check', 'in', s5 + 1.15, s5 + 1.2, 1, 0);
  for (const [ch, v] of [['pathA', 1], ['pathB', 1], ['labA', 1], ['labB', 1], ['avg', 1], ['mix', 1], ['under', 1]]) k('paths', ch, 0, v);
  k('paths', 'in', 0, 0); k('paths', 'in', s5 - .05, 1); k('paths', 'at.x', 0, 2750); go('paths', 'at.x', s5, s5 + 1.15, 2750, 800, 'eio');
  go('paths', 'pathM', s5 + 1.0, safer + .6, 0, 1, 'linear'); go('paths', 'labM', safer + .3, safer + .8, 0, 1); go('paths', 'gap', on5 + .1, disagree + .5, 0, 1, 'linear'); go('paths', 'drop', disg + .1, worst + .9, 0, 1, 'linear');
  X.beat(two5, ['paths'], 'the mix is safer on every day they disagree; on the worst day all three fall together');
  // one row further down
  const one6 = T('one', 0, 'p0906'), sharpe = T('sharpe'), n054 = T('054'), its6 = T('it\'s', 0, 'p0906'), skilled = T('skilled'), lucky = T('lucky'), one6c = T('one', 2, 'p0906'), beat = T('beat'), row6 = T('row', 1, 'p0906'), lost = T('lost'), n55 = T('55'), two6 = T('two', 0, 'p0906'), eight = T('eight'), episode = T('episode'), skill = T('skill'), luck = T('luck'), s6 = one6 - .05, s7 = one6c - .35;
  k('camera', 'view', s6, [840, 470, 1.05], 'linear'); k('camera', 'view', s6 + 1.1, [846, 836, 1.3], 'eio'); k('camera', 'view', s7 - .05, [862, 836, 1.3], 'linear');
  go('paths', 'at.x', s6, s6 + 1.1, 800, -1300, 'eio'); go('paths', 'in', s6 + 1.1, s6 + 1.15, 1, 0);
  k('fund', 'in', s5 + 1.15, 1); k('fund', 'in', s5 + 1.2, 0); go('fund', 'hl', s5 + 1.2, s5 + 1.3, 1, 0); go('fund', 'loopB', s5 + 1.2, s5 + 1.3, 1, 0);
  k('fund', 'at.x', s6 - .1, 2500); k('fund', 'in', s6 - .06, 0); k('fund', 'in', s6 - .05, 1); go('fund', 'at.x', s6, s6 + 1.1, 2500, 800, 'eio');
  go('fund', 'hlS', sharpe - .2, sharpe + .5, 0, 1); go('fund', 'ulS', n054 - .1, n054 + .7, 0, 1, 'linear'); go('fund', 'coin', its6 + .2, its6 + .5, 0, 1); go('fund', 'toss', skilled - .1, lucky + 1.0, 0, 1, 'linear');
  X.beat(sharpe, ['fund'], 'one row down: Sharpe ratio 0.54; a coin: skill, or luck');
  // episode 4
  k('teaser', 'in', 0, 0); k('teaser', 'in', s7 - .05, 1); go('teaser', 'base', s7, s7 + 1.45, 0, 1, 'linear'); go('fund', 'at.x', s7 - .05, s7 + .95, 800, -1500, 'eio'); go('fund', 'in', s7 + .95, s7 + 1.0, 1, 0);
  k('teaser', 'years', 0, 0); k('teaser', 'years', beat - .1, 0); k('teaser', 'years', row6 + .3, 15, 'linear'); go('teaser', 'lab', row6 + .1, row6 + .6, 0, 1);
  go('teaser', 'fall', lost - .1, n55 + .6, 0, 1, 'linear'); go('teaser', 'fig', n55 - .1, n55 + .4, 0, 1); go('teaser', 'y08', two6 - .1, eight + .2, 0, 1); go('teaser', 'ep', episode - .2, episode + .5, 0, 1); go('teaser', 'ask', skill - .3, luck + .3, 0, 1);
  go('light', 'k', s7, s7 + .9, 1, .8);
  X.beat(s7, ['teaser'], 'next: fifteen years above the market, then −55%: skill or luck?');
  // the end
  const last = E('luck', 0, 'p0906'), thx = T('thanks'), an = T('and', 0, 'p0908'), sub = T('subscribe');
  k('camera', 'view', s7 + 1.0, [800, 450, 1.0], 'eio'); k('camera', 'view', last, [806, 450, 1.015], 'linear'); k('camera', 'view', last + 1.0, [800, 450, 1.0], 'eio'); k('camera', 'view', L, [800, 450, 1.012], 'linear');
  go('teaser', 'out', last + .05, last + 1.0, 0, 1, 'linear'); go('signoff', 'line', last + 1.0, L - 1.2, 0, 1, 'linear'); go('signoff', 'fall', L - 1.1, L - .6, 0, 1); go('signoff', 'thanks', thx - .02, E('watching') + .15, 0, 1, 'linear'); go('signoff', 'button', an - .15, an + .6, 0, 1, 'linear'); go('signoff', 'press', sub + .05, sub + .95, 0, 1, 'linear'); go('signoff', 'bell', sub + .5, sub + 1.4, 0, 1, 'linear'); go('signoff', 'ring', sub + 1.45, L, 0, 1, 'linear');
  X.beat(thx, ['signoff'], 'thanks for watching'); X.beat(sub, ['signoff'], 'subscribe');
  X.lightFrom(420, 340, 960);
  X.light(.2, 560, 700, 1000, .9); X.light(three1, 900, 560, 1140); X.light(two3, 1200, 440, 1040); X.light(three4, 1250, 560, 1040); X.light(s5, 800, 460, 1100); X.light(s6, 860, 780, 980); X.light(s7, 800, 450, 1160); X.light(thx - .5, 800, 460, 1200, 1.2);
  return { key: 'fact-sheet-beta@collage', graph: X.done('Ep 3 SC 09 staged by hand (scripts/sff3d/ep3/takes/09-fact-sheet-beta.mjs).') };
}
