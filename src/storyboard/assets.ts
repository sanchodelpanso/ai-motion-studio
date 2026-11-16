// Assets: the real-world pictures a video shows that its look does not draw (a company's logo, a photo of a real
// person or place, a product's screenshot). A model proposes them from the script, the creator accepts or rejects
// each, then a model looks through what free sources have for each accepted one and keeps the right picture in the
// project (scenes/assets/<board>/). A logo is finished as an SVG or a PNG with a transparent background: cut out of
// its background on the page, or redrawn as a vector by a model. The 2D drawings show a ready asset with the kit's
// pic() (src/storyboard/animatic.ts), and assetSection() tells whoever draws a scene which ones there are.
import { extractJson, slug } from './generate.ts';
import { ASSET_FORMATS, ASSET_KINDS, narrationLine, pad2, type AssetCandidate, type AssetClip, type AssetFile, type AssetFormat, type AssetKind, type GenKind, type StoryAsset, type StoryboardDoc } from './types.ts';

/** How many assets one proposal run adds at most: a guard on a model's runaway list, not on the storyboard. */
export const MAX_PROPOSED = 80;
/** How many pictures a search keeps for an asset, and shows a model at once. */
export const MAX_CANDIDATES = 10;
/** Files an asset keeps besides the one in use, to go back to. */
export const MAX_EARLIER = 5;
/** Larger than this, a downloaded or uploaded picture is refused. */
export const MAX_ASSET_BYTES = 8_000_000;
/** An SVG longer than this is a picture traced into thousands of paths, not a logo. */
export const MAX_SVG_CHARS = 600_000;
/** What the creator may add to a proposal run: "only company logos", "also the founders' faces". */
export const MAX_ASK_CHARS = 1000;

/** The folder of a storyboard's assets, relative to the project's data. */
export const assetFolder = (board: string) => `scenes/assets/${board}`;

/** The file each kind ends as, unless the creator says otherwise. */
export function defaultFormat(kind: AssetKind): AssetFormat {
  return kind === 'logo' || kind === 'icon' ? 'svg' : kind === 'photo' ? 'jpg' : 'png';
}

/** An asset the video can draw: accepted, with its file. */
export const isReady = (a: StoryAsset): a is StoryAsset & { file: AssetFile } => a.status === 'accepted' && !!a.file;
export const readyAssets = (doc: Pick<StoryboardDoc, 'assets'>) => (doc.assets ?? []).filter(isReady);

/** Whether a file shows what is behind it outside its subject: an SVG, a cut-out, a PNG or WebP with transparency. */
export const isTransparent = (f: AssetFile) => f.mime === 'image/svg+xml' || f.how === 'transparent' || !!f.transparent;

/**
 * What a file still needs to be what its asset should: a logo (wanted as an SVG or a transparent PNG) or a cut-out
 * thing that is a picture on its own background. A photo needs nothing.
 */
export function needsFinish(a: StoryAsset): 'transparent' | 'vector' | null {
  if (!a.file || a.format === 'jpg' || isTransparent(a.file)) return null;
  return a.format === 'svg' ? 'vector' : 'transparent';
}

// ---------------------------------------------------------------------------------------------------------------
// The API's requests and the job that finds pictures or redraws them.

