// A chat on a board kept as files (format 2, tools/motion/project-files.ts) works in the board's own folder,
// storyboards/motion/<board>/, the way Claude Code works in a repository: its file tools and a shell (sandboxed to the
// folder), no copy and no translation (docs/chat-agent-plan.md, step 3). What it changes is live at once; the app's
// versions keep it: the folder as it was when a turn began, and what the turn changed, however it changed it.
//
//   .studio/   read-only, written before each turn: README.md (what is in it), MAP.md, GRAPH.md, voice/<scene>.txt,
//              plan/NN-<scene>.json (each scene's plan as edit_scene takes it), guide/<topic>.md (the rest of the guide
//              by topic, prompt.ts guideTopics: read when a task calls for one, so the prompt each step re-reads is short)
//   .scratch/  the chat's own: frames, probes, scripts; never part of a version
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { keptAsFiles, projectDir, readMotion } from '../motion/store.ts';
import { projectMap } from '../motion/project-map.ts';
export { projectMap };
import { readStoryboard } from '../storyboard-store.ts';
import { fieldOf, hashOf, keepBlob, listVersions, planFieldsOf, readBlob, recordVersion, WORKSPACES_DIR, writeRefs, type WorkspaceVersion } from './workspace.ts';
import type { KeptText } from '../../src/chat/types.ts';

export { keptAsFiles };
const baseFile = (board: string) => path.join(WORKSPACES_DIR, board, 'meta', 'project-base.json');

/** Is this a file a version keeps? The board's own texts: not the read-only or scratch folders, not code history. */
const versioned = (rel: string) => /\.(js|json|jsonl|md|txt)$/.test(rel) && !rel.split('/').some(s => s.startsWith('.')) && !rel.startsWith('_history/') && !rel.endsWith('.tmp');

async function walk(dir: string, at = ''): Promise<string[]> {
  const out: string[] = [];
  for (const e of await readdir(path.join(dir, at), { withFileTypes: true }).catch(() => [])) {
    if (e.name.startsWith('.')) continue;
    const rel = at ? `${at}/${e.name}` : e.name;
    if (e.isDirectory()) { if (rel !== '_history') out.push(...await walk(dir, rel)); } else if (versioned(rel)) out.push(rel);
  }
  return out;
}

/** Every file a version keeps, by path in the board's folder, with its text. */
async function texts(board: string): Promise<Map<string, string>> {
  const dir = projectDir(board), out = new Map<string, string>();
  for (const rel of await walk(dir)) out.set(rel, await readFile(path.join(dir, rel), 'utf8'));
  return out;
}

/** The folder as it is now becomes what the next version is measured from (each text kept, to put back). */
export async function markBase(board: string) {
  const files: Record<string, string> = {};
  for (const [rel, text] of await texts(board)) files[rel] = (await keepBlob(board, text))!;
  await mkdir(path.dirname(baseFile(board)), { recursive: true });
  await writeFile(baseFile(board), JSON.stringify({ at: Date.now(), files }));
}

