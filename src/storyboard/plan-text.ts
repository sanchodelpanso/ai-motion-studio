// A scene's plan, and a chapter's, as plain Markdown text to copy: what the Plan tab's selected scene shows, in the
// order it shows it (role, narration, what viewers see, on-screen text, must preserve), with the scene's open comments.
import { COMMENT_SECTION_LABELS, durationOf, isPause, pad2, timecode, visualLine, type StoryboardDoc } from './types.ts';

const list = (items: string[]) => items.map(x => `- ${x}`).join('\n');

/** One scene's plan as Markdown. `level` is the heading depth of its title. */
export function sceneText(doc: StoryboardDoc, index: number, level = 2): string {
  const s = doc.scenes[index], h = '#'.repeat(level), sub = '#'.repeat(level + 1);
  const chapter = doc.chapters.findIndex(c => c.id === s.chapter);
  const last = index === doc.scenes.length - 1;
  const out = [`${h} Scene ${pad2(index + 1)} · ${s.title}`];
  out.push([doc.categories[s.category]?.label, chapter >= 0 && `Chapter ${chapter + 1} · ${doc.chapters[chapter].title}`, `${timecode(s.start)}–${timecode(s.end)} · ${durationOf(s).toFixed(1)} s`].filter(Boolean).join(' · '));

  const role = [
    s.purpose && `**Purpose:** ${s.purpose}`,
    s.assumes?.length && `**Assumes:**\n${list(s.assumes)}`,
    s.establishes?.length && `**Establishes:**\n${list(s.establishes)}`,
    s.link && `**${last ? 'Ends the video' : `Into scene ${pad2(index + 2)}`}:** ${s.link}`,
  ].filter(Boolean);
  if (role.length) out.push(`${sub} Role in the explanation\n${role.join('\n\n')}`);

  if (s.narration.length) out.push(`${sub} Narration\n${s.narration.map(n => isPause(n) ? `*[Visual pause${n.seconds ? ` · ${n.seconds} s` : ''} · ${n.pause}]*` : n.say).join('\n\n')}`);
  if (s.visuals.length) out.push(`${sub} What viewers see\n${s.visuals.map((v, i) => { const l = visualLine(v); return `${i + 1}. ${l.at !== undefined ? `${l.at.toFixed(1)} s · ` : ''}${l.text}`; }).join('\n')}`);
  if (s.onScreen.length) out.push(`${sub} On-screen text\n${list(s.onScreen)}`);
  if (s.keep?.length) out.push(`${sub} Must preserve\n${list(s.keep)}`);

  const comments = (doc.review?.findings ?? []).filter(f => f.anchor && f.scenes?.includes(s.id) && !f.resolved);
  if (comments.length) out.push(`${sub} Open comments\n${comments.map(f => {
    const where = COMMENT_SECTION_LABELS[f.anchor!.section] + (f.anchor!.item !== undefined ? ` · ${pad2(f.anchor!.item + 1)}` : '');
    return `- ${where}${f.anchor!.quote ? ` (“${f.anchor!.quote}”)` : ''}: ${f.text}${f.replies?.length ? ` — ${f.replies.map(r => r.text).join(' / ')}` : ''}`;
  }).join('\n')}`);
  return out.join('\n\n');
}

/** A chapter's plan: its title and length, then each of its scenes. */
export function chapterText(doc: StoryboardDoc, chapterId: string): string {
  const at = doc.chapters.findIndex(c => c.id === chapterId), c = doc.chapters[at];
  const indices = doc.scenes.flatMap((s, i) => s.chapter === chapterId ? [i] : []);
  if (!c || !indices.length) return '';
  const first = doc.scenes[indices[0]], end = doc.scenes[indices[indices.length - 1]].end;
  return [`# Chapter ${at + 1} · ${c.title}`, `${indices.length} scene${indices.length === 1 ? '' : 's'} · ${timecode(first.start)}–${timecode(end)} · ${(end - first.start).toFixed(1)} s`,
    ...indices.map(i => sceneText(doc, i, 2))].join('\n\n');
}
