// Sharing a storyboard: what reaches the studio from elsewhere (through a tunnel, which marks what it forwards) gets in
// only with an invite or the owner's key; an invite opens one storyboard to watch and to comment on its scenes, parts
// of their picture, their narration and visuals, and nothing that runs, renders, exports or changes it. The gate and the share API run here as servers and
// are asked the way a tunnel would ask them.
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import type { Plugin } from 'vite';
import type { InviteView, ShareComments, ShareStatus, ShareView, ShareWritten } from '../src/storyboard/share.ts';
import type { StoryboardDoc, StoryScene } from '../src/storyboard/types.ts';

type Middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => void;
let data: string, gateUrl: string, apiUrl: string, servers: http.Server[] = [];
let gate: typeof import('../tools/share-gate.ts'), store: typeof import('../tools/storyboard-store.ts');

/** A plugin's middleware as a server; what it lets through answers 200 "through". */
function serve(plugin: Plugin): Promise<string> {
  let mw: Middleware | undefined;
  (plugin.configureServer as (s: unknown) => void)({ middlewares: { use: (m: Middleware) => { mw = m; } }, config: { cacheDir: '/cache/servers/1' } });
  const server = http.createServer((req, res) => mw!(req, res, () => { res.statusCode = 200; res.end('through'); }));
  servers.push(server);
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)));
}

before(async () => {
  data = await mkdtemp(path.join(os.tmpdir(), 'share-'));
  process.env.CS_MOTION_DATA = data;
  gate = await import('../tools/share-gate.ts');
  store = await import('../tools/storyboard-store.ts');
  gateUrl = await serve(gate.shareGate());
  apiUrl = await serve((await import('../tools/vite-share.ts')).shareApi());
});
after(async () => { for (const s of servers) s.close(); await rm(data, { recursive: true, force: true }); });

const scene = (id: string, k: number): StoryScene => ({
  id, title: id, short: id, start: (k - 1) * 5, end: k * 5, category: 'main', chapter: 'one', camera: { shot: '', angle: '', move: '', transition: 'cut' },
  narration: [{ id: `p${k}a`, say: 'First sentence.' }, { id: `p${k}b`, say: 'Second sentence.' }], visuals: ['A logo', 'A chart'], motion: [], onScreen: [], composition: '', thumb: 0.5,
});
const doc = (id: string) => ({
  version: 1, id, title: `Board ${id}`, duration: 10, legend: [], categories: { main: { label: 'Main', color: '#888888' } }, chapters: [{ id: 'one', name: 'One', title: 'One' }],
  scenes: [scene('intro', 1), scene('outro', 2)],
  review: { revision: 1, findings: [{ id: 'fact01', kind: 'factual', text: 'A private factual finding', at: 1 }, { id: 'note01', kind: 'note', text: 'Tighten this', scenes: ['intro'], anchor: { section: 'narration', item: 0, quote: 'First sentence.' }, at: 2 }] },
}) as unknown as StoryboardDoc;

