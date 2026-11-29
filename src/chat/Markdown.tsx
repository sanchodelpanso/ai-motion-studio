// The chat's answers as the page shows them: the little Markdown a model writes (paragraphs, lists, headings, code,
// bold, links), built as elements rather than HTML, and every @reference a chip that goes to what it names.
import type { ReactNode } from 'react';
import { findChatRefs, type ChatRef } from './refs.ts';
import { chatGoto } from './context.ts';
import { timeText } from './types.ts';
import { perspectiveOf } from '../looks/perspectives.ts';
import { openPerspectives } from '../looks/PerspectiveOverview.tsx';

/** Where a reference goes: on the storyboard open, to its scene or moment; anywhere else, to its page. A perspective opens the overview of them all, at it. */
export function follow(ref: ChatRef, here?: string) {
  if (ref.kind === 'perspective') return openPerspectives(ref.perspective);
  if (ref.kind === 'look') return void (location.href = `/looks.html?look=${encodeURIComponent(ref.look)}`);
  if (ref.kind === 'machine') return void (location.href = `/looks.html#machines`);
  const board = ref.kind === 'range' || ref.kind === 'asset' ? ref.board ?? here : ref.board;
  if (!board) return;
  const scene = ref.kind === 'scene' ? ref.scene : undefined, time = ref.kind === 'range' ? ref.from : undefined, asset = ref.kind === 'asset' ? ref.asset : undefined;
  const note = ref.kind === 'note' ? ref.note : undefined;
  if (board === here && (scene || time !== undefined || asset || note)) return chatGoto({ board, ...(scene && { scene }), ...(time !== undefined && { time }), ...(asset && { asset }), ...(note && { note }) });
  const url = new URL('/storyboard.html', location.origin);
  url.searchParams.set('board', board);
  if (scene) url.searchParams.set('scene', scene);
  if (time !== undefined) url.searchParams.set('t', String(time));
  if (note) url.searchParams.set('note', String(note));
  if (asset) { url.searchParams.set('tab', 'assets'); url.searchParams.set('asset', asset); }
  location.href = url.toString();
}

/** A reference, short: another storyboard's name only where it is not the one the chat is on. */
function chipText(r: ChatRef, here?: string): string {
  const of = (board?: string) => (board && board !== here ? `${board} · ` : '');
  if (r.kind === 'scene') return r.scene;
  if (r.kind === 'board') return r.board;
  if (r.kind === 'assets') return `${of(r.board)}assets`;
  if (r.kind === 'asset') return `${of(r.board)}${r.asset}`;
  if (r.kind === 'note') return `${of(r.board)}note ${r.note}`;
  if (r.kind === 'finding') return `${of(r.board)}comment`;
  if (r.kind === 'range') return `${of(r.board)}${timeText(r.from)}${r.to > r.from ? `–${timeText(r.to)}` : ''}`;
  if (r.kind === 'machine') return r.machine;
  if (r.kind === 'perspective') return perspectiveOf(r.perspective)?.name ?? r.perspective;
  return r.raw.slice(1);
}

/** A reference, short, that goes to what it names; text, not a button, so an answer can be selected and copied whole. */
export function RefChip({ r, here }: { r: ChatRef; here?: string }) {
  return <span role="link" tabIndex={0} className={`chat-ref chat-ref-${r.kind}`} title={r.raw} data-ref={r.raw}
    onClick={() => { if (!window.getSelection()?.toString()) follow(r, here); }}
    onKeyDown={e => { if (e.key === 'Enter') follow(r, here); }}>{chipText(r, here)}</span>;
}

/**
 * What is copied from the conversation: its text, each reference written out whole (@board:…/scene), so it pastes
 * into a message as one that works.
 */
export function copyWithRefs(e: React.ClipboardEvent) {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) return;
  const box = document.createElement('div');
  for (let i = 0; i < sel.rangeCount; i++) box.appendChild(sel.getRangeAt(i).cloneContents());
  const chips = box.querySelectorAll<HTMLElement>('[data-ref]');
  if (!chips.length) return;
  chips.forEach(c => { c.textContent = c.dataset.ref ?? c.textContent; });
  // Laid out off screen for a moment, so its text keeps the lines and paragraphs it shows.
  Object.assign(box.style, { position: 'fixed', left: '-10000px', top: '0', whiteSpace: 'pre-wrap', width: '440px' });
  document.body.appendChild(box);
  const text = box.innerText;
  box.remove();
  e.clipboardData.setData('text/plain', text);
  e.preventDefault();
}

const INLINE = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[[^\]\n]+\]\((?:https?:\/\/|\/)[^)\s]+\))|((?<![\w.@/-])@[^\s,;!?()"'`<>]+)/g;

/** A line's inline marks and references. */
export function inline(text: string, here?: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0, k = 0;
  for (const m of text.matchAll(INLINE)) {
    const at = m.index!;
    if (at > last) out.push(text.slice(last, at));
    const [all, code, bold, link, ref] = m;
    if (code) out.push(<code key={k++}>{code.slice(1, -1)}</code>);
    else if (bold) out.push(<strong key={k++}>{inline(bold.slice(2, -2), here)}</strong>);
    else if (link) {
      const lm = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(link)!;
      out.push(<a key={k++} href={lm[2]} target={lm[2].startsWith('/') ? undefined : '_blank'} rel="noreferrer">{lm[1]}</a>);
    } else if (ref) {
      // A sentence's punctuation after a reference is not part of it.
      const bare = ref.replace(/[.:,]+$/, ''), r = findChatRefs(bare)[0];
      if (r) { out.push(<RefChip key={k++} r={r} here={here} />); if (ref.length > r.raw.length) out.push(ref.slice(r.raw.length)); }
      else out.push(all);
    }
    last = at + all.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** A model's answer, block by block. */
export function Markdown({ text, here }: { text: string; here?: string }) {
  const blocks: ReactNode[] = [], lines = text.replace(/\r/g, '').split('\n');
  let i = 0, k = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^```/.test(l)) {
      const body: string[] = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) body.push(lines[i]);
      i++;
      blocks.push(<pre key={k++}><code>{body.join('\n')}</code></pre>);
    } else if (/^#{1,6}\s/.test(l)) {
      blocks.push(<h4 key={k++}>{inline(l.replace(/^#+\s*/, ''), here)}</h4>); i++;
    } else if (/^\s*(?:[-*•]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l), items: string[] = [];
      for (; i < lines.length && /^\s*(?:[-*•]|\d+[.)])\s+/.test(lines[i]); i++) items.push(lines[i].replace(/^\s*(?:[-*•]|\d+[.)])\s+/, ''));
      const list = items.map((t, j) => <li key={j}>{inline(t, here)}</li>);
      blocks.push(ordered ? <ol key={k++}>{list}</ol> : <ul key={k++}>{list}</ul>);
    } else if (!l.trim()) i++;
    else {
      const para: string[] = [];
      for (; i < lines.length && lines[i].trim() && !/^(```|#{1,6}\s|\s*(?:[-*•]|\d+[.)])\s+)/.test(lines[i]); i++) para.push(lines[i]);
      blocks.push(<p key={k++}>{para.flatMap((p, j) => (j ? [<br key={`b${j}`} />, ...inline(p, here)] : inline(p, here)))}</p>);
    }
  }
  return <div className="chat-md">{blocks}</div>;
}
