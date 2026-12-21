// The studio's chat (docs/chat-plan.md), in the API process. Each answer is a process of its own (tools/chat/turn.ts),
// started here and followed through the chat's turn file, so it carries on through the API's restarts.
//   GET  /api/chat/refs                        what the chat's field completes an @reference to
//   GET  /api/chat/<scope>                     the chats of a storyboard (its id) or of the library (_library), newest first
//   POST /api/chat/<scope>/send                {chat?, text, context?, engine?, auto?, images?, files?}: a message (a new chat without chat), and its answer started;
//                                              images: [{data (a data: URL of a PNG, JPEG, WebP or GIF), name?}], pasted or dropped;
//                                              files: [{data (a data: URL of any file), name}], attached
//   GET  /api/chat/<scope>/<chat>/images/<file> a picture the creator put in a message
//   GET  /api/chat/<scope>/<chat>/files/<file>  a file the creator attached to a message
//   GET  /api/chat/<scope>/<chat>              the chat, and the answer being written ({chat, turn, live})
//   POST /api/chat/<scope>/review-loop         {scope?: scene | chapter (the default) | video, chapter?, scene?, brief?, images?,
//                                              rounds? (0: review only), engine?, reviewer?, take?}: a scene, a chapter or the whole video (its drawn scenes)
//                                              reviewed and improved by two agents in turn, against the creator's aim and
//                                              pictures when given, in a chat of its own (tools/chat/review-loop.ts): {chat};
//                                              take: one version ("<scene>@<take>") in the scenes of the scope it plays, changed
//                                              alone, rather than the takes that play; reviewer: the reviewer's own engine (else engine's)
//   POST /api/chat/<scope>/<chat>/stop         stop the answer being written, and a review loop with it (what it did stays)
//   POST /api/chat/<scope>/<chat>/engine       {engine: {engine, model, effort?}}: who answers this chat from now on
//   POST /api/chat/<scope>/<chat>/rename       {title}
//   POST /api/chat/<scope>/<chat>/approve      {approval, ok}: run a request the chat put to the creator, or decline it
//   POST /api/chat/<scope>/<chat>/auto         {on}: the chat runs its requests without asking (deleting still waits), and carries
//                                              on by itself when a run it started ends
//   POST /api/chat/<scope>/<chat>/undo         {change}: take back a change the chat made
//   POST /api/chat/<scope>/<chat>/delete       the chat and its folder (what it changed stays)
//   POST /api/chat/<scope>/schedule            {chat?, text, at? | reset?, context?, engine?, auto?, images?, files?}: a message to go later (a new
//                                              chat without chat): at a time (ms), or once Claude's usage limit resets
//   POST /api/chat/<scope>/<chat>/unschedule   {scheduled}: a scheduled message taken back, or one stopped being followed
//   POST /api/chat/<scope>/<chat>/reschedule   {scheduled, at}: a scheduled message moved (at: now sends it now)
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, openSync } from 'node:fs';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Plugin } from 'vite';
import { ENGINE_IDS, type EngineId } from '../src/agents/engines.ts';
import { ATTACHED_FILE, CHAT_ID, IMAGE_FILE, LIBRARY_SCOPE, MAX_CLIP_BYTES, MAX_FILE_BYTES, isAnimatedPicture, MAX_FILES, MAX_IMAGE_BYTES, MAX_MESSAGE, MAX_RETRIES, MAX_SCHEDULE_MS, MAX_SEND_BYTES, LOOP_REFS, LOOP_ROUNDS, MAX_LOOP_BRIEF, SCOPE, SPECIALISTS, alwaysAsks, titleOf, whenText, type Chat, type ChatFile, type ChatImage, type ChatApproval, type ChatChange, type ChatEngine, type ChatPart, type ChatScheduled, type ChatTurn, type ChatUndo, type KeptText, type LoopScope, type PageContext } from '../src/chat/types.ts';
import { API_PORT } from './api-process.ts';
import { listJobHistory } from './job-history.ts';
import { changeAssets } from './asset-job.ts';
import { setSceneStills } from './stills-store.ts';
import { restoreLook2DScene, undoLook2DShared } from './look2d-job.ts';
import { recordOutcome } from './training-log.ts';
import { refOptions } from './chat/index.ts';
import { CHATS, changeScheduled, chatDir, compactChat, filesDir, holdsTexts, imagesDir, keptText, listChats, liveTurn, loopRunning, newId, readChat, readEffects, readScheduled, removeChat, runsFile, scheduledFile, startTurn, turnRunning, updateChat, writeChat, writeTurn } from './chat/store.ts';
import { nextReset, scheduledStep } from './chat/schedule.ts';
import { restoreDecision } from './chat/decisions.ts';
import { readMeters } from './claude-meters.ts';
import { hold } from './busy.ts';
import { changeFindings, editPlan, restoreScenes } from './plan-review.ts';
import { ROOT } from './paths.ts';
import { readLibraryLook } from './look-library-store.ts';
import { nextStep, unblocked } from './chat/plan.ts';
import { STORYBOARDS_DIR, readStoryboard, storyboardPath, updateStoryboard } from './storyboard-store.ts';
import { mergeStoryboard, sceneLookOf, type StoryboardDoc } from '../src/storyboard/types.ts';
import { readMotion, readMotionFile, writeMotionFile } from './motion/store.ts';
import type { Regeneration, RegenerationStatus } from '../src/storyboard/regenerate.ts';
import type { Look2DPaused } from '../src/storyboard/api.ts';
import { fail, readBody, reply, sameOrigin } from './http.ts';

const MODEL = /^[A-Za-z0-9][\w.:/[\]-]{0,119}$/;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
export const DEFAULT_ENGINE: ChatEngine = { engine: 'claude', model: 'opus', effort: 'medium' };

function engineOf(v: unknown): ChatEngine | undefined {
  const e = v as Partial<ChatEngine> | undefined;
  if (!e || !ENGINE_IDS.includes(e.engine as EngineId) || typeof e.model !== 'string' || !MODEL.test(e.model)) return undefined;
  return { engine: e.engine as EngineId, model: e.model, ...(typeof e.effort === 'string' && /^[a-z]{2,12}$/.test(e.effort) && { effort: e.effort }) };
}
function contextOf(v: unknown): PageContext | undefined {
  const c = v as Partial<PageContext> | undefined;
  if (!c || typeof c !== 'object') return undefined;
  const id = (x: unknown) => (typeof x === 'string' && /^[A-Za-z0-9][\w-]{0,79}$/.test(x) ? x : undefined);
  const page = (['storyboard', 'looks', 'storyboards', 'other'] as const).find(p => p === c.page) ?? 'other';
  const board = id(c.board), scene = id(c.scene), workspace = id(c.workspace);
  return { page, ...(board && { board }), ...(scene && { scene }), ...(typeof c.time === 'number' && Number.isFinite(c.time) && c.time >= 0 && { time: Math.round(c.time * 10) / 10 }), ...(workspace && { workspace }) };
}

/** A review loop (tools/chat/review-loop.ts) as a process of its own, which outlives the API's restarts. */
async function startLoop(scope: string, chat: string): Promise<number | undefined> {
  await mkdir(chatDir(scope, chat), { recursive: true });
  const out = openSync(path.join(chatDir(scope, chat), 'turns.log'), 'a');
  const child = spawn(process.execPath, ['--import', 'tsx', path.join(ROOT, 'tools', 'chat', 'review-loop.ts'), scope, chat], { cwd: ROOT, detached: true, stdio: ['ignore', out, out] });
  child.unref();
  return child.pid;
}

