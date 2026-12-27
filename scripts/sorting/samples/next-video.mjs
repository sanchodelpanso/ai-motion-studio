// Sample: the next-video template (scripts/sorting/kit.mjs): the sorted row and the mascot on the stage; the row
// leaves, the next video's title card stands up behind and pencils in, the camera pushes in on it while the mascot
// looks up at it. (The title is a stand-in for video 4, data structures: its title is not written yet.)
import { nextVideo } from '../kit.mjs';
export const length = 7;
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 100, -60, 0, 20, 1400, 24] } });
  S.node({ id: 'row', type: 'stage', params: { algo: 'insertion', kind: 'shuffled', n: 32, seed: 5 } });
  S.node({ id: 'm', type: 'mascot', params: { sc: 0.6 }, at: { x: -395, y: 0, z: -120 } });
  S.node({ id: 'next', type: 'title', params: { title: 'Every data\nstructure, explained', hero: 'DATA', sub: 'next', size: 88 }, at: { x: 190, y: 0, z: -260 } });
  S.key('row', 'tick', 0, 278); S.key('next', 'in', 0, 0); S.key('m', 'in', 0, 0); S.go('m', 'in', 1.0, 1.8, 0, 1, 'linear');
  S.key('camera', 'orbit', 0.6, [0, 100, -60, 0, 20, 1400, 24]);
  nextVideo(S, { leave: ['row'], title: 'next', at: 0.8, push: [45, 130, -200, 0, 12, 1800, 24] });
  S.key('m', 'look', 1.2, 0); S.key('m', 'look', 1.6, 0.8); S.go('m', 'up', 1.4, 1.8, 0, 1); S.go('m', 'hop', 3.9, 4.5, 0, 1, 'linear');
  S.note(0, 'the sorted row'); S.note(0.8, 'the row leaves; the next title and the mascot come in'); S.note(3.6, 'the push in');
}
