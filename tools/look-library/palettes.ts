// Other palettes for a drawn look, in one text call: each maps every colour of the style's P to a new one, so the
// page previews it at once by recolouring the drawing (src/looks/recolor.ts), and keeping one makes the next version
// with its drawing recoloured, nothing drawn again.
import { extractJson } from '../../src/storyboard/generate.ts';
import type { ChatClient, ChatMessage } from '../../src/agents/ollama.ts';
import type { LibraryLook, LookJob, LookRunRequest } from '../../src/looks/library.ts';
import { normalizePalettes, paletteColors, palettesPrompt, PALETTES_PROPOSED, PALETTES_SYSTEM, recolorSketch, recolorSpec, type LookPalette } from '../../src/looks/recolor.ts';
import { branchVersion, updateLibraryLook, versionOf } from '../look-library-store.ts';
import { hold } from '../busy.ts';
import { fail } from '../http.ts';
import { begin, clientFor, end, publicJob } from './runs.ts';

/** Palettes a version keeps: the newest proposals, older ones dropped past this. */
export const KEEP_PALETTES = 24;

export interface PalettesInput extends LookRunRequest {
  look: LibraryLook;
  version: string;
  ask?: string;
  client?: ChatClient;
}

/** Propose other palettes for a drawn version and keep them on it, newest first. */
export function startPalettes(input: PalettesInput): LookJob {
  const { look } = input, v = versionOf(look, input.version);
  if (!v.sketch) throw fail(400, `${v.id} is not drawn yet: draw it in 2D first.`);
  const colors = paletteColors(v.sketch.style);
  if (!colors.length) throw fail(400, `${v.id}'s style has no palette P to recolour.`);
  const current = begin(look, v.id, 'palettes', input);
  const client = input.client ?? clientFor(input, true);

  hold((async () => {
    const messages: ChatMessage[] = [
      { role: 'system', content: PALETTES_SYSTEM },
      { role: 'user', content: palettesPrompt({ name: look.name, notes: v.notes, colors, had: v.palettes ?? [], ask: input.ask, count: PALETTES_PROPOSED }) },
    ];
    for (let attempt = 1; attempt <= 2; attempt++) {
      current.phase = 'thinking';
      const reply = await client.chat({
        model: input.model, messages, signal: current.controller.signal, temperature: 0.9, numCtx: 16_384, numPredict: 4_000,
        reasoningEffort: 'low',
        onStatus: s => { current.phase = s === 'writing' ? 'writing' : 'thinking'; },
        onToken: () => { current.phase = 'writing'; },
      });
      current.cost += reply.cost ?? 0;
      let problem: string;
      try {
        const made = normalizePalettes(extractJson(reply.content), colors);
        if (made.length) {
          await updateLibraryLook(look.id, l => ({
            ...l, versions: l.versions.map(x => x.id !== v.id ? x : { ...x, palettes: [...made, ...(x.palettes ?? [])].slice(0, KEEP_PALETTES) }),
          }));
          return end(current, { ok: true });
        }
        problem = 'It has no palette mapping most of the colours.';
      } catch (e) {
        problem = (e as Error).message;
      }
      if (attempt === 2) throw new Error(`The palettes could not be used: ${problem}`);
      messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply could not be used: ${problem} Reply again with JSON only, as asked.` });
    }
  })().catch(e => end(current, { ok: false, error: current.controller.signal.aborted ? 'Stopped.' : (e as Error).message })));
  return publicJob(current);
}

/**
 * The next version of a drawn one in a palette: its drawing (style and every scene) and its spec's palette
 * recoloured, and its words told the colours changed, so a later redraw keeps them. Nothing is drawn again.
 */
export function keepPalette(look: LibraryLook, version: string, palette: LookPalette): Promise<LibraryLook> {
  return updateLibraryLook(look.id, l => {
    const from = versionOf(l, version);
    if (!from.sketch) throw fail(400, `${from.id} is not drawn yet.`);
    const made = branchVersion(l, from, { keepSketch: true, ask: `Palette: ${palette.name}` });
    const colors = paletteColors(from.sketch.style);
    const words = `Palette: ${palette.name}${palette.mood ? ` (${palette.mood.replace(/\.$/, '').replace(/^./, ch => ch.toLowerCase())})` : ''}. The colours are now ${colors.map(c => `${palette.colors[c.hex] ?? c.hex} for ${c.names[0]}`).join(', ')}: where the words above name a colour, the colour in that role here is meant.`;
    return {
      ...made.look,
      versions: made.look.versions.map(x => x.id !== made.version.id ? x : {
        ...x,
        notes: `${x.notes.trim()}\n\n${words}`,
        ...(x.spec && { spec: recolorSpec(x.spec, palette.colors) }),
        sketch: { ...recolorSketch(from.sketch!, palette.colors), at: Date.now(), failed: [] },
      }),
    };
  });
}
