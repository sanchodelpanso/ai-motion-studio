import { modelContext, requestModelContext } from './model-context.ts';
import { activityOf } from './activity.ts';
import { STORYBOARDS_DIR } from './storyboard-store.ts';
import { readdir } from 'node:fs/promises';
import { lookActivity } from './look-library-job.ts';
// The API in a process of its own, so a run outlives the dev server: restarting `npm run dev`, or Vite restarting
// itself for a changed config, leaves the agents, Blender and the jobs following them going, and a reloaded page
// picks its run back up from here. A dev server starts it on its first API request and passes those requests on
// to it (tools/vite-api.ts).
//
// It takes changed code by stopping a moment after the change, whatever is going on (a run going then is cut off,
// as the creator asked: new code over a run finished on old code), to be started again by the next request.
import { watch } from 'node:fs';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import { API_HEALTH, API_PORT, apiRoute, type ApiHealth } from './api-process.ts';
import { enableModelMonitor, streamModels } from './dev-monitor.ts';
import { setRequestExpander } from '../src/agents/telemetry.ts';
import { expandLookRefs } from './look-refs.ts';
import { readModelHistory } from './model-history.ts';
import { listJobHistory, noteFinished } from './job-history.ts';
import { busy } from './busy.ts';
import { ensureMlxServer } from './mlx-server.ts';
import { localModelsOn } from './local-models.ts';
import { DATA_ROOT, ROOT } from './paths.ts';
import { blenderShotsApi } from './vite-blender-shots.ts';
import { claudeApi } from './vite-claude.ts';
import { reply, sameOrigin } from './http.ts';
import { codexApi } from './vite-codex.ts';
import { geminiApi } from './vite-gemini.ts';
import { providersApi } from './vite-providers.ts';
import { distillApi } from './vite-distill.ts';
import { sgActivity, sgApi, sgEnded } from './vite-sg.ts';
import { looksApi } from './vite-looks.ts';
import { machinesApi } from './vite-machines.ts';
import { chatApi } from './vite-chat.ts';
import { storyboardApi } from './vite-storyboard.ts';
import { watchRevisions } from './motion/revisions.ts';
import { shareApi } from './vite-share.ts';
import { videoApi } from './vite-video.ts';
import { voiceApi } from './vite-voice.ts';
import { webglApi } from './vite-webgl.ts';
import { soundApi } from './vite-sound.ts';
import { editApi } from './vite-edit.ts';
import { interiorApi } from './vite-interior.ts';
import { youtubeApi } from './vite-youtube.ts';
import { setupApi } from './vite-setup.ts';
import { charactersApi } from './vite-characters.ts';

/** After a change to the code, this long for the rest of a burst of saves (a pull, a refactor) to land. */
const SETTLE_MS = 1_000;
/** Nothing asked for this long: it stops, and the next request starts it again. */
const IDLE_MS = 30 * 60_000;

type Next = (error?: unknown) => void;
type Middleware = (req: IncomingMessage, res: ServerResponse, next: Next) => unknown;

/** The plugins' routes outside Vite: their configureServer adds middleware and touches nothing else of the server. */
function routesOf(plugins: Plugin[]): Middleware[] {
  const stack: Middleware[] = [], server = { middlewares: { use: (m: Middleware) => { stack.push(m); } } };
  for (const p of plugins) (p.configureServer as ((s: typeof server) => void) | undefined)?.(server);
  return stack;
}

// Its log is read in the dev server's terminal: every line says when.
for (const k of ['log', 'info', 'warn', 'error'] as const) {
  const write = console[k].bind(console);
  console[k] = (...args: unknown[]) => write(new Date().toLocaleTimeString(), ...args);
}
process.on('unhandledRejection', e => console.error('Unhandled rejection:', e));

const routes = routesOf([shareApi(), storyboardApi(), looksApi(), machinesApi(), chatApi(), blenderShotsApi(), claudeApi(), codexApi(), geminiApi(), providersApi(), voiceApi(), soundApi(), editApi(), videoApi(), webglApi(), distillApi(), sgApi(), interiorApi(), youtubeApi(), setupApi(), charactersApi()]);
enableModelMonitor();
// what each board draws is kept as its files change, to switch back to (tools/motion/revisions.ts)
watchRevisions();
// @references to the look library in any prompt are resolved before the request reaches an engine.
setRequestExpander(expandLookRefs);
const started = Date.now();
let inFlight = 0, lastRequest = started, stale: string | undefined;

