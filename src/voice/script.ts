// A voice-over script for text-to-speech, in either of two forms. Both come down to clips, each placed at its
// start time in the edit.
//
// Clips, written for TTS: a title line, then one block per clip.
//   --- CLIP 12a · At scale · starts at 03:54.0 ---
//   With six items, that's four moves. …
//
// A timestamped narration script: scenes with a time range, one timed line each, and silent holds.
//   SCENE 12 · AT SCALE   03:54.0 – 04:14.0  (20 s, 42 words)
//     03:54.0  With six items, that's four moves.
//     04:04.9  [PAUSE 3s: hold on the hero shot, no voice]
// Each scene becomes one clip, split in two around a pause ("12a", "12b").

export interface VoiceClip {
  id: string;
  title: string;
  /** Seconds from the start of the edit. */
  start: number;
  text: string;
  /** Seconds until the next clip starts, or until the runtime for the last one. */
  slot?: number;
  speed?: number;
}

/** How the clips were written: TTS clip blocks, a timestamped script, or a storyboard's own scene narration. */
export type ScriptFormat = 'clips' | 'timestamped' | 'narration';

export interface VoiceScript {
  title: string;
  format: ScriptFormat;
  clips: VoiceClip[];
  /** From a "Runtime 8:00" line or the last scene's end, when the script has either. */
  runtime?: number;
}

const HEADER = /^-{3,}\s*CLIP\s+(\S+)\s+·\s+(.+?)\s+·\s+starts at\s+([\d:.]+)\s*-{3,}$/i;
const SCENE = /^SCENE\s+(\S+)\s+·\s+(.+?)\s+([\d:.]+)\s*[–—-]\s*([\d:.]+)/i;
const LINE = /^(\d+:\d+(?:\.\d+)?)\s+(.+)$/;
const PAUSE = /^\[\s*PAUSE\b/i;
const RUNTIME = /\bRuntime\s+([\d:.]+)/i;

/** "03:54.0" → 234, "1:02:03" → 3723, "12.5" → 12.5. */
export function parseTimecode(code: string): number {
  const parts = code.trim().split(':');
  if (!parts.length || parts.length > 3 || parts.some(p => !/^\d+(\.\d+)?$/.test(p))) throw new Error(`"${code}" is not a timecode like 03:54.0.`);
  return parts.reduce((sum, p) => sum * 60 + Number(p), 0);
}

export const formatTimecode = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;

/** Which form a script is in, or null when it is neither. */
export function scriptFormat(source: string): Exclude<ScriptFormat, 'narration'> | null {
  const lines = source.split(/\r?\n/).map(l => l.trim());
  if (lines.some(l => HEADER.test(l))) return 'clips';
  if (lines.some(l => SCENE.test(l))) return 'timestamped';
  return null;
}

export function parseVoiceScript(source: string, runtime?: number): VoiceScript {
  const format = scriptFormat(source);
  if (!format) throw new Error('No clips found. Use clip blocks ("--- CLIP 01 · Title · starts at 00:00.0 ---") or a timestamped script ("SCENE 01 · TITLE   00:00.0 – 00:16.0" with timed lines).');
  const lines = source.split(/\r?\n/);
  const { clips, end } = format === 'clips' ? readClips(lines) : readScenes(lines);

  const seen = new Set<string>();
  clips.forEach((c, i) => {
    if (seen.has(c.id)) throw new Error(`Clip ${c.id} appears twice.`);
    seen.add(c.id);
    if (!c.text) throw new Error(`Clip ${c.id} has no text.`);
    if (i && c.start <= clips[i - 1].start) throw new Error(`Clip ${c.id} starts at ${formatTimecode(c.start)}, not after clip ${clips[i - 1].id}.`);
  });

  const firstBody = lines.findIndex(l => HEADER.test(l.trim()) || SCENE.test(l.trim()));
  const found = RUNTIME.exec(lines.slice(0, firstBody).join('\n'));
  const total = runtime ?? (found ? parseTimecode(found[1]) : end);
  if (total !== undefined && total <= clips[clips.length - 1].start) throw new Error(`The runtime ${formatTimecode(total)} ends before the last clip starts.`);
  clips.forEach((c, i) => {
    const next = clips[i + 1]?.start ?? total;
    if (next !== undefined) c.slot = +(next - c.start).toFixed(3);
  });
  return { title: lines.find(l => l.trim())?.trim() ?? '', format, clips, runtime: total };
}

function readClips(lines: string[]): { clips: VoiceClip[]; end?: number } {
  const clips: VoiceClip[] = [];
  let current: VoiceClip | null = null;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const header = HEADER.exec(line);
    if (header) {
      current = { id: header[1], title: header[2], start: parseTimecode(header[3]), text: '' };
      clips.push(current);
    } else if (current && line) {
      current.text = current.text ? `${current.text} ${line}` : line;
    } else if (!current && /^-{3,}\s*CLIP\b/i.test(line)) {
      throw new Error(`Line ${i + 1} looks like a clip header but does not read "--- CLIP 01 · Title · starts at 00:00.0 ---".`);
    }
  });
  return { clips };
}

