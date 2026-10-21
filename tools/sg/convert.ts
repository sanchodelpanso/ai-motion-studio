// Rewrites a look's scenes from raw canvas code into scene graphs with Claude (docs/scene-graph.md). Claude is given
// the format (src/sg/types.ts), how it behaves, the look's theme as rewritten so far, the shared kit, the look's own
// helpers, a scene rewritten by hand beside its original as a worked example, and the scene's code; it answers with
// the scene as a tree and any prefabs or materials the theme lacks. The tree is evaluated at many times (problems go
// back for repair), then one visual round shows it beside the original; the bar is the same style, motion and
// quality by eye, not equal pixels. A rerun never overwrites: a new version sits beside the old.
// Kept cheap: the theme goes as a card (each prefab's note and params, not its parts); scenes are written compact
// (bare keys, notes on the top entities only); a repair or the visual round answers with a patch of the entities
// that change, or MATCHES, never the scene again.
//   npx tsx tools/sg/convert.ts <library-look> <version> [app…] [--rounds 3] [--model …] [--effort …] [--no-visual]
//   … <app> --note "…": revise that scene's latest rewrite for a reviewer's note (a new version beside it)
// Writes library/sg/looks/<look>-<version>/scenes/<app>.json (theme.json gains new prefabs and materials);
// renders/sg/<look>-<version>/<app>.jpg (the sheet) and <app>.written.json (every round and its cost).
import { existsSync } from 'node:fs';
import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ChatMessage } from '../../src/agents/ollama.ts';
import { showcaseDoc, type LibraryLook } from '../../src/looks/library.ts';
import { evaluate } from '../../src/sg/evaluate.ts';
import type { Kit, SceneDoc, Theme } from '../../src/sg/types.ts';
import { animaticSource, transitionOf } from '../../src/storyboard/animatic.ts';
import { API_LOG } from '../api-process.ts';
import { NodeClaudeClient, probeLimits } from '../claude-cli.ts';
import { enableDetachedMonitor } from '../dev-monitor.ts';
import { ROOT } from '../paths.ts';
import { closeFrames, diff, renderOriginal, renderRewrite, sheet } from './frames.ts';
import { card, compact, formatGuide, lean, patched, take, withAdditions } from './format.ts';

const args = process.argv.slice(2), opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const plain = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const [lookId, version, ...only] = plain;
if (!lookId || !version) { console.log('Usage: convert.ts <library-look> <version> [app…] [--rounds 3] [--model …] [--effort …]'); process.exit(1); }
const VISUAL = !args.includes('--no-visual'), NOTE = opt('note')?.trim(), ROUNDS = Number(opt('rounds') ?? 3), MODEL = opt('model') ?? 'claude-opus-5-5', EFFORT = (opt('effort') ?? 'high') as 'low' | 'medium' | 'high' | 'xhigh' | 'max';
if (args.includes('--note') && !NOTE) throw new Error('--note needs the note.');
const LIB = path.join(ROOT, 'library'), themeId = `${lookId}-${version}`, DIR = path.join(LIB, 'sg', 'looks', themeId), OUT = path.join(ROOT, 'renders', 'sg', themeId);
const log = (text: string) => { console.log(text); return appendFile(API_LOG, `${new Date().toLocaleTimeString()} [sg] ${text}\n`).catch(() => undefined); };
// It runs outside the API process: its model calls are mirrored for the Dev page, which finds them by the look's id.
enableDetachedMonitor({ source: `Scene graph rewrite · ${themeId} · scenes` });

const look = JSON.parse(await readFile(path.join(LIB, 'looks', `${lookId}.json`), 'utf8')) as LibraryLook;
const lv = look.versions.find(v => v.id === version);
if (!lv?.sketch?.style) throw new Error(`${lookId} ${version} has no sketch.`);
const themeFile = path.join(DIR, 'theme.json');
if (!existsSync(themeFile)) throw new Error(`${themeId} has no theme yet (library/sg/looks/${themeId}/theme.json).`);
let theme = JSON.parse(await readFile(themeFile, 'utf8')) as Theme;
const kit = JSON.parse(await readFile(path.join(LIB, 'sg', 'kit.json'), 'utf8')) as Kit;
const typesSrc = await readFile(path.join(ROOT, 'src', 'sg', 'types.ts'), 'utf8');
const show = showcaseDoc(look, lv);

// The worked example: the scene rewritten by hand, beside its original.
const EXAMPLE = { look: 'white-blue-isomentrics', version: 'v1', app: 'shards-split-apart' };
const exLook = JSON.parse(await readFile(path.join(LIB, 'looks', `${EXAMPLE.look}.json`), 'utf8')) as LibraryLook;
const exCode = exLook.versions.find(v => v.id === EXAMPLE.version)!.sketch!.scenes[EXAMPLE.app];
const exDoc = JSON.parse(await readFile(path.join(LIB, 'sg', 'looks', `${EXAMPLE.look}-${EXAMPLE.version}`, 'scenes', `${EXAMPLE.app}.json`), 'utf8'));