/** The answer being written, with the pictures, requests and changes its tools have made so far. */
async function following(scope: string, id: string) {
  const turn = await liveTurn(scope, id);
  if (!turn || !turnRunning(turn)) return { turn, live: { approvals: [] as ChatApproval[], changes: [] as ChatChange[] } };
  const effects = await readEffects(scope, id, turn.turn);
  const images = effects.flatMap((e): ChatPart[] => (e.type === 'part' ? [e.part] : []));
  return {
    turn: { ...turn, parts: [...turn.parts, ...images].sort((a, b) => a.at - b.at) },
    live: { approvals: effects.flatMap(e => (e.type === 'approval' ? [e.approval] : [])), changes: effects.flatMap(e => (e.type === 'change' ? [pageChange(e.change)] : [])) },
  };
}

const IMAGE_TYPES: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
const MIME_OF: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

/** The pictures a message carries, written to the chat's images folder: checked before anything is written. */
async function savePictures(scope: string, chat: string, raw: unknown): Promise<ChatImage[]> {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw fail(400, 'images is a list of {data, name?}.');
  const decoded = raw.map(p => {
    const m = /^data:(image\/[a-z+]+);base64,([A-Za-z0-9+/=]+)$/.exec(String((p as { data?: unknown })?.data ?? ''));
    const ext = m && IMAGE_TYPES[m[1]];
    if (!m || !ext) throw fail(400, 'A picture is a PNG, JPEG, WebP or GIF, sent as a data: URL.');
    const bytes = Buffer.from(m[2], 'base64');
    if (bytes.length > MAX_IMAGE_BYTES) throw fail(400, `A picture is at most ${Math.round(MAX_IMAGE_BYTES / 1_000_000)} MB.`);
    const name = String((p as { name?: unknown }).name ?? '').replace(/[^\w .,()@:/-]/g, '').trim().slice(0, 120);
    return { bytes, mime: m[1], ext, ...(name && { name }) };
  });
  const dir = imagesDir(scope, chat);
  await mkdir(dir, { recursive: true });
  return Promise.all(decoded.map(async ({ bytes, mime, ext, name }) => {
    const id = `img-${newId()}`, file = `${id}.${ext}`;
    await writeFile(path.join(dir, file), bytes);
    return { id, file, mime, ...(name && { name }) };
  }));
}

/** A message's files, written to the chat's files folder under their own extension: checked before anything is written. */
async function saveFiles(scope: string, chat: string, raw: unknown): Promise<ChatFile[]> {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) throw fail(400, 'files is a list of {data, name}.');
  if (raw.length > MAX_FILES) throw fail(400, `At most ${MAX_FILES} files a message.`);
  const decoded = raw.map(f => {
    const data = String((f as { data?: unknown })?.data ?? ''), comma = data.indexOf(',');
    const head = /^data:([\w.+-]+\/[\w.+-]+)?(?:;[^,;]*)*;base64$/.exec(data.slice(0, comma));
    if (comma < 0 || !head) throw fail(400, 'A file is sent as a base64 data: URL.');
    const bytes = Buffer.from(data.slice(comma + 1), 'base64');
    if (bytes.length > MAX_FILE_BYTES && !(bytes.length <= MAX_CLIP_BYTES && (head[1]?.toLowerCase().startsWith('video/') || isAnimatedPicture(bytes))))
      throw fail(400, `A file is at most ${Math.round(MAX_FILE_BYTES / 1_000_000)} MB, a clip ${Math.round(MAX_CLIP_BYTES / 1_000_000)} MB.`);
    // The name as the creator's file had it, any script, less what could make it a path.
    const name = String((f as { name?: unknown }).name ?? '').replace(/[\u0000-\u001f\u007f/\\]/g, '').trim().slice(0, 160) || 'file';
    const ext = path.extname(name).slice(1).toLowerCase();
    return { bytes, name, mime: head[1]?.toLowerCase() ?? 'application/octet-stream', ext: /^[a-z0-9]{1,10}$/.test(ext) ? ext : '' };
  });
  const dir = filesDir(scope, chat);
  await mkdir(dir, { recursive: true });
  return Promise.all(decoded.map(async ({ bytes, name, mime, ext }) => {
    const id = `file-${newId()}`, file = `${id}${ext && `.${ext}`}`;
    await writeFile(path.join(dir, file), bytes);
    return { id, file, mime, name, bytes: bytes.length };
  }));
}
/** What a file is served as: what the browser shows by itself (a PDF, a clip, a sound, plain text) opens in a tab; anything else, a page or a picture that could run script among them, downloads. */
const SHOWN: Record<string, string> = { pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8', csv: 'text/plain; charset=utf-8', json: 'text/plain; charset=utf-8' };

const note = (text: string) => ({ id: newId(), role: 'note' as const, at: Date.now(), text });

/** Approvals this process is running: one a chat says is running that is not here was cut off when the API process restarted. */
const inHand = new Set<string>();
/** The chat with each approval cut off by a restart said as failed, with a note, so neither the page nor the chat waits on it. */
async function settleCutOff(scope: string, id: string, chat: Chat): Promise<Chat> {
  if (chat.loop?.status === 'running' && !loopRunning(chat) && Date.now() - chat.loop.started > 30_000) {
    chat = await updateChat(scope, id, c => (c.loop?.status === 'running' && !loopRunning(c) ? { ...c, updated: Date.now(), loop: { ...c.loop, status: 'stopped', ended: Date.now() }, messages: [...c.messages, note('Review loop stopped: its process went away (the Mac slept or it was killed). What each agent did stays.')] } : c));
  }
  const cut = (a: ChatApproval) => a.status === 'running' && !inHand.has(a.id);
  if (!chat.approvals.some(cut)) return chat;
  return updateChat(scope, id, c => ({
    ...c, updated: Date.now(),
    approvals: c.approvals.map(a => (cut(a) ? { ...a, status: 'failed', result: 'Cut off: the app\'s server restarted before it answered.' } : a)),
    messages: [...c.messages, ...c.approvals.filter(cut).map(a => note(`"${a.title}" (${a.method} ${a.path}) was cut off: the app's server restarted before it answered. What it started may have finished or stopped: check before asking again.`))],
  }));
}

/** Run an approved request against this process's own API, as the page would have. */
async function runApproved(a: ChatApproval): Promise<{ ok: boolean; result: string }> {
  try {
    const res = await fetch(`http://127.0.0.1:${API_PORT}${a.path}`, {
      method: a.method, ...(a.body !== undefined && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a.body) }), signal: AbortSignal.timeout(10 * 60_000),
    });
    const raw = await res.text();
    let said = raw;
    try { const j = JSON.parse(raw) as Record<string, unknown>; said = typeof j.error === 'string' ? j.error : JSON.stringify(j); } catch { /* not JSON */ }
    // An edit to the cut answers with the whole board: what the chat needs is the layer it made, not the board's first words.
    if (res.ok && /^\/api\/edit\/ops\//.test(a.path)) {
      try {
        const e = (JSON.parse(raw) as { doc?: { edit?: { music?: unknown[]; buses?: unknown; duck?: unknown } } }).doc?.edit;
        return { ok: true, result: `${res.status}: saved. The Editor's layer now: ${clip(JSON.stringify({ music: e?.music ?? [], buses: e?.buses ?? {}, duck: e?.duck ?? null }), 8000)}` };
      } catch { /* fall through */ }
    }
    return { ok: res.ok, result: `${res.status}: ${clip(said, 600)}` };
  } catch (e) { return { ok: false, result: (e as Error).message }; }
}

/** One thing after another for each key, in this process: a chat's runs file, or its waking. */
const queues = new Map<string, Promise<unknown>>();
function serial<T>(key: string, f: () => Promise<T>): Promise<T> {
  const run = (queues.get(key) ?? Promise.resolve()).catch(() => undefined).then(f);
  queues.set(key, run);
  return run;
}

/**
 * A 2D run an approved request started, or a revision of the plan it asked the planner for (kind "plan"), followed
 * to its end: kept in the chat's runs.json, so a restarted API follows it on.
 */
interface Followed { approval: string; title: string; board: string; job: string; notes: string[]; started: number; kind?: 'plan' | 'motion' | 'look' }

