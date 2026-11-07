// Subtitles from a voiced script: each clip split into sentences that share its spoken length by character
// count, so a 25-second clip becomes several short cues instead of one wall of text.

export interface Cue { start: number; end: number; text: string }

/** Longest cue, in characters, before a sentence is split further at a comma. */
const MAX_CHARS = 90;

function pieces(text: string): string[] {
  const sentences = text.split(/(?<=[.?!]["”]?)\s+(?=["“A-Z0-9])/).map(s => s.trim()).filter(Boolean);
  return sentences.flatMap(s => {
    if (s.length <= MAX_CHARS) return [s];
    const out: string[] = [];
    let line = '';
    for (const part of s.split(/(?<=[,;:])\s+/)) {
      if (line && (line + ' ' + part).length > MAX_CHARS) { out.push(line); line = part; }
      else line = line ? `${line} ${part}` : part;
    }
    if (line) out.push(line);
    return out;
  });
}

/**
 * Cues for the clips that have been spoken, clipped to [from, to] and shifted so `from` is 0.
 * `seconds` is how long the clip plays. With the clip's words on the timeline (one to each word of `text`), each cue
 * runs from its first word to its last; otherwise the clip's time is shared by the cues' lengths.
 */
export function subtitleCues(clips: { start: number; seconds: number; text: string; words?: { start: number; end: number }[] | null }[], from = 0, to = Infinity): Cue[] {
  const cues: Cue[] = [];
  const push = (a0: number, b0: number, text: string) => { const a = Math.max(a0, from), b = Math.min(b0, to); if (b - a > 0.05) cues.push({ start: +(a - from).toFixed(3), end: +(b - from).toFixed(3), text }); };
  for (const clip of clips) {
    const parts = pieces(clip.text), counts = parts.map(p => p.split(/\s+/).filter(Boolean).length);
    if (clip.words && clip.words.length === counts.reduce((a, b) => a + b, 0)) {
      let k = 0;
      parts.forEach((text, i) => { const first = clip.words![k], last = clip.words![k + counts[i] - 1]; k += counts[i]; push(first.start, last.end, text); });
      continue;
    }
    const total = parts.reduce((n, p) => n + p.length, 0) || 1;
    let at = clip.start;
    for (const text of parts) { const end = at + clip.seconds * text.length / total; push(at, end, text); at = end; }
  }
  return cues;
}

const srtTime = (s: number) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3_600_000))}:${p(Math.floor(ms / 60_000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

export const toSrt = (cues: Cue[]) => cues.map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.text}\n`).join('\n');

/** The cues of an .srt, as toSrt writes them (and most tools do). */
export function parseSrt(text: string): Cue[] {
  const time = (s: string) => { const m = /(\d+):(\d+):(\d+)[,.](\d+)/.exec(s); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 10 ** m[4].length : NaN; };
  return text.replace(/\r/g, '').split(/\n\s*\n/).flatMap(block => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean), at = lines.findIndex(l => l.includes('-->'));
    if (at < 0) return [];
    const [a, b] = lines[at].split('-->').map(time), text = lines.slice(at + 1).join(' ');
    return Number.isFinite(a) && Number.isFinite(b) && text ? [{ start: a, end: b, text }] : [];
  });
}
