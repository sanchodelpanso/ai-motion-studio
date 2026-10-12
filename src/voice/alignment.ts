// Word timings from a TTS engine's character alignment (ElevenLabs returns one start and end per character).
// Words are the runs between whitespace; punctuation stays with the word it follows.

export interface CharacterAlignment { characters: string[]; starts: number[]; ends: number[] }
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
