// The last pass over a look's objects, by a model, on what the scan and the creator left: the drawing functions in no
// family, kind or group, and the drawing each scene's draw paints inline. It suggests groups of those that draw one
// thing (or which group, family or kind each joins), and names what the inline drawing is. Nothing is merged or
// rewritten: the suggestions go into the marks as suggested, for the creator to accept or throw away.
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import type { ObjectGroup, ObjectMarks, ObjectScan, InlineSuggestion, ScanVariant, SuggestRequest } from '../../src/storyboard/object-scan.ts';
import { extractJson } from '../../src/storyboard/generate.ts';
import type { ObjectsJob } from '../../src/storyboard/canvas-objects.ts';
import { fail } from '../http.ts';
import { changeMarks, readMarks } from './marks.ts';
import { FIND_BATCH, REPAIRS, clientFor, launch, lookFor } from './runs.ts';
import { readScan } from './scan.ts';

const SYSTEM = `You keep the drawings of a 2D explainer video consistent. Its scenes are JavaScript drawing with the HTML Canvas 2D API, and the same thing (a card, a chip, a logo tile, a tower) is often drawn by several functions written apart, at other sizes, with or without a shadow. A parser has already put exact and near copies together; you are shown what it could not place. Say which of these draw the same thing, so they can be made one object, and what the drawing that no function holds is. Be strict: the same thing means a viewer would see one object drawn twice, not two things that merely share a shape. Reply with JSON only.`;

/** What the scan and the marks leave: drawing functions in no family, kind or group, not left alone, and not helpers. */
export function leftovers(scan: ObjectScan, marks: ObjectMarks): ScanVariant[] {
  const placed = new Set([...scan.families.flatMap(f => f.variants), ...scan.kinds.flatMap(k => k.variants)]);
  const marked = new Set([...marks.groups.filter(g => g.status !== 'suggested').flatMap(g => g.members), ...marks.leave]);
  const drawing = new Set(scan.functions.filter(f => f.draws).map(f => f.id));
  const traced = new Set(Object.values(scan.trace ?? {}).flatMap(t => Object.keys(t.fns)));
  return scan.variants.filter(v => !placed.has(v.hash) && !v.helper && v.functions.some(f => drawing.has(f)) && !v.functions.some(f => marked.has(f))
    && (v.scenes.length || v.functions.some(f => traced.has(f))));
}

/** How a variant was drawn, in a few words: its largest size and its shadow. */
function drawnAs(scan: ObjectScan, v: ScanVariant) {
  let best: { w: number; h: number; shadow: number } | null = null;
  for (const t of Object.values(scan.trace ?? {})) for (const f of v.functions) {
    const got = t.fns[f];
    if (got && (!best || got.size[0] * got.size[1] > best.w * best.h)) best = { w: got.size[0], h: got.size[1], shadow: got.shadow };
  }
  return best ? `drawn ${best.w}×${best.h} px, ${best.shadow >= .5 ? 'with' : 'no'} shadow` : 'not seen drawn';
}

