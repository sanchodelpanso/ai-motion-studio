// A board's played takes laid on the voice as it is now, after a voice job moved the words (scripts/voice-pace.ts, a
// re-voice, an edit to the cut). A take's clips are drawn on their own clock and fitted onto the voice by the solver
// (src/mg/time.ts), which wants three things true of that clock:
//   · a word clip's `at` (its place in the drawing) is where its word is spoken, so clips with and without one agree on
//     the order (an old `at` against a new word time made the solver drop words);
//   · a clip put at seconds by hand plays at those seconds on the voice, so when the words move it moves with them;
//   · the take's length is the voice's, so the end of the drawing is the end of the voice.
//
//   npx tsx scripts/takes-pin.ts check <board>        what the solver does with each played take now (nothing is written)
//   npx tsx scripts/takes-pin.ts pin <board> [--dry]  the clips moved onto the voice as it is laid out now
//                                [--before <backup>]  the voice as it was (default: what scripts/voice-pace.ts keeps)
//                                [--anchors <file>]   sentences that were reworded since, and where their words went
//                                [--words-only]       only the clips on words (safe to repeat; the clips at seconds are carried once)
//
// `pin` needs the voice as it was before, to carry the clips at seconds over: the board file and the word times that
// scripts/voice-pace.ts keeps in <voice folder>/original-pace/ (board.json and clip-*.align.json), or a backup folder
// with board.json and the clips' align files (in <backup>/voice or in the folder itself). After a rewrite of the narration
// the voice as it was is the backup taken before it: original-pace is older (before later lines were added).
// `--anchors` is {scene: {part: {map: {oldWordNumber: newWordNumber}}}} (scripts/narration-remap.py writes it): in a
// reworded sentence the word that was said is the word that is said now, not the one with the same number.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readGraph, carried } from '../tools/motion/project-files.ts';
import { spanOf, takeVoice } from '../tools/motion/store.ts';
import { solveTiming } from '../src/mg/time.ts';
import { alignmentWords } from '../src/voice/alignment.ts';
import { durationOf, isPause, type StoryboardDoc } from '../src/storyboard/types.ts';
import { ROOT } from '../tools/paths.ts';
import type { Sequence, WordRef } from '../src/mg/types.ts';

const args = process.argv.slice(2), [step, board] = args.filter(a => !a.startsWith('--')), dry = args.includes('--dry'), wordsOnly = args.includes('--words-only');
const flag = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const motionDir = join(ROOT, 'storyboards', 'motion'), beforeDir = flag('--before');
const originals = beforeDir ? (existsSync(join(beforeDir, 'voice')) ? join(beforeDir, 'voice') : beforeDir) : join(ROOT, 'renders', 'voice', board ?? '', 'original-pace');
const beforeFile = beforeDir ? join(beforeDir, 'board.json') : join(originals, 'board.json');
/** scene → part → how the old sentence's word numbers went to the new one's (only sentences that were reworded). */
const reworded: Record<string, Record<string, { map: Record<string, number> }>> = flag('--anchors') ? JSON.parse(readFileSync(flag('--anchors')!, 'utf8')) : {};
const ms = (n: number) => Math.round(n * 1000) / 1000;
const readDoc = (file: string): StoryboardDoc => JSON.parse(readFileSync(file, 'utf8'));
type Clip = Record<string, any>;

/** The takes that play, in the video's order. */
const playedKeys = (graph: any): string[] => [...new Set(Object.values(graph.play ?? {}) as string[])];

