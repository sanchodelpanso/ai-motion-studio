// Characters' shots for the character editor (src/characters/): a shot is a set, timed prompts, a path and kept ranges
// (library/characters/<character>/shots/<name>.json); its takes are Kimodo motions made from it
// (renders/characters/<character>/<name>/<take>.json + .npz), made by the resident Kimodo server (tools/kimodo-server.ts).
//
// GET    /api/characters/<c>/shots                       the shots: name, about, the take that plays, how many takes
// POST   /api/characters/<c>/shots {name, from?}         a new shot, blank or a copy of shot `from` (without its takes)
// GET    /api/characters/<c>/shots/<name>                {shot, takes: [{id, made, seconds}]}, newest take first
// PUT    /api/characters/<c>/shots/<name> {shot}         saves the shot
// GET    /api/characters/<c>/shots/<name>/takes/<id>     one take: joint positions per frame (the rig reads them)
// DELETE /api/characters/<c>/shots/<name>/takes/<id>     deletes a take, unless a kept range of the shot reads it
// POST   /api/characters/<c>/shots/<name>/generate {samples?, steps?}  makes takes from the saved shot (one job at a time)
// GET    /api/characters/job                             the Kimodo server and its current or last job
// POST   /api/characters/job/cancel                      stops the job at its next step
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import type { Plugin } from 'vite';
import { fail, readBody, reply, sameOrigin } from './http.ts';
import { cancelTakes, kimodoStatus, startTakes } from './kimodo-server.ts';
import { DATA_ROOT } from './paths.ts';

const CHARACTERS = ['bean'];
const NAME = /^[a-z0-9][a-z0-9-]{0,47}$/;
const TAKE = /^t\d+[a-z]?$/;

const shotsDir = (c: string) => path.join(DATA_ROOT, 'library', 'characters', c, 'shots');
const shotFile = (c: string, name: string) => path.join(shotsDir(c), `${name}.json`);
const takesDir = (c: string, name: string) => path.join(DATA_ROOT, 'renders', 'characters', c, name);

interface Shot {
  name: string;
  about?: string;
  take?: string;
  locks?: { from: number; to: number; take: string }[];
  [k: string]: unknown;
}

const readJson = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, 'utf8')) as T;
const writeJson = (file: string, v: unknown) => writeFile(file, JSON.stringify(v, null, 2) + '\n');

async function readShot(c: string, name: string): Promise<Shot> {
  if (!NAME.test(name)) throw fail(400, 'A shot name is lower-case letters, digits and dashes.');
  const file = shotFile(c, name);
  if (!existsSync(file)) throw fail(404, `No shot ${name}.`);
  return readJson<Shot>(file);
}

/** A shot's takes, newest first, with what made each (prompts, path, locks, seed, sample score). */
async function takesOf(c: string, name: string) {
  const dir = takesDir(c, name);
  const files = existsSync(dir) ? (await readdir(dir)).filter(f => f.endsWith('.json') && TAKE.test(f.slice(0, -5))) : [];
  const takes = await Promise.all(files.map(async f => {
    const id = f.slice(0, -5);
    // what made it is the take's last key: its frames, most of the file, are not parsed
    const text = await readFile(path.join(dir, f), 'utf8');
    const at = text.lastIndexOf('"made"');
    let made: unknown = null;
    if (at >= 0) try { made = JSON.parse(`{${text.slice(at, text.lastIndexOf('}'))}}`).made; } catch { made = null; }
    return { id, made, fps: Number(text.slice(0, 400).match(/"fps":\s*(\d+)/)?.[1] ?? 30), mtime: (await stat(path.join(dir, f))).mtimeMs };
  }));
  const num = (id: string) => [Number(id.match(/\d+/)![0]), id.slice(-1)] as const;
  return takes.sort((a, b) => num(b.id)[0] - num(a.id)[0] || (num(a.id)[1] < num(b.id)[1] ? -1 : 1));
}

const BLANK = (name: string): Shot => ({
  name,
  about: '',
  camera: { viewH: 2.95, cx: 0, ground: 0.876 },
  set: {},
  motion: [{ text: 'A person walks forward and stops.', sec: 3 }],
  path: [{ t: 0, x: -2 }, { t: 2.6, x: 0 }],
  locks: [],
  samples: 3,
});