const changeRuns = (scope: string, chat: string, change: (runs: Followed[]) => Followed[]) => serial(`runs ${scope}/${chat}`, async () => {
  const file = runsFile(scope, chat), next = change(JSON.parse(await readFile(file, 'utf8').catch(() => '[]')) as Followed[]);
  if (!next.length) return void await rm(file, { force: true });
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(next));
});

/**
 * An approved request that started a 2D run (POST …/look2d) is followed until the run ends, then the chat gets a
 * note of how it went: scenes drawn or failed, what became of each comment it was for, and what it cost. One that
 * asked the planner to revise the plan (POST …/regenerate) is followed until its proposal is ready, and the note
 * says what it changes and how to keep it. The creator need not ask "is it done?". A chat set to run by itself then
 * carries on with a new answer.
 */
async function followRun(scope: string, chat: string, a: ChatApproval, answered: string) {
  const plan = a.method === 'POST' && /^\/api\/storyboards\/([^/?]+)\/regenerate$/.exec(a.path.split('?')[0]);
  if (plan) {
    const f: Followed = { approval: a.id, title: a.title, board: decodeURIComponent(plan[1]), job: `plan-${a.id}`, notes: [], started: Date.now(), kind: 'plan' };
    await changeRuns(scope, chat, runs => [...runs.filter(r => r.job !== f.job), f]);
    return watch(scope, chat, f);
  }
  // The code of a motion graph's types, written in the background (POST …/motion/components): followed to its end too.
  const mc = a.method === 'POST' && /^\/api\/storyboards\/([^/?]+)\/motion\/components$/.exec(a.path.split('?')[0]);
  if (mc) {
    if (!answered.includes('"started":true')) return;
    const f: Followed = { approval: a.id, title: a.title, board: decodeURIComponent(mc[1]), job: `motion-${a.id}`, notes: [], started: Date.now(), kind: 'motion' };
    await changeRuns(scope, chat, runs => [...runs.filter(r => r.job !== f.job), f]);
    return watch(scope, chat, f);
  }
  // A library look drawn (POST /api/library/looks/<look>/sketch, its style alone or its showcase): followed to its end,
  // so a chat waiting on a look's style to write parts on carries on without the creator saying it is done.
  const lk = a.method === 'POST' && /^\/api\/library\/looks\/([^/?]+)\/sketch$/.exec(a.path.split('?')[0]);
  if (lk) {
    const f: Followed = { approval: a.id, title: a.title, board: decodeURIComponent(lk[1]), job: `look-${a.id}`, notes: [], started: Date.now(), kind: 'look' };
    await changeRuns(scope, chat, runs => [...runs.filter(r => r.job !== f.job), f]);
    return watch(scope, chat, f);
  }
  const m = a.method === 'POST' && /^\/api\/storyboards\/([^/?]+)\/look2d(?:\/resume)?$/.exec(a.path.split('?')[0]);
  if (!m) return;
  // The answer is cut short; the job's id opens it.
  const job = /^\d+: \{"id":"([^"]+)"/.exec(answered)?.[1];
  if (!job) return;
  const notes = Array.isArray((a.body as { notes?: unknown })?.notes) ? (a.body as { notes: string[] }).notes : [];
  const f: Followed = { approval: a.id, title: a.title, board: decodeURIComponent(m[1]), job, notes, started: Date.now() };
  await changeRuns(scope, chat, runs => [...runs.filter(r => r.job !== job), f]);
  watch(scope, chat, f);
}

const watching = new Set<string>();
function watch(scope: string, chat: string, f: Followed) {
  const key = `${scope}/${chat}/${f.job}`;
  if (watching.has(key)) return;
  watching.add(key);
  const board = encodeURIComponent(f.board), status = `http://127.0.0.1:${API_PORT}/api/storyboards/${board}/look2d/status`;
  const forget = () => { watching.delete(key); return changeRuns(scope, chat, runs => runs.filter(r => r.job !== f.job)).catch(() => undefined); };
  // The note goes into the chat, and a chat set to run by itself carries on with a new answer.
  const tell = async (text: string) => {
    const c = await updateChat(scope, chat, x => ({ ...x, updated: Date.now(), messages: [...x.messages, note(text)] })).catch(() => null);
    await forget();
    if (c?.auto) await wake(scope, chat).catch(e => updateChat(scope, chat, x => ({ ...x, messages: [...x.messages, note(`Could not carry on by itself: ${(e as Error).message}`)] })).catch(() => undefined));
  };
  if (f.kind === 'motion') {
    const motionTick = async (): Promise<void> => {
      if (Date.now() - f.started > 3 * 3600_000) return void await forget();
      const s = await fetch(`http://127.0.0.1:${API_PORT}/api/storyboards/${board}/motion/components`).then(r => r.json() as Promise<{ running: unknown; last: { key: string; started: number; types: { type: string }[]; written: string[]; failed: { type: string; error: string }[]; spend?: { tokens: number; output: number; calls: number }; cost: number } | null }>).catch(() => null);
      if (!s || s.running) { setTimeout(() => void motionTick(), 10_000).unref(); return; }
      if (turnRunning(await liveTurn(scope, chat).catch(() => null))) { setTimeout(() => void motionTick(), 5000).unref(); return; }
      const l = s.last && s.last.started >= f.started - 60_000 ? s.last : null;
      await tell(!l ? `"${f.title}" ended without a record (it may have been stopped by a restart): read GET /api/storyboards/${board}/motion/components, and ask to write the rest again.`
        : [`"${f.title}" ended: code written for ${l.written.length} of ${l.types.length} types of ${l.key}${l.written.length ? ` (${l.written.join(', ')})` : ''}.`,
          l.failed.length ? `Not written: ${l.failed.map(x => `${x.type} (${clip(x.error, 160)})`).join('; ')}.` : '',
          l.spend ? `It used ${l.spend.calls} calls, ${l.spend.tokens.toLocaleString('en')} tokens (${l.spend.output.toLocaleString('en')} written)${l.cost ? `, ≈ $${l.cost.toFixed(2)} at API prices` : ''}.` : '',
          `The scene can be seen drawn in the Motion graph workspace (Render) or in Objects; to play it in the video: POST /api/storyboards/${board}/motion/play {"scene", "key": "${l.key}"}.`].filter(Boolean).join(' '));
    };
    setTimeout(() => void motionTick(), 10_000).unref();
    return;
  }
  if (f.kind === 'look') {
    const lookTick = async (): Promise<void> => {
      if (Date.now() - f.started > 3 * 3600_000) return void await forget();
      const s = await fetch(`http://127.0.0.1:${API_PORT}/api/library/looks/${board}/status`).then(r => r.json() as Promise<{ job: unknown; last: { version: string; kind: string; ok: boolean; error?: string; cost?: number; seconds?: number; finished?: number } | null }>).catch(() => null);
      if (!s || s.job) { setTimeout(() => void lookTick(), 10_000).unref(); return; }
      if (turnRunning(await liveTurn(scope, chat).catch(() => null))) { setTimeout(() => void lookTick(), 5000).unref(); return; }
      const l = s.last && (s.last.finished ?? 0) >= f.started - 60_000 ? s.last : null;
      const look = l ? await readLibraryLook(f.board).catch(() => null) : null, v = look?.versions.find(x => x.id === l?.version);
      await tell(!l ? `"${f.title}" ended without a record (it may have been stopped by a restart): read GET /api/library/looks/${board}/status.`
        : [`"${f.title}" ${l.ok ? 'finished' : `ended: ${clip(l.error ?? 'failed', 300)}`}${l.cost ? `, $${l.cost.toFixed(2)}` : ''}${l.seconds ? ` in ${Math.round(l.seconds / 60)} min` : ''}.`,
          v?.sketch?.style ? `Its style is drawn (${v.id}): parts can be written on it now.` : `${v?.id ?? 'The version'} has no style drawn.`,
          v?.sketch ? `${Object.keys(v.sketch.scenes).length} of ${v.applications.length} showcase examples drawn.` : ''].filter(Boolean).join(' '));
    };
    setTimeout(() => void lookTick(), 10_000).unref();
    return;
  }
  if (f.kind === 'plan') {
    const planTick = async (): Promise<void> => {
      if (Date.now() - f.started > 2 * 3600_000) return void await forget();
      const s = await fetch(`http://127.0.0.1:${API_PORT}/api/storyboards/${board}/specialists`).then(r => r.json() as Promise<RegenerationStatus>).catch(() => null);
      if (!s || s.regenerating) { setTimeout(() => void planTick(), 10_000).unref(); return; }
      if (turnRunning(await liveTurn(scope, chat).catch(() => null))) { setTimeout(() => void planTick(), 5000).unref(); return; }
      const made = s.regenerations?.find(r => r.at >= f.started), failed = s.regenerateFailed && s.regenerateFailed.at >= f.started ? s.regenerateFailed : null;
      const doc = made ? await readStoryboard(f.board).catch(() => null) : null;
      await tell(made && doc ? planNote(f, doc, made) : failed ? `The plan revision "${f.title}" failed: ${clip(failed.error, 400)}` : `The plan revision "${f.title}" ended without a proposal (it may have been stopped by a restart).`);
    };
    setTimeout(() => void planTick(), 10_000).unref();
    return;
  }
  const tick = async (): Promise<void> => {
    if (Date.now() - f.started > 6 * 3600_000) return void await forget();
    const s = await fetch(status).then(r => r.json() as Promise<{ job?: { id: string } | null; jobs?: { id: string }[]; last?: { id: string; log?: { text: string; tone?: string }[]; notes?: { scenes: string[]; text: string }[] } | null; paused?: Look2DPaused | null }>).catch(() => null);
    if (!s || s.job?.id === f.job || s.jobs?.some(j => j.id === f.job)) { setTimeout(() => void tick(), 10_000).unref(); return; }
    // While the chat answers, the note waits: the answer's own write of the chat as it ends would drop it, and the next answer reads it.
    if (turnRunning(await liveTurn(scope, chat).catch(() => null))) { setTimeout(() => void tick(), 5000).unref(); return; }
    const done = (await listJobHistory(f.board, 30).catch(() => [])).find(h => h.id === f.job) as { ok?: boolean; summary?: string; error?: string; failed?: { scene: string; error: string }[]; cost?: number; seconds?: number } | undefined;
    const errors = s.last?.id === f.job ? (s.last.log ?? []).filter(l => l.tone === 'error').slice(-3).map(l => l.text) : [];
    // Drawn by agents: what each said as it ended, where it left the plan or the stills. The creator hears what matters.
    const said = s.last?.id === f.job ? (s.last.notes ?? []).map(n => `${n.scenes.join(', ')}: ${clip(n.text, 1500)}`) : [];
    const doc = f.notes.length ? await readStoryboard(f.board).catch(() => null) : null;
    const fate = f.notes.flatMap(id => {
      const n = doc?.sequence?.notes?.find(x => x.id === id);
      return n ? [`comment ${n.n}: ${n.done ? `done (${n.done.reply ?? 'marked done'})` : n.declined ? `declined: ${n.declined.reason}` : 'still open'}`] : [];
    });
    const how = !done ? 'ended (it left no record: it may have been stopped by a restart)' : done.ok === false ? `failed${done.error ? `: ${clip(done.error, 300)}` : ''}` : 'finished';
    // Ended with work left: carried on from where it stopped, never started anew.
    const left = s.paused?.id === f.job ? `It ended with work left (${s.paused.why}${s.paused.reason ? `: ${clip(s.paused.reason, 200)}` : ''}), ${s.paused.done.length} of ${s.paused.scenes.length} scenes drawn; what it saved is kept. Offer to carry it on: POST /api/storyboards/${board}/look2d/resume with this chat's engine.` : '';
    const text = [`The run "${f.title}" ${how}.`, left, done?.summary ?? '', done?.failed?.length ? `Failed: ${done.failed.map(x => `${x.scene} (${clip(x.error, 160)})`).join('; ')}.` : '',
      fate.length ? `${fate.join('; ')}.` : '', errors.length ? `Errors: ${errors.map(e => clip(e, 200)).join(' · ')}` : '',
      done?.cost ? `It cost $${done.cost.toFixed(2)}${done.seconds ? ` in ${Math.round(done.seconds / 60)} min` : ''}.` : '',
      said.length ? `What its agents said as they ended (tell the creator, in a line or two, where a scene leaves its plan or its stills):\n${said.join('\n')}` : ''].filter(Boolean).join(' ');
    await tell(text);
  };
  setTimeout(() => void tick(), 10_000).unref();
}

