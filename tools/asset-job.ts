// A storyboard's assets on disk and the work on them, in the API process so a search carries on when the page
// closes. Proposing reads the script in one call. Finding searches the free sources for each accepted asset (and
// the web, with Claude), shows a model what came back, and keeps the picture it chooses; the others stay as
// candidates the creator can pick instead. Redrawing as a vector has a model trace a logo's picture as an SVG.
// Generating makes pictures on this Mac for an asset (tools/imagegen.ts), each seed a candidate, cut out of its ground.
// Files live in scenes/assets/<board>/, named after their asset; an asset keeps a few earlier files to go back to.
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { EngineId } from '../src/agents/engines.ts';
import type { ChatClient, ChatMessage } from '../src/agents/ollama.ts';
import {
  ASSET_PICK_SYSTEM, ASSET_PROPOSE_SYSTEM, ASSET_VECTOR_SYSTEM, MAX_EARLIER, assetFolder, assetId, assetPickPrompt, assetProposePrompt,
  assetVectorPrompt, colourSvg, defaultFormat, extractSvg, rankCandidates, readPick, readProposals, sanitizeSvg,
  GEN_KINDS_FRAME, GEN_MODEL, GENERATED_FOLDER, genPrompt,
  type AssetChange, type AssetDone, type AssetEngine, type AssetFindRequest, type AssetGenerateRequest, type AssetJob, type AssetJobKind, type AssetProposeRequest, type AssetStatus, type AssetVectorRequest,
} from '../src/storyboard/assets.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { ASSET_FORMATS, ASSET_ID, ASSET_KINDS, ASSET_STATUSES, BOARD_NAME, MAX_ASSET_FOLDER_CHARS, MAX_ASSET_FOLDERS, GEN_KINDS, type AssetCandidate, type AssetClip, type AssetFile, type AssetHow, type StoryAsset, type StoryboardDoc } from '../src/storyboard/types.ts';
import { cutOutPicture, generatePictures, genSize, imagegenReady } from './imagegen.ts';
import { fetchPicture, hasAlpha, pictureType, searchCandidates, webCandidates, type Fetcher } from './asset-sources.ts';
import { hold } from './busy.ts';
import { imageSize } from './image-store.ts';
import { explainFailure } from './limits.ts';
import { DATA_ROOT, SCENES_DIR } from './paths.ts';
import { readStoryboard, updateStoryboard } from './storyboard-store.ts';
import { fail } from './http.ts';
import { engineClient } from './engine-client.ts';

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** A picture a model reads: larger ones are left out of what it is shown. */
const MAX_SHOWN_BYTES = 4_000_000;
/** Assets searched at once. */
const AT_ONCE = 3;

function clientFor(engine: EngineId, effort: string | undefined, json: boolean): ChatClient { return engineClient(engine, { effort, json }); }

/** What the work reaches out with: the models and the web. Tests replace them. */
export const assetDeps: { client: typeof clientFor; fetch: Fetcher } = { client: clientFor, fetch: (url, init) => fetch(url, init) };

// ---------------------------------------------------------------------------------------------------------------
// Files

export const ASSETS_DIR = path.join(SCENES_DIR, 'assets');

export function boardAssetsDir(board: string) {
  if (!BOARD_NAME.test(board)) throw fail(400, `Invalid storyboard name "${board}".`);
  return path.join(ASSETS_DIR, board);
}

