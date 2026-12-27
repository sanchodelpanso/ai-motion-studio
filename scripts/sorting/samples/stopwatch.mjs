// Sample: the Blender stopwatch in the pencil finish (DS.model): it drops in, its button presses, its hand runs.
export const length = 5;
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: [0, 72, 0, -22, 14, 520, 24] } });
  S.node({ id: 'sw', type: 'stopwatch' });
  S.go('sw', 'in', 0, 0.8, 0, 1, 'linear'); S.go('sw', 'press', 1.0, 1.3, 0, 1, 'linear'); S.go('sw', 'run', 1.2, 4.5, 0, 0.75, 'linear');
  S.note(0, 'drops in'); S.note(1, 'pressed, the hand runs');
}
