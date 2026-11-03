// Searching one storyboard whole (mcp/chat-server.ts, grep): every place a thing is named across the video, in the
// plan's every field (beats, what a scene keeps, what it assumes and establishes, its link to the next), in the
// chapters' themes, in each scene's drawing and in the look's shared code, so a change to one scene can be followed
// to every other scene that depends on it.
import { draftLines, scriptOf } from '../../src/storyboard/graph-plan.ts';
import { timeText } from '../../src/chat/types.ts';
import { ownCode } from '../../src/storyboard/shared-code.ts';
import { beatsOf, partText, sceneLookOf, type Look2D, type StoryboardDoc, type StoryScene } from '../../src/storyboard/types.ts';

export interface GrepOptions {
  /** Where to look: the plan (and chapter themes), the drawings (and shared code), or both. */
  in?: 'plan' | 'code' | 'all';
  /** Only these scenes (ids); left out, every scene. */
  scenes?: string[];
  /** The most characters the answer holds. */
  limit?: number;
}

const AROUND = 90;

/** The pattern as a case-blind regex: "Meta | Llama" means either; one that is not a valid regex is taken as text. */
export function grepPattern(pattern: string): RegExp {
  const p = pattern.trim().replace(/\s*\|\s*/g, '|');
  try { return new RegExp(p, 'i'); } catch { return new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
}

/** Where the pattern is in a text: the stretch around its first match, on one line. */
function around(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  if (!m) return null;
  const a = Math.max(0, m.index - AROUND), z = Math.min(text.length, m.index + m[0].length + AROUND);
  return `${a > 0 ? '…' : ''}${text.slice(a, z).replace(/\s+/g, ' ').trim()}${z < text.length ? '…' : ''}`;
}

/** A scene's plan as named fields, each a list of entries: what an edit_scene changes, and the words it reads by. */
function planFields(s: StoryScene): [string, string[]][] {
  const cues = (list: [number, string, ...unknown[]][] | undefined) => (list ?? []).map(([t, what]) => `${+t.toFixed(2)} s: ${what}`);
  const beats = beatsOf(s);
  // a scene planned as a graph (MG-20): its narration with tags and the things on screen are its whole plan
  if (s.draft) return [['title', [s.title, s.short ?? ''].filter(Boolean)], ['script', [scriptOf(s)]], ['nodes', draftLines(s)], ['sfx', cues(s.sfx)]];
  return [
    ['title', [s.title, s.short ?? ''].filter(Boolean)],
    ['narration', s.narration.map(n => `${n.id}: ${partText(n)}`)],
    ['beats', beats.length ? cues(beats) : s.visuals ?? []],
    ['type', s.type?.length ? cues(s.type) : s.onScreen ?? []],
    ['sfx', cues(s.sfx)],
    ['keep', s.keep ?? []],
    ['purpose', s.purpose ? [s.purpose] : []],
    ['assumes', s.assumes ?? []],
    ['establishes', s.establishes ?? []],
    ['link', s.link ? [s.link] : []],
    ['composition', s.composition ? [s.composition] : []],
    ['motion', s.motion ?? []],
    ['camera', s.camera ? [Object.values(s.camera).filter(Boolean).join(' · ')] : []],
  ];
}

/** The lines of code that have the pattern, numbered as the chat reads code (read with lines). */
function codeHits(code: string, re: RegExp, most = 8): string[] {
  const hits: string[] = [];
  code.split('\n').forEach((line, i) => {
    if (!re.test(line)) return;
    hits.push(`line ${i + 1}: ${around(line, re)}`);
  });
  return hits.length > most ? [...hits.slice(0, most), `…and ${hits.length - most} more lines (read it with code: true and find)`] : hits;
}

/** Every place across the storyboard the pattern is found, scene by scene in the video's order. */
export function grepBoard(doc: StoryboardDoc, pattern: string, o: GrepOptions = {}): string {
  const re = grepPattern(pattern), where = o.in ?? 'all', limit = o.limit ?? 30_000;
  const plan = where !== 'code', code = where !== 'plan';
  const wanted = o.scenes?.length ? new Set(o.scenes) : null;
  const blocks: string[] = [], looks = new Map<string, Look2D>();
  let places = 0, scenes = 0;
  doc.scenes.forEach((s, i) => {
    const look = sceneLookOf(doc, s.id);
    if (look && !look.graph) looks.set(look.id, look);
    if (wanted && !wanted.has(s.id)) return;
    const rows: string[] = [];
    if (plan) for (const [field, entries] of planFields(s)) for (const e of entries) {
      const hit = around(e, re);
      if (hit) rows.push(`  ${field}: ${hit}`);
    }
    const drawn = look?.scenes[s.id]?.code;
    if (code && drawn) for (const h of codeHits(ownCode(drawn), re)) rows.push(`  drawing ${h}`);
    if (!rows.length) return;
    scenes++; places += rows.length;
    const ch = doc.chapters.find(c => c.id === s.chapter);
    blocks.push(`#${i + 1} @board:${doc.id}/${s.id} "${s.title}" (${ch ? `chapter "${ch.title}", ` : ''}${timeText(s.start)}${drawn ? ', drawn' : ''})\n${rows.join('\n')}`);
  });
  if (plan && !wanted) for (const ch of doc.chapters) {
    const theme = doc.themes?.[ch.id], hit = theme && around([theme.brief, ...theme.colours.map(c => `${c.hex} ${c.means}`)].join(' · '), re);
    if (hit) { places++; blocks.push(`Chapter "${ch.title}" (${ch.id}), its theme: ${hit}`); }
  }
  if (code) for (const look of looks.values()) for (const [id, shared] of Object.entries(look.shared ?? {})) {
    const hits = codeHits(shared.code, re);
    if (hits.length) { places += hits.length; blocks.push(`Shared code "${id}" of ${look.name} (read {ref: "@board:${doc.id}", shared: "${id}"}):\n${hits.map(h => `  ${h}`).join('\n')}`); }
  }
  if (!blocks.length) return `Nothing in @board:${doc.id} ${where === 'plan' ? 'plan' : where === 'code' ? 'drawings' : 'plan or drawings'} matches "${pattern}".`;
  const head = `"${pattern}" in @board:${doc.id}: ${places} places in ${scenes} scene${scenes === 1 ? '' : 's'}${blocks.length > scenes ? ' and beyond them' : ''}.`;
  let out = head;
  for (const [n, b] of blocks.entries()) {
    if (out.length + b.length + 2 > limit) { out += `\n\n…${blocks.length - n} more blocks left out: narrow it with scenes, or in: "plan" or "code".`; break; }
    out += `\n\n${b}`;
  }
  return out;
}
