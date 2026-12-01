// A lesson board as a standalone artifact (the Export workspace of a lesson board): no studio and no server of ours.
// Two shapes:
//   site     a folder that is a web page: index.html, the player, the lesson and its files. Any static host serves it.
//   library  a JavaScript module for a site or app of the creator's: mount(element, options), or <lesson-player>, with
//            the lesson and its files beside it, a demo page and types.
// The player is the app's own (src/lesson), bundled; the lesson and its stage are what the studio plays (built by the
// lesson routes from the board's files); the board's asset folder travels as lesson/media/. A lesson with live
// conversations (Step.talk) needs a backend for them: the page posts to the address the settings give, and the export
// can carry a small Node server for it (tools/lesson-export/*.mjs) that runs Claude with the characters' prompts, which
// never ship to the page.
import { build } from 'esbuild';
import { Zip, ZipDeflate, ZipPassThrough } from 'fflate';
import { once } from 'node:events';
import { createReadStream, existsSync } from 'node:fs';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Writable } from 'node:stream';
import { gzipSync } from 'node:zlib';
import type { LessonFile } from '../src/lesson/build.ts';
import { stageModule } from '../src/lesson/build.ts';
import { cardSize } from '../src/lesson/size.ts';
import type { Lesson, Step } from '../src/lesson/types.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { talkSystem, TALK_MODEL } from './lesson-talk.ts';
import { RENDERS_DIR, ROOT, SCENES_DIR } from './paths.ts';

export type ExportFormat = 'site' | 'library';
export const EXPORT_FORMATS: ExportFormat[] = ['site', 'library'];
/** How the page gives the card room: the browser window (letterboxed), its container's width, or the card's own px. */
export type ExportFit = 'window' | 'width' | 'fixed';
export type TalkEffort = 'low' | 'medium' | 'high';

/** Where a lesson's live conversations are answered, and how the export's own server for them runs Claude. */
export interface TalkBackend {
  /**
   * The conversations are answered by a backend (true), or the export has none (a static host: GitHub Pages): the
   * learner picks the tasks' lines and the character says the answers written in the lesson (Talk goals' `answer`).
   */
  live: boolean;
  /**
   * Where the page posts each line: a path from the export's root ("api/lesson-talk", the export's own server), a path
   * on the page's site ("/api/talk"), or a full address ("https://api.example.com/talk").
   */
  endpoint: string;
  /** Put the Node server for it in the export (server/). */
  server: boolean;
  model: string;
  effort: TalkEffort;
  /** The environment variable the server reads the Anthropic key from. */
  keyEnv: string;
  /** Pages on other sites that may call the server (CORS): none, `*`, or origins separated by commas. */
  origins: string;
}
export interface LessonExportSettings {
  format: ExportFormat;
  fit: ExportFit;
  /** An explore lesson keeps where the visitor is in the page's address (a link to a view). */
  urlState: boolean;
  talk: TalkBackend;
}
export const DEFAULT_TALK: TalkBackend = { live: true, endpoint: 'api/lesson-talk', server: true, model: TALK_MODEL, effort: 'low', keyEnv: 'ANTHROPIC_API_KEY', origins: '' };
export const DEFAULT_EXPORT: LessonExportSettings = { format: 'site', fit: 'window', urlState: true, talk: DEFAULT_TALK };