/** A plan revision the planner proposed, as the chat is told of it: what it changes, and how to keep it. */
function planNote(f: Followed, doc: StoryboardDoc, r: Regeneration): string {
  const at = (id: string) => { const now = doc.scenes.findIndex(s => s.id === id), then = r.plan.scenes.findIndex(s => s.id === id); return `"${id}" (${now >= 0 ? `SC ${now + 1}` : `new SC ${then + 1}`})`; };
  const scenes = [...new Set(r.changes.filter(c => c.scene !== '$board').map(c => c.scene))];
  const added = scenes.filter(id => !doc.scenes.some(s => s.id === id)), dropped = scenes.filter(id => !r.plan.scenes.some(s => s.id === id));
  const changed = scenes.filter(id => !added.includes(id) && !dropped.includes(id));
  const chapters = r.changes.some(c => c.scene === '$board' && c.field === 'chapters') ? `Its chapters: ${r.plan.chapters.map(c => `"${c.id}" ${c.title} (${r.plan.scenes.filter(s => s.chapter === c.id).length} scenes)`).join(', ')}.` : '';
  const length = (t: number) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}`;
  const board = encodeURIComponent(f.board), revision = doc.review?.revision ?? 0;
  return [
    `The planner's proposal for "${f.title}" is ready (proposal ${r.id}, made on revision ${r.revision}).`,
    added.length ? `It adds ${added.map(at).join(', ')}.` : '', dropped.length ? `It drops ${dropped.map(at).join(', ')}.` : '',
    changed.length ? `It changes ${changed.map(at).join(', ')}.` : '', chapters,
    `It runs ${length(r.plan.duration)} (now ${length(doc.duration)})${r.cost ? `, and cost $${r.cost.toFixed(2)}` : ''}.`,
    r.revision !== revision ? `The plan has moved on to revision ${revision} since, so it cannot be kept: ask for it again.`
      : `Nothing has changed yet. Read it whole with api GET /api/storyboards/${board}/specialists (regenerations[0]) and tell the creator what it does. Keeping it is POST /api/storyboards/${board}/regenerate/keep {"proposal": "${r.id}", "revision": ${revision}}; the creator can also keep or discard it in the Plan tab, under Regenerate the plan.`,
  ].filter(Boolean).join(' ');
}

/** The runs this process was following when it last stopped, followed on. */
async function followOn() {
  for (const scope of (await readdir(CHATS).catch(() => [] as string[])).filter(x => SCOPE.test(x))) {
    for (const chat of (await readdir(path.join(CHATS, scope)).catch(() => [] as string[])).filter(x => CHAT_ID.test(x))) {
      const runs = JSON.parse(await readFile(runsFile(scope, chat), 'utf8').catch(() => '[]')) as Followed[];
      for (const f of runs) watch(scope, chat, f);
    }
  }
}

/** A fix plan that waited on the creator's OK goes on with its next step once no request waits (tools/chat/plan.ts). */
async function planAfterDecision(scope: string, chat: string): Promise<Chat> {
  if (turnRunning(await liveTurn(scope, chat))) return readChat(scope, chat);
  let go = false;
  const c = await updateChat(scope, chat, c => {
    if (c.plan?.waits !== 'ok' || c.approvals.some(a => a.status === 'waiting' || a.status === 'running')) return c;
    const plan = unblocked(c.plan, 'ok')!, next = nextStep(plan);
    go = !!next;
    return { ...c, plan: next?.plan ?? plan, messages: next ? [...c.messages, next.message] : c.messages };
  });
  if (go) await startTurn(scope, chat);
  return c;
}

