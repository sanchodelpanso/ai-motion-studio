// dist/ served as any static host would, with nothing of the studio running.
//   node --import tsx showcases/spike/serve.ts [--port 5391] [--csp]
// --csp sends Content-Security-Policy: script-src 'self' (a site that forbids eval and other origins' scripts).
// Every request is logged, so what the lesson asks for is plain (check A5).
import { createServer, type Server } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
export const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');

export function serve(opts: { port: number; csp?: boolean; log?: (line: string) => void }): Promise<Server> {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x'), rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.join(DIST, path.normalize(rel));
    if (!file.startsWith(DIST)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', ...(opts.csp && { 'Content-Security-Policy': "script-src 'self'" }) });
      res.end(body);
      opts.log?.(`200 ${rel}`);
    } catch { res.writeHead(404).end(); opts.log?.(`404 ${rel}`); }
  });
  return new Promise(ok => server.listen(opts.port, '127.0.0.1', () => ok(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2), at = args.indexOf('--port'), port = at >= 0 ? Number(args[at + 1]) : 5391, csp = args.includes('--csp');
  await serve({ port, csp, log: l => console.log(l) });
  console.log(`dist served at http://127.0.0.1:${port}/${csp ? "  (Content-Security-Policy: script-src 'self')" : ''}`);
}
