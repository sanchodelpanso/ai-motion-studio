// The airport lesson's audio, spoken by the studio's local Kokoro voices (tools/voice.ts runVoice), one run per voice:
// the check-in agent (bf_emma), the learner's model answers, phrases and vocabulary (bm_george), the gate announcement
// (bm_fable) with an airport chime before it and a public-address sound. All British, as the IPA on screen is. Each line is
// written as AAC in the board's asset folder; audio.json lists them with their words as the subtitles show them, how
// long they run, and when each word is said (forced-aligned with wav2vec2, tools/voice/align.py), for the player to
// light the words as they are spoken.
// A line is written as shown, with {shown|spoken} where the subtitle and the voice differ ("Seat {14C,|fourteen C,}").
//   node --import tsx showcases/english/voices.ts
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spokenLetters } from '../../src/voice/alignment.ts';
import { runVoice, xttsPython } from '../../tools/voice.ts';
import { pythonJob } from '../../tools/voice-python.ts';

const BOARD = 'check-in-at-the-airport';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.join(HERE, '..', '..');
const OUT = path.join(ROOT, 'scenes', 'assets', BOARD, 'audio');
const LINES: Record<string, { id: string; text: string }[]> = {
  bf_emma: [
    { id: 'a-hello', text: 'Good morning! Where are you flying today?' },
    { id: 'a-passport', text: 'May I see your passport, please?' },
    { id: 'a-seat', text: 'Thank you. Would you like a window seat or an aisle seat?' },
    { id: 'a-seat-ok', text: 'Of course. Seat {14C,|fourteen C,} on the aisle.' },
    { id: 'a-seat-window', text: 'Of course. Seat {14A,|fourteen A,} by the window.' },
    { id: 'a-passport-cool', text: 'Right. Passport, please.' },
    { id: 'a-seat-cool', text: 'Thanks. Window or aisle?' },
    { id: 'a-anything', text: 'You\'re all checked in. Is there anything else I can help you with?' },
    { id: 'n-seat14', text: 'Seat {14C.|fourteen C.}' },
    { id: 'n-seat40', text: 'Seat {40C.|forty C.}' },
    { id: 'n-gate13', text: 'Gate {13.|thirteen.}' },
    { id: 'n-gate30', text: 'Gate {30.|thirty.}' },
    { id: 'n-kg15', text: '{15|Fifteen} kilos.' },
    { id: 'n-kg50', text: '{50|Fifty} kilos.' },
    { id: 'a-scale', text: 'Could you put your bag on the scales, please?' },
    { id: 'a-over', text: 'It\'s {24.6|twenty-four point six} kilos. The limit is {23,|twenty-three,} I\'m afraid.' },
    { id: 'a-under', text: 'That\'s within the limit now. Perfect, no fee!' },
    { id: 'a-packed', text: 'Did you pack your bag yourself?' },
    { id: 'a-pass', text: 'Here\'s your boarding pass. Boarding is at {10:10,|ten ten,} from gate {B23.|B twenty-three.} Have a lovely flight!' },
  ],
  bm_george: [
    { id: 'y-hello', text: 'Good morning. I\'m flying to Lisbon.' },
    { id: 'y-passport', text: 'Here you are.' },
    { id: 'y-seat', text: 'Could I have an aisle seat, please?' },
    { id: 'y-seat-window', text: 'Could I have a window seat, please?' },
    { id: 'y-takeout', text: 'Can I take something out?' },
    { id: 'y-packed', text: 'Yes, I packed it myself.' },
    { id: 'y-thanks', text: 'Thank you!' },
    { id: 'y-lisbon-short', text: 'Lisbon.' },
    { id: 'y-take', text: 'Take it.' },
    { id: 'p-checkin', text: 'I\'d like to check in, please.' },
    { id: 'p-ontime', text: 'Is the flight on time?' },
    { id: 'w-passport', text: 'Passport.' },
    { id: 'w-boardingpass', text: 'Boarding pass.' },
    { id: 'w-suitcase', text: 'Suitcase.' },
    { id: 'w-carryon', text: 'Carry-on.' },
    { id: 'w-board', text: 'Departure board.' },
    { id: 'w-desk', text: 'Check-in desk.' },
    { id: 'w-scale', text: 'Scales.' },
    { id: 'w-aisle', text: 'Aisle.' },
    { id: 'w-luggage', text: 'Luggage.' },
    { id: 'w-departure', text: 'Departure.' },
    { id: 'w-gate', text: 'Gate.' },
  ],
  bm_fable: [
    { id: 'an-gate', text: 'Attention, please. Bluebird flight {2490|twenty-four ninety} to Lisbon will now depart from gate {B32,|B thirty-two,} not gate {B23.|B twenty-three.} Passengers for Lisbon, please go to gate {B32.|B thirty-two.} Thank you.' },
  ],
};
/** The chime's length before the announcement's voice (s): its words are that much later in the file. */
const CHIME = .42 + .42 + .8;

