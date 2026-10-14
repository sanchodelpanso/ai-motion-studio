// A try's setup in one call, where the look has a style already (its library showcase's): how each thing the tried
// scenes show is depicted, and how those scenes are framed (the direction, as JSON), with the helpers that draw those
// things written on top of the look's style (as code). Deciding a depiction and drawing it are one decision, so they
// are one call; the director's own call stays for producing, where the cuts between every scene are planned.
import { additionRules, styleBaseSection } from './animatic.ts';
import { DIRECTOR_SYSTEM, directionReplySchema, directorPrompt, type DirectedLook, type DirectionScope } from './direction.ts';
import type { StoryboardDoc } from './types.ts';

export function setupPrompt({ doc, look, scope, base }: { doc: StoryboardDoc; look: DirectedLook; scope: DirectionScope; base: string }): string {
  return [
    `# How to direct\n${DIRECTOR_SYSTEM.replace(/\n*Reply with one JSON object, nothing else\.\s*$/, '')}`,
    directorPrompt(doc, look, { ...scope, reply: false }),
    styleBaseSection(base),
    `## Reply
Two fenced blocks, nothing else.
1. \`\`\`json: the direction.
${directionReplySchema(doc, scope)}
2. \`\`\`js: what is added to the style, run after it:
${additionRules('One helper per thing in your vocabulary, drawn as you depict it')}`,
  ].join('\n\n');
}

/** The reply's two blocks: the direction's JSON and the style addition's code, each when it is there. */
export function splitSetupReply(text: string): { json?: unknown; code?: string } {
  const blocks = [...text.matchAll(/```([a-zA-Z]*)[^\n]*\n([\s\S]*?)```/g)].map(m => ({ lang: m[1].toLowerCase(), body: m[2].trim() }));
  const isJson = (b: { lang: string; body: string }) => b.lang === 'json' || (!b.lang && b.body.startsWith('{'));
  const j = blocks.find(isJson), c = blocks.find(b => !isJson(b) && (b.lang === 'js' || b.lang === 'javascript' || !b.lang));
  let json: unknown;
  if (j) { try { json = JSON.parse(j.body); } catch { /* sent back */ } }
  return { ...(json !== undefined && { json }), ...(c && { code: c.body }) };
}
