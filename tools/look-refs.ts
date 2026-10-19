// @references to the look library in prompts (src/looks/refs.ts), resolved in the API process before a request
// reaches any engine: what each points to is added to the message it was written in, so a model reads the look, the
// version or the drawn example the director means. Installed by api-server.ts; browser clients are unchanged.
import { lookLines, styleCard } from '../src/storyboard/animatic.ts';
import type { ChatRequest } from '../src/agents/ollama.ts';
import { currentVersion, type LibraryLook, type LookVersion } from '../src/looks/library.ts';
import { findRefs, refText, type LookRef, type RefOption } from '../src/looks/refs.ts';
import { readLibraryLooks } from './look-library-store.ts';

/** References resolved in one message at most, and the code of a drawn example at most, in characters. */
const MAX_REFS = 4;
const MAX_CODE = 16_000;
const MAX_NOTES = 2500;
/** Starts the section added to a message: a message that has it is not expanded again. */
export const REFS_HEADING = '## Looks referenced with @';

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** What one reference points to, for a model; null when it points to nothing in the library. */
export function describeLookRef(ref: LookRef, looks: LibraryLook[]): string | null {
  const look = looks.find(l => l.id === ref.look);
  if (!look) return null;
  const v: LookVersion | undefined = ref.version ? look.versions.find(x => x.id === ref.version) : currentVersion(look);
  if (!v) return `### ${ref.raw}\n"${look.name}" has no version ${ref.version}: its versions are ${look.versions.map(x => x.id).join(', ')}.`;
  const at = refText(look.id, v.id), spec = v.spec ? lookLines(v.spec, []).join('\n') : '';
  if (!ref.app) {
    return [
      `### ${ref.raw}: the look "${look.name}", version ${v.id}${ref.version ? '' : ' (its current one)'}`,
      v.notes.trim() ? `Its art direction:\n${clip(v.notes.trim(), MAX_NOTES)}` : 'No art direction in words: its parts and drawing are the look.',
      spec ? `Its parts:\n${spec}` : '',
      v.sketch?.style ? styleCard(v.sketch.style) : '',
      v.applications.length ? `Its showcase, each one referable as written:\n${v.applications.map(a => `- ${refText(look.id, v.id, a.id)}: ${a.title} (${a.perspective}, ${a.domain}): ${a.brief}`).join('\n')}` : '',
    ].filter(Boolean).join('\n\n');
  }
  const a = v.applications.find(x => x.id === ref.app);
  if (!a) return `### ${ref.raw}\n"${look.name}" ${v.id} has no example "${ref.app}": its examples are ${v.applications.map(x => refText(look.id, v.id, x.id)).join(', ') || 'none yet'}.`;
  const code = v.sketch?.scenes[a.id];
  return [
    `### ${ref.raw}: "${a.title}", an example of the look "${look.name}" ${v.id} (${at})`,
    `What it shows: ${a.brief} Seen as: ${a.perspective}. From: ${a.domain}. ${a.d} s.${a.beats.length ? `\nBeats: ${a.beats.map(([t, w]) => `${t}s ${w}`).join('; ')}` : ''}${a.type?.length ? `\nWords on screen: ${a.type.map(([, w]) => `"${w}"`).join(', ')}` : ''}`,
    v.notes.trim() ? `The look's art direction:\n${clip(v.notes.trim(), MAX_NOTES)}` : '',
    v.spec?.signatures.length ? `What makes it this look:\n${v.spec.signatures.map(s => `- ${s}`).join('\n')}` : '',
    code ? [
      `How it is drawn: draw(c, s, d) in 2D canvas code, on the look's own style (whose helpers it calls):`,
      styleCard(v.sketch!.style),
      `\`\`\`js\n${clip(code, MAX_CODE)}\n\`\`\``,
    ].filter(Boolean).join('\n\n') : 'It is not drawn yet: only its plan above.',
  ].filter(Boolean).join('\n\n');
}

/** A message's text with the section for its references added, or as it is when it has none that resolve. */
export function expandText(text: string, looks: LibraryLook[]): string {
  if (text.includes(REFS_HEADING)) return text;
  const parts = findRefs(text).slice(0, MAX_REFS).flatMap(r => describeLookRef(r, looks) ?? []);
  if (!parts.length) return text;
  return [
    text,
    `${REFS_HEADING}
The director points to these from the studio's look library, each by its @reference in the text above. Take from each what the text asks for: its palette, line, texture, type, composition or motion, or the way it shows a thing. A drawn example's code runs on that look's own style: take how it draws, and call only helpers that the style you write on defines.`,
    ...parts,
  ].join('\n\n');
}

/** The request with the references in its user messages resolved: read from the library once per request that has any. */
export async function expandLookRefs(req: ChatRequest): Promise<ChatRequest> {
  if (!req.messages.some(m => m.role === 'user' && !m.content.includes(REFS_HEADING) && findRefs(m.content).length)) return req;
  const looks = await readLibraryLooks().catch(() => [] as LibraryLook[]);
  if (!looks.length) return req;
  return { ...req, messages: req.messages.map(m => (m.role === 'user' ? { ...m, content: expandText(m.content, looks) } : m)) };
}

/** Every reference the page can offer: each look, each version, and each example of a drawn or current version. */
export async function listRefs(): Promise<RefOption[]> {
  const out: RefOption[] = [];
  for (const look of await readLibraryLooks()) {
    const current = currentVersion(look);
    out.push({ ref: refText(look.id), label: `${look.name}${current ? ` (${current.id})` : ''}`, kind: 'look' });
    for (const v of look.versions) {
      out.push({ ref: refText(look.id, v.id), label: `${look.name} ${v.id}`, kind: 'version' });
      if (v.sketch || v.id === current?.id) for (const a of v.applications) out.push({ ref: refText(look.id, v.id, a.id), label: `${look.name} ${v.id} · ${a.title}`, kind: 'example' });
    }
  }
  return out;
}

