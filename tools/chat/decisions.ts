// What the creator has decided about a storyboard, kept for every chat on it (docs/chat-plan.md): the chat's memory.
// A conversation forgets; a decision made in one chat ("Meta lives in the hub, never on a plot of its own") holds in
// the next, and every answer reads them all before it starts. Kept in renders/chats/<scope>/decisions.json, written
// by the chat's tool server (remember) and by the API when a change is taken back.
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SCOPE } from '../../src/chat/types.ts';
import { fail } from '../http.ts';
import { CHATS, newId } from './store.ts';

export interface Decision { id: string; at: number; text: string }

/** The most decisions one storyboard keeps, and the longest one. */
export const MAX_DECISIONS = 80, MAX_DECISION_CHARS = 600;

const decisionsFile = (scope: string) => { if (!SCOPE.test(scope)) throw fail(400, `Invalid chat scope "${scope}".`); return path.join(CHATS, scope, 'decisions.json'); };

export async function readDecisions(scope: string): Promise<Decision[]> {
  try { return JSON.parse(await readFile(decisionsFile(scope), 'utf8')) as Decision[]; }
  catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []; throw e; }
}

async function writeDecisions(scope: string, list: Decision[]) {
  const file = decisionsFile(scope), tmp = `${file}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(tmp, `${JSON.stringify(list, null, 1)}\n`);
  await rename(tmp, file);
}

/** A decision kept, or one changed (`id`): what it said before comes back, null for a new one. */
export async function rememberDecision(scope: string, text: string, id?: string): Promise<{ decision: Decision; was: string | null }> {
  const t = text.trim().replace(/\s+/g, ' ');
  if (!t || t.length > MAX_DECISION_CHARS) throw fail(400, `A decision is one line of at most ${MAX_DECISION_CHARS} characters.`);
  const list = await readDecisions(scope), at = id ? list.findIndex(d => d.id === id) : -1;
  if (id && at < 0) throw fail(404, `No decision "${id}": ${list.map(d => d.id).join(', ') || 'none is kept'}.`);
  if (!id && list.length >= MAX_DECISIONS) throw fail(400, `${MAX_DECISIONS} decisions are kept already: change or forget one that no longer holds.`);
  const decision = { id: id ?? newId(), at: Date.now(), text: t }, was = at >= 0 ? list[at].text : null;
  await writeDecisions(scope, at >= 0 ? list.map((d, i) => (i === at ? decision : d)) : [...list, decision]);
  return { decision, was };
}

/** A decision forgotten; what it said comes back (null when it was not kept). */
export async function forgetDecision(scope: string, id: string): Promise<string | null> {
  const list = await readDecisions(scope), gone = list.find(d => d.id === id);
  if (gone) await writeDecisions(scope, list.filter(d => d.id !== id));
  return gone?.text ?? null;
}

/** A decision put back as it was before a change (text), or taken away (null). */
export async function restoreDecision(scope: string, id: string, text: string | null): Promise<void> {
  const list = await readDecisions(scope), at = list.findIndex(d => d.id === id);
  if (text === null) { if (at >= 0) await writeDecisions(scope, list.filter(d => d.id !== id)); return; }
  const decision = { id, at: Date.now(), text };
  await writeDecisions(scope, at >= 0 ? list.map((d, i) => (i === at ? decision : d)) : [...list, decision]);
}

/** The decisions as the chat reads them each answer. */
export const decisionsText = (list: Decision[]) => list.map(d => `- [${d.id}] ${d.text}`).join('\n');
