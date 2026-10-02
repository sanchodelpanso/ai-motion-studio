// Voice-over from the terminal: speak a clip script with Kokoro-82M, one WAV per clip plus the full track.
//   npm run voice -- narration/arrays-voiceover-tts.txt [--voice af_heart] [--speed 1] [--fit 1.2] [--runtime 8:00]
//   npm run voice -- narration/arrays-voiceover-tts.txt --only 03,16      speak these again; the track is rebuilt
//   npm run voice -- --voices
// Writes renders/voice/<script name>/: clip-01.wav …, <script name>.wav and manifest.json.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { formatTimecode, parseTimecode, parseVoiceScript, pickClips, wordsPerMinute } from '../src/voice/script.ts';
import { ROOT } from '../tools/scene-store.ts';
import { DEFAULT_VOICE, listVoices, runVoice, voiceProblems, type SpokenClip } from '../tools/voice.ts';

const args = process.argv.slice(2);
const flag = (f: string) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const USAGE = 'Usage: npm run voice -- <script.txt> [--voice af_heart] [--speed 1] [--fit 1.2] [--runtime 8:00] [--only 03,12b] [--out dir]\n       npm run voice -- --voices';

async function main() {
  const problems = voiceProblems();
  if (problems.length) {
    for (const p of problems) console.error(`✗ ${p.message}${p.fix ? `\n  ${p.fix}` : ''}`);
    return 1;
  }
  if (args.includes('--voices')) {
    console.log(listVoices().join('  '));
    return 0;
  }
  const file = positional[0];
  if (!file) { console.log(USAGE); return 1; }

  const script = parseVoiceScript(await readFile(file, 'utf8'), flag('--runtime') ? parseTimecode(flag('--runtime')!) : undefined);
  const clips = flag('--only') ? pickClips(script.clips, flag('--only')!.split(',').map(s => s.trim()).filter(Boolean)) : script.clips;
  const speed = Number(flag('--speed') ?? 1), fit = flag('--fit') ? Number(flag('--fit')) : undefined;
  if (!(speed > 0.5 && speed <= 2)) { console.error('--speed must be between 0.5 and 2.'); return 1; }
  if (fit !== undefined && !(fit >= speed && fit <= 2)) { console.error('--fit is the fastest speed a retake may use: at least --speed, at most 2.'); return 1; }

  const name = path.basename(file).replace(/\.[a-z0-9]+$/i, '');
  const out = path.resolve(flag('--out') ?? path.join(ROOT, 'renders', 'voice', name));
  const voice = flag('--voice') ?? DEFAULT_VOICE;
  const started = Date.now();
  console.log(`Kokoro (${voice}, speed ${speed}${fit ? `, fit up to ${fit}` : ''}) is speaking ${clips.length} of ${script.clips.length} clips from ${file}…`);

  const line = (c: SpokenClip) => {
    const over = c.slot !== undefined && c.seconds > c.slot;
    const text = script.clips.find(s => s.id === c.id)!.text;
    const fitInfo = c.slot !== undefined ? `${c.seconds.toFixed(1)}s of ${c.slot.toFixed(1)}s` : `${c.seconds.toFixed(1)}s`;
    return `  ${over ? '✗' : '✓'} ${c.id.padEnd(4)} ${formatTimecode(c.start)}  ${fitInfo.padEnd(15)} ${String(wordsPerMinute(text, c.seconds)).padStart(3)} wpm${c.speed !== speed ? `  (retake at ${c.speed})` : ''}  ${c.title}${over ? `  ← runs ${(c.seconds - c.slot!).toFixed(1)}s into the next clip` : ''}`;
  };
  const manifest = await runVoice({ script, clips, out, name, voice, speed, fit, onClip: c => console.log(line(c)) });

  const over = manifest.clips.filter(c => c.slot !== undefined && c.seconds > c.slot);
  const track = path.join(out, manifest.track!), relative = path.relative(process.cwd(), track);
  console.log(`\nTrack: ${relative.startsWith('..') ? track : relative}  (${manifest.clips.length} clips, ${Math.round((Date.now() - started) / 1000)}s)`);
  if (over.length) console.log(`${over.length} clip(s) overrun their slot: ${over.map(c => c.id).join(', ')}. Speak them faster with --only ${over.map(c => c.id).join(',')} --fit 1.25, or trim the text.`);
  return 0;
}

main().then(code => process.exit(code), e => { console.error((e as Error).message); process.exit(1); });
