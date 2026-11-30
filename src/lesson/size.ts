// The lesson's card: its size in CSS px (Lesson.viewport, else its chrome's own) and where the 3D picture sits on it.
// Pure and shared: the player lays the card out with it, the build (build.ts) gives the stage the picture's frame, and
// the studio's Lesson workspace offers the sizes. The card is drawn at this size and scaled to the width it is given.
import type { Lesson } from './types.ts';

/** Where the picture is on the card, and where a split step's panel ends on it (px). */
export interface Geo { x: number; y: number; w: number; h: number; panel: number; top: number }
type Sized = Pick<Lesson, 'chrome' | 'viewport'>;

/** The size a lesson's card has when it does not say: 16:10, or 16:9 for an editorial one. */
export const defaultSize = (chrome: Lesson['chrome']): [number, number] => chrome === 'editorial' ? [960, 540] : chrome === 'camera' ? [1440, 810] : [960, 600];
/** The camera chrome's layout (camera.ts): the reading panel left of the picture, the strip of controls under it. */
export const CAM = { panel: 388, dock: 120 };
/** The smallest and largest card: below, the chromes' panels overlap; above, nothing gains. */
export const VIEWPORT_MIN: [number, number] = [640, 400];
export const VIEWPORT_MAX: [number, number] = [2560, 1600];
/** Sizes to pick from in the studio (the chrome's own is always offered too). */
export const VIEWPORT_PRESETS: { size: [number, number]; label: string }[] = [
  { size: [960, 600], label: '16:10 · compact' },
  { size: [960, 540], label: '16:9 · compact' },
  { size: [1280, 800], label: '16:10 · laptop' },
  { size: [1280, 720], label: '16:9 · HD' },
  { size: [1440, 900], label: '16:10 · desktop' },
  { size: [1920, 1080], label: '16:9 · full HD' },
  { size: [1024, 768], label: '4:3 · tablet' },
  { size: [800, 800], label: '1:1 · square' },
];

/** Whether a value is a card size the player takes: whole px within VIEWPORT_MIN..VIEWPORT_MAX. */
export const isViewport = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2
  && v.every((n, i) => Number.isInteger(n) && n >= VIEWPORT_MIN[i] && n <= VIEWPORT_MAX[i]);

/** The card's size: the lesson's own when it gives a good one, else its chrome's. */
export const cardSize = (l: Sized): [number, number] => isViewport(l.viewport) ? [l.viewport[0], l.viewport[1]] : defaultSize(l.chrome);

/** The editorial chrome's bar over its photo (editorial.ts). */
export const ED_BAR = 68;

/** Where the picture is on the card: the whole card (immersive, atlas), under the bar (editorial), else inside the header and margins. */
export function geoFor(l: Sized): Geo {
  const [W, H] = cardSize(l);
  if (l.chrome === 'immersive' || l.chrome === 'atlas') return { x: 0, y: 0, w: W, h: H, panel: 380, top: 76 };
  if (l.chrome === 'editorial') return { x: 0, y: ED_BAR, w: W, h: H - ED_BAR, panel: 0, top: 0 };
  // a camera lesson: the picture has its own place, right of the reading panel and over the controls' strip
  if (l.chrome === 'camera') return { x: CAM.panel + 40, y: 84, w: W - CAM.panel - 64, h: H - 84 - CAM.dock - 36, panel: 0, top: 0 };
  return { x: 24, y: 84, w: W - 48, h: H - 108, panel: 365, top: 0 };
}

/** The 3D picture's frame (frame px are the picture's own px on the card). */
export const frameFor = (l: Sized): [number, number] => { const g = geoFor(l); return [g.w, g.h]; };

/**
 * The card of the player on the page, and the picture's place on it. Shared: one player on a page at a time, each
 * setting it as it is built (UI's constructor).
 */
export const STAGE = { w: 960, h: 600, view: { x: 24, y: 84, w: 912, h: 492 } };
