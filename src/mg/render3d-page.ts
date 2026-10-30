// A page with no interface that draws 3D sequences for tools (MG-19's proof): Playwright opens mg3d-render.html and
// calls window.__mg3d.frames with a 3D look's style, its components' code, a sequence and the moments to draw; each
// comes back as a JPEG, with how long it took to draw.
import { evaluate } from './evaluate.ts';
import { KIT_DEFS } from './kit.ts';
import { Renderer3D, compile3D, look3dSource } from './render3d.ts';
import { solveTiming } from './time.ts';
import type { ComponentCode, ComponentDef, Sequence } from './types.ts';

export interface Frames3DInput { style: string; codes: ComponentCode[]; seq: Sequence; defs: Record<string, ComponentDef>; times: number[]; width?: number; height?: number }
export interface Frame3D { t: number; jpeg: string; ms: number; error?: string }
declare global { interface Window { __mg3d?: { ready: boolean; frames(input: Frames3DInput): Promise<Frame3D[]> } } }

window.__mg3d = {
  ready: true,
  async frames({ style, codes, seq, defs, times, width = 1600, height = 900 }) {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const r = new Renderer3D(canvas, compile3D(look3dSource(style, codes))), timing = solveTiming(seq), all = { ...KIT_DEFS, ...defs };
    try {
      return times.map(t => {
        const a = performance.now();
        try {
          r.frame(evaluate(seq, t, { timing, defs: all }));
          r.renderer.getContext().finish();
          const ms = performance.now() - a;
          return { t, ms, jpeg: canvas.toDataURL('image/jpeg', .9) };
        } catch (e) { return { t, ms: 0, jpeg: '', error: (e as Error).message }; }
      });
    } finally { r.dispose(); }
  },
};
