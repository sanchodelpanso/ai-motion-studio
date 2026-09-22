// Let a local model author scenes through this project's MCP server (the loop Claude Code runs):
//   npm run author -- "Animate why a stack is last-in, first-out, using plates"
//   npm run author -- "..." --model glm-4.7-flash --steps 14 [--vision] [--temperature 0.3]
// Any Ollama model with tool support works; GLM-4.7-Flash and Qwen3-Coder are good local choices.
import { OllamaClient } from '../src/generator/ollama.ts';
import { runAuthoringAgent } from '../tools/mcp-agent.ts';
import { shutdown } from '../tools/render-service.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const prompt = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')).join(' ').trim();
const short = (v: unknown) => { const s = JSON.stringify(v) ?? ''; return s.length > 90 ? `${s.slice(0, 90)}…` : s; };

async function main() {
  if (!prompt) {
    console.log('Usage: npm run author -- "<what to animate>" [--model glm-4.7-flash] [--steps 14] [--vision] [--temperature 0.3] [--ctx 32768]');
    return 1;
  }
  const ollama = new OllamaClient(process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434');
  const installed = await ollama.models().catch(() => { throw new Error('Cannot reach Ollama. Start it with `ollama serve`.'); });
  const withTools = installed.filter(m => m.capabilities.includes('tools'));
  const model = flag('--model') ?? withTools.find(m => /glm/i.test(m.name))?.name ?? withTools[0]?.name;
  if (!model) { console.error(`No installed model supports tools. Pull one, e.g. \`ollama pull glm-4.7-flash\`.\nInstalled: ${installed.map(m => m.name).join(', ') || 'none'}`); return 1; }
  const info = installed.find(m => m.name === model);
  if (info && !info.capabilities.includes('tools')) console.warn(`Warning: ${model} does not report tool support; it may never call a tool.`);
  const vision = args.includes('--vision') || !!info?.capabilities.includes('vision');
  console.log(`Authoring with ${model}${vision ? ' (it can see storyboards)' : ''} through the cs-motion MCP server.\n`);

  const started = Date.now();
  const result = await runAuthoringAgent({
    model, prompt, vision,
    maxSteps: Number(flag('--steps') ?? 14),
    ...(flag('--ctx') && { numCtx: Number(flag('--ctx')) }),
    temperature: flag('--temperature') ? Number(flag('--temperature')) : undefined,
    client: ollama,
    onEvent: e => {
      const at = `${String(Math.round((Date.now() - started) / 1000)).padStart(3)}s`;
      if (e.type === 'step') process.stdout.write(`${at} ── step ${e.step}/${e.of}\n`);
      if (e.type === 'text') console.log(`      ${e.text.replace(/\n/g, '\n      ')}`);
      if (e.type === 'tool') console.log(`      → ${e.name} ${short(e.arguments)}`);
      if (e.type === 'result') {
        console.log(`      ${e.ok ? '✓' : '✗'} ${e.name}: ${e.summary}${e.images ? ` (+${e.images} image)` : ''}`);
        // A rejected call is the interesting one: show what the model has to fix.
        if (!e.ok && e.detail) console.log(e.detail.split('\n').slice(0, 6).map(l => `        ${l}`).join('\n'));
      }
      if (e.type === 'retry') console.log(`      … ${e.message}; retrying (${e.attempt})`);
    },
  });

  const failed = result.calls.filter(c => !c.ok).length;
  console.log(`\n${result.reason === 'answered' ? 'Finished' : result.reason === 'stopped' ? 'Stopped' : 'Out of steps'} after ${result.steps} step(s), ${result.calls.length} tool call(s)${failed ? `, ${failed} rejected` : ''}, ${Math.round((Date.now() - started) / 1000)}s.`);
  if (result.scenes.length) console.log(`Scenes written: ${[...new Set(result.scenes)].map(n => `scenes/${n}.json`).join(', ')}`);
  else console.log('No scene was written.');
  return result.scenes.length ? 0 : 1;
}

main().then(async code => { await shutdown(); process.exit(code); }, async e => { console.error((e as Error).message); await shutdown(); process.exit(1); });
