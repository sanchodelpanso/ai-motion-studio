// The toolkit against the reference videos, on board sff-kit: six of their frames rebuilt (the pushes as the Galton board
// whose nails all tip one way, the creator's choice), five seconds each and eight for the board.
export function build() {
  const pages = [['coin-market', 5], ['galton', 5], ['squares', 5], ['nails', 8], ['stamp', 5], ['card', 5]], L = pages.reduce((s, p) => s + p[1], 0), I = [], C = [];
  const node = (o) => I.push({ params: {}, ...o, at: { x: 0, y: 0, a: 1, rot: 0, sc: 1, ...o.at } });
  const keys = (target, channel, pts) => { const k = pts.map(([t, v, e]) => (e ? [+(t / L).toFixed(6), v, e] : [+(t / L).toFixed(6), v])); if (k[0][0] > 0) k.unshift([0, k[0][1]]); C.push({ id: `${target}-${channel}-k${C.length + 1}`, target, verb: 'keys', channel, keys: k, start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' }); };
  node({ id: 'camera', type: 'camera', about: 'Straight on the page, holding.', params: { view: [800, 450, 1] } });
  node({ id: 'stage', type: 'stage', about: 'Sunlit alabaster; obsidian for the stamped fact sheet.', space: 'screen', params: { grid: 'on' }, at: { x: 800, y: 450 } });
  let t0 = 0;
  pages.forEach(([page, len], i) => {
    const id = `match-${page}`;
    node({ id, type: 'kitmatch', about: `The reference's ${page} frame rebuilt with the kit.`, space: 'screen', params: { page }, at: { x: 800, y: 450 } });
    keys(id, 'in', i ? [[0, 0], [t0, 0], [t0 + .25, 1, 'eio'], [t0 + len - .25, 1], [t0 + len, 0, 'eio']] : [[0, 1], [len - .25, 1], [len, 0, 'eio']]);
    keys(id, 't', [[0, 0], [t0, 0], [t0 + len, len, 'linear']]);
    if (page === 'stamp') keys('stage', 'dark', [[0, 0], [t0 - .2, 0], [t0 + .2, 1, 'eio'], [t0 + len - .2, 1], [t0 + len + .2, 0, 'eio']]);
    t0 += len;
  });
  return { key: 'kit@refs', graph: { scene: 'kit', length: L, transition: { kind: 'cut', length: 0 }, instances: I, clips: C, made: { by: 'hand', at: Date.now(), notes: 'Six frames of the creator\'s reference videos rebuilt with the kit (docs/statistics-for-finance/toolkit.md).' } } };
}
