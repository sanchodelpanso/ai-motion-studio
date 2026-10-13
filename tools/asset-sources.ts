// Where an asset's pictures are looked for: free sources that need no key and say where each picture is from.
// Simple Icons has the marks of thousands of brands as one-colour SVGs; Wikipedia's page image of a company is
// usually its logo, and of a person their portrait; Wikimedia Commons has logos as SVGs and photos with their
// licences; Openverse searches openly licensed photos across many sites. Each search gives candidates; a model
// (or rankCandidates, without one) chooses among them in tools/asset-job.ts.
import { MAX_ASSET_BYTES, MAX_CANDIDATES } from '../src/storyboard/assets.ts';
import type { AssetCandidate, AssetSource, StoryAsset } from '../src/storyboard/types.ts';
import { imageType } from './mesh-store.ts';

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

/** Wikimedia asks every client to say who it is. */
const USER_AGENT = 'CSMotion/0.2 (explainer video studio; finds logos and photos for a video)';
const TIMEOUT_MS = 20_000;
/** A version of Simple Icons whose slugs this was written against; its files never change. */
export const SIMPLE_ICONS = 'https://cdn.jsdelivr.net/npm/simple-icons@16.32.0';
/** Pictures wider than this are taken at this width: a frame is 1600 px across. */
const FULL_WIDTH = 1600;

const signalFor = (signal?: AbortSignal, ms = TIMEOUT_MS) => signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms);

