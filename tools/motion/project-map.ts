// The project's map of itself (docs/chat-agent-plan.md, step 4), for a board kept as files: what plays where, what each
// part is made of and who drives it, and the rules that hold, so a chat finds the one file to change without reading
// the rest. A short form goes in every chat prompt; the whole is .studio/MAP.md (tools/chat/project.ts) and
// GET …/motion/map. Two questions answered without reading files: where a thing is (where) and what happens at a
// moment (at).
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { evaluate } from '../../src/mg/evaluate.ts';
import { solveTiming, type Timing } from '../../src/mg/time.ts';
import type { MotionDoc, Sequence } from '../../src/mg/types.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { readStoryboard } from '../storyboard-store.ts';
import { MOTION_DIR, cutJumps } from './continuity.ts';
import { status as copyStatus } from './lineage.ts';
import { codeFallbacks, componentsOf, projectDir, readMotion, spanOf, timingOf } from './store.ts';

const mmss = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const kb = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(n < 10_240 ? 1 : 0)} KB`);
const nn = (doc: StoryboardDoc, id: string) => String(doc.scenes.findIndex(s => s.id === id) + 1).padStart(2, '0');

/** A take's timing on the voice, or its layout's when it cannot be timed. */
function timing(doc: StoryboardDoc, motion: MotionDoc, key: string): Timing {
  try { return timingOf(doc, motion, key); } catch { return solveTiming(motion.sequences[key]); }
}
/** Where each scene of a take starts on its clock (one scene: 0), or null when its span cannot be placed. */
function starts(doc: StoryboardDoc, seq: Sequence): { scene: string; at: number }[] | null {
  try { return spanOf(doc, seq).map(x => ({ scene: x.scene.id, at: x.at })); } catch { return null; }
}
/** The file a scene's clips are in, in its take's folder. */
function clipsFile(doc: StoryboardDoc, key: string, seq: Sequence, scene: string) {
  return seq.span && seq.span.length > 1 && starts(doc, seq)
    ? `takes/${key}/clips/${String(seq.span.indexOf(scene) + 1).padStart(2, '0')}-${scene}.jsonl` : `takes/${key}/clips.jsonl`;
}

/** A part's code files (one, or a folder's) with their sizes and top-level functions and constants by line. */
async function codeFiles(board: string, file: string): Promise<{ rel: string; bytes: number; names: string[] }[]> {
  const abs = path.join(projectDir(board), file);
  const rels = file.endsWith('/') ? (await readdir(abs).catch(() => [] as string[])).filter(n => n.endsWith('.js')).sort().map(n => `${file}${n}`) : [file];
  return Promise.all(rels.map(async rel => {
    const text = await readFile(path.join(projectDir(board), rel), 'utf8').catch(() => '');
    const names = text.split('\n').flatMap((l, i) => { const m = /^(?:async\s+)?function\s+([\w$]+)|^(?:const|let)\s+([\w$]+)\s*=/.exec(l); return m ? [`${m[1] ?? m[2]}:${i + 1}`] : []; });
    return { rel, bytes: (await stat(path.join(projectDir(board), rel)).catch(() => ({ size: 0 }))).size, names };
  }));
}

export async function projectMap(board: string): Promise<{ full: string; short: string }> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  if (!motion) return { full: 'No motion graph yet.', short: '' };
  const play = motion.play ?? {}, scenes: string[] = [], facts: string[] = [], stale: string[] = [];
  for (const s of doc.scenes) {
    const key = play[s.id], seq = key ? motion.sequences[key] : undefined;
    const parts = seq ? [...new Set(seq.instances.map(n => n.type).filter(t => t !== 'camera'))] : [];
    scenes.push(`${nn(doc, s.id)} ${s.id} ${mmss(s.start)}–${mmss(s.end)}${seq ? ` · plays ${key}${seq.span && seq.span.length > 1 ? ` (shot ${seq.span.indexOf(s.id) + 1}/${seq.span.length})` : ''} · clips ${clipsFile(doc, key!, seq, s.id)} · parts ${parts.join(', ')}` : ' · no take plays it'}`);
  }
  // what drives each part's channels, take by take
  const driven = new Map<string, Map<string, Map<string, number>>>(), usedBy = new Map<string, Set<string>>();
  for (const [key, seq] of Object.entries(motion.sequences)) {
    const typeOf = new Map(seq.instances.map(n => [n.id, n.type]));
    for (const n of seq.instances) (usedBy.get(n.type) ?? usedBy.set(n.type, new Set()).get(n.type)!).add(key);
    for (const c of seq.clips) {
      const type = typeOf.get(c.target), ch = c.channel ?? (c.verb === 'enter' || c.verb === 'exit' ? 'in' : '?');
      if (!type || type === 'camera') continue;
      const byCh = driven.get(type) ?? driven.set(type, new Map()).get(type)!, byTake = byCh.get(ch) ?? byCh.set(ch, new Map()).get(ch)!;
      byTake.set(key, (byTake.get(key) ?? 0) + 1);
    }
    if (seq.span && seq.span.length > 1) {
      const st = starts(doc, seq);
      if (!st) (seq.span.some(id => play[id] === key) ? facts : stale).push(`${key} spans ${seq.span.join(', ')}, which do not follow each other in the video now: it cannot play as one shot until its span (take.json) follows the plan.`);
      else if (seq.span.some(id => play[id] === key)) facts.push(`Scenes ${nn(doc, seq.span[0])}–${nn(doc, seq.span.at(-1)!)} (${seq.span.join(', ')}) are one shot, ${key}: change them in takes/${key}/, never as a take of one of them alone.`);
    }
  }
  const played = new Set(Object.values(play)), idle = Object.keys(motion.sequences).filter(k => !played.has(k));
  if (idle.length) facts.push(`Takes that play nowhere (versions, drafts): ${idle.join(', ')}.`);
  for (const f of codeFallbacks(board)) facts.push(`Part ${f}.`);
  // continuity: takes that carry from others, cuts where something on screen jumps, copies behind their originals
  for (const [key, q] of Object.entries(motion.sequences)) if (q.carry) facts.push(`${key} opens on ${q.carry.from}'s last frame (carry: ${q.carry.ids.length} nodes not in its file); change those nodes in ${q.carry.from}.`);
  try { for (const j of (await cutJumps(board, doc, motion)).jumps) facts.push(`Cut ${j.label}: ${j.nodes.map(n => `${n.id} (${n.what.slice(0, 2).join('; ')})`).slice(0, 4).join(', ')}${j.nodes.length > 4 ? ` and ${j.nodes.length - 4} more` : ''} jump${j.nodes.length === 1 ? 's' : ''} (studio deps).`); } catch { /* a take that does not evaluate is said elsewhere */ }
  const behind = copyStatus(MOTION_DIR, board).filter(l => l.state === 'behind' || l.state === 'diverged');
  if (behind.length) facts.push(`Copies whose original changed since: ${behind.map(l => `${l.copy.split('/').slice(-2).join('/')} (${l.id}, ${l.state})`).join(', ')}: studio deps diff/apply.`);
  const partsShort: string[] = [], partsFull: string[] = [];
  for (const [type, d] of Object.entries(motion.components)) {
    const files = d.code ? await codeFiles(board, d.code.file) : [], size = files.reduce((n, f) => n + f.bytes, 0);
    const takes = [...usedBy.get(type) ?? []], plays = doc.scenes.filter(s => takes.includes(play[s.id] ?? '')).map(s => nn(doc, s.id));
    const chans = Object.keys(d.channels ?? {}), drives = driven.get(type);
    partsShort.push(`${type} · ${d.code ? `${d.code.file}${files.length > 1 ? ` (${files.length} files)` : ''}, ${kb(size)}` : 'made of parts'} · ${chans.length} channels · ${takes.length ? `in ${takes.length} take${takes.length === 1 ? '' : 's'}${plays.length ? `, plays in scenes ${plays.join(' ')}` : ''}` : 'placed nowhere'}`);
    partsFull.push(`## ${type}\n${d.about}\nCode: ${files.map(f => `${f.rel} (${kb(f.bytes)}): ${f.names.join(' ')}`).join('\n      ') || 'none (made of parts)'}\nChannels: ${chans.map(c => { const by = drives?.get(c); return `${c}${by ? ` (${[...by].map(([k, n]) => `${k} ${n}`).join(', ')})` : ' (driven nowhere)'}`; }).join('; ') || 'none'}\nPlaced in: ${takes.join(', ') || 'nothing'}`);
  }
  const head = `# ${doc.title}: the map\nscene · when · the take it plays · its clips file · the parts in it`;
  // the prompt's form: scenes no take plays folded into runs, parts placed in no played scene into one line
  const scenesShort: string[] = [];
  for (let i = 0; i < doc.scenes.length;) {
    if (play[doc.scenes[i].id] && motion.sequences[play[doc.scenes[i].id]]) { scenesShort.push(scenes[i]); i++; continue; }
    let j = i; while (j + 1 < doc.scenes.length && !(play[doc.scenes[j + 1].id] && motion.sequences[play[doc.scenes[j + 1].id]])) j++;
    scenesShort.push(i === j ? scenes[i] : `${nn(doc, doc.scenes[i].id)}–${nn(doc, doc.scenes[j].id)} ${doc.scenes.slice(i, j + 1).map(s => s.id).join(', ')} · no take plays them`);
    i = j + 1;
  }
  const offStage = partsShort.filter(l => !l.includes('plays in scenes')).map(l => l.split(' · ')[0]);
  const short = [`THE MAP (.studio/MAP.md has every part, its files and functions by line, and which takes drive each channel; studio map writes it again)`, ...scenesShort, '',
    'part in a played scene · its code · channels · where', ...partsShort.filter(l => l.includes('plays in scenes')),
    ...(offStage.length ? [`In no played scene (${offStage.length}): ${offStage.join(', ')}.`] : []), ...(facts.length ? ['', ...facts] : []),
    ...(stale.length ? [`${stale.length} takes that play nowhere have spans that no longer follow the plan (MAP.md).`] : [])].join('\n');
  const full = [head, ...scenes, '', ...(facts.length + stale.length ? ['# What holds', ...[...facts, ...stale].map(f => `- ${f}`), ''] : []), '# Parts', ...partsFull].join('\n');
  return { full, short };
}

