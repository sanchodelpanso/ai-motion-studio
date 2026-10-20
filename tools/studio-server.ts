// The studio dev server for this project, for what runs outside it and needs its pages or its API (the scene graph
// render page, the chat's tools): one already running, or one started in this process.
import path from 'node:path';
import type { ViteDevServer } from 'vite';
import { ROOT } from './scene-store.ts';
import { APP_ID } from './vite-studio.ts';

const CANDIDATE_URLS = [process.env.CS_MOTION_URL, 'http://127.0.0.1:5173', 'http://localhost:5173', 'http://127.0.0.1:5199'].filter(Boolean) as string[];

let studioUrl: Promise<string> | undefined;
let ownServer: ViteDevServer | undefined;

async function probe(url: string) {
  try {
    const res = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(700) });
    const info = await res.json() as { app?: string; root?: string };
    return info.app === APP_ID && path.resolve(info.root ?? '') === ROOT;
  } catch { return false; }
}

/** URL of a studio dev server for this project: an already-running one, or one started in-process. */
export function ensureStudio(): Promise<string> {
  studioUrl ??= (async () => {
    for (const url of CANDIDATE_URLS) if (await probe(url)) return url;
    const { createServer } = await import('vite');
    // Nothing may reach stdout: an MCP server speaks JSON-RPC over it.
    ownServer = await createServer({ root: ROOT, configFile: path.join(ROOT, 'vite.config.ts'), logLevel: 'silent', clearScreen: false, server: { host: '127.0.0.1', port: 5199, strictPort: false } });
    await ownServer.listen();
    const url = ownServer.resolvedUrls?.local[0]?.replace(/\/$/, '');
    if (!url) throw new Error('Could not start the studio dev server');
    return url;
  })().catch(e => { studioUrl = undefined; throw e; });
  return studioUrl;
}
