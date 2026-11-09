// The long video as it went up to YouTube, against the board it was cut from. The upload is a list of pieces played in
// order: stretches of the board (seconds of the board's clock), and footage that is only on YouTube (an intro made
// elsewhere, a sponsor read, an end screen) that the board has no picture for. Everything read from YouTube is on the
// upload's clock (retention points, chapter timestamps); these turn its seconds into the board's and back, so the
// metrics land on what the board shows there. Also: the video and its numbers as they are kept, read from the YouTube
// Data and Analytics APIs (tools/youtube-api.ts).
import { youtubeTime, type YoutubeChapter } from './youtube.ts';

/** A stretch of the board, in board seconds. */
export interface BoardPiece { from: number; to: number }
/** Seconds of footage only on YouTube: nothing of the board plays there. */
export interface ExtraPiece { extra: number; label?: string }
export type UploadPiece = BoardPiece | ExtraPiece;

export const MAX_PIECES = 40;
/** A difference between the edits and YouTube's own length past this is worth a warning (YouTube rounds to the second). */
export const LENGTH_SLACK = 1.5;

export const isBoardPiece = (p: UploadPiece): p is BoardPiece => 'from' in p;

/** The pieces kept for an upload: the list when one is set, else one stretch from `offset` (the older setup). */
export function piecesOf(setup: { offset?: number; length?: number; pieces?: UploadPiece[] }, duration: number): UploadPiece[] {
  if (setup.pieces?.length) return setup.pieces;
  const from = Math.max(0, setup.offset ?? 0);
  return [{ from, to: Math.min(duration, from + (setup.length ?? duration - from)) }];
}

/** How long the upload runs, all its pieces end to end. */
export const uploadLength = (pieces: UploadPiece[]) => pieces.reduce((n, p) => n + (isBoardPiece(p) ? p.to - p.from : p.extra), 0);

/** Each piece with where it starts and ends on YouTube's clock. */
export function placed(pieces: UploadPiece[]): { piece: UploadPiece; start: number; end: number }[] {
  let at = 0;
  return pieces.map(piece => { const start = at; at += isBoardPiece(piece) ? piece.to - piece.from : piece.extra; return { piece, start, end: at }; });
}

/** Where board second `t` plays on YouTube, or null when it was cut. The first piece that plays it wins. */
export function toYoutube(pieces: UploadPiece[], t: number): number | null {
  const all = placed(pieces);
  for (const { piece, start } of all) if (isBoardPiece(piece) && t >= piece.from && t < piece.to) return start + t - piece.from;
  const last = all.findLast(x => isBoardPiece(x.piece));
  return last && Math.abs(t - (last.piece as BoardPiece).to) < 1e-6 ? last.end : null;
}

/** The board second at YouTube second `y`, or null inside footage only on YouTube (or past the end). */
export function toBoard(pieces: UploadPiece[], y: number): number | null {
  const all = placed(pieces);
  for (const { piece, start, end } of all) if (y >= start && (y < end || (y === end && piece === all.at(-1)?.piece))) return isBoardPiece(piece) ? piece.from + y - start : null;
  return null;
}

/** The board second nearest YouTube second `y`: inside footage only on YouTube, where the board picks up again (or left off). */
export function boardNear(pieces: UploadPiece[], y: number): number {
  const exact = toBoard(pieces, y);
  if (exact !== null) return exact;
  const all = placed(pieces), after = all.find(x => x.start >= y && isBoardPiece(x.piece)), before = all.findLast(x => x.end <= y && isBoardPiece(x.piece));
  return after ? (after.piece as BoardPiece).from : before ? (before.piece as BoardPiece).to : 0;
}

/** The board spans that are not on YouTube, in board order: what was cut. */
export function cutsOf(pieces: UploadPiece[], duration: number): BoardPiece[] {
  const kept = pieces.filter(isBoardPiece).map(p => ({ ...p })).sort((a, b) => a.from - b.from), cuts: BoardPiece[] = [];
  let at = 0;
  for (const p of kept) { if (p.from - at > 0.05) cuts.push({ from: at, to: p.from }); at = Math.max(at, p.to); }
  if (duration - at > 0.05) cuts.push({ from: at, to: duration });
  return cuts;
}

/** A board span's parts as they play on YouTube (several when edits cut through it, none when it was cut). */
export function spanOnYoutube(pieces: UploadPiece[], from: number, to: number): { start: number; end: number }[] {
  return placed(pieces).flatMap(({ piece, start }) => {
    if (!isBoardPiece(piece)) return [];
    const a = Math.max(from, piece.from), b = Math.min(to, piece.to);
    return b - a > 0.01 ? [{ start: start + a - piece.from, end: start + b - piece.from }] : [];
  });
}

