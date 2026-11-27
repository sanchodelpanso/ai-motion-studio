// A lesson's live conversation, answered on your own server: the page sends the step and what was said; the character
// (its persona, what it knows, the learner's tasks) is in talk.json beside this file, never on the page. Claude plays
// the character through the Anthropic SDK and says how the learner's English went. Copied into an export by the studio
// (tools/lesson-export.ts); runs on Node 18 or later.
//   import { talk } from './talk.mjs';  const answer = await talk({ step, history, input });
import { readFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

const CONFIG = JSON.parse(readFileSync(new URL('./talk.json', import.meta.url), 'utf8'));
/** The model and effort: talk.json's, or the environment's (TALK_MODEL, TALK_EFFORT) when set. */
const MODEL = process.env.TALK_MODEL || CONFIG.model;
const EFFORT = process.env.TALK_EFFORT || CONFIG.effort;
const KEY_ENV = CONFIG.keyEnv || 'ANTHROPIC_API_KEY';

const Reply = z.object({
  reply: z.string(),
  mood: z.enum(['warm', 'neutral', 'cool']),
  correction: z.string().nullable(),
  better: z.string().nullable(),
  met: z.array(z.string()),
  done: z.boolean(),
});

let client = null;
/** The client, made on the first line: the key from the variable talk.json names (ANTHROPIC_API_KEY by default). */
function anthropic() {
  if (client) return client;
  const apiKey = process.env[KEY_ENV];
  if (!apiKey && KEY_ENV !== 'ANTHROPIC_API_KEY') throw Object.assign(new Error(`Set ${KEY_ENV} to the Anthropic API key.`), { status: 500 });
  client = apiKey ? new Anthropic({ apiKey }) : new Anthropic();
  return client;
}

/** A refusal the page shows the learner, with the HTTP status the server answers with. */
const fail = (status, message) => Object.assign(new Error(message), { status });

/**
 * One turn: `step` is the step's id, `history` what was said before ([{who: 'you' | 'them', text}]), `input` the
 * learner's new line. Answers { reply, mood, correction, better, met, done }, as the lesson's player reads it.
 */
export async function talk(body) {
  const step = CONFIG.steps[body?.step];
  if (!step) throw fail(400, `Step "${String(body?.step)}" has no live conversation.`);
  const input = typeof body.input === 'string' ? body.input.trim() : '';
  if (!input) throw fail(400, 'Say something first.');
  if (input.length > 240) throw fail(400, 'That is a long line: keep it under 240 characters.');
  const history = (Array.isArray(body.history) ? body.history : []).slice(-24).flatMap(h =>
    (h?.who === 'you' || h?.who === 'them') && typeof h.text === 'string' ? [{ who: h.who, text: h.text.slice(0, 400) }] : []);
  if (history.filter(h => h.who === 'you').length + 1 > step.maxTurns) throw fail(429, 'This conversation is over: start the step again to talk once more.');

  // the conversation as the API takes it: it opens with the learner, so the scene's start stands first
  const messages = [{ role: 'user', content: '(The learner comes up to you.)' }, { role: 'assistant', content: step.opening }];
  for (const t of history) messages.push({ role: t.who === 'you' ? 'user' : 'assistant', content: t.text });
  messages.push({ role: 'user', content: input });

  let r;
  try {
    r = await anthropic().messages.parse({
      model: MODEL,
      max_tokens: 2048,
      // the same for every turn of a step, so it caches
      system: [{ type: 'text', text: step.system, cache_control: { type: 'ephemeral' } }],
      messages,
      output_config: { effort: EFFORT, format: zodOutputFormat(Reply) },
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw fail(429, 'Too many lines in a short time: wait a minute.');
    if (e instanceof Anthropic.AuthenticationError) throw fail(500, `The server's Anthropic key is missing or wrong (${KEY_ENV}).`);
    if (e instanceof Anthropic.APIError) throw fail(502, `The character could not answer (${e.status ?? 'no status'}).`);
    throw e;
  }
  if (r.stop_reason === 'refusal' || !r.parsed_output) throw fail(422, 'The character could not answer that.');
  const out = r.parsed_output, ids = new Set(step.goals);
  // a task met stays met; only the step's own tasks count
  return { ...out, met: [...new Set(out.met)].filter(id => ids.has(id)), reply: out.reply.trim().slice(0, 400) };
}