async function getJson<T>(f: Fetcher, url: string, signal?: AbortSignal): Promise<T> {
  const res = await f(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' }, signal: signalFor(signal) });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status}`);
  return await res.json() as T;
}

const stripTags = (html: string | undefined) => html?.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim().slice(0, 160) || undefined;
/** What a name says it is of, for matching it to a brand: "Mistral AI logo" → "mistralai". */
const brandKey = (s: string) => s.toLowerCase().normalize('NFKD').replace(/\b(logo|logotype|wordmark|brand|mark|icon|symbol)\b/g, '').replace(/[^a-z0-9]+/g, '');
/** A Wikimedia thumbnail at another width: …/thumb/a/ab/Name.png/400px-Name.png → …/1600px-Name.png. */
const atWidth = (thumb: string, width: number) => thumb.replace(/\/(\d+)px-([^/]+)$/, `/${width}px-$2`);
const MIMES: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const mimeOf = (url: string) => MIMES[/\.([a-z]+)(?:$|[?#])/i.exec(url)?.[1]?.toLowerCase() ?? ''];
const KEEPABLE = new Set(Object.values(MIMES));

// ---------------------------------------------------------------------------------------------------------------
// Simple Icons

interface SimpleIcon { title: string; slug: string; hex: string; aliases?: { aka?: string[]; dup?: { title: string }[]; loc?: Record<string, string> } }
let simpleIndex: Promise<SimpleIcon[]> | null = null;

function simpleIcons(f: Fetcher, signal?: AbortSignal): Promise<SimpleIcon[]> {
  simpleIndex ??= getJson<SimpleIcon[] | { icons: SimpleIcon[] }>(f, `${SIMPLE_ICONS}/data/simple-icons.json`, signal)
    .then(d => Array.isArray(d) ? d : d.icons)
    .catch(e => { simpleIndex = null; throw e; });
  return simpleIndex;
}

/** For tests: forget the index read before. */
export const resetSimpleIcons = () => { simpleIndex = null; };

export async function simpleIconCandidates(asset: StoryAsset, f: Fetcher, signal?: AbortSignal): Promise<AssetCandidate[]> {
  const wanted = new Set([asset.subject, asset.name].filter((s): s is string => !!s).map(brandKey).filter(Boolean));
  if (!wanted.size) return [];
  const icons = await simpleIcons(f, signal);
  const names = (i: SimpleIcon) => [i.title, ...(i.aliases?.aka ?? []), ...(i.aliases?.dup ?? []).map(d => d.title), ...Object.values(i.aliases?.loc ?? {})];
  return icons.filter(i => names(i).some(n => wanted.has(brandKey(n)))).slice(0, 2).map(i => ({
    id: '', source: 'simpleicons' as const, url: `${SIMPLE_ICONS}/icons/${i.slug}.svg`, title: `${i.title} (Simple Icons)`,
    page: `https://simpleicons.org/?q=${encodeURIComponent(i.slug)}`, license: 'CC0 icon of a trademark', mime: 'image/svg+xml', width: 24, height: 24, color: i.hex,
  }));
}

// ---------------------------------------------------------------------------------------------------------------
// Wikipedia: the page image of the articles a search finds (any licence: a company's logo is often not free).

interface WikiPage { title: string; index?: number; fullurl?: string; pageimage?: string; original?: { source: string; width: number; height: number }; thumbnail?: { source: string; width: number; height: number } }

export async function wikipediaCandidates(asset: StoryAsset, f: Fetcher, signal?: AbortSignal): Promise<AssetCandidate[]> {
  const q = asset.subject || asset.query || asset.name;
  const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=3`
    + `&prop=pageimages|info&piprop=original|thumbnail|name&pithumbsize=400&pilicense=any&inprop=url`;
  const data = await getJson<{ query?: { pages?: WikiPage[] } }>(f, url, signal);
  const pages = (data.query?.pages ?? []).filter(p => p.original).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages.flatMap(p => {
    const o = p.original!, mime = mimeOf(o.source);
    if (!KEEPABLE.has(mime)) return [];
    const big = mime !== 'image/svg+xml' && o.width > FULL_WIDTH && p.thumbnail;
    return [{
      id: '', source: 'wikipedia' as const, url: big ? atWidth(p.thumbnail!.source, FULL_WIDTH) : o.source, ...(p.thumbnail && { preview: p.thumbnail.source }),
      title: `${p.title}${p.pageimage ? ` (${p.pageimage.replace(/_/g, ' ')})` : ''}`,
      page: p.pageimage ? `https://en.wikipedia.org/wiki/File:${encodeURIComponent(p.pageimage)}` : p.fullurl,
      license: 'see its file page', mime, ...(big ? { width: FULL_WIDTH, height: Math.round(o.height * FULL_WIDTH / o.width) } : { width: o.width, height: o.height }),
    }];
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Wikimedia Commons: files whose description matches.

interface CommonsPage { title: string; index?: number; imageinfo?: { url: string; width: number; height: number; mime: string; thumburl?: string; descriptionurl?: string; extmetadata?: Record<string, { value?: string }> }[] }

export async function commonsCandidates(asset: StoryAsset, query: string, f: Fetcher, signal?: AbortSignal, limit = 6): Promise<AssetCandidate[]> {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${limit + 4}`
    + `&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=400&iiextmetadatafilter=LicenseShortName|Artist`;
  const data = await getJson<{ query?: { pages?: CommonsPage[] } }>(f, url, signal);
  const pages = (data.query?.pages ?? []).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
  return pages.flatMap(p => {
    const i = p.imageinfo?.[0];
    if (!i || !KEEPABLE.has(i.mime)) return [];
    const big = i.mime !== 'image/svg+xml' && i.width > FULL_WIDTH && i.thumburl;
    return [{
      id: '', source: 'commons' as const, url: big ? atWidth(i.thumburl!, FULL_WIDTH) : i.url, ...(i.thumburl && { preview: i.thumburl }),
      title: p.title.replace(/^File:/, ''), ...(i.descriptionurl && { page: i.descriptionurl }),
      ...(i.extmetadata?.LicenseShortName?.value && { license: stripTags(i.extmetadata.LicenseShortName.value) }),
      ...(stripTags(i.extmetadata?.Artist?.value) && { author: stripTags(i.extmetadata?.Artist?.value) }),
      mime: i.mime, ...(big ? { width: FULL_WIDTH, height: Math.round(i.height * FULL_WIDTH / i.width) } : { width: i.width, height: i.height }),
    }];
  }).slice(0, limit);
}

// ---------------------------------------------------------------------------------------------------------------
// Openverse: openly licensed pictures from Flickr, museums and the like.

interface OpenverseImage { title?: string; url: string; thumbnail?: string; foreign_landing_url?: string; license?: string; license_version?: string; creator?: string; width?: number; height?: number; filetype?: string }

export async function openverseCandidates(query: string, f: Fetcher, signal?: AbortSignal, limit = 6): Promise<AssetCandidate[]> {
  const data = await getJson<{ results?: OpenverseImage[] }>(f, `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=${limit}&mature=false`, signal);
  return (data.results ?? []).flatMap(r => {
    const mime = MIMES[r.filetype?.toLowerCase() ?? ''] ?? mimeOf(r.url);
    if (!KEEPABLE.has(mime)) return [];
    return [{
      id: '', source: 'openverse' as const, url: r.url, ...(r.thumbnail && { preview: r.thumbnail }), title: r.title?.slice(0, 120) || 'Untitled',
      ...(r.foreign_landing_url && { page: r.foreign_landing_url }), ...(r.license && { license: `${r.license.toUpperCase()}${r.license_version ? ` ${r.license_version}` : ''}` }),
      ...(r.creator && { author: r.creator.slice(0, 120) }), mime, ...(r.width && r.height && { width: r.width, height: r.height }),
    }];
  });
}

// ---------------------------------------------------------------------------------------------------------------

/** Pictures a model found on the web, as candidates: only links that look like image files are taken. */
export function webCandidates(found: unknown): AssetCandidate[] {
  const list = found && typeof found === 'object' && Array.isArray((found as { images?: unknown }).images) ? (found as { images: unknown[] }).images : [];
  return list.flatMap(item => {
    const r = item as { url?: unknown; title?: unknown; page?: unknown };
    if (typeof r?.url !== 'string' || !/^https:\/\/[^\s]+$/i.test(r.url)) return [];
    const mime = mimeOf(r.url);
    return [{
      id: '', source: 'web' as const, url: r.url, title: typeof r.title === 'string' && r.title.trim() ? r.title.trim().slice(0, 120) : new URL(r.url).host,
      ...(typeof r.page === 'string' && /^https?:\/\//.test(r.page) && { page: r.page }), ...(mime && { mime }),
    }];
  }).slice(0, 4);
}

/** What each search found, and the searches that failed (by source, why). */
export interface SearchResult { candidates: AssetCandidate[]; failed: { source: AssetSource; error: string }[] }

/**
 * Every source that suits the asset's kind, searched at once: logos and icons in Simple Icons, Wikipedia and
 * Commons; photos in Wikipedia, Commons and Openverse; the rest in Commons and Openverse (and Wikipedia when the
 * asset names its subject). Each picture once, in that order, numbered c1, c2…
 */
export async function searchCandidates(asset: StoryAsset, f: Fetcher = fetch, signal?: AbortSignal): Promise<SearchResult> {
  const subject = asset.subject || asset.name;
  const searches: [AssetSource, () => Promise<AssetCandidate[]>][] = asset.kind === 'logo' || asset.kind === 'icon'
    ? [['simpleicons', () => simpleIconCandidates(asset, f, signal)], ['wikipedia', () => wikipediaCandidates(asset, f, signal)], ['commons', () => commonsCandidates(asset, `${subject} ${asset.kind === 'icon' ? 'icon' : 'logo'}`, f, signal)]]
    : asset.kind === 'photo'
      ? [['wikipedia', () => wikipediaCandidates(asset, f, signal)], ['commons', () => commonsCandidates(asset, asset.query, f, signal)], ['openverse', () => openverseCandidates(asset.query, f, signal)]]
      : [...(asset.subject ? [['wikipedia', () => wikipediaCandidates(asset, f, signal)] as [AssetSource, () => Promise<AssetCandidate[]>]] : []),
        ['commons', () => commonsCandidates(asset, asset.query, f, signal)], ['openverse', () => openverseCandidates(asset.query, f, signal)]];
  const settled = await Promise.allSettled(searches.map(([, run]) => run()));
  const failed: SearchResult['failed'] = [], seen = new Set<string>(), candidates: AssetCandidate[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'rejected') { failed.push({ source: searches[i][0], error: (r.reason as Error)?.message ?? String(r.reason) }); return; }
    for (const c of r.value) if (!seen.has(c.url)) { seen.add(c.url); candidates.push(c); }
  });
  return { candidates: candidates.slice(0, MAX_CANDIDATES).map((c, i) => ({ ...c, id: `c${i + 1}` })), failed };
}

// ---------------------------------------------------------------------------------------------------------------

/** Whether bytes are an SVG: text whose first element is <svg> (after an XML declaration, comments or a doctype). */
export function isSvg(bytes: Uint8Array): boolean {
  const head = Buffer.from(bytes.subarray(0, 2048)).toString('utf8').replace(/^﻿/, '').replace(/<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>/gi, '').trimStart();
  return /^<svg[\s>]/i.test(head);
}

/** A picture's type from its bytes: PNG, JPEG, WebP, SVG, or GIF (which a model can read but the project does not keep). */
export function pictureType(bytes: Uint8Array): string | null {
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif';
  return imageType(bytes) ?? (isSvg(bytes) ? 'image/svg+xml' : null);
}

/** Whether a PNG or WebP can be see-through: a PNG with an alpha channel or a transparent colour (tRNS), a WebP with alpha. */
export function hasAlpha(bytes: Uint8Array): boolean {
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (imageType(b) === 'image/png') {
    if (b.length > 25 && (b[25] === 4 || b[25] === 6)) return true;
    for (let o = 8; o + 8 <= b.length;) {
      const type = b.toString('ascii', o + 4, o + 8);
      if (type === 'tRNS') return true;
      if (type === 'IDAT' || type === 'IEND') return false;
      o += 12 + b.readUInt32BE(o);
    }
    return false;
  }
  if (imageType(b) === 'image/webp' && b.length > 20) {
    const chunk = b.toString('ascii', 12, 16);
    return chunk === 'VP8X' ? (b[20] & 0x10) !== 0 : chunk === 'VP8L' ? b.length > 24 && (b[24] & 0x10) !== 0 : false;
  }
  return false;
}

/** Download a picture, at most `max` bytes, and say what it is; throws when it is not a picture. */
export async function fetchPicture(url: string, f: Fetcher = fetch, signal?: AbortSignal, max = MAX_ASSET_BYTES): Promise<{ bytes: Buffer; mime: string }> {
  if (!/^https?:\/\//i.test(url)) throw new Error(`Not a web address: ${url}`);
  const res = await f(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'image/*' }, signal: signalFor(signal, 45_000), redirect: 'follow' });
  if (!res.ok) throw new Error(`${new URL(url).host} answered ${res.status} for the picture.`);
  if (Number(res.headers.get('content-length') ?? 0) > max) throw new Error(`The picture is larger than ${Math.round(max / 1e6)} MB.`);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = res.body?.getReader();
  if (!reader) throw new Error('The picture came with no body.');
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) { await reader.cancel(); throw new Error(`The picture is larger than ${Math.round(max / 1e6)} MB.`); }
    chunks.push(value);
  }
  const bytes = Buffer.concat(chunks), mime = pictureType(bytes);
  if (!mime) throw new Error(`${new URL(url).host} sent something that is not a picture.`);
  return { bytes, mime };
}
