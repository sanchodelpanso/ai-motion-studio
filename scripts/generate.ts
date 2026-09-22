// Generate a 3D model scene from the command line, with a local Ollama model or the Claude Code CLI:
//   npm run generate -- "a windmill whose blades turn" [--model qwen3-coder:30b] [--name windmill] [--repairs 2] [--no-render]
//   npm run generate -- "a windmill whose blades turn" --engine claude [--model sonnet] [--effort medium]
import { outline, compile } from '../src/engine/index.ts';
import { CLAUDE_EFFORTS, type ClaudeEffort } from '../src/generator/claude.ts';
import { OllamaClient, pickDefaultModel, type ChatClient } from '../src/generator/ollama.ts';
import { generateScene } from '../src/generator/pipeline.ts';
import { commitScene } from '../tools/authoring.ts';
import { NodeClaudeClient, claudeStatus } from '../tools/claude-cli.ts';
import { renderStoryboard, saveImage, shutdown } from '../tools/render-service.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const prompt = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')).join(' ').trim();
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'model';

async function main() {
  if (!prompt) { console.log('Usage: npm run generate -- "<what to model and animate>" [--engine ollama|claude] [--model name] [--effort low|medium|high] [--name file] [--repairs n] [--no-render]'); return 1; }
  const engine = flag('--engine') ?? 'ollama';
  let client: ChatClient, model: string, think: boolean | undefined;
  if (engine === 'claude') {
    const status = await claudeStatus();
    if (!status.available) { console.error(status.error); return 1; }
    const effort = (flag('--effort') ?? 'medium') as ClaudeEffort;
    if (!CLAUDE_EFFORTS.includes(effort)) { console.error(`--effort must be one of ${CLAUDE_EFFORTS.join(', ')}`); return 1; }
    client = new NodeClaudeClient(effort);
    model = flag('--model') ?? 'sonnet';
    console.log(`Engine: Claude Code ${status.version}, model ${model}, effort ${effort}`);
  } else if (engine === 'ollama') {
    const ollama = new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
    const models = await ollama.models();
    model = flag('--model') ?? pickDefaultModel(models);
    if (!model) { console.error('No chat models found in Ollama. Pull one, e.g. `ollama pull qwen3-coder:30b`.'); return 1; }
    think = models.find(m => m.name === model)?.capabilities.includes('thinking') ? false : undefined;
    client = ollama;
    console.log(`Engine: Ollama, model ${model}`);
  } else { console.error('--engine must be "ollama" or "claude"'); return 1; }
  const result = await generateScene({
    client, model, prompt, think,
    repairs: Number(flag('--repairs') ?? 2),
    onProgress: p => {
      if (p.type === 'attempt') process.stdout.write(p.repair ? '\nRepair attempt ' : 'Attempt ');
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
