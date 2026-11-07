// A still of a component as one of its nodes has it (Objects' grids): one frame, the component centred at rest (every
// channel at rest, in at 1) on the look's background, drawn once from its code and kept by what draws it; or in one of
// its poses (other params) or part way through one of its moves (some channels moved).
import { useEffect, useState } from 'react';
import { tr } from '../i18n/index.ts';
import { placeBox } from '../mg/bench.ts';
import type { Value } from '../mg/types.ts';
import type { CompiledFor, Entry, Use } from './MotionBench.tsx';
import { fitView, layerOf, stillRenderer } from './mg3d-view.ts';

const PW = 480, PH = 270;
const stills = new Map<string, Promise<string | null>>();

/** The still's picture: null when the component has no code that draws it. */
function still(compiledFor: CompiledFor, e: Entry, u: Use, moved?: Record<string, number>): Promise<string | null> {
  const key = `${u.key}|${e.type}|${e.def.made?.at ?? ''}|${JSON.stringify(u.params)}|${u.box.join(',')}|${moved ? JSON.stringify(moved) : ''}`;
  let p = stills.get(key);
  if (!p) {
    p = compiledFor(u.key).then(({ made, made3d }) => {
      // a 3D world's component: built and seen from three-quarters at rest
      if (made3d) {
        if (!made3d.components[e.type] || !e.coded) return null;
        const r = stillRenderer(made3d), rest = Object.fromEntries(Object.entries(e.def.channels).map(([k, c]) => [k, c.kind === 'number' ? Math.max(1, c.default) : 1]));
        r.frame({ t: 0, view: [800, 450, 1], view3d: fitView(r, e.type, u.params, e.def), layers: [layerOf(e.type, u.params, rest)] });
        return r.canvas.toDataURL('image/jpeg', .85);
      }
      const draw = made.components[e.type];
      if (!draw || !e.coded) return null;
      const rest: Record<string, number> = { ...Object.fromEntries(Object.entries(e.def.channels).map(([k, s]) => [k, k === 'in' ? 1 : s.default])), ...moved };
      const c = document.createElement('canvas').getContext('2d')!;
      c.canvas.width = PW; c.canvas.height = PH;
      c.setTransform(PW / 1600, 0, 0, PH / 900, 0, 0);
      // (mid-way through a scene, past its transition in)
      made.frame(c, 30, 60, k => { k.save(); placeBox(k, u.box); draw(k, u.params as Record<string, Value>, rest, { t: 0, box: u.box }); k.restore(); });
      return c.canvas.toDataURL('image/jpeg', .85);
    }).catch(() => null);
    stills.set(key, p);
  }
  return p;
}
/** Forgets the stills, as after code is written again. */
export const forgetStills = () => stills.clear();

export function Preview({ compiledFor, entry, use, label, moved }: { compiledFor: CompiledFor; entry: Entry; use?: Use; label: string; moved?: Record<string, number> }) {
  const u = use ?? entry.uses[0];
  const [src, setSrc] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!u) { setSrc(null); return; }
    let gone = false;
    setSrc(undefined);
    void still(compiledFor, entry, u, moved).then(s => { if (!gone) setSrc(s); });
    return () => { gone = true; };
  }, [compiledFor, entry, u, moved]);
  return <div className="mgc-preview">
    {src ? <img src={src} alt={label} />
      : <span className="mgc-preview-none">{src === undefined ? tr('Drawing…') : entry.def.parts ? tr('made of parts') : u ? tr('no code yet') : tr('placed by no scene')}</span>}
  </div>;
}