/** A line's words as the subtitle shows them and as the voice says them, in pairs (a group: some of each). */
function parse(text: string) {
  const groups: { shown: string[]; spoken: string[] }[] = [];
  for (const m of text.matchAll(/\{([^|}]*)\|([^}]*)\}|(\S+)/g)) {
    const shown = (m[3] ?? m[1]).split(/\s+/).filter(Boolean), spoken = (m[3] ?? m[2]).split(/\s+/).filter(Boolean);
    groups.push({ shown, spoken });
  }
  return { groups, shown: groups.flatMap(g => g.shown).join(' '), spoken: groups.flatMap(g => g.spoken).join(' ') };
}
/** Each shown word's [start, end] (s) from the spoken words' times: a group's span shared evenly by its shown words. */
function shownTimes(groups: { shown: string[]; spoken: string[] }[], times: ([number, number] | null)[], shift: number) {
  const out: ([number, number] | null)[] = [];
  let k = 0;
  for (const g of groups) {
    const t = times.slice(k, k += g.spoken.length).filter((x): x is [number, number] => !!x);
    if (!t.length) { g.shown.forEach(() => out.push(null)); continue; }
    const a = Math.min(...t.map(x => x[0])), b = Math.max(...t.map(x => x[1])), n = g.shown.length;
    g.shown.forEach((_, i) => out.push([r2(shift + a + (b - a) * i / n), r2(shift + a + (b - a) * (i + 1) / n)]));
  }
  return out;
}
const r2 = (n: number) => Math.round(n * 100) / 100;

await mkdir(OUT, { recursive: true });
const tmp = path.join(os.tmpdir(), `lesson-voices-${process.pid}`);
const list: Record<string, { file: string; text: string; seconds: number; words?: ([number, number] | null)[] }> = {};
const toAlign: { id: string; wav: string; words: string[]; groups: { shown: string[]; spoken: string[] }[]; shift: number }[] = [];
const seconds = (f: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
for (const [voice, lines] of Object.entries(LINES)) {
  const out = path.join(tmp, voice), parsed = new Map(lines.map(l => [l.id, parse(l.text)]));
  await mkdir(out, { recursive: true });
  const manifest = await runVoice({
    engine: 'kokoro', voice, speed: 1, out, name: 'track.wav',
    script: { title: `${BOARD} ${voice}`, format: 'narration', clips: lines.map((l, i) => ({ id: l.id, title: l.id, start: i * 8, text: parsed.get(l.id)!.spoken })) },
  } as Parameters<typeof runVoice>[0]);
  for (const c of manifest.clips) {
    const src = path.isAbsolute(c.file) ? c.file : path.join(out, c.file), file = `${c.id}.m4a`, dest = path.join(OUT, file), p = parsed.get(c.id)!;
    if (c.id === 'an-gate') {
      // the airport's three-note chime, then the voice as a public-address system has it: band-limited, a little room
      const chime = path.join(out, 'chime.wav');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=784:duration=0.42', '-f', 'lavfi', '-i', 'sine=frequency=659:duration=0.42', '-f', 'lavfi', '-i', 'sine=frequency=523:duration=0.8',
        '-filter_complex', '[0]afade=t=out:st=0.1:d=0.32,volume=0.35[a];[1]afade=t=out:st=0.1:d=0.32,volume=0.35[b];[2]afade=t=out:st=0.15:d=0.65,volume=0.35[c];[a][b][c]concat=n=3:v=0:a=1,aresample=24000[out]', '-map', '[out]', chime]);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', chime, '-i', src, '-filter_complex',
        '[1]aresample=24000,highpass=f=280,lowpass=f=3600,aecho=0.8:0.5:42:0.22,volume=1.4[v];[0][v]concat=n=2:v=0:a=1[out]', '-map', '[out]', '-ac', '1', '-c:a', 'aac', '-b:a', '96k', dest]);
    } else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-c:a', 'aac', '-b:a', '96k', dest]);
    list[c.id] = { file: `audio/${file}`, text: p.shown, seconds: r2(seconds(dest)) };
    toAlign.push({ id: c.id, wav: src, words: p.spoken.split(/\s+/).map(spokenLetters), groups: p.groups, shift: c.id === 'an-gate' ? CHIME : 0 });
  }
  console.log(`${voice}: ${manifest.clips.length} lines`);
}
// every line's words found in its recording, in one run of the aligner
const byId = new Map(toAlign.map(a => [a.id, a]));
await pythonJob<{ id: string; words?: ([number, number] | null)[]; error?: string }>(xttsPython(), path.join(ROOT, 'tools', 'voice', 'align.py'), {
  items: toAlign.map(({ id, wav, words }) => ({ id, wav, words })),
}, {
  setup: 'npm run voice:setup:xtts',
  onEvent: e => {
    const a = byId.get(e.id);
    if (!a) return;
    if (!e.words) { console.warn(`${e.id}: not aligned (${e.error ?? 'no words'})`); return; }
    list[e.id].words = shownTimes(a.groups, e.words, a.shift);
  },
});
await writeFile(path.join(OUT, 'audio.json'), `${JSON.stringify(list, null, 1)}\n`);
console.log(`audio: ${Object.keys(list).length} lines (${Object.values(list).filter(l => l.words).length} aligned) in ${OUT}`);
