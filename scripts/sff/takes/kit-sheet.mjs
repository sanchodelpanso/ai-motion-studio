// The toolkit's review take on board sff-kit: six catalogue pages of six seconds, then the signature sting.
export function build() {
  const L = 42, I = [], C = [];
  const node = (o) => I.push({ params: {}, ...o, at: { x: 0, y: 0, a: 1, rot: 0, sc: 1, ...o.at } });
  const keys = (target, channel, pts) => { const k = pts.map(([t, v, e]) => (e ? [+(t / L).toFixed(6), v, e] : [+(t / L).toFixed(6), v])); if (k[0][0] > 0) k.unshift([0, k[0][1]]); C.push({ id: `${target}-${channel}-k${C.length + 1}`, target, verb: 'keys', channel, keys: k, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' }); };
  node({ id: 'camera', type: 'camera', about: 'Straight on the page, holding.', params: { view: [800, 450, 1] } });
  node({ id: 'stage', type: 'stage', about: 'Sunlit alabaster; obsidian for the dark page.', space: 'screen', at: { x: 800, y: 450 } });
  keys('stage', 'dark', [[0, 0], [29.8, 0], [30.3, 1, 'eio'], [35.7, 1], [36.2, 0, 'eio']]);
  keys('stage', 'marks', [[0, 1]]);
  ['props', 'charts', 'cards', 'instruments', 'things', 'dark'].forEach((page, i) => {
    const id = `page-${page}`, t0 = i * 6;
    node({ id, type: 'kitpage', about: `The catalogue's ${page} page.`, space: 'screen', params: { page }, at: { x: 800, y: 450 } });
    keys(id, 'in', i ? [[0, 0], [t0, 0], [t0 + .3, 1, 'eio'], [t0 + 5.7, 1], [t0 + 6, 0, 'eio']] : [[0, 1], [5.7, 1], [6, 0, 'eio']]);
    keys(id, 't', [[0, 0], [t0, 0], [t0 + 6, 6, 'linear']]);
  });
  node({ id: 'sting', type: 'sting', about: 'The signature sting: the S-curve, the sphere rolling in, the episode\'s question.', space: 'screen', params: { title: 'Is the Stock | Market Random?' }, at: { x: 800, y: 450 } });
  keys('sting', 'in', [[0, 0], [36, 0], [36.3, 1, 'eio']]);
  keys('sting', 'u', [[0, 0], [36, 0], [41.6, 1, 'linear']]);
  return { key: 'kit@sheet', graph: { scene: 'kit', length: L, transition: { kind: 'cut', length: 0 }, instances: I, clips: C, made: { by: 'hand', at: Date.now(), notes: 'The series toolkit\'s review sheet (docs/statistics-for-finance/toolkit.md).' } } };
}
