// The project's skills: know-how the creator adds for the agents to use, in library/skills/<name>/SKILL.md
// (frontmatter with a name and a description, then the skill), with any files it refers to beside it. A run's
// system prompt lists each by its description; the agent reads one with skill_read when it fits the task. The
// agent CLIs' own skills (the user's, in ~/.claude or ~/.agents) are kept out of runs: these take their place.
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { ROOT } from './scene-store.ts';

export const SKILLS_DIR = path.join(ROOT, 'library', 'skills');

export interface Skill { name: string; description: string; dir: string; files: string[] }

/** `name: value` lines of a leading --- block. */
function frontmatter(text: string): Record<string, string> {
  const m = /^---\s*\n([\s\S]*?)\n---/.exec(text);
  if (!m) return {};
  return Object.fromEntries(m[1].split('\n').flatMap(line => {
    const kv = /^(\w[\w-]*):\s*(.*)$/.exec(line.trim());
    return kv ? [[kv[1], kv[2].replace(/^["']|["']$/g, '').trim()]] : [];
  }));
}

/** Files of a skill other than SKILL.md, relative to its folder, a few levels deep. */
async function filesOf(dir: string, rel = '', depth = 0): Promise<string[]> {
  if (depth > 3) return [];
  const entries = await readdir(path.join(dir, rel), { withFileTypes: true }).catch(() => []);
  const out: string[] = [];
  for (const e of entries) {
    if (e.name.startsWith('.')) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...await filesOf(dir, r, depth + 1));
    else if (r !== 'SKILL.md' && /\.(md|txt|py|json)$/i.test(e.name)) out.push(r);
  }
  return out.sort();
}

/** Every skill in library/skills with a SKILL.md and a description. */
export async function listSkills(dir = SKILLS_DIR): Promise<Skill[]> {
  const names = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const skills = await Promise.all(names.filter(n => n.isDirectory() && !n.name.startsWith('.')).map(async n => {
    const own = path.join(dir, n.name);
    const text = await readFile(path.join(own, 'SKILL.md'), 'utf8').catch(() => null);
    if (text === null) return null;
    const meta = frontmatter(text);
    const description = meta.description || text.replace(/^---[\s\S]*?---/, '').trim().split('\n').find(l => l.trim() && !l.startsWith('#'))?.trim() || '';
    return description ? { name: meta.name || n.name, description: description.slice(0, 400), dir: own, files: await filesOf(own) } : null;
  }));
  return skills.filter((s): s is Skill => !!s).sort((a, b) => a.name.localeCompare(b.name));
}

/** A skill's SKILL.md (frontmatter dropped) or one of its files, or why not. */
export async function readSkill(name: string, file?: string, dir = SKILLS_DIR): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  const skills = await listSkills(dir);
  const skill = skills.find(s => s.name === name);
  if (!skill) return { ok: false, error: `No skill "${name}". The skills are: ${skills.map(s => s.name).join(', ') || 'none'}.` };
  if (!file || file === 'SKILL.md') {
    const text = (await readFile(path.join(skill.dir, 'SKILL.md'), 'utf8')).replace(/^---[\s\S]*?---\s*/, '');
    const more = skill.files.length ? `\n\n---\nFiles of this skill (skill_read with file): ${skill.files.join(', ')}` : '';
    return { ok: true, text: text + more };
  }
  const target = path.resolve(skill.dir, file);
  if (!target.startsWith(skill.dir + path.sep) || !skill.files.includes(path.relative(skill.dir, target).split(path.sep).join('/'))) {
    return { ok: false, error: `"${file}" is not a file of the skill ${name}. Its files: ${skill.files.join(', ') || 'none'}.` };
  }
  if ((await stat(target)).size > 200_000) return { ok: false, error: `${file} is too large to read.` };
  return { ok: true, text: await readFile(target, 'utf8') };
}