/** Every place a text is in the board's files, each named for what it is: a part (and where it plays), a clip (and when), a node. */
export async function whereIs(board: string, text: string): Promise<string[]> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  if (!motion || !text.trim()) return [];
  const dir = projectDir(board), needle = text.toLowerCase(), out: string[] = [], timings = new Map<string, Timing>();
  const walk = async (at: string): Promise<string[]> => (await Promise.all((await readdir(path.join(dir, at), { withFileTypes: true }).catch(() => [])).map(async e => {
    const rel = at ? `${at}/${e.name}` : e.name;
    if (e.name.startsWith('.') || rel === '_history' || rel === '_stills') return [];
    return e.isDirectory() ? walk(rel) : /\.(js|json|jsonl)$/.test(e.name) ? [rel] : [];
  }))).flat();
  const play = motion.play ?? {}, partOf = new Map<string, string>();
  for (const [t, d] of Object.entries(motion.components)) if (d.code) partOf.set(d.code.file.endsWith('/') ? d.code.file : d.code.file, t);
  for (const rel of (await walk('')).sort()) {
    const lines = (await readFile(path.join(dir, rel), 'utf8')).split('\n'), hits = lines.flatMap((l, i) => (l.toLowerCase().includes(needle) ? [i] : []));
    if (!hits.length) continue;
    const part = [...partOf].find(([f]) => rel === f || (f.endsWith('/') && rel.startsWith(f)))?.[1];
    const take = /^takes\/([^/]+)\//.exec(rel)?.[1], seq = take ? motion.sequences[take] : undefined;
    if (part) {
      const takes = Object.entries(motion.sequences).filter(([, q]) => q.instances.some(n => n.type === part)).map(([k]) => k);
      out.push(`${rel}: part ${part}, placed in ${takes.join(', ') || 'nothing'}${takes.some(k => Object.values(play).includes(k)) ? `, playing in scenes ${doc.scenes.filter(s => takes.includes(play[s.id] ?? '')).map(s => s.id).join(', ')}` : ''}`);
    } else out.push(`${rel}:`);
    for (const i of hits.slice(0, 12)) {
      let what = '';
      if (seq && /clips(\/|\.jsonl)/.test(rel)) {
        try {
          const c = JSON.parse(lines[i]) as { id: string; target: string; channel?: string };
          const tm = timings.get(take!) ?? timings.set(take!, timing(doc, motion, take!)).get(take!)!, w = tm.solved.get(c.id);
          const sc = w && seq.span && seq.span.length > 1 ? (starts(doc, seq) ?? []).filter(x => x.at <= w[0] + 1e-6).at(-1) : null;
          what = ` [clip ${c.id}: ${c.target}.${c.channel ?? '?'}${w ? ` ${w[0].toFixed(2)}–${w[1].toFixed(2)} s on ${take}'s clock${sc ? `, ${(w[0] - sc.at).toFixed(2)} s into ${sc.scene}` : ''}` : ''}]`;
        } catch { /* not a clip line */ }
      }
      out.push(`  ${i + 1}: ${lines[i].trim().slice(0, 160)}${what}`);
    }
    if (hits.length > 12) out.push(`  … ${hits.length - 12} more in ${rel}`);
    if (out.length > 200) { out.push('… more: name it more closely.'); break; }
  }
  return out;
}

