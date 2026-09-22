// CLI for the same operations the MCP server offers, for use without MCP:
//   npm run scene -- validate <name>
//   npm run scene -- render <name> [--times 0,1.5,3] [--frames] [--count 6]
//   npm run scene -- open <name>
//   npm run scene -- reference
//   npm run scene -- gen            (regenerates scenes/scene.schema.json and the skill reference)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { compile, sceneJsonSchema, sceneReference } from '../src/engine/index.ts';
import { describeMoments, loadScene, report } from '../tools/authoring.ts';
import { openInStudio, renderFrames, renderStoryboard, saveImage, shutdown } from '../tools/render-service.ts';
import { ROOT, SCENES_DIR } from '../tools/scene-store.ts';

const [command, name, ...rest] = process.argv.slice(2);
const flag = (f: string) => { const i = rest.indexOf(f); return i >= 0 ? rest[i + 1] ?? '' : undefined; };

async function main() {
  switch (command) {
    case 'validate': {
      const r = report(await loadScene(need(name)));
      console.log(r.text);
      return r.ok ? 0 : 1;
    }
    case 'render': {
      const doc = await loadScene(need(name));
      const r = report(doc);
      if (!r.ok) { console.log(r.text); return 1; }
      const compiled = compile(doc);
      const times = flag('--times')?.split(',').map(Number).filter(Number.isFinite);
      if (rest.includes('--frames')) {
        const at = times?.length ? times : [0, compiled.contentEnd / 2, compiled.contentEnd];
        const frames = await renderFrames(doc, at, { width: 1280 });
        for (const f of frames) console.log(await saveImage(name, `frame-${f.time!.toFixed(2)}s.jpg`, f));
        console.log(describeMoments(compiled, at));
      } else {
        const board = await renderStoryboard(doc, { times, count: Number(flag('--count') ?? 6) });
        console.log(await saveImage(name, 'storyboard.jpg', board));
        console.log(describeMoments(compiled, board.times));
      }
      return 0;
    }
    case 'open': {
      const o = await openInStudio(need(name));
      console.log(o.url);
      return 0;
    }
    case 'reference':
      console.log(sceneReference());
      return 0;
    case 'gen': {
      await writeFile(path.join(SCENES_DIR, 'scene.schema.json'), JSON.stringify(sceneJsonSchema(), null, 2) + '\n');
      const guide = await readFile(path.join(ROOT, 'mcp/guide.md'), 'utf8');
      const skillDir = path.join(ROOT, '.claude/skills/cs-motion');
      await mkdir(skillDir, { recursive: true });
      await writeFile(path.join(skillDir, 'reference.md'), `${guide}\n---\n\n${sceneReference()}`);
      console.log('Wrote scenes/scene.schema.json and .claude/skills/cs-motion/reference.md');
      return 0;
    }
    default:
      console.log('Usage: npm run scene -- <validate|render|open> <name> | reference | gen');
      return command ? 1 : 0;
  }
}

function need(n: string | undefined) {
  if (!n) { console.error('Missing scene name.'); process.exit(1); }
  return n;
}

main().then(async code => { await shutdown(); process.exit(code); }, async e => { console.error(e.message); await shutdown(); process.exit(1); });
