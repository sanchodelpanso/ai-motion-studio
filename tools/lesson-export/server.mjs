// The export's own server: the lesson's live conversations at one address, and (for a website export) the site itself
// from the folder above. No framework: Node 18 or later, with the Anthropic SDK and zod (npm install here). Settings
// are talk.json's; the environment wins where it says:
//   PORT (8080) · TALK_ROUTE (the address the page posts to) · ALLOW_ORIGIN (pages on other sites that may call it: an
//   origin, several separated by commas, or *) · TALK_MODEL · TALK_EFFORT · the Anthropic key (ANTHROPIC_API_KEY, or
//   the variable talk.json's keyEnv names)
//   npm start
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { talk } from './talk.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONFIG = JSON.parse(readFileSync(path.join(HERE, 'talk.json'), 'utf8'));
const PORT = Number(process.env.PORT) || 8080;
const ROUTE = process.env.TALK_ROUTE || CONFIG.route;
const ORIGINS = (process.env.ALLOW_ORIGIN ?? CONFIG.origins ?? '').split(',').map(s => s.trim()).filter(Boolean);
/** The site beside this folder, when the export is a website (a library's page is the host's). */
const SITE = existsSync(path.join(HERE, '..', 'index.html')) ? path.resolve(HERE, '..') : null;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.exr': 'application/octet-stream',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

/** Lines by address in the last ten minutes: a page left open is not a meter left running. */
const calls = new Map();
function tooMany(ip) {
  const now = Date.now(), recent = (calls.get(ip) ?? []).filter(t => now - t < 600_000);
  if (recent.length >= (CONFIG.perTenMinutes ?? 60)) return true;
  calls.set(ip, [...recent, now]);
  return false;
}

function cors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return;
  if (ORIGINS.includes('*') || ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', ORIGINS.includes('*') ? '*' : origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}
const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

async function readJson(req) {
  let size = 0; const parts = [];
  for await (const c of req) { size += c.length; if (size > 64_000) throw Object.assign(new Error('That is too much to send.'), { status: 413 }); parts.push(c); }
  return JSON.parse(Buffer.concat(parts).toString('utf8') || '{}');
}

function serveFile(req, res, pathname) {
  if (!SITE) return json(res, 404, { error: 'Not found' });
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return json(res, 400, { error: 'Bad address' }); }
  const file = path.join(SITE, path.normalize(rel).replace(/^([/\\])+/, ''));
  if (!file.startsWith(SITE) || file.startsWith(HERE)) return json(res, 404, { error: 'Not found' });
  let target = file;
  try { if (statSync(target).isDirectory()) target = path.join(target, 'index.html'); } catch { return json(res, 404, { error: 'Not found' }); }
  if (!existsSync(target)) return json(res, 404, { error: 'Not found' });
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(target).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': target.endsWith('.html') ? 'no-cache' : 'public, max-age=3600' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(target).pipe(res);
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://lesson');
  if (pathname === ROUTE) {
    cors(req, res);
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (req.method !== 'POST') return json(res, 405, { error: 'Send the conversation with POST.' });
    const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').split(',')[0].trim();
    if (tooMany(ip)) return json(res, 429, { error: 'Too many lines in a short time: wait a minute.' });
    try { return json(res, 200, await talk(await readJson(req))); }
    catch (e) {
      if (!e.status) console.error('[talk]', e);
      return json(res, e.status ?? (e instanceof SyntaxError ? 400 : 500), { error: e.status ? e.message : 'The character could not answer.' });
    }
  }
  if (req.method === 'GET' || req.method === 'HEAD') return serveFile(req, res, pathname);
  json(res, 404, { error: 'Not found' });
}).listen(PORT, () => {
  console.log(`${SITE ? 'The lesson' : 'The conversation server'} on http://localhost:${PORT}${SITE ? '/' : ROUTE}`);
  const keyEnv = CONFIG.keyEnv || 'ANTHROPIC_API_KEY';
  if (!process.env[keyEnv] && !process.env.ANTHROPIC_AUTH_TOKEN) console.warn(`No ${keyEnv} in the environment: the conversations answer only if the Anthropic SDK finds credentials of its own.`);
});
