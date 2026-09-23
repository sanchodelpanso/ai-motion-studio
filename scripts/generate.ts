// Generate a 3D model scene from the command line, with Ollama, Claude Code or Codex CLI:
//   npm run generate -- "a windmill whose blades turn" [--model qwen3-coder:30b] [--name windmill] [--repairs 2] [--no-render]
//   npm run generate -- "a windmill whose blades turn" --engine claude [--model sonnet] [--effort medium]
//   npm run generate -- "a windmill whose blades turn" --engine codex [--model default] [--effort medium]
//   npm run generate -- "hops in and spins" --mesh <name from npm run mesh -- --list> [--size 2] [--yaw 0]
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { outline, compile } from '../src/engine/index.ts';
import { CLAUDE_EFFORTS, type ClaudeEffort } from '../src/generator/claude.ts';
import { CODEX_DEFAULT_MODEL, CODEX_EFFORTS, type CodexEffort } from '../src/generator/codex.ts';
import { OllamaClient, pickDefaultModel, type ChatClient } from '../src/generator/ollama.ts';
import { meshAsset, meshTask } from '../src/generator/mesh.ts';
import { generateScene, type GenerationTask } from '../src/generator/pipeline.ts';
import { commitScene } from '../tools/authoring.ts';
import { NodeClaudeClient, claudeStatus } from '../tools/claude-cli.ts';
import { NodeCodexClient, codexStatus } from '../tools/codex-cli.ts';
import { listMeshes } from '../tools/mesh-store.ts';
import { SCENES_DIR } from '../tools/scene-store.ts';
import { renderStoryboard, saveImage, shutdown } from '../tools/render-service.ts';
import { inspectGeneratedScene } from '../tools/generator-review.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const has = (f: string) => args.includes(f);
const prompt = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')).join(' ').trim();
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'model';

async function main() {
  if (!prompt) { console.log('Usage: npm run generate -- "<what to model and animate>" [--engine ollama|claude|codex] [--model name] [--effort low|medium|high|xhigh] [--name file] [--repairs n] [--reviews n] [--views] [--ctx 32768] [--no-render]\n       add --mesh <name> [--size 2] [--yaw 0] to animate a mesh from the library instead (npm run mesh -- --list)'); return 1; }
  const engine = flag('--engine') ?? 'ollama';
  let client: ChatClient, model: string, think: boolean | undefined, vision = false;
  if (engine === 'claude') {
    const status = await claudeStatus();
    if (!status.available) { console.error(status.error); return 1; }
    const effort = (flag('--effort') ?? 'medium') as ClaudeEffort;
    if (!CLAUDE_EFFORTS.includes(effort)) { console.error(`--effort must be one of ${CLAUDE_EFFORTS.join(', ')}`); return 1; }
    client = new NodeClaudeClient(effort);
    model = flag('--model') ?? 'sonnet';
    vision = true;
    console.log(`Engine: Claude Code ${status.version}, model ${model}, effort ${effort}`);
  } else if (engine === 'codex') {
    const status = await codexStatus();
    if (!status.available) { console.error(status.error); return 1; }
    const effort = (flag('--effort') ?? 'medium') as CodexEffort;
    if (!CODEX_EFFORTS.includes(effort)) { console.error(`--effort must be one of ${CODEX_EFFORTS.join(', ')}`); return 1; }
    client = new NodeCodexClient(effort);
    model = flag('--model') ?? CODEX_DEFAULT_MODEL;
    vision = true;
    console.log(`Engine: Codex CLI ${status.version}, model ${model}, effort ${effort}`);
  } else if (engine === 'ollama') {
    const ollama = new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
    const models = await ollama.models();
    model = flag('--model') ?? pickDefaultModel(models);
    if (!model) { console.error('No chat models found in Ollama. Pull one, e.g. `ollama pull qwen3-coder:30b`.'); return 1; }
    think = models.find(m => m.name === model)?.capabilities.includes('thinking') ? false : undefined;
    vision = !!models.find(m => m.name === model)?.capabilities.includes('vision');
    client = ollama;
    console.log(`Engine: Ollama, model ${model}`);
  } else { console.error('--engine must be "ollama", "claude" or "codex"'); return 1; }
  let task: GenerationTask | undefined;
  const meshName = flag('--mesh');
  if (meshName) {
    const file = (await listMeshes()).find(m => m.name === meshName || m.src === meshName || m.src === `models/${meshName}.glb`);
    if (!file) { console.error(`No mesh "${meshName}" in scenes/models/. See npm run mesh -- --list`); return 1; }
    const asset = meshAsset(file, Number(flag('--size') ?? 2), Number(flag('--yaw') ?? 0));
    const image = vision && file.image ? (await readFile(path.join(SCENES_DIR, file.image))).toString('base64') : null;
    console.log(`Mesh: ${file.src} as "${asset.id}", size [${asset.size.join(', ')}]${image ? ', with its picture' : ''}`);
    task = meshTask({ asset, prompt, image });
  }
  const result = await generateScene({
    client, model, prompt, think, task,
    repairs: Number(flag('--repairs') ?? 2),
    reviews: Number(flag('--reviews') ?? 2),
    numCtx: engine === 'ollama' ? Number(flag('--ctx') ?? 32768) : undefined,
    review: doc => inspectGeneratedScene(doc, { vision, views: has('--views') }),
    onProgress: p => {
      if (p.type === 'attempt') process.stdout.write(p.mode === 'review' ? '\nQuality review ' : p.repair ? '\nRepair attempt ' : 'Attempt ');
      if (p.type === 'status' && p.status === 'thinking') process.stdout.write('(thinking) ');
      if (p.type === 'token' && p.count % 100 === 0) process.stdout.write('.');
      if (p.type === 'attempt-done') {
        const a = p.attempt;
        console.log(` ${a.stats?.evalCount ?? 0} tokens in ${a.stats?.totalSeconds.toFixed(1)}s${a.stats?.cost ? `, $${a.stats.cost.toFixed(4)}` : ''}${a.ok ? ' ✓' : ''}`);
        if (a.fixes.length) console.log(`  normalized: ${a.fixes.join('; ')}`);
        for (const e of a.errors) console.log(`  error ${e.path}: ${e.message}`);
        for (const q of a.problems) console.log(`  problem: ${q}`);
      }
    },
  });
  if (!result.doc) { console.error('\nNo usable scene. Try rephrasing, or another model.'); return 1; }
  if (result.salvaged.length) console.log(`Salvaged by removing: ${result.salvaged.join(', ')}`);
  const name = flag('--name') ?? slug(result.doc.title);
  const saved = await commitScene(name, result.doc);
  if (!saved.ok) { console.error(saved.text); return 1; }
  console.log(`\nSaved scenes/${name}.json\n${outline(compile(result.doc))}`);
  if (!args.includes('--no-render')) console.log(await saveImage(name, 'storyboard.jpg', await renderStoryboard(result.doc, { count: 6 })));
  return 0;
}

main().then(async code => { await shutdown(); process.exit(code); }, async e => { console.error(e.message); await shutdown(); process.exit(1); });
