// The kit's components (MG-07): the ones every look has, provided by the engine. Phase 0 has only what SC01 needs,
// and the camera, which is a node of every scene that moves it.
import type { ComponentCode, ComponentDef } from './types.ts';

export const KIT_DEFS: Record<string, ComponentDef> = {
  group: { type: 'group', about: 'A plain container with a transform: its children move, scale and fade as one.', size: [0, 0], channels: {} },
  camera: {
    type: 'camera', about: 'The scene\'s camera: the point at the centre of the frame and the zoom, keyed on "view".', size: [1600, 900],
    params: { view: { kind: 'list', default: [800, 450, 1], about: '[x, y, zoom] when the scene starts' } }, channels: {},
  },
};

export const KIT_CODE: ComponentCode[] = [
  { type: 'group', code: 'function draw(c, p, ch, x) {}' },
];
