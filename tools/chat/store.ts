// Where the chats are kept: renders/chats/<scope>/<chat>.json, a scope being a storyboard's id or _library. Beside
// each, a folder of its own holds the answer being written (turn.json, written by its turn process alone) and what
// the chat's tools did during each turn (effects-<turn>.jsonl, appended by its tool server alone) and the runs its
// requests started that the API follows to their end (runs.json, written by the API process alone) and the messages
// the creator scheduled to go later (scheduled.json, written by the API process alone), so no two processes write
// one file. The chat file itself is written by the API process, and by a turn as it ends.
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, openSync } from 'node:fs';
import { appendFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CHAT_ID, SCOPE, type Chat, type ChatEffect, type ChatScheduled, type ChatSummary, type ChatTurn, type KeptText } from '../../src/chat/types.ts';
import { RENDERS_DIR, ROOT } from '../paths.ts';
import { fail } from '../http.ts';

export const CHATS = process.env.CS_MOTION_CHATS ? path.resolve(process.env.CS_MOTION_CHATS) : path.join(RENDERS_DIR, 'chats');

const scopeDir = (scope: string) => { if (!SCOPE.test(scope)) throw fail(400, `Invalid chat scope "${scope}".`); return path.join(CHATS, scope); };
export const chatFile = (scope: string, id: string) => { if (!CHAT_ID.test(id)) throw fail(400, `Invalid chat id "${id}".`); return path.join(scopeDir(scope), `${id}.json`); };
/** The chat's own folder: its turn, its effects, its sketches' code. */
export const chatDir = (scope: string, id: string) => chatFile(scope, id).replace(/\.json$/, '');
/** The pictures the creator put in the chat's messages. */
export const imagesDir = (scope: string, id: string) => path.join(chatDir(scope, id), 'images');
/** The other files the creator attached to them. */
export const filesDir = (scope: string, id: string) => path.join(chatDir(scope, id), 'files');
export const turnFile = (scope: string, id: string) => path.join(chatDir(scope, id), 'turn.json');
export const runsFile = (scope: string, id: string) => path.join(chatDir(scope, id), 'runs.json');
export const effectsFile = (scope: string, id: string, turn: string) => path.join(chatDir(scope, id), `effects-${turn.replace(/[^a-z0-9-]/g, '')}.jsonl`);
export const scheduledFile = (scope: string, id: string) => path.join(chatDir(scope, id), 'scheduled.json');
/** Texts the chat's undos put back (KeptText), each once, by its sha-1. */
const keptFile = (scope: string, id: string, name: string) => { if (!/^[0-9a-f]{40}$/.test(name)) throw fail(400, `Invalid kept text "${name}".`); return path.join(chatDir(scope, id), 'kept', name); };

/** A short id that sorts by time: "mvd3k2-a8f1". */
export const newId = () => `${Date.now().toString(36)}-${randomBytes(2).toString('hex')}`;

async function atomic(file: string, text: string) {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, file);
}

export async function readChat(scope: string, id: string): Promise<Chat> {
  try { return JSON.parse(await readFile(chatFile(scope, id), 'utf8')) as Chat; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') throw fail(404, 'No such chat.'); throw e; }
}
/** A file's text kept in the chat's folder for an undo, once whatever how many changes name it. */
export async function keepText(scope: string, id: string, text: string | null): Promise<KeptText> {
  if (text === null) return null;
  const name = createHash('sha1').update(text).digest('hex'), file = keptFile(scope, id, name);
  if (!existsSync(file)) await atomic(file, text);
  return { kept: name };
}
/** The text a KeptText stands for. */
export const keptText = async (scope: string, id: string, t: KeptText): Promise<string | null> =>
  t === null || typeof t === 'string' ? t : readFile(keptFile(scope, id, t.kept), 'utf8');

/** Whether a chat holds an undo's file texts inline, as chats from before did (9 MB a change). */
export const holdsTexts = (chat: Chat) => chat.changes.some(c => c.undo.kind === 'motion-files' && c.undo.files.some(f => typeof f.was === 'string' || typeof f.after === 'string'));
/** A chat with every undo's file texts kept beside it, not in it. */
async function slim(chat: Chat): Promise<Chat> {
  if (!holdsTexts(chat)) return chat;
  const changes = await Promise.all(chat.changes.map(async c => c.undo.kind !== 'motion-files' ? c : {
    ...c, undo: { ...c.undo, files: await Promise.all(c.undo.files.map(async f => ({ ...f, was: typeof f.was === 'string' ? await keepText(chat.scope, chat.id, f.was) : f.was, after: typeof f.after === 'string' ? await keepText(chat.scope, chat.id, f.after) : f.after }))) },
  }));
  return { ...chat, changes };
}
export const writeChat = async (chat: Chat) => atomic(chatFile(chat.scope, chat.id), `${JSON.stringify(await slim(chat), null, 1)}\n`);
/**
 * A chat holding undo texts inline written again with them kept beside it, unless the chat changed meanwhile: a turn
 * of another process (a review loop started before this) may write it, and its write is never lost to this one.
 */
export async function compactChat(scope: string, id: string): Promise<boolean> {
  const file = chatFile(scope, id), before = (await stat(file)).mtimeMs, chat = await readChat(scope, id);
  if (!holdsTexts(chat)) return false;
  const tmp = `${file}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`;
  await writeFile(tmp, `${JSON.stringify(await slim(chat), null, 1)}\n`);
  if ((await stat(file)).mtimeMs !== before) { await rm(tmp, { force: true }); return false; }
  await rename(tmp, file);
  return true;
}

/** Changes to one chat land one after another in this process, each on the chat as the last one left it. */
const queues = new Map<string, Promise<unknown>>();
export function updateChat(scope: string, id: string, change: (chat: Chat) => Chat | Promise<Chat>): Promise<Chat> {
  const key = `${scope}/${id}`;
  const run = (queues.get(key) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const next = await change(await readChat(scope, id));
    await writeChat(next);
    return next;
  });
  queues.set(key, run);
  return run;
}

