// The airport lesson's audio, spoken by VoxCPM2 through VoiceStudio (tools/voice-voicestudio.ts): three voices designed
// for the lesson from a description and saved as VoiceStudio profiles (voice-cast.json, made by cast-voices.py), each
// line cloned from its profile so a voice stays the same from line to line: Amy, the check-in agent; the learner's
// model lines and words; the announcer, with an airport chime before and a public-address sound (band-limited, in a hall's long echo). All British, as the
// IPA on screen is. Each line has its own take (a seed, voice-cast.json `seeds`, else one drawn from its id) and may
// have a direction (`directions`: "slow" for the learner's model phrases, the one VoxCPM2 reliably follows), so a run
// gives the same audio and a bad take is re-rolled by changing its seed alone; spoken lines are kept in
// renders/voice/airport-lesson/<voice>/ and only new or changed ones are spoken again. Each line is written as AAC in
// the board's asset folder; audio.json lists them with their words as the subtitles show them, how long they run, and
// when each word is said (forced-aligned with wav2vec2, tools/voice/align.py), for the player to light the words.
// A line is written as shown, with {shown|spoken} where the subtitle and the voice differ ("Seat {14C,|fourteen C,}").
// VoiceStudio must be open, with VoxCPM2 installed.
//   node --import tsx showcases/english/voices.ts
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spokenLetters } from '../../src/voice/alignment.ts';
import { runVoice, xttsPython } from '../../tools/voice.ts';
import { pythonJob } from '../../tools/voice-python.ts';

const BOARD = 'check-in-at-the-airport';
const HERE = path.dirname(new URL(import.meta.url).pathname), ROOT = path.join(HERE, '..', '..');
const OUT = path.join(ROOT, 'scenes', 'assets', BOARD, 'audio'), RUNS = path.join(ROOT, 'renders', 'voice', 'airport-lesson');
/** The cast: each voice's VoiceStudio profile (designed by cast-voices.py), and a seed for any line re-rolled by hand. */
const CAST = JSON.parse(await readFile(path.join(HERE, 'voice-cast.json'), 'utf8')) as { model: string; voices: Record<string, { profile: string; name: string }>; seeds?: Record<string, number>; directions?: Record<string, string> };
/** A line's take: its own when one is set, else one drawn from its id (the same every run). */
const seedOf = (id: string) => CAST.seeds?.[id] ?? 100000 + parseInt(createHash('sha1').update(id).digest('hex').slice(0, 8), 16) % 900000;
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

const list: Record<string, { file: string; text: string; seconds: number; words?: ([number, number] | null)[] }> = {};
const toAlign: { id: string; wav: string; words: string[]; groups: { shown: string[]; spoken: string[] }[]; shift: number }[] = [];
const seconds = (f: string) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
for (const [role, lines] of Object.entries(LINES)) {
  const cast = CAST.voices[role];
  if (!cast) throw new Error(`voice-cast.json has no voice "${role}".`);
  const out = path.join(RUNS, role), parsed = new Map(lines.map(l => [l.id, parse(l.text)]));
  await mkdir(out, { recursive: true });
  // each line with its take: the same words and seed are the same audio, so an unchanged line is kept from the last run
  const manifest = await runVoice({
    engine: 'voicestudio', model: CAST.model, voice: cast.profile, speed: 1, out, name: 'track', numbers: false,
    script: { title: `${BOARD} ${role}`, format: 'narration', clips: lines.map((l, i) => ({ id: l.id, title: l.id, start: i * 12, text: `${CAST.directions?.[l.id] ? `[emotion:${CAST.directions[l.id]}] ` : ''}[seed:${seedOf(l.id)}] ${parsed.get(l.id)!.spoken}` })) },
  } as Parameters<typeof runVoice>[0]);
  for (const c of manifest.clips) {
    const spoken = path.isAbsolute(c.file) ? c.file : path.join(out, c.file), file = `${c.id}.m4a`, dest = path.join(OUT, file), p = parsed.get(c.id)!;
    // the take's silence at either end cut to a breath (VoxCPM2 can leave most of a second before the first word), before
    // it is encoded and aligned, so the words' times are the file's
    const src = path.join(out, 'trimmed', `${c.id}.wav`);
    await mkdir(path.dirname(src), { recursive: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', spoken, '-af', 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.08,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.2,areverse', src]);
    if (c.id.startsWith('pa-')) {
      // the airport's three-note chime, then the voice as a public-address system has it: band-limited, a little room
      const chime = path.join(out, 'chime.wav');
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=784:duration=0.42', '-f', 'lavfi', '-i', 'sine=frequency=659:duration=0.42', '-f', 'lavfi', '-i', 'sine=frequency=523:duration=0.8',
        '-filter_complex', '[0]afade=t=out:st=0.1:d=0.32,volume=0.35[a];[1]afade=t=out:st=0.1:d=0.32,volume=0.35[b];[2]afade=t=out:st=0.15:d=0.65,volume=0.35[c];[a][b][c]concat=n=3:v=0:a=1,aresample=24000[out]', '-map', '[out]', chime]);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', chime, '-i', src, '-filter_complex',
        '[1]aresample=24000,highpass=f=280,lowpass=f=3600,apad=pad_dur=0.9,aecho=0.85:0.6:57|97|149|223|331:0.34|0.27|0.21|0.15|0.1,volume=1.35[v];[0]aecho=0.85:0.6:83|171|290:0.3|0.2|0.12[ch];[ch][v]concat=n=2:v=0:a=1[out]', '-map', '[out]', '-ac', '1', '-c:a', 'aac', '-b:a', '96k', dest]);
    } else execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-c:a', 'aac', '-b:a', '96k', dest]);
    list[c.id] = { file: `audio/${file}`, text: p.shown, seconds: r2(seconds(dest)) };
    toAlign.push({ id: c.id, wav: src, words: p.spoken.split(/\s+/).map(spokenLetters), groups: p.groups, shift: c.id.startsWith('pa-') ? CHIME : 0 });
  }
  console.log(`${role} (${cast.name}): ${manifest.clips.length} lines`);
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