export interface AssetEngine { engine: import('../agents/engines.ts').EngineId; model: string; effort?: string }
export interface AssetProposeRequest extends AssetEngine { ask?: string }
export interface AssetFindRequest extends AssetEngine {
  /** The accepted assets to find pictures for; left out, every accepted one without a file. */
  assets?: string[];
  /** The model can look at pictures: without it, the likeliest picture is kept by its source and format. */
  vision: boolean;
  /** Claude also searches the web for the picture (its official brand page, a press kit). */
  web?: boolean;
}
export interface AssetVectorRequest extends AssetEngine { asset: string }
/** Generate pictures for an asset on this Mac (Qwen-Image 2.1 Turbo): n candidates, one seed each, kept among its candidates. */
export interface AssetGenerateRequest {
  asset: string;
  kind: GenKind;
  /** What it shows: "a blank military file card, yellowed, coffee stains, one corner torn off". The kind adds its frame. */
  prompt: string;
  /** Width and height in px (multiples of 16, 256–1536); left out, the kind's own. */
  size?: [number, number];
  /** How many candidates (1–6, 3); seed: the first one's (then +1 each), left out at random. */
  n?: number;
  seed?: number;
  /** Lift it from its plain ground (a sheet with torn edges, an object); left out, the kind's own. */
  cut?: boolean;
}
/** The folder generated assets are sorted into when they have none. */
export const GENERATED_FOLDER = 'Generated';
/** The model that generates them. */
export const GEN_MODEL = 'Qwen-Image 2.1 Turbo';
/**
 * Each kind's frame round what is asked, its size and whether it is cut out. Sheets and objects are asked on a plain
 * flat mid-grey ground, straight from above, whole with a margin, so they lift off it cleanly with their torn edges;
 * sheets carry no writing (every word a video shows is typed on them in code, exact and in time with the voice).
 */
export const GEN_KINDS_FRAME: Record<GenKind, { before?: string; after: string; size: [number, number]; cut: boolean }> = {
  paper: { after: 'A single sheet seen straight from above, lying flat, the whole of it in frame with a wide margin all round, on a plain flat mid-grey background, even soft shadowless light, completely blank: no text, no writing, no letters, no numbers. Photograph.', size: [1024, 768], cut: true },
  map: { before: 'An old printed map:', after: 'The whole map sheet seen straight from above, lying flat, in frame with a wide margin all round, on a plain flat mid-grey background, even soft shadowless light. Photograph.', size: [1024, 1024], cut: true },
  blueprint: { before: 'A large sheet of drafting paper filling most of the frame, with a technical drawing on it:', after: 'Thin precise ink lines, orthographic views, dimension lines, a title block, all on the sheet; the whole rectangular sheet seen straight from above with a margin of plain flat mid-grey background all round it, even soft shadowless light. Photograph.', size: [1280, 896], cut: true },
  photo: { before: 'An old black-and-white archival photograph, film grain, soft focus at the edges:', after: 'The picture fills the frame, no border. No famous person, no readable text.', size: [1024, 768], cut: false },
  object: { after: 'A single object, centred, the whole of it in frame with a wide margin all round, on a plain flat mid-grey background, even soft studio light, no shadow. Product photograph.', size: [1024, 1024], cut: true },
  texture: { before: 'A flat surface texture:', after: 'Seen straight on, filling the whole frame edge to edge, even soft light, no objects, no text.', size: [1024, 1024], cut: false },
};
export const genPrompt = (kind: GenKind, prompt: string) => { const f = GEN_KINDS_FRAME[kind]; return [f.before, prompt.trim().replace(/\.?$/, '.'), f.after].filter(Boolean).join(' '); };
/** A change the creator makes: assets added by hand, fields changed (accepting one is a change of status), ids removed. */
export interface AssetChange {
  add?: Pick<StoryAsset, 'name' | 'kind' | 'description' | 'query'> & Partial<Pick<StoryAsset, 'format' | 'subject' | 'website' | 'scenes' | 'folder'>>;
  /** Fields changed; folder '' takes it out of its folder. */
  change?: Record<string, Partial<Pick<StoryAsset, 'name' | 'kind' | 'description' | 'query' | 'format' | 'subject' | 'website' | 'scenes' | 'status' | 'folder'>>>;
  remove?: string[];
  /** Folders made, renamed (its assets go with it) or removed (its assets become unsorted, never deleted); applied first. */
  folders?: { add?: string[]; rename?: { from: string; to: string }[]; remove?: string[] };
}