/** What changed since the base: each file before (null: new) and after (null: gone). */
export async function changedSince(board: string): Promise<{ path: string; before: string | null; after: string | null }[]> {
  const base = JSON.parse(await readFile(baseFile(board), 'utf8').catch(() => '{"files":{}}')) as { files: Record<string, string> };
  const now = await texts(board), out: { path: string; before: string | null; after: string | null }[] = [];
  for (const [rel, text] of now) {
    const was = base.files[rel];
    if (was === hashOf(text)) continue;
    out.push({ path: rel, before: was ? await readBlob(board, was).catch(() => null) : null, after: text });
  }
  for (const [rel, h] of Object.entries(base.files)) if (!now.has(rel)) out.push({ path: rel, before: await readBlob(board, h).catch(() => null), after: null });
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** A version of what changed since the base, if anything did; the folder as it is then becomes the base. */
export async function versionSince(board: string, message: string, chat?: string, reverts?: string): Promise<WorkspaceVersion | null> {
  const files = await changedSince(board);
  if (!files.length) return null;
  const v = await recordVersion(board, { message, ...(chat && { chat }), ...(reverts && { reverts }), files });
  await markBase(board);
  return v;
}

/**
 * Put back what a version changed: each file as it was before it (a file it made taken away), kept as a version. A
 * file changed again since is left as it is now, and named: putting it back would undo the later change too.
 */
export async function revertVersion(board: string, id: string, chat?: string): Promise<{ version: WorkspaceVersion | null; skipped: string[] }> {
  const v = (await listVersions(board)).find(x => x.id === id);
  if (!v) throw Object.assign(new Error(`No version "${id}".`), { status: 404 });
  await versionSince(board, 'Changes before a revert', chat);
  const dir = projectDir(board), skipped: string[] = [];
  for (const f of v.files) {
    const file = path.join(dir, f.path), now = await readFile(file, 'utf8').catch(() => null);
    if ((now === null ? null : hashOf(now)) !== f.after) { skipped.push(f.path); continue; }
    if (f.before === null) await rm(file, { force: true });
    else { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, await readBlob(board, f.before)); }
  }
  return { version: await versionSince(board, `Revert ${v.id}: ${v.message}`, chat, v.id), skipped };
}

