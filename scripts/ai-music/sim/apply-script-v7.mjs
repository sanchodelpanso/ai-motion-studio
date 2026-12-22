// Script v7 (2026-12-21): chapter 3 ("Sound becomes an alphabet") expanded for visual explanation — Gemini's proposal
// reviewed by Fable (docs/ai-music-explained/drafts/ch3-*). the-codec is unchanged; one-slice, leftovers, how-it-learns
// and a-book-of-sound change by PATCH, so every other scene keeps its hand edits and voice clips.
//     node scripts/ai-music/sim/apply-script-v7.mjs [--dry]
// then re-voice the printed clip ids: POST /api/voice/generate {board, only: [...]}. Pauses are {pause, seconds}.
const API = 'http://127.0.0.1:5845', BOARD = 'ai-music-explained-sim', DRY = process.argv.includes('--dry');
const P = (pause, seconds) => ({ pause, seconds });

const NARRATION = {
  'one-slice': [
    'Grab just one of those slices: a fiftieth of a second, 640 numbers.',
    'The first half of the codec, the encoder, squeezes them in stages into a summary—a much shorter list that describes how this sliver sounds.',
    'Then it carries that summary along a table of 2,048 ready-made summaries, called sound shapes, and measures the gap to each one.',
    'Most miss by a mile.',
    'One almost fits.',
    'So instead of 640 numbers, the codec keeps only where that shape sits in the table: shape number 1,409.',
    'That single number is a token.',
  ],
  'leftovers': [
    'One shape from a fixed table is only a rough fit.',
    'Here is our lullaby rebuilt from first-table tokens alone.',
    P('our lullaby decoded from table 1 only (a real EnCodec render)', 3.5),
    'So the codec subtracts the match from the summary, and what remains is a leftover: everything the first shape missed.',
    'It looks that leftover up in a second table, whose shapes are smaller, and adds the match on top.',
    'The fit tightens and the leftover shrinks.',
    'A third table does it again, then a fourth.',
    'Each slice is now four tokens: one broad stroke, and three corrections, each fixing what the one before it missed.',
    'Four small tables, stacked this way, can spell out 17 trillion different slices.',
    'Now hear all four.',
    P('the same passage: table 1 only, then all four tables (real EnCodec renders)', 5),
  ],
  'how-it-learns': [
    'And nobody draws those shapes by hand.',
    'At the start, all four tables hold nonsense.',
    'The codec takes a real clip of music, squeezes it into tokens, and hands them to its other half, the decoder, which rebuilds the wave.',
    'The first copy is a mess.',
    'So the codec measures how far off it is and nudges everything a little: each chosen shape moves toward the summary it stands in for, and the encoder and decoder shift with it.',
    'One nudge changes almost nothing.',
    'Millions of clips later, the nonsense has become four tables of useful shapes, and the copy comes back sounding like the original.',
    'Keep that decoder in mind; it comes back at the end.',
  ],
  'a-book-of-sound': [
    'Look at what that buys us.',
    'Fifty slices, four tokens each: one second of music drops from 32,000 numbers to 200 tokens, a hundred and sixty times shorter.',
    'And across our whole lullaby, the song stays three minutes long while its list shrinks from millions of numbers to 36,000 tokens.',
    'Roughly the length of a short book—written in an alphabet of sound.',
  ],
};

const call = async (p, body, method) => { const r = await fetch(API + p, { method: method ?? (body ? 'POST' : 'GET'), headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 800)}`); return JSON.parse(t); };
const doc = await call(`/api/storyboards/${BOARD}`);
const narration = {}, changed = [];
for (const [id, lines] of Object.entries(NARRATION)) {
  const scene = doc.scenes.find(s => s.id === id), n = String(doc.scenes.indexOf(scene) + 1).padStart(2, '0');
  const was = new Map(scene.narration.filter(p => p.say).map(p => [p.id, p.say]));
  narration[id] = lines.map((l, j) => ({ id: `p${n}${String(j + 1).padStart(2, '0')}`, ...(typeof l === 'string' ? { say: l } : l) }));
  for (const p of narration[id]) if (p.say && was.get(p.id) !== p.say) changed.push(`${id}__${p.id}`);
}
console.log(JSON.stringify(changed));
if (!DRY) { await call(`/api/storyboards/${BOARD}`, { narration }, 'PATCH'); console.log('patched'); }