export type AssetJobKind = 'find' | 'vector' | 'generate';
export interface AssetJob {
  id: string;
  board: string;
  kind: AssetJobKind;
  assets: string[];
  done: string[];
  working: string[];
  failed: { asset: string; error: string }[];
  started: number;
  cost?: number;
}
export interface AssetDone {
  id: string;
  board: string;
  kind: AssetJobKind;
  ok: boolean;
  error?: string;
  /** The assets that got a file, and the ones that found nothing right. */
  kept: number;
  missed: number;
  finished: number;
  seconds: number;
  cost?: number;
}
export interface AssetStatus { job: AssetJob | null; last: AssetDone | null }

// ---------------------------------------------------------------------------------------------------------------
// Proposing assets from the script.

export const ASSET_PROPOSE_SYSTEM = `You are the picture researcher of an explainer video. The video is motion graphics drawn in its own look: boxes, arrows, type, diagrams, generic icons and characters are drawn by the animators, so they are never assets. An asset is a real-world picture the look cannot honestly draw and the viewer should recognise: a company's, lab's or product's logo, a photo of a real person, place, building or object, a real product's screenshot, a famous published image.

Read the script and propose the assets it needs. Propose one only where the viewer gains from seeing the real thing: a logo where a company or product is named and shown, a face where a real person is introduced, a place where the story goes there. Never propose generic stock imagery ("a person typing", "a data centre") unless the script points at one real one.

Return one JSON object only:
{"assets": [{"name": "OpenAI logo", "kind": "logo", "subject": "OpenAI", "website": "openai.com", "description": "OpenAI's current logo: the knot mark, with the wordmark beside it", "query": "OpenAI logo", "format": "svg", "scenes": ["<scene id>", "..."], "why": "OpenAI is introduced and returns on every model card"}]}

- kind: logo (a company's, lab's or product's mark or wordmark), photo (a real person, place or object), icon (a well-known symbol such as an app icon), screenshot (a real product's interface), illustration (an existing published image or chart), other.
- subject: the company, product, person or place it is of, named as its English Wikipedia article is ("Google DeepMind", "Dario Amodei").
- website: the subject's own domain, when it has one.
- description: exactly what the picture must show, so a wrong one can be told apart: which logo (the current one; the mark alone or with its wordmark), whose face, which building.
- query: what to type into an image search to find it.
- format: svg for logos and icons (a vector; failing that a PNG with a transparent background), png for screenshots and cut-out things, jpg for photos.
- scenes: the ids (in square brackets in the script) of every scene it appears in.
- One asset per real thing: a logo shown in five scenes is one asset with five scenes. A product that uses its maker's logo is that one asset.
- Spell names as the script does.`;

const sceneBlock = (doc: StoryboardDoc) => doc.scenes.map((s, i) => [
  `[${s.id}] ${pad2(i + 1)} ${s.title}`,
  `Narration: ${narrationLine(s.narration)}`,
  s.visuals.length ? `Visuals: ${s.visuals.join(' · ')}` : '',
  s.onScreen.length ? `On screen: ${s.onScreen.join(' · ')}` : '',
].filter(Boolean).join('\n')).join('\n\n');

export function assetProposePrompt(doc: StoryboardDoc, ask = ''): string {
  const listed = doc.assets ?? [];
  return [
    `# ${doc.title}${doc.kicker ? ` · ${doc.kicker}` : ''}`,
    doc.lede ?? '',
    doc.brief?.topic ? `What it explains: ${doc.brief.topic}` : '',
    doc.entities?.length ? `## The things it talks about\n${doc.entities.map(e => `- ${e.name}: ${e.means}`).join('\n')}` : '',
    listed.length ? `## Assets already listed (do not propose these again, nor anything the creator rejected)\n${listed.map(a => `- ${a.name} (${a.kind}${a.status === 'rejected' ? ', rejected' : ''})`).join('\n')}` : '',
    ask.trim() ? `## What the creator asks for\n${ask.trim()}` : '',
    `## The script, scene by scene\n${sceneBlock(doc)}`.slice(0, 90_000),
    listed.length ? 'Propose only what is missing from the list above. Return {"assets": []} when nothing is.' : 'Propose the assets this video needs.',
  ].filter(Boolean).join('\n\n');
}

