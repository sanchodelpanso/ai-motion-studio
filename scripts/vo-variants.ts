// Voice-over variants to compare in the 2D animatic. Each variant is a dub of the board (src/storyboard/dub.ts) in the
// same voice and the same words: every sentence plays the board's own audio, except the passages the variant has a take
// of, whose sentences are cut out of that take. Chosen in the animatic's voice menu (or with V), the playhead stays at
// the same moment, so one passage can be heard in each variant in turn.
//
//   npx tsx scripts/vo-variants.ts <board> <spec.json>
//
// spec.json: { "passages": { "<name>": ["<scene>__<part>", …] },
//              "variants": [{ "id": "en-warm1", "label": "B warm, take 1", "direction": "…",
//                             "takes": { "<name>": "<wav of the passage read in one go>" },
//                             "sentences": { "<scene>__<part>": "<wav of that sentence>" } }] }
// A passage's take is one recording of all its sentences; they are found in it (forced alignment) and cut apart at the
// middle of the gaps. A sentence can also come on its own. Files of the other sentences are hard links to the board's
// own, so a variant costs only the sentences it has a take of.
// The audio is in renders/voice/<board>/dubs/<id>/, the dub itself in the board; the API is at $API.
import { copyFile, link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { alignLines } from '../tools/voice-align.ts';
import { ROOT } from '../tools/paths.ts';
import { decodeWav, encodeWav, trimEdges, type Pcm } from '../tools/wav.ts';
import type { SpokenClip, VoiceManifest } from '../src/voice/api.ts';

const API = process.env.API ?? 'http://127.0.0.1:5845';
const [board, specFile] = process.argv.slice(2);
if (!board || !specFile) { console.log('npx tsx scripts/vo-variants.ts <board> <spec.json>'); process.exit(0); }
interface Spec { passages: Record<string, string[]>; variants: { id: string; label: string; direction: string; takes: Record<string, string>; sentences?: Record<string, string> }[] }

const call = async (route: string, body?: unknown, method = body === undefined ? 'GET' : 'POST') => {
  const r = await fetch(`${API}${route}`, { method, headers: { 'content-type': 'application/json' }, ...(body !== undefined && { body: JSON.stringify(body) }) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${route}: ${r.status} ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
};
const ms = (n: number) => Math.round(n * 1000) / 1000;

/** The sentences of a passage read in one take, cut apart where the gap between them is middle. */
async function cutApart(wav: string, texts: string[]): Promise<Pcm[]> {
  const pcm = decodeWav(await readFile(wav));
  const words = await alignLines(wav, texts);
  if (!words) throw new Error(`The sentences of ${wav} could not be found in it.`);
  const span = words.map((w, k) => {
    const own = w.filter((x): x is [number, number] => !!x);
    if (!own.length) throw new Error(`No word of "${texts[k].slice(0, 40)}" was found in ${wav}.`);
    return [own[0][0], own.at(-1)![1]] as [number, number];
  });
  const total = pcm.samples.length / pcm.rate, cuts = [0, ...span.slice(1).map((s, k) => (span[k][1] + s[0]) / 2), total];
  return texts.map((_, k) => {
    const { offset: _o, ...kept } = trimEdges({ rate: pcm.rate, samples: pcm.samples.slice(Math.round(cuts[k] * pcm.rate), Math.round(cuts[k + 1] * pcm.rate)) });
    return kept;
  });
}

(async () => {
  const spec = JSON.parse(await readFile(specFile, 'utf8')) as Spec;
  const doc = await call(`/api/storyboards/${board}`);
  const dir = path.join(ROOT, 'renders', 'voice', board);
  const manifest = JSON.parse(await readFile(path.join(dir, 'manifest.json'), 'utf8')) as VoiceManifest;
  const byId = new Map(manifest.clips.map(c => [c.id, c]));
  const lines: Record<string, string> = {};
  for (const s of doc.scenes as { id: string; narration: { id: string; say?: string }[] }[]) for (const n of s.narration) if (n.say) lines[`${s.id}__${n.id}`] = n.say;
  const dubs: Record<string, unknown> = {};

  for (const v of spec.variants) {
    const out = path.join(dir, 'dubs', v.id);
    await rm(out, { recursive: true, force: true });
    await mkdir(out, { recursive: true });
    // what this variant has a take of: sentence → audio
    const own = new Map<string, Pcm>();
    for (const [name, ids] of Object.entries(spec.passages)) {
      const wav = v.takes[name];
      if (!wav) continue;
      const parts = await cutApart(wav, ids.map(id => lines[id]));
      ids.forEach((id, k) => own.set(id, parts[k]));
    }
    for (const [id, wav] of Object.entries(v.sentences ?? {})) {
      const { offset: _o, ...kept } = trimEdges(decodeWav(await readFile(wav)));
      own.set(id, kept);
    }
    const clips: SpokenClip[] = [];
    for (const c of manifest.clips) {
      const pcm = own.get(c.id);
      if (!pcm) {
        // the board's own audio: a hard link (a copy where the disk will not link), so the variant holds only what differs
        await link(path.join(dir, c.file), path.join(out, c.file)).catch(() => copyFile(path.join(dir, c.file), path.join(out, c.file)));
        clips.push(c);
      } else {
        await writeFile(path.join(out, c.file), encodeWav(pcm));
        const { silences: _s, ...rest } = c;
        clips.push({ ...rest, seconds: ms(pcm.samples.length / pcm.rate), instructions: v.direction });
      }
    }
    await writeFile(path.join(out, 'manifest.json'), `${JSON.stringify({ script: `${doc.title} (${v.label})`, model: manifest.model, built: Date.now(), clips } satisfies VoiceManifest, null, 2)}\n`);
    dubs[v.id] = { language: v.label, voice: { engine: doc.voice.engine, voice: doc.voice.voice, model: doc.voice.model, speed: 1, numbers: true, instructions: v.direction }, lines };
    console.log(`${v.id.padEnd(11)} ${v.label.padEnd(18)} ${own.size} sentences of its own: ${[...own].map(([id, p]) => `${id.split('__')[1]} ${(p.samples.length / p.rate).toFixed(2)}s (board ${byId.get(id)!.seconds}s)`).join(', ')}`);
  }
  // registered in the board once their audio is there (a dub already in it keeps its id and has its fields replaced)
  await call(`/api/storyboards/${board}`, { dubs }, 'PATCH');
  console.log(`\n${spec.variants.length} variants are in "${board}": pick one in the animatic's voice menu, or press V there.`);
})().catch(e => { console.error(`✗ ${(e as Error).message}`); process.exit(1); });
