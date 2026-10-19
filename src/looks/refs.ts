// References to the look library in a prompt: @look (its current version), @look/v2 (that version) and
// @look/v2/example (one application of its showcase, as drawn). Typed or pasted in any prompt, they are resolved in
// the API process before the request reaches the model (tools/look-refs.ts): the model reads what each points to.

/** One reference in a text, as written. */
export interface LookRef { raw: string; look: string; version?: string; app?: string }

/** @look[/vN[/example]], not inside a word or an address (name@mail.com is not one). */
const REF = /(?<![\w.@/-])@([a-z0-9][a-z0-9-]{1,47})(?:\/(v\d{1,4})(?:\/([a-z0-9][a-z0-9-]{0,47}))?)?(?![\w/-])/g;

/** A reference as written: what the page copies and offers. */
export const refText = (look: string, version?: string, app?: string) => `@${look}${version ? `/${version}${app ? `/${app}` : ''}` : ''}`;

/** The references in a text, each once, in the order first written. */
export function findRefs(text: string): LookRef[] {
  const seen = new Set<string>(), out: LookRef[] = [];
  for (const m of text.matchAll(REF)) {
    if (seen.has(m[0])) continue;
    seen.add(m[0]);
    out.push({ raw: m[0], look: m[1], ...(m[2] && { version: m[2] }), ...(m[3] && { app: m[3] }) });
  }
  return out;
}

/** What a reference can be completed to, as the page lists them (GET /api/library/refs). */
export interface RefOption {
  ref: string;
  /** "Tech v2 · The gate picks experts" */
  label: string;
  kind: 'look' | 'version' | 'example';
}

/** The partial reference just before the caret (after an @), or null when the caret is not in one; the chat's own (@board:…, @t:…) included. */
export function refAtCaret(text: string, caret: number): { start: number; query: string } | null {
  const m = /(?:^|[^\w.@/-])@([a-z0-9/:._-]{0,100})$/i.exec(text.slice(0, caret));
  return m ? { start: caret - m[1].length - 1, query: m[1].toLowerCase() } : null;
}