async function route(req: IncomingMessage, res: ServerResponse, url: string): Promise<true | void> {
  if (url === '/api/characters/job' && req.method === 'GET') return reply(res, 200, await kimodoStatus());
  if (url === '/api/characters/job/cancel' && req.method === 'POST') return reply(res, 200, { job: await cancelTakes() });

  const m = url.match(/^\/api\/characters\/([a-z0-9-]+)\/shots(?:\/([^/]+)(?:\/(generate|takes)(?:\/([^/]+))?)?)?$/);
  if (!m) throw fail(404, 'No such route.');
  const [, c, name, sub, take] = m;
  if (!CHARACTERS.includes(c)) throw fail(404, `No character ${c}.`);
  const body = async <T>() => (req.method === 'GET' ? {} : JSON.parse((await readBody(req)) || '{}')) as T;

  if (!name) {
    if (req.method === 'GET') {
      const dir = shotsDir(c);
      const names = existsSync(dir) ? (await readdir(dir)).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort() : [];
      return reply(res, 200, {
        shots: await Promise.all(names.map(async n => {
          const s = await readJson<Shot>(shotFile(c, n));
          const d = takesDir(c, n);
          const takes = existsSync(d) ? (await readdir(d)).filter(f => f.endsWith('.json')).length : 0;
          return { name: n, about: s.about ?? '', take: s.take ?? null, takes };
        })),
      });
    }
    if (req.method === 'POST') {
      const b = await body<{ name?: string; from?: string }>();
      const n = String(b.name ?? '').trim();
      if (!NAME.test(n)) throw fail(400, 'A shot name is lower-case letters, digits and dashes.');
      if (existsSync(shotFile(c, n))) throw fail(409, `There is a shot ${n} already.`);
      const shot = b.from ? { ...(await readShot(c, b.from)), name: n, take: undefined, locks: [] } : BLANK(n);
      await mkdir(shotsDir(c), { recursive: true });
      await writeJson(shotFile(c, n), shot);
      return reply(res, 200, { shot, takes: [] });
    }
    throw fail(405, 'GET or POST.');
  }

  if (!sub) {
    if (req.method === 'GET') return reply(res, 200, { shot: await readShot(c, name), takes: await takesOf(c, name) });
    if (req.method === 'PUT') {
      await readShot(c, name);
      const { shot } = await body<{ shot?: Shot }>();
      if (!shot || typeof shot !== 'object' || shot.name !== name) throw fail(400, 'Send {shot} with its own name.');
      await writeJson(shotFile(c, name), shot);
      return reply(res, 200, { ok: true });
    }
    throw fail(405, 'GET or PUT.');
  }

  if (sub === 'generate' && req.method === 'POST') {
    const shot = await readShot(c, name);
    const b = await body<{ samples?: number; steps?: number }>();
    const samples = b.samples == null ? undefined : Math.max(1, Math.min(6, Math.round(Number(b.samples))));
    const steps = b.steps == null ? undefined : Math.max(10, Math.min(200, Math.round(Number(b.steps))));
    const dir = takesDir(c, name);
    await mkdir(dir, { recursive: true });
    return reply(res, 200, { job: await startTakes(shot, dir, { samples, steps }) });
  }

  if (sub === 'takes' && take) {
    if (!TAKE.test(take)) throw fail(400, 'No such take.');
    const file = path.join(takesDir(c, name), `${take}.json`);
    if (!existsSync(file)) throw fail(404, `Shot ${name} has no take ${take}.`);
    if (req.method === 'GET') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(await readFile(file));
      return true;
    }
    if (req.method === 'DELETE') {
      const shot = await readShot(c, name);
      if ((shot.locks ?? []).some(l => l.take === take)) throw fail(409, `A kept range of the shot reads take ${take}: remove it first.`);
      await rm(file, { force: true });
      await rm(file.replace(/\.json$/, '.npz'), { force: true });
      if (shot.take === take) {
        delete shot.take;
        await writeJson(shotFile(c, name), shot);
      }
      return reply(res, 200, { ok: true });
    }
  }
  throw fail(404, 'No such route.');
}

export function charactersApi(): Plugin {
  return {
    name: 'cs-motion-characters',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/api/characters/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (!await route(req, res, url)) next();
        } catch (e) {
          const err = e as Error & { status?: number };
          reply(res, err.status ?? 500, { error: err.message });
        }
      });
    },
  };
}
