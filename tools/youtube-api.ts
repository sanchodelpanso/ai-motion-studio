// The creator's YouTube channel, read through Google's APIs: the Data API (the channel's uploads, a video's length and
// its live view, like and comment counts) and the Analytics API (watch time, average view, shares, subscribers, views
// a day, and audience retention at YouTube's 100 points, the same curve Studio exports). Read-only.
//
// Sign-in is Google's OAuth for desktop apps: the creator makes an OAuth client ("Desktop app") in their own Google
// Cloud project with the YouTube Data API v3 and the YouTube Analytics API turned on, and gives its ID and secret once.
// "Connect" opens Google's consent page in the browser; Google sends it back to this process on 127.0.0.1 (any port is
// allowed for a desktop client), with PKCE and a one-time state. The client and the refresh token live beside the
// other API keys in the app's data directory (tools/api-keys.ts), owner-only, and never reach the page.
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { open, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { isoSeconds, type YoutubeStats, type YoutubeVideo } from '../src/storyboard/upload.ts';
import { API_PORT } from './api-process.ts';
import { getAppAuthDir } from './cli-binaries.ts';
import { fail } from './http.ts';

export const UPLOAD_SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
/** Editing a published video's title, description and tags (videos.update): the upload permission does not cover it. */
export const EDIT_SCOPE = 'https://www.googleapis.com/auth/youtube.force-ssl';
const SCOPES = ['https://www.googleapis.com/auth/youtube.readonly', 'https://www.googleapis.com/auth/yt-analytics.readonly', UPLOAD_SCOPE, EDIT_SCOPE];
const DATA = 'https://www.googleapis.com/youtube/v3';
const ANALYTICS = 'https://youtubeanalytics.googleapis.com/v2/reports';
export const CALLBACK_PATH = '/api/youtube/callback';

interface Client { clientId: string; clientSecret: string }
interface Token { refresh: string; access?: string; expires?: number; channel?: { id: string; title: string; thumbnail?: string }; connected: number; /** What Google allowed. */ scopes?: string[] }

export interface YoutubeConnection {
  /** An OAuth client is set: its ID's end, to tell which. */
  client: { set: boolean; id?: string };
  connected: boolean;
  /** The sign-in allows uploads (older sign-ins were read-only: connect again). */
  canUpload: boolean;
  channel?: { id: string; title: string; thumbnail?: string };
  /** The address Google sends the sign-in back to (a desktop client accepts it as it is). */
  redirect: string;
}

const dir = () => getAppAuthDir('youtube');
const file = (name: string) => path.join(dir(), name);
function readJson<T>(name: string): T | null {
  try { return existsSync(file(name)) ? JSON.parse(readFileSync(file(name), 'utf8')) as T : null; } catch { return null; }
}
function writeJson(name: string, value: unknown) {
  writeFileSync(file(name), JSON.stringify(value, null, 2), { mode: 0o600 });
  chmodSync(file(name), 0o600);
}
const client = () => readJson<Client>('client.json');
const token = () => readJson<Token>('token.json');
const redirectUri = () => `http://127.0.0.1:${API_PORT}${CALLBACK_PATH}`;

export function connection(): YoutubeConnection {
  const c = client(), t = token();
  return { client: { set: !!c, ...(c && { id: `…${c.clientId.split('.')[0].slice(-6)}` }) }, connected: !!(c && t?.refresh), canUpload: !!(c && t?.refresh && t.scopes?.includes(UPLOAD_SCOPE)), ...(t?.channel && { channel: t.channel }), redirect: redirectUri() };
}

/**
 * Saves the OAuth client: the JSON Google gives to download ({installed: {client_id, client_secret}}), or its ID and
 * secret. A new client ends the sign-in made with the old one.
 */
export function saveClient(body: { json?: unknown; clientId?: unknown; clientSecret?: unknown }): YoutubeConnection {
  let id = body.clientId, secret = body.clientSecret;
  if (typeof body.json === 'string' && body.json.trim()) {
    let parsed: Record<string, Record<string, unknown>>;
    try { parsed = JSON.parse(body.json); } catch { throw fail(400, 'That is not the JSON file Google gives for an OAuth client.'); }
    const inner = parsed.installed ?? parsed.web;
    if (parsed.web && !parsed.installed) throw fail(400, 'That is a "Web application" client. Make one of type "Desktop app": Google accepts its sign-in back on this computer at any port.');
    id = inner?.client_id; secret = inner?.client_secret;
  }
  if (typeof id !== 'string' || !/\.apps\.googleusercontent\.com$/.test(id.trim())) throw fail(400, 'The client ID ends in .apps.googleusercontent.com.');
  if (typeof secret !== 'string' || secret.trim().length < 8) throw fail(400, 'Give the client secret too (it starts with GOCSPX-).');
  if (client()?.clientId !== id.trim()) rmSync(file('token.json'), { force: true });
  writeJson('client.json', { clientId: id.trim(), clientSecret: secret.trim() } satisfies Client);
  return connection();
}

export function forgetClient(): YoutubeConnection {
  rmSync(file('client.json'), { force: true });
  rmSync(file('token.json'), { force: true });
  return connection();
}

// ---- Sign-in ----

const pending = new Map<string, { verifier: string; created: number }>();
const b64url = (b: Buffer) => b.toString('base64url');

/** Google's consent page for this client, with a one-time state and a PKCE challenge kept here for ten minutes. */
export function authUrl(): string {
  const c = client();
  if (!c) throw fail(409, 'Give the OAuth client first.');
  for (const [k, v] of pending) if (Date.now() - v.created > 10 * 60_000) pending.delete(k);
  const state = b64url(randomBytes(24)), verifier = b64url(randomBytes(48));
  pending.set(state, { verifier, created: Date.now() });
  const q = new URLSearchParams({
    client_id: c.clientId, redirect_uri: redirectUri(), response_type: 'code', scope: SCOPES.join(' '), access_type: 'offline', prompt: 'consent',
    include_granted_scopes: 'true', state, code_challenge: b64url(createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

async function tokenCall(params: Record<string, string>) {
  const c = client();
  if (!c) throw fail(409, 'Give the OAuth client first.');
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, ...params }) });
  const body = await res.json().catch(() => ({})) as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error?: string; error_description?: string };
  if (!res.ok || !body.access_token) throw Object.assign(new Error(body.error_description || body.error || `Google answered ${res.status}.`), { status: res.status === 400 || res.status === 401 ? 401 : 502, reason: body.error });
  return body;
}

