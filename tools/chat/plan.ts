// A chat's fix plan (ChatPlan): several comments fixed one job at a time. An answer reads every comment and sets the
// steps (the fix_plan tool); then each step runs as an answer of its own, so it starts from a fresh context instead of
// carrying every earlier comment's reading, code and frames along. When a turn ends (tools/chat/turn.ts) its step is
// marked and the next one put in as a message and started; it stops at an error, a stop, a question or a request
// waiting for the creator's OK, and goes on when they say to (fix_plan resume) or answer the request (vite-chat.ts).
import { boardRef } from '../../src/chat/refs.ts';
import type { Chat, ChatEffect, ChatMessage, ChatPlan, ChatTurn } from '../../src/chat/types.ts';
import { newId } from './store.ts';

const noteRef = (board: string, n: number | string) => `${boardRef(board)}/note:${n}`;

/** The plan's effects of one turn, in order: set (its steps not done yet replaced), resume, cancel. */
export function withPlanEffects(plan: ChatPlan | undefined, effects: ChatEffect[], now = Date.now()): ChatPlan | undefined {
  let p = plan;
  for (const e of effects) {
    if (e.type !== 'plan') continue;
    if (e.action === 'set') {
      const kept = p && p.board === e.board ? p.steps.filter(s => s.status === 'done') : [];
      p = { made: now, board: e.board, steps: [...kept, ...e.steps.map(s => ({ id: newId(), ...s, status: 'todo' as const }))] };
    } else if (p && e.action === 'resume') {
      const { paused: _, waits: __, ...rest } = p;
      p = rest;
    } else if (p && e.action === 'cancel') {
      const { paused: _, waits: __, ...rest } = p;
      p = { ...rest, steps: p.steps.map(s => (s.status === 'todo' || s.status === 'doing' ? { ...s, status: 'skipped' as const } : s)) };
    }
  }
  return p;
}

/**
 * The plan after a turn: its step marked (done, or back to do when the turn did not finish), and why it stops when it
 * must wait for the creator. A turn that is not a step (the creator asking something between them) leaves it as it is.
 */
export function afterTurn(plan: ChatPlan, message: ChatMessage | undefined, phase: ChatTurn['phase'], error: string | undefined, waiting: number, asked: boolean): ChatPlan {
  const step = message?.step ? plan.steps.find(s => s.id === message.step!.id) : undefined;
  const ok = phase === 'done';
  const steps = step ? plan.steps.map(s => (s === step ? { ...s, status: ok ? 'done' as const : 'todo' as const } : s)) : plan.steps;
  const left = steps.some(s => s.status === 'todo');
  if (plan.paused || !left) return { ...plan, steps };
  const paused = phase === 'stopped' ? 'Stopped by the creator.'
    : !ok ? `${step ? `The step "${step.title}"` : 'The answer'} did not finish: ${error ?? 'it failed'}.`
    : waiting ? `A request waits for the creator's OK (${waiting}).`
    : asked ? 'A question waits for the creator.'
    : undefined;
  const waits = ok && waiting ? 'ok' as const : ok && asked ? 'answer' as const : undefined;
  return { ...plan, steps, ...(paused && { paused }), ...(waits && { waits }) };
}

/** The plan with what it waited on given: it goes on (its next step is due again). */
export function unblocked(plan: ChatPlan | undefined, by: 'ok' | 'answer'): ChatPlan | undefined {
  if (!plan || plan.waits !== by) return plan;
  const { paused: _, waits: __, ...rest } = plan;
  return rest;
}

