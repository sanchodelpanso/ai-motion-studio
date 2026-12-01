// The airport lesson's audio, spoken by VoxCPM2 through VoiceStudio at its best: three voices designed for the lesson and
// saved as VoiceStudio profiles (voice-cast.json, made by cast-voices.py), each line cloned from its profile so a voice
// stays the same from line to line: Amy, the check-in agent; the learner's model lines and words; the announcer, with an
// airport chime before and a public-address sound. All British, as the IPA on screen is. speak-lines.py speaks several
// takes of each line (64 steps, 32-bit float, 48 kHz), keeps the best by what was heard and how it sounds, and masters it;
// spoken lines are kept in renders/voice/airport-lesson/studio and only new or changed ones are spoken again (`--again
// id,id` speaks those anew). Each line is written as AAC (Apple's encoder) in the board's asset folder; audio.json lists
// them with their words as the subtitles show them, how long they run, and when each word is said (forced-aligned with
// wav2vec2, tools/voice/align.py), for the player to light the words.
// A line is written as shown, with {shown|spoken} where the subtitle and the voice differ ("Seat {14C,|fourteen C,}").
// VoiceStudio must be open, with VoxCPM2 installed.
//   node --import tsx showcases/english/voices.ts [--takes 5] [--again id,id]
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spokenLetters } from '../../src/voice/alignment.ts';
import { xttsPython } from '../../tools/voice.ts';
import { pythonJob } from '../../tools/voice-python.ts';

const BOARD = 'check-in-at-the-airport';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.join(HERE, '..', '..');
const OUT = path.join(ROOT, 'scenes', 'assets', BOARD, 'audio'), RUNS = path.join(ROOT, 'renders', 'voice', 'airport-lesson', 'studio'), MASTER = path.join(RUNS, 'master');
const LINES: Record<string, { id: string; text: string }[]> = {
  // Amy, the check-in agent
  amy: [
    { id: 'a-sp-passport', text: 'Morning! Passport first, please.' },
    { id: 'a-sp-pass', text: 'And your boarding pass?' },
    { id: 'a-sp-suitcase', text: 'Is that your suitcase?' },
    { id: 'a-sp-carryon', text: 'And just the one carry-on?' },
    { id: 'a-sp-tag', text: 'Lovely. And here\'s your luggage tag.' },
    { id: 'a-05-hello', text: 'Thanks for waiting! You\'re in seat {14B|fourteen B} at the moment. That\'s a middle seat.' },
    { id: 'a-05-yes', text: 'Let me check… Yes, {14A|fourteen A} is free. It\'s a window seat, and it\'s yours.' },
    { id: 'a-05-brisk', text: 'Right. Let me check… {14A|Fourteen A} is free. It\'s yours.' },
    { id: 'a-06-over', text: 'It\'s {24.6|twenty-four point six} kilos, I\'m afraid. The limit is {23,|twenty-three,} so that\'s a {£60|sixty-pound} excess fee.' },
    { id: 'a-06-goahead', text: 'Of course. Go ahead.' },
    { id: 'a-06-liquid', text: 'Careful: nothing over {100 ml|a hundred millilitres} in your carry-on. Security will take it.' },
    { id: 'a-06-under', text: 'Perfect, that\'s within the limit now. No fee!' },
    { id: 'a-07-ask', text: 'Did you pack your bag yourself? And are you carrying any liquids over {100 ml?|a hundred millilitres?}' },
    { id: 'a-07-ok', text: 'Lovely, thank you. Your bag\'s all checked in.' },
    { id: 'a-07-joke', text: 'Inside the suitcase? I hope not!' },
    { id: 'a-07-friend', text: 'Ah. Then I\'ll need to ask you a few more questions, I\'m afraid.' },
    { id: 'a-08-open', text: 'Anything else I can help you with before you go?' },
    // version 4 (showcases/english/v4): the queue, the counter's first exchange, the blunt request's answer, the bottle
    // remembered at the security question, her answers to the three questions, and the words to compare
    { id: 'a-01-next', text: 'Morning! Next in line, please.' },
    { id: 'a-02-where', text: 'Good morning! Where are you flying to today?' },
    { id: 'a-02-thanks', text: 'Lisbon, lovely. Thank you.' },
    { id: 'a-04-icy', text: 'Right. I\'ll see what I can do.' },
    { id: 'a-07-bottle', text: 'One moment. Isn\'t that a {500 ml|five hundred millilitre} bottle in your carry-on? I\'ll have to take that, I\'m afraid.' },
    { id: 'a-08-time', text: 'Boarding starts at {10:10,|ten past ten,} so you\'ve got about twenty minutes.' },
    { id: 'a-08-gate', text: 'Gate {14:|fourteen:} go through security, and it\'s on your left.' },
    { id: 'a-08-coffee', text: 'Yes, there\'s a coffee bar just after security, on the right.' },
    { id: 'm-fly', text: 'I\'m flying to Lisbon. Here is my passport.' },
    { id: 'm-window', text: 'Could I possibly have a window seat?' },
    { id: 'm-packed', text: 'Yes, I packed it myself.' },
    { id: 'n-14', text: '{four-TEEN|Fourteen.}' },
    { id: 'n-40', text: '{FOR-ty|Forty.}' },
    { id: 'n-502', text: '{five-oh-two|Five oh two.}' },
    { id: 'n-520', text: '{five-twenty|Five twenty.}' },
    { id: 'n-1010', text: 'Ten past ten.' },
    { id: 'v-over', text: 'Over the limit.' },
    { id: 'v-fee', text: 'Excess fee.' },
    { id: 'v-within', text: 'Within the limit.' },
  ],
  // the learner's model lines and words
  you: [
    { id: 'w-passport', text: 'Passport.' },
    { id: 'w-boardingpass', text: 'Boarding pass.' },
    { id: 'w-suitcase', text: 'Suitcase.' },
    { id: 'w-carryon', text: 'Carry-on.' },
    { id: 'w-tag', text: 'Luggage tag.' },
    { id: 'y-window', text: 'Could I possibly have a window seat?' },
    { id: 'y-move', text: 'Could I move a few things to my carry-on?' },
    { id: 'y-boarding', text: 'Could you tell me what time boarding starts?' },
    { id: 'y-blunt', text: 'Give me a window seat.' },
    { id: 'y-gate', text: 'Could you tell me how to get to Gate {14?|fourteen?}' },
    { id: 'y-coffee', text: 'Is there somewhere I can get a coffee?' },
  ],
  // the terminal's announcements (a chime first, a public-address sound)
  pa: [
    { id: 'pa-03', text: 'Good morning, and welcome to Terminal 5. Flight {BA502|B A five oh two} to Lisbon is expected to board from gate {14.|fourteen.} Please keep your bags with you at all times.' },
    { id: 'pa-09', text: 'Attention, please. Flight {BA520|B A five twenty} to Lyon will now depart from gate {40.|forty.} Passengers on flight {BA502|B A five oh two} to Lisbon: boarding starts at {10:10|ten past ten} from gate {14,|fourteen,} on the left after security.' },
  ],
};
/** The pace a line wants (syllables a second): what the learner repeats goes slower than Amy's own talk. */
const paceOf = (role: string, id: string) => role === 'pa' ? 3.9 : role === 'you' || /^m-/.test(id) ? 3.6 : /^[nv]-/.test(id) ? 3.4 : 4.3;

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