/** The end of the sign-in: Google's code for a refresh token, kept with the channel it reads. */
export async function finishAuth(code: string, state: string): Promise<YoutubeConnection> {
  const p = pending.get(state);
  pending.delete(state);
  if (!p) throw fail(400, 'This sign-in was not started here, or took longer than ten minutes: press Connect again.');
  const t = await tokenCall({ code, code_verifier: p.verifier, grant_type: 'authorization_code', redirect_uri: redirectUri() });
  if (!t.refresh_token) throw fail(400, 'Google gave no refresh token: remove the app\'s access at myaccount.google.com/permissions and connect again.');
  writeJson('token.json', { refresh: t.refresh_token, access: t.access_token, expires: Date.now() + (t.expires_in ?? 3600) * 1000 - 60_000, connected: Date.now(), ...(t.scope && { scopes: t.scope.split(' ') }) } satisfies Token);
  const me = await data<{ items?: { id: string; snippet: { title: string; thumbnails?: Record<string, { url: string }> } }[] }>('channels', { part: 'snippet', mine: 'true' });
  const ch = me.items?.[0];
  if (!ch) { rmSync(file('token.json'), { force: true }); throw fail(400, 'That Google account has no YouTube channel. If the channel is a Brand Account, pick the channel itself when Google asks which account.'); }
  writeJson('token.json', { ...token()!, channel: { id: ch.id, title: ch.snippet.title, thumbnail: ch.snippet.thumbnails?.default?.url } });
  return connection();
}