const EXT: Record<AssetFile['mime'], string> = { 'image/svg+xml': 'svg', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/**
 * Write a picture as a new file of asset `asset`: an SVG made safe (and given its brand colour), a PNG, JPEG or WebP
 * as it is. Refused when it is anything else or has no size.
 */
export async function writeAssetFile(board: string, asset: string, bytes: Buffer, how: AssetHow, extra: Partial<AssetFile> = {}, colour?: string): Promise<AssetFile> {
  if (!ASSET_ID.test(asset)) throw fail(400, `Invalid asset id "${asset}".`);
  const mime = pictureType(bytes);
  let body: Buffer, size: { width: number; height: number } | null;
  if (mime === 'image/svg+xml') {
    const safe = sanitizeSvg(bytes.toString('utf8'));
    body = Buffer.from(colour ? colourSvg(safe.svg, colour) : safe.svg);
    size = safe;
  } else if (mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp') {
    body = bytes;
    size = imageSize(bytes);
  } else throw fail(415, mime === 'image/gif' ? 'GIF pictures are not kept: use a PNG, JPEG, WebP or SVG.' : 'This is not a PNG, JPEG, WebP or SVG picture.');
  if (!size?.width || !size.height) throw fail(415, 'The picture\'s size cannot be read.');
  // A clip's sheet: its size is one frame's.
  if (extra.clip) size = { width: size.width / extra.clip.cols, height: size.height / Math.ceil(extra.clip.frames / extra.clip.cols) };
  const dir = boardAssetsDir(board);
  await mkdir(dir, { recursive: true });
  const file = `${asset}-${Date.now().toString(36)}.${EXT[mime]}`;
  await writeFile(path.join(dir, file), body);
  return { src: `${assetFolder(board)}/${file}`, mime, width: size.width, height: size.height, bytes: body.length, how, at: Date.now(), ...(mime !== 'image/svg+xml' && hasAlpha(body) && { transparent: true }), ...extra };
}

/** Remove files of a board's assets, by src; anything outside its folder is left alone. */
export async function removeFiles(board: string, srcs: string[]) {
  const dir = boardAssetsDir(board);
  for (const src of srcs) {
    const file = path.resolve(DATA_ROOT, src);
    if (path.dirname(file) === dir) await rm(file, { force: true });
  }
}

/** A file's own src and its planes', when it is a sliced photo. */
export const srcsOf = (f: AssetFile) => [f.src, ...(f.planes ?? []).map(p => p.src)];
/** A generated candidate's file (kept in the board's folder until it is generated again or the asset goes). */
const genSrcs = (a: StoryAsset) => (a.candidates ?? []).filter(c => c.source === 'generated').map(c => c.url.replace(/^\//, ''));
const filesOf = (a: StoryAsset) => [...[a.file, ...(a.earlier ?? [])].filter((f): f is AssetFile => !!f).flatMap(srcsOf), ...genSrcs(a)];

function assetOf(doc: StoryboardDoc | null, id: string): StoryAsset {
  if (!doc) throw fail(404, 'The storyboard is gone.');
  const a = doc.assets?.find(x => x.id === id);
  if (!a) throw fail(404, `No asset "${id}" on this storyboard.`);
  return a;
}

/**
 * Make `file` the one asset `id` uses; the one it replaces goes first among the earlier ones, and files past
 * MAX_EARLIER are deleted. A file whose asset has gone meanwhile is deleted instead.
 */
export async function keepAssetFile(board: string, id: string, file: AssetFile, more: Partial<StoryAsset> = {}): Promise<StoryboardDoc> {
  let dropped: string[] = [];
  try {
    const { doc } = await updateStoryboard(board, d => {
      const a = assetOf(d, id);
      const earlier = [...(a.file ? [a.file] : []), ...(a.earlier ?? [])].filter(f => f.src !== file.src);
      dropped = earlier.slice(MAX_EARLIER).flatMap(srcsOf);
      const { note: _, ...rest } = a;
      const next: StoryAsset = { ...rest, ...more, file, ...(earlier.length && { earlier: earlier.slice(0, MAX_EARLIER) }) };
      return { ...d!, assets: d!.assets!.map(x => x.id === id ? next : x) };
    });
    await removeFiles(board, dropped);
    return doc;
  } catch (e) { await removeFiles(board, [file.src]); throw e; }
}

/** Change one asset (not its files) as it is when the change lands. */
const changeAsset = (board: string, id: string, change: (a: StoryAsset) => StoryAsset) => updateStoryboard(board, d => {
  const a = assetOf(d, id);
  return { ...d!, assets: d!.assets!.map(x => x === a ? change(x) : x) };
}).then(r => r.doc);

// ---------------------------------------------------------------------------------------------------------------
// The creator's changes: assets added by hand, accepted, rejected, edited, removed; earlier files used again.

const clip = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : undefined;

export async function changeAssets(board: string, change: AssetChange): Promise<StoryboardDoc> {
  let gone: string[] = [];
  const { doc } = await updateStoryboard(board, d => {
    if (!d) throw fail(404, 'The storyboard is gone.');
    const scenes = new Set(d.scenes.map(s => s.id));
    let assets = [...(d.assets ?? [])];
    // Folders first, so an asset can be moved into one made in the same change.
    let folders = [...(d.assetFolders ?? [])];
    const folderName = (v: unknown) => { const f = clip(v, MAX_ASSET_FOLDER_CHARS); if (!f) throw fail(400, 'A folder needs a name.'); return f; };
    const known = (f: string) => { if (!folders.includes(f)) throw fail(404, `There is no folder "${f}".`); return f; };
    for (const v of change.folders?.add ?? []) { const f = folderName(v); if (!folders.includes(f)) folders.push(f); }
    for (const r of change.folders?.rename ?? []) {
      const from = known(folderName(r?.from)), to = folderName(r?.to);
      if (to !== from && folders.includes(to)) throw fail(409, `There is a folder "${to}" already.`);
      folders = folders.map(f => f === from ? to : f);
      assets = assets.map(a => a.folder === from ? { ...a, folder: to } : a);
    }
    for (const v of change.folders?.remove ?? []) {
      const f = known(folderName(v));
      folders = folders.filter(x => x !== f);
      assets = assets.map(a => { if (a.folder !== f) return a; const { folder: _f, ...rest } = a; return rest; });
    }
    if (folders.length > MAX_ASSET_FOLDERS) throw fail(400, `At most ${MAX_ASSET_FOLDERS} folders.`);
    const into = (v: unknown) => v === '' || v === null ? undefined : known(folderName(v));
    for (const [id, c] of Object.entries(change.change ?? {})) {
      const a = assets.find(x => x.id === id) ?? assetOf(d, id);
      if (c.kind !== undefined && !ASSET_KINDS.includes(c.kind)) throw fail(400, `kind is one of ${ASSET_KINDS.join(', ')}.`);
      if (c.format !== undefined && !ASSET_FORMATS.includes(c.format)) throw fail(400, `format is one of ${ASSET_FORMATS.join(', ')}.`);
      if (c.status !== undefined && !ASSET_STATUSES.includes(c.status)) throw fail(400, `status is one of ${ASSET_STATUSES.join(', ')}.`);
      if (c.name !== undefined && !clip(c.name, 80)) throw fail(400, 'An asset needs a name.');
      const next: StoryAsset = {
        ...a,
        ...(c.name !== undefined && { name: clip(c.name, 80)! }), ...(c.kind && { kind: c.kind }), ...(c.format && { format: c.format }), ...(c.status && { status: c.status }),
        ...(c.description !== undefined && { description: clip(c.description, 400) ?? '' }), ...(c.query !== undefined && { query: clip(c.query, 160) || a.name }),
        ...(c.scenes !== undefined && { scenes: [...new Set((Array.isArray(c.scenes) ? c.scenes : []).filter(s => typeof s === 'string' && scenes.has(s)))] }),
      };
      for (const k of ['subject', 'website'] as const) if (c[k] !== undefined) { const v = clip(c[k], 120); if (v) next[k] = v; else delete next[k]; }
      if (c.folder !== undefined) { const f = into(c.folder); if (f) next.folder = f; else delete next.folder; }
      assets = assets.map(x => x.id === id ? next : x);
    }
    for (const id of change.remove ?? []) {
      const a = assetOf(d, id);
      gone.push(...filesOf(a));
      assets = assets.filter(x => x.id !== id);
    }
    if (change.add) {
      const r = change.add, name = clip(r.name, 80);
      if (!name) throw fail(400, 'An asset needs a name.');
      if (!ASSET_KINDS.includes(r.kind)) throw fail(400, `kind is one of ${ASSET_KINDS.join(', ')}.`);
      const subject = clip(r.subject, 120), website = clip(r.website, 120), folder = r.folder === undefined ? undefined : into(r.folder);
      assets.push({
        id: assetId(name, new Set(assets.map(a => a.id))), name, kind: r.kind, description: clip(r.description, 400) || name,
        scenes: (r.scenes ?? []).filter(s => scenes.has(s)), format: ASSET_FORMATS.includes(r.format!) ? r.format! : defaultFormat(r.kind),
        query: clip(r.query, 160) || name, ...(subject && { subject }), ...(website && { website }), ...(folder && { folder }), status: 'accepted', by: 'creator', at: Date.now(),
      });
    }
    const { assetFolders: _old, ...rest } = d;
    return { ...rest, assets, ...(folders.length && { assetFolders: folders }) };
  });
  await removeFiles(board, gone).catch(() => undefined);
  return doc;
}

/**
 * Copy assets of another storyboard into this one, each meant for the scenes of this one named (the creator's, or the
 * chat's, match of them): its file copied into this board's folder with its credit, its search results and earlier
 * files left behind. One this board has already (by id or by name) is left alone and said so.
 */
export async function copyAssets(board: string, from: string, list: { id: string; scenes?: string[] }[]): Promise<{ doc: StoryboardDoc; copied: { from: string; id: string }[]; skipped: string[] }> {
  if (from === board) throw fail(400, 'Copy from another storyboard.');
  const source = await readStoryboard(from), dir = boardAssetsDir(board), written: string[] = [];
  const files = new Map<string, AssetFile>();
  for (const { id } of list) {
    const a = source.assets?.find(x => x.id === id);
    if (!a?.file) continue;
    const name = path.basename(a.file.src), bytes = await readFile(path.resolve(DATA_ROOT, a.file.src)).catch(() => null);
    if (!bytes) continue;
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), bytes);
    written.push(`${assetFolder(board)}/${name}`);
    files.set(id, { ...a.file, src: `${assetFolder(board)}/${name}`, at: Date.now() });
  }
  const copied: { from: string; id: string }[] = [], skipped: string[] = [];
  try {
    const { doc } = await updateStoryboard(board, d => {
      if (!d) throw fail(404, 'The storyboard is gone.');
      const scenes = new Set(d.scenes.map(s => s.id)), assets = [...(d.assets ?? [])];
      for (const want of list) {
        const a = source.assets?.find(x => x.id === want.id);
        if (!a) { skipped.push(`${want.id}: "${source.title}" has no such asset`); continue; }
        if (assets.some(x => x.id === a.id || x.name.toLowerCase() === a.name.toLowerCase())) { skipped.push(`${a.id}: this storyboard has it already`); continue; }
        const { earlier: _e, candidates: _c, searched: _s, note: _n, file: _f, ...rest } = a;
        const file = files.get(a.id);
        assets.push({ ...rest, scenes: [...new Set((want.scenes ?? []).filter(s => scenes.has(s)))], ...(file && { file }), at: Date.now() });
        copied.push({ from: a.id, id: a.id });
      }
      return { ...d, assets };
    });
    const used = new Set((doc.assets ?? []).flatMap(a => a.file ? [a.file.src] : []));
    await removeFiles(board, written.filter(src => !used.has(src))).catch(() => undefined);
    return { doc, copied, skipped };
  } catch (e) { await removeFiles(board, written).catch(() => undefined); throw e; }
}

/** Use one of an asset's earlier files again; the one in use becomes an earlier one. */
export async function useEarlierFile(board: string, id: string, src: string): Promise<StoryboardDoc> {
  const a = assetOf(await readStoryboard(board), id);
  const file = a.earlier?.find(f => f.src === src);
  if (!file) throw fail(404, 'That file is no longer kept for this asset.');
  return keepAssetFile(board, id, file);
}

/** A picture the creator uploaded, or the page made from the one in use (cut out of its background). */
export async function uploadAssetFile(board: string, id: string, bytes: Buffer, how: Extract<AssetHow, 'upload' | 'transparent'>, clip?: AssetClip): Promise<StoryboardDoc> {
  const a = assetOf(await readStoryboard(board), id);
  const file = await writeAssetFile(board, id, bytes, how, { ...(how === 'transparent' && a.file?.credit && { credit: a.file.credit }), ...(clip && { clip }) });
  return keepAssetFile(board, id, file);
}

const creditOf = (c: AssetCandidate): AssetFile['credit'] => ({ source: c.source, title: c.title, ...(c.page && { page: c.page }), ...(c.license && { license: c.license }), ...(c.author && { author: c.author }) });

/** Keep a candidate the creator chose among the search results. */
export async function pickCandidate(board: string, id: string, candidate: string): Promise<StoryboardDoc> {
  const a = assetOf(await readStoryboard(board), id);
  const c = a.candidates?.find(x => x.id === candidate);
  if (!c) throw fail(404, 'That picture is no longer among this asset\'s search results: search again.');
  if (c.source === 'generated') {
    const local = path.resolve(DATA_ROOT, c.url.replace(/^\//, ''));
    if (path.dirname(local) !== boardAssetsDir(board)) throw fail(400, 'That generated picture is not in this storyboard\'s folder.');
    const bytes = await readFile(local).catch(() => { throw fail(404, 'That generated picture is gone: generate again.'); });
    return keepAssetFile(board, id, await writeAssetFile(board, id, bytes, 'generated', { credit: creditOf(c), model: GEN_MODEL }));
  }
  const { bytes } = await fetchPicture(c.url, assetDeps.fetch).catch(e => { throw fail(502, `Could not download it: ${(e as Error).message}`); });
  const file = await writeAssetFile(board, id, bytes, 'picked', { credit: creditOf(c) }, c.color);
  return keepAssetFile(board, id, file);
}

// ---------------------------------------------------------------------------------------------------------------
// Proposing assets from the script: one call, answered within its request.

export async function proposeAssets(board: string, request: AssetProposeRequest): Promise<{ doc: StoryboardDoc; added: number; cost?: number }> {
  return hold((async () => {
    const doc = await readStoryboard(board);
    const client = assetDeps.client(request.engine, request.effort, true);
    let messages: ChatMessage[] = [{ role: 'system', content: ASSET_PROPOSE_SYSTEM }, { role: 'user', content: assetProposePrompt(doc, request.ask) }];
    let cost = 0, proposed: StoryAsset[] | null = null;
    for (let attempt = 0; attempt < 2 && !proposed; attempt++) {
      const reply = await client.chat({ model: request.model, messages, temperature: 0.4, numCtx: 65_536, numPredict: 8_000 });
      cost += reply.cost ?? 0;
      try { proposed = readProposals(reply.content, doc); }
      catch (e) { messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `${(e as Error).message} Reply with the JSON object only: {"assets": [...]}.` }]; }
    }
    if (!proposed) throw fail(422, 'The model did not answer with a list of assets. Try again.');
    let added = 0;
    const { doc: saved } = await updateStoryboard(board, d => {
      // Read again against the board as it is now, so a proposal and a hand-made asset cannot collide.
      const fresh = readProposals(JSON.stringify({ assets: proposed }), d!);
      added = fresh.length;
      return { ...d!, assets: [...(d!.assets ?? []), ...fresh] };
    });
    return { doc: saved, added, ...(cost && { cost }) };
  })());
}

// ---------------------------------------------------------------------------------------------------------------
// Finding pictures, and redrawing one as a vector: one job per storyboard, followed by polling.

interface Live extends AssetJob { controller: AbortController; cost: number; kept: number; missed: number }
const jobs = new Map<string, Live>();
const lasts = new Map<string, AssetDone>();

const publicJob = ({ controller: _, kept: __, missed: ___, ...j }: Live): AssetJob => ({ ...j, done: [...j.done], working: [...j.working], failed: [...j.failed], ...(j.cost && { cost: j.cost }) });
export const assetJobStatus = (board: string): AssetStatus => ({ job: jobs.has(board) ? publicJob(jobs.get(board)!) : null, last: lasts.get(board) ?? null });
export function cancelAssetJob(board: string) { const j = jobs.get(board); j?.controller.abort(); return !!j; }

function startJob(board: string, kind: AssetJobKind, assets: string[], work: (job: Live, asset: string) => Promise<void>, atOnce = AT_ONCE): AssetJob {
  if (jobs.has(board)) throw fail(409, 'Assets are already being worked on for this storyboard. Wait for it or stop it.');
  const job: Live = { id: newId(), board, kind, assets, done: [], working: [], failed: [], started: Date.now(), controller: new AbortController(), cost: 0, kept: 0, missed: 0 };
  jobs.set(board, job);
  lasts.delete(board);
  const queue = [...assets];
  const worker = async () => {
    for (let id = queue.shift(); id && !job.controller.signal.aborted; id = queue.shift()) {
      job.working.push(id);
      try { await work(job, id); job.done.push(id); }
      catch (e) {
        if (job.controller.signal.aborted) break;
        job.failed.push({ asset: id, error: explainFailure((e as Error).message) });
      } finally { job.working = job.working.filter(x => x !== id); }
    }
  };
  hold(Promise.all(Array.from({ length: Math.min(atOnce, assets.length) }, worker)).finally(() => {
    const stopped = job.controller.signal.aborted;
    lasts.set(board, {
      id: job.id, board, kind, ok: !stopped && job.failed.length < assets.length, kept: job.kept, missed: job.missed,
      finished: Date.now(), seconds: (Date.now() - job.started) / 1000, ...(job.cost && { cost: job.cost }),
      ...(stopped ? { error: 'Stopped.' } : job.failed.length >= assets.length && job.failed[0] ? { error: job.failed[0].error } : {}),
    });
    jobs.delete(board);
  }));
  return publicJob(job);
}

const WEB_SYSTEM = `You find pictures on the web for an explainer video. Search for the picture described, open the pages, and return direct links to the image files themselves (the address of the .svg, .png, .jpg or .webp file, not of a page), best first. Prefer the subject's official brand, press or media-kit page, then Wikipedia and Wikimedia. Never invent a link: give only addresses you saw.

Return one JSON object only: {"images": [{"url": "https://…/logo.svg", "title": "<what it is>", "page": "<the page it is on>"}]}, at most 4.`;

async function searchWeb(job: Live, asset: StoryAsset, request: AssetEngine): Promise<AssetCandidate[]> {
  const client = assetDeps.client('claude', request.effort, true);
  const reply = await client.chat({
    model: request.model, research: true, signal: job.controller.signal, temperature: 0.2, numPredict: 4_000,
    messages: [{ role: 'system', content: WEB_SYSTEM }, { role: 'user', content: `Find: ${asset.name} (${asset.kind}). It must show: ${asset.description}${asset.subject ? `\nIt is of: ${asset.subject}` : ''}${asset.website ? `\nIts website: ${asset.website}` : ''}\nSearch for: ${asset.query}` }],
  });
  job.cost += reply.cost ?? 0;
  return webCandidates(extractJson(reply.content));
}

/** What a model is shown of each candidate: a small raster to look at, or an SVG's markup. Candidates that cannot be fetched are left out. */
async function lookAt(candidates: AssetCandidate[], signal: AbortSignal) {
  const shown = new Map<string, string>(), markup: Record<string, string> = {};
  await Promise.all(candidates.map(async c => {
    try {
      const { bytes, mime } = await fetchPicture(c.preview ?? c.url, assetDeps.fetch, signal, c.preview ? MAX_SHOWN_BYTES : undefined);
      if (mime === 'image/svg+xml') markup[c.id] = sanitizeSvg(bytes.toString('utf8')).svg;
      else if (bytes.length <= MAX_SHOWN_BYTES) shown.set(c.id, bytes.toString('base64'));
    } catch { /* a dead link is not offered */ }
  }));
  return { reachable: candidates.filter(c => shown.has(c.id) || markup[c.id]), shown, markup };
}

async function findOne(job: Live, id: string, request: AssetFindRequest) {
  const signal = job.controller.signal;
  const asset = assetOf(await readStoryboard(job.board), id);
  const found = await searchCandidates(asset, assetDeps.fetch, signal);
  let candidates = found.candidates;
  const notes = found.failed.map(f => `${f.source} did not answer (${f.error})`);
  // Claude also looks on the web when asked to, or when the free sources had nothing.
  if (request.engine === 'claude' && (request.web || !candidates.length)) {
    try {
      const web = await searchWeb(job, asset, request);
      const seen = new Set(candidates.map(c => c.url));
      candidates = [...candidates, ...web.filter(c => !seen.has(c.url))].map((c, i) => ({ ...c, id: `c${i + 1}` }));
    } catch (e) { if (signal.aborted) throw e; notes.push(`the web search failed (${(e as Error).message})`); }
  }
  const { reachable, shown, markup } = candidates.length ? await lookAt(candidates, signal) : { reachable: [], shown: new Map<string, string>(), markup: {} };
  const searched = Date.now();
  if (!reachable.length) {
    job.missed++;
    await changeAsset(job.board, id, a => ({ ...a, candidates: [], searched, note: `Nothing was found${notes.length ? `: ${notes.join('; ')}` : ''}. Change its search words, or upload a picture.` }));
    return;
  }
  let chosen: AssetCandidate | null = null, reason = '';
  if (request.vision) {
    const client = assetDeps.client(request.engine, request.effort, true);
    const reply = await client.chat({
      model: request.model, signal, temperature: 0.1, numPredict: 1_000,
      messages: [{ role: 'system', content: ASSET_PICK_SYSTEM }, { role: 'user', content: assetPickPrompt(asset, reachable, new Set(shown.keys()), markup), images: reachable.filter(c => shown.has(c.id)).map(c => shown.get(c.id)!) }],
    });
    job.cost += reply.cost ?? 0;
    const pick = readPick(reply.content, reachable.length);
    chosen = pick.pick === null ? null : reachable[pick.pick];
    reason = pick.reason;
  } else {
    chosen = rankCandidates(asset, reachable)[0];
    reason = 'The likeliest by its source and format (the model chosen cannot look at pictures).';
  }
  if (!chosen) {
    job.missed++;
    await changeAsset(job.board, id, a => ({ ...a, candidates: reachable, searched, note: reason || 'None of the pictures found is right. Pick one anyway, change the search words, or upload a picture.' }));
    return;
  }
  const { bytes } = await fetchPicture(chosen.url, assetDeps.fetch, signal);
  const file = await writeAssetFile(job.board, id, bytes, 'found', { credit: creditOf(chosen), ...(reason && { note: reason }), engine: request.engine, model: request.model }, chosen.color);
  await keepAssetFile(job.board, id, file, { candidates: reachable, searched });
  job.kept++;
}

export async function startAssetFind(board: string, request: AssetFindRequest): Promise<AssetJob> {
  const doc = await readStoryboard(board);
  const accepted = (doc.assets ?? []).filter(a => a.status === 'accepted');
  const ids = request.assets?.length ? request.assets : accepted.filter(a => !a.file).map(a => a.id);
  for (const id of ids) if (!accepted.some(a => a.id === id)) throw fail(409, `"${id}" is not an accepted asset: accept it first.`);
  if (!ids.length) throw fail(409, 'Every accepted asset has a picture already. Choose which to search again.');
  return startJob(board, 'find', [...new Set(ids)], (job, id) => findOne(job, id, request));
}

/**
 * Generate pictures for an asset on this Mac: one run of the image model for all its seeds, each cut out of its ground
 * when asked (a torn sheet, an object), kept as the asset's candidates (generated ones before replaced, files and
 * all), the first kept as its file when it has none. Sorted into the Generated folder when it is in none.
 */
export async function startAssetGenerate(board: string, request: AssetGenerateRequest): Promise<AssetJob> {
  const missing = imagegenReady();
  if (missing) throw fail(503, missing);
  if (!GEN_KINDS.includes(request.kind)) throw fail(400, `kind is one of ${GEN_KINDS.join(', ')}.`);
  const prompt = clip(request.prompt, 1200);
  if (!prompt) throw fail(400, 'Say what to generate (prompt).');
  const a = assetOf(await readStoryboard(board), request.asset);
  const frame = GEN_KINDS_FRAME[request.kind], [w, h] = (request.size ?? frame.size).map(genSize), cut = request.cut ?? frame.cut;
  const n = Math.max(1, Math.min(6, Math.round(request.n ?? 3))), first = Number.isInteger(request.seed) ? request.seed! : Math.floor(Math.random() * 1e6);
  const seeds = Array.from({ length: n }, (_, i) => first + i);
  return startJob(board, 'generate', [a.id], async job => {
    const signal = job.controller.signal, dir = await mkdtemp(path.join(os.tmpdir(), 'imagegen-'));
    try {
      const made = await generatePictures({ prompt: genPrompt(request.kind, prompt), w, h, seeds, dir, signal });
      const folder = boardAssetsDir(board), stamp = Date.now().toString(36), candidates: AssetCandidate[] = [];
      await mkdir(folder, { recursive: true });
      for (const m of made) {
        if (signal.aborted) throw new Error('Stopped.');
        let file = m.file;
        if (cut) { const out = path.join(dir, `cut-${m.seed}.png`); if (await cutOutPicture(m.file, out, request.kind === 'object' ? 'auto' : 'key', signal)) file = out; }
        const name = `${a.id}-gen-${stamp}-${m.seed}.png`.slice(-85), bytes = await readFile(file), size = imageSize(bytes);
        await copyFile(file, path.join(folder, name));
        const url = `/${assetFolder(board)}/${name}`;
        candidates.push({ id: `gen-${m.seed}`, source: 'generated', url, preview: url, title: `${GEN_MODEL}, seed ${m.seed}`, author: GEN_MODEL, license: 'generated on this Mac', mime: 'image/png', ...(size && { width: size.width, height: size.height }) });
      }
      let old: string[] = [];
      await updateStoryboard(board, d => {
        const cur = assetOf(d, a.id);
        old = genSrcs(cur);
        const folders = d!.assetFolders ?? [], into = cur.folder ?? GENERATED_FOLDER;
        const next: StoryAsset = { ...cur, folder: into, candidates: [...candidates, ...(cur.candidates ?? []).filter(c => c.source !== 'generated')], searched: Date.now(), gen: { kind: request.kind, prompt, size: [w, h], cut, seeds: made.map(m => m.seed), model: GEN_MODEL, at: Date.now() } };
        return { ...d!, assets: d!.assets!.map(x => x.id === a.id ? next : x), ...(!folders.includes(into) && { assetFolders: [...folders, into] }) };
      });
      await removeFiles(board, old).catch(() => undefined);
      if (!assetOf(await readStoryboard(board), a.id).file && candidates[0]) await pickCandidate(board, a.id, candidates[0].id);
      job.kept++;
    } finally { await rm(dir, { recursive: true, force: true }).catch(() => undefined); }
  }, 1);
}

/** Redraw an asset's picture as an SVG, kept as its new file (the picture stays among the earlier ones). */
export async function startAssetVector(board: string, request: AssetVectorRequest): Promise<AssetJob> {
  const a = assetOf(await readStoryboard(board), request.asset);
  if (!a.file) throw fail(409, 'This asset has no picture yet to redraw.');
  if (a.file.mime === 'image/svg+xml') throw fail(409, 'This asset is an SVG already.');
  return startJob(board, 'vector', [a.id], async job => {
    const signal = job.controller.signal;
    const current = assetOf(await readStoryboard(board), a.id);
    if (!current.file || current.file.mime === 'image/svg+xml') throw new Error('The asset\'s picture changed meanwhile.');
    const bytes = await readFile(path.join(DATA_ROOT, current.file.src));
    if (bytes.length > MAX_SHOWN_BYTES) throw new Error('The picture is too large to show a model: make it smaller first.');
    const client = assetDeps.client(request.engine, request.effort, false);
    let messages: ChatMessage[] = [{ role: 'system', content: ASSET_VECTOR_SYSTEM }, { role: 'user', content: assetVectorPrompt(current), images: [bytes.toString('base64')] }];
    for (let attempt = 0; ; attempt++) {
      const reply = await client.chat({ model: request.model, messages, signal, temperature: 0.2, numCtx: 32_768, numPredict: 32_000 });
      job.cost += reply.cost ?? 0;
      try {
        const svg = sanitizeSvg(extractSvg(reply.content)).svg;
        const file = await writeAssetFile(board, a.id, Buffer.from(svg), 'vector', { engine: request.engine, model: request.model, ...(reply.cost && { cost: reply.cost }), ...(current.file.credit && { credit: current.file.credit }) });
        await keepAssetFile(board, a.id, file);
        job.kept++;
        return;
      } catch (e) {
        if (attempt >= 1) throw e;
        messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: `${(e as Error).message} Reply with one \`\`\`svg block holding the whole <svg> element.` }];
      }
    }
  }, 1);
}
