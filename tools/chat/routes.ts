// The app's API as its own documentation says it, for the chat (docs/chat-plan.md): the header comments of the
// routes in tools/vite-*.ts and in the route groups of tools/*-api/, and the patterns of the paths they name, so a
// request the chat puts to the creator is one the app has.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from '../paths.ts';

/** The route lines of each route module's header, with the lines that continue them. */
export async function routeDocs(): Promise<{ file: string; lines: string[] }[]> {
  const dir = path.join(ROOT, 'tools'), out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  const groups = await Promise.all(entries.filter(e => e.isDirectory() && e.name.endsWith('-api'))
    .map(async e => (await readdir(path.join(dir, e.name))).filter(f => f.endsWith('.ts')).map(f => `${e.name}/${f}`)));
  for (const f of [...entries.filter(e => e.isFile() && /^vite-.*\.ts$/.test(e.name)).map(e => e.name), ...groups.flat()].sort()) {
    const lines = (await readFile(path.join(dir, f), 'utf8')).split('\n'), kept: string[] = [];
    let open = false;
    for (const l of lines) {
      const route = /^\s*(?:\/\/|\*)\s+(GET|POST|PUT|PATCH|DELETE)\b.*(?:\/api\/|…\/)/.test(l);
      if (route) { kept.push(l.replace(/^\s*(?:\/\/|\*)\s?/, '')); open = true; continue; }
      if (open && /^\s*(?:\/\/|\*)\s{6,}\S/.test(l)) { kept.push(l.replace(/^\s*(?:\/\/|\*)\s?/, '')); continue; }
      open = false;
    }
    if (kept.length) out.push({ file: f, lines: kept });
  }
  return out;
}

/**
 * The routes the documentation names, as patterns: <name> stands for one segment, and a path written "…/assets/change"
 * continues the last full path above it ("/api/storyboards/<name>/assets/propose" gives "/api/storyboards/<name>").
 */
export function routePatterns(docs: { lines: string[] }[]): RegExp[] {
  const out: RegExp[] = [];
  for (const d of docs) {
    let last = '';
    for (const l of d.lines) {
      for (const [p] of l.matchAll(/(?:\/api\/|…\/)[^\s,;:()]+/g)) {
        let full = p.replace(/[.…]+$/, '');
        if (full.startsWith('…/')) {
          const first = `/${full.slice(2).split('/')[0]}`, at = last.indexOf(`${first}/`) >= 0 ? last.indexOf(`${first}/`) : last.endsWith(first) ? last.length - first.length : last.lastIndexOf('/');
          full = `${last.slice(0, Math.max(0, at))}${full.slice(1)}`;
        } else last = full;
        const re = full.split('?')[0].replace(/[.*+^${}()|[\]\\]/g, '\\$&').replace(/<[^>]+>/g, '[^/]+');
        out.push(new RegExp(`^${re}$`));
      }
    }
  }
  return out;
}

const CODE_DIRS = ['src', 'tools'];
let sources: Promise<{ file: string; text: string }[]> | null = null;
async function sourceFiles() {
  sources ??= (async () => {
    const out: { file: string; text: string }[] = [];
    for (const dir of CODE_DIRS) {
      for (const f of await readdir(path.join(ROOT, dir), { recursive: true })) {
        if (!/\.tsx?$/.test(f) || f.includes('node_modules') || /\.test\.tsx?$/.test(f)) continue;
        out.push({ file: `${dir}/${f}`, text: await readFile(path.join(ROOT, dir, f), 'utf8') });
      }
    }
    return out;
  })();
  return sources;
}

/** The request types route lines name (StillsRequest, AssetChange…): the names, in the order first written. */
export const requestTypes = (lines: string[]) => [...new Set(lines.flatMap(l => [...l.matchAll(/\b([A-Z][A-Za-z0-9]+(?:Request|Change|Run|Patch)|EditOp|MusicCue)\b/g)].map(m => m[1])))];

/** Each type's definition as the code exports it (an interface, or a type alias), with its comments, at most `max` characters. */
export async function typeDefs(names: string[], max = 2500): Promise<string[]> {
  const out: string[] = [];
  for (const name of names) {
    for (const { file, text } of await sourceFiles()) {
      const at = text.search(new RegExp(`^export (?:interface ${name}\\b|type ${name}\\s*=)`, 'm'));
      if (at < 0) continue;
      // From its opening to the brace that closes it, or the semicolon that ends an alias.
      // An interface ends at the brace that closes it; an alias (a union of objects too) at its semicolon, or the first
      // line at depth 0 that does not continue it.
      const alias = text.startsWith('export type', at);
      let depth = 0, end = text.length, opened = false;
      for (let i = at; i < text.length; i++) {
        // comments say "edit; null…" and "{a, b}": skip them whole
        if (text.startsWith('/*', i)) { const e = text.indexOf('*/', i + 2); i = e < 0 ? text.length : e + 1; continue; }
        if (text.startsWith('//', i)) { const e = text.indexOf('\n', i); i = e < 0 ? text.length : e - 1; continue; }
        const ch = text[i];
        if (ch === '{') { depth++; opened = true; }
        if (ch === '}') depth--;
        if (!alias && opened && depth === 0 && ch === '}') { end = i + 1; break; }
        if (alias && depth === 0 && ch === ';') { end = i + 1; break; }
        if (alias && depth === 0 && ch === '\n' && i > at && text[i + 1] !== ' ' && text[i + 1] !== '|' && text[i + 1] !== '}') { end = i; break; }
      }
      const def = text.slice(at, end);
      out.push(`// ${file}\n${def.length > max ? `${def.slice(0, max)}\n…` : def}`);
      break;
    }
  }
  return out;
}