/**
 * A chat set to run by itself carries on when a run it started ends: a new answer that reads the note of how it went
 * and takes the next step of what the creator asked.
 */
const wake = (scope: string, chat: string) => serial(`wake ${scope}/${chat}`, async () => {
  const c = await readChat(scope, chat);
  if (!c.auto || loopRunning(c)) return;
  if (turnRunning(await liveTurn(scope, chat))) return void setTimeout(() => void wake(scope, chat).catch(() => undefined), 5000);
  await startTurn(scope, chat);
});

/** How often every chat's scheduled messages are looked at. */
const SCHEDULE_TICK_MS = 15_000;
const addNote = (scope: string, chat: string, text: string) => updateChat(scope, chat, x => ({ ...x, updated: Date.now(), messages: [...x.messages, note(text)] })).catch(() => undefined);

/**
 * Every chat's scheduled messages: each sent when it is due and the chat is not answering, its answers then followed,
 * and one stopped at the usage limit tried again once the limit resets. While any is waiting, this process stays up
 * (it stops after half an hour with no request otherwise) and the Mac does not go to sleep by itself.
 */
const tickSchedule = () => serial('schedule', async () => {
  let waiting = 0;
  for (const scope of (await readdir(CHATS).catch(() => [] as string[])).filter(x => SCOPE.test(x))) {
    for (const chat of (await readdir(path.join(CHATS, scope)).catch(() => [] as string[])).filter(x => CHAT_ID.test(x))) {
      if (!existsSync(scheduledFile(scope, chat))) continue;
      waiting += await stepScheduled(scope, chat).catch(e => { console.warn(`Scheduled messages of chat ${scope}/${chat}: ${(e as Error).message}`); return 1; });
    }
  }
  keepAwake(waiting > 0);
});

/** One chat's scheduled messages, each moved on a step: how many are left. */
async function stepScheduled(scope: string, chat: string): Promise<number> {
  const c = await readChat(scope, chat).catch(() => null);
  if (!c) return (await changeScheduled(scope, chat, () => [])).length;
  const list = await readScheduled(scope, chat), turn = await liveTurn(scope, chat);
  const runs = (JSON.parse(await readFile(runsFile(scope, chat), 'utf8').catch(() => '[]')) as unknown[]).length;
  const now = Date.now(), reset = nextReset(readMeters().at(-1), now);
  let running = turnRunning(turn);
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    const ahead = i > 0 || list.some(x => x !== s && (x.sent || x.stopped));
    const step = scheduledStep(s, { now, turn, running, ahead, auto: !!c.auto, runs, reset });
    if (step.do === 'drop') {
      await changeScheduled(scope, chat, l => l.filter(x => x.id !== s.id));
      if (step.why) await addNote(scope, chat, step.why);
    } else if (step.do === 'follow') {
      await changeScheduled(scope, chat, l => l.map(x => (x.id === s.id && x.sent ? { ...x, sent: { ...x.sent, turn: step.turn } } : x)));
    } else if (step.do === 'retry') {
      const tries = (s.retry ?? 0) + 1;
      await changeScheduled(scope, chat, l => l.map(x => (x.id === s.id ? { id: s.id, at: step.at, made: s.made, text: s.text, reset: true, retry: tries, stopped: { turn: step.turn, error: clip(step.error, 400) } } : x)));
      await addNote(scope, chat, `The answer stopped at the engine's usage limit. It is tried again ${whenText(step.at)}, once the limit has reset (try ${tries} of ${MAX_RETRIES}).`);
    } else if (step.do === 'send') {
      running = true;
      await sendScheduled(scope, chat, s);
    }
  }
  return (await readScheduled(scope, chat)).length;
}

/** A scheduled message into the chat and its answer started; or the answer the usage limit stopped, tried again. */
async function sendScheduled(scope: string, chat: string, s: ChatScheduled) {
  try {
    if (s.stopped) {
      // Refused at once, the stopped answer left nothing: it is taken out, and the message answered as if new. One cut
      // off halfway stays, and the next answer carries it on.
      const stopped = s.stopped.turn;
      await updateChat(scope, chat, x => {
        const m = x.messages.findLast(y => y.turn === stopped);
        const empty = !!m && !m.text && !m.parts?.length && !x.changes.some(y => y.turn === stopped) && !x.approvals.some(y => y.turn === stopped);
        return empty ? { ...x, messages: x.messages.filter(y => y !== m) }
          : { ...x, updated: Date.now(), messages: [...x.messages, note(`The usage limit has reset: carrying on the answer it stopped (try ${s.retry ?? 1} of ${MAX_RETRIES}).`)] };
      });
    } else {
      const at = Date.now();
      await updateChat(scope, chat, x => ({ ...x, updated: at, messages: [...x.messages, { id: newId(), role: 'user', at, text: s.text, ...(s.context && { context: s.context }), ...(s.images?.length && { images: s.images }), ...(s.files?.length && { files: s.files }) }] }));
    }
    const t = await startTurn(scope, chat);
    // Only the latest to go is followed: the one before it is done with.
    await changeScheduled(scope, chat, l => l.filter(x => !x.sent || x.id === s.id).map(x => (x.id === s.id ? { ...x, sent: { at: t.started, turn: t.turn } } : x)));
  } catch (e) {
    await changeScheduled(scope, chat, l => l.filter(x => x.id !== s.id));
    await addNote(scope, chat, `A scheduled message could not go: ${(e as Error).message}`);
  }
}

/** While messages are scheduled: this process held up, and (on a Mac) idle sleep kept off for as long as it runs. */
let awake: { release(): void; caffeinate: ChildProcess | null } | null = null;
export function keepAwake(on: boolean) {
  if (on && !awake) {
    let release = () => undefined as void;
    void hold(new Promise<void>(ok => { release = ok; }));
    let caffeinate: ChildProcess | null = null;
    if (process.platform === 'darwin') {
      try { caffeinate = spawn('caffeinate', ['-i', '-w', String(process.pid)], { stdio: 'ignore' }); caffeinate.unref(); caffeinate.on('error', () => undefined); } catch { /* sleep is the Mac's to decide then */ }
    }
    awake = { release, caffeinate };
  } else if (!on && awake) {
    awake.release();
    awake.caffeinate?.kill();
    awake = null;
  }
}

/** Two values alike whatever order their keys were written in. */
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sorted(x)])) : v);
const same = (a: unknown, b: unknown) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

/**
 * A chat as the page gets it, and the changes of the turn going on: each change's undo as its kind alone. The page lists the changes and sends one back by
 * id to take it back; what an undo puts back (a motion graph's files, a scene, a drawing's code) stays here, and polled
 * every second while a turn runs it ran a long loop's chat to 128 MB and the page out of memory.
 */
const pageChange = (c: ChatChange): ChatChange => ({ ...c, undo: { kind: c.undo.kind } as ChatUndo });
const forPage = (chat: Chat): Chat => ({ ...chat, changes: chat.changes.map(pageChange) });
const replyChat = (res: Parameters<typeof reply>[0], chat: Chat) => reply(res, 200, forPage(chat));
/** Chats being written again with their undo texts kept beside them (compactChat), one at a time each. */
const compacting = new Set<string>();

/** Take back one change; a change already gone (taken back by hand, or overtaken) counts as taken back. at: the chat it
 *  was made in, where a motion graph's files are kept for it. */
