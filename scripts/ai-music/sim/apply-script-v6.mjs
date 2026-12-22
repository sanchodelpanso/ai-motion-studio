// Script v6 (2026-12-21): chapter 2 ("The wall") expanded for visual explanation — Gemini's proposal reviewed by
// Fable (docs/ai-music-explained/drafts/ch2-*). Only the narration of a-song-is-a-wave and too-far-back changes, by
// PATCH, so every other scene keeps its hand edits and its voice clips (a re-import would undo them).
//     node scripts/ai-music/sim/apply-script-v6.mjs [--dry]
// then re-voice the changed lines: POST /api/voice/generate {board, only: <printed clip ids>}.
// too-far-back now holds two visual halves (what the model can see: the window; what it can't: the chorus, the rule);
// it stays one board scene, because a new scene would renumber every later clip id (pNNxx) and re-voice the video.
const API = 'http://127.0.0.1:5845', BOARD = 'ai-music-explained-sim', DRY = process.argv.includes('--dry');

const NARRATION = {
  'a-song-is-a-wave': [
    'First, forget sheet music and lyrics.',
    'To a computer, our lullaby—guitar, drums and voice—is one wave: the exact pattern of air pushing and pulling on your eardrum.',
    'To record it, a computer measures that pressure 44,100 times every second.',
    'That\'s so fast that a thousandth of a second still holds 44 measurements.',
    'Each one is just a number: how far the air is pushed, or pulled.',
    'Line them all up across three minutes, and our song is a ribbon of almost eight million numbers in a row.',
  ],
  'too-far-back': [
    'Now build an AI that writes this song one number at a time.',
    'Each new number only has to sit close to the one before it, and that part is easy: the line stays smooth.',
    'But a model writing raw numbers works from a short window of what it just wrote—a few thousand numbers.',
    'Zoom out, and a single note of the melody lasts half a second: 22,000 numbers.',
    'The window doesn\'t even cover one note.',
    'Next, the chorus has to come back, a minute after we first hear it.',
    'By then it sits two and a half million numbers behind the model—more than 500 windows away.',
    'The model writes something smooth, and it\'s a different tune.',
    'And stretching the window that far means checking every new number against millions of old ones, 44,100 times a second.',
    'So before a machine writes any music, we need one thing: the song stays three minutes long, and its list of numbers gets dramatically shorter.',
  ],
};

const call = async (p, body, method) => { const r = await fetch(API + p, { method: method ?? (body ? 'POST' : 'GET'), headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 800)}`); return JSON.parse(t); };
const doc = await call(`/api/storyboards/${BOARD}`);
const narration = {}, changed = [];
for (const [id, lines] of Object.entries(NARRATION)) {
  const scene = doc.scenes.find(s => s.id === id), n = String(doc.scenes.indexOf(scene) + 1).padStart(2, '0');
  const was = new Map(scene.narration.filter(p => p.say).map(p => [p.id, p.say]));
  narration[id] = lines.map((say, j) => ({ id: `p${n}${String(j + 1).padStart(2, '0')}`, say }));
  for (const p of narration[id]) if (was.get(p.id) !== p.say) changed.push(`${id}__${p.id}`);
}
console.log(JSON.stringify(changed));
if (!DRY) { await call(`/api/storyboards/${BOARD}`, { narration }, 'PATCH'); console.log('patched'); }