const sentenceCase = (s: string) => s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s;

function readScenes(lines: string[]): { clips: VoiceClip[]; end?: number } {
  const scenes: { id: string; title: string; end: number; parts: { start: number; text: string[] }[] }[] = [];
  let pausedAfter = false;
  for (const raw of lines) {
    const line = raw.trim();
    const scene = SCENE.exec(line);
    if (scene) {
      scenes.push({ id: scene[1], title: sentenceCase(scene[2].trim()), end: parseTimecode(scene[4]), parts: [] });
      pausedAfter = false;
      continue;
    }
    const timed = LINE.exec(line), current = scenes.at(-1);
    if (!timed || !current) continue;
    if (PAUSE.test(timed[2])) { pausedAfter = true; continue; }
    if (pausedAfter || !current.parts.length) current.parts.push({ start: parseTimecode(timed[1]), text: [] });
    current.parts.at(-1)!.text.push(timed[2].trim());
    pausedAfter = false;
  }
  const clips = scenes.flatMap(s => s.parts.map((p, k) => ({
    id: s.parts.length > 1 ? `${s.id}${String.fromCharCode(97 + k)}` : s.id,
    title: s.title, start: p.start, text: p.text.join(' '),
  })));
  if (!clips.length) throw new Error('The scenes have no timed lines. Each line reads "00:04.8  What is said."');
  return { clips, end: scenes.length ? Math.max(...scenes.map(s => s.end)) : undefined };
}

/** Clips written out as TTS clip blocks, which parseVoiceScript reads back as they are. */
export function formatClips(script: Pick<VoiceScript, 'title' | 'clips' | 'runtime'>): string {
  const preciseTime = (s: number) => { const ms = Math.round(s * 1000); return `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${((ms % 60000) / 1000).toFixed(3).padStart(6, '0')}`; };
  const head = [script.title || 'Voice-over', ...(script.runtime !== undefined ? [`Runtime ${preciseTime(script.runtime)}`] : [])].join('\n');
  return `${head}\n\n${script.clips.map(c => `--- CLIP ${c.id} · ${c.title} · starts at ${preciseTime(c.start)} ---\n${c.text}\n`).join('\n')}`;
}

/** The clips named by id ("03", "12b"); a bare number also matches its zero-padded form. */
export function pickClips(clips: VoiceClip[], ids: string[]): VoiceClip[] {
  const norm = (id: string) => id.toLowerCase().replace(/^0+(?=\d)/, '');
  const wanted = new Set(ids.map(norm));
  const picked = clips.filter(c => wanted.has(norm(c.id)));
  const missing = [...wanted].filter(w => !clips.some(c => norm(c.id) === w));
  if (missing.length) {
    // A narration clip is <scene id>__<part id>: a part id alone is the usual slip, and says which clip it meant.
    const meant = missing.map(w => ({ w, ids: clips.filter(c => norm(c.id).endsWith(`__${w}`)).map(c => c.id) })).filter(m => m.ids.length);
    if (meant.length === missing.length) throw new Error(`No clip ${missing.join(', ')}: a clip id is the scene id, two underscores, the part id. Did you mean ${meant.map(m => m.ids.join(' or ')).join(', ')}?`);
    throw new Error(`No clip ${missing.join(', ')}. The script has ${clips.map(c => c.id).join(', ')}.`);
  }
  return picked;
}