/** Ends the sign-in here and asks Google to revoke it. */
export async function disconnect(): Promise<YoutubeConnection> {
  const t = token();
  rmSync(file('token.json'), { force: true });
  if (t?.refresh) await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(t.refresh)}`, { method: 'POST' }).catch(() => undefined);
  return connection();
}

async function accessToken(): Promise<string> {
  const t = token();
  if (!client() || !t?.refresh) throw fail(409, 'Connect YouTube first (YouTube tab).');
  if (t.access && (t.expires ?? 0) > Date.now()) return t.access;
  try {
    const r = await tokenCall({ refresh_token: t.refresh, grant_type: 'refresh_token' });
    writeJson('token.json', { ...t, access: r.access_token, expires: Date.now() + (r.expires_in ?? 3600) * 1000 - 60_000, ...(r.scope && { scopes: r.scope.split(' ') }) });
    return r.access_token!;
  } catch (e) {
    if ((e as { reason?: string }).reason === 'invalid_grant') {
      rmSync(file('token.json'), { force: true });
      throw fail(401, 'Google ended the YouTube sign-in: connect again. (While the OAuth consent screen is in "Testing", Google ends sign-ins after 7 days; publish it to keep them.)');
    }
    throw e;
  }
}

async function call<T>(url: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { authorization: `Bearer ${await accessToken()}` } });
    if (res.status === 401 && !attempt) { const t = token(); if (t) writeJson('token.json', { ...t, expires: 0 }); continue; }
    const body = await res.json().catch(() => ({})) as { error?: { message?: string; errors?: { reason?: string }[] } };
    if (!res.ok) {
      const reason = body.error?.errors?.[0]?.reason, message = (body.error?.message ?? `YouTube answered ${res.status}.`).replace(/<[^>]+>/g, '');
      throw Object.assign(new Error(reason === 'accessNotConfigured' || /has not been used|is disabled/.test(message) ? `${message} Turn the API on in the Google Cloud project of the OAuth client.` : message), { status: res.status === 403 || res.status === 404 ? res.status : 502 });
    }
    return body as T;
  }
}
const data = <T>(what: string, q: Record<string, string>) => call<T>(`${DATA}/${what}?${new URLSearchParams(q)}`);

interface Report { columnHeaders?: { name: string }[]; rows?: (string | number)[][] }
const report = (q: Record<string, string>) => call<Report>(`${ANALYTICS}?${new URLSearchParams({ ids: 'channel==MINE', ...q })}`);
/** A report's rows as objects by column name. */
const rowsOf = (r: Report) => (r.rows ?? []).map(row => Object.fromEntries((r.columnHeaders ?? []).map((h, i) => [h.name, row[i]])) as Record<string, number | string>);

// ---- Videos ----

interface VideoItem {
  id: string;
  snippet: { title: string; publishedAt: string; channelId: string; thumbnails?: Record<string, { url: string }> };
  contentDetails: { duration: string };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
  status?: { privacyStatus?: string };
}
const videoOf = (v: VideoItem): YoutubeVideo => ({
  id: v.id, title: v.snippet.title, publishedAt: v.snippet.publishedAt, seconds: isoSeconds(v.contentDetails.duration),
  ...((v.snippet.thumbnails?.medium ?? v.snippet.thumbnails?.default) && { thumbnail: (v.snippet.thumbnails.medium ?? v.snippet.thumbnails.default).url }),
  ...(v.status?.privacyStatus && { privacy: v.status.privacyStatus }),
}) as YoutubeVideo;

/** The channel's latest uploads, newest first. */
export async function listUploads(): Promise<YoutubeVideo[]> {
  const ch = await data<{ items?: { contentDetails: { relatedPlaylists: { uploads: string } } }[] }>('channels', { part: 'contentDetails', mine: 'true' });
  const uploads = ch.items?.[0]?.contentDetails.relatedPlaylists.uploads;
  if (!uploads) return [];
  const list = await data<{ items?: { contentDetails: { videoId: string } }[] }>('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '50' });
  const ids = (list.items ?? []).map(i => i.contentDetails.videoId);
  if (!ids.length) return [];
  const videos = await data<{ items?: VideoItem[] }>('videos', { part: 'snippet,contentDetails,status,statistics', id: ids.join(',') });
  return (videos.items ?? []).map(v => ({ ...videoOf(v), views: Number(v.statistics?.viewCount ?? 0) || 0 })).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** One of the channel's own videos, with its live counts; refused for another channel's (YouTube gives no Analytics for it). */
export async function ownVideo(id: string): Promise<{ video: YoutubeVideo; live: YoutubeStats['live'] }> {
  const r = await data<{ items?: VideoItem[] }>('videos', { part: 'snippet,contentDetails,statistics,status', id });
  const v = r.items?.[0];
  if (!v) throw fail(404, `No YouTube video ${id} (or it is private to another account).`);
  const mine = token()?.channel?.id;
  if (mine && v.snippet.channelId !== mine) throw fail(403, `“${v.snippet.title}” is on another channel: YouTube gives Analytics only for the connected channel's own videos.`);
  const n = (s?: string) => Number(s ?? 0) || 0;
  return { video: videoOf(v), live: { views: n(v.statistics?.viewCount), likes: n(v.statistics?.likeCount), comments: n(v.statistics?.commentCount) } };
}

