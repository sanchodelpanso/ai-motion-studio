// Script v8 (2026-12-22): chapters 4–8 expanded for visual explanation — Gemini's proposals reviewed by Fable
// (docs/ai-music-explained/drafts/ch4…ch8-*). By PATCH, so every other scene keeps its hand edits and voice clips;
// the-labels and the-close are unchanged. K(n) keeps the scene's current n-th spoken sentence word for word.
//     node scripts/ai-music/sim/apply-script-v8.mjs [--dry]
// then re-voice the printed clip ids: POST /api/voice/generate {board, only: [...]}. Pauses are {pause, seconds}.
const API = 'http://127.0.0.1:5845', BOARD = 'ai-music-explained-sim', DRY = process.argv.includes('--dry');
const P = (pause, seconds) => ({ pause, seconds }), K = n => ({ keep: n });

const NARRATION = {
  // ── chapter 4 · the next token ──
  'like-chatgpt': [
    K(1),
    'A transformer reads every token laid down so far and calculates the odds for what belongs next—not a single rigid answer, but a probability score for all 2,048 sound shapes in the first table.',
    'It learned those odds from real music: the few shapes that fit stand tall, the rest sit near zero.',
  ],
  'pick-and-repeat': [
    'Always take the tallest, and the song gets stuck in a loop.',
    'So it picks one of the likely candidates, drops it in place, and asks again.',
    K(2),
    'Each corrects the one above it, so it has to wait.',
    K(3),
    'In one step, layer one starts a new slice, layer two corrects the slice before, layer three the one before that, and layer four finishes the oldest.',
    'Each finds the ones above it in place, and every step completes a slice.',
    K(4),
    P('the counter holds on 9,000 while the writing edge pulses', 1),
  ],
  'close-enough': [
    'Even better, at 50 steps a second, a whole song fits in view at every step.',
    K(2), K(3), K(4),
    'What it is writing now matches what led into that chorus, so the shapes that followed jump in the odds.',
    P('the chorus tokens land, column by column', 1),
  ],
  // ── chapter 5 · steering with nine words ──
  'words-to-numbers': [
    'Wait—there\'s a catch.',
    'Nothing we\'ve built so far has any idea we asked for a grunge lullaby.',
    'So before the music starts, our nine words go through a separate language model, which turns each word into a compact list of numbers.',
    'Those numbers record what the word means.',
    'So words that mean almost the same get almost the same list: grunge sits right beside punk and distorted, and a long way from lullaby.',
  ],
  'cross-attention': [
    K(1),
    'Each word gets a share of its attention.',
    'It mixes the nine lists in exactly those shares, and the mix is what tilts the odds for the next token.',
    K(3), K(4),
    P('our lullaby plays alone across a passage where the loud guitars give way to the quiet melody; the tape writes at real speed and the shares slide', 3),
    K(2),
  ],
  'the-voice': [
    K(1), K(2), K(3), K(4),
    'The difference is timing: style words pull on every step, lyrics take turns, and a held note keeps one word in charge.',
    P('a real sung line of our lullaby plays alone', 3),
  ],
  // ── chapter 6 · where it learned ──
  'never-heard': [
    K(1), K(2), K(3), K(4),
    'Every shape comes from the same table; their order is one no recording has.',
  ],
  'all-the-music': [
    'It learns those pulls the way the codec learned its shapes.',
    'Take one real recording and its description, turn it into tokens, and hide the next one.',
    'At first the model\'s odds are almost flat, so it misses.',
    'Then the real token comes out, and the model is nudged: after these words, that shape gets better odds.',
    'One nudge changes almost nothing.',
    'So it repeats at every token of every recording—billions of guesses.',
    { keepMatch: 'In a 2024 court filing' },
  ],
  // ── chapter 7 · back to sound ──
  'back-to-sound': [
    K(1), K(2), K(3),
    'First, each column of four tokens pulls its four shapes out of the tables.',
    'Added up, they make one summary a slice: fifty a second.',
    'Then the decoder\'s first layer takes each of those points and stamps a small learned pattern in its place: eight new points for every old one, so fifty a second becomes four hundred.',
    'The next three layers do the same with five, four and four: 2,000, 8,000, 32,000 numbers a second.',
    'And in every layer, those stamps land evenly spaced.',
    'Now it\'s a real wave that can move your speakers.',
    P('our lullaby plays again, with no words over it', 3),
  ],
  'the-other-way': [
    K(1), K(2), K(3),
    P('static cleans into a second of melody', 2.2),
    'And what comes out is not a wave: it\'s summaries, the compressed kind our codec makes.',
    'So even there, once the compressed song is ready, a decoder still has to stretch it back into sound.',
  ],
  // ── chapter 8 · the invisible signature ──
  'the-mark': [
    K(1),
    'Each layer fills in new numbers with the same small stamp, at the same fixed step.',
    'So it leaves a faint ripple at a steady rate: a note nobody played.',
    { keepMatch: 'In 2025, researchers at Deezer' },
    'They\'re far too quiet for any human ear to hear.',
  ],
  'the-check': [
    'Yet average the whole song, and the music blurs into a smooth slope while the comb, fixed in place, stands out sharp.',
    'A recorded song never meets that decoder, so its slope stays bare.',
    { keepMatch: 'A simple check looking only' },
    { keepMatch: 'And platforms need it' },
    { keepMatch: 'In June 2025, a band called' },
    { keepMatch: 'Then it admitted' },
    { keepMatch: 'On its busiest days' },
  ],
};

const call = async (p, body, method) => { const r = await fetch(API + p, { method: method ?? (body ? 'POST' : 'GET'), headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 300)}`); return t ? JSON.parse(t) : null; };
const doc = await call(`/api/storyboards/${BOARD}`);
const narration = {}, changed = [];
for (const [id, lines] of Object.entries(NARRATION)) {
  const scene = doc.scenes.find(s => s.id === id); if (!scene) throw new Error('no scene ' + id);
  const n = String(doc.scenes.indexOf(scene) + 1).padStart(2, '0'), said = scene.narration.filter(p => p.say).map(p => p.say);
  const was = new Map(scene.narration.filter(p => p.say).map(p => [p.id, p.say]));
  narration[id] = lines.map((l, j) => {
    let part = typeof l === 'string' ? { say: l } : l;
    if (part.keep) { if (!said[part.keep - 1]) throw new Error(`${id}: no sentence ${part.keep}`); part = { say: said[part.keep - 1] }; }
    if (part.keepMatch) { const m = said.filter(x => x.startsWith(part.keepMatch)); if (m.length !== 1) throw new Error(`${id}: "${part.keepMatch}" matches ${m.length}`); part = { say: m[0] }; }
    return { id: `p${n}${String(j + 1).padStart(2, '0')}`, ...part };
  });
  for (const p of narration[id]) if (p.say && was.get(p.id) !== p.say) changed.push(`${id}__${p.id}`);
}
if (DRY) for (const [id, ps] of Object.entries(narration)) { console.log(id); for (const p of ps) console.log('  ', p.id, changed.includes(`${id}__${p.id}`) ? '*' : ' ', p.say ?? `[pause ${p.seconds} s: ${p.pause}]`); }
console.log(JSON.stringify(changed)); console.log(changed.length, 'clips to voice');
if (!DRY) { await call(`/api/storyboards/${BOARD}`, { narration }, 'PATCH'); console.log('patched'); }
