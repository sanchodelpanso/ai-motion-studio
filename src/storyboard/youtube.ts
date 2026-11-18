// What a video goes up to YouTube with, besides its tags (tag-explorer.ts): titles to pick from, the description,
// its chapters as timestamps and the hashtags at its end. The chapters' times are the board's own (each chapter starts
// where its first scene does); only their wording comes from the model.
import type { ShotEngine } from './api.ts';
import type { StoryboardDoc } from './types.ts';

export const TITLE_COUNT = 5;
/** YouTube cuts a title at 100 characters; past about 70 it is cut short in search and on phones. */
export const TITLE_MAX = 100;
export const TITLE_SHOWN = 70;
export const DESCRIPTION_MAX = 5000;
/** YouTube shows the first three hashtags above the title; more than 15 and it ignores them all. */
export const HASHTAG_MAX = 15;
export const HASHTAG_SHOWN = 3;
export const CHAPTER_TITLE_MAX = 60;
/** YouTube's rules for chapters to show: at least three, the first at 0:00, each at least 10 seconds. */
export const CHAPTER_MIN_COUNT = 3;
export const CHAPTER_MIN_SECONDS = 10;

export interface YoutubeGenerateRequest {
  engine: ShotEngine; model: string; effort?: string;
  /** Only new chapter titles: the rest comes back empty and is kept as it is. */
  only?: 'chapters';
  /** The chapter titles shown now, one per playing chapter, for new ones not to repeat them. */
  previous?: string[];
}

export interface YoutubeGeneration {
  titles: string[];
  description: string;
  /** One per chapter of the board, in order. */
  chapters: string[];
  hashtags: string[];
  engine: string;
  model: string;
  seconds: number;
  cost?: number;
}

/** A chapter of the video as YouTube lists it: where it starts and what it is called. */
export interface YoutubeChapter { id: string; start: number; title: string }

/** "0:00", "4:05", "1:02:09": how YouTube reads a timestamp at the start of a description line. */
export function youtubeTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

/** The board's chapters with scenes, in the order they play, each from its first scene's start; the first from 0:00. */
export function youtubeChapters(doc: Pick<StoryboardDoc, 'chapters' | 'scenes'>, titles?: string[]): YoutubeChapter[] {
  const out: YoutubeChapter[] = [];
  doc.chapters.forEach((c, i) => {
    const first = doc.scenes.find(s => s.chapter === c.id);
    if (!first) return;
    out.push({ id: c.id, start: out.length ? first.start : 0, title: titles?.[i]?.trim() || c.title });
  });
  return out.sort((a, b) => a.start - b.start);
}

/** Why YouTube would not show these chapters, or nothing. */
export function chapterProblems(chapters: YoutubeChapter[], duration: number): string[] {
  const problems: string[] = [];
  if (chapters.length < CHAPTER_MIN_COUNT) problems.push(`YouTube needs at least ${CHAPTER_MIN_COUNT} chapters.`);
  chapters.forEach((c, i) => {
    const end = chapters[i + 1]?.start ?? duration;
    if (end - c.start < CHAPTER_MIN_SECONDS) problems.push(`"${c.title}" runs ${Math.max(0, end - c.start).toFixed(0)} s; YouTube needs ${CHAPTER_MIN_SECONDS} s or more.`);
  });
  return problems;
}

export const chapterLines = (chapters: YoutubeChapter[]) => chapters.map(c => `${youtubeTime(c.start)} ${c.title}`).join('\n');

/** "#Large Language Models" → "#LargeLanguageModels": one word, no punctuation, one leading #. */
export function cleanHashtag(value: unknown): string {
  if (typeof value !== 'string') return '';
  const words = value.replace(/#/g, ' ').split(/[^\p{L}\p{N}_]+/u).filter(Boolean);
  if (!words.length) return '';
  const word = words.length === 1 ? words[0] : words.map(w => w[0].toLocaleUpperCase() + w.slice(1)).join('');
  return word.length > 1 && word.length <= 40 ? `#${word}` : '';
}

const line = (value: unknown) => typeof value === 'string' ? value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim() : '';
const unique = (values: string[]) => values.filter((v, i) => v && values.findIndex(o => o.toLocaleLowerCase() === v.toLocaleLowerCase()) === i);

/** A model's reply as usable metadata; `chapterCount` titles or none (the board's own are used then). */
export function normalizeYoutube(raw: unknown, chapterCount: number): Omit<YoutubeGeneration, 'engine' | 'model' | 'seconds' | 'cost'> {
  const o = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const list = (key: string) => Array.isArray(o[key]) ? o[key] as unknown[] : [];
  const titles = unique(list('titles').map(line).map(t => t.replace(/^["“]|["”]$/g, '')).filter(t => t.length >= 3 && t.length <= TITLE_MAX)).slice(0, TITLE_COUNT);
  const description = typeof o.description === 'string' ? o.description.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, DESCRIPTION_MAX) : '';
  const chapters = list('chapters').map(line).map(t => t.replace(/^\d{1,2}(?::\d{2}){1,2}\s*[-–—:]?\s*/, '').slice(0, CHAPTER_TITLE_MAX));
  const hashtags = unique(list('hashtags').map(cleanHashtag)).slice(0, HASHTAG_MAX);
  return { titles, description, chapters: chapters.length === chapterCount && chapters.every(Boolean) ? chapters : [], hashtags };
}

/** The description as it is pasted into YouTube: the text, then the chapters, then the hashtags. */
export function fullDescription(description: string, chapters: YoutubeChapter[], hashtags: string[]): string {
  return [description.trim(), chapters.length ? chapterLines(chapters) : '', hashtags.join(' ')].filter(Boolean).join('\n\n');
}

/**
 * Whether an export is of the whole board (ExportPanel names it `<board>[-<dub>]-<2d|3d|mixed>-<date>-<time>.mp4`),
 * not a scene, chapter, review copy or Short, nor another board whose name starts with this one. Only such an export
 * goes up as the board's long video (tools/video-publish.ts).
 */
export function wholeBoardExport(board: string, file: string, dubs: string[]): boolean {
  const escaped = board.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`^${escaped}-(?:([a-z0-9]+)-)?(?:2d|3d|mixed)-\\d{8}-\\d{6}\\.mp4$`).exec(file);
  return !!m && (!m[1] || dubs.includes(m[1]));
}
