// A Markdown document attached to a new storyboard as its source, in the shape a PowerPoint deck is attached in: each
// heading's section is a "slide" (its title, its list items, its text), so the brief's fill, the slides preview and
// every prompt that reads a deck read it too. The planner gets the document itself, whole, rather than the outline.
import type { PresentationAttachment, PresentationSlide } from './types.ts';

/** The most of a document a prompt carries: a long one is cut, and says so. */
export const MAX_MARKDOWN_CHARS = 120_000;
export const isMarkdownFile = (name: string) => /\.(md|markdown)$/i.test(name);
const plain = (s: string) => s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]+/g, '').trim();

export function parseMarkdown(source: string, filename = 'document.md'): PresentationAttachment {
  const text = source.replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  if (!text) throw new Error('The Markdown file is empty.');
  const sections: { title: string; lines: string[] }[] = [];
  let fence = false;
  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const heading = !fence && /^(#{1,3})\s+(.+?)\s*#*$/.exec(line);
    if (heading) sections.push({ title: plain(heading[2]), lines: [] });
    else {
      if (!sections.length) sections.push({ title: '', lines: [] });
      sections.at(-1)!.lines.push(line);
    }
  }
  const name = filename.replace(/\.(md|markdown)$/i, '');
  const slides: PresentationSlide[] = sections
    .filter(s => s.title || s.lines.some(l => l.trim()))
    .map((s, i) => {
      const body = s.lines.join('\n').trim();
      const bullets = s.lines.flatMap(l => { const m = /^\s*(?:[-*+]|\d+[.)])\s+(.+)/.exec(l); return m ? [plain(m[1])] : []; }).filter(Boolean);
      return { number: i + 1, title: s.title || (i ? `Section ${i + 1}` : name), bullets, text: body };
    });
  const cut = text.length > MAX_MARKDOWN_CHARS;
  return {
    kind: 'markdown', filename, slideCount: slides.length, slides,
    summaryText: `${cut ? text.slice(0, MAX_MARKDOWN_CHARS) : text}${cut ? `\n\n[The document goes on: ${text.length - MAX_MARKDOWN_CHARS} more characters left out.]` : ''}`,
  };
}

/** How a prompt names the attached source. */
export function sourceHeading(p: PresentationAttachment): string {
  return p.kind === 'markdown'
    ? `ATTACHED MARKDOWN DOCUMENT ("${p.filename}", ${p.slideCount} section${p.slideCount === 1 ? '' : 's'})`
    : `ATTACHED POWERPOINT PRESENTATION ("${p.filename}", ${p.slideCount} slides)`;
}