const str = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
const key = (s: string) => s.toLowerCase().replace(/\b(logo|logotype|wordmark|mark|icon|photo|portrait|picture)\b/g, '').replace(/[^\p{L}\p{N}]+/gu, '');

/** An id for a new asset from its name, unlike any in `taken`. */
export function assetId(name: string, taken: Set<string>): string {
  const base = slug(name, 40) || 'asset';
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

/**
 * A model's proposals as assets: each once (by what it is of, not its exact words), not one already listed, with
 * scenes the board has, a kind and a format. `at` stamps them.
 */
export function normalizeProposals(raw: unknown, doc: Pick<StoryboardDoc, 'scenes' | 'assets'>, at = Date.now()): StoryAsset[] {
  const items = raw && typeof raw === 'object' && Array.isArray((raw as { assets?: unknown }).assets) ? (raw as { assets: unknown[] }).assets : [];
  const scenes = new Set(doc.scenes.map(s => s.id));
  const listed = doc.assets ?? [];
  const taken = new Set(listed.map(a => a.id));
  const seen = new Set(listed.flatMap(a => [key(a.name), a.subject && key(`${a.subject} ${a.kind}`)]).filter(Boolean) as string[]);
  const out: StoryAsset[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const name = str(r.name, 80);
    if (!name) continue;
    const kind = ASSET_KINDS.includes(r.kind as AssetKind) ? r.kind as AssetKind : 'other';
    const subject = str(r.subject, 120);
    const marks = [key(name), subject && key(`${subject} ${kind}`)].filter(Boolean) as string[];
    if (!marks[0] || marks.some(m => seen.has(m))) continue;
    marks.forEach(m => seen.add(m));
    const id = assetId(name, taken);
    taken.add(id);
    const website = str(r.website, 120).replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    out.push({
      id, name, kind,
      description: str(r.description, 400) || name,
      scenes: [...new Set((Array.isArray(r.scenes) ? r.scenes : []).filter((s): s is string => typeof s === 'string' && scenes.has(s)))],
      format: ASSET_FORMATS.includes(r.format as AssetFormat) ? r.format as AssetFormat : defaultFormat(kind),
      query: str(r.query, 160) || name,
      ...(subject && { subject }), ...(website && { website }),
      ...(str(r.why, 300) && { why: str(r.why, 300) }),
      status: 'proposed', by: 'model', at,
    });
    if (out.length >= MAX_PROPOSED) break;
  }
  return out;
}

/** The model's proposals read from its reply. */
export const readProposals = (reply: string, doc: Pick<StoryboardDoc, 'scenes' | 'assets'>, at?: number) => normalizeProposals(extractJson(reply), doc, at);

// ---------------------------------------------------------------------------------------------------------------
// Choosing a picture among the search results, and redrawing a logo as a vector.

export const ASSET_PICK_SYSTEM = `You choose the picture for one asset of an explainer video among search results. Look at every picture and choose the one that is exactly what the asset must show: the right company, product, person or place, its current version, complete and uncropped, clean, legible when small, without a watermark. For a logo prefer the official mark on a plain or transparent background, and a vector (SVG) over a picture of the same logo. For a photo prefer a sharp, well-lit picture of the subject alone. Never choose a picture of the wrong thing, however good it is: choosing none is better than choosing a wrong one.

Return one JSON object only: {"pick": <the number of the picture, or null when none is right>, "reason": "<one sentence>"}`;

const describe = (c: AssetCandidate) => [
  c.source === 'simpleicons' ? 'Simple Icons (a one-colour brand mark)' : c.source === 'wikipedia' ? 'Wikipedia' : c.source === 'commons' ? 'Wikimedia Commons' : c.source === 'openverse' ? 'Openverse' : 'the web',
  c.title,
  c.mime === 'image/svg+xml' ? 'SVG' : c.mime?.replace('image/', '').toUpperCase(),
  c.width && c.height ? `${c.width} × ${c.height}` : '',
  c.license,
].filter(Boolean).join(' · ');

/**
 * What a model is asked to choose from: the pictures it sees, in order (`shown`, by candidate), and for an SVG it
 * cannot see, its markup.
 */
export function assetPickPrompt(asset: StoryAsset, candidates: AssetCandidate[], shown: Set<string>, markup: Record<string, string> = {}): string {
  let picture = 0;
  const lines = candidates.map((c, i) => {
    const seen = shown.has(c.id) ? ` (attached picture ${++picture})` : markup[c.id] ? ' (not attached: its SVG markup is below)' : ' (not attached)';
    return `${i + 1}. ${describe(c)}${seen}`;
  });
  return [
    `# The asset: ${asset.name}`,
    `Kind: ${asset.kind}. It must show: ${asset.description}`,
    asset.subject ? `It is of: ${asset.subject}${asset.website ? ` (${asset.website})` : ''}` : '',
    `Wanted as: ${asset.format === 'svg' ? 'a vector (SVG), or a PNG with a transparent background' : asset.format === 'png' ? 'a PNG, ideally with a transparent background' : 'a photo'}`,
    `## The search results\n${lines.join('\n')}`,
    ...candidates.filter(c => markup[c.id]).map(c => `## SVG markup of ${candidates.indexOf(c) + 1}\n\`\`\`svg\n${markup[c.id].slice(0, 2500)}\n\`\`\``),
    'Choose by the numbers in the list above (not the attached picture numbers).',
  ].filter(Boolean).join('\n\n');
}

/** The model's choice: a candidate by its place in the list, or null with why. */
export function readPick(reply: string, count: number): { pick: number | null; reason: string } {
  const raw = extractJson(reply) as { pick?: unknown; reason?: unknown };
  const n = typeof raw.pick === 'number' ? raw.pick : typeof raw.pick === 'string' && /^\d+$/.test(raw.pick) ? Number(raw.pick) : null;
  return { pick: n !== null && Number.isInteger(n) && n >= 1 && n <= count ? n - 1 : null, reason: str(raw.reason, 300) };
}

/**
 * The likeliest picture without a model to look: for a logo or icon, a Simple Icons mark, then a vector, then a PNG;
 * for a photo, the largest. Ties keep the search's order.
 */
export function rankCandidates(asset: StoryAsset, candidates: AssetCandidate[]): AssetCandidate[] {
  const score = (c: AssetCandidate) => {
    const svg = c.mime === 'image/svg+xml', png = c.mime === 'image/png', area = (c.width ?? 0) * (c.height ?? 0);
    if (asset.kind === 'logo' || asset.kind === 'icon') return (c.source === 'wikipedia' ? 4 : c.source === 'simpleicons' ? 3 : 0) + (svg ? 3 : png ? 1 : 0) + (/logo|wordmark|icon/i.test(c.title) ? 2 : 0);
    return (c.source === 'wikipedia' ? 2 : 0) + Math.min(3, area / 1_000_000) + (svg ? -2 : 0);
  };
  return candidates.map((c, i) => ({ c, i, s: score(c) })).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.c);
}

