// The creator's revised script (docs/ai-music-explained/script-v2.md, 2026-12-20) put onto the Sim board as written,
// through a re-import (PUT, as scripts/hand-board.mjs does): 25 scenes become 23, the old scene ids kept so each scene keeps its still.
//     node scripts/ai-music/sim/apply-script-v5.mjs [--dry]   (the creator's revised script v2 as written, with the song prompt changed to the lullaby and three short pauses added for audio demos (v5): a nineties grunge lullaby about a robot falling asleep)
// Narration is one sentence per part (the route splits on sentences anyway), so each beat lands with the sentence that
// holds its cue word. The PUT carries the stills, assets and look over (carryProduction).
import { buildScenes, importBoard } from '../../hand-board.mjs';

const API = 'http://127.0.0.1:5845', BOARD = 'ai-music-explained-sim', DRY = process.argv.includes('--dry');
const SENTENCE_BREAK = /(?<=[.?!]["”]?)\s+(?=["“A-Z0-9])/; // src/storyboard/types.ts
const call = async (p, body, method) => { const r = await fetch(API + p, { method: method ?? (body ? 'POST' : 'GET'), headers: { 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) }); const t = await r.text(); if (!r.ok) throw new Error(`${p}: ${r.status} ${t.slice(0, 800)}`); return JSON.parse(t); };

const CHAPTERS = [
  ['song', 'Nine words in, three minutes out'], ['wall', 'The wall'], ['tokens', 'Sound becomes an alphabet'],
  ['predict', 'The next token'], ['prompt', 'Steering with nine words'], ['learned', 'Where it learned'],
  ['back', 'Back to sound'], ['mark', 'The invisible signature'],
];
const P = (pause, seconds) => ({ pause, seconds });

