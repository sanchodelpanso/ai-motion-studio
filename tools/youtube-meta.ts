// What a video is published to YouTube with, written by the studio's model from the whole video: titles to pick from,
// the description, a YouTube wording for each chapter and the hashtags (src/storyboard/youtube.ts). Like the tags, it is
// handed back to the page and not written to the storyboard.
import type { ChatMessage } from '../src/agents/ollama.ts';
import { extractJson } from '../src/storyboard/generate.ts';
import { DESCRIPTION_MAX, HASHTAG_SHOWN, TITLE_COUNT, TITLE_SHOWN, normalizeYoutube, youtubeTime, type YoutubeGenerateRequest, type YoutubeGeneration } from '../src/storyboard/youtube.ts';
import type { StoryboardDoc } from '../src/storyboard/types.ts';
import { clientFor } from './plan-review.ts';
import { ENGINES } from './storyboard-api/common.ts';

const SYSTEM = `You write the YouTube metadata of one educational video from its complete content. Return one JSON object only:
{"titles": [...], "description": "...", "chapters": [...], "hashtags": [...]}

titles: ${TITLE_COUNT} different titles, each at most ${TITLE_SHOWN} characters. Lead with the question, tension or surprise the video resolves, the way the best science channels do (Veritasium, 3Blue1Brown): curious, concrete, true to what the video shows. Never a dictionary definition, never "This is not X", no clickbait the video does not pay off, no ALL CAPS, no emoji.
description: the description text only (no timestamps, no hashtags; those are added after it). The first two lines show above "more": make them the hook and the promise, in plain words. Then a short paragraph or two on what the viewer learns, naming the companies, models and ideas the video really covers. Under ${Math.round(DESCRIPTION_MAX / 5)} characters. No links, no "like and subscribe".
chapters: one title for each chapter given, in the same order, at most 50 characters: what a viewer would click to jump to, not a scene description. No timestamps.
hashtags: 3 to 6, most important first (YouTube shows the first ${HASHTAG_SHOWN} above the title): topics people search, one word each, CamelCase for several words.
Write in the video's language.`;

const CHAPTERS_ONLY = `You title the YouTube chapters of one educational video from its complete content. Return one JSON object only:
{"chapters": [...]}

chapters: one title for each chapter given, in the same order, at most 50 characters: what a viewer would click to jump to, not a scene description. Curious and concrete, true to what the chapter shows. No timestamps, no numbering.
Write in the video's language.`;

/** The board's chapters that have scenes, as they play: what the model gives a title for, one each. */
const playing = (doc: StoryboardDoc) => doc.chapters.map((c, index) => ({ c, index, first: doc.scenes.find(s => s.chapter === c.id) })).filter(x => x.first);

function videoContent(doc: StoryboardDoc) {
  const narration = doc.scenes.flatMap(scene => scene.narration.flatMap(part => 'say' in part ? [part.say] : [])).join(' ');
  return [
    `TITLE ON THE BOARD: ${doc.title}`,
    doc.kicker && `KICKER: ${doc.kicker}`,
    doc.lede && `SUMMARY: ${doc.lede}`,
    doc.brief?.topic && `BRIEF: ${doc.brief.topic}`,
    `LENGTH: ${youtubeTime(doc.duration)}`,
    `CHAPTERS (give one title each, in this order):\n${playing(doc).map(({ c, first }, i) => `${i + 1}. [${youtubeTime(i ? first!.start : 0)}] ${c.title}: ${doc.scenes.filter(s => s.chapter === c.id).map(s => s.title).join('; ')}`).join('\n')}`,
    `NARRATION:\n${narration}`,
  ].filter(Boolean).join('\n\n').slice(0, 60_000);
}

export async function generateYoutubeMeta(doc: StoryboardDoc, request: YoutubeGenerateRequest): Promise<YoutubeGeneration> {
  const client = clientFor(request.engine, request.effort), chapters = playing(doc), started = Date.now(), only = request.only === 'chapters';
  const previous = only && request.previous?.length === chapters.length ? request.previous : [];
  const ask = previous.length ? `${videoContent(doc)}\n\nTHE CHAPTER TITLES NOW (write different ones, not rewordings of these):\n${previous.map((t, i) => `${i + 1}. ${t}`).join('\n')}` : videoContent(doc);
  const messages: ChatMessage[] = [{ role: 'system', content: only ? CHAPTERS_ONLY : SYSTEM }, { role: 'user', content: ask }];
  let cost = 0;
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await client.chat({ model: request.model, messages, temperature: only ? 0.9 : 0.7, numCtx: 32_768, numPredict: only ? 1_500 : 4_000 });
    cost += reply.cost ?? 0;
    const meta = normalizeYoutube(extractJson(reply.content), chapters.length);
    const missing = only ? [!meta.chapters.length && `exactly ${chapters.length} chapter titles`].filter(Boolean)
      : [!meta.titles.length && 'titles', !meta.description && 'a description', !meta.chapters.length && `exactly ${chapters.length} chapter titles`, !meta.hashtags.length && 'hashtags'].filter(Boolean);
    if (!missing.length || attempt === 1) {
      if (only ? !meta.chapters.length : !meta.titles.length || !meta.description) throw Object.assign(new Error(only ? `The model did not return ${chapters.length} chapter titles. Try again.` : 'The model did not return usable titles and a description. Try Generate again.'), { status: 422 });
      // Back to one per board chapter: those without scenes keep their place, empty, as youtubeChapters reads them.
      const byIndex = new Map(chapters.map(({ index }, i) => [index, meta.chapters[i] ?? '']));
      const titled = meta.chapters.length ? doc.chapters.map((_, i) => byIndex.get(i) ?? '') : [];
      return { ...(only ? { titles: [], description: '', hashtags: [] } : meta), chapters: titled, engine: request.engine, model: request.model, seconds: (Date.now() - started) / 1000, ...(cost && { cost }) };
    }
    messages.push({ role: 'assistant', content: reply.content }, { role: 'user', content: `That reply is missing ${missing.join(', ')}. Return the whole JSON object again with every field.` });
  }
  throw new Error('unreachable');
}

export function youtubeGenerateErrors(raw: unknown): string[] {
  const r = raw as Partial<YoutubeGenerateRequest>, errors: string[] = [];
  if (!r || !ENGINES.includes(r.engine as never)) errors.push('Choose an AI engine.');
  if (typeof r?.model !== 'string' || !r.model.trim()) errors.push('Choose an AI model.');
  if (r?.only !== undefined && r.only !== 'chapters') errors.push('only is "chapters" or left out.');
  if (r?.previous !== undefined && (!Array.isArray(r.previous) || r.previous.length > 200 || r.previous.some(t => typeof t !== 'string' || t.length > 200))) errors.push('previous is a list of chapter titles.');
  return errors;
}