/** Start the last pass. `client` stands in for the engine in tests. */
export async function startSuggestJob(board: string, input: SuggestRequest, client: ChatClient = clientFor(input.engine, input.effort)): Promise<ObjectsJob> {
  const ready = await lookFor(board, input.look), { doc, look } = ready;
  const scan = await readScan(board, look.id);
  if (!scan) throw fail(409, 'Scan the code first.');
  const marks = await readMarks(board, look.id), rest = leftovers(scan, marks);
  const inline = scan.inline.filter(i => look.scenes[i.scene]?.code);
  if (!rest.length && !inline.length) throw fail(400, 'Nothing is left to look at: every drawing function is in a family, a kind or a group.');
  return launch('suggest', board, ready, inline.map(i => i.scene), input, client, `Suggesting for ${rest.length} drawing functions and ${inline.length} scenes' inline drawing`, async ({ current, say, chat, signal }) => {
    const known = [
      ...marks.groups.filter(g => g.status !== 'suggested').map(g => `- group "${g.name}"${g.means ? `: ${g.means}` : ''}`),
      ...scan.families.map(f => `- family "${f.label}" (${f.names.slice(0, 6).join(', ')})`),
      ...scan.kinds.map(k => `- kind "${k.kind}" (${k.names.slice(0, 8).join(', ')}${k.names.length > 8 ? '…' : ''})`),
    ].join('\n');
    const keys = new Map(rest.map((v, i) => [`v${i + 1}`, v]));
    const ask = async (prompt: string, list: string) => {
      let messages: ChatMessage[] = [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }];
      for (let attempt = 0; ; attempt++) {
        const content = await chat(messages, 16_000);
        try { const got = (extractJson(content) as Record<string, unknown>)[list]; if (Array.isArray(got)) return got as Record<string, unknown>[]; throw new Error(`no "${list}" list`); }
        catch (e) {
          if (attempt >= REPAIRS) { say(`A reply could not be read: ${(e as Error).message}`, 'warn'); return []; }
          messages = [...messages, { role: 'assistant', content }, { role: 'user', content: `That could not be read (${(e as Error).message}). Reply with the whole JSON object again.` }];
        }
        if (signal.aborted) throw new Error('Stopped.');
      }
    };

    // The functions, in parts that fit one call.
    const groups: ObjectGroup[] = [], entries = [...keys.entries()].map(([k, v]) => `### ${k}: ${v.names.join(', ')} · ${v.scenes.length} scenes · ${drawnAs(scan, v)}\n${v.code.slice(0, 900)}${v.code.length > 900 ? '\n…' : ''}`);
    const parts: string[][] = [];
    for (const e of entries) { const last = parts.at(-1); if (last && last.join('\n').length + e.length < FIND_BATCH) last.push(e); else parts.push([e]); }
    for (const [k, part] of parts.entries()) {
      say(`Reading ${part.length} drawing functions no family holds${parts.length > 1 ? ` (part ${k + 1} of ${parts.length})` : ''}…`);
      const got = await ask(`What the video already has as one thing each:\n${known}\n\nDrawing functions no family, kind or group holds, each with its key:\n\n${part.join('\n\n')}\n\nGroup those that draw the same thing, and say for any (a group, or one alone) the group, family or kind above it is the same thing as. Leave out every function that is a thing of its own.\n{"groups": [{"name": "camelCaseName", "means": "what it is, in a line", "members": ["v3", "v17"], "joins": "a name from the list above, or empty"}]}`, 'groups');
      for (const g of got) {
        const members = (Array.isArray(g.members) ? g.members : []).map(m => keys.get(String(m))).filter((v): v is ScanVariant => !!v);
        const joins = typeof g.joins === 'string' ? g.joins.trim() : '';
        if (!members.length || (members.length < 2 && !joins)) continue;
        // Joining a family brings its variants into the group, to be made one with it.
        const family = scan.families.find(f => f.label === joins), withFamily = family ? scan.variants.filter(v => family.variants.includes(v.hash)) : [];
        groups.push({
          id: `s${Date.now().toString(36)}${groups.length}`, name: String(joins && !scan.kinds.some(x => x.kind === joins) ? joins : g.name ?? 'thing').slice(0, 80),
          means: String(g.means ?? '').slice(0, 300), members: [...new Set([...members, ...withFamily].flatMap(v => v.functions))], from: 'model', status: 'suggested', at: Date.now(),
        });
      }
      if (signal.aborted) throw new Error('Stopped.');
    }

    // The inline drawing, scene by scene, its runs of painting lines with a little around each.
    const named: InlineSuggestion[] = [], runs: string[] = [];
    for (const i of inline) {
      const lines = look.scenes[i.scene].code.split('\n');
      const text = i.runs.slice(0, 12).map(([a, b]) => `lines ${a}–${b}:\n${lines.slice(Math.max(0, a - 3), Math.min(lines.length, b + 1, a + 40)).join('\n')}`).join('\n');
      runs.push(`### scene ${i.scene} (${doc.scenes.find(s => s.id === i.scene)?.title ?? ''})\n${text}`);
    }
    const inlineParts: string[][] = [];
    for (const r of runs) { const last = inlineParts.at(-1); if (last && last.join('\n').length + r.length < FIND_BATCH) last.push(r); else inlineParts.push([r]); }
    const names = rest.map(v => v.names[0]).concat(scan.families.map(f => f.label)).slice(0, 400).join(', ');
    for (const [k, part] of inlineParts.entries()) {
      say(`Reading the drawing scenes paint inline${inlineParts.length > 1 ? ` (part ${k + 1} of ${inlineParts.length})` : ''}…`);
      const got = await ask(`Drawing that each scene's draw function paints itself, outside any function, by its lines:\n\n${part.join('\n\n')}\n\nName each run of lines that draws a recognisable thing (a card, a chip, a label tag, a logo tile), not backgrounds, connectors or one-off layout. Say if it is the same thing as one of these functions: ${names}.\n{"inline": [{"scene": "scene id", "lines": [from, to], "name": "camelCaseName", "means": "what it is, in a line", "sameAs": "a function name above, or empty"}]}`, 'inline');
      for (const x of got) {
        const lines = Array.isArray(x.lines) ? x.lines.map(Number) : [];
        if (typeof x.scene !== 'string' || !inline.some(i => i.scene === x.scene) || lines.length !== 2 || !lines.every(Number.isInteger)) continue;
        named.push({ scene: x.scene, lines: [lines[0], lines[1]], name: String(x.name ?? 'thing').slice(0, 80), means: String(x.means ?? '').slice(0, 300), ...(typeof x.sameAs === 'string' && x.sameAs.trim() && { sameAs: x.sameAs.trim().slice(0, 120) }) });
      }
      if (signal.aborted) throw new Error('Stopped.');
    }

    await changeMarks(board, look.id, m => ({ ...m, groups: [...m.groups.filter(g => g.status !== 'suggested'), ...groups], inline: named }));
    current.found = groups.map(g => g.name);
    say(`Suggested ${groups.length} group${groups.length === 1 ? '' : 's'} and named ${named.length} pieces of inline drawing: accept or throw away each in Marked.`, 'ok');
  });
}