/** What the solver does with a take on the voice now: the words it kept, how far each clip lands from its word, what it dropped. */
function check(doc: StoryboardDoc, graph: any) {
  for (const key of playedKeys(graph)) {
    const seq = graph.sequences[key] as Sequence, { duration, wordAt } = takeVoice(doc, seq);
    const timing = solveTiming(seq, { duration, wordAt });
    let word = 0, off = 0, worst = 0, worstId = '';
    for (const c of seq.clips) {
      const r = c.start as any;
      if (!('part' in r)) continue;
      const t = wordAt(r as WordRef), got = timing.solved.get(c.id);
      if (t == null || !got) continue;
      word++;
      const want = r.edge === 'end' ? Math.max(0, t - c.length) : t, dev = Math.abs(got[0] - want);
      if (dev > 0.05) off++;
      if (dev > worst) { worst = dev; worstId = c.id; }
    }
    // what counts is a word let go: a moment the scene opens on stays at the start whatever its anchor (how a take is meant
    // to begin), and the clips set at second 0 all "cross" each other there without any of them moving
    const wordMoments = new Set(seq.clips.filter(c => 'part' in (c.start as object)).map(c => c.moment ?? c.id));
    const lost = timing.dropped.filter(d => wordMoments.has(d.moment) && !/opens on it/.test(d.why));
    console.log(`${key.padEnd(26)} ${duration.toFixed(1).padStart(6)} s  ${String(seq.clips.length).padStart(3)} clips, ${String(word).padStart(3)} on words: ${off} more than 50 ms off (worst ${worst.toFixed(2)} s ${worstId}); words let go ${lost.length}${lost.length ? `: ${lost.slice(0, 5).map(d => `${d.moment} (${d.why})`).join(', ')}${lost.length > 5 ? '…' : ''}` : ''}`);
  }
}

// ---- the words of a take, on its clock, in a layout: by scene, sentence and word ----

function wordTimes(doc: StoryboardDoc, alignDir: string, seq: Sequence, moved: typeof reworded = {}): Map<string, number> {
  const out = new Map<string, number>();
  for (const { scene, at } of spanOf(doc, seq)) {
    out.set(`${scene.id}|^`, at); out.set(`${scene.id}|$`, ms(at + durationOf(scene)));
    for (const p of scene.voiceTiming?.parts ?? []) {
      out.set(`${scene.id}|${p.id}|^`, ms(at + p.start)); out.set(`${scene.id}|${p.id}|$`, ms(at + p.end));
      const n = scene.narration.find(x => x.id === p.id), file = join(alignDir, `clip-${scene.id}__${p.id}.align.json`);
      if (!n || isPause(n) || !existsSync(file)) continue;
      // a reworded sentence: this word of the old one is that word of the new one
      const to = moved[scene.id]?.[p.id]?.map;
      alignmentWords(JSON.parse(readFileSync(file, 'utf8'))).forEach((w, i) => {
        const j = to?.[String(i)] ?? i;
        out.set(`${scene.id}|${p.id}|${j}`, ms(at + p.start + w.start)); out.set(`${scene.id}|${p.id}|${j}$`, ms(at + p.start + w.end));
      });
    }
  }
  return out;
}

/** The map from a time in the old layout to the same moment of the speech in the new one: through every word both have. */
function timeMap(old: Map<string, number>, now: Map<string, number>): (t: number) => number {
  const pairs = [...old].flatMap(([k, a]) => now.has(k) ? [[a, now.get(k)!] as [number, number]] : []).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const knots: [number, number][] = [[0, 0]];
  for (const [a, b] of pairs) {
    const last = knots.at(-1)!;
    if (a > last[0] + 1e-6 && b >= last[1]) knots.push([a, b]);
  }
  return t => {
    if (t <= knots[0][0]) return t - knots[0][0] + knots[0][1];
    for (let i = 1; i < knots.length; i++) {
      const [a, p] = knots[i - 1], [b, q] = knots[i];
      if (t <= b) return p + (q - p) * (t - a) / (b - a);
    }
    const [a, p] = knots.at(-1)!;
    return p + (t - a);
  };
}

// ---- a take's files ----

function clipFiles(takeDir: string, take: any): string[] {
  const c = take.clips;
  return c.$scenes ? c.$scenes.map((s: any) => join(takeDir, s.file)) : [join(takeDir, c.$lines)];
}
const readLines = (file: string): Clip[] => readFileSync(file, 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));

