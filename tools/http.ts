// What every route of the app's API answers with and reads: JSON replies, errors that carry their status, request
// bodies, and the rule that only the studio's own pages may ask.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { modelContext } from './model-context.ts';

const MAX_BODY = 100_000_000;

/** A JSON answer, never cached. True, so a route can return it to say it answered. */
export function reply(res: ServerResponse, status: number, body: unknown): true {
  if (res.headersSent) { res.end(); return true; }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(withoutEarlierCode(body)));
  return true;
}

type Drawings = { looks2d: { scenes?: Record<string, { earlier?: { code?: string }[] }> }[]; scenes: unknown[] };
const isBoard = (v: unknown): v is Drawings => !!v && typeof v === 'object' && Array.isArray((v as Drawings).looks2d) && Array.isArray((v as Drawings).scenes);
const slimmed = (doc: Drawings): Drawings => ({
  ...doc,
  looks2d: doc.looks2d.map(l => l.scenes ? { ...l, scenes: Object.fromEntries(Object.entries(l.scenes).map(([id, s]) => [id, s.earlier?.length ? { ...s, earlier: s.earlier.map(({ code: _, ...e }) => e) } : s])) } : l),
});

/**
 * A board in an answer carries its scenes' earlier drawings without their code: that code is most of a big board (123
 * of 153 MB on 2026-10-28), and the page reads the board again after every save, which ran it out of memory. One
 * earlier drawing's code is GET …/look2d/earlier.
 */
function withoutEarlierCode(body: unknown): unknown {
  if (isBoard(body)) return slimmed(body);
  const doc = (body as { doc?: unknown } | null)?.doc;
  return isBoard(doc) ? { ...(body as object), doc: slimmed(doc) } : body;
}

/** An error the API answers with this status. */
export const fail = (status: number, message: string) => Object.assign(new Error(message), { status });

/** A group of routes: it answers a request it has a route for and returns true, or returns false for the next group. */
export type Routes = (req: IncomingMessage, res: ServerResponse, url: string, query: string | undefined) => Promise<boolean>;

export function readBody(req: IncomingMessage, maxBody = MAX_BODY): Promise<string> {
  const context = modelContext.getStore();
  return new Promise((resolve, reject) => {
    let size = 0;
    let exceeded = false;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      if (exceeded) return;
      size += chunk.length;
      if (size > maxBody) {
        exceeded = true;
        reject(new Error(`Request exceeded ${Math.round(maxBody / 1_000_000)}MB size limit.`));
        req.resume(); // drain incoming chunks so the socket isn't abruptly terminated with TCP RST / EPIPE
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (exceeded) return;
      const text = Buffer.concat(chunks).toString('utf8');
      if (context && !context.board) {
        try { const body = JSON.parse(text); if (typeof body?.board === 'string') context.board = body.board; } catch { /* caller validates JSON */ }
      }
      resolve(text);
    });
    req.on('error', err => {
      if (!exceeded) reject(err);
    });
  });
}

export function readBinaryBody(req: IncomingMessage, maxBody = 350_000_000): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let exceeded = false;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      if (exceeded) return;
      size += chunk.length;
      if (size > maxBody) {
        exceeded = true;
        reject(new Error(`Upload exceeded ${Math.round(maxBody / 1_000_000)}MB size limit.`));
        req.resume(); // drain stream to preserve clean connection
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (exceeded) return;
      resolve(Buffer.concat(chunks));
    });
    req.on('error', err => {
      if (!exceeded) reject(err);
    });
  });
}

/** Runs cost the user's usage and write files, so only pages served by this studio may ask for them. */
export function sameOrigin(req: IncomingMessage) {
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}