const day = (d: Date) => d.toISOString().slice(0, 10);
/** Analytics days run on Pacific time: from the day before the upload, so its first hours are in. */
const span = (video: YoutubeVideo) => ({ startDate: day(new Date(Date.parse(video.publishedAt) - 86_400_000)), endDate: day(new Date()) });

/** Retention at the 100 points, percent, and the relative retention (0–1) where YouTube gives it. */
async function retention(video: YoutubeVideo, filter = ''): Promise<{ values: number[]; relative?: number[] } | null> {
  const q = { ...span(video), dimensions: 'elapsedVideoTimeRatio', filters: `video==${video.id}${filter}`, sort: 'elapsedVideoTimeRatio' };
  let rows: Record<string, number | string>[];
  try { rows = rowsOf(await report({ ...q, metrics: 'audienceWatchRatio,relativeRetentionPerformance' })); }
  catch { rows = rowsOf(await report({ ...q, metrics: 'audienceWatchRatio' })); }
  if (!rows.length) return null;
  const values = Array(100).fill(0) as number[], relative = Array(100).fill(0) as number[];
  let hasRelative = false;
  for (const r of rows) {
    const p = Math.round(Number(r.elapsedVideoTimeRatio) * 100) - 1;
    if (p < 0 || p > 99) continue;
    values[p] = Math.round(Number(r.audienceWatchRatio) * 10000) / 100;
    if (r.relativeRetentionPerformance !== undefined) { relative[p] = Math.round(Number(r.relativeRetentionPerformance) * 1000) / 1000; hasRelative = true; }
  }
  return { values, ...(hasRelative && { relative }) };
}

/** The curves Studio's retention export has that the API can give: everyone, organic traffic, subscribed or not. */
const AUDIENCES: [name: string, filter: string][] = [['All', ''], ['Organic', ';audienceType==ORGANIC'], ['Subscribed', ';subscribedStatus==SUBSCRIBED'], ['Not subscribed', ';subscribedStatus==UNSUBSCRIBED']];

export interface VideoMetrics { video: YoutubeVideo; stats: YoutubeStats; curves: { name: string; values: number[]; relative?: number[] }[] }

/**
 * Everything read for one video: its live counts, the Analytics totals and views a day, and its retention by audience
 * (`audiences: false` for the one curve, as for a Short). What YouTube refuses is noted, and the rest is still kept.
 */