function pin(doc: StoryboardDoc, graph: any) {
  if (!existsSync(beforeFile)) throw new Error(`${beforeFile} is missing: scripts/voice-pace.ts keeps the board as it was there (or give --before a backup).`);
  const before = readDoc(beforeFile);
  let total = 0, onWords = 0, atSeconds = 0, parked = 0, lost = 0;
  for (const key of playedKeys(graph)) {
    const seq = graph.sequences[key] as Sequence, takeDir = join(motionDir, board, 'takes', key), takeFile = join(takeDir, 'take.json');
    const takeText = readFileSync(takeFile, 'utf8'), take = JSON.parse(takeText);
    const { duration, wordAt } = takeVoice(doc, seq);
    const old = wordTimes(before, originals, seq, reworded), now = wordTimes(doc, join(ROOT, 'renders', 'voice', board), seq), mapT = timeMap(old, now);
    const stored = take.length as number, was = spanOf(before, seq).reduce((n, x) => n + durationOf(x.scene), 0);
    // the clips at seconds are on the voice as it was: a take whose length is not that voice's was laid on another one
    if (!wordsOnly && Math.abs(stored - was) > 0.05) console.log(`  ${key}: its length ${stored} s is not the voice before's (${ms(was)} s): the clips at seconds may be laid on another voice`);
    for (const file of clipFiles(takeDir, take)) {
      const clips = readLines(file);
      for (const c of clips) {
        total++;
        const s = c.start;
        if ('part' in s) {
          const t = wordAt(s as WordRef);
          if (t == null) { lost++; console.log(`  ${key}: ${c.id} has no word "${s.said}" in ${s.part} now: left as it is`); continue; }
          // never before the take starts: the solver holds a moment to 0, and a clip a hair before 0 would lose to a rest clip at 0 in a carry's end state
          s.at = ms(Math.max(0, s.edge === 'end' ? t - c.length : t)); onWords++;
        } else if (!wordsOnly && typeof s.at === 'number' && s.at > 0.05) {
          if (c.length <= 0.05 && s.at >= stored - 0.5) { s.at = ms(Math.max(0, duration - (stored - s.at))); parked++; }
          else {
            const a = mapT(s.at), b = mapT(s.at + c.length);
            s.at = ms(a); if (c.length > 0.1) c.length = ms(Math.max(0.05, b - a));
            atSeconds++;
          }
        }
      }
      if (!dry) writeFileSync(file, clips.map(c => `${JSON.stringify(c)}\n`).join(''));
    }
    // the take's length is the voice's, and each scene file says where its scene starts
    let text = takeText.replace(/^( "length": )[0-9.eE+-]+/m, `$1${ms(duration)}`);
    for (const { scene, at } of spanOf(doc, seq)) text = text.replace(new RegExp(`("scene":"${scene.id}","at":)[0-9.eE+-]+`), `$1${at}`);
    if (!dry && text !== takeText) writeFileSync(takeFile, text);
    console.log(`${key.padEnd(26)} length ${stored} → ${ms(duration)}`);
  }
  console.log(`\n${total} clips: ${onWords} on words pinned, ${atSeconds} at seconds carried over, ${parked} parked at the end moved, ${lost} words not found.${dry ? ' (dry run: nothing written)' : ''}`);
}

(() => {
  if (!board || !['check', 'pin'].includes(step)) { console.log('npx tsx scripts/takes-pin.ts check|pin <board> [--dry]'); return; }
  const doc = readDoc(join(ROOT, 'storyboards', `${board}.json`)), graph: any = carried(readGraph(motionDir, board)!);
  if (step === 'check') return check(doc, graph);
  pin(doc, graph);
  console.log('\nAfter:');
  check(doc, carried(readGraph(motionDir, board)!));
})();