// [board id, chapter, title, short, narration (paragraphs and pauses), beats [cue word, what is seen], extra fields]
const SCENES = [
  ['our-song', 'song', 'The demo', 'The demo', [
    'Type nine words into a box: a nineties grunge lullaby about a robot falling asleep. Wait about a minute, and a computer hands you this.',
    P('our lullaby plays, with no words over it', 4.5),
  ], [
    ['nine', 'The prompt types into a box, its words numbered 1–9.'],
    ['this', 'The waveform draws straight out of the box and scrolls while the lullaby plays.'],
  ], { camera: { shot: 'The prompt box and the waveform', angle: 'Front-on (flat)', move: 'Pans and zooms only', transition: 'Opens the video' } }],

  ['the-promise', 'song', 'The promise', 'The promise', [
    'Pretty convincing, right? In a blind test of 9,000 people, 97 out of 100 couldn\'t tell AI-made songs from human ones.',
    'So how does a machine conjure a three-minute track from nine words? It comes down to 9,000 tiny guesses—and a hidden fingerprint baked into every second that no human ear can catch. Let\'s trace how both happen.',
  ], [
    ['9,000', 'A crowd of 9,000 small figures, standing still.'],
    ['97', '97 of every 100 figures flip to a "?". Three stay lit.'],
    ['tiny', 'A row of small chips is laid down fast and pours a sound wave out of its end.'],
    ['fingerprint', 'A faint comb of evenly spaced spikes glints along the wave, then disappears.'],
  ], {
    camera: { shot: 'The crowd of 9,000 from above, then a row of chips pouring out a wave', angle: 'Isometric for the crowd, then front-on (flat) for the row', move: 'Pans and zooms only; the switch is a dissolve', transition: 'Dissolve from the waveform' },
    onScreen: ['9,000', '97%'],
    purpose: 'Why it matters (the ear cannot tell), then the promise: 9,000 guesses and a fingerprint no ear can catch.',
  }],

  ['a-song-is-a-wave', 'wall', 'Almost eight million numbers', 'A wave', [
    'First, forget sheet music and lyrics. To a computer, our lullaby is just a wave—the exact pattern of air pushing on your eardrum. To record it, a computer measures that pressure 44,100 times every single second.',
    'Each measurement is just one number. Multiply that across three minutes, and our song is a ribbon of almost eight million numbers in a row.',
  ], [
    ['pattern', 'A zoom into the lullaby\'s waveform until the single measurements show as dots on thin stems.'],
    ['44,100', 'A readout appears beside the dots: 44,100 / s.'],
    ['eight', 'A pull-out: the dots run together into one long ribbon. A counter rolls to 7,938,000.'],
  ]],

  ['too-far-back', 'wall', 'Why you can\'t write it directly', 'Too far back', [
    'Now pause and imagine trying to build an AI that writes a song one number at a time. Every new number has to match the one right before it—fine.',
    'But what about the chorus? If it needs to come back a minute later, the model has to reach back across two and a half million numbers just to remember its own melody. No AI can hold a tune across a gap that wide.',
    'So if we want a machine to compose music, we hit an immediate rule: before it writes anything, the music has to get dramatically shorter.',
  ], [
    ['match', 'A cursor at the end of the ribbon lays dots one by one.'],
    ['reach', 'An arc springs from the cursor back to the first chorus, far to the left. It reads 2,646,000.'],
    ['gap', 'The arc frays and snaps.'],
    ['shorter', 'The ribbon is gripped at both ends, ready to be squeezed.'],
  ]],

  ['the-codec', 'tokens', 'A self-taught MP3', 'The codec', [
    'That\'s the job of a helper model called a codec—basically an MP3 that taught itself how to compress.',
    'Now, big apps like Suno keep their exact architecture under lock and key. But the core recipe traces back to OpenAI\'s Jukebox in 2020, Google\'s MusicLM, and Meta\'s MusicGen in 2023. Because MusicGen\'s insides are completely open, let\'s pop the hood on that one.',
    'Instead of 44,100, MusicGen listens at a slightly lighter 32,000 numbers a second, and chops every second into 50 tiny slices.',
  ], [
    ['helper', 'A box labelled codec. The ribbon runs into it.'],
    ['Jukebox', 'Three cards arrive in a row: OpenAI Jukebox 2020, Google MusicLM 2023, Meta MusicGen 2023, each with its logo.'],
    ['hood', 'The MusicGen card opens, and its inside becomes the workspace for the next scenes.'],
    ['32,000', 'The readout changes from 44,100 / s to 32,000 / s as the wave enters.'],
    ['50', 'One second of the wave is cut by 50 thin lines into slices.'],
  ]],

  ['one-slice', 'tokens', '640 numbers, one token', 'One slice', [
    'Grab just one of those slices. It\'s 640 numbers long.',
    'The codec boils that slice down to a compact summary, then scans a reference table of 2,048 tiny sound shapes to find the closest match. Instead of storing all 640 numbers, it only keeps that entry\'s ID—say, tile number 1,409.',
    'That single ID is a token.',
  ], [
    ['640', 'One slice lifts out, and its 640 dots spread across the frame.'],
    ['boils', 'The dots squeeze down into a short bar of a few values.'],
    ['2,048', 'A search sweeps a tray of 2,048 tiles.'],
    ['1,409', 'Tile 1,409 lights up.'],
    ['token', 'A single chip drops out, carrying the number 1,409.'],
  ]],

  ['leftovers', 'tokens', 'Four tokens, each fixing the last', 'Leftovers', [
    'Of course, one rough shape from a fixed table won\'t sound great on its own—it misses the texture and detail.',
    P('one table alone plays: the rough sound', 1.7),
    'So the codec compares the rough match against the real slice, measures whatever sound was left behind, and looks that leftover up in a second table. Then it does it a third time, and a fourth.',
    'Each slice becomes four tokens: one broad brushstroke, plus three layers of fine-tuning, each fixing the mistake of the one before it.',
    P('all four tables play: the same slice, clean', 1.7),
  ], [
    ['rough', 'The token\'s rough shape is laid over the real slice.'],
    ['left', 'The gap between them glows.'],
    ['third', 'The glowing leftover goes to tray 2, which gives a second chip; then trays 3 and 4 follow, each leftover smaller.'],
    ['four', 'The four chips stack into one column, numbered 1–4 from the top.'],
  ]],

  ['how-it-learns', 'tokens', 'How it learns (and the decoder)', 'How it learns', [
    'And nobody sits around designing those 2,048 sound shapes by hand. The codec teaches itself.',
    'It squeezes millions of real audio clips into tokens, hands them to its other half—called the decoder—to rebuild the wave, and compares the copy to the original. Whenever it sounds off, it nudges its tables and tries again. Keep that decoder in mind; it comes back at the end.',
  ], [
    ['teaches', 'A loop forms on the floor: encoder, tokens, decoder.'],
    ['squeezes', 'A clip goes in and tokens come out; the half that rebuilds is labelled decoder.'],
    ['nudges', 'The rebuilt wave is laid over the original. The red difference between them shrinks with each turn of the loop.'],
    ['Keep', 'The decoder stays lit: it is the same box that returns in scene 19.'],
  ]],

  ['a-book-of-sound', 'tokens', 'A short book of sound', 'A book of sound', [
    'Look at what that buys us. One second of music drops from 32,000 raw numbers down to just 200 tokens.',
    'Our whole three-minute lullaby? 36,000 tokens. Roughly the length of a short book—written in an alphabet of sound.',
  ], [
    ['200', 'The readout flips from 32,000 / s to 200 / s.'],
    ['36,000', 'The ribbon folds into tidy lines of chips like pages of text, and the counter shows 36,000.'],
  ]],

  ['like-chatgpt', 'predict', 'Odds for the next chip', 'Like ChatGPT', [
    'And notice what just happened: the moment music turns into an alphabet, a machine can write it the exact same way ChatGPT writes a sentence.',
    'A transformer reads every token laid down so far and calculates the odds for what belongs next—not a single rigid answer, but a probability score for all 2,048 sound shapes in the table.',
  ], [
    ['ChatGPT', 'The ChatGPT logo. A sentence grows word by word, and its words turn into a row of chips.'],
    ['odds', 'Above the next empty slot, 2,048 thin bars rise. A few are tall.'],
  ]],

  ['pick-and-repeat', 'predict', '9,000 guesses', '9,000 guesses', [
    'It picks one of the likely candidates, drops it in place, and asks again.',
    'Now, four tokens per slice would normally mean four separate guesses, one after another. With a clever little stagger, though, MusicGen predicts all four token layers at once—each layer trailing just one step behind the layer before it.',
    'That means a full second of music takes only 50 guesses, and our three-minute lullaby takes 9,000.',
    P('the counter holds on 9,000', 1),
  ], [
    ['picks', 'A tall pillar wins, its chip drops into the slot, and new pillars rise over the next slot.'],
    ['stagger', 'Four rows fill together on a staggered diagonal, each one step behind the row above.'],
    ['50', 'A readout shows 50 / s.'],
    ['9,000', 'A step counter runs to 9,000.'],
  ]],

  ['close-enough', 'predict', 'The wall, solved', 'The wall, solved', [
    'Even better, at every single step, the transformer can look back across the whole song so far.',
    'So that chorus from a minute ago? It\'s no longer two and a half million numbers away. It\'s just 3,000 steps back—close enough for the model to spot it and bring it right back.',
  ], [
    ['look', 'A sweep runs back along the whole row from the newest chip.'],
    ['two', 'The snapped arc from scene 4 reappears, labelled 2,646,000.'],
    ['3,000', 'The arc shrinks and holds solid, now labelled 3,000.'],
    ['spot', 'The first chorus\'s chips light, and the new section repeats their pattern.'],
  ]],

  ['words-to-numbers', 'prompt', 'Translating the prompt', 'The prompt', [
    'Wait—there\'s a catch. Nothing we\'ve built so far has any idea we asked for a grunge lullaby.',
    'So before the music starts, our nine words go through a separate language model, which turns each word into a compact list of numbers the music model can actually understand.',
  ], [
    ['Nothing', 'The row of chips pauses, waiting.'],
    ['nine', 'The nine prompt words pass through a box.'],
    ['list', 'Each word comes out as a short column of numbers.'],
  ]],

  ['cross-attention', 'prompt', 'Cross-attention', 'Cross-attention', [
    'Then, at every one of those 9,000 steps, the music model glances over at those nine words and decides which ones matter right now.',
    'Researchers call this cross-attention, and it\'s how a handful of words can steer 36,000 tokens. When the next slice is a distorted guitar, the model leans heavily on nineties grunge. When the slow, rocking melody comes in, lullaby takes the wheel.',
  ], [
    ['glances', 'Lines stretch from the slot being written to the nine word columns. Each line\'s thickness is its weight.'],
    ['cross-attention', 'The term appears once, small, at the lines.'],
    ['guitar', 'On a distorted-guitar slot, the lines to "nineties grunge" thicken.'],
    ['melody', 'On a melody slot, the lines to "lullaby" thicken.'],
  ]],

  ['the-voice', 'prompt', 'Where the voice comes from', 'The voice', [
    'Now, you heard a singer in our lullaby, so you might be wondering: where does that voice come from?',
    'Turns out a voice doesn\'t need a separate trick at all. Suno\'s open speech model, Bark, shows the idea clearly: typed lyrics go in, and tokens representing a human voice saying them come out. A singing voice is just more tokens, steered by the lyrics the same way.',
  ], [
    ['Bark', 'The Bark name with the Suno logo.'],
    ['typed', 'A typed lyric line goes in, and a row of voice chips comes out.'],
    ['singing', 'A sung phrase sits word by word over its chips.'],
  ]],

  ['never-heard', 'prompt', 'A song that never existed', 'Never heard', [
    'Which brings up the coolest puzzle of all: how can it write a grunge lullaby about a robot when no such song exists?',
    'Because it isn\'t looking up songs to copy—it learned what each word pulls the sound toward. Lullaby tugs toward a slow, rocking melody and a hushed voice; grunge tugs toward distorted guitars and heavy drums. Ask for both, and every single guess gets pulled both ways at once, landing somewhere brand new.',
  ], [
    ['exists', 'A map of styles: "lullaby" and "grunge" are two far-apart points, with nothing between them.'],
    ['tugs', 'Two arrows pull the next chip toward each point.'],
    ['landing', 'The chip lands in the empty space between them, and the next one is pulled the same two ways.'],
  ]],

  ['all-the-music', 'learned', 'Tens of millions of recordings', 'All the music', [
    'Of course, a model only learns what those words do by listening to an enormous amount of music.',
    'In a 2024 court filing, Suno put it plainly: its model was trained on tens of millions of recordings—essentially all the music files of reasonable quality on the open internet.',
  ], [
    ['enormous', 'A sea of song tiles pours into the model.'],
    ['plainly', 'The real line from Suno\'s August 2024 court filing appears, with the court caption readable.'],
  ]],

  ['the-labels', 'learned', 'Sued, then licensed', 'The labels', [
    'Unsurprisingly, the labels that own much of that catalog—Universal, Sony, and Warner—sued both Suno and its rival Udio in June 2024.',
    'Since then, the map has split. Warner settled, and in September 2026 Suno launched version 6—trained on licensed music from Warner, BMG, and Believe—and retired its older models, while Universal and Sony are still fighting it out in court.',
  ], [
    ['Udio', 'Three label logos and the complaint\'s first page face the Suno and Udio logos: Jun 2024.'],
    ['settled', 'The Warner logo crosses to Suno\'s side.'],
    ['BMG', 'The BMG and Believe logos join it: Sep 2026, v6.'],
    ['retired', 'Cards for the older Suno versions fade out.'],
    ['fighting', 'Universal and Sony stay facing Suno.'],
  ]],

  ['back-to-sound', 'back', 'The decoder stretches it back', 'Back to sound', [
    'Alright, back to our lullaby. Once the 9,000th guess is locked in, we still only have a silent book of 36,000 tokens.',
    'So we hand them to that decoder from earlier. Layer by layer, it stretches those 50 slices a second back out into 32,000 numbers a second—until it\'s a real wave that can move your speakers.',
    P('our lullaby plays again, with no words over it', 3),
  ], [
    ['silent', 'The rows of chips sit silent: 36,000.'],
    ['decoder', 'The chip rows feed into the decoder from scene 8.'],
    ['stretches', 'The wave grows in stages, each layer stretching it longer and finer.'],
    ['32,000', 'A readout climbs from 50 / s to 32,000 / s, and the lullaby plays.'],
  ]],

  ['the-other-way', 'back', 'One honest confession', 'The other way', [
    'Now, I owe you one honest confession. Not every AI music model writes left to right like this—and the one that actually made our lullaby doesn\'t.',
    'A rival family called diffusion—used by Google\'s Lyria, the model inside Gemini—starts with a full three-minute block of pure static and cleans the whole song out of the noise all at once, much like an AI image generator.',
    P('static cleans into a second of melody', 2.2),
    'Yet even there, once the compressed song is ready, a decoder still has to stretch it back into sound.',
  ], [
    ['confession', 'Our lullaby\'s waveform, with the Gemini name beside it.'],
    ['static', 'A block of static the length of the song clears into structure everywhere at once.'],
    ['decoder', 'It feeds into the same decoder stretch as in scene 19.'],
  ]],

  ['the-mark', 'mark', 'The comb in the frequencies', 'The mark', [
    'And that stretching step is what gives the whole game away.',
    'In 2025, researchers at Deezer showed that every stretching layer inside a decoder leaves behind tiny, evenly spaced spikes across the song\'s frequencies—almost like the teeth of a comb. They\'re far too quiet for any human ear to hear, yet the spacing repeats every single time.',
  ], [
    ['stretching', 'The wave flips into its frequency spectrum, low to high, left to right.'],
    ['Deezer', 'The Deezer logo and the paper\'s title, "A Fourier Explanation of AI-music Artifacts".'],
    ['spikes', 'A faint comb of tiny, evenly spaced spikes rises out of the spectrum.'],
    ['spacing', 'A ruler shows the gaps are all equal.'],
  ], { onScreen: ['the Deezer logo', 'the paper\'s title, "A Fourier Explanation of AI-music Artifacts"'] }],

  ['the-check', 'mark', '99 out of 100—and The Velvet Sundown', 'The check', [
    'A simple check looking only for those spikes catches AI tracks more than 99 times out of 100—including songs from Suno and Udio.',
    'And platforms need it. In June 2025, a band called The Velvet Sundown climbed to almost a million monthly listeners on Spotify while its bio literally swore, "We Never Use AI." Then it admitted every track came from Suno.',
    'On its busiest days, more than half the new music arriving at Deezer is AI-made—and with checks like this, Deezer now tags those albums, The Velvet Sundown\'s included, as AI-generated.',
  ], [
    ['99', 'A scan passes over a floor of song tiles and flags the AI-made ones: 99%.'],
    ['Udio', 'The flagged tiles sit under the Suno and Udio logos.'],
    ['listeners', 'The Velvet Sundown\'s real Spotify artist page; the monthly-listener count ticks up toward 1,000,000.'],
    ['swore', 'Their real bio line beside it: "Yes, We Are A Real Band & We Never Use AI #NeverAI".'],
    ['admitted', 'A line strikes through the bio, and the Suno logo arrives beside the page.'],
    ['half', 'A Deezer daily-upload counter passes 50%.'],
    ['tags', 'The Velvet Sundown page gets an AI-generated tag.'],
  ], {
    camera: { shot: 'A floor of song tiles under a scan, then the band\'s page and the Deezer counter', angle: 'Isometric for the tiles, then front-on (flat) for the page', move: 'Pans and zooms only; the switch is a dissolve', transition: 'Continues from the spectrum' },
    onScreen: ['99%', 'the Suno and Udio logos', 'The Velvet Sundown', 'the listener count', 'Yes, We Are A Real Band & We Never Use AI #NeverAI', 'the Suno logo', '50%', 'AI-generated'],
    purpose: 'The fingerprint caught in the wild: the check, then the band that swore it was real, tagged.',
  }],

  ['the-close', 'mark', 'Signed in every second', 'The close', [
    'Our ears may miss 97 out of 100, and the technology is only getting sharper.',
    'Yet behind the curtain, a three-minute song from a token model still comes down to the same recipe: nine words, 9,000 guesses, 36,000 tokens—and one decoder quietly signing every second of it.',
  ], [
    ['97', 'The crowd from scene 2, 97% "?".'],
    ['recipe', 'The crowd fades into the row of chips pouring out our lullaby\'s wave. Readouts: 9 · 9,000 · 36,000.'],
    ['signing', 'The faint comb glints along the wave\'s whole length.'],
  ], { onScreen: ['97%', '9', '9,000', '36,000'] }],
];

