// Held-out scenes drawn by a model in more than one step, to compare with its single reply (tools/distill/eval.ts):
//   repair            draw, check as the app does, send the problems back, up to --repairs times
//   stills            the pictures only: every moment of the storyboard as a finished still, no motion (repaired too)
//   stills+<animator> a second pass over those stills that adds the motion between them, by the same model and by
//                     each --animator (repaired too)
//
//   node --import tsx tools/distill/workflow.ts <export dir> --model gemma4:31b-cloud [--animator gpt-oss:120b-cloud[,…]]
//     [--url http://127.0.0.1:11434] [--only <scene id>,…] [--limit 6] [--repairs 3] [--label wf]
//
// Each variant is written as eval-<label>-<variant>.jsonl beside the others, after every scene, so the Dev page's
// model comparison shows them as they come; a run cut short is taken up where it stopped. The scenes get the app's
// system prompt (the canvas rules and kit): a model not trained on the export has nowhere else to learn them.
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ANIMATIC_SYSTEM, extractCode, repairCodePrompt, styleUseWarnings, type Transition } from '../../src/storyboard/animatic.ts';
import { checkAnimaticCode } from '../animatic-check.ts';
import { API_LOG } from '../api-process.ts';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const dir = args[0], model = opt('model');
if (!dir || !model) throw new Error('Usage: workflow.ts <export dir> --model <model> [--animator <model>,…] [--only <scene id>,…] [--limit n]');
const base = opt('url') ?? 'http://127.0.0.1:11434', REPAIRS = Number(opt('repairs') ?? 3), prefix = opt('label') ?? 'wf';
const short = (m: string) => m.replace(/[:-]cloud$/, '').replace(/[^a-z0-9.]+/gi, '-');
const animators = [model, ...(opt('animator')?.split(',') ?? [])];
const only = opt('only')?.split(','), limit = Number(opt('limit') ?? 0);
const log = (text: string) => {
  console.log(text);
  return appendFile(API_LOG, `${new Date().toLocaleTimeString()} [distill] ${text}\n`).catch(() => undefined);
};

interface Held { split: string; id: string; title: string; system: string; prompt: string; claude: string; check: { style: string; transition: Transition; d: number; probes: number[] } }
const held = (await readFile(path.join(dir, 'heldout.jsonl'), 'utf8')).trim().split('\n').map(l => JSON.parse(l) as Held).filter(h => only ? only.includes(h.id) : h.split === 'test');
const todo = limit ? held.slice(0, limit) : held;

const STILLS = `

## This pass: the pictures only
Another pass adds the motion. In this one, draw every moment of the storyboard as a finished still.
- draw(c, s, d) shows, for any s, the complete picture as it stands after the last event at or before s: each thing is fully there from its event's time on, at its final place and size. Step from one state to the next at the events' times.
- No entrances, easing, pops, tweens, drifting, pulsing or camera moves: nothing depends on s except which state is shown.
- Spend the effort on the picture: every object the storyboard names, built from the look's helpers with its parts and details, every label in its exact words, a clear layout with nothing overlapping or off the frame.
- Name positions and sizes as constants at the top, and give each event's things a commented block of their own, so the motion can be added without moving anything.

Reply with one \`\`\`js block, nothing else, that defines function draw(c, s, d).`;

const animate = (stills: string) => `

## This pass: the motion
The code below already draws this scene's stills: the right things, in the right places, at each event's time. Keep every shape, position, size, colour, label and helper call of it. Add what happens between the stills:
- each thing enters at its event's time the way this look enters things (its appear helpers, seg and the kit's easing), instead of switching on;
- what the storyboard says moves, travels, fills or changes does so over time, eased, and ends exactly on the still's state;
- focus, flow and holds as the storyboard times them; a camera move only where the storyboard asks for one.
Do not remove, simplify or rearrange anything of the picture.

\`\`\`js
${stills}
\`\`\`

Reply with the whole code in one \`\`\`js block, nothing else, that defines function draw(c, s, d).`;

type Message = { role: 'system' | 'user' | 'assistant'; content: string };
/** One reply; a full queue (429) or a busy server (503) is waited out, for half an hour at most. */
async function chat(by: string, messages: Message[]): Promise<{ content: string; tokens: number }> {
  for (let tries = 0; ; tries++) {
    const res = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: by, messages, temperature: 0.3, max_tokens: 24_000 }),
    }).catch(e => ({ ok: false, status: 599, text: async () => String(e) }) as unknown as Response);
    if (res.ok) {
      const body = await res.json() as { choices: { message: { content: string } }[]; usage?: { completion_tokens: number } };
      return { content: body.choices[0]?.message.content ?? '', tokens: body.usage?.completion_tokens ?? 0 };
    }
    const why = await res.text();
    if (![429, 503, 599].includes(res.status) || tries >= 60) throw new Error(`${base} ${res.status}: ${why}`);
    if (!tries) await log(`  ${by} is busy (${res.status}): waiting`);
    await new Promise(r => setTimeout(r, 30_000));
  }
}

