// A component's earlier versions, for the component studio's filmstrip (src/storyboard/ComponentStudio.tsx): the code each
// change made through the routes replaced (kept under the code folder's _history/, tools/motion/edits.ts), and the
// commits of the part's file in git (the chat edits the board's files and commits them). Read-only on git: it lists,
// reads one version, and draws nothing itself. A version is drawn in place of the code now (motionSource's override) and
// put back through editTypeCode, so what is put back is checked, and the code it replaces is kept in turn.
import { execFile } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { codeOf, editTypeCode } from './edits.ts';
import { PART_FILE_LINE, codePath, readCode, readMotion } from './store.ts';

const run = promisify(execFile);
const fail = (status: number, message: string) => Object.assign(new Error(message), { status });
/** The most versions the filmstrip holds: the newest. */
const MOST = 16;

export interface TypeVersion {
  /** "h:<at>" (a change kept under _history/), or "g:<commit>" (a commit of the part's file). */
  id: string;
  at: number;
  /** What it was: the commit's subject, or that a change replaced it. */
  label: string;
  lines: number;
}

const VERSION = /^(?:h:\d{10,16}|g:[0-9a-f]{7,40})$/;

async function target(board: string, type: string, key?: string) {
  const motion = await readMotion(board);
  if (!motion) throw fail(404, 'This storyboard has no motion graph.');
  const c = codeOf(motion, type, key);
  return { file: c.file, local: c.local, abs: codePath(board, c.file) };
}
const historyName = (file: string) => file.replace(/[/@]/g, '_');
/** A commit's copy of the file ("git show <commit>:./name" from its folder), or null when git has none of it. */
const inGit = (abs: string, commit: string) => run('git', ['show', `${commit}:./${path.basename(abs)}`], { cwd: path.dirname(abs), maxBuffer: 16_000_000 }).then(r => r.stdout, () => null);

/** A type's earlier code, newest first: every distinct version that is not the code now. */
export async function typeVersions(board: string, type: string, key?: string) {
  const t = await target(board, type, key), now = await readCode(board, t.file);
  const found: (TypeVersion & { code: string })[] = [];
  const dir = codePath(board, '_history'), prefix = `${historyName(t.file)}.`;
  for (const f of await readdir(dir).catch(() => [] as string[])) {
    if (!f.startsWith(prefix) || !/\.\d+\.js$/.test(f)) continue;
    const at = Number(f.slice(prefix.length, -3)), code = await readFile(path.join(dir, f), 'utf8');
    if (Number.isFinite(at)) found.push({ id: `h:${at}`, at, label: 'a change kept', lines: code.split('\n').length, code });
  }
  // a part kept in several files (marked in its code) has no one file in git to read
  if (!now.split('\n').some(l => PART_FILE_LINE.test(l))) {
    const log = await run('git', ['log', '-n', String(MOST), '--format=%H%x09%ct%x09%s', '--', path.basename(t.abs)], { cwd: path.dirname(t.abs) }).then(r => r.stdout, () => '');
    for (const line of log.split('\n').filter(Boolean)) {
      const [sha, ct, ...subject] = line.split('\t'), code = await inGit(t.abs, sha);
      if (code !== null) found.push({ id: `g:${sha}`, at: Number(ct) * 1000, label: subject.join('\t').slice(0, 140), lines: code.split('\n').length, code });
    }
  }
  // newest first; a version that is the code now, or the same as the newer one beside it, adds nothing
  found.sort((a, b) => b.at - a.at);
  const versions: TypeVersion[] = [];
  let before = now.trim();
  for (const { code, ...v } of found) {
    if (code.trim() === before) continue;
    before = code.trim();
    versions.push(v);
    if (versions.length >= MOST) break;
  }
  return { type, ...(key && { key }), file: t.file, versions };
}

/** One version's code. */
export async function typeVersionCode(board: string, type: string, key: string | undefined, id: string): Promise<string> {
  if (!VERSION.test(id)) throw fail(400, `"${id}" is not a version: ids come from GET …/motion/versions.`);
  const t = await target(board, type, key);
  if (id.startsWith('h:')) {
    const file = path.join(codePath(board, '_history'), `${historyName(t.file)}.${id.slice(2)}.js`);
    return readFile(file, 'utf8').catch(() => { throw fail(404, `No version ${id} of "${type}".`); });
  }
  const code = await inGit(t.abs, id.slice(2));
  if (code === null) throw fail(404, `Commit ${id.slice(2, 9)} has no copy of "${type}"'s file.`);
  return code;
}

/** A version put back: checked and kept like any change of the code, the code it replaces kept in turn. */
export async function restoreVersion(board: string, r: { type: string; key?: string; id: string }) {
  return editTypeCode(board, { type: r.type, key: r.key, code: await typeVersionCode(board, r.type, r.key, r.id) });
}