/** Through the tunnel: Cloudflare's headers and its host, with the cookies given. */
const tunnel = (cookie = '') => ({ 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-for': '203.0.113.9', 'x-forwarded-proto': 'https', host: 'name.trycloudflare.com', ...(cookie && { cookie }) });
const ask = (base: string, url: string, init: { method?: string; headers?: Record<string, string>; body?: unknown } = {}) =>
  fetch(`${base}${url}`, { method: init.method ?? 'GET', redirect: 'manual', headers: { accept: 'application/json', ...(init.body !== undefined && { 'content-type': 'application/json' }), ...init.headers }, ...(init.body !== undefined && { body: JSON.stringify(init.body) }) });

test('a request is remote when a tunnel forwarded it, another machine sent it, or it names another host', () => {
  assert.equal(gate.isRemote({ headers: { host: '127.0.0.1:5173' }, socket: { remoteAddress: '127.0.0.1' } }), false);
  assert.equal(gate.isRemote({ headers: { host: 'localhost:5173' }, socket: { remoteAddress: '::ffff:127.0.0.1' } }), false);
  assert.equal(gate.isRemote({ headers: { host: 'localhost:5173', 'cf-connecting-ip': '1.2.3.4' }, socket: { remoteAddress: '127.0.0.1' } }), true, 'a tunnel that rewrites the host still marks what it forwards');
  assert.equal(gate.isRemote({ headers: { host: 'name.trycloudflare.com' }, socket: { remoteAddress: '127.0.0.1' } }), true);
  assert.equal(gate.isRemote({ headers: { host: '127.0.0.1:5173' }, socket: { remoteAddress: '192.168.1.20' } }), true);
});

test('a guest reaches the review page, its code and its own storyboard\'s media and share API, nothing else', () => {
  const may = (url: string, method = 'GET') => gate.guestMay(method, url, 'ai', '/cache/servers/1');
  for (const url of ['/review.html', '/review.html?x=1', '/src/review/main.tsx', '/node_modules/.vite/deps/react.js?v=1', '/@vite/client', '/@react-refresh', '/@id/__x00__react',
    '/@fs/cache/servers/1/deps/react.js', '/@fs/Users/me/app/node_modules/x.js', '/api/voice/ai/full.wav', '/api/sound/ai/music/track.mp3', '/scenes/assets/ai/openai-logo-1.svg', '/favicon.svg']) assert.ok(may(url), url);
  assert.ok(may('/api/share/comment', 'POST'));
  for (const url of ['/storyboard.html', '/api/storyboards', '/api/storyboards/ai', '/api/voice/status', '/api/voice/other/full.wav', '/api/voice/ai/', '/scenes/assets/other/x.png',
    '/storyboards/ai.json', '/tools/api-keys.ts', '/renders/voice/ai/full.wav', '/@fs/etc/passwd', '/src/../tools/x.ts', '/src/%2e%2e/tools/x.ts', '/ollama/api/tags', '/api/scenes/x']) assert.ok(!may(url), url);
  assert.ok(!may('/api/voice/ai/full.wav', 'POST'), 'no writes outside the share API');
  assert.ok(!may('/src/review/main.tsx', 'PUT'));
});

test('through the tunnel: strangers are turned away, an invite opens one storyboard to watch and comment, revoking ends it', async () => {
  await store.updateStoryboard('ai', () => doc('ai'));
  await store.updateStoryboard('other', () => doc('other'));
  // Before anything is shared, the tunnel opens nothing; this computer opens everything.
  assert.equal((await ask(gateUrl, '/storyboard.html', { headers: tunnel() })).status, 403);
  assert.equal((await ask(gateUrl, '/api/storyboards', { headers: tunnel() })).status, 403);
  assert.equal((await ask(gateUrl, '/api/storyboards', { headers: { host: '127.0.0.1' } })).status, 200);
  assert.equal((await ask(apiUrl, '/api/share/invites?board=ai', { headers: tunnel() })).status, 403);

  // The owner, at this computer, makes an invite and says where the studio is reached from.
  const made = await (await ask(apiUrl, '/api/share/invites', { method: 'POST', body: { board: 'ai', label: '  For   Anna ' } })).json() as InviteView;
  assert.deepEqual([made.board, made.label, made.comments], ['ai', 'For Anna', 0]);
  assert.equal((await ask(apiUrl, '/api/share/base', { method: 'POST', body: { base: 'ftp://x' } })).status, 400);
  assert.deepEqual(await (await ask(apiUrl, '/api/share/base', { method: 'POST', body: { base: 'https://name.trycloudflare.com/storyboard.html' } })).json(), { base: 'https://name.trycloudflare.com' });
  assert.equal((await ask(apiUrl, '/api/share/invites', { method: 'POST', body: { board: 'nope' } })).status, 404);

  // The link sets the invite's cookie and opens the review page; a wrong one says the invite has ended.
  assert.equal((await ask(gateUrl, `/invite/${'x'.repeat(32)}`, { headers: tunnel() })).status, 404);
  const opened = await ask(gateUrl, `/invite/${made.token}`, { headers: tunnel() });
  assert.equal(opened.status, 302);
  assert.equal(opened.headers.get('location'), '/review.html');
  const cookie = opened.headers.get('set-cookie')!;
  assert.match(cookie, /^cs_invite=[\w-]+; Path=\/; Max-Age=31536000; HttpOnly; SameSite=Lax; Secure$/);
  const guest = tunnel(cookie.split(';')[0]);

  // What the guest's browser may ask for, and what it may not.
  assert.equal((await ask(gateUrl, '/review.html', { headers: guest })).status, 200);
  assert.equal((await ask(gateUrl, '/api/voice/ai/full.wav', { headers: guest })).status, 200);
  const typed = await ask(gateUrl, '/storyboard.html', { headers: guest });
  assert.deepEqual([typed.status, typed.headers.get('location')], [302, '/review.html']);
  for (const [method, url] of [['GET', '/api/storyboards'], ['GET', '/api/storyboards/ai'], ['POST', '/api/voice/generate'], ['POST', '/api/video/start'], ['GET', '/api/voice/other/full.wav'], ['DELETE', '/api/storyboards/ai'], ['POST', '/api/storyboards/ai/assets/propose']]) {
    assert.equal((await ask(gateUrl, url, { method, headers: guest })).status, 403, `${method} ${url}`);
  }
  // A page asked for in a browser is told why, in words.
  const refused = await ask(gateUrl, '/storyboard.html', { headers: tunnel() });
  assert.match(await (await fetch(`${gateUrl}/storyboard.html`, { headers: { ...tunnel(), accept: 'text/html' } })).text(), /This studio is private/);
  assert.equal(refused.status, 403);

  // The share API: who the page is for, what it shows (comments only among the findings), and comments with names.
  const me = await (await ask(apiUrl, '/api/share/me?board=other', { headers: guest })).json() as { role: string; board: string; title: string; label: string };
  assert.deepEqual(me, { role: 'guest', board: 'ai', title: 'Board ai', label: 'For Anna' }, 'a guest\'s board is the invite\'s, whatever the page asks');
  const view = await (await ask(apiUrl, '/api/share/view', { headers: guest })).json() as ShareView;
  assert.deepEqual(view.doc.review?.findings.map(f => f.id), ['note01'], 'the plan\'s private findings are not shown');
  assert.equal(view.voice, null);
  assert.equal((await ask(apiUrl, '/api/share/invites?board=ai', { headers: guest })).status, 403, 'a guest cannot list or make invites');
  assert.equal((await ask(apiUrl, '/api/share/comment', { method: 'POST', headers: guest, body: { name: ' ', scene: 'intro', section: 'narration', text: 'x' } })).status, 400);
  assert.equal((await ask(apiUrl, '/api/share/comment', { method: 'POST', headers: guest, body: { name: 'Anna', scene: 'intro', section: 'keep', text: 'x' } })).status, 400);
  assert.equal((await ask(apiUrl, '/api/share/comment', { method: 'POST', headers: guest, body: { name: 'Anna', scene: 'intro', section: 'visuals', item: 9, text: 'x' } })).status, 400);
  assert.equal((await ask(apiUrl, '/api/share/comment', { method: 'POST', headers: guest, body: { name: 'Anna', scene: 'intro', section: 'scene', area: { x: 0.9, y: 0, w: 0.5, h: 0.1 }, text: 'x' } })).status, 400, 'a part of the picture is inside the frame');
  assert.equal((await ask(apiUrl, '/api/share/comment', { method: 'POST', headers: guest, body: { name: 'Anna', scene: 'intro', section: 'narration', item: 0, area: { x: 0, y: 0, w: 0.1, h: 0.1 }, text: 'x' } })).status, 400, 'a part of the picture belongs to the scene');
  // A write is answered with only what it made (the storyboard is large), the comments' hash before and after it, and
  // a stamp that moves only with the rest; the comments come only to a page whose hash is not theirs.
  const post = async (url: string, body: object) => await (await ask(apiUrl, url, { method: 'POST', headers: guest, body })).json() as ShareWritten;
  let w = await post('/api/share/comment', { name: '  Anna  K ', scene: 'intro', section: 'visuals', item: 0, quote: 'A logo', text: 'Use the current logo.' });
  assert.deepEqual([w.stamp, w.before], [view.stamp, view.hash]);
  const mine = w.comment!;
  assert.deepEqual([mine.by, mine.invite, mine.kind, mine.scenes, mine.anchor], ['Anna K', made.id, 'note', ['intro'], { section: 'visuals', item: 0, quote: 'A logo' }]);
  let hash = w.hash;
  w = await post('/api/share/comment', { name: 'Anna', scene: 'outro', section: 'scene', quote: 'Board ai 2', text: 'Too long.' });
  assert.equal(w.before, hash);
  assert.deepEqual(w.comment!.anchor, { section: 'scene', quote: 'Board ai 2' });
  hash = w.hash;
  w = await post('/api/share/comment', { name: 'Anna', scene: 'intro', section: 'scene', at: 1.234, area: { x: 0.2, y: 0.1, w: 0.25, h: 0.2 }, text: 'This label overlaps.' });
  assert.deepEqual(w.comment!.anchor, { section: 'scene', at: 1.2, area: { x: 0.2, y: 0.1, w: 0.25, h: 0.2 }, quote: 'The picture at 1.2 s into the scene, the marked area 20–45% from the left, 10–30% from the top' },
    'the part of the picture is quoted in words, for the plan and its chat');
  const look = async (have: string) => await (await ask(apiUrl, `/api/share/comments?have=${have}`, { headers: guest })).json() as ShareComments;
  assert.equal((await look(w.hash)).comments, undefined, 'a page that has the comments gets none');
  assert.deepEqual((await look(hash)).comments!.map(f => f.id), ['note01', mine.id, (await look('')).comments![2].id, w.comment!.id]);
  hash = w.hash;
  w = await post('/api/share/reply', { name: 'Anna', id: 'note01', text: 'Agreed.' });
  assert.deepEqual([w.reply!.id, w.reply!.reply.by, w.reply!.reply.text, w.reply!.reply.invite, w.before], ['note01', 'Anna', 'Agreed.', made.id, hash]);
  w = await post('/api/share/reply', { name: 'Anna', id: 'note01', text: 'Again.' });
  assert.equal((await look(w.hash)).comments, undefined);
  assert.equal((await ask(apiUrl, '/api/share/reply', { method: 'POST', headers: guest, body: { name: 'Anna', id: 'fact01', text: 'Seen it.' } })).status, 404, 'a private finding cannot be answered');
  // The owner sees who opened it and how much they wrote; the comments are in the plan, with the name.
  const status = await (await ask(apiUrl, '/api/share/invites?board=ai')).json() as ShareStatus;
  assert.deepEqual(status.invites.map(i => [i.label, i.opened, i.comments]), [['For Anna', 1, 5]]);
  assert.equal(status.base, 'https://name.trycloudflare.com');
  assert.equal((await store.readStoryboard('ai')).review!.findings.find(f => f.id === mine.id)?.by, 'Anna K');

  // The owner's key opens the whole studio through the tunnel.
  const key = await ask(gateUrl, `/owner/${status.ownerKey}`, { headers: tunnel() });
  assert.deepEqual([key.status, key.headers.get('location')], [302, '/storyboard.html']);
  assert.equal((await ask(gateUrl, '/api/storyboards', { headers: tunnel(key.headers.get('set-cookie')!.split(';')[0]) })).status, 200);

  // Revoked, the invite opens nothing.
  assert.deepEqual(await (await ask(apiUrl, '/api/share/revoke', { method: 'POST', body: { id: made.id } })).json(), { ok: true });
  assert.equal((await ask(gateUrl, '/review.html', { headers: guest })).status, 403);
  assert.equal((await ask(gateUrl, `/invite/${made.token}`, { headers: tunnel() })).status, 404);
  assert.equal((await ask(apiUrl, '/api/share/view', { headers: guest })).status, 403);
});