/** The latest saved rewrite of a scene: its first version, or the newest one beside it. */
async function latest(app: string): Promise<SceneDoc | null> {
  const files = existsSync(path.join(DIR, 'scenes')) ? (await readdir(path.join(DIR, 'scenes'))).filter(f => f === `${app}.json` || f.startsWith(`${app}@`)).sort() : [];
  const pick = files.filter(f => f.includes('@')).pop() ?? files[0];
  return pick ? JSON.parse(await readFile(path.join(DIR, 'scenes', pick), 'utf8')) as SceneDoc : null;
}
const written = new Set(existsSync(path.join(DIR, 'scenes')) ? (await readdir(path.join(DIR, 'scenes'))).map(f => f.replace(/(@\d+)?\.json$/, '')) : []);
const apps = (only.length ? only : Object.keys(lv.sketch.scenes).filter(a => !written.has(a))).filter(a => lv.sketch!.scenes[a]);
if (!apps.length) { console.log(`${themeId}: nothing to rewrite (every scene has a rewrite; name one to write a new version).`); process.exit(0); }

const SYSTEM = `You rewrite one scene of a look library from raw canvas code into a scene graph: data a renderer draws, which people and models read and edit. The rewrite must look and move like the original: the same things, layout, colours, materials, shadows, type, timing and motion character. It is judged by eye, not pixel by pixel; but nothing may be missing, added, misplaced or mistimed.

# The format: its types are the contract
\`\`\`ts
${typesSrc}
\`\`\`

# How it behaves
- Time: everything is a function of the scene time t in seconds; evaluating is pure.
- Projection: the theme's camera. In 'iso', world [x, y, z] lands on the frame at ((x − y)·0.866, (x + y)·0.5 − z), the same as the original helpers' isoP(x, y, sc, u, v, z) around a ground point. Place a world entity with \`ground: [px, py]\` (the frame pixel of its ground point, as the original passed to its helpers) and \`at: [0,${formatGuide(typesSrc)}els, leaders, packets, glows, flashes), at its times.
- If the scene draws the same composite thing more than once, make it a prefab.

# Reply
Write data compact, as the example is: no spaces or line breaks, keys bare (at:, not "at":), text in double quotes.
A \`\`\`json additions block: {prefabs:{…},materials:{…}} with only new ones; leave the block out when there are none. Then a \`\`\`json scene block: the whole SceneDoc. Then one short paragraph: anything the format could not say.
When asked to repair, or shown the rewrite beside the original, do not send the scene again. Send a \`\`\`json patch block: {set:[entity,…],add:[{under:"id",entity:{…}},…],remove:["id",…]}. Each entity in set replaces, whole, the entity with the same id; add puts a new entity last under the entity with that id ("scene" is the root); remove takes entities out. Send an additions block with it only for new prefabs or materials. When nothing needs to change, reply with the one word MATCHES.`;

const kitCard = card(kit.prefabs);
// What every scene of the look shares goes with the system prompt: the CLI caches that, so each turn of each scene
// reads it at a tenth of the price. Only a new prefab or material (the theme's card grows) makes it be read anew.
const lookContext = () => `# The look: ${look.name} ${version}

## Its theme, as rewritten so far (prefabs as a card: what each is and takes, not its parts)
\`\`\`json
${compact({ ...theme, prefabs: undefined })}
\`\`\`
${card(theme.prefabs)}

## The shared kit's prefabs
${kitCard}

## The look's style: its palette and helpers, as the original scenes call them
\`\`\`js
${lv.sketch!.style}
\`\`\`

## A worked example: "${EXAMPLE.app}" (${EXAMPLE.look} ${EXAMPLE.version}), its original code and its rewrite
\`\`\`js
${exCode}
\`\`\`
\`\`\`json
${compact({ ...exDoc, root: lean(exDoc.root) })}
\`\`\``;
const userFor = (app: string, d: number, tr: string) => `# Rewrite this scene: "${app}", ${d.toFixed(2)} s long, transition "${tr}"
\`\`\`js
${lv.sketch!.scenes[app]}
\`\`\`
Its SceneDoc: id "${app}", look "${themeId}", duration ${d.toFixed(2)}, transition "${tr}".`;

const claude = new NodeClaudeClient(EFFORT);

