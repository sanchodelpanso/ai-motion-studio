// A concept sheet on board sff-kit: four other pictures for "the pushes line up", to choose one from.
export function build() {
  const L = 6, I = [], C = [];
  const node = (o) => I.push({ params: {}, ...o, at: { x: 0, y: 0, a: 1, rot: 0, sc: 1, ...o.at } });
  node({ id: 'camera', type: 'camera', about: 'Straight on the page, holding.', params: { view: [800, 450, 1] } });
  node({ id: 'stage', type: 'stage', about: 'Sunlit alabaster.', space: 'screen', params: { grid: 'off' }, at: { x: 800, y: 450 } });
  node({ id: 'ideas', type: 'kitideas', about: 'Four sketches for the beat, each an ordinary day beside the crash day.', space: 'screen', at: { x: 800, y: 450 } });
  C.push({ id: 'ideas-in-k1', target: 'ideas', verb: 'keys', channel: 'in', keys: [[0, 1], [1, 1]], start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' });
  return { key: 'kit@ideas', graph: { scene: 'kit', length: L, transition: { kind: 'cut', length: 0 }, instances: I, clips: C, made: { by: 'hand', at: Date.now(), notes: 'Concept sheet: four other pictures for the pushes lining up.' } } };
}