/** What happens at a moment: a scene's (seconds into it, through the take that plays it) or a take's (on its clock). */
export async function atMoment(board: string, r: { scene?: string; take?: string; t: number }): Promise<string[]> {
  const doc = await readStoryboard(board), motion = await readMotion(board);
  if (!motion) throw Object.assign(new Error('No motion graph.'), { status: 404 });
  const key = r.take ?? (r.scene ? motion.play?.[r.scene] : undefined), seq = key ? motion.sequences[key] : undefined;
  if (!key || !seq) throw Object.assign(new Error(r.scene ? `No take plays ${r.scene}.` : `No take "${r.take}".`), { status: 404 });
  const offset = r.scene && seq.span && seq.span.length > 1 ? (starts(doc, seq) ?? []).find(x => x.scene === r.scene)?.at ?? 0 : 0, t = r.t + offset;
  const tm = timing(doc, motion, key), { defs } = await componentsOf(board, motion);
  const all = { ...defs, ...Object.fromEntries(Object.entries(seq.components ?? {}).map(([k, d]) => [k, { ...d, type: k }])) };
  const out = [`${key} at ${t.toFixed(2)} s on its clock${offset ? ` (${r.t} s into ${r.scene})` : ''}`];
  const live = seq.clips.filter(c => { const w = tm.solved.get(c.id); return w && w[0] <= t && t <= w[1]; });
  const next = seq.clips.filter(c => { const w = tm.solved.get(c.id); return w && w[0] > t && w[0] <= t + 1.5; });
  const line = (c: Sequence['clips'][number]) => { const w = tm.solved.get(c.id)!; return `  ${c.id}: ${c.target}.${c.channel ?? c.verb} ${w[0].toFixed(2)}–${w[1].toFixed(2)} s${c.from !== undefined || c.to !== undefined ? ` (${c.from ?? '…'} → ${c.to ?? '…'})` : ''}`; };
  out.push(live.length ? 'Playing now:' : 'Nothing playing now.', ...live.map(line));
  if (next.length) out.push('Starting within 1.5 s:', ...next.map(line));
  try {
    const frame = evaluate(seq, t, { timing: tm, defs: all as never });
    out.push('Each node (its channels, and where it stands when it is not at rest):');
    for (const l of frame.layers) {
      if (l.type === 'camera') continue;
      const ch = Object.entries(l.ch).map(([k, v]) => `${k} ${Math.round(v * 1000) / 1000}`).join(', ');
      const at = Object.entries(l.at).filter(([k, v]) => (k === 'sc' || k === 'a' ? v !== 1 : v !== 0)).map(([k, v]) => `${k} ${Math.round(Number(v) * 100) / 100}`).join(', ');
      out.push(`  ${l.id} (${l.type}): ${ch || 'no channels'}${at ? ` · at ${at}` : ''}`);
    }
  } catch (e) { out.push(`Not evaluated: ${(e as Error).message}`); }
  return out;
}