/** The next step as the message that starts it, with the plan marked; null when none is due (done, or paused). */
export function nextStep(plan: ChatPlan): { plan: ChatPlan; message: ChatMessage } | null {
  if (plan.paused) return null;
  const i = plan.steps.findIndex(s => s.status === 'todo');
  if (i < 0) return null;
  const s = plan.steps[i], of = plan.steps.filter(x => x.status !== 'skipped').length, n = plan.steps.slice(0, i + 1).filter(x => x.status !== 'skipped').length;
  const text = [
    `Fix plan, step ${n} of ${of}: ${s.title}`,
    s.do,
    s.notes.length ? `Comments: ${s.notes.map(x => noteRef(plan.board, x)).join(', ')}` : '',
    s.notes.length
      ? 'Do this step alone: its comments are read in below (what the references point to), so start from them; make the change, check it, and answer_note each one you carried out. The next step runs as an answer of its own after this one, so leave the other steps to it.'
      : 'Do this step alone: read its comments, make the change, check it, and mark its comments done. The next step runs as an answer of its own after this one, so leave the other steps to it.',
  ].filter(Boolean).join('\n');
  return {
    plan: { ...plan, steps: plan.steps.map(x => (x === s ? { ...x, status: 'doing' as const } : x)) },
    message: { id: newId(), role: 'user', at: Date.now(), text, step: { id: s.id, n, of } },
  };
}

/** The plan as the prompt shows it: each step and how it stands, and why it waits. */
export function planText(plan: ChatPlan): string {
  const mark = { todo: '[ ]', doing: '[>]', done: '[x]', skipped: '[-]' } as const;
  const left = plan.steps.filter(s => s.status === 'todo' || s.status === 'doing').length;
  return [
    `## The fix plan (${plan.steps.filter(s => s.status === 'done').length} of ${plan.steps.filter(s => s.status !== 'skipped').length} steps done)`,
    ...plan.steps.map(s => `${mark[s.status]} ${s.title}${s.notes.length ? ` (comments ${s.notes.join(', ')})` : ''}`),
    plan.paused && left ? `It stopped: ${plan.paused} When the creator says to carry on, call fix_plan {"action": "resume"} and end your answer: the app runs the next step. To drop the steps left: {"action": "cancel"}.` : '',
  ].filter(Boolean).join('\n');
}

/** A plan with nothing left to do is not shown any more. */
export const planOpen = (c: Pick<Chat, 'plan'>) => !!c.plan?.steps.some(s => s.status === 'todo' || s.status === 'doing');

/** What a planning answer may use: what reads and looks, the plan itself, and ask. Nothing that changes the board. */
export const PLAN_TOOLS = ['find', 'grep', 'read', 'look_at', 'stills', 'attachment', 'fix_plan', 'ask'];

/** The fewest open comments that make "the comments" a plan rather than one answer. */
const PLAN_FROM = 3;

/**
 * Whether the creator's message asks for several comments at once ("fix comments", "all the notes", "the rest of the
 * comments") rather than one or two ("fix comment 48", "1 more comment", "comments 12 and 14"), on a board with enough
 * open: that answer only plans (PLAN_TOOLS), and each step is an answer of its own.
 */
export function asksForSeveral(chat: Pick<Chat, 'plan'>, message: Pick<ChatMessage, 'text' | 'step' | 'agent'>, open: number): boolean {
  if (message.step || message.agent || planOpen(chat) || open < PLAN_FROM) return false;
  // "comments" as typed in a hurry: commnets, coments, commets
  const t = message.text.toLowerCase().replace(/\bcom+(?:e?n+e?t+|e?t+)(s?)\b/g, 'comment$1');
  if (!/\b(comments|notes)\b|\b(all|every|each|remaining|rest of)\b[^.?!]{0,30}\b(comments?|notes?)\b/.test(t)) return false;
  // named ones, a few: those are fixed now
  const named = t.match(/(?:#|note:|\b(?:comments?|notes?)\s+)(\d+)|\b(\d+)\s*(?:,|and|&)\s*(\d+)\b/g);
  return !(named && !/\b(all|every|each|remaining|rest)\b/.test(t)) && !/\b(1|one|2|two)\s+(more\s+)?(comments?|notes?)\b/.test(t);
}
