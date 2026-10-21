// WebGL rerenders of Canvas drawings, to test the experimental renderer on real looks and scenes: a model reads a
// drawing's Canvas code and frames and writes it again in the look-renderer DSL (a look recipe and a scene). The
// Canvas drawing is never touched, and every rerender is kept as its own record beside the ones before it: only
// the creator deletes one.
//
// A rerender's source is a look library version (its showcase applications) or a storyboard's 2D look (its scenes).
// It has one recipe, written for it or taken from an earlier rerender, and a scene per drawing; a scene may add
// palette colours, materials, shadows or text styles of its own on top of the recipe, which nothing else sees.
import { serverError } from '../api-fetch.ts';

export type WebglSource =
  | { kind: 'library'; look: string; version: string }
  | { kind: 'board'; board: string; look: string };

/** One drawing written in the DSL. */
export interface WebglScene {
  scene: unknown;
  /** Recipe entries this scene added for itself: merged over the recipe when it renders, never into it. */
  add?: WebglRecipeAdditions;
  /** What the drawing has that the renderer cannot draw yet, as the model reported it, and what it did instead. */
  gaps: string[];
  /** The Canvas code it was written from (codeHash of style + scene code): a drawing changed since is marked. */
  hash: string;
  at: number;
  /** Validation rounds it took. */
  repairs: number;
}

export interface WebglRecipeAdditions {
  palette?: Record<string, string>;
  materials?: Record<string, unknown>;
  shadows?: Record<string, unknown>;
  textStyles?: Record<string, unknown>;
}

export interface WebglRender {
  id: string;
  /** Its number among the source's rerenders: one past the highest kept. */
  n: number;
  at: number;
  source: WebglSource;
  engine: string;
  model: string;
  effort?: string;
  /** The DSL version it was written in. */
  schemaVersion: number;
  /** What the creator asked of it. */
  ask?: string;
  /** The recipe: the DSL look every scene of it renders with. */
  look?: unknown;
  /** The earlier rerender whose recipe it took, when it did not write one. */
  recipeFrom?: string;
  /** The drawings asked for, in order. */
  asked: string[];
  scenes: Record<string, WebglScene>;
  failed: { scene: string; error: string }[];
  state: 'running' | 'done' | 'stopped' | 'failed';
  error?: string;
  /** USD the CLI reported: an estimate at API prices. */
  cost?: number;
  seconds?: number;
}

/** What the page asks for: which drawings, the engine, and the Canvas frames the model matches. */
export interface WebglRequest {
  source: WebglSource;
  engine: string;
  model: string;
  effort?: string;
  /** Drawings to rerender: every drawn one when left out. */
  only?: string[];
  /** Take the recipe of this earlier rerender instead of writing one. */
  recipeFrom?: string;
  ask?: string;
  /** Each drawing's Canvas frames, as JPEG or PNG data URLs, with the scene-local second each is at. */
  frames: Record<string, { at: number[]; frames: string[] }>;
}

export interface WebglJob {
  /** The rerender it is writing. */
  render: string;
  key: string;
  started: number;
  engine: string;
  model: string;
  phase: 'recipe' | 'scenes';
  todo: string[];
  drawing: string[];
  done: string[];
  failed: { scene: string; error: string }[];
}

export interface WebglStatus { job: WebglJob | null; renders: WebglRender[] }

/** Frames the page sends per drawing. */
export const MAX_WEBGL_FRAMES = 4;
/** Drawings one rerender takes at most. */
export const MAX_WEBGL_DRAWINGS = 40;
export const MAX_WEBGL_ASK = 1200;

/** One key per source: where its rerenders are kept, and which run is on it. */
export const sourceKey = (s: WebglSource) => s.kind === 'library' ? `library/${s.look}/${s.version}` : `board/${s.board}/${s.look}`;

/** A short, stable hash of a drawing's code (FNV-1a, 32 bits, hex), to tell a drawing changed since its rerender. */
export function codeHash(...parts: string[]) {
  let h = 0x811c9dc5;
  for (const part of parts) for (let i = 0; i < part.length; i++) { h ^= part.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** The recipe with a scene's own additions over it. Additions never replace a recipe entry (the job refuses that). */
export function withAdditions(look: unknown, add?: WebglRecipeAdditions): unknown {
  if (!add || !look || typeof look !== 'object') return look;
  const l = look as Record<string, Record<string, unknown>>;
  return {
    ...l,
    palette: { ...l.palette, ...add.palette },
    materials: { ...l.materials, ...add.materials },
    shadows: { ...l.shadows, ...add.shadows },
    textStyles: { ...l.textStyles, ...add.textStyles },
  };
}

const json = async <T>(r: Response): Promise<T> => {
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error ?? serverError(r));
  return body as T;
};
const post = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const q = (s: WebglSource) => `source=${encodeURIComponent(sourceKey(s))}`;

export const webglApi = {
  /** The run on this source, if any, and its rerenders, newest first. */
  status: (s: WebglSource) => fetch(`/api/webgl/status?${q(s)}`).then(r => json<WebglStatus>(r)),
  start: (b: WebglRequest) => fetch('/api/webgl/render', post(b)).then(r => json<WebglJob>(r)),
  cancel: (s: WebglSource) => fetch('/api/webgl/cancel', post({ source: s })).then(r => json<{ ok: boolean }>(r)),
  /** The creator's delete: the one way a rerender goes. */
  remove: (s: WebglSource, id: string) => fetch('/api/webgl/delete', post({ source: s, id })).then(r => json<{ ok: boolean }>(r)),
};