const str = (v: unknown, max: number, fallback: string) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : fallback;
/** Settings from lesson.json's `export` (or a request), each part checked, the default where one is missing or wrong. */
export function exportSettings(raw: unknown): LessonExportSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<LessonExportSettings>, t = (r.talk && typeof r.talk === 'object' ? r.talk : {}) as Partial<TalkBackend>;
  const endpoint = str(t.endpoint, 300, DEFAULT_TALK.endpoint);
  return {
    format: EXPORT_FORMATS.includes(r.format as ExportFormat) ? r.format! : DEFAULT_EXPORT.format,
    fit: (['window', 'width', 'fixed'] as const).includes(r.fit as ExportFit) ? r.fit! : DEFAULT_EXPORT.fit,
    urlState: typeof r.urlState === 'boolean' ? r.urlState : DEFAULT_EXPORT.urlState,
    talk: {
      live: typeof t.live === 'boolean' ? t.live : DEFAULT_TALK.live,
      endpoint: /^(https?:\/\/|\/)?[\w\-./~%:@]+$/.test(endpoint) && !endpoint.includes('..') ? endpoint : DEFAULT_TALK.endpoint,
      server: typeof t.server === 'boolean' ? t.server : DEFAULT_TALK.server,
      model: /^[\w.\-:]{2,80}$/.test(t.model ?? '') ? t.model! : DEFAULT_TALK.model,
      effort: (['low', 'medium', 'high'] as const).includes(t.effort as TalkEffort) ? t.effort! : DEFAULT_TALK.effort,
      keyEnv: /^[A-Z_][A-Z0-9_]{1,63}$/.test(t.keyEnv ?? '') ? t.keyEnv! : DEFAULT_TALK.keyEnv,
      origins: typeof t.origins === 'string' ? t.origins.split(',').map(s => s.trim()).filter(o => o === '*' || /^https?:\/\/[\w\-.:]+$/.test(o)).join(', ').slice(0, 400) : DEFAULT_TALK.origins,
    },
  };
}

/** The steps that talk with a character, by id and title. */
export const talkSteps = (file: LessonFile) => file.steps.filter(s => !!s.talk).map(s => ({ id: s.id, title: s.title ?? s.id }));

/** An endpoint as the lesson file reads it: one from the export's root is said from lesson/, where the file is. */
const relative = (endpoint: string) => !/^(https?:\/\/|\/)/.test(endpoint);
const endpointFromLesson = (endpoint: string) => relative(endpoint) ? `../${endpoint}` : endpoint;
/** The address the export's own server answers at, on its own origin. */
const serverRoute = (endpoint: string) => relative(endpoint) ? `/${endpoint}` : endpoint.startsWith('/') ? endpoint : new URL(endpoint).pathname;

/** Where a board's exports are built (and served from, to try them): one folder per shape. */
export const exportDir = (board: string, format: ExportFormat) => path.join(RENDERS_DIR, 'lesson-export', board, format);
const STAMP = 'export.json';

export interface ExportFileInfo { path: string; bytes: number; gzip?: number }
export interface ExportSummary {
  format: ExportFormat; at: number; settings: LessonExportSettings;
  /** The card's size and the files, the biggest first (the media folder as one line). */
  size: [number, number]; files: ExportFileInfo[]; bytes: number;
  talk: { id: string; title: string }[];
  /** What the creator should know: problems the lesson has, a conversation with no backend. */
  notes: string[];
}

/** The player bundled from the studio's own code (src/lesson, src/mg and what they use), as the app plays it now. */
async function playerBundle(): Promise<Uint8Array> {
  const out = await build({
    entryPoints: [path.join(ROOT, 'src/lesson/main.ts')], bundle: true, format: 'esm', target: 'es2022', minify: true, write: false,
    outfile: 'player.js', legalComments: 'none', logLevel: 'silent', logOverride: { 'unsupported-dynamic-import': 'silent' },
  });
  if (out.errors.length) throw new Error(`The player did not bundle: ${out.errors[0].text}`);
  return out.outputFiles.find(f => f.path.endsWith('.js'))!.contents;
}

/**
 * The stage module with the board's asset folder made the export's: every literal that starts with the studio's
 * address for it ('/scenes/assets/<board>/…') starts at lesson/media/ beside the module instead, wherever the page is.
 */
function relocate(stage: string, board: string): string {
  const prefix = `/scenes/assets/${board}/`;
  let out = stage;
  for (const q of ['\'', '"']) out = out.split(`${q}${prefix}`).join(`__MEDIA + ${q}`);
  out = out.split(`\`${prefix}`).join('`${__MEDIA}');
  return `const __MEDIA = new URL('./media/', import.meta.url).href;\n${out}`;
}