// ── build the cut: the hand-board import the board was made with (a PUT keeps its stills, assets and look) ──
// The board has no planner entities, so the hand-revision route refuses it; a re-import is the way it was built.
const token = w => w.replace(/^["“'(]+|["”'),.?!;:]+$/g, '').toLowerCase();
const doc = await call(`/api/storyboards/${BOARD}`);
const old = new Map(doc.scenes.map(s => [s.id, s]));
const problems = [];
const scenes = SCENES.map(([id, chapter, title, short, paragraphs, beats, extra = {}]) => {
  const was = old.get(id) ?? {};
  if (!old.has(id)) problems.push(`no scene ${id} on the board`);
  const say = paragraphs.flatMap(p => typeof p === 'string' ? p.split(SENTENCE_BREAK) : [p]);
  const see = beats.map(([word, shows, nth = 1]) => {
    const hits = say.flatMap((p, k) => typeof p === 'string' && p.split(/\s+/).map(token).includes(word.toLowerCase()) ? [k] : []);
    if (hits.length < nth) problems.push(`${id}: "${word}" is not said${nth > 1 ? ` ${nth} times` : ''} as a word of its own`);
    return [hits[nth - 1] ?? 0, shows, word];
  });
  const cam = extra.camera ?? was.camera ?? {};
  return {
    id, title, short, chapter, ...(was.hero && { hero: true }),
    camera: [cam.shot ?? '', cam.angle ?? '', cam.move ?? '', cam.transition ?? ''],
    say, see,
    onScreen: extra.onScreen ?? was.onScreen ?? [], composition: was.composition ?? '',
    purpose: extra.purpose ?? was.purpose ?? '', assumes: was.assumes ?? [], establishes: was.establishes ?? [],
    link: was.link ?? '', keep: was.keep ?? [],
  };
});
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
const colour = id => doc.categories?.[id]?.color ?? '#6F7780';
const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 165 });
const cut = {
  version: 1, id: BOARD, title: doc.title,
  kicker: 'Nine words in, three minutes out: how a machine writes a song, and the fingerprint it leaves',
  lede: 'Nine typed words become a three-minute grunge lullaby, and 97 out of 100 listeners cannot tell it from a human song. We follow it through: why a song is too many numbers to write one by one, how a codec turns sound into tokens, how a transformer picks the next one 9,000 times while the prompt steers it, where the training music came from, and the mark the decoder leaves that no ear can hear but a simple check finds, the check that tags The Velvet Sundown.',
  source: 'docs/ai-music-explained/script-v2.md (the creator\'s revised script, 2026-12-20) with the song prompt changed to the lullaby and three short pauses added for audio demos (v5) to the lullaby (apply-script-v5.mjs, 2026-12-20), on the Sim look board.',
  duration, legend: doc.legend ?? [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label]) => [id, { label, color: colour(id) }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: doc.voice,
};
await importBoard(cut, CHAPTERS, words);
if (!DRY) {
  const back = await call(`/api/storyboards/${BOARD}`);
  console.log(`stills kept for ${Object.keys(back.stills?.scenes ?? {}).filter(id => back.scenes.some(s => s.id === id)).length} of ${back.scenes.length} scenes; assets ${back.assets?.length ?? 0}`);
}