export async function readTurn(scope: string, id: string): Promise<ChatTurn | null> {
  return JSON.parse(await readFile(turnFile(scope, id), 'utf8').catch(() => 'null')) as ChatTurn | null;
}
export const writeTurn = (scope: string, id: string, turn: ChatTurn) => atomic(turnFile(scope, id), JSON.stringify(turn));

/** Start the answer as a process of its own (tools/chat/turn.ts); its state shows as soon as it starts. */
export async function startTurn(scope: string, chat: string): Promise<ChatTurn> {
  const turn = newId();
  await mkdir(chatDir(scope, chat), { recursive: true });
  const out = openSync(path.join(chatDir(scope, chat), 'turns.log'), 'a');
  const child = spawn(process.execPath, ['--import', 'tsx', path.join(ROOT, 'tools', 'chat', 'turn.ts'), scope, chat, turn], { cwd: ROOT, detached: true, stdio: ['ignore', out, out] });
  child.unref();
  const state: ChatTurn = { chat, turn, phase: 'starting', pid: child.pid, started: Date.now(), text: '', parts: [], doing: 'Starting' };
  await writeTurn(scope, chat, state);
  return state;
}

const alive = (pid?: number) => { if (!pid) return false; try { process.kill(pid, 0); return true; } catch { return false; } };
const ENDED = new Set<ChatTurn['phase']>(['done', 'failed', 'stopped']);
/** The turn as it stands: one whose process is gone before it ended is stopped. */
export async function liveTurn(scope: string, id: string): Promise<ChatTurn | null> {
  const t = await readTurn(scope, id);
  if (t && !ENDED.has(t.phase) && t.phase !== 'starting' && !alive(t.pid)) return { ...t, phase: 'stopped', error: t.error ?? 'Its process stopped.' };
  // A turn that never got going within a minute did not start.
  if (t && t.phase === 'starting' && Date.now() - t.started > 60_000 && !alive(t.pid)) return { ...t, phase: 'failed', error: 'The answer did not start.' };
  return t;
}
export const turnRunning = (t: ChatTurn | null) => !!t && !ENDED.has(t.phase);
/** A review loop going in the chat: its process is still there. One whose process is gone has ended, whatever it says. */
export const loopRunning = (c: Pick<Chat, 'loop'> | null | undefined) => c?.loop?.status === 'running' && alive(c.loop.pid);

export const addEffect = (scope: string, id: string, turn: string, effect: ChatEffect) =>
  mkdir(chatDir(scope, id), { recursive: true }).then(() => appendFile(effectsFile(scope, id, turn), `${JSON.stringify(effect)}\n`));
export async function readEffects(scope: string, id: string, turn: string): Promise<ChatEffect[]> {
  const text = await readFile(effectsFile(scope, id, turn), 'utf8').catch(() => '');
  return text.split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l) as ChatEffect]; } catch { return []; } });
}

/** The chat's scheduled messages, soonest first. */
export async function readScheduled(scope: string, id: string): Promise<ChatScheduled[]> {
  try { const v = JSON.parse(await readFile(scheduledFile(scope, id), 'utf8')) as unknown; return Array.isArray(v) ? (v as ChatScheduled[]).sort((a, b) => a.at - b.at) : []; }
  catch { return []; }
}
/** Changes to a chat's scheduled messages land one after another, each on the list as the last one left it. */
const scheduling = new Map<string, Promise<unknown>>();
export function changeScheduled(scope: string, id: string, change: (list: ChatScheduled[]) => ChatScheduled[]): Promise<ChatScheduled[]> {
  const key = `${scope}/${id}`;
  const run = (scheduling.get(key) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const next = change(await readScheduled(scope, id)).sort((a, b) => a.at - b.at);
    if (next.length) await atomic(scheduledFile(scope, id), JSON.stringify(next));
    else await rm(scheduledFile(scope, id), { force: true });
    return next;
  });
  scheduling.set(key, run);
  return run;
}

export async function listChats(scope: string): Promise<ChatSummary[]> {
  const dir = scopeDir(scope);
  if (!existsSync(dir)) return [];
  const out: ChatSummary[] = [];
  for (const f of (await readdir(dir)).filter(f => f.endsWith('.json'))) {
    try {
      const c = JSON.parse(await readFile(path.join(dir, f), 'utf8')) as Chat, scheduled = (await readScheduled(scope, c.id)).filter(s => !s.sent).length;
      out.push({ id: c.id, scope: c.scope, title: c.title, at: c.at, updated: c.updated, messages: c.messages.length, engine: c.engine,
        running: turnRunning(await liveTurn(scope, c.id)), waiting: c.approvals.filter(a => a.status === 'waiting').length, ...(c.auto && { auto: true }), ...(scheduled && { scheduled }) });
    } catch { /* a half-written or foreign file is not a chat */ }
  }
  return out.sort((a, b) => b.updated - a.updated);
}

export async function removeChat(scope: string, id: string) {
  await rm(chatFile(scope, id), { force: true });
  await rm(chatDir(scope, id), { recursive: true, force: true });
}