export const ASSET_VECTOR_SYSTEM = `You redraw a logo as a clean SVG. You are given a picture of the logo. Reproduce it exactly: the same shapes, proportions, colours and arrangement, as flat filled paths with no gradients unless the logo has them. Draw letters of a wordmark as paths traced from the picture, not as <text>, so the SVG does not depend on a font. Leave out the background: the SVG is transparent everywhere outside the logo. No <image>, no <script>, no external references, no filters unless the logo needs one.

Reply with one \`\`\`svg block holding a single <svg> element with xmlns, a viewBox fitted tightly around the logo, and width and height in the viewBox's proportions. Nothing else.`;

export function assetVectorPrompt(asset: StoryAsset): string {
  return [
    `# Redraw this logo as an SVG: ${asset.name}`,
    `It shows: ${asset.description}`,
    asset.subject ? `It is ${asset.subject}'s.` : '',
    'The picture attached is the logo as the project has it. Keep it the same logo: do not modernise, simplify or restyle it.',
  ].filter(Boolean).join('\n\n');
}

/** The SVG in a model's reply: its fenced block, or the first <svg> element in it. */
export function extractSvg(reply: string): string {
  const fenced = /```(?:svg|xml|html)?\s*([\s\S]*?)```/.exec(reply)?.[1] ?? reply;
  const start = fenced.search(/<svg[\s>]/i), end = fenced.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || end < start) throw new Error('The reply has no <svg> element in it.');
  return fenced.slice(start, end + 6);
}

