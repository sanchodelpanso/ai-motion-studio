// Scene 1 · the box. The sign-up box, large: mia types, taken at three billion. The dial sweeps to ten billion and
// marks the billion where memory runs out. The textbook shapes, then the line of cells they are built on.
import { scene } from '../kit.mjs';
export function build() {
  const S = scene('the-box');
  const BX = 210, BY = 330;
  S.chip('CH 1 | THE BOX').dial(0);
  S.put({ id: 'box', k: 'box', x: BX, y: BY, w: 420, h: 76, r: 10, lw: 2.6, fill: 'cream' }, { id: 'typed', k: 'txt', x: BX + 26, y: BY + 39, t: '', s: 34, face: 'label', align: 'left' }, { id: 'boxcap', k: 'cap', x: BX + 2, y: BY - 24, t: 'pick a username', s: 16 });
  S.snap(0);
  const typ = S.w('username'); ['m', 'mi', 'mia'].forEach((t, i) => { S.set('typed', { t }); S.snap(typ + 0.9 + i * 0.22, 0.12); });
  S.put({ id: 'taken', k: 'tag', x: BX + 300, y: BY - 2, t: 'taken', hot: 1, s: 22 }, { id: 'users', k: 'txt', x: BX + 4, y: BY + 112, t: '3,000,000,000 users', s: 24, face: 'strong', align: 'left' }).snap(S.w('taken'), 0.5);
  S.put({ id: 'checked', k: 'txt', x: BX + 4, y: BY + 150, t: 'names checked: 1', s: 20, face: 'label', col: 'muted', align: 'left' }).snap(S.w('check'));
  S.set('dial', { i: 5, t: '10,000,000,000', place: 'more than people' }).snap(S.w('dial'), 1.6);
  S.set('dial', { i: 4, t: '1,000,000,000', place: 'memory runs out', hot: 1 }).snap(S.w('runs'), 1.0);
  S.del('checked').set('dial', { i: 0, t: '10', place: 'a family chat', hot: 0 });
  const IC = [['tree', 'trees', 820], ['ring', 'rings', 1060], ['web', 'webs', 1300]];
  IC.forEach(([name, word, x]) => { S.put({ id: `ic:${name}`, k: 'icon', name, x, y: 470, s: 190, lw: 2.2 }); S.snap(S.w(word), 0.6); });
  const g = S.strip('m:', Array(10).fill(''), { y: 690, x0: 330 });
  S.snap(S.w('memory'), 0.9);
  IC.forEach(([name, , x], i) => S.put({ id: `dn:${name}`, k: 'arc', x0: x, y0: 585, x1: g.x(3 + i * 3), y1: g.top - 10, lift: -10, col: 'hero', lw: 2.4, dash: [7, 7] }));
  S.snap(S.w('shape'), 1.1);
  return S.done('the sign-up box; the dial to ten billion; the shapes over the line of cells', { transition: { kind: 'cut', length: 0 } });
}