export async function undo(c: ChatChange, at?: { scope: string; chat: string }): Promise<void> {
  if (c.undo.kind === 'scene') {
    const doc = await readStoryboard(c.board), now = doc.scenes.find(s => s.id === (c.undo as { scene: string }).scene);
    // Still as the edit left it: put back whole, cue times and voice timing as they were.
    if (c.undo.was && c.undo.after && now && same(now, c.undo.after)) return void await restoreScenes(c.board, [c.undo.was], `Taken back from the chat: ${clip(c.what, 300)}`);
    try { await editPlan(c.board, { parent: doc.review?.revision ?? 0, scene: c.undo.scene, edit: c.undo.edit, author: 'creator', note: `Taken back from the chat: ${clip(c.what, 300)}` }); }
    catch (e) { if ((e as Error).message !== 'Nothing changed.') throw e; }
  } else if (c.undo.kind === 'stills') {
    await setSceneStills(c.board, c.undo.scene, c.undo.was);
  } else if (c.undo.kind === 'assets') {
    const doc = await readStoryboard(c.board), ids = new Set((doc.assets ?? []).map(a => a.id)), remove = c.undo.remove.filter(id => ids.has(id));
    if (remove.length) await changeAssets(c.board, { remove });
  } else if (c.undo.kind === 'drawing') {
    const { look, scene, code, had } = c.undo;
    // Only while the scene is still drawn as the chat left it: a later run's drawing is not taken back with it.
    const doc = await readStoryboard(c.board);
    if (doc.looks2d?.find(l => l.id === look)?.scenes[scene]?.code !== code) return;
    if (had) await restoreLook2DScene(c.board, look, scene, 0);
    else await updateStoryboard(c.board, d => {
      if (!d) throw new Error(`The storyboard "${c.board}" is gone.`);
      return { ...d, looks2d: (d.looks2d ?? []).map(l => { if (l.id !== look) return l; const { [scene]: _, ...scenes } = l.scenes; return { ...l, scenes }; }) };
    });
    if (!c.undo.hand) await recordOutcome({ kind: 'sketch', verdict: 'undone', board: c.board, code, scene, look });
  } else if (c.undo.kind === 'shared') {
    const { look, id, ...left } = c.undo;
    await undoLook2DShared(c.board, look, id, left);
  } else if (c.undo.kind === 'note') {
    const id = c.undo.remove;
    await updateStoryboard(c.board, d => {
      if (!d) throw new Error(`The storyboard "${c.board}" is gone.`);
      return d.sequence?.notes?.some(n => n.id === id) ? mergeStoryboard(d, { notes: { remove: [id] } }) : d;
    });
  } else if (c.undo.kind === 'finding-edit') {
    const { id, reopen, reply } = c.undo, f = (await readStoryboard(c.board)).review?.findings.find(x => x.id === id);
    if (f && reopen && f.resolved) await changeFindings(c.board, { reopen: id });
    if (f && reply && f.replies?.some(r => r.id === reply)) await changeFindings(c.board, { unreply: { id, reply } });
  } else if (c.undo.kind === 'note-edit') {
    const { id, was } = c.undo;
    await updateStoryboard(c.board, d => {
      if (!d) throw new Error(`The storyboard "${c.board}" is gone.`);
      return d.sequence?.notes?.some(n => n.id === id) ? mergeStoryboard(d, { notes: { change: { [id]: { text: was.text, ...(was.images !== undefined ? { images: was.images } : { image: was.image }), done: was.done } } } }) : d;
    });
  } else if (c.undo.kind === 'decision') {
    await restoreDecision(c.undo.scope, c.undo.id, c.undo.was);
  } else if (c.undo.kind === 'motion-files') {
    // each file put back while it is still as the change left it (a later change to it is not taken back with this one)
    const base = path.join(STORYBOARDS_DIR, 'motion') + path.sep;
    const text = (t: KeptText) => { if (t !== null && typeof t !== 'string' && !at) throw new Error('Its files are kept in its chat: say which.'); return keptText(at?.scope ?? '', at?.chat ?? '', t); };
    for (const f of [...c.undo.files].reverse()) {
      const file = path.resolve(path.dirname(STORYBOARDS_DIR), f.path);
      if (!file.startsWith(base)) continue;
      // the board's graph as one text even when it is kept as files (tools/motion/store.ts)
      const now = await readMotionFile(file);
      if (now !== await text(f.after)) continue;
      await writeMotionFile(file, await text(f.was));
    }
  } else if (c.undo.kind === 'theme') {
    const { chapter, was } = c.undo;
    await updateStoryboard(c.board, d => {
      if (!d) throw new Error(`The storyboard "${c.board}" is gone.`);
      return mergeStoryboard(d, { themes: { [chapter]: was } });
    });
  } else {
    const doc = await readStoryboard(c.board);
    if (doc.review?.findings.some(f => f.id === (c.undo as { remove: string }).remove)) await changeFindings(c.board, { remove: c.undo.remove });
  }
}

