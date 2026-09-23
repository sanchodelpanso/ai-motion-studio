// Build a 3D model in Blender from the terminal. The chosen engine drives the Blender MCP tools: it writes
// Python, looks at renders of what it built, fixes it, and exports a GLB into scenes/models/.
//   npm run model -- "a treasure chest whose lid opens" --engine claude --model sonnet
//   npm run model -- "a windmill with turning blades" --model qwen3-coder:30b-a3b-q8_0
// Then animate it: npm run generate -- "hops in and opens its lid" --mesh <name>
import { runBlenderBuild, type BuildEngine } from '../tools/blender-agent.ts';
import { blenderStatus, liveBlenderStatus } from '../tools/blender.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const ENGINES: BuildEngine[] = ['ollama', 'claude', 'codex'];

async function main() {
  const prompt = positional.join(' ').trim();
  if (!prompt) {
    console.log('Usage: npm run model -- "<what to build>" [--engine ollama|claude|codex] [--model <name>] [--effort low|medium|high] [--live] [--steps n] [--ctx n] [--vision]\n       --live drives a Blender you have open through the community blender-mcp addon, instead of a headless one.');
    return 1;
  }
  const engine = (flag('--engine') ?? 'claude') as BuildEngine;
  if (!ENGINES.includes(engine)) { console.error(`--engine must be one of ${ENGINES.join(', ')}`); return 1; }
  const model = flag('--model') ?? (engine === 'claude' ? 'sonnet' : engine === 'codex' ? 'default' : 'qwen3-coder:30b');

  const live = args.includes('--live');
  const status = live ? await liveBlenderStatus() : await blenderStatus();
  if (!status.ready) {
    for (const p of status.problems) console.error(`✗ ${p.message}${p.fix ? `\n  ${p.fix}` : ''}${p.link ? `\n  ${p.link}` : ''}`);
    return 1;
  }

  const started = Date.now();
  const elapsed = () => `${Math.round((Date.now() - started) / 1000)}s`;
  console.log(`${live ? 'Your open Blender' : `Blender ${status.version} (headless)`}. ${engine}/${model} is building "${prompt}"…\n`);

  const result = await runBlenderBuild({
    engine, model, prompt, transport: live ? 'live' : 'headless',
    ...(flag('--effort') && { effort: flag('--effort')! }),
    ...(flag('--steps') && { maxSteps: Number(flag('--steps')) }),
    ...(flag('--ctx') && { numCtx: Number(flag('--ctx')) }),
    vision: args.includes('--vision'),
    onEvent: e => {
      if (e.type === 'tool') console.log(`  [${elapsed()}] → ${e.name}`);
      if (e.type === 'result') console.log(`           ${e.ok ? '✓' : '✗'} ${e.summary}${e.images ? ` (${e.images} view(s))` : ''}${e.ok ? '' : `\n             ${e.detail.split('\n').slice(0, 4).join('\n             ')}`}`);
      if (e.type === 'retry') console.log(`           … retry ${e.attempt}: ${e.message}`);
    },
  });

  console.log(`\n${result.text}\n`);
  if (!result.mesh) {
    console.error(`No model was exported after ${result.calls.length} tool call(s). Try a simpler object, more steps, or another engine.`);
    return 1;
  }
  const m = result.mesh;
  console.log([
    `Built ${m.src}  "${m.label}"`,
    `  size [${m.size.join(', ')}]  ${m.triangles} triangles  ${(m.bytes / 1e6).toFixed(1)} MB  in ${Math.round(result.seconds)}s${result.cost ? `  $${result.cost.toFixed(2)}` : ''}`,
    m.clips.length
      ? `  clips: ${m.clips.map(c => `"${c.name}" (${c.duration}s)`).join(', ')}`
      : '  no baked animation: it will be animated as one rigid piece',
    '',
    `Animate it: npm run generate -- "comes in and shows what it does" --mesh ${m.name}`,
  ].join('\n'));
  return 0;
}

main().then(code => process.exit(code), e => { console.error(`✗ ${(e as Error).message}`); process.exit(1); });
