// Word timings from a TTS engine's character alignment (ElevenLabs returns one start and end per character), or from
// forced alignment of a local voice's clip to its text (tools/voice-align.ts), kept the same way.
// Words are the runs between whitespace; punctuation stays with the word it follows.
import { numberWords } from './script.ts';

/** `source` names where the times came from: ElevenLabs' own alignment (when left out), or forced alignment. */
export interface CharacterAlignment { characters: string[]; starts: number[]; ends: number[]; source?: 'elevenlabs' | 'aligned' }
export interface TimedWord { text: string; start: number; end: number }

export function alignmentWords({ characters, starts, ends }: CharacterAlignment): TimedWord[] {
  const words: TimedWord[] = [];
  let text = '', start = 0, end = 0;
  const close = () => { if (text) words.push({ text, start, end }); text = ''; };
  characters.forEach((c, i) => {
    if (/\s/.test(c)) { close(); return; }
    if (!text) start = starts[i];
    text += c;
    end = Math.max(end, ends[i]);
  });
  close();
  return words;
}

/** The alignment moved by `offset` seconds earlier (audio trimmed from the start) and kept inside [0, length]. */
export function shiftAlignment(a: CharacterAlignment, offset: number, length: number): CharacterAlignment {
  const at = (t: number) => Math.min(length, Math.max(0, +(t - offset).toFixed(4)));
  return { characters: a.characters, starts: a.starts.map(at), ends: a.ends.map(at) };
}

const LETTER: Record<string, string> = { a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'ef', g: 'gee', h: 'aitch', i: 'eye', j: 'jay', k: 'kay', l: 'el', m: 'em', n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'ar', s: 'es', t: 'tee', u: 'you', v: 'vee', w: 'double you', x: 'ex', y: 'why', z: 'zee' };
const ORDINAL: Record<string, string> = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
const ordinal = (words: string) => words.replace(/([a-z]+)$/, w => ORDINAL[w] ?? (w.endsWith('y') ? `${w.slice(0, -1)}ieth` : `${w}th`));

/**
 * A word as it is spoken, in plain letters, for an aligner that knows only the alphabet: numbers spelled out
 * (27th → twenty-seventh, 9.11 → nine point one one), a short all-capitals initialism read letter by letter (GPT →
 * gee pee tee), and everything else that is not a letter or an apostrophe dropped. Empty when nothing is said.
 */
export function spokenLetters(word: string): string {
  let w = word.replace(/[—–-]/g, ' ').replace(/&/g, ' and ').replace(/%/g, ' percent ').replace(/\$/g, ' ');
  w = w.replace(/(\d+)(st|nd|rd|th)\b/gi, (_, n: string) => ` ${ordinal(numberWords(Number(n)))} `);
  w = w.replace(/(\d+)\.(\d+)/g, (_, a: string, b: string) => ` ${numberWords(Number(a))} point ${[...b].map(d => numberWords(Number(d))).join(' ')} `);
  w = w.replace(/\d+/g, n => ` ${n.length > 12 ? [...n].map(d => numberWords(Number(d))).join(' ') : numberWords(Number(n))} `);
  w = w.replace(/\b([A-Z]{2,5})(s?)\b/g, (_, caps: string, plural: string) => ` ${[...caps.toLowerCase()].map(c => LETTER[c]).join(' ')}${plural ? 'z' : ''} `);
  return w.toLowerCase().replace(/[^a-z' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * The character alignment of `text` from each of its words' times (its runs between whitespace, in order). A word
 * with no time (nothing in it could be aligned) takes the gap between the words around it; a space takes the end of
 * the word before it.
 */
export function wordsToAlignment(text: string, times: ([number, number] | null)[], source: CharacterAlignment['source'] = 'aligned'): CharacterAlignment {
  const filled = times.map(t => (t ? [...t] as [number, number] : null));
  for (let k = 0; k < filled.length; k++) {
    if (filled[k]) continue;
    const before = filled.slice(0, k).reverse().find(Boolean)?.[1] ?? 0;
    const after = filled.slice(k + 1).find(Boolean)?.[0] ?? before;
    filled[k] = [before, Math.max(before, after)];
  }
  const characters = [...text], starts: number[] = [], ends: number[] = [];
  let word = -1, inWord = false, last = 0;
  for (const ch of characters) {
    if (/\s/.test(ch)) { inWord = false; starts.push(last); ends.push(last); continue; }
    if (!inWord) { inWord = true; word++; }
    const [a, b] = filled[word] ?? [last, last];
    starts.push(a); ends.push(b); last = b;
  }
  return { characters, starts, ends, source };
}
