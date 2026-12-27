// Script v9 (2026-12-23): the final pass. The creator's script and its order stay; this only
//  · gives the note and the chorus a pause of their own, so they are heard and not talked over (comment 13),
//  · lets three big lines land (the token, the confession, the comb),
//  · joins the story where two parts did not meet: we build our lullaby MusicGen's way (so the confession in
//    the-other-way is true), the decoder is tied to the fingerprint the opening promised, the four tables stay
//    "tables" (a "layer" is a decoder's stage in chapter 7), the lyrics come from somewhere, and the closing 97 is
//    people, as it was in the opening.
// By PATCH. New parts get ids of their own (p0404a …), so no other clip is renumbered or voiced again.
//     node scripts/ai-music/sim/apply-script-v9.mjs [--dry]
// then POST /api/voice/generate {board, only: [the printed ids]}, make-timeline.mjs, make-sound.mjs.
const API = 'http://127.0.0.1:5845', BOARD = 'ai-music-explained-sim', DRY = process.argv.includes('--dry');
const SAY = {
  'too-far-back': { p0404: 'Zoom out, and a single note of the melody lasts half a second.' },
  'the-codec': { p0504: 'Because MusicGen\'s insides are completely open, let\'s pop the hood on that one, and build our lullaby its way.' },
  'how-it-learns': { p0808: 'Keep that decoder in mind: it\'s where the hidden fingerprint comes from.' },
  'pick-and-repeat': {
    p1105: 'With a clever little stagger, though, MusicGen predicts from all four tables at once—each table trailing just one step behind the table before it.',
    p1106: 'In one step, table one starts a new slice, table two corrects the slice before, table three the one before that, and table four finishes the oldest.',
  },
  'the-voice': { p1504: 'A singing voice is just more tokens, steered the same way by the lyrics the app writes from our nine words.' },
  'the-close': { p2301: '97 out of 100 of us can\'t hear the difference, and the technology is only getting sharper.' },
};
const AFTER = {   // scene → part → what follows it
  'too-far-back': {
    p0404: [{ id: 'p0404a', pause: 'one real half-second note of our lullaby, alone', seconds: 1.5 }, { id: 'p0404b', say: 'That\'s 22,000 numbers.' }],
    p0406: [{ id: 'p0406a', pause: 'the chorus as we first heard it, alone', seconds: 2.6 }],
  },
  'one-slice': { p0607: [{ id: 'p0607a', pause: 'the token lands and stays', seconds: .8 }] },
  'the-other-way': { p2002: [{ id: 'p2002a', pause: 'the confession lands', seconds: .8 }] },
  'the-check': { p2201: [{ id: 'p2201a', pause: 'the comb stands on the smooth slope', seconds: .8 }] },
};
const call = async (p, body, method) => { const r = await fetch(API + p, { method: method ?? (body ? 'POST' : 'GET'), headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 300)}`); return t ? JSON.parse(t) : null; };
const doc = await call(`/api/storyboards/${BOARD}`), narration = {}, changed = [];
for (const id of new Set([...Object.keys(SAY), ...Object.keys(AFTER)])) {
  const scene = doc.scenes.find(s => s.id === id); if (!scene) throw new Error('no scene ' + id);
  const added = new Set(Object.values(AFTER[id] ?? {}).flat().map(p => p.id)), out = [];
  for (const p of scene.narration.filter(p => !added.has(p.id))) {
    const say = SAY[id]?.[p.id];
    if (say && say !== p.say) changed.push(`${id}__${p.id}`);
    out.push(say ? { ...p, say } : p);
    for (const q of AFTER[id]?.[p.id] ?? []) { out.push(q); if (q.say && !scene.narration.some(x => x.id === q.id && x.say === q.say)) changed.push(`${id}__${q.id}`); }
  }
  for (const k of [...Object.keys(SAY[id] ?? {}), ...Object.keys(AFTER[id] ?? {})]) if (!scene.narration.some(p => p.id === k)) throw new Error(`${id}: no part ${k}`);
  narration[id] = out;
}
if (DRY) for (const [id, ps] of Object.entries(narration)) { console.log(id); for (const p of ps) console.log('  ', p.id, changed.includes(`${id}__${p.id}`) ? '*' : ' ', p.say ?? `[pause ${p.seconds} s: ${p.pause}]`); }
console.log(JSON.stringify(changed)); console.log(changed.length, 'clips to voice');
if (!DRY) { await call(`/api/storyboards/${BOARD}`, { narration }, 'PATCH'); console.log('patched'); }