/** Everything wrong with a rewrite, evaluated at many times and drawn once in the browser, one line each. */
async function problemsOf(doc: SceneDoc, th: Theme, d: number): Promise<string[]> {
  const out = new Set<string>();
  if (doc.sg !== 1 || !doc.root || !Array.isArray(doc.root.children)) return ['The scene must be {"sg": 1, …, "root": {"children": [...]}}.'];
  for (let k = 0; k <= 24; k++) {
    const t = (d * k) / 24;
    try { for (const w of evaluate(doc, th, t, kit).warnings) out.add(w); }
    catch (e) { out.add(`at ${t.toFixed(2)} s: ${(e as Error).message}`); }
  }
  const r = await renderRewrite(doc, th, kit, [0.5, d * 0.5, d * 0.95], 320).catch(e => ({ frames: [], warnings: [], errors: [(e as Error).message] }));
  r.errors.forEach(e => out.add(`drawing ${e}`));
  return [...out].slice(0, 30);
}

await mkdir(OUT, { recursive: true }); await mkdir(path.join(DIR, 'scenes'), { recursive: true });
for (const app of apps) {
  const sc = show.scenes.find(s => s.id === app)!, d = sc.end - sc.start, tr = transitionOf(sc);
  const source = animaticSource(lv.sketch.style, lv.sketch.scenes[app], tr).source;
  const times = [0.12, 0.3, 0.45, 0.6, 0.78, 0.95].map(k => Math.round(d * k * 100) / 100);
  const rounds: { kind: string; at: string; cost: number; seconds: number; read: number; cached: number; wrote: number; reply: number; problems: string[] }[] = [];
  const replies: string[] = [];
  const prev = NOTE ? await latest(app) : null;
  if (NOTE && !prev) throw new Error(`${app} has no rewrite to revise.`);
  const ask = prev ? `${userFor(app, d, tr)}\n\n# Its current rewrite\n\`\`\`json\n${compact(prev)}\n\`\`\`\n\nA reviewer compared it with the original and asks for this:\n${NOTE}\n\nRevise the rewrite for the note with a patch; keep everything the note does not touch.` : userFor(app, d, tr);
  const messages: ChatMessage[] = [{ role: 'system', content: `${SYSTEM}\n\n${lookContext()}` }, { role: 'user', content: ask }];
  let best: { doc: SceneDoc; theme: Theme; problems: string[]; note: string } | null = null;
  // The scene as it stands (what a patch changes) and the theme with every addition so far.
  let current: SceneDoc | null = prev, grown = theme;
  const turn = async (kind: string) => {
    let streamed = '';
    const t0 = Date.now(), r = await claude.chat({ model: MODEL, messages, onToken: (_t, all) => { streamed = all; } });
    // Everything the model wrote: the CLI's result holds only its last stretch of text when it thought in between.
    const content = streamed.length > r.content.length ? streamed : r.content;
    messages.push({ role: 'assistant', content });
    replies.push(`## ${kind} (${new Date(t0).toISOString()}; result ${r.content.length} chars, streamed ${streamed.length})\n\n${content}\n`);
    const reply = take(content), merged = withAdditions(grown, reply.additions);
    let problems = [...reply.problems, ...merged.problems], doc = reply.doc;
    if (!doc && reply.patch && current) { const p = patched(current, reply.patch); doc = p.doc; problems = [...problems, ...p.problems]; }
    else if (!doc && reply.patch) problems.push('There is no scene yet to patch: send the scene block whole.');
    if (reply.matches && best) problems = best.problems;
    if (doc) {
      doc = { ...doc, sg: 1, id: app, look: themeId, duration: d, transition: tr };
      problems = [...problems, ...(await problemsOf(doc, merged.theme, d))];
      current = doc; grown = merged.theme;
      if (!best || problems.length <= best.problems.length) best = { doc, theme: merged.theme, problems, note: reply.note || best?.note || '' };
    }
    rounds.push({ kind, at: new Date(t0).toISOString(), cost: r.cost ?? 0, seconds: r.totalSeconds, read: r.inputTokens ?? 0, cached: r.cachedTokens ?? 0, wrote: r.evalCount, reply: content.length, problems });
    await log(`${themeId}/${app}: ${kind}: ${problems.length} problems ($${(r.cost ?? 0).toFixed(2)}, ${Math.round(r.totalSeconds)} s; read ${r.inputTokens ?? '?'} tokens, wrote ${r.evalCount}, reply ${content.length} chars${reply.matches ? ', matches' : reply.patch ? ', a patch' : ''})`);
    return problems;
  };
  const before = await probeLimits();
  try {
    await log(`${themeId}/${app}: rewriting with ${MODEL} (${EFFORT}), ${d.toFixed(1)} s.`);
    let problems = await turn('write');
    for (let k = 0; k < ROUNDS && problems.length; k++) {
      messages.push({ role: 'user', content: `Evaluated at 25 times and drawn, the rewrite has these problems. Repair them with a patch${current ? '' : ' (there is no scene yet: send the scene block whole)'}:\n${problems.map(p => `- ${p}`).join('\n')}` });
      problems = await turn('repair');
    }
    if (best && VISUAL) {
      // The visual round: original and rewrite side by side at six moments.
      const b = best as { doc: SceneDoc; theme: Theme };
      const [orig, rw] = await Promise.all([renderOriginal(source, d, times), renderRewrite(b.doc, b.theme, kit, times)]);
      const shot = await sheet(times.map((t, i) => ({ label: `${t.toFixed(2)} s`, frames: [orig[i], rw.frames[i]] })), ['original (raw canvas code)', 'rewrite (scene graph)']);
      // A rough guide to where they part most: the mean difference per moment.
      const gaps = await Promise.all(times.map((_, i) => diff(orig[i], rw.frames[i])));
      const worst = gaps.map((g, i) => ({ g, t: times[i] })).sort((a, b) => b.g - a.g);
      messages.push({ role: 'user', content: `Here are the original (left) and your rewrite (right) at six moments. Judge style and motion, not pixels: anything missing, extra, misplaced, mis-sized, mistimed, in the wrong colour, material or type? Look hardest where they part most: the mean difference per moment (0–255, a rough guide) is ${times.map((t, i) => `${t.toFixed(2)} s ${gaps[i].toFixed(1)}`).join(' · ')}; largest at ${worst[0].t.toFixed(2)} s. Fix what differs with a patch. If they match, reply MATCHES.`, images: [shot] });
      problems = await turn('visual');
      for (let k = 0; k < 2 && problems.length; k++) {
        messages.push({ role: 'user', content: `Checked again, these problems. Repair them with a patch:\n${problems.map(p => `- ${p}`).join('\n')}` });
        problems = await turn('repair');
      }
    }
    const done = best as { doc: SceneDoc; theme: Theme; problems: string[]; note: string } | null;
    const cost = rounds.reduce((a, r) => a + r.cost, 0);
    // One name for this run's scene, sheet and record: the scene, or a new version beside it.
    const stem = written.has(app) || NOTE ? `${app}@${Date.now()}` : app;
    if (done) {
      const file = path.join(DIR, 'scenes', `${stem}.json`);
      await writeFile(file, JSON.stringify(done.doc, null, 1) + '\n');
      theme = done.theme;
      await writeFile(themeFile, JSON.stringify(theme, null, 2) + '\n');
      const [orig, rw] = await Promise.all([renderOriginal(source, d, times), renderRewrite(done.doc, done.theme, kit, times)]);
      await writeFile(path.join(OUT, `${stem}.jpg`), Buffer.from(await sheet(times.map((t, i) => ({ label: `${t.toFixed(2)} s`, frames: [orig[i], rw.frames[i]] })), ['original (raw canvas code)', 'rewrite (scene graph)']), 'base64'));
    }
    // What it took of the subscription: the 5-hour session and the 7-day week, in percent (anything else running on
    // the same account at the time counts too).
    const after = await probeLimits(), usage = before && after ? { session: Math.round((after.session - before.session) * 1000) / 10, week: Math.round((after.week - before.week) * 1000) / 10, after: { session: after.session, week: after.week } } : null;
    await writeFile(path.join(OUT, `${stem}.replies.md`), replies.join('\n'));
    await writeFile(path.join(OUT, `${stem}.written.json`), JSON.stringify({ app, model: MODEL, effort: EFFORT, cost, scene: done ? { tokens: Math.round(compact(done.doc).length / 3.6), canvas: Math.round(lv.sketch!.scenes[app].length / 3.6) } : null, ...(usage && { usage }), rounds, problems: done?.problems ?? ['no scene'], note: done?.note ?? '', ...(NOTE && { reviewerNote: NOTE }) }, null, 2) + '\n');
    await log(`${themeId}/${app}: done, ${done?.problems.length ?? '—'} problems left, $${cost.toFixed(2)}${usage ? `, ${usage.session}% of the session, ${usage.week}% of the week` : ''}, ${rounds.length} rounds.`);
  } catch (e) {
    await writeFile(path.join(OUT, `${app}.written.json`), JSON.stringify({ app, model: MODEL, effort: EFFORT, rounds, error: (e as Error).message }, null, 2) + '\n');
    await log(`${themeId}/${app}: stopped: ${(e as Error).message}`);
    process.exitCode = 1;
    if (/session limit|usage limit|rate limit/i.test((e as Error).message)) break;
  }
}
await closeFrames();
// A CLI child's pipes can outlive its answer: leave now rather than wait for them.
process.exit(process.exitCode ?? 0);
