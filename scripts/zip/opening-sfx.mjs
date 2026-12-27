const API = 'http://127.0.0.1:5845', B = 'how-zip-works';
const call = async (m, p, body) => { const r = await fetch(API + p, { method: m, headers: { 'content-type': 'application/json', origin: API }, ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(600000) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 600)}`); return JSON.parse(t); };
const CUES = {
  'the-file': [
    [1.4, 'SFX: tape peels off the envelope', 'A strip of masking tape slowly peeled off paper, close and dry'],
    [3.5, 'SFX: the flood pours out, rising', 'A rising rush of thousands of tiny grains pouring out and swelling, building for three seconds, airy, no impact'],
    [5.3, 'SFX: the counter lands on 4.5 PB', 'One deep soft sub boom with a short warm tail'],
    [7.0, 'SFX: the phones fill', 'Hundreds of tiny soft clicks in a quick rippling run, like small tiles settling into rows, fading out'],
  ],
  'the-promise': [
    [0.1, 'SFX: the flood runs back in', 'A fast reverse whoosh, grains sucked back into a small space, ending in a soft close'],
    [0.7, 'SFX: sixteen zips dealt out', 'Sixteen paper cards dealt quickly onto a table, a fast even run of soft paper taps'],
    [3.7, 'SFX: the dive into one zip', 'A smooth soft whoosh moving forward and in, about one second, with a faint paper flutter'],
    [5.9, 'SFX: three dives, faster', 'Three quick soft whooshes one after another, each a little higher than the last, evenly spaced over two seconds'],
    [8.6, 'SFX: a zip opens, the file card slides out', 'A paper envelope flap opening, then a stiff card sliding out of it'],
    [10.25, 'SFX: the dive runs backward', 'A fast whoosh pulling back and out, one second, ending cleanly'],
    [12.3, 'SFX: the envelope shuts', 'A paper flap folding shut and a strip of tape pressed down, one soft low thud'],
    [14.1, 'SFX: the goal note is pinned', 'A sheet of card laid on a board and two soft pin taps'],
  ],
};
if (process.argv.includes('--cues')) for (const [scene, cues] of Object.entries(CUES)) {
  const doc = await call('GET', `/api/storyboards/${B}`);
  const r = await call('POST', `/api/storyboards/${B}/edit`, { revision: doc.review?.revision ?? 0, scene, edit: { sfx: cues.map(([t, text]) => [t, text]) }, note: 'Sound effects for the rebuilt opening' });
  console.log(scene, 'rev', r.doc.review?.revision, r.warnings);
}
const only = process.argv.filter(a => /^[a-z-]+-\d+$/.test(a));
for (const [scene, cues] of Object.entries(CUES)) for (let i = 0; i < cues.length; i++) {
  if (only.length ? !only.includes(`${scene}-${i}`) : process.argv.includes('--none')) continue;
  const t0 = Date.now(); await call('POST', '/api/sound/effect', { board: B, scene, cue: i, prompt: cues[i][2], provider: 'local' });
  console.log(`${scene}-${i}`, ((Date.now() - t0) / 1000).toFixed(1) + ' s', cues[i][1]);
}
