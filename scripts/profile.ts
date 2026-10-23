// Profile an agent run from its trace (renders/agent-runs/<run>), or make a short test run and profile it.
//
//   npm run profile                       the newest run
//   npm run profile -- <run>              a run by folder name (or part of it)
//   npm run profile -- test <look> [--version v1] [--apps 2] [--engine claude] [--model opus] [--effort medium] [--skip-setup [--layers <src dir>]]
//
// A test run builds the first few applications of a look's version into a scratch folder (renders/profile-tests),
// never touching the look: setup (unless --skip-setup, which starts from the version's own layers) and one shot
// session, with the 2D animatic frames drawn by the app itself in a headless browser, as the page does.
import { existsSync } from 'node:fs';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { findRun, readRun, report } from '../tools/agent-profile.ts';
import { ROOT } from '../tools/paths.ts';

async function profileRun(run: string) {
  const sessions = await readRun(run);
  const text = report(run, sessions);
  await writeFile(path.join(run, 'report.md'), `${text}\n`);
  console.log(text);
  console.log(`\n(${path.relative(ROOT, path.join(run, 'report.md'))})`);
}

// ---- a short test run ----

async function animaticFrames(lookId: string, version: string, apps: number): Promise<Record<string, { at: number; image: Buffer }[]>> {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:5174/looks.html', { waitUntil: 'networkidle' });
    const frames = await page.evaluate(async ({ lookId, version, apps }) => {
      await document.fonts.ready;
      const { showcaseDoc } = await import('/src/looks/library.ts' as string);
      const { blockingFrames } = await import('/src/storyboard/sketches/index.ts' as string);
      const { MAX_SEQUENCE_FRAMES } = await import('/src/storyboard/api.ts' as string);
      const look = await (await fetch(`/api/library/looks/${lookId}`)).json();
      const v0 = look.versions.find((x: { id: string }) => x.id === version);
      const v = { ...v0, applications: v0.applications.slice(0, apps) };
      const doc = showcaseDoc(look, v);
      // As the page's own build does (Showcase3D): each drawn application at its beats.
      return Object.fromEntries(doc.scenes.flatMap((s: any, i: number) => {
        if (!v.sketch?.scenes[s.id]) return [];
        const d = s.end - s.start;
        const at = (s.beats?.length ? s.beats.map(([t]: [number]) => Math.min(0.97, (t + 0.6) / d)) : [0.25, 0.6, 0.9]).slice(0, MAX_SEQUENCE_FRAMES);
        return [[s.id, { at, frames: blockingFrames(doc, i, at, 768, 'image/jpeg', false) }]];
      }));
    }, { lookId, version, apps });
    return Object.fromEntries(Object.entries(frames as Record<string, { at: number[]; frames: string[] }>).map(([id, f]) =>
      [id, f.frames.map((d, i) => ({ at: f.at[i], image: Buffer.from(d.replace(/^data:image\/\w+;base64,/, ''), 'base64') }))]));
  } finally {
    await browser.close();
  }
}

async function testRun(args: string[]) {
  const flag = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
  const lookId = args[0]?.startsWith('--') ? undefined : args[0];
  if (!lookId) throw new Error('Name a look: npm run profile -- test <look>');
  const { readLibraryLook, versionOf, showcaseSource } = await import('../tools/look-library-store.ts');
  const { showcaseDoc } = await import('../src/looks/library.ts');
  const { BLENDER_FPS, sequenceFrames, sequenceShots, shotCues, pad2 } = await import('../src/storyboard/types.ts');
  const { runSourceSessions } = await import('../tools/blender-shot-agent.ts');
  const { SHOWCASE_ABOUT } = await import('../tools/look-library-3d.ts');
  const look = await readLibraryLook(lookId);
  const v0 = versionOf(look, flag('version', look.current ?? look.versions.find(v => v.sketch)?.id ?? look.versions[0].id));
  const apps = Math.max(1, Math.min(v0.applications.length, Number(flag('apps', '2'))));
  const { CODEX_DEFAULT_MODEL } = await import('../src/agents/codex.ts');
  const engine = flag('engine', 'claude'), model = flag('model', engine === 'claude' ? 'opus' : CODEX_DEFAULT_MODEL), effort = flag('effort', 'medium');
  const skipSetup = args.includes('--skip-setup');
  const v = { ...v0, applications: v0.applications.slice(0, apps) };
  const doc = showcaseDoc(look, v);

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const dir = path.join(ROOT, 'renders', 'profile-tests', `${stamp}-${look.id}-${v.id}`), src = path.join(dir, 'src');
  await mkdir(src, { recursive: true });
  if (skipSetup) {
    const from = flag('layers', showcaseSource(look.id, v.id));
    for (const f of ['surface.py', 'form.py', 'motion.py', 'lib.py', 'world.py']) if (existsSync(path.join(from, f))) await copyFile(path.join(from, f), path.join(src, f));
  }
  console.log(`Test run: ${look.name} ${v.id}, ${apps} application${apps === 1 ? '' : 's'}, ${engine} ${model} (${effort})${skipSetup ? ', from its built layers' : ''}.\nDrawing the animatic in a headless browser…`);
  const blocking = v.sketch ? await animaticFrames(look.id, v.id, apps) : {};
  console.log(`${Object.values(blocking).reduce((n, f) => n + f.length, 0)} animatic frames.`);

  const shots = sequenceShots(doc);
  const setup = {
    path: path.join(dir, 'showcase.blend'), name: `test-${look.id}-${v.id}`, fps: BLENDER_FPS, frames: sequenceFrames(doc), width: 1920, height: 1080, src,
    family: v.spec?.family ?? 'realistic', shots: shots.map((s, i) => ({ ...s, cues: shotCues(doc.scenes[i], s.start) })),
  };
  const indices = v.applications.map((_, i) => i);
  const plan = [
    ...(skipSetup ? [] : [{ kind: 'setup' as const, title: 'The look and the stations' }]),
    { kind: 'shot' as const, indices, title: `Applications ${indices.map(i => pad2(i + 1)).join(', ')} of ${apps}` },
  ];
  const started = Date.now();
  const show = (e: { type: string; [k: string]: any }) => {
    const at = `${String(Math.round((Date.now() - started) / 1000)).padStart(4)}s`;
    if (e.type === 'text') console.log(`${at}  ${e.text.replace(/\s+/g, ' ').slice(0, 220)}`);
    if (e.type === 'tool') console.log(`${at}  → ${e.name} ${JSON.stringify(e.arguments, (key, val) => typeof val === 'string' && val.length > 60 ? `<${val.length} chars>` : val).slice(0, 160)}`);
    if (e.type === 'result') console.log(`${at}  ${e.ok ? '←' : '✗'} ${e.name}${e.images ? ` [${e.images} pictures]` : ''} ${e.summary.slice(0, 140)}`);
  };
  try {
    await runSourceSessions({ doc, engine: engine as 'claude' | 'codex' | 'ollama', model, effort, direction: '', notes: [], blocking, fresh: !skipSetup, onEvent: show },
      { src, setup, about: SHOWCASE_ABOUT, inLook: !!v.sketch }, plan);
  } catch (e) {
    console.log(`\nThe run stopped: ${(e as Error).message}`);
  }
  console.log(`\nProject: ${path.relative(ROOT, dir)}\n`);
  await profileRun(await findRun(`test-${look.id}-${v.id}`));
}

const [first, ...rest] = process.argv.slice(2);
(first === 'test' ? testRun(rest) : findRun(first).then(profileRun)).catch(e => { console.error((e as Error).message); process.exit(1); });