interface Result { id: string; title: string; model: string; ok: boolean; errors: string[]; warnings: string[]; chars: number; claudeChars: number; tokens: number; seconds: number; rounds: number; code: string }

/** Ask until the code runs, as the app does: errors always go back, warnings while there are repairs left. */
async function write(by: string, h: Held, prompt: string): Promise<Result> {
  const started = performance.now(), { style, transition, d, probes } = h.check;
  let messages: Message[] = [{ role: 'system', content: ANIMATIC_SYSTEM }, { role: 'user', content: prompt }];
  let tokens = 0;
  for (let attempt = 0; ; attempt++) {
    const reply = await chat(by, messages);
    tokens += reply.tokens;
    const code = extractCode(reply.content);
    const run = code ? checkAnimaticCode(style, code, transition, d, probes) : { errors: ['The reply has no code in it.'], warnings: [] };
    const warnings = [...run.warnings, ...(code ? styleUseWarnings(style, code) : [])];
    if ((!run.errors.length && !warnings.length) || attempt >= REPAIRS) {
      return { id: h.id, title: h.title, model: by, ok: !run.errors.length, errors: run.errors.slice(0, 3), warnings: warnings.slice(0, 5),
        chars: code.length, claudeChars: h.claude.length, tokens, seconds: (performance.now() - started) / 1000, rounds: attempt, code };
    }
    messages = [...messages, { role: 'assistant', content: reply.content }, { role: 'user', content: repairCodePrompt([...run.errors, ...warnings]) }];
  }
}

const file = (variant: string) => path.join(dir, `eval-${prefix}-${variant}.jsonl`);
const saved = new Map<string, Result[]>();
const had = async (variant: string) => {
  if (!saved.has(variant)) saved.set(variant, (await readFile(file(variant), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map(l => JSON.parse(l) as Result));
  return saved.get(variant)!;
};
/** A variant's scene: what it wrote before, or written now and saved. */
async function scene(variant: string, h: Held, make: () => Promise<Result>): Promise<Result> {
  const rows = await had(variant), before = rows.find(r => r.id === h.id);
  if (before) return before;
  const r = await make();
  rows.push(r);
  await writeFile(file(variant), rows.map(x => JSON.stringify(x)).join('\n') + '\n');
  await log(`  ${variant}: ${r.ok ? 'runs' : 'FAILS'}${r.warnings.length ? `, ${r.warnings.length} warning${r.warnings.length === 1 ? '' : 's'}` : r.ok ? ', clean' : ''} after ${r.rounds} repair${r.rounds === 1 ? '' : 's'} · ${r.chars} chars (Claude ${r.claudeChars}) · ${r.seconds.toFixed(0)} s${r.errors.length ? ` · ${r.errors[0]}` : ''}`);
  return r;
}

const me = short(model);
await log(`workflow: ${todo.length} scenes, ${model} (repair, stills) then motion by ${animators.map(short).join(', ')}`);
for (const [i, h] of todo.entries()) {
  await log(`${i + 1}/${todo.length} ${h.title}`);
  await scene(`${me}-repair`, h, () => write(model, h, h.prompt));
  const stills = await scene(`${me}-stills`, h, () => write(model, h, h.prompt + STILLS));
  for (const by of animators) {
    await scene(`${me}-stills+${short(by)}`, h, async () => stills.ok
      ? write(by, h, h.prompt + animate(stills.code))
      : { ...stills, model: by, errors: ['Its stills did not run, so there was nothing to animate.'], warnings: [], tokens: 0, seconds: 0, rounds: 0 });
  }
}
for (const [variant, rows] of saved) {
  const mine = rows.filter(r => todo.some(h => h.id === r.id)), n = mine.length, sum = (f: (r: Result) => number) => mine.reduce((a, r) => a + f(r), 0);
  await log(`done ${variant}: ${JSON.stringify({ runs: `${mine.filter(r => r.ok).length}/${n}`, clean: `${mine.filter(r => r.ok && !r.warnings.length).length}/${n}`, lengthVsClaude: +(sum(r => r.chars) / Math.max(1, sum(r => r.claudeChars))).toFixed(2), repairsPerScene: +(sum(r => r.rounds) / Math.max(1, n)).toFixed(1), secondsPerScene: +(sum(r => r.seconds) / Math.max(1, n)).toFixed(0) })}`);
}
