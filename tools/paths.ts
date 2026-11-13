// Where things are: the code, and the work it makes and reads.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** The code: this checkout, or the copy inside the desktop app, which is read-only. */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/**
 * The work: storyboards, the look library, renders, Blender shots and the pictures they use. The checkout itself,
 * unless CS_MOTION_DATA names a folder of its own (the desktop app's, in Documents), laid out the same way.
 */
export const DATA_ROOT = process.env.CS_MOTION_DATA ? path.resolve(process.env.CS_MOTION_DATA) : ROOT;
/** Pictures the work uses: reference pictures (refs/), storyboards' assets (assets/<board>/), the mesh library (models/). */
export const SCENES_DIR = path.join(DATA_ROOT, 'scenes');
export const RENDERS_DIR = path.join(DATA_ROOT, 'renders');

/** What a process this one starts (an MCP server, the API process) needs to find the same data, ports and Node. */
export function runtimeEnv(): Record<string, string> {
  const keys = ['CS_MOTION_DATA', 'CS_MOTION_API_PORT', 'CS_MOTION_CACHE_DIR', 'CS_MOTION_URL', 'ELECTRON_RUN_AS_NODE', 'VOICE_TTS_DIR', 'CS_MOTION_TOOLS_DIR'];
  return Object.fromEntries(keys.flatMap(k => process.env[k] ? [[k, process.env[k]!]] : []));
}