/** The upload with board span `from`–`to` taken out of every piece that plays it. */
export function cutSpan(pieces: UploadPiece[], from: number, to: number): UploadPiece[] {
  return pieces.flatMap(p => {
    if (!isBoardPiece(p) || to <= p.from || from >= p.to) return [p];
    return [{ from: p.from, to: from }, { from: to, to: p.to }].filter(x => x.to - x.from > 0.05);
  });
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/** Pieces as sent: board stretches inside the board, footage of a positive length; an error in words when not. */
export function normalizePieces(raw: unknown, duration: number): UploadPiece[] {
  if (!Array.isArray(raw) || !raw.length || raw.length > MAX_PIECES) throw new Error(`pieces is a list of 1 to ${MAX_PIECES}: {from, to} board seconds, or {extra: seconds, label?} for footage only on YouTube.`);
  const out = raw.map((p, i): UploadPiece => {
    const o = p && typeof p === 'object' ? p as Record<string, unknown> : {};
    if (typeof o.extra === 'number') {
      if (!(o.extra > 0 && o.extra <= 3600)) throw new Error(`Piece ${i + 1}: extra is the footage's seconds, more than 0.`);
      const label = typeof o.label === 'string' ? o.label.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
      return { extra: round(o.extra), ...(label && { label }) };
    }
    if (typeof o.from !== 'number' || typeof o.to !== 'number' || !Number.isFinite(o.from) || !Number.isFinite(o.to)) throw new Error(`Piece ${i + 1}: give from and to (board seconds), or extra.`);
    const from = Math.max(0, o.from), to = Math.min(duration, o.to);
    if (to - from < 0.1) throw new Error(`Piece ${i + 1}: ${o.from}–${o.to} s is not a stretch of this ${duration.toFixed(1)} s board.`);
    return { from: round(from), to: round(to) };
  });
  if (!out.some(isBoardPiece)) throw new Error('The upload needs at least one stretch of the board.');
  return out;
}

/** Why the edits and YouTube disagree about the upload's length, or nothing. */
export function lengthProblem(pieces: UploadPiece[], youtubeSeconds: number | undefined): string {
  if (!youtubeSeconds) return '';
  const ours = uploadLength(pieces), off = ours - youtubeSeconds;
  return Math.abs(off) <= LENGTH_SLACK ? '' : `YouTube says the video runs ${youtubeTime(youtubeSeconds)}; the board with these edits runs ${youtubeTime(ours)} (${off > 0 ? `${off.toFixed(1)} s longer` : `${(-off).toFixed(1)} s shorter`}). Retention lands on the wrong moments until they match.`;
}

/**
 * The board's chapters at their times on YouTube. A chapter whose start was cut starts at the first of it that plays;
 * one cut whole is left out. The first is moved to 0:00, as YouTube needs.
 */
export function chaptersOnYoutube(chapters: YoutubeChapter[], pieces: UploadPiece[], duration: number): YoutubeChapter[] {
  const out: YoutubeChapter[] = [];
  chapters.forEach((c, i) => {
    const end = chapters[i + 1]?.start ?? duration, parts = spanOnYoutube(pieces, c.start, end);
    if (parts.length) out.push({ ...c, start: Math.min(...parts.map(p => p.start)) });
  });
  out.sort((a, b) => a.start - b.start);
  if (out.length) out[0] = { ...out[0], start: 0 };
  return out;
}

/** A video's id from what is pasted: a watch, youtu.be, Shorts, live or Studio link, or the 11-character id itself. */
export function youtubeId(text: string): string | null {
  const s = text.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  let url: URL;
  try { url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
  const host = url.hostname.replace(/^(www|m|music)\./, ''), id = (v: string | null | undefined) => v && /^[\w-]{11}$/.test(v) ? v : null;
  if (host === 'youtu.be') return id(url.pathname.split('/')[1]);
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') return id(url.searchParams.get('v')) ?? id(/^\/(?:shorts|live|embed|v)\/([\w-]{11})/.exec(url.pathname)?.[1]);
  if (host === 'studio.youtube.com') return id(/\/video\/([\w-]{11})/.exec(url.pathname)?.[1]);
  return null;
}

// ---- What YouTube says about a video ----

/** A video on the channel, as the Data API lists it. */
export interface YoutubeVideo { id: string; title: string; publishedAt: string; seconds: number; thumbnail?: string; privacy?: string; /** In upload lists: its views then. */ views?: number }

/** A video's numbers. `live` is the Data API's (minutes behind); `totals` and `days` are the Analytics API's, 2–3 days behind. */
export interface YoutubeStats {
  fetched: number;
  live: { views: number; likes: number; comments: number };
  totals?: {
    views: number; minutes: number; averageSeconds: number; averagePercent: number; likes: number; comments: number; shares: number;
    subscribersGained: number; subscribersLost: number;
    /** Thumbnail impressions and their click-through rate (0–1), where the API gives them. */
    impressions?: number; ctr?: number;
  };
  /** Views and minutes watched a day, oldest first. */
  days?: { day: string; views: number; minutes: number }[];
  /** The last day the Analytics numbers include. */
  through?: string;
  /** Why something could not be read (the rest still was). */
  note?: string;
}

/** A Short linked to its upload: the video, its numbers, and its retention at YouTube's 100 points (percent). */
export interface ShortOnYoutube { video: YoutubeVideo; stats?: YoutubeStats; retention?: number[]; relative?: number[] }

/** "PT1H2M3.5S" → 3723.5. */
export function isoSeconds(text: string): number {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(text ?? '');
  return m ? Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0) : 0;
}

/** 12345 → "12.3K", as YouTube shows counts. */
export function compact(n: number): string {
  if (n < 1000) return String(Math.round(n));
  if (n < 1e6) return `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace(/\.0$/, '')}M`;
}
