// What the chat's @references point to, beyond the look library's own (@look, @look/v2, @look/v2/example in
// src/looks/refs.ts, which keep their meaning everywhere):
//   @board:<board>                 a storyboard
//   @board:<board>/<scene>         one of its scenes
//   @board:<board>/assets          its assets (the logos and photos it shows, and the chat's sketches)
//   @board:<board>/asset:<asset>   one of them; @asset:<asset> one of the storyboard the chat is on
//   @board:<board>/t:2:14-2:40     a stretch of its timeline (seconds or m:ss); @board:<board>/t:2:14 a moment
//   @board:<board>/note:12         a comment on its timeline, by its number (never reused)
//   @board:<board>/note:<id>       a comment of its review by its id (a lesson's visual review, the plan's comments)
//   @t:2:14-2:40                   a stretch of the timeline of the storyboard the chat is on
//   @machine:<machine>             a machine in the library
//   @perspective:<id>              a way of seeing a moment (src/looks/perspectives.ts)
import { findRefs, type LookRef, type RefOption } from '../looks/refs.ts';
import { parseTime } from './types.ts';

export type ChatRef =
  | { kind: 'board'; raw: string; board: string }
  | { kind: 'scene'; raw: string; board: string; scene: string }
  | { kind: 'assets'; raw: string; board: string }
  | { kind: 'asset'; raw: string; board?: string; asset: string }
  | { kind: 'note'; raw: string; board: string; note: number }
  | { kind: 'finding'; raw: string; board: string; finding: string }
  | { kind: 'range'; raw: string; board?: string; from: number; to: number }
  | { kind: 'machine'; raw: string; machine: string }
  | { kind: 'perspective'; raw: string; perspective: string }
  | ({ kind: 'look' } & LookRef);

const TIME = String.raw`\d+(?::\d{1,2}){0,2}(?:\.\d+)?`;
const RANGE = String.raw`t:(${TIME})(?:-(${TIME}))?`;
const ASSET = String.raw`asset:([a-z0-9][a-z0-9-]{0,47})`;
/** Not inside a word or an address; a sentence's full stop after it is not part of it. */
const CHAT_REF = new RegExp(String.raw`(?<![\w.@/-])@(?:board:([a-z0-9][a-z0-9_-]{0,47})(?:\/(?:${RANGE}|(assets)|${ASSET}|note:(\d{1,5}|[a-z0-9]{6,24})|([A-Za-z0-9][\w-]{0,79})))?|${RANGE}|${ASSET}|machine:([a-z0-9][a-z0-9-]{1,63})|perspective:([a-z0-9][a-z0-9-]{1,47}))(?![\w/:-])`, 'g');

/** The chat's references in a text, each once, in the order first written: its own kinds, then the look library's. */
export function findChatRefs(text: string): ChatRef[] {
  const seen = new Set<string>(), out: ChatRef[] = [];
  for (const m of text.matchAll(CHAT_REF)) {
    const raw = m[0].replace(/\.$/, '');
    if (seen.has(raw)) continue;
    seen.add(raw);
    const [, board, from, to, assets, boardAsset, note, scene, rFrom, rTo, asset, machine, perspective] = m;
    const range = (a: string, b?: string) => { const x = parseTime(a), y = b ? parseTime(b) : x; return { from: Math.min(x, y), to: Math.max(x, y) }; };
    if (board && from) out.push({ kind: 'range', raw, board, ...range(from, to) });
    else if (board && assets) out.push({ kind: 'assets', raw, board });
    else if (board && boardAsset) out.push({ kind: 'asset', raw, board, asset: boardAsset });
    else if (board && note) out.push(/^\d+$/.test(note) ? { kind: 'note', raw, board, note: Number(note) } : { kind: 'finding', raw, board, finding: note });
    else if (board && scene) out.push({ kind: 'scene', raw, board, scene });
    else if (board) out.push({ kind: 'board', raw, board });
    else if (rFrom) out.push({ kind: 'range', raw, ...range(rFrom, rTo) });
    else if (asset) out.push({ kind: 'asset', raw, asset });
    else if (machine) out.push({ kind: 'machine', raw, machine });
    else if (perspective) out.push({ kind: 'perspective', raw, perspective });
  }
  // A look's reference is any other @word: what the chat's own kinds start with is not one.
  for (const r of findRefs(text)) if (!['board', 'machine', 't', 'asset', 'perspective'].includes(r.look) && !seen.has(r.raw)) out.push({ kind: 'look', ...r });
  return out;
}

/** References as the chat's completion lists them. */
export type ChatRefOption = Omit<RefOption, 'kind'> & { kind: RefOption['kind'] | 'board' | 'scene' | 'assets' | 'asset' | 'machine' | 'perspective' };

export const boardRef = (board: string, scene?: string) => `@board:${board}${scene ? `/${scene}` : ''}`;
export const assetRef = (board: string | undefined, asset: string) => `@${board ? `board:${board}/` : ''}asset:${asset}`;
export const noteRef = (board: string, n: number | string) => `@board:${board}/note:${n}`;
export const rangeRef = (from: number, to: number, board?: string, text = (s: number) => String(Math.round(s * 10) / 10)) =>
  `@${board ? `board:${board}/` : ''}t:${text(from)}${to > from ? `-${text(to)}` : ''}`;