await mkdir(OUT, { recursive: true }); await mkdir(RUNS, { recursive: true });
const all = Object.entries(LINES).flatMap(([role, lines]) => lines.map(l => ({ role, id: l.id, ...parse(l.text) })));
await writeFile(path.join(RUNS, 'lines.json'), JSON.stringify(all.map(l => ({ id: l.id, role: l.role, text: l.spoken, pace: paceOf(l.role, l.id), ...((l.role === 'you' || /^[mnv]-/.test(l.id)) && { slow: true }) })), null, 1));
// spoken and mastered (speak-lines.py), in VoiceStudio's own Python
execFileSync(process.env.VOICESTUDIO_PYTHON ?? path.join(os.homedir(), 'Desktop', 'VoiceStudio', '.venv', 'bin', 'python'), ['-W', 'ignore', path.join(HERE, 'speak-lines.py'), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, HF_HUB_OFFLINE: '1' } });
const { voiceAt } = JSON.parse(await readFile(path.join(MASTER, 'master.json'), 'utf8')) as { voiceAt: number };

const list: Record<string, { file: string; text: string; seconds: number; words?: ([number, number] | null)[] }> = {};
const toAlign: { id: string; wav: string; words: string[]; groups: { shown: string[]; spoken: string[] }[]; shift: number }[] = [];
const seconds = (f: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
for (const l of all) {
  const dest = path.join(OUT, `${l.id}.m4a`), pa = l.role === 'pa';
  execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', '-b', pa ? '224000' : '160000', '-q', '127', '-s', '2', path.join(MASTER, `${l.id}.wav`), dest]);
  list[l.id] = { file: `audio/${l.id}.m4a`, text: l.shown, seconds: r2(seconds(dest)) };
  toAlign.push({ id: l.id, wav: path.join(MASTER, `${l.id}-dry.wav`), words: l.spoken.split(/\s+/).map(spokenLetters), groups: l.groups, shift: pa ? voiceAt : 0 });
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