export const wordsPerMinute = (text: string, seconds: number) => Math.round(text.split(/\s+/).filter(Boolean).length / seconds * 60);

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES: [number, string][] = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];

/** 1016 → "one thousand sixteen", the way a quantity (not a year) is read. */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ''}`;
  for (const [size, name] of SCALES) if (n >= size) return `${numberWords(Math.floor(n / size))} ${name}${n % size ? ` ${numberWords(n % size)}` : ''}`;
  return String(n);
}

/** Words the voice misreads as written, respelled the way it reads them right (the captions keep the written form). */
const RESPELL: [RegExp, string][] = [
  [/\bPokémon\b/g, 'Pokemon'],
  // read "Z dot uh I", "kyoo-wen", "ee-uhp-TAH-link" and "in-NAH-lit" as written
  [/\bZ(?:\.ai\b| dot A I\b)(?:\.(?=\s|$))?/g, 'Zee dot A.I.'], [/\bQwen\b/g, 'Kwen'], [/\bEoptolink\b/g, 'E-opto-link'], [/\bInnolight\b/g, 'In-o-light'],
  // Names that are said as letters or otherwise than they are spelled. FastAPI and RabbitMQ are left out on purpose: both
  // are spoken as written on boards already voiced, and a rule would set those recordings aside.
  [/\bNGINX\b/g, 'engine-X'], [/\bJWT\b/g, 'J-W-T'], [/\bASP\.NET\b/g, 'A-S-P dot net'], [/\bEC2\b/g, 'E-C-two'],
  [/\bSWR\b/g, 'S-W-R'], [/\bGitLab CI\b/g, 'GitLab C-I'], [/\bNaN\b/g, 'nan'], [/\bVite\b/g, 'Veet'], [/\bRspack\b/g, 'R-S-pack'],
  // VoxCPM2 reads "Graham's" as "grams" (six takes of six, 2026-12-03); "Graham" alone it reads right
  [/\bGraham's\b/g, "Gray-um's"],
  // every-data-structure (2026-12-12): a trie is said "try"; the cache and tree names as letters
  [/\btrie\b/g, 'try'], [/\bLRU\b/g, 'L-R-U'], [/\bLSM\b/g, 'L-S-M'],
  // ai-music-explained (2026-12-19): model and label names said as their makers say them; none voiced on a board before
  // transformers-apart (2026-12-22): bah-dah-NOW
  [/\bDzmitry Bahdanau\b/g, 'Dmitry Bah-dah-now'],
  [/\bMusicLM\b/g, 'Music L-M'], [/\bMusicGen\b/g, 'Music-Gen'], [/\bBMG\b/g, 'B-M-G'], [/\bUdio\b/g, 'Yoo-dee-oh'],
];
/** Leading tags (`[emotion:gentle, warm]`, `[seed:482913]`) are not spoken: see emotion.ts. */
const EMOTION_TAG = /^\s*(?:\[(?:emotion|seed):[^\]]*\]\s*)+/i;
const respell = (text: string) => RESPELL.reduce((t, [re, to]) => t.replace(re, to), text);

/**
 * The text as it should be spoken. With `numbers`, whole numbers of four digits or more are written out, since
 * Kokoro reads "1016" as a year ("ten sixteen"); smaller ones and decimals it reads well as they are. Words it
 * misreads are respelled (RESPELL) first, whatever the setting.
 */
export function speakable(text: string, { numbers = true } = {}) {
  text = respell(text.replace(EMOTION_TAG, ''));
  if (!numbers || /[а-яіїєґ]/i.test(text)) return text;
  // a bit pattern or a code with leading zeros (00000001, 10111000) is read digit by digit, never as a quantity
  const DIGIT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  text = text.replace(/(?<![\d.,])(0\d+|[01]{6,})(?![\d]|[.,]\d)/g, m => [...m].map(d => DIGIT[Number(d)]).join(' '));
  return text.replace(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d{4,12})(?![\d]|[.,]\d)/g, m => numberWords(Number(m.replace(/,/g, ''))));
}
