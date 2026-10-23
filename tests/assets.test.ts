// Assets: the real-world pictures a video shows. A model proposes them from the script; the creator accepts them;
// the free sources are searched for each accepted one and a model chooses among what came back; the picture is
// kept in the project with where it came from; a logo can be redrawn as an SVG; removing an asset removes its files.
// The model and the web are fakes here: the sources are answered from fixtures shaped like their real APIs.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import type { ChatClient, ChatRequest, ChatResult } from '../src/agents/ollama.ts';
import type { StoryAsset, StoryboardDoc, StoryScene } from '../src/storyboard/types.ts';
import { QUADRANTS } from './support/png.ts';

let data: string;
let job: typeof import('../tools/asset-job.ts'), sources: typeof import('../tools/asset-sources.ts'), store: typeof import('../tools/storyboard-store.ts');
let assets: typeof import('../src/storyboard/assets.ts'), types: typeof import('../src/storyboard/types.ts');

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'assets-'));
  process.env.CS_MOTION_DATA = data;
  job = await import('../tools/asset-job.ts');
  sources = await import('../tools/asset-sources.ts');
  store = await import('../tools/storyboard-store.ts');
  assets = await import('../src/storyboard/assets.ts');
  types = await import('../src/storyboard/types.ts');
});
after(() => rm(data, { recursive: true, force: true }));