// ---------------------------------------------------------------------------------------------------------------
// SVG files: kept as text and shown by the page as pictures, so whatever could run or reach out is taken out.

const num = (v: string | undefined) => { const n = v ? parseFloat(v) : NaN; return Number.isFinite(n) && n > 0 ? n : 0; };

/** The root <svg> element's attributes. */
function rootTag(svg: string): { tag: string; attrs: string } {
  const m = /<svg\b([^>]*)>/i.exec(svg);
  if (!m) throw new Error('This is not an SVG.');
  return { tag: m[0], attrs: m[1] };
}
const attr = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(attrs)?.slice(1).find(v => v !== undefined);

/** An SVG's size: its width and height, else its viewBox's. */
export function svgSize(svg: string): { width: number; height: number } {
  const { attrs } = rootTag(svg);
  const box = attr(attrs, 'viewBox')?.trim().split(/[\s,]+/).map(Number);
  const vw = box?.length === 4 && box[2] > 0 ? box[2] : 0, vh = box?.length === 4 && box[3] > 0 ? box[3] : 0;
  const w = /%/.test(attr(attrs, 'width') ?? '') ? 0 : num(attr(attrs, 'width')), h = /%/.test(attr(attrs, 'height') ?? '') ? 0 : num(attr(attrs, 'height'));
  if (w && h) return { width: w, height: h };
  if (vw && vh) return w ? { width: w, height: w * vh / vw } : h ? { width: h * vw / vh, height: h } : { width: vw, height: vh };
  return { width: w || 300, height: h || 150 };
}

/**
 * An SVG safe to keep and show: one <svg> element without scripts, event handlers, foreign content, entities or
 * references outside itself, and with a width and height (a picture of an SVG without them has no size to draw
 * at in a canvas). Its long side is set to `long` px when it had no size of its own. Throws when it is not an SVG.
 */
