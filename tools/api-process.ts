// Where the API process (tools/api-server.ts) listens and which routes it answers: shared by it and by the dev
// servers that start it (tools/vite-api.ts), which import nothing else of it.
import path from 'node:path';
import { DATA_ROOT } from './scene-store.ts';

export const API_PORT = Number(process.env.CS_MOTION_API_PORT) || 5189;
/** What the process says about itself. */
export const API_HEALTH = '/__api';
/** Its output, printed by the dev servers that use it. */
export const API_LOG = path.join(DATA_ROOT, 'renders', 'api-server.log');

export interface ApiHealth {
  pid: number;
  started: number;
  /** A run is going, or a request is being answered. */
  busy: boolean;
  /** The changed file it is waiting to restart for. */
  stale?: string;
}

/** The routes it answers. Every other /api/ path is the scenes API's, in the dev server itself. */
const ROUTES = [
  '/api/storyboards', '/api/shots/', '/api/looks/', '/api/animatics/', '/api/library/', '/api/blender-shots/', '/api/blender-sequences/',
  '/api/blender-renders/', '/api/claude/', '/api/codex/', '/api/voice/', '/api/video/', '/api/webgl/',
  '/api/sound/', '/api/dev/',
];
export const apiRoute = (url: string) => ROUTES.some(r => url.startsWith(r));
