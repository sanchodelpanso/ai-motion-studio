// Sample: the chart-stage pattern (PS-07 tier 3): the chart with the box mascot beside it for scale. The race's
// results at 32 values, the two curves, the row growing to 1,000 values, the marker reading both.
export const length = 12.5;
export function build(S) {
  S.node({ id: 'camera', type: 'camera', params: { orbit: [-10, 215, 0, -6, 8, 1450, 24] } });
  S.node({ id: 'chart', type: 'chart', at: { x: 130, y: 0, z: 0 } });
  S.node({ id: 'm', type: 'mascot', params: { sc: 0.62 }, at: { x: -360, y: 0, z: 60 } });
  S.go('chart', 'in', 0, 0.8, 0, 1); S.go('chart', 'axes', 0.6, 1.6, 0, 1, 'linear'); S.note(0, 'the board stands, the axes rule on');
  S.go('m', 'in', 0.5, 1.3, 0, 1, 'linear'); S.key('m', 'look', 1.4, 0); S.key('m', 'look', 1.8, 1);
  S.go('chart', 'dots', 1.8, 2.4, 0, 1); S.note(1.8, "the race's eight results at 32");
  S.go('chart', 'c1', 2.8, 4.2, 0, 1, 'linear'); S.key('chart', 'hot', 2.8, 1); S.note(2.8, 'n² draws on');
  S.go('chart', 'c2', 4.4, 5.6, 0, 1, 'linear'); S.note(4.4, 'n log n draws on');
  S.key('chart', 'xmax', 0, 48); S.go('chart', 'xmax', 6.2, 9, 48, 1000); S.note(6.2, 'the row grows to 1,000 (the dots ride into the corner)');
  S.go('m', 'puzzled', 6.6, 7, 0, 1); S.go('m', 'up', 6.8, 7.2, 0, 1);
  S.key('chart', 'at', 9.2, 1000); S.go('chart', 'atK', 9.2, 9.7, 0, 1); S.note(9.2, 'both counts at 1,000');
  S.go('chart', 'gap', 10.0, 10.8, 0, 1); S.go('m', 'puzzled', 10.2, 10.5, 1, 0); S.go('m', 'up', 10.2, 10.5, 1, 0);
  S.go('m', 'hot', 10.4, 10.8, 0, 1); S.go('m', 'glad', 10.4, 10.8, 0, 1); S.go('m', 'hop', 10.5, 11.1, 0, 1, 'linear'); S.note(10.0, 'the gap: 50× more');
}