export function sanitizeSvg(text: string, long = 512): { svg: string; width: number; height: number } {
  if (text.length > MAX_SVG_CHARS) throw new Error(`The SVG is larger than ${Math.round(MAX_SVG_CHARS / 1000)} kB: a picture traced into paths, not a logo.`);
  let svg = text.replace(/^﻿/, '');
  const start = svg.search(/<svg[\s>]/i), end = svg.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || end < start) throw new Error('This is not an SVG.');
  svg = svg.slice(start, end + 6)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!(?:DOCTYPE|ENTITY)[^>]*>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed|audio|video)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed|audio|video)\b[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    // Links and pictures may point inside the SVG (#id) or hold their data; nothing else.
    .replace(/\s+(?:xlink:)?href\s*=\s*(?:"(?!#|data:image\/(?:png|jpe?g|webp|gif);)[^"]*"|'(?!#|data:image\/(?:png|jpe?g|webp|gif);)[^']*')/gi, '')
    .replace(/url\(\s*(['"]?)(?!#)[^)]*\1\s*\)/gi, 'none')
    .replace(/@import[^;]*;?/gi, '');
  const { tag, attrs } = rootTag(svg);
  const size = svgSize(svg);
  const k = attr(attrs, 'width') && attr(attrs, 'height') && !/%/.test(`${attr(attrs, 'width')}${attr(attrs, 'height')}`) ? 1 : long / Math.max(size.width, size.height);
  const width = Math.round(size.width * k * 100) / 100, height = Math.round(size.height * k * 100) / 100;
  let open = tag.replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
  if (!attr(attrs, 'viewBox')) open = open.replace(/^<svg\b/i, `<svg viewBox="0 0 ${size.width} ${size.height}"`);
  if (!/\sxmlns\s*=/.test(attrs)) open = open.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  open = open.replace(/^<svg\b/i, `<svg width="${width}" height="${height}"`);
  return { svg: svg.replace(tag, open), width, height };
}

/** A one-colour mark in its brand colour: Simple Icons draws in black (the SVG default fill) and gives the colour apart. */
export function colourSvg(svg: string, hex: string): string {
  if (!/^[0-9a-f]{6}$/i.test(hex)) return svg;
  const { tag, attrs } = rootTag(svg);
  return /\sfill\s*=/.test(attrs) ? svg : svg.replace(tag, tag.replace(/^<svg\b/i, `<svg fill="#${hex}"`));
}

// ---------------------------------------------------------------------------------------------------------------
// The assets as whoever draws a scene sees them.

/** How long a clip plays at its own speed, in seconds to a tenth. */
export const clipSeconds = (c: AssetClip) => Math.round(c.frames / c.fps * 10) / 10;

const ratio = (f: AssetFile) => { const r = f.width / f.height; return r >= 1 ? `${(Math.round(r * 10) / 10)}:1 wide` : `1:${Math.round(10 / r) / 10} tall`; };

/**
 * The ready assets as a section of a drawing prompt: each by its id for pic(), what it is, its shape, and whether
 * it is meant for this scene. For a scene, the others are named in short: every scene's prompt carries them, and
 * they grow with the video. Empty when the video has none.
 */
export function assetSection(doc: Pick<StoryboardDoc, 'assets' | 'scenes'>, sceneId?: string): string {
  const ready = readyAssets(doc);
  if (!ready.length) return '';
  const here = sceneId ? ready.filter(a => a.scenes.includes(sceneId)) : [];
  const line = (a: StoryAsset & { file: AssetFile }) => a.file.clip
    ? `- pic(c, '${a.id}', …, {at}): ${a.name} (a clip of a real recording, ${clipSeconds(a.file.clip)} s long, ${ratio(a.file)}: at, seconds into it, plays it): ${a.description}`
    : `- pic(c, '${a.id}', …): ${a.name} (${a.kind}, ${isTransparent(a.file) ? 'transparent background' : a.kind === 'photo' ? 'a rectangular photo' : 'a rectangular picture on its own background'}, ${ratio(a.file)}${a.file.planes?.length ? `, sliced into ${a.file.planes.length} planes: it shows depth as it moves across the frame` : ''}): ${a.description}`;
  const brief = (a: StoryAsset & { file: AssetFile }) => `${a.id} (${a.name}, ${ratio(a.file)})`;
  const others = ready.filter(a => !here.includes(a));
  return [
    `## The video's pictures (real logos and photos, drawn with pic())`,
    here.length ? `Meant for this scene: show each where the scene names its subject, instead of a box or a label standing in for it.\n${here.map(line).join('\n')}` : '',
    others.length && sceneId ? `${here.length ? 'Also in the video (use one here only where this scene names its subject)' : 'Also in the video (use one where this scene names its subject, instead of a box or a label standing in for it)'}: ${others.map(brief).join('; ')}.` : '',
    others.length && !sceneId ? `Use one where the video names its subject, instead of a box or a label standing in for it:\n${others.map(line).join('\n')}` : '',
  ].filter(Boolean).join('\n');
}
