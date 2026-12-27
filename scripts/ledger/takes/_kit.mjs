// A take on the kit board, written as plain motion-graph data: nodes, and keys in seconds.
export function take(scene, name, L, notes) {
  const I = [], K = new Map();
  const X = { L };
  X.node = (id, type, about, at, params = {}, extra = {}) => { I.push({ id, type, about, params, space: 'screen', ...extra, at: { x: 800, y: 450, a: 1, rot: 0, sc: 1, ...at } }); return id; };
  X.key = (id, ch, t, v, e) => { const k = `${id}|${ch}`; if (!K.has(k)) K.set(k, []); K.get(k).push(e ? [t, v, e] : [t, v]); };
  X.go = (id, ch, t0, t1, a = 0, b = 1, e = 'linear') => { X.key(id, ch, t0, a); X.key(id, ch, t1, b, e); };
  X.done = () => {
    const clips = [...K.entries()].map(([k, pts], n) => {
      const [target, channel] = k.split('|'); pts.sort((a, b) => a[0] - b[0]);
      if (pts[0][0] > 0) pts.unshift([0, pts[0][1]]);
      return { id: `${target}-${channel}-k${n + 1}`, target, verb: 'keys', channel, keys: pts.map(([t, v, e]) => e ? [+(t / L).toFixed(5), v, e] : [+(t / L).toFixed(5), v]), start: { at: 0 }, length: L, by: 'hand', moment: 'at-0' };
    });
    I.unshift({ id: 'camera', type: 'camera', about: 'Straight on the page, holding.', params: { view: [800, 450, 1] }, at: { x: 0, y: 0 } });
    return { key: `${scene}@${name}`, graph: { scene, length: L, transition: { kind: 'cut', length: 0 }, instances: I, clips, made: { by: 'hand', at: Date.now(), notes } } };
  };
  X.node('paper', 'paper', 'Cream graph paper.', {});
  return X;
}