const boardNames = async () => (await readdir(STORYBOARDS_DIR).catch(() => [] as string[])).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
/** Every job that has ended and is still remembered by its own status: written down for the Dev page before it is forgotten. */
async function noteEnded() {
  const ended = [...activityOf('').finished, ...(await boardNames()).flatMap(name => activityOf(name).finished), ...lookActivity(new Map()).finished, ...await sgEnded()];
  await noteFinished([...new Map(ended.map(j => [`${j.kind}:${j.id}`, j])).values()]);
}
let noting = false;
setInterval(() => {
  if (noting) return;
  noting = true;
  noteEnded().catch(() => undefined).finally(() => { noting = false; });
}, 2000).unref();

const server = http.createServer((req, res) => {
  const url = req.url ?? '/';
  if (url === API_HEALTH) return reply(res, 200, { pid: process.pid, root: DATA_ROOT, started, busy: busy() || inFlight > 0, ...(stale && { stale }) } satisfies ApiHealth);
  const history = /^\/api\/dev\/history\/(.+)$/.exec(url.split('?')[0]);
  if (history && req.method === 'GET') {
    if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
    let id: string;
    try { id = decodeURIComponent(history[1]); } catch { return reply(res, 400, { error: 'Invalid history id.' }); }
    return void readModelHistory(id).then(run => reply(res, run ? 200 : 404, run ?? { error: 'Historical run not found.' }), e => reply(res, 500, { error: (e as Error).message }));
  }
  // Observing work must not keep a stale API process alive after the work finishes.
  if (url.split('?')[0] === '/api/dev/events' && req.method === 'GET') return streamModels(req, res, async () => {
    const board = new URL(url, 'http://localhost').searchParams.get('board');
    const boards = board ? [board] : await boardNames();
    const jobs = [...activityOf('').running, ...boards.flatMap(name => activityOf(name).running), ...lookActivity(new Map()).running, ...await sgActivity()];
    return [...new Map(jobs.map(j => [j.id, j])).values()];
  }, () => listJobHistory(new URL(url, 'http://localhost').searchParams.get('board')));
  inFlight++;
  lastRequest = Date.now();
  res.once('close', () => { inFlight--; });
  if (!apiRoute(url)) return reply(res, 404, { error: 'Not a route of the API process.' });
  let k = 0;
  const next: Next = error => {
    if (error) return reply(res, 500, { error: error instanceof Error ? error.message : String(error) });
    const route = routes[k++];
    if (!route) return reply(res, 404, { error: 'No such API route.' });
    try { Promise.resolve(route(req, res, next)).catch(next); } catch (e) { next(e); }
  };
  modelContext.run(requestModelContext(req.method ?? 'GET', url), next);
});

server.on('error', e => {
  // Two dev servers starting at once each start one: the second finds the port taken and leaves it to the first.
  if ((e as NodeJS.ErrnoException).code === 'EADDRINUSE') {
    console.log(`Port ${API_PORT} is taken: another API process is running, so this one (${process.pid}) stops.`);
    process.exit(0);
  }
  throw e;
});
server.listen(API_PORT, '127.0.0.1', () => {
  console.log(`API process ${process.pid} listening on 127.0.0.1:${API_PORT}.`);
  // Only while local models are on: off, no model sits in memory (tools/local-models.ts).
  if (!localModelsOn()) console.log('Local models are off: the MLX server is not started.');
  else ensureMlxServer().then(console.log, e => console.warn(`MLX server did not start: ${(e as Error).message}`));
});

// Changed code restarts it straight away, even in the middle of a run.
for (const dir of ['tools', 'src']) {
  watch(path.join(ROOT, dir), { recursive: true }, (_, file) => {
    if (stale || !file || !/\.tsx?$/.test(file)) return;
    stale = `${dir}/${file}`;
    console.log(`${stale} changed: the API process restarts with it${busy() ? ', cutting off the run going now' : ''}.`);
    setTimeout(() => stop(`Stopping to take the change to ${stale}: the next request starts it again.`), SETTLE_MS).unref();
  });
}

let stopping = false;
const stop = (why: string) => {
  if (stopping) return;
  stopping = true;
  console.log(why);
  // What ended since the last look is written down first: this process's memory of it goes with it.
  void noteEnded().catch(() => undefined).finally(() => { server.close(); process.exit(0); });
};
setInterval(() => {
  if (busy() || inFlight > 0) return;
  if (Date.now() - lastRequest > IDLE_MS) stop('Nothing asked for 30 minutes: stopping until the next request.');
}, 1000).unref();