const scene = (id: string, say: string, k: number): StoryScene => ({
  id, title: id, short: id, start: 0, end: 6, category: 'main', chapter: 'one', camera: { shot: '', angle: '', move: '', transition: 'cut' },
  narration: [{ id: `p${k}`, say }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 0.5,
});
const DOC = {
  version: 1, id: 'ai-models', title: 'Every AI model, explained', duration: 18, legend: [], categories: { main: { label: 'Main', color: '#888888' } },
  chapters: [{ id: 'one', name: 'One', title: 'The labs' }],
  scenes: [scene('claude-origin', 'In 2021 a group left OpenAI to start Anthropic.', 1), scene('chatgpt', 'ChatGPT comes from OpenAI.', 2), scene('end', 'That is the map.', 3)],
} as unknown as StoryboardDoc;
const BOARD = 'ai-models';

const reply = (content: string, cost = 0.01): ChatResult => ({ content, evalCount: 1, evalSeconds: 0, loadSeconds: 0, totalSeconds: 0, cost });
const until = async (what: () => unknown) => { for (let k = 0; k < 3000 && !what(); k++) await new Promise(r => setTimeout(r, 5)); assert.ok(what(), 'waited too long'); };

/** A PNG's first bytes, enough to read its type and size. */
const png = (w: number, h: number) => { const b = Buffer.alloc(40); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b); b.write('IHDR', 12); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
const ANTHROPIC_SVG = '<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Anthropic</title><path d="M17.3 3.5h-3.7l6.7 16.9H24Z"/></svg>';
const SIMPLE = [{ title: 'Anthropic', slug: 'anthropic', hex: '191919', source: 'https://www.anthropic.com' }, { title: 'Claude', slug: 'claude', hex: 'D97757', source: 'https://claude.ai' }];
const WIKI = { query: { pages: [{ title: 'Anthropic', index: 1, fullurl: 'https://en.wikipedia.org/wiki/Anthropic', pageimage: 'Anthropic_logo.svg',
  original: { source: 'https://upload.wikimedia.org/wikipedia/commons/7/78/Anthropic_logo.svg', width: 1000, height: 120 },
  thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Anthropic_logo.svg/400px-Anthropic_logo.svg.png', width: 400, height: 48 } }] } };
const COMMONS = { query: { pages: [
  { title: 'File:Anthropic office.jpg', index: 2, imageinfo: [{ url: 'https://upload.wikimedia.org/a/office.jpg', width: 4000, height: 3000, mime: 'image/jpeg',
    thumburl: 'https://upload.wikimedia.org/thumb/a/office.jpg/400px-office.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Anthropic_office.jpg',
    extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: '<a href="x">Jane Doe</a>' } } }] },
  { title: 'File:Anthropic logo.svg', index: 1, imageinfo: [{ url: 'https://upload.wikimedia.org/wikipedia/commons/7/78/Anthropic_logo.svg', width: 1000, height: 120, mime: 'image/svg+xml' }] },
  { title: 'File:Anthropic.pdf', index: 3, imageinfo: [{ url: 'https://upload.wikimedia.org/a/x.pdf', width: 1, height: 1, mime: 'application/pdf' }] },
] } };

/** The web as the sources answer: by host and path. `down` makes a host fail. */
function web(down = new Set<string>()) {
  const asked: string[] = [];
  const fetcher = async (url: string) => {
    asked.push(url);
    const u = new URL(url);
    if (down.has(u.host)) return new Response('no', { status: 503 });
    const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json' } });
    if (u.host === 'cdn.jsdelivr.net' && u.pathname.endsWith('/data/simple-icons.json')) return json(SIMPLE);
    if (u.host === 'cdn.jsdelivr.net' && u.pathname.endsWith('/anthropic.svg')) return new Response(ANTHROPIC_SVG);
    if (u.host === 'en.wikipedia.org') return json(WIKI);
    if (u.host === 'commons.wikimedia.org') return json(COMMONS);
    if (u.host === 'api.openverse.org') return json({ results: [] });
    if (url.endsWith('.svg')) return new Response(`<?xml version="1.0"?>\n${ANTHROPIC_SVG.replace('<title>', '<script>alert(1)</script><title>')}`);
    if (url.endsWith('.png') || url.endsWith('.jpg')) return new Response(png(400, 300));
    return new Response('not found', { status: 404 });
  };
  return { fetcher, asked };
}

test('the sources are searched by kind, each picture once, numbered, and a source that fails is said', async () => {
  sources.resetSimpleIcons();
  const asset = { id: 'anthropic-logo', name: 'Anthropic logo', kind: 'logo', subject: 'Anthropic', description: '', query: 'Anthropic logo', scenes: [], format: 'svg', status: 'accepted', by: 'model', at: 0 } as StoryAsset;
  const { fetcher } = web();
  const found = await sources.searchCandidates(asset, fetcher);
  assert.deepEqual(found.failed, []);
  assert.deepEqual(found.candidates.map(c => [c.id, c.source, c.url]), [
    ['c1', 'simpleicons', `${sources.SIMPLE_ICONS}/icons/anthropic.svg`],
    ['c2', 'wikipedia', 'https://upload.wikimedia.org/wikipedia/commons/7/78/Anthropic_logo.svg'],
    // Commons' copy of the same logo is the same file: kept once. Its photo is taken at a frame's width; the PDF is not a picture.
    ['c3', 'commons', 'https://upload.wikimedia.org/thumb/a/office.jpg/1600px-office.jpg'],
  ]);
  assert.equal(found.candidates[0].color, '191919');
  assert.deepEqual([found.candidates[2].license, found.candidates[2].author, found.candidates[2].width, found.candidates[2].height], ['CC BY-SA 4.0', 'Jane Doe', 1600, 1200]);
  assert.equal(found.candidates[1].preview, WIKI.query.pages[0].thumbnail.source);

  sources.resetSimpleIcons();
  const partly = await sources.searchCandidates(asset, web(new Set(['commons.wikimedia.org'])).fetcher);
  assert.deepEqual(partly.failed.map(f => f.source), ['commons']);
  assert.equal(partly.candidates.length, 2);
});

test('a model proposes assets from the script; the creator accepts, edits, adds and rejects them', async () => {
  await store.updateStoryboard(BOARD, () => DOC);
  let asked: ChatRequest | undefined;
  job.assetDeps.client = () => ({ chat: async req => { asked = req; return reply(JSON.stringify({ assets: [
    { name: 'Anthropic logo', kind: 'logo', subject: 'Anthropic', website: 'https://www.anthropic.com/', description: 'The Anthropic wordmark', query: 'Anthropic logo', scenes: ['claude-origin', 'nope'] },
    { name: 'OpenAI logo', kind: 'logo', subject: 'OpenAI', scenes: ['chatgpt', 'claude-origin'] },
    { name: 'Anthropic wordmark', kind: 'logo', subject: 'Anthropic' },
    { name: 'A data centre', kind: 'photo' },
  ] })); } } satisfies ChatClient);
  const { doc, added } = await job.proposeAssets(BOARD, { engine: 'claude', model: 'opus', ask: 'Only the labs.' });
  assert.equal(added, 3);
  assert.match(String(asked!.messages[1].content), /\[claude-origin\] 01 claude-origin\nNarration: In 2021/);
  assert.match(String(asked!.messages[1].content), /What the creator asks for\nOnly the labs\./);
  const [anthropic, openai, centre] = doc.assets!;
  assert.deepEqual([anthropic.id, anthropic.status, anthropic.format, anthropic.website, anthropic.scenes], ['anthropic-logo', 'proposed', 'svg', 'www.anthropic.com', ['claude-origin']]);
  assert.deepEqual([openai.id, openai.scenes, centre.format], ['openai-logo', ['chatgpt', 'claude-origin'], 'jpg']);

  // Proposing again lists what is there, and adds nothing already listed.
  const again = await job.proposeAssets(BOARD, { engine: 'claude', model: 'opus' });
  assert.equal(again.added, 0);
  assert.match(String(asked!.messages[1].content), /Assets already listed[\s\S]*- OpenAI logo \(logo\)/);

  const changed = await job.changeAssets(BOARD, {
    change: { 'anthropic-logo': { status: 'accepted' }, 'openai-logo': { status: 'accepted', query: '  OpenAI   blossom logo ', website: '' }, 'a-data-centre': { status: 'rejected' } },
    add: { name: 'Dario Amodei', kind: 'photo', description: 'A portrait of Dario Amodei', query: 'Dario Amodei', scenes: ['claude-origin', 'gone'] },
  });
  const by = (id: string) => changed.assets!.find(a => a.id === id)!;
  assert.deepEqual([by('openai-logo').status, by('openai-logo').query, 'website' in by('openai-logo')], ['accepted', 'OpenAI blossom logo', false]);
  assert.deepEqual([by('dario-amodei').status, by('dario-amodei').by, by('dario-amodei').format, by('dario-amodei').scenes], ['accepted', 'creator', 'jpg', ['claude-origin']]);
  await assert.rejects(job.changeAssets(BOARD, { change: { 'anthropic-logo': { kind: 'meme' as never } } }), /kind is one of/);
  await assert.rejects(job.changeAssets(BOARD, { remove: ['nobody'] }), /No asset "nobody"/);
});

test('finding: a model chooses among the pictures found, and the picture is kept with where it came from', async () => {
  sources.resetSimpleIcons();
  const { fetcher } = web();
  job.assetDeps.fetch = fetcher;
  const picks: ChatRequest[] = [];
  job.assetDeps.client = () => ({ chat: async req => {
    picks.push(req);
    const what = String(req.messages[1].content);
    // The logo: the Wikipedia one. The portrait: none of these is him.
    return reply(what.includes('Dario') ? '{"pick": null, "reason": "None shows Dario Amodei."}' : '{"pick": 2, "reason": "The official wordmark, as a vector."}');
  } });
  await assert.rejects(job.startAssetFind(BOARD, { engine: 'claude', model: 'opus', vision: true, assets: ['a-data-centre'] }), /not an accepted asset/);
  const started = await job.startAssetFind(BOARD, { engine: 'claude', model: 'opus', vision: true, assets: ['anthropic-logo', 'dario-amodei'] });
  assert.deepEqual(started.assets, ['anthropic-logo', 'dario-amodei']);
  await assert.rejects(job.startAssetFind(BOARD, { engine: 'claude', model: 'opus', vision: true }), /already being worked on/);
  await until(() => job.assetJobStatus(BOARD).last);
  const last = job.assetJobStatus(BOARD).last!;
  assert.deepEqual([last.ok, last.kept, last.missed], [true, 1, 1]);

  const logoAsk = picks.find(p => String(p.messages[1].content).startsWith('# The asset: Anthropic logo'))!;
  // The Simple Icons mark has no picture to look at: its markup is in the prompt. The others are attached.
  assert.match(String(logoAsk.messages[1].content), /1\. Simple Icons[^\n]*\(not attached: its SVG markup is below\)/);
  assert.match(String(logoAsk.messages[1].content), /2\. Wikipedia[^\n]*\(attached picture 1\)/);
  assert.equal(logoAsk.messages[1].images?.length, 2);

  const doc = await store.readStoryboard(BOARD);
  const logo = doc.assets!.find(a => a.id === 'anthropic-logo')!;
  assert.equal(logo.file?.how, 'found');
  assert.equal(logo.file?.mime, 'image/svg+xml');
  assert.match(logo.file!.src, /^scenes\/assets\/ai-models\/anthropic-logo-[a-z0-9]+\.svg$/);
  assert.deepEqual(logo.file?.credit, { source: 'wikipedia', title: 'Anthropic (Anthropic logo.svg)', page: 'https://en.wikipedia.org/wiki/File:Anthropic_logo.svg', license: 'see its file page' });
  assert.equal(logo.file?.note, 'The official wordmark, as a vector.');
  assert.equal(logo.candidates?.length, 3);
  const kept = await readFile(path.join(data, logo.file!.src), 'utf8');
  assert.doesNotMatch(kept, /script|<\?xml/, 'the SVG is kept made safe');
  assert.match(kept, /^<svg width="512" height="512"/);

  const dario = doc.assets!.find(a => a.id === 'dario-amodei')!;
  assert.equal(dario.file, undefined);
  assert.equal(dario.note, 'None shows Dario Amodei.');
  assert.ok(dario.candidates!.length > 0, 'what was found stays, to pick from');
});

test('the creator picks another picture, uses an earlier one again, uploads one; a model redraws it as an SVG', async () => {
  const before = (await store.readStoryboard(BOARD)).assets!.find(a => a.id === 'anthropic-logo')!;
  // The Simple Icons mark, kept in its brand colour.
  const picked = (await job.pickCandidate(BOARD, 'anthropic-logo', 'c1')).assets!.find(a => a.id === 'anthropic-logo')!;
  assert.equal(picked.file?.how, 'picked');
  assert.match(await readFile(path.join(data, picked.file!.src), 'utf8'), /^<svg fill="#191919"/);
  assert.deepEqual(picked.earlier?.map(f => f.src), [before.file!.src]);

  const back = (await job.useEarlierFile(BOARD, 'anthropic-logo', before.file!.src)).assets!.find(a => a.id === 'anthropic-logo')!;
  assert.equal(back.file?.src, before.file!.src);
  assert.deepEqual(back.earlier?.map(f => f.src), [picked.file!.src]);

  await assert.rejects(job.uploadAssetFile(BOARD, 'dario-amodei', Buffer.from('GIF89a…'), 'upload'), /GIF pictures are not kept/);
  await assert.rejects(job.uploadAssetFile(BOARD, 'dario-amodei', Buffer.from('hello'), 'upload'), /not a PNG, JPEG, WebP or SVG/);
  const uploaded = (await job.uploadAssetFile(BOARD, 'dario-amodei', png(800, 1000), 'upload')).assets!.find(a => a.id === 'dario-amodei')!;
  assert.deepEqual([uploaded.file?.how, uploaded.file?.width, uploaded.file?.height, uploaded.file?.mime], ['upload', 800, 1000, 'image/png']);
  assert.equal(uploaded.note, undefined, 'a picture clears what the search said');

  // A logo found as a picture is redrawn as a vector; the picture stays as an earlier file.
  // A clip: a sheet of 5 frames, 3 across, kept at one frame's size with how its frames sit.
  const clip = (await job.uploadAssetFile(BOARD, 'dario-amodei', png(900, 400), 'upload', { frames: 5, cols: 3, fps: 25 })).assets!.find(a => a.id === 'dario-amodei')!;
  assert.deepEqual([clip.file?.width, clip.file?.height, clip.file?.clip], [300, 200, { frames: 5, cols: 3, fps: 25 }]);
  await job.uploadAssetFile(BOARD, 'dario-amodei', png(800, 1000), 'upload');

  await job.uploadAssetFile(BOARD, 'openai-logo', png(600, 200), 'upload');
  let shown: ChatRequest | undefined;
  job.assetDeps.client = () => ({ chat: async req => { shown = req; return reply('Here it is:\n```svg\n<svg viewBox="0 0 300 100" xmlns="http://www.w3.org/2000/svg" onload="x()"><path d="M0 0h10v10z"/></svg>\n```'); } });
  await job.startAssetVector(BOARD, { engine: 'codex', model: 'gpt', asset: 'openai-logo' });
  await until(() => job.assetJobStatus(BOARD).last?.kind === 'vector');
  assert.equal(job.assetJobStatus(BOARD).last?.kept, 1);
  assert.equal(shown?.messages[1].images?.[0], png(600, 200).toString('base64'));
  const vector = (await store.readStoryboard(BOARD)).assets!.find(a => a.id === 'openai-logo')!;
  assert.deepEqual([vector.file?.how, vector.file?.mime, vector.file?.width, vector.file?.height, vector.earlier?.[0].how], ['vector', 'image/svg+xml', 512, 170.67, 'upload']);
  assert.doesNotMatch(await readFile(path.join(data, vector.file!.src), 'utf8'), /onload/);
  await assert.rejects(job.startAssetVector(BOARD, { engine: 'codex', model: 'gpt', asset: 'openai-logo' }), /an SVG already/);
});

test('without a model that sees, the likeliest picture is kept; with nothing found, the asset says so', async () => {
  sources.resetSimpleIcons();
  job.assetDeps.fetch = web(new Set(['en.wikipedia.org', 'commons.wikimedia.org', 'cdn.jsdelivr.net'])).fetcher;
  await job.changeAssets(BOARD, { add: { name: 'Mistral logo', kind: 'logo', description: 'Mistral AI logo', query: 'Mistral AI logo' } });
  await job.startAssetFind(BOARD, { engine: 'ollama', model: 'llama', vision: false, assets: ['mistral-logo'] });
  await until(() => job.assetJobStatus(BOARD).last?.kind === 'find' && !job.assetJobStatus(BOARD).job);
  const mistral = (await store.readStoryboard(BOARD)).assets!.find(a => a.id === 'mistral-logo')!;
  assert.equal(mistral.file, undefined);
  assert.match(mistral.note!, /^Nothing was found: simpleicons did not answer[\s\S]*Change its search words, or upload a picture\.$/);

  sources.resetSimpleIcons();
  job.assetDeps.fetch = web().fetcher;
  await job.startAssetFind(BOARD, { engine: 'ollama', model: 'llama', vision: false, assets: ['mistral-logo'] });
  await until(() => !job.assetJobStatus(BOARD).job);
  const found = (await store.readStoryboard(BOARD)).assets!.find(a => a.id === 'mistral-logo')!;
  assert.deepEqual([found.file?.how, found.file?.credit?.source, found.note], ['found', 'wikipedia', undefined]);
  assert.match(found.file!.note!, /cannot look at pictures/);
  const ranked = assets.rankCandidates({ kind: 'logo' } as StoryAsset, [
    { id: 'c1', source: 'openverse', url: 'a', title: 'photo', mime: 'image/jpeg' },
    { id: 'c2', source: 'commons', url: 'b', title: 'Mistral logo.svg', mime: 'image/svg+xml' },
  ]);
  assert.equal(ranked[0].id, 'c2');
});

test('removing an asset removes its files; a storyboard with assets reads back as one', async () => {
  const doc = await store.readStoryboard(BOARD);
  const logo = doc.assets!.find(a => a.id === 'anthropic-logo')!;
  const files = [logo.file!.src, ...logo.earlier!.map(f => f.src)].map(src => path.join(data, src));
  assert.ok(files.every(f => existsSync(f)));
  const after = await job.changeAssets(BOARD, { remove: ['anthropic-logo'] });
  assert.ok(!after.assets!.some(a => a.id === 'anthropic-logo'));
  assert.ok(files.every(f => !existsSync(f)), 'its files went with it');

  assert.ok(types.checkStoryboard(after).doc);
  const bad = { ...after, assets: [{ ...after.assets![0], file: { ...after.assets![0].file, src: '../../etc/passwd' } }] };
  assert.match(types.checkStoryboard(bad).errors.join(' '), /assets must be/);
  // A newer cut of the storyboard keeps its assets.
  assert.deepEqual(types.carryProduction({ ...DOC }, after).assets, after.assets);
});

test('SVGs are kept safe and sized, and the drawings are told which pictures there are', () => {
  const evil = '<svg width="100" height="50" onload="alert(1)"><script>alert(2)</script><a href="javascript:alert(3)"><rect fill="url(http://x/y)"/></a><use href="#a"/><image href="https://x/y.png"/><foreignObject><div/></foreignObject></svg>';
  const safe = assets.sanitizeSvg(evil);
  assert.deepEqual([safe.width, safe.height], [100, 50]);
  assert.doesNotMatch(safe.svg, /onload|script|javascript|https?:\/\/(?!www\.w3\.org\/2000\/svg)|foreignObject/);
  assert.match(safe.svg, /<use href="#a"\/>/);
  assert.match(safe.svg, /viewBox="0 0 100 50"/);
  assert.throws(() => assets.sanitizeSvg('<html></html>'), /not an SVG/);
  assert.deepEqual(assets.svgSize('<svg viewBox="0 0 300 100" width="600">'), { width: 600, height: 200 });

  const doc = {
    scenes: [{ id: 'a' }, { id: 'b' }],
    assets: [
      { id: 'openai-logo', name: 'OpenAI logo', kind: 'logo', description: 'The knot', scenes: ['a'], status: 'accepted', file: { mime: 'image/svg+xml', width: 300, height: 100 } },
      { id: 'dario', name: 'Dario Amodei', kind: 'photo', description: 'A portrait', scenes: ['b'], status: 'accepted', file: { mime: 'image/jpeg', width: 800, height: 1000 } },
      { id: 'later', name: 'Not found yet', kind: 'logo', description: '', scenes: ['a'], status: 'accepted' },
      { id: 'no', name: 'Rejected', kind: 'logo', description: '', scenes: ['a'], status: 'rejected', file: { mime: 'image/png', width: 1, height: 1 } },
    ],
  } as unknown as StoryboardDoc;
  const section = assets.assetSection(doc, 'a');
  assert.match(section, /Meant for this scene[^\n]*\n- pic\(c, 'openai-logo', …\): OpenAI logo \(logo, transparent background, 3:1 wide\): The knot/);
  assert.match(section, /Also in the video \(use one here only where this scene names its subject\): dario \(Dario Amodei, 1:1\.3 tall\)\./);
  assert.doesNotMatch(section, /A portrait/);
  assert.match(assets.assetSection(doc), /- pic\(c, 'dario', …\): Dario Amodei \(photo, a rectangular photo, 1:1\.3 tall\): A portrait/);
  assert.doesNotMatch(section, /later|Rejected/);
  assert.equal(assets.assetSection({ scenes: [], assets: [] }), '');
  // A clip is told as one, with how long it plays and how to play it.
  const played = { scenes: [{ id: 'a' }], assets: [{ id: 'battle', name: 'Battle recording', kind: 'screenshot', description: 'The fight', scenes: ['a'], status: 'accepted', file: { mime: 'image/jpeg', width: 640, height: 360, clip: { frames: 75, cols: 12, fps: 25 } } }] } as unknown as StoryboardDoc;
  assert.match(assets.assetSection(played, 'a'), /- pic\(c, 'battle', …, \{at\}\): Battle recording \(a clip of a real recording, 3 s long, 1\.8:1 wide: at, seconds into it, plays it\): The fight/);
});

test('a scene that draws a picture with pic() passes the sandbox check, where the pictures stand in as frames', async () => {
  const { checkAnimaticCode } = await import('../tools/animatic-check.ts');
  const style = "const P = { bg: '#fff', bg2: '#eee', ink: '#111', ind: '#fff', muted: '#888', dim: '#ccc', shadow: '#0002', deep: '#000', accent: '#0af', warn: '#f50' };\nfunction background(c, s) { c.fillStyle = P.bg; c.fillRect(0, 0, W, H); }";
  const code = "function draw(c, s, d) {\n  pic(c, 'openai-logo', 800, 450, 600, 200, { a: seg(s, 0, 1), tint: P.ink });\n  pic(c, 'dario', 300, 450, 240, 300, { fit: 'cover', r: 12, sc: pop(s, 1) });\n  pic(c, 'none', 1300, 450, 0, 100);\n}";
  const checked = checkAnimaticCode(style, code, 'cut', 4, [0, 1, 2, 4]);
  assert.deepEqual(checked, { errors: [], warnings: [] });
});

test('a logo is finished once it is a vector or see-through; a photo never needs finishing', () => {
  const rgba = png(10, 10); rgba[25] = 6;
  const rgb = png(10, 10); rgb[25] = 2;
  assert.equal(sources.hasAlpha(rgba), true);
  assert.equal(sources.hasAlpha(rgb), false);
  const file = (more: object) => ({ src: 'scenes/assets/b/x.png', mime: 'image/png', width: 1, height: 1, bytes: 1, how: 'found', at: 0, ...more });
  const logo = (f: object) => ({ format: 'svg', file: file(f) }) as unknown as StoryAsset;
  assert.equal(assets.needsFinish(logo({})), 'vector');
  assert.equal(assets.needsFinish(logo({ transparent: true })), null);
  assert.equal(assets.needsFinish(logo({ how: 'transparent' })), null);
  assert.equal(assets.needsFinish(logo({ mime: 'image/svg+xml' })), null);
  assert.equal(assets.needsFinish({ format: 'png', file: file({ mime: 'image/jpeg' }) } as unknown as StoryAsset), 'transparent');
  assert.equal(assets.needsFinish({ format: 'jpg', file: file({ mime: 'image/jpeg' }) } as unknown as StoryAsset), null);
});

test('picture sizes are read from PNG, JPEG and WebP headers', async () => {
  const { imageSize } = await import('../tools/image-store.ts');
  assert.deepEqual(imageSize(QUADRANTS), { width: 2, height: 2 });
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8, 0x01, 0xe0, 0x02, 0x80, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(imageSize(jpeg), { width: 640, height: 480 });
  const webp = Buffer.alloc(32); webp.write('RIFF', 0); webp.write('WEBPVP8X', 8); webp.writeUIntLE(1919, 24, 3); webp.writeUIntLE(1079, 27, 3);
  assert.deepEqual(imageSize(webp), { width: 1920, height: 1080 });
  assert.equal(imageSize(Buffer.from('not a picture at all, just text here')), null);
});
