// Rent vs buy: sound cues on the board's scenes (scene.sfx, [seconds into the scene, what it is]) landed on the voice's
// words, then the music and each effect generated locally (Stable Audio 3) through the API.
//   node --import tsx scripts/sandbox/rent-vs-buy/video/sound.mjs cues      write the cues into the board
//   node --import tsx scripts/sandbox/rent-vs-buy/video/sound.mjs effects   generate every cue's effect
//   node --import tsx scripts/sandbox/rent-vs-buy/video/sound.mjs music     generate the music bed
import { sceneKit, BOARD } from './takes.mjs';
const API = process.env.API ?? 'http://127.0.0.1:5845';
// [scene, word, nth, lead (s), cue text, effect prompt]
const CUES = [
  ['same-street', 'loan', 0, -.2, 'the buyer\'s light sinks', 'a soft electric hum dropping in pitch as a warm lamp dims, close and quiet'],
  ['same-street', 'sell', 0, 0, 'the buyer\'s light goes out', 'a single small light switch click off in a quiet room'],
  ['six-years-later', '96', 0, -.2, 'a block of houses rises', 'many tiny cardboard pieces tapping onto a wooden table in a quick soft cascade'],
  ['six-years-later', '96', 1, -.2, 'the second block rises', 'many tiny cardboard pieces tapping onto a wooden table in a quick soft cascade, slightly brighter'],
  ['the-promise', 'Three', 0, .3, 'three plates stand up', 'three stiff cardboard cards flipped upright one after another on a table, soft flaps'],
  ['the-bet', 'real', 0, 0, 'the smooth ramps turn jagged', 'a row of thin cardboard slats rattling and clicking into place, left to right'],
  ['coin-flip', 'ten', 0, -.2, 'a hundred houses drop onto the ruler', 'dozens of small cardboard boxes dropping onto a wooden table, light patter'],
  ['year-thirty', '30', 0, -.1, 'the pile slides left', 'small cardboard boxes sliding together across a wooden table, soft shuffle'],
  ['detroit-dark', '2010', 0, -.6, 'the city\'s lights sink to ember', 'a low warm electrical hum slowly powering down'],
  ['staying-put', 'sell', 0, -.1, 'a house lifts off and lands further along', 'a small cardboard box lifted with a soft whoosh and set down with a gentle tap'],
  ['other-money', 'every', 0, -.2, 'coins drop into jars', 'a few coins dropping one by one into a glass jar, small clinks'],
  ['the-down-payment', 'worse', 0, -.3, 'the dial clicks', 'a chunky rotary dial turned one notch, a firm mechanical click'],
  ['the-down-payment', 'even', 0, -.3, 'the dial clicks', 'a chunky rotary dial turned one notch, a firm mechanical click'],
  ['the-down-payment', 'savings', 0, -.3, 'the dial clicks', 'a chunky rotary dial turned one notch, a firm mechanical click, slightly heavier'],
];
const call = async (route, body, method = 'POST') => { const r = await fetch(`${API}${route}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(`${route}: ${r.status} ${t.slice(0, 400)}`); return JSON.parse(t); };
// cut 3 (board rent-vs-buy-live): the sound follows the run (beats-v3 rule 7): clicks, drops, ticks that speed up, a rewind
const CUES_LIVE = [
  ['cold-open', 'Detroit', 0, .15, 'the spotlight snaps on', 'a heavy theatre spotlight switching on, one deep mechanical clunk and a faint electrical buzz, dark empty room'],
  ['cold-open', 'households', 0, -.1, 'the renter\'s house drops onto the table', 'a small cardboard box dropped onto a wooden table, one dull hollow thud'],
  ['cold-open', 'households', 0, .35, 'the buyer\'s house drops', 'a small cardboard box dropped onto a wooden table, one dull hollow thud, slightly lower'],
  ['cold-open', 'buys', 0, -.05, 'the buyer\'s light comes on', 'a warm incandescent bulb clicking on with a soft filament hum'],
  ['cold-open', 'rents', 0, -.05, 'the renter\'s light comes on', 'a small light switch clicking on with a faint cool fluorescent flicker'],
  ['cold-open', 'run', 0, 0, 'PLAY: the clock starts', 'a chunky mechanical lever pulled down, then a clock starting to tick slowly'],
  ['press-play', 'three', 0, .2, 'the repair brick lands on the roof', 'a brick dropped onto a cardboard roof, a hard crunchy thump'],
  ['press-play', 'Then', 0, 0, 'the clock races to 2008', 'a mechanical flip clock racing fast, rapid clicking cards, then slowing'],
  ['press-play', 'fall', 0, -.4, 'the studio goes cold, the city dims', 'a low ominous synth swell sinking down, a power hum fading, tense'],
  ['press-play', 'owes', 0, 0, 'the card turns red: UNDERWATER', 'a single low muted piano note with a soft heavy thud, ominous'],
  ['job-loss', 'later', 0, -.3, 'the clock races to 2013', 'a mechanical flip clock racing fast, rapid clicking cards, then slowing'],
  ['job-loss', 'layoff', 0, 0, 'JOB LOSS tags slap down', 'two cardboard signs slapped down onto a table, one after the other'],
  ['job-loss', 'drain', 0, -.2, 'coins drain out of the tube', 'coins clinking and sliding out of a glass tube one by one, slowing to the last coin'],
  ['job-loss', 'Four', 0, 0, 'four missed payments tallied', 'four sharp wooden clacks, evenly spaced, like a judge\'s gavel on a desk'],
  ['job-loss', 'sixteen', 0, -.1, 'the buyer\'s light goes out, the flag drops', 'a light switch clicking off, then a low dull thud and a cloth flag snapping, quiet room'],
  ['rewind', 'rewind', 0, 0, 'tape rewind', 'an old cassette tape rewinding fast, high pitched whir with warble, about two seconds'],
  ['rewind', 'twelve', 0, -.6, 'the 2012 houses drop in', 'two small cardboard boxes dropped onto a wooden table one after another, hollow thuds'],
  ['rewind', 'Prices', 0, -.2, 'fast forward, prices climb', 'a mechanical flip clock racing fast with a rising hopeful synth tone'],
  ['the-question', 'ran', 0, -.2, 'the studio lights come up over every city', 'big theatre lights switching on in a row, deep clunks, then a wide airy shimmer'],
  ['the-question', 'Three', 0, .1, 'three plates stand up', 'three stiff cardboard cards flipped upright one after another on a table, soft flaps'],
];
const ALL_CUES = BOARD === 'rent-vs-buy-live' ? CUES_LIVE : CUES;
const [cmd] = process.argv.slice(2);
if (cmd === 'cues') {
  const doc = await (await fetch(`${API}/api/storyboards/${BOARD}`)).json(), by = {};
  for (const [scene, w, nth, lead, text] of ALL_CUES) (by[scene] ||= []).push([+sceneKit(scene).T(w, nth, lead).toFixed(2), text]);
  for (const s of doc.scenes) { if (by[s.id]) s.sfx = by[s.id]; else delete s.sfx; }
  const r = await fetch(`${API}/api/storyboards/${BOARD}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(doc) });
  console.log(r.status, Object.entries(by).map(([k, v]) => `${k}: ${v.map(c => c[0]).join(', ')}`).join(' · '));
} else if (cmd === 'effects') {
  const doc = await (await fetch(`${API}/api/storyboards/${BOARD}`)).json(), seen = {};
  for (const [scene, , , , , prompt] of ALL_CUES) { const cue = seen[scene] = (seen[scene] ?? -1) + 1; const t0 = Date.now(); await call('/api/sound/effect', { board: BOARD, scene, cue, prompt, provider: 'local' }); console.log(`${scene} #${cue} ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
} else if (cmd === 'music') {
  const t0 = Date.now();
  if (BOARD === 'rent-vs-buy-live') { await call('/api/sound/music', { board: BOARD, provider: 'local', prompt: 'Dark suspense documentary score for a thriller about money: a low pulsing synth bass and a steady ticking clock rhythm, tense muted strings, sparse deep piano hits, slowly building dread, then a brief hopeful lift with warm strings near the end, 90 bpm, cinematic, no vocals' }); console.log(`music ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0); }
  await call('/api/sound/music', { board: BOARD, provider: 'local', prompt: 'Warm, curious documentary underscore: soft felt piano and gentle marimba over a slow pulse, light plucked strings, 84 bpm, unhurried and thoughtful, sparse, no drums, no vocals, stays under a narrator' });
  console.log(`music ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} else console.log('sound.mjs cues · effects · music');