/** The lesson as the export ships it: its files at media/, its stage beside it, its characters' prompts left out. */
function shippedLesson(lesson: Lesson, settings: LessonExportSettings, talking: boolean): Lesson {
  const steps = lesson.steps.map((s): Step => {
    if (!s.talk) return s;
    // who the character is, what it knows and the situation stay on the server (talk.json): the page needs its name,
    // the learner's tasks, its opening line and the ideas only
    const { persona: _p, situation: _s, facts: _f, ...shown } = s.talk;
    return { ...s, talk: { ...shown, persona: '', situation: '', facts: '' } };
  });
  const talk = settings.talk.live ? endpointFromLesson(settings.talk.endpoint) : false as const;
  // off: said even for a lesson with no conversation, so nothing in the page ever posts to the studio's route
  return { ...lesson, root: './media/', stage: { ...lesson.stage, module: './stage.js' }, steps, ...((talking || talk === false) && { endpoints: { talk } }) };
}

/** What the export's server knows of each conversation: the prompt it plays the character with, its opening, its tasks. */
function talkConfig(file: LessonFile, settings: LessonExportSettings) {
  const steps: Record<string, { system: string; opening: string; goals: string[]; maxTurns: number }> = {};
  for (const s of file.steps) {
    if (!s.talk) continue;
    const opening = file.audio?.[s.talk.opening]?.text ?? s.talk.opening;
    steps[s.id] = { system: talkSystem({ ...s.talk, opening }), opening, goals: s.talk.goals.map(g => g.id), maxTurns: s.talk.maxTurns ?? 10 };
  }
  const t = settings.talk;
  return { route: serverRoute(t.endpoint), model: t.model, effort: t.effort, keyEnv: t.keyEnv, origins: t.origins, perTenMinutes: 60, steps };
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** CSS for the player on the page, for each fit (the card keeps its own aspect: the player sets it). */
const fitCss = (fit: ExportFit, [W, H]: [number, number], fill = false, paper = false) => fit === 'window'
  ? fill
    // a piece that takes its page's shape (Lesson.fill): the whole window, edge to edge
    ? `html, body { height: 100%; } body { margin: 0; background: ${paper ? '#F4F1E8' : '#0B1220'}; overflow: hidden; }
  lesson-player { width: 100vw; height: 100dvh; }
  /* (what shows before the player's script has arrived: the brand, the player's own loading screen takes over) */
  .boot { margin: 0; height: 100%; display: grid; place-items: center; font: 700 22px/1 system-ui, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: ${paper ? '#2F2B27' : 'rgba(255, 255, 255, .9)'}; }`
    : `html, body { height: 100%; } body { margin: 0; display: grid; place-items: center; background: #0E1116; overflow: hidden; }
  lesson-player { width: min(100vw, calc(100dvh * ${W} / ${H})); }`
  : fit === 'fixed'
    ? `body { margin: 0; padding: 24px; background: #0E1116; } lesson-player { width: ${W}px; max-width: 100%; margin: 0 auto; }`
    : 'body { margin: 0; } lesson-player { width: 100%; }';

function siteHtml(lesson: Lesson, settings: LessonExportSettings, size: [number, number]) {
  const attrs = [`src="./lesson/lesson.json"`, ...(settings.urlState && lesson.mode === 'explore' ? ['url-state'] : [])].join(' ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(lesson.title)}</title>
<link rel="icon" href="data:,">
<style>
  lesson-player { display: block; }
  ${fitCss(settings.fit, size, !!lesson.fill, lesson.skin === 'drafting')}
</style>
<script type="module" src="./player.js"></script>
</head>
<body>
<lesson-player ${attrs}>${lesson.fill ? `<p class="boot">${esc(lesson.brand ?? lesson.title)}</p>` : ''}</lesson-player>
<script>
  // What the lesson reports (a step started, an attempt, a pass, a click on a hotspot): send it to your analytics here.
  document.addEventListener('lesson-event', e => { /* e.detail: { type, lesson, step, at, … } */ });
</script>
</body>
</html>
`;
}

function libraryFiles(lesson: Lesson, settings: LessonExportSettings, size: [number, number], board: string) {
  const name = `${board}-lesson`;
  const index = `// ${lesson.title}: the lesson as a module. Importing it defines <lesson-player>; mount() puts one in an element.
import './player.js';

/** The lesson file, beside this module wherever the folder is served from. */
export const lessonUrl = new URL('./lesson/lesson.json', import.meta.url).href;
/** The card's size in CSS px: the player keeps its aspect and scales to the width it is given. */
export const size = ${JSON.stringify(size)};

/**
 * Puts the lesson in \`target\` (an element, or a CSS selector). Options:
 *   fit            'width' (default): as wide as the element · 'window': the largest that fits the window · 'fixed': its own px
 *   talkEndpoint   where live conversations are posted (the export's setting when left out)
 *   reducedMotion  dissolves in place of moves
 *   urlState       an explore piece keeps where the visitor is in the address
 *   onEvent        called with each event the lesson sends ({ type, lesson, step, at, … })
 * Answers { element, reset(), jump(step, knobs), destroy() }.
 */
export function mount(target, options = {}) {
  const host = typeof target === 'string' ? document.querySelector(target) : target;
  if (!host) throw new Error('mount: no element to put the lesson in.');
  const el = document.createElement('lesson-player');
  el.setAttribute('src', lessonUrl);
  if (options.talkEndpoint) el.setAttribute('talk-endpoint', options.talkEndpoint);
  if (options.reducedMotion) el.setAttribute('reduced-motion', '');
  if (options.urlState) el.setAttribute('url-state', '');
  el.style.display = 'block';
  const fit = options.fit ?? 'width';
  if (fit === 'window') el.style.width = \`min(100%, calc(100dvh * \${size[0]} / \${size[1]}))\`;
  else if (fit === 'fixed') { el.style.width = \`\${size[0]}px\`; el.style.maxWidth = '100%'; }
  else el.style.width = '100%';
  const heard = e => options.onEvent?.(e.detail);
  el.addEventListener('lesson-event', heard);
  host.append(el);
  return {
    element: el,
    reset: () => el.reset?.(),
    jump: (step, knobs) => el.jump?.(step, knobs),
    destroy: () => { el.removeEventListener('lesson-event', heard); el.remove(); },
  };
}
`;
  const types = `export declare const lessonUrl: string;
export declare const size: [number, number];
export interface LessonEvent { type: string; lesson: string; step: string; at: number; [key: string]: unknown }
export interface MountOptions {
  fit?: 'width' | 'window' | 'fixed';
  talkEndpoint?: string;
  reducedMotion?: boolean;
  urlState?: boolean;
  onEvent?(event: LessonEvent): void;
}
export interface Mounted {
  element: HTMLElement;
  reset(): void;
  jump(step: string, knobs?: Record<string, string>): void;
  destroy(): void;
}
export declare function mount(target: Element | string, options?: MountOptions): Mounted;
`;
  const pkg = { name, version: '1.0.0', description: `${lesson.title}: an interactive lesson as a module`, type: 'module', main: './index.js', types: './index.d.ts', exports: { '.': { types: './index.d.ts', default: './index.js' } }, sideEffects: ['./index.js', './player.js'], files: ['index.js', 'index.d.ts', 'player.js', 'assets', 'lesson'] };
  const demo = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(lesson.title)} · demo</title>
<link rel="icon" href="data:,">
<style>html, body { height: 100%; } body { margin: 0; display: grid; place-items: center; background: #0E1116; } #lesson { width: 100%; display: grid; place-items: center; }</style>
</head>
<body>
<div id="lesson"></div>
<script type="module">
  import { mount } from './index.js';
  mount('#lesson', { fit: ${JSON.stringify(settings.fit)}, onEvent: e => console.log('lesson-event', e) });
</script>
</body>
</html>
`;
  return { 'index.js': index, 'index.d.ts': types, 'package.json': `${JSON.stringify(pkg, null, 2)}\n`, 'demo.html': demo };
}

function readme(lesson: Lesson, settings: LessonExportSettings, size: [number, number], board: string, talk: { id: string; title: string }[]) {
  const t = settings.talk, site = settings.format === 'site', withServer = talk.length > 0 && t.live && t.server;
  const talkPart = !talk.length ? '' : !t.live ? `
## Conversations

${talk.map(s => `- ${s.title} (\`${s.id}\`)`).join('\n')}

Live conversations are off in this export: it needs no backend. The learner picks the tasks' own lines and the
character says the answers written for them in the lesson (each task's \`answer\` in \`lesson/lesson.json\`).
` : `
## Live conversations

${talk.map(s => `- ${s.title} (\`${s.id}\`)`).join('\n')}

The page posts each line the learner writes to \`${t.endpoint}\`${relative(t.endpoint) ? ' (from the folder this README is in)' : ''}, as
\`{ "step": "<step id>", "history": [{ "who": "you" | "them", "text": "…" }], "input": "…" }\`, and expects
\`{ "reply": "…", "mood": "warm" | "neutral" | "cool", "correction": "…" | null, "better": "…" | null, "met": ["<task id>"], "done": false }\`
back (or \`{ "error": "…" }\` with a 4xx or 5xx status).

The characters' prompts are in \`server/talk.json\`, one per step: they never ship to the page.
${withServer ? `
\`server/\` answers it with Claude (\`${t.model}\`, effort \`${t.effort}\`) through the Anthropic SDK:

\`\`\`sh
cd server
npm install
${t.keyEnv}=sk-ant-… npm start
\`\`\`

${site ? `It serves this website too, at http://localhost:8080/.` : `It answers at http://localhost:8080${serverRoute(t.endpoint)}. Pages on other sites need their origin in ALLOW_ORIGIN.`}
Settings are in \`server/talk.json\`; the environment wins: \`PORT\`, \`TALK_ROUTE\`, \`TALK_MODEL\`, \`TALK_EFFORT\`, \`ALLOW_ORIGIN\`
(an origin, several separated by commas, or \`*\`) and the key (\`${t.keyEnv}\`). \`talk.mjs\` is the conversation alone, to call
from a serverless function: \`const answer = await talk(body)\`; its errors carry an HTTP \`status\`.
` : `
This export has no server for it: point \`${t.endpoint}\` at a backend that answers as above, with the prompts in \`server/talk.json\`.
`}`;
  const use = site ? `## Put it on a site

The folder is the whole thing: upload it to any static host (Netlify, Vercel, S3, GitHub Pages, your own server) and
open \`index.html\`. It needs to be served over http(s): a page opened from the disk cannot load its modules.

To try it here: \`npx serve .\` (or \`python3 -m http.server\`) and open the address it prints.

To show it inside another page, frame it:

\`\`\`html
<iframe src="https://example.com/${board}/index.html" style="width: 100%; aspect-ratio: ${size[0]} / ${size[1]}; border: 0" allow="autoplay; microphone; on-device-speech-recognition" title="${esc(lesson.title)}"></iframe>
\`\`\`
` : `## Use it in a site or app

Serve this folder with your site's static files (for example as \`public/lessons/${board}/\`), then:

\`\`\`html
<div id="lesson"></div>
<script type="module">
  import { mount } from '/lessons/${board}/index.js';
  const lesson = mount('#lesson', { fit: 'width', onEvent: e => console.log(e) });
</script>
\`\`\`

or, with the module loaded, the element itself:

\`\`\`html
<script type="module" src="/lessons/${board}/player.js"></script>
<lesson-player src="/lessons/${board}/lesson/lesson.json"></lesson-player>
\`\`\`

The module finds its lesson and files beside itself, so keep the folder whole and serve it as files (a bundler that
rewrites it into chunks breaks the paths). \`demo.html\` shows it on a page of its own. Types are in \`index.d.ts\`.
`;
  return `# ${lesson.title}

An interactive ${lesson.mode === 'explore' ? 'piece' : 'lesson'} made with the studio, exported ${new Date().toISOString().slice(0, 10)} as ${site ? 'a website' : 'a JavaScript library'}.
Its card is ${size[0]} × ${size[1]} px, scaled to the width the page gives it.

${use}
## What it sends

Each thing the learner does arrives as a \`lesson-event\` on the page (it bubbles): \`ready\`, \`step-started\`, \`input\`,
\`attempt\`, \`step-passed\`, \`completed\`, \`hint\`, \`hotspot\`, \`cta\`, \`view\`, \`reset\`. \`event.detail\` carries \`type\`,
\`lesson\`, \`step\`, \`at\` (ms since it opened) and what the event is about. Where the learner is stays in their browser
(localStorage), so they come back to the same step.
${talkPart}
## What is in it

| Path | What |
|---|---|
| ${site ? '`index.html` | The page' : '`index.js`, `index.d.ts` | The module: `mount()` and its types'} |
| \`player.js\` | The player (\`<lesson-player>\`), with three.js |
| \`assets/fonts/\` | Its type faces |
| \`lesson/lesson.json\` | The lesson: steps, controls, lines, theme |
| \`lesson/stage.js\` | The 3D stage: its look and parts |
| \`lesson/media/\` | Pictures, models, sound |
${talk.length && t.live ? '| `server/` | The live conversations\' prompts' + (withServer ? ' and the server that answers them' : '') + ' |\n' : ''}`;
}

/** Every file under a folder, as paths from it (POSIX separators), dot-files left out. */
async function walk(dir: string, base = ''): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(path.join(dir, base), { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await walk(dir, rel)); else if (e.isFile()) out.push(rel);
  }
  return out;
}

/**
 * Builds the export into its folder (exportDir), replacing what was there: what the studio plays of the lesson now,
 * shaped by `settings`. Answers what it wrote.
 */
export async function exportLesson(a: { doc: StoryboardDoc; file: LessonFile; lesson: Lesson; source: string; problems: string[]; settings: LessonExportSettings; dir?: string }): Promise<ExportSummary> {
  const { doc, file, lesson, settings } = a, board = doc.id, dir = a.dir ?? exportDir(board, settings.format), size = cardSize(lesson);
  const talk = talkSteps(file), notes = [...a.problems.map(p => `The lesson: ${p}`)];
  if (talk.length && !settings.talk.live) for (const s of file.steps) for (const g of s.talk?.goals ?? []) {
    if (!g.model) notes.push(`With live conversations off, “${s.title ?? s.id}”'s task “${g.text}” has no line to pick (its \`model\`): it cannot be done.`);
    else if (!g.answer) notes.push(`With live conversations off, “${s.title ?? s.id}”'s task “${g.text}” has no written answer (its \`answer\`): the character says “Of course.”`);
  }
  if (talk.length && settings.talk.live && !settings.talk.server && relative(settings.talk.endpoint)) notes.push(`The live conversations post to ${settings.talk.endpoint} in the export's folder, and there is no server in it: give the address of your backend, or put the server in.`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(path.join(dir, 'lesson'), { recursive: true });

  await writeFile(path.join(dir, 'player.js'), await playerBundle());
  await cp(path.join(ROOT, 'src/lesson/assets/fonts'), path.join(dir, 'assets/fonts'), { recursive: true });
  const media = path.join(SCENES_DIR, 'assets', board);
  if (existsSync(media)) await cp(media, path.join(dir, 'lesson/media'), { recursive: true, filter: src => !path.basename(src).startsWith('.') });
  await writeFile(path.join(dir, 'lesson/stage.js'), relocate(stageModule(board, a.source), board));
  await writeFile(path.join(dir, 'lesson/lesson.json'), JSON.stringify(shippedLesson(lesson, settings, talk.length > 0)));

  const files: Record<string, string> = settings.format === 'site' ? { 'index.html': siteHtml(lesson, settings, size) } : libraryFiles(lesson, settings, size, board);
  files['README.md'] = readme(lesson, settings, size, board, talk);
  for (const [rel, text] of Object.entries(files)) await writeFile(path.join(dir, rel), text);
  if (talk.length && settings.talk.live) {
    await mkdir(path.join(dir, 'server'), { recursive: true });
    await writeFile(path.join(dir, 'server/talk.json'), `${JSON.stringify(talkConfig(file, settings), null, 1)}\n`);
    if (settings.talk.server) {
      for (const f of ['server.mjs', 'talk.mjs']) await cp(path.join(ROOT, 'tools/lesson-export', f), path.join(dir, 'server', f));
      const pkg = { name: `${board}-talk`, private: true, type: 'module', scripts: { start: 'node server.mjs' }, engines: { node: '>=18' }, dependencies: { '@anthropic-ai/sdk': '^1.14.0', zod: '^4.6.5' } };
      await writeFile(path.join(dir, 'server/package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
    }
  }

  // what it wrote: the media folder as one line, the rest file by file, with what the code weighs gzipped
  const all = await walk(dir), info: ExportFileInfo[] = [];
  let mediaBytes = 0, mediaCount = 0, bytes = 0;
  for (const rel of all) {
    const n = (await stat(path.join(dir, rel))).size;
    bytes += n;
    if (rel.startsWith('lesson/media/')) { mediaBytes += n; mediaCount++; continue; }
    const code = /\.(js|mjs|json|html)$/.test(rel) ? gzipSync(await readFile(path.join(dir, rel))).length : undefined;
    info.push({ path: rel, bytes: n, ...(code !== undefined && { gzip: code }) });
  }
  if (mediaCount) info.push({ path: `lesson/media/ (${mediaCount} files)`, bytes: mediaBytes });
  info.sort((x, y) => y.bytes - x.bytes);
  const summary: ExportSummary = { format: settings.format, at: Date.now(), settings, size, files: info, bytes, talk, notes };
  await writeFile(path.join(dir, STAMP), JSON.stringify(summary));
  return summary;
}

/** The last export of each shape, as it was written (null when there is none). */
export async function lastExports(board: string): Promise<Partial<Record<ExportFormat, ExportSummary>>> {
  const out: Partial<Record<ExportFormat, ExportSummary>> = {};
  for (const f of EXPORT_FORMATS) {
    const s = await readFile(path.join(exportDir(board, f), STAMP), 'utf8').then(t => JSON.parse(t) as ExportSummary, () => null);
    if (s) out[f] = s;
  }
  return out;
}

/** A file of an export, to try it in the studio: its path inside the export's folder, or null when it is not one. */
export function exportFile(board: string, format: ExportFormat, rel: string): string | null {
  const dir = exportDir(board, format), file = path.resolve(dir, rel.replace(/^\/+/, '') || 'index.html');
  if (!file.startsWith(dir + path.sep) || path.basename(file) === STAMP || !existsSync(file)) return null;
  return file;
}
export const EXPORT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.md': 'text/markdown; charset=utf-8',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.bin': 'application/octet-stream', '.hdr': 'application/octet-stream', '.exr': 'application/octet-stream',
  '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ts': 'text/plain; charset=utf-8',
};

const STORED = /\.(png|jpe?g|webp|gif|avif|mp4|mov|webm|m4a|mp3|aac|ogg|opus|flac|zip|gz|glb|hdr|exr|woff2?)$/i;
/** Streams an export's folder as a zip into `out` (an HTTP response), under one folder named for it; ends it. */
export async function zipExport(board: string, format: ExportFormat, out: Writable) {
  const dir = exportDir(board, format), top = `${board}-${format === 'site' ? 'website' : 'library'}`;
  const files = (await walk(dir)).filter(f => f !== STAMP);
  let failed: Error | null = null, waiting = false;
  const zip = new Zip((err, chunk, final) => {
    if (err) { failed = err; return; }
    if (!out.write(chunk)) waiting = true;
    if (final) out.end();
  });
  const drain = async () => {
    if (waiting && !out.destroyed) { waiting = false; await Promise.race([once(out, 'drain'), once(out, 'close')]); }
    if (failed) throw failed;
    if (out.destroyed) throw new Error('The download was cancelled.');
  };
  for (const rel of files) {
    const entry = STORED.test(rel) ? new ZipPassThrough(`${top}/${rel}`) : new ZipDeflate(`${top}/${rel}`, { level: 6 });
    entry.mtime = new Date();
    zip.add(entry);
    for await (const chunk of createReadStream(path.join(dir, rel))) { entry.push(chunk as Buffer); await drain(); }
    entry.push(new Uint8Array(0), true);
    await drain();
  }
  zip.end();
  await drain();
}