export function chatApi(): Plugin {
  return {
    name: 'cs-motion-chat',
    configureServer(server) {
      void followOn();
      void tickSchedule().catch(() => undefined);
      setInterval(() => void tickSchedule().catch(() => undefined), SCHEDULE_TICK_MS).unref();
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '').split('?')[0];
        if (!url.startsWith('/api/chat/')) return next();
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Cross-site requests are not allowed.' });
        try {
          if (url === '/api/chat/refs' && req.method === 'GET') return reply(res, 200, await refOptions());
          const pic = /^\/api\/chat\/([^/]+)\/([^/]+)\/images\/([^/]+)$/.exec(url);
          if (pic && req.method === 'GET') {
            if (!SCOPE.test(pic[1]) || !CHAT_ID.test(pic[2]) || !IMAGE_FILE.test(pic[3])) throw fail(400, 'Invalid picture.');
            const file = path.join(imagesDir(pic[1], pic[2]), pic[3]);
            if (!existsSync(file)) throw fail(404, 'No such picture.');
            res.statusCode = 200; res.setHeader('Content-Type', MIME_OF[pic[3].split('.').pop()!]); res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
            return res.end(await readFile(file));
          }
          const att = /^\/api\/chat\/([^/]+)\/([^/]+)\/files\/([^/]+)$/.exec(url);
          if (att && req.method === 'GET') {
            if (!SCOPE.test(att[1]) || !CHAT_ID.test(att[2]) || !ATTACHED_FILE.test(att[3])) throw fail(400, 'Invalid file.');
            const file = path.join(filesDir(att[1], att[2]), att[3]), shown = SHOWN[path.extname(att[3]).slice(1)];
            if (!existsSync(file)) throw fail(404, 'No such file.');
            const name = await readChat(att[1], att[2]).then(c => c.messages.flatMap(x => x.files ?? []).find(f => f.file === att[3])?.name, () => undefined);
            res.statusCode = 200; res.setHeader('Content-Type', shown ?? 'application/octet-stream'); res.setHeader('X-Content-Type-Options', 'nosniff');
            res.setHeader('Content-Disposition', `${shown ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name ?? att[3])}`);
            res.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
            return res.end(await readFile(file));
          }
          const m = /^\/api\/chat\/([^/]+)(?:\/([^/]+))?(?:\/([a-z]+))?$/.exec(url);
          if (!m || !SCOPE.test(m[1])) return next();
          const scope = m[1];
          if (scope !== LIBRARY_SCOPE && !existsSync(storyboardPath(scope))) throw fail(404, `No storyboard "${scope}".`);
          if (!m[2] && req.method === 'GET') return reply(res, 200, await listChats(scope));
          if (m[2] === 'send' && !m[3] && req.method === 'POST') {
            // Room for every picture and file a message carries, as base64.
            const b = JSON.parse((await readBody(req, MAX_SEND_BYTES)) || '{}') as { chat?: string; text?: string; context?: unknown; engine?: unknown; auto?: unknown; images?: unknown; files?: unknown };
            const text = String(b.text ?? '').trim(), pictures = Array.isArray(b.images) ? b.images.length : 0, attached = Array.isArray(b.files) ? b.files.length : 0;
            if (!text && !pictures && !attached) throw fail(400, 'Say something.');
            if (text.length > MAX_MESSAGE) throw fail(400, `Keep a message under ${MAX_MESSAGE} characters.`);
            const given = engineOf(b.engine), engine = given, context = contextOf(b.context), at = Date.now();
            let chat: Chat;
            if (b.chat) {
              if (!CHAT_ID.test(b.chat)) throw fail(400, 'Invalid chat.');
              if (turnRunning(await liveTurn(scope, b.chat))) throw fail(409, 'An answer is being written: wait for it, or stop it.');
              if (loopRunning(await readChat(scope, b.chat))) throw fail(409, 'The review loop is working in this chat: stop it first, or write in another chat.');
              const images = await savePictures(scope, b.chat, b.images), files = await saveFiles(scope, b.chat, b.files);
              chat = await updateChat(scope, b.chat, c => ({ ...c, updated: at, ...(engine && { engine }), ...(c.plan && { plan: unblocked(c.plan, 'answer') }), messages: [...c.messages, { id: newId(), role: 'user', at, text, ...(context && { context }), ...(images.length && { images }), ...(files.length && { files }) }] }));
            } else {
              const id = newId(), images = await savePictures(scope, id, b.images), files = await saveFiles(scope, id, b.files);
              chat = { id, scope, title: text ? titleOf(text) : files.length ? clip(files.map(f => f.name).join(', '), 60) : 'Pictures', at, updated: at, engine: engine ?? DEFAULT_ENGINE, messages: [{ id: newId(), role: 'user', at, text, ...(context && { context }), ...(images.length && { images }), ...(files.length && { files }) }], approvals: [], changes: [], cost: 0, ...(b.auto === true && { auto: true }) };
              await writeChat(chat);
            }
            return reply(res, 200, { chat: forPage(chat), turn: await startTurn(scope, chat.id) });
          }
          if (m[2] === 'review-loop' && !m[3] && req.method === 'POST') {
            if (scope === LIBRARY_SCOPE) throw fail(400, 'A review loop is on a storyboard.');
            const b = JSON.parse((await readBody(req, MAX_SEND_BYTES)) || '{}') as { scope?: unknown; chapter?: unknown; scene?: unknown; brief?: unknown; images?: unknown; rounds?: unknown; engine?: unknown; reviewer?: unknown; take?: unknown; specialists?: unknown };
            const kind: LoopScope = b.scope === 'video' || b.scope === 'scene' ? b.scope : 'chapter';
            const doc = await readStoryboard(scope), motion = await readMotion(scope).catch(() => null);
            const brief = typeof b.brief === 'string' ? b.brief.trim() : '';
            if (brief.length > MAX_LOOP_BRIEF) throw fail(400, `Keep the aim under ${MAX_LOOP_BRIEF} characters.`);
            if (Array.isArray(b.images) && b.images.length > LOOP_REFS) throw fail(400, `At most ${LOOP_REFS} pictures.`);
            // (0: review only, every specialist looks and comments, nothing is fixed: the comments wait for the creator)
            const rounds = typeof b.rounds === 'number' && Number.isInteger(b.rounds) ? Math.min(LOOP_ROUNDS, Math.max(0, b.rounds)) : LOOP_ROUNDS;
            // what it reviews: one scene, a chapter's scenes, or every scene of the video drawn so far
            let scenes: string[], title: string, chapter: string | undefined;
            if (kind === 'scene') {
              const at = doc.scenes.findIndex(x => x.id === b.scene);
              if (at < 0) throw fail(400, 'Say which scene.');
              scenes = [doc.scenes[at].id]; title = `SC ${String(at + 1).padStart(2, '0')} ${doc.scenes[at].title}`;
            } else if (kind === 'chapter') {
              const at = doc.chapters.findIndex(c => c.id === b.chapter), ch = doc.chapters[at];
              if (!ch) throw fail(400, 'Say which chapter.');
              scenes = doc.scenes.filter(x => x.chapter === ch.id).map(x => x.id); title = `${at + 1} ${ch.name}`; chapter = ch.id;
              if (!scenes.length) throw fail(400, `Chapter ${at + 1} has no scenes.`);
            } else {
              scenes = doc.scenes.filter(x => motion?.play?.[x.id] || sceneLookOf(doc, x.id)?.scenes[x.id]).map(x => x.id); title = 'Whole video';
              if (!scenes.length) throw fail(400, 'No scene of the video is drawn yet: there is nothing to look at.');
            }
            // one version: the scenes of the scope it plays (a whole video's: every scene it plays)
            const take = typeof b.take === 'string' && b.take ? b.take : undefined, version = take ? motion?.sequences[take] : undefined;
            if (take) {
              if (!version) throw fail(400, `No take "${take}" on this storyboard.`);
              const its = version.span ?? [version.scene];
              scenes = kind === 'video' ? its : scenes.filter(id => its.includes(id));
              if (!scenes.length) throw fail(400, `${take} plays ${its.join(', ')}, none of them in what the loop reviews.`);
              title += ` · ${take}`;
            }
            for (const c of await listChats(scope)) {
              const other = await readChat(scope, c.id).catch(() => null);
              if (loopRunning(other)) throw fail(409, `A review loop is working on this storyboard already ("${other!.title}"): stop it first.`);
            }
            const engine = engineOf(b.engine) ?? DEFAULT_ENGINE, now = Date.now(), id = newId(), refs = await savePictures(scope, id, b.images);
            // the reviewer may run on an engine of its own (a stronger model looking, the chat's fixing)
            const reviewer = b.reviewer === undefined ? undefined : engineOf(b.reviewer);
            if (b.reviewer !== undefined && !reviewer) throw fail(400, 'reviewer is an engine: {engine, model, effort?}.');
            // which of the reviewer's specialists look (the teacher first; left out, all four)
            const specialists = b.specialists === undefined ? undefined : Array.isArray(b.specialists) && b.specialists.length && b.specialists.every((x: unknown) => (SPECIALISTS as readonly unknown[]).includes(x)) ? SPECIALISTS.filter(x => (b.specialists as unknown[]).includes(x)) : null;
            if (specialists === null) throw fail(400, `specialists is a list of ${SPECIALISTS.join(', ')}.`);
            const chat: Chat = {
              id, scope, title: `Review & improve · ${title}`, at: now, updated: now, engine, messages: [], approvals: [], changes: [], cost: 0, auto: true,
              loop: { kind: 'review', scope: kind, ...(chapter && { chapter }), scenes, ...(take && { take }), ...(brief && { brief }), ...(refs.length && { refs }), ...(reviewer && { reviewer }), ...(specialists && { specialists }), round: 1, max: rounds, step: 'review', status: 'running', started: now },
            };
            await writeChat(chat);
            const pid = await startLoop(scope, chat.id);
            return reply(res, 200, { chat: forPage(await updateChat(scope, chat.id, c => ({ ...c, loop: { ...c.loop!, pid } }))) });
          }
          if (m[2] === 'schedule' && !m[3] && req.method === 'POST') {
            const b = JSON.parse((await readBody(req, MAX_SEND_BYTES)) || '{}') as { chat?: string; text?: string; at?: unknown; reset?: unknown; context?: unknown; engine?: unknown; auto?: unknown; images?: unknown; files?: unknown };
            const text = String(b.text ?? '').trim(), pictures = Array.isArray(b.images) ? b.images.length : 0, attached = Array.isArray(b.files) ? b.files.length : 0;
            if (!text && !pictures && !attached) throw fail(400, 'Say something.');
            if (text.length > MAX_MESSAGE) throw fail(400, `Keep a message under ${MAX_MESSAGE} characters.`);
            const now = Date.now(), reset = b.reset === true;
            const at = reset ? nextReset(readMeters().at(-1), now) : typeof b.at === 'number' && Number.isFinite(b.at) ? Math.round(b.at) : null;
            if (at === null) throw fail(400, reset ? 'When Claude\'s usage limit resets is not known yet (no Claude call has read it since it last reset): pick a time.' : 'Say when: at, in ms.');
            if (at < now - 60_000) throw fail(400, 'That time has passed.');
            if (at > now + MAX_SCHEDULE_MS) throw fail(400, 'A message can be scheduled at most a week ahead.');
            const given = engineOf(b.engine), engine = given, context = contextOf(b.context);
            let chat: Chat;
            if (b.chat) {
              if (!CHAT_ID.test(b.chat)) throw fail(400, 'Invalid chat.');
              chat = (engine || b.auto !== undefined)
                ? await updateChat(scope, b.chat, c => ({ ...c, ...(engine && { engine }), ...(b.auto !== undefined && { auto: !!b.auto }) }))
                : await readChat(scope, b.chat);
            } else {
              chat = { id: newId(), scope, title: text ? titleOf(text) : 'Scheduled', at: now, updated: now, engine: engine ?? DEFAULT_ENGINE, messages: [], approvals: [], changes: [], cost: 0, ...(b.auto === true && { auto: true }) };
              await writeChat(chat);
            }
            const images = await savePictures(scope, chat.id, b.images), files = await saveFiles(scope, chat.id, b.files);
            const s: ChatScheduled = { id: newId(), at: Math.max(now, at), made: now, text, ...(context && { context }), ...(images.length && { images }), ...(files.length && { files }), ...(reset && { reset: true }) };
            const scheduled = await changeScheduled(scope, chat.id, l => [...l, s]);
            void tickSchedule().catch(() => undefined);
            return reply(res, 200, { chat: forPage(chat), scheduled });
          }
          const id = m[2]!, action = m[3];
          if (!CHAT_ID.test(id)) throw fail(400, 'Invalid chat.');
          if (!action && req.method === 'GET') {
            const chat = await settleCutOff(scope, id, await readChat(scope, id));
            if (holdsTexts(chat) && !compacting.has(`${scope}/${id}`)) { compacting.add(`${scope}/${id}`); void compactChat(scope, id).catch(() => false).finally(() => compacting.delete(`${scope}/${id}`)); }
            return reply(res, 200, { chat: forPage(chat), ...(await following(scope, id)), scheduled: await readScheduled(scope, id) });
          }
          if (req.method !== 'POST') return next();
          const b = JSON.parse((await readBody(req)) || '{}') as Record<string, unknown>;
          if (action === 'stop') {
            const t = await liveTurn(scope, id), c = await readChat(scope, id);
            if (t && turnRunning(t) && t.pid) { try { process.kill(t.pid, 'SIGTERM'); } catch { /* gone already */ } }
            // a review loop stops with its answer, or between two
            if (loopRunning(c) && c.loop!.pid !== t?.pid) { try { process.kill(c.loop!.pid!, 'SIGTERM'); } catch { /* gone already */ } }
            return reply(res, 200, { ok: true });
          }
          if (action === 'unschedule') {
            const scheduled = await changeScheduled(scope, id, l => l.filter(x => x.id !== b.scheduled));
            void tickSchedule().catch(() => undefined);
            return reply(res, 200, { scheduled });
          }
          if (action === 'reschedule') {
            const now = Date.now(), at = typeof b.at === 'number' && Number.isFinite(b.at) ? Math.max(now, Math.round(b.at)) : NaN;
            if (Number.isNaN(at) || at > now + MAX_SCHEDULE_MS) throw fail(400, 'Say when: at, in ms, at most a week ahead.');
            const list = await readScheduled(scope, id);
            if (!list.some(x => x.id === b.scheduled && !x.sent)) throw fail(404, 'No such scheduled message: it may have gone already.');
            const scheduled = await changeScheduled(scope, id, l => l.map(x => { if (x.id !== b.scheduled || x.sent) return x; const { reset: _, ...rest } = x; return { ...rest, at }; }));
            void tickSchedule().catch(() => undefined);
            return reply(res, 200, { scheduled });
          }
          if (action === 'engine') {
            const engine = engineOf(b.engine);
            if (!engine) throw fail(400, 'An engine is {engine, model, effort?}.');
            return replyChat(res, await updateChat(scope, id, c => ({ ...c, engine })));
          }
          if (action === 'rename') {
            const title = String(b.title ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
            if (!title) throw fail(400, 'Give it a title.');
            return replyChat(res, await updateChat(scope, id, c => ({ ...c, title })));
          }
          if (action === 'auto') {
            const on = b.on === true;
            return replyChat(res, await updateChat(scope, id, c => ({ ...c, updated: Date.now(), auto: on, messages: [...c.messages, note(on ? 'The creator set this chat to run its requests without asking (deleting still waits for their OK), and to carry on by itself when a run it started ends.' : 'The creator set this chat to ask for their OK again before each request.')] })));
          }
          // A request of a chat set to run by itself, from its tool server as it answers: run now, and followed.
          if (action === 'run') {
            const chat = await readChat(scope, id), a = b.approval as ChatApproval | undefined;
            if (!chat.auto) throw fail(409, 'This chat asks for the creator\'s OK.');
            if (!a || typeof a.id !== 'string' || typeof a.title !== 'string' || !['POST', 'PUT', 'PATCH'].includes(a.method) || typeof a.path !== 'string' || !a.path.startsWith('/api/') || a.path.startsWith('/api/chat/')) throw fail(400, 'An approval is {id, title, method, path, body?}.');
            if (alwaysAsks(a.method, a.path)) throw fail(409, 'Deleting waits for the creator\'s OK.');
            const r = await runApproved(a);
            if (r.ok) await followRun(scope, id, a, r.result);
            return reply(res, 200, r);
          }
          if (action === 'approve') {
            const chat = await readChat(scope, id), a = chat.approvals.find(x => x.id === b.approval);
            if (!a) throw fail(404, 'No such request: if its answer is still being written, wait for it.');
            if (a.status !== 'waiting') throw fail(409, `It is ${a.status} already.`);
            if (b.ok !== true) { await updateChat(scope, id, c => ({ ...c, updated: Date.now(), approvals: c.approvals.map(x => (x.id === a.id ? { ...x, status: 'declined', decided: Date.now() } : x)), messages: [...c.messages, note(`The creator declined "${a.title}" (${a.method} ${a.path}).`)] })); return replyChat(res, await planAfterDecision(scope, id)); }
            inHand.add(a.id);
            try {
              await updateChat(scope, id, c => ({ ...c, approvals: c.approvals.map(x => (x.id === a.id ? { ...x, status: 'running', decided: Date.now() } : x)) }));
              const r = await runApproved(a);
              if (r.ok) await followRun(scope, id, a, r.result);
              await updateChat(scope, id, c => ({
                ...c, updated: Date.now(), approvals: c.approvals.map(x => (x.id === a.id ? { ...x, status: r.ok ? 'done' : 'failed', result: r.result } : x)),
                messages: [...c.messages, note(`The creator approved "${a.title}" (${a.method} ${a.path}). The app answered ${r.result}`)],
              }));
              return replyChat(res, await planAfterDecision(scope, id));
            } finally { inHand.delete(a.id); }
          }
          if (action === 'undo') {
            const chat = await readChat(scope, id), c = chat.changes.find(x => x.id === b.change);
            if (!c) throw fail(404, 'No such change.');
            if (c.undone) throw fail(409, 'It is taken back already.');
            try { await undo(c, { scope, chat: id }); } catch (e) {
              await updateChat(scope, id, x => ({ ...x, changes: x.changes.map(y => (y.id === c.id ? { ...y, error: (e as Error).message } : y)) }));
              throw e;
            }
            return replyChat(res, await updateChat(scope, id, x => ({ ...x, updated: Date.now(), changes: x.changes.map(y => (y.id === c.id ? { ...y, undone: Date.now() } : y)), messages: [...x.messages, note(`The creator took back: ${c.what}.`)] })));
          }
          if (action === 'delete') {
            if (turnRunning(await liveTurn(scope, id))) throw fail(409, 'Stop its answer first.');
            await removeChat(scope, id);
            return reply(res, 200, { ok: true });
          }
          return next();
        } catch (e) {
          const err = e as Error & { status?: number };
          return reply(res, err.status ?? 500, { error: err.message });
        }
      });
    },
  };
}