export async function videoMetrics(id: string, { audiences = true } = {}): Promise<VideoMetrics> {
  const { video, live } = await ownVideo(id), dates = span(video), filters = `video==${id}`, notes: string[] = [];
  const soft = <T>(what: string, p: Promise<T>) => p.catch(e => { notes.push(`${what}: ${(e as Error).message}`); return null; });
  const [totals, impressions, days, ...curves] = await Promise.all([
    soft('totals', report({ ...dates, filters, metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,comments,shares,subscribersGained,subscribersLost' })),
    report({ ...dates, filters, metrics: 'videoThumbnailImpressions,videoThumbnailImpressionsClickRate' }).catch(() => null),
    soft('views a day', report({ ...dates, filters, dimensions: 'day', sort: 'day', metrics: 'views,estimatedMinutesWatched' })),
    ...(audiences ? AUDIENCES : AUDIENCES.slice(0, 1)).map(([name, f]) => soft(`${name} retention`, retention(video, f)).then(c => c && { name, ...c })),
  ]);
  const t = totals && rowsOf(totals)[0], imp = impressions && rowsOf(impressions)[0], n = (v: unknown) => Number(v ?? 0) || 0;
  const perDay = days ? rowsOf(days).map(r => ({ day: String(r.day), views: n(r.views), minutes: n(r.estimatedMinutesWatched) })) : [];
  const stats: YoutubeStats = {
    fetched: Date.now(), live,
    // Analytics has a video only a day or more after upload: until then its totals come back as zeros, left out here.
    ...(t && n(t.views) > 0 && { totals: {
      views: n(t.views), minutes: n(t.estimatedMinutesWatched), averageSeconds: n(t.averageViewDuration), averagePercent: n(t.averageViewPercentage),
      likes: n(t.likes), comments: n(t.comments), shares: n(t.shares), subscribersGained: n(t.subscribersGained), subscribersLost: n(t.subscribersLost),
      ...(imp && imp.videoThumbnailImpressions !== undefined && { impressions: n(imp.videoThumbnailImpressions), ctr: n(imp.videoThumbnailImpressionsClickRate) / (n(imp.videoThumbnailImpressionsClickRate) > 1 ? 100 : 1) }),
    } }),
    ...(perDay.length && { days: perDay, through: perDay.at(-1)!.day }),
    ...(notes.length && { note: notes.join(' ').slice(0, 600) }),
  };
  return { video, stats, curves: curves.filter((c): c is NonNullable<typeof c> => !!c && c.values.some(v => v > 0)) };
}

// ---- Uploads ----

export interface UploadMeta { title: string; description: string; tags: string[]; privacy: 'private' | 'unlisted' | 'public'; categoryId?: string }
/** Pieces of 8 MiB (YouTube wants multiples of 256 KiB). */
const CHUNK = 32 * 256 * 1024;

async function googleError(res: Response): Promise<Error> {
  const body = await res.json().catch(() => ({})) as { error?: { message?: string; errors?: { reason?: string }[] } };
  const reason = body.error?.errors?.[0]?.reason, message = (body.error?.message ?? `YouTube answered ${res.status}.`).replace(/<[^>]+>/g, '');
  const hint = reason === 'insufficientPermissions' || /insufficient|scope/i.test(message) ? ' Connect YouTube again to allow uploads.'
    : reason === 'quotaExceeded' || reason === 'uploadLimitExceeded' ? ' YouTube\'s daily upload allowance for this project is used up: try again tomorrow.' : '';
  return Object.assign(new Error(`${message}${hint}`), { status: res.status === 403 || res.status === 400 ? res.status : 502 });
}

/** How much of a resumable upload YouTube has (the next byte to send), or the finished video when it has it all. */
async function uploadedSoFar(location: string, size: number): Promise<number | { id: string; status?: { privacyStatus?: string; uploadStatus?: string } }> {
  const res = await fetch(location, { method: 'PUT', headers: { authorization: `Bearer ${await accessToken()}`, 'content-range': `bytes */${size}` } });
  if (res.status === 308) { const range = res.headers.get('range'); return range ? Number(range.split('-')[1]) + 1 : 0; }
  if (res.ok) return await res.json() as { id: string };
  throw await googleError(res);
}

/**
 * Uploads an MP4 as a new video on the connected channel (YouTube's resumable upload): the details first, then the
 * file in pieces, saying how many bytes are in after each; a dropped piece is resumed from where YouTube has it.
 */
export async function uploadVideo(filePath: string, meta: UploadMeta, onProgress: (sent: number, total: number) => void, signal: AbortSignal): Promise<{ id: string; privacy?: string; uploadStatus?: string }> {
  if (!token()?.scopes?.includes(UPLOAD_SCOPE)) throw fail(403, 'Allow uploads first: connect YouTube again, and the app asks Google for the upload permission.');
  const size = (await stat(filePath)).size;
  const init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST', signal,
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json; charset=UTF-8', 'x-upload-content-length': String(size), 'x-upload-content-type': 'video/mp4' },
    body: JSON.stringify({ snippet: { title: meta.title, description: meta.description, tags: meta.tags, categoryId: meta.categoryId ?? '27' }, status: { privacyStatus: meta.privacy, selfDeclaredMadeForKids: false } }),
  });
  if (!init.ok) throw await googleError(init);
  const location = init.headers.get('location');
  if (!location) throw fail(502, 'YouTube gave no address to upload to.');
  const handle = await open(filePath, 'r');
  const done = (v: { id: string; status?: { privacyStatus?: string; uploadStatus?: string } }) => { onProgress(size, size); return { id: v.id, privacy: v.status?.privacyStatus, uploadStatus: v.status?.uploadStatus }; };
  try {
    let sent = 0, failures = 0;
    onProgress(0, size);
    for (;;) {
      if (signal.aborted) throw new Error('Stopped.');
      const end = Math.min(size, sent + CHUNK), piece = Buffer.alloc(end - sent);
      await handle.read(piece, 0, piece.length, sent);
      let res: Response | null = null;
      try {
        res = await fetch(location, { method: 'PUT', signal, headers: { authorization: `Bearer ${await accessToken()}`, 'content-range': `bytes ${sent}-${end - 1}/${size}` }, body: piece });
      } catch (e) { if (signal.aborted) throw e; }
      if (res?.status === 308) { const range = res.headers.get('range'); sent = range ? Number(range.split('-')[1]) + 1 : 0; failures = 0; onProgress(sent, size); continue; }
      if (res?.ok) return done(await res.json() as { id: string });
      // A dropped connection or YouTube's own trouble: ask where it got to and carry on from there.
      if ((!res || res.status >= 500) && ++failures <= 6) {
        await new Promise(r => setTimeout(r, 1500 * failures));
        const at = await uploadedSoFar(location, size);
        if (typeof at !== 'number') return done(at);
        sent = at; onProgress(sent, size);
        continue;
      }
      throw res ? await googleError(res) : new Error('The upload lost its connection to YouTube.');
    }
  } finally { await handle.close(); }
}

// ---- Editing a published video ----

/** What videos.update must be sent back whole: leaving a field out of the snippet clears it on YouTube. */
export interface VideoSnippet { title: string; description: string; tags?: string[]; categoryId: string; defaultLanguage?: string; defaultAudioLanguage?: string }

/** One of the channel's own videos' editable details, as YouTube has them now. */
export async function videoSnippet(id: string): Promise<VideoSnippet> {
  const r = await data<{ items?: { snippet: VideoSnippet & { channelId: string } }[] }>('videos', { part: 'snippet', id });
  const s = r.items?.[0]?.snippet;
  if (!s) throw fail(404, 'YouTube has no video with that id.');
  const mine = token()?.channel?.id;
  if (mine && s.channelId !== mine) throw fail(403, 'That video is on another channel.');
  const { title, description, tags, categoryId, defaultLanguage, defaultAudioLanguage } = s;
  return { title, description, categoryId, ...(tags && { tags }), ...(defaultLanguage && { defaultLanguage }), ...(defaultAudioLanguage && { defaultAudioLanguage }) };
}

/**
 * Changes a published video's title, description or tags; the rest of its snippet is read first and sent back as it was.
 * YouTube asks for its full "youtube" permission here (the upload permission is not enough): connect again if refused.
 */
export async function updateVideoSnippet(id: string, change: Partial<Pick<VideoSnippet, 'title' | 'description' | 'tags'>>): Promise<VideoSnippet> {
  if (!token()?.scopes?.includes(EDIT_SCOPE)) throw fail(403, 'Allow editing first: connect YouTube again, and the app asks Google for permission to edit your videos.');
  const snippet = { ...await videoSnippet(id), ...change };
  if (snippet.title.length > 100) throw fail(400, 'A YouTube title is at most 100 characters.');
  if (snippet.description.length > 5000) throw fail(400, 'A YouTube description is at most 5000 characters.');
  if ((snippet.tags ?? []).join(',').length > 500) throw fail(400, 'YouTube allows at most 500 characters of tags.');
  const res = await fetch(`${DATA}/videos?part=snippet`, {
    method: 'PUT', headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json; charset=UTF-8' },
    body: JSON.stringify({ id, snippet }),
  });
  if (!res.ok) throw await googleError(res);
  return videoSnippet(id);
}

/** Sets a video's custom thumbnail from a JPG or PNG of at most 2 MB (the channel must be verified for custom thumbnails). */
export async function setThumbnail(id: string, filePath: string): Promise<{ url?: string }> {
  const bytes = await readFile(filePath);
  if (bytes.length > 2 * 1024 * 1024) throw fail(400, 'YouTube takes thumbnails of at most 2 MB.');
  const type = /\.png$/i.test(filePath) ? 'image/png' : 'image/jpeg';
  const res = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(id)}&uploadType=media`, {
    method: 'POST', headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': type }, body: bytes,
  });
  if (!res.ok) throw await googleError(res);
  const body = await res.json() as { items?: { maxres?: { url: string }; high?: { url: string } }[] };
  return { url: body.items?.[0]?.maxres?.url ?? body.items?.[0]?.high?.url };
}

/** Where a video stands on YouTube: uploaded or processed (or why not), and who can see it. */
export async function videoState(id: string): Promise<{ uploadStatus?: string; privacy?: string; processing?: string; rejectionReason?: string; failureReason?: string }> {
  const r = await data<{ items?: { status?: { uploadStatus?: string; privacyStatus?: string; rejectionReason?: string; failureReason?: string }; processingDetails?: { processingStatus?: string } }[] }>('videos', { part: 'status,processingDetails', id });
  const v = r.items?.[0];
  if (!v) return {};
  return { uploadStatus: v.status?.uploadStatus, privacy: v.status?.privacyStatus, processing: v.processingDetails?.processingStatus, rejectionReason: v.status?.rejectionReason, failureReason: v.status?.failureReason };
}
