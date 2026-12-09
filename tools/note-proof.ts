// A comment's fix held up to the creator's picture before it is closed (2026-12-09: the zip arrow came back five or
// six times, each "fix" re-tuning the old curl while the reply said it matched). The proof is the take's frame at the
// comment's moment, cropped to the area the creator marked, beside their picture at one height; a model that can see
// lists what defines the thing in the picture (shape first) and whether the frame has each. A fix that fails a shape
// feature is not closed; one that passes is closed with its proof, and waits for the creator to accept it.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { extractJson } from '../src/storyboard/generate.ts';
import { noteBox, noteImages, noteTake, NOTE_REVIEWER, type EditNote, type NoteCheck, type StoryboardDoc } from '../src/storyboard/types.ts';
import { API_PORT } from './api-process.ts';
import { runClaudeAgent, tsServer } from './cli-agent.ts';
import { readRef } from './image-store.ts';
import { ffmpeg } from './look-review.ts';
import { readMotion, spanOf } from './motion/store.ts';
import { ROOT, SCENES_DIR } from './paths.ts';
import { readStoryboard } from './storyboard-store.ts';

/** The chat's own engine (tools/vite-chat.ts DEFAULT_ENGINE): the check sees as the chat does. */
const CHECK_ENGINE = { model: 'opus', effort: 'medium' } as const;
/** Both halves of a proof are this tall. */
const PROOF_HEIGHT = 560;

