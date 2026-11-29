// The toolkit against the reference videos, on board sff-kit: six of their frames rebuilt, five seconds each.
export function build() {
  const pages = ['coin-market', 'galton', 'squares', 'pushes', 'stamp', 'card'], L = pages.length * 5, I = [], C = [];
  const node = (o) => I.push({ params: {}, ...o, at: { x: 0, y: 0, a: 1, rot: 0, sc: 1, ...o.at } });
  const keys = (target, channel, pts) => { const k = pts.map(([t, v, e]) => (e ? [+(t / L).toFixed(6), v, e] : [+(t / L).toFixed(6), v])); if (k[0][0] > 0) k.unshift([0, k[0][1]]); C.push({ id: `${target}-${channel}-k${C.length + 1}`, target, verb: 'keys', channel, keys: k, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' }); };
  node({ id: 'camera', type: 'camera', about: 'Straight on the page, holding.', params: { view: [800, 450, 1] } });
  node({ id: 'stage', type: 'stage', about: 'Sunlit alabaster; obsidian for the stamped fact sheet.', space: 'screen', params: { grid: 'on' }, at: { x: 800, y: 450 } });
  keys('stage', 'dark', [[0, 0], [19.8, 0], [20.2, 1, 'eio'], [24.8, 1], [25.2, 0, 'eio']]);
  pages.forEach((page, i) => {
    const id = `match-${page}`, t0 = i * 5;
    node({ id, type: 'kitmatch', about: `The reference's ${page} frame rebuilt with the kit.`, space: 'screen', params: { page }, at: { x: 800, y: 450 } });
    keys(id, 'in', i ? [[0, 0], [t0, 0], [t0 + .25, 1, 'eio'], [t0 + 4.75, 1], [t0 + 5, 0, 'eio']] : [[0, 1], [4.75, 1], [5, 0, 'eio']]);
    keys(id, 't', [[0, 0], [t0, 0], [t0 + 5, 5, 'linear']]);
  });
  return { key: 'kit@refs', graph: { scene: 'kit', length: L, transition: { kind: 'cut', length: 0 }, instances: I, clips: C, made: { by: 'hand', at: Date.now(), notes: 'Six frames of the creator\'s reference videos rebuilt with the kit (docs/statistics-for-finance/toolkit.md).' } } };
}
