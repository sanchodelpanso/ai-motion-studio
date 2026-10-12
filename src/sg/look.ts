// A scene graph look as a board keeps it (GraphLook): its theme with the board's own objects, and a scene's code
// (a SceneDoc as JSON) made into something that draws a frame the way a canvas scene does.
import type { GraphLook } from '../storyboard/types.ts';
import { evaluate } from './evaluate.ts';
import { measureIn, paintFrame } from './paint.ts';
import type { SceneDoc, Theme } from './types.ts';

const themes = new WeakMap<GraphLook, Theme>();
/** The look's theme with the objects and materials made for the video beside its own. */
export function boardTheme(g: GraphLook): Theme {
  let t = themes.get(g);
  if (!t) { t = { ...g.theme, prefabs: { ...g.objects, ...g.theme.prefabs }, materials: { ...g.materials, ...g.theme.materials } }; themes.set(g, t); }
  return t;
}

/** Is this scene code a scene graph (JSON) rather than canvas code? */
export const isGraphCode = (code: string) => /^\s*\{/.test(code);

/** A scene graph scene, drawn as an animatic scene draws: frame and draw paint the whole frame (background and transition in). */
export function graphScene(g: GraphLook, code: string) {
  const doc = JSON.parse(code) as SceneDoc, theme = boardTheme(g);
  const paint = (c: CanvasRenderingContext2D, s: number, _d?: number, prev?: CanvasImageSource | null) => { measureIn(theme); paintFrame(c, evaluate(doc, theme, s, g.kit), doc, theme, prev); };
  return { doc, frame: paint, draw: (c: CanvasRenderingContext2D, s: number) => paint(c, s), background: () => undefined, palette: theme.palette as Record<string, unknown> };
}