/** The parts and takes some files of the folder belong to, by name (for a check of what a change touched). */
export const namesOf = (paths: string[]) => [...new Set(paths.flatMap(p => { const m = /^(parts|takes)\/([^/]+)\//.exec(p); return m ? [m[2]] : []; }))];

export type GuideTopic = { file: string; about: string; text: string };

/** The read-only files of .studio/, written before a turn (the plan as each scene's fields; the graph format; the words; the guide by topic). */
export async function writeStudio(board: string, topics: GuideTopic[]) {
  const dir = path.join(projectDir(board), '.studio'), doc = await readStoryboard(board), motion = await readMotion(board);
  await rm(dir, { recursive: true, force: true });
  await mkdir(path.join(dir, 'plan'), { recursive: true });
  await mkdir(path.join(dir, 'guide'), { recursive: true });
  for (const t of topics) await writeFile(path.join(dir, 'guide', t.file), t.text);
  await writeFile(path.join(dir, 'README.md'), `Read-only, written again before each answer (your instructions say how to work in the folder; this only lists it):
- MAP.md: every part, its files and functions by line, which takes drive each channel; studio map writes it again
- GRAPH.md: how a take's graph is written
- voice/<scene>.txt: each scene's words, numbered, with times
- plan/NN-<scene>.json: each scene's plan (change it with edit_scene)
- guide/: ${topics.map(t => t.file).join(', ')}
`);
  if (motion) await writeRefs(dir, doc, motion);
  if (motion) await writeFile(path.join(dir, 'MAP.md'), `${(await projectMap(board)).full}\n`);
  for (const [i, s] of doc.scenes.entries()) {
    const fields = Object.fromEntries(planFieldsOf(s).flatMap(k => { const v = fieldOf(s, k); return v === undefined ? [] : [[k, v]]; }));
    await writeFile(path.join(dir, 'plan', `${String(i + 1).padStart(2, '0')}-${s.id}.json`), `${JSON.stringify({ id: s.id, chapter: s.chapter, ...fields }, null, 1)}\n`);
  }
  await mkdir(path.join(projectDir(board), '.scratch'), { recursive: true });
}

/** What a version changed, as a change in the chat with Take back: each file put back while still as it left it. */
export async function versionChange(board: string, v: WorkspaceVersion, keep: (t: string | null) => Promise<KeptText>) {
  const text = (h: string | null) => (h ? readBlob(board, h) : Promise.resolve(null));
  const files = await Promise.all(v.files.map(async f => ({ path: path.posix.join('storyboards', 'motion', board, f.path), was: await keep(await text(f.before)), after: await keep(await text(f.after)) })));
  const names = v.files.map(f => f.path), shown = names.length > 4 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : names.join(', ');
  return { what: `${v.message} (version ${v.id}: ${shown})`, undo: { kind: 'motion-files' as const, files } };
}

/** What a chat working in the board's folder is told, after the core of the guide (prompt.ts projectSystemFor). */
export function projectGuide(board: string, topics: GuideTopic[]): string {
  return `THE BOARD'S FOLDER
Your working directory is @board:${board}'s own folder: the files the app plays from. What you change is in the video at once (open pages redraw it); there is no copy and nothing to apply.
- parts/<type>/part.json: a part (about, size, params, channels). Its code beside it: <type>.js, or several .js files joined in name order (10-model.js, 20-helpers.js …) into one scope, so each file sees the others' functions and constants.
- takes/<key>/take.json: a take (key <scene>@<take>): its length, span, transition, look, its nodes one per line. Its clips one per line in clips.jsonl; a shot's (a take spanning several scenes) in clips/01-<scene>.jsonl … by the scene each starts in. Its own parts' code and its overlay.js beside it.
- stills/<id>.json: the 3D stills. look/patch.json: the board's turn of the look. project.json: which take each scene plays ("play"), and the order of things.
- .studio/ (read-only, written before each answer): MAP.md (the whole map), GRAPH.md (how a take's graph is written), voice/<scene>.txt (each scene's words numbered, with times), plan/NN-<scene>.json (each scene's plan; change it with edit_scene), guide/ (below).
- .scratch/: yours, for frames, scripts and notes; never part of a version.
THE GUIDE BY TOPIC (.studio/guide/): read the one a task calls for before you start it, once per answer.
${topics.map(t => `- ${t.file}: ${t.about}`).join('\n')}
WORKING IN IT
- Find before you read: the map below says which take plays a scene, which file holds its clips and which parts it places; studio where <text> finds every place a thing is drawn, named or driven, each named (a part and the scenes it plays in, a clip and when it plays); studio at <scene> <seconds> says what is happening then (the clips playing, every node's channels).
- Read only what you change: a file over a couple of hundred lines in slices (Read with offset and limit; MAP.md gives functions by line, grep -n finds the rest). What a shell command prints stays in the conversation for every step after it: never cat a whole part, a whole clips file or a file of .studio/; grep, head or sed -n a range instead.
- Change little: a clip is a line, a node is a line, a function sits in one file. Copy, move and rename with the shell (cp, mv); many alike edits with a short node script in .scratch/. Never write a file again whole to change part of it.
- After changing code: studio check <part> (whether it parses; the file and line when it does not). A part that does not parse plays on with its last good code until it does, so check it, never assume.
- To see it: studio frames <take> <seconds…> writes JPEGs into .scratch/frames/ (open them with Read), or look_at. With --focus (look_at view: "focus") the same moments come in the Focus view: greyed, what the voice is on filled in, what it has left behind and still shows hatched amber, each measured in words: use it to check that the subject is the biggest thing in the middle and that nothing from the beat before is left standing. With --overlap (look_at view: "overlap") they come in the Overlap view: the frame inside a margin of the world, pink where a thing hides part of another, orange where the frame's edge cuts a thing (nothing coming in, going out or travelling is marked): use it after moving or resizing anything.
- Continuity: a take that opens where the one before ends carries those nodes ("carry": {"from": "<take>", "ids": ["road", "tag-*", "camera"], "params"?: {...}} in take.json): they are not in its file, they come from where that take ends each time it is read, every channel held until the take's own clips move it. Use it instead of copying nodes across a cut. A part or file you copy (cp) is a copy to follow: studio deps add <original> <copy>. After you edit a file, you are told what depends on it (its copies, takes carrying from it): bring the change over (studio deps diff <id>, then apply <id>, or ack <id> when it is not wanted there) and look at the cut. studio deps lists every copy, every carry and each cut where something on screen jumps.
- studio play <scene> <take>: the take a scene plays. studio promote <take> <part…>: a take's own parts made the board's. studio check: every part and take. studio api <METHOD> <path> [json]: any route (routes lists them).
- Versions: what you change in an answer is kept as one version when the answer ends, with Take back in the chat. commit {message} keeps what you changed so far as a version of its own: one per change the creator would name. versions lists, shows and reverts them.
- The shell is held to this folder: it writes here and nowhere else, and reaches only the app on this computer.`;
}