const api = async <T>(method: string, url: string, body?: unknown): Promise<T> => {
  const r = await fetch(`http://127.0.0.1:${API_PORT}${url}`, { method, headers: { 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
  const text = await r.text();
  if (!r.ok) throw Object.assign(new Error(text.slice(0, 400) || `${method} ${url}: ${r.status}`), { status: r.status });
  return (text ? JSON.parse(text) : undefined) as T;
};
const boardPath = (b: string) => `/api/storyboards/${encodeURIComponent(b)}`;

/** The note's take and its moment on that take's clock: the take the player wrote on it, else the one its scene plays. */
async function momentOf(board: string, doc: StoryboardDoc, n: EditNote): Promise<{ key: string; t: number }> {
  const motion = await readMotion(board);
  if (!motion) throw new Error(`${board} has no motion graph: there is no frame to hold up to the picture.`);
  const scene = doc.scenes.find(s => n.start >= s.start - .01 && n.start < s.end) ?? doc.scenes.at(-1)!;
  const named = noteTake(n.text), key = named && motion.sequences[named] ? named : motion.play?.[scene.id];
  const seq = key ? motion.sequences[key] : undefined;
  if (!key || !seq) throw new Error(`Comment ${n.n}: no take plays ${scene.id}.`);
  const off = (seq.span?.length ?? 0) > 1 ? spanOf(doc, seq).find(x => x.scene.id === scene.id)?.at ?? 0 : 0;
  return { key, t: Math.round((off + n.start - scene.start) * 1000) / 1000 };
}

/** The frame's crop: the marked area, widened a little and to at least a quarter of the frame each way. */
function cropOf(text: string): [number, number, number, number] | null {
  const b = noteBox(text);
  if (!b) return null;
  const span = (a: number, z: number) => { const c = (a + z) / 2, h = Math.max(.25, z - a + .06) / 2, lo = Math.max(0, Math.min(1 - 2 * h, c - h)); return [lo, Math.min(1, 2 * h)]; };
  const [x, w] = span(b[0], b[2]), [y, h] = span(b[1], b[3]);
  return [x, y, w, h];
}

export interface NoteProof { proof: string; key: string; t: number; check?: NoteCheck; cost?: number }

const SYSTEM = `You check one fix to an explainer video against the creator's comment and the picture they gave with it, as the creator will see it: at full size, looking hard. The first image: on the LEFT, the video's frame as drawn now (the area of the frame the comment marks); on the RIGHT, the creator's picture of how it should look. The images after it are close-ups of the frame's area at full size and larger: judge drawing quality on those, never on the first, which is shrunk. The picture may show other content, framing and scale: judge only the thing the comment is about.

Look for faults first, on the close-ups: anything that looks broken or drawn wrong, where a careful viewer would stop: a seam or hard line where two parts meet, a hard step in colour, bands or stripes, a pinch or kink, a twist or fold that squeezes to a point instead of turning, parts that do not join, gaps, jagged edges, something off-centre that should be centred. List each in faults, in plain words. Do not excuse a fault because the shape is right.

First write down what defines that thing in the picture, 3 to 6 features, shape first: its silhouette and parts (e.g. "a twisted strip", "a plain flat triangle head, not folded"), proportions measured against each other (e.g. "head about 3 strip-widths across"), direction or angle; then material and surface; colour last. Then, for each, say whether the left has it (pass) and what you see there.

verdict: "off" when any fault is listed or any shape feature fails (the creator would say "that is not it" or "it is broken"); "close" when there is no fault, the shape is right and only colour, shading or a small proportion differs; "match" when a viewer would take it for the picture's thing. differs: short sentences for the creator, one per difference that is left, in plain words (no code, no pixel values); empty on a match.

Answer with JSON alone: {"faults":["…"],"features":[{"feature":"…","pass":true,"seen":"…"}],"verdict":"match|close|off","differs":["…"]}`;

/**
 * The proof for a comment as the take draws it now: saved under scenes/refs/ (proof-<note>-<time>.jpg), and with
 * check, what a model that can see found holding it up to the creator's picture. The fixer's words (claimed) are what it
 * said it changed: checked, never taken on trust.
 */
export async function proveNote(board: string, id: string, o: { check?: boolean; claimed?: string; signal?: AbortSignal } = {}): Promise<NoteProof> {
  const doc = await readStoryboard(board), n = doc.sequence?.notes?.find(x => x.id === id || String(x.n) === id);
  if (!n) throw Object.assign(new Error(`No comment ${id} on ${board}.`), { status: 404 });
  const pics = noteImages(n);
  if (!pics.length) throw Object.assign(new Error(`Comment ${n.n} has no picture to hold the fix up to.`), { status: 400 });
  const ref = await readRef(pics[0]);
  if (!ref) throw new Error(`Comment ${n.n}'s picture (${pics[0]}) is gone.`);
  const { key, t } = await momentOf(board, doc, n);
  const got = await api<{ frames: { t: number; jpeg?: string; error?: string }[] }>('POST', `${boardPath(board)}/motion/${encodeURIComponent(key)}/frames`, { times: [t], width: 1600 });
  const f = got.frames[0];
  if (!f?.jpeg) throw new Error(`The frame at ${t} s of ${key} was not drawn${f?.error ? `: ${f.error}` : ''}.`);
  const frame = Buffer.from(f.jpeg.replace(/^data:[^,]*,/, ''), 'base64');
  const c = cropOf(n.text), crop = c ? `crop=iw*${c[2].toFixed(4)}:ih*${c[3].toFixed(4)}:iw*${c[0].toFixed(4)}:ih*${c[1].toFixed(4)},` : '';
  const left = await ffmpeg(['-i', 'pipe:0', '-vf', `${crop}scale=-2:${PROOF_HEIGHT}:flags=lanczos`, '-f', 'image2', '-c:v', 'png', 'pipe:1'], frame);
  const right = await ffmpeg(['-i', 'pipe:0', '-vf', `scale=-2:${PROOF_HEIGHT}:flags=lanczos`, '-f', 'image2', '-c:v', 'png', 'pipe:1'], ref.bytes);
  // side by side on a dark gap, as one picture: what the creator and the check both look at
  const dir = path.join(SCENES_DIR, 'refs'), name = `proof-${n.id}-${Date.now().toString(36)}.jpg`;
  await mkdir(dir, { recursive: true });
  const tmpL = path.join(dir, `.${name}.l.png`), tmpR = path.join(dir, `.${name}.r.png`);
  await writeFile(tmpL, left); await writeFile(tmpR, right);
  try {
    const jpg = await ffmpeg(['-i', tmpL, '-i', tmpR, '-filter_complex', '[0]pad=iw+16:ih:0:0:color=0x15181b[a];[a][1]hstack=inputs=2', '-q:v', '3', '-f', 'image2', '-c:v', 'mjpeg', 'pipe:1']);
    await writeFile(path.join(dir, name), jpg);
    const proof = `refs/${name}`;
    if (!o.check) return { proof, key, t };
    // the close-ups the check judges drawing on: the marked area at full size, in halves enlarged 1.5× when it is wide
    const area = await ffmpeg(['-i', 'pipe:0', '-vf', `${crop}format=rgb24`, '-f', 'image2', '-c:v', 'png', 'pipe:1'], frame);
    const wide = (c ? c[2] : 1) * 1600 > 900;
    const closeUps = wide
      ? await Promise.all(['crop=iw/2+40:ih:0:0', 'crop=iw/2+40:ih:iw/2-40:0'].map(f => ffmpeg(['-i', 'pipe:0', '-vf', `${f},scale=iw*1.5:-2:flags=lanczos`, '-q:v', '2', '-f', 'image2', '-c:v', 'mjpeg', 'pipe:1'], area)))
      : [await ffmpeg(['-i', 'pipe:0', '-vf', 'scale=iw*1.5:-2:flags=lanczos', '-q:v', '2', '-f', 'image2', '-c:v', 'mjpeg', 'pipe:1'], area)];
    const asked = [
      `The comment (${n.n}): ${n.text.replace(/\n?\[Area:[^\]]*\]/, '').trim()}`,
      ...(o.claimed ? [`What the fixer says it changed (check it, do not take it on trust): ${o.claimed}`] : []),
      ...(n.replies?.length ? [`Said on it before: ${n.replies.map(r => `${r.by}${r.verdict ? ` (${r.verdict})` : ''}: ${r.text}`).join(' / ').slice(0, 1500)}`] : []),
      `The first image: left, the frame now; right, the creator\'s picture. Then ${closeUps.length === 1 ? 'a close-up' : `${closeUps.length} close-ups, left part then right part`} of the frame now, at full size enlarged 1.5×: judge faults on ${closeUps.length === 1 ? 'it' : 'them'}.`,
    ].join('\n\n');
    const r = await runClaudeAgent({
      system: SYSTEM, prompt: asked, model: CHECK_ENGINE.model, effort: CHECK_ENGINE.effort, signal: o.signal, budget: 1,
      server: { name: 'studio', ...tsServer(path.join(ROOT, 'mcp', 'chat-server.ts'), { CS_MOTION_CHAT: `${board}//`, CS_MOTION_TOOLS: 'look_at' }), tools: [] },
      images: [{ data: jpg.toString('base64'), mime: 'image/jpeg' }, ...closeUps.map(b => ({ data: b.toString('base64'), mime: 'image/jpeg' }))],
    });
    const j = extractJson(r.text) as Partial<NoteCheck> | null;
    if (!j || !['match', 'close', 'off'].includes(String(j.verdict)) || !Array.isArray(j.features)) throw new Error(`The check gave no verdict: ${r.text.slice(0, 300)}`);
    const features = j.features.filter(x => x && typeof x.feature === 'string').map(x => ({ feature: String(x.feature).slice(0, 200), pass: !!x.pass, seen: String(x.seen ?? '').slice(0, 300) })).slice(0, 8);
    // a fault fails it, whatever the verdict said
    const faults = (Array.isArray((j as { faults?: unknown }).faults) ? (j as { faults: unknown[] }).faults : []).map(String).filter(x => x.trim()).map(x => x.slice(0, 300)).slice(0, 6);
    const verdict = faults.length ? 'off' : j.verdict as NoteCheck['verdict'];
    const check: NoteCheck = { verdict, features, faults, differs: [...faults, ...(Array.isArray(j.differs) ? j.differs : []).map(String)].map(s => s.slice(0, 300)).slice(0, 6), at: Date.now() };
    return { proof, key, t, check, ...(r.cost !== undefined && { cost: r.cost }) };
  } finally {
    const { rm } = await import('node:fs/promises');
    await rm(tmpL, { force: true }); await rm(tmpR, { force: true });
  }
}

/** The reply a closed comment carries: what changed, then what the check found still differs. */
const replyWith = (did: string, check?: NoteCheck) => `${did.trim()}${check?.differs.length ? `\nStill differs: ${check.differs.join(' ')}` : ''}`.slice(0, 1500);

/**
 * Close a comment with a picture as a fixer: held up to the picture first. off: left open, the check's findings as a
 * reviewer's reply ("opened again"), so the next round starts from them. Otherwise closed with the proof and the check,
 * waiting for the creator to accept it. A comment without a picture closes as before.
 */
export async function closeNote(board: string, id: string, did: string, o: { signal?: AbortSignal } = {}): Promise<{ closed: boolean; n: number; proof?: string; check?: NoteCheck }> {
  const doc = await readStoryboard(board), n = doc.sequence?.notes?.find(x => x.id === id || String(x.n) === id);
  if (!n) throw Object.assign(new Error(`No comment ${id} on ${board}.`), { status: 404 });
  const at = Date.now();
  if (!noteImages(n).length || n.by) {
    await api('PATCH', boardPath(board), { notes: { change: { [n.id]: { done: { at, reply: did.slice(0, 1500) }, declined: null } } } });
    return { closed: true, n: n.n };
  }
  const p = await proveNote(board, n.id, { check: true, claimed: did, signal: o.signal }), check = p.check!;
  if (check.verdict === 'off') {
    const failed = [...(check.faults ?? []).map(f => `broken: ${f}`), ...check.features.filter(f => !f.pass).map(f => `${f.feature}: ${f.seen}`)].join('; ');
    await api('PATCH', boardPath(board), { notes: { change: { [n.id]: { done: null, reply: { by: NOTE_REVIEWER, at, text: `Held up to the picture, it is not it yet. Missing: ${failed}`.slice(0, 1500), verdict: 'reopened' } } } } });
    return { closed: false, n: n.n, proof: p.proof, check };
  }
  await api('PATCH', boardPath(board), { notes: { change: { [n.id]: { done: { at, reply: replyWith(did, check), proof: p.proof, check }, declined: null } } } });
  return { closed: true, n: n.n, proof: p.proof, check };
}
