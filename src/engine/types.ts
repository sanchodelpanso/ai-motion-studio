export type Vec3 = [number, number, number];
export type Vec2 = [number, number];
export type AnchorRef = { id: string; offset?: Vec3 };
export type Anchor = Vec3 | string | AnchorRef;
/** An anchor partway through an animated re-point. The renderer resolves both ends. */
export type AnchorMix = { mix: [Anchor, Anchor]; t: number };

export interface SceneObject {
  id: string;
  type: string;
  parent?: string;
  [prop: string]: unknown;
}

export interface Step {
  do: string;
  target?: string | string[];
  at?: number | string;
  duration?: number;
  ease?: string;
  stagger?: number;
  staggerFrom?: 'start' | 'end' | 'center';
  note?: string;
  [param: string]: unknown;
}

export interface StageDef {
  background: string;
  floor: boolean;
  floorY: number;
  lighting: 'studio' | 'soft' | 'dramatic';
  aspect: '16:9' | '9:16' | '1:1' | '4:3';
  /** Multipliers on the chosen preset, so a scene can tune it without needing a preset of its own. */
  ambient: number;
  keyLight: number;
  shadowStrength: number;
  exposure: number;
  /** The finish, each 0-1 and 0 when off: ambient occlusion, shadow blur, darkened edges, film grain. */
  ao: number;
  shadowSoftness: number;
  vignette: number;
  grain: number;
}

export interface CameraDef {
  position: Vec3;
  lookAt: Vec3;
  fov: number;
  /** Depth of field, 0-1; 0 keeps everything sharp. */
  aperture?: number;
  /** What stays sharp; null or missing is the lookAt point. */
  focus?: Anchor | AnchorMix | null;
}

export interface SceneDoc {
  $schema?: string;
  version: 1;
  title: string;
  description?: string;
  /** Total length in seconds. Defaults to the end of the timeline plus a one-second hold. */
  duration?: number;
  stage?: Partial<StageDef>;
  camera?: Partial<CameraDef>;
  objects: SceneObject[];
  timeline: Step[];
  meta?: { reference?: string; [key: string]: unknown };
}

export type Props = Record<string, unknown>;

export interface CaptionState {
  text: string;
  style: 'caption' | 'title';
  position: 'bottom' | 'top' | 'center';
  opacity: number;
}

export interface FrameState {
  time: number;
  objects: Record<string, Props>;
  camera: CameraDef;
  captions: CaptionState[];
}
