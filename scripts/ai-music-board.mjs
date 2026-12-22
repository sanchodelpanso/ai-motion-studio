// "AI Music Explained in 7 Minutes": the storyboard, from docs/ai-music-explained/script-v1.md (approved beats
// 2026-12-18; look and song decided 2026-12-19), imported through the API.
//     node scripts/ai-music-board.mjs [--dry]     (--dry prints the timings and writes nothing)
//
// One song is carried through every scene: nine words typed ("an eighties synthpop sea shanty about losing the
// Wi-Fi"), three minutes out. The song is Stable Audio take 3 (renders/sound/ai-music/shanty.wav, 44.1 kHz): an
// instrumental made by diffusion, so the token story is told with MusicGen and the script never says our shanty was
// written token by token or carries the Deezer mark (see the script's production notes).
// Look: the pencil system, lane ai (sage). Camera: flat (front-on) or iso only, switched at a scene start or on a
// dissolve or match cut; inside a shot the camera only pans and zooms.
// Facts and sources: the script's "Facts and sources". On-screen counts are the script's arithmetic.
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'ai-music-explained';
const CHAPTERS = [
  ['hook', 'The band', '#559C6C'], ['song', 'One song', '#6F7780'], ['wall', 'The wall', '#5E6B7A'],
  ['tokens', 'Sound becomes tokens', '#559C6C'], ['predict', 'The next token', '#3A3F47'], ['prompt', 'How the prompt steers it', '#6F7780'],
  ['learned', 'Where it learned', '#5E6B7A'], ['back', 'Back to sound', '#559C6C'], ['mark', 'The fingerprint', '#3A3F47'],
];
const FLAT = 'Front-on (flat)', ISO = 'Isometric (yaw 45, pitch 35.26)', MOVE = 'Pans and zooms only';
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, onScreen: [], assumes: [], establishes: [], keep: [], ...o }); }

// ───────────────────────────── THE BAND ─────────────────────────────
S('the-band', 'The band that swore it was real', 'The band', 'hook', {
  hero: true,
  camera: ['A real web page, read front-on', FLAT, MOVE, 'Opens the video'],
  say: [
    'In June 2025, a band called The Velvet Sundown climbs to almost a million monthly listeners on Spotify, while its bio swears it never uses AI.',
    'Then it admits that every one of its songs comes from an app called Suno.',
  ],
  see: [
    [0, "The band's real Spotify artist page. The monthly-listener count ticks up toward 1,000,000.", 'listeners'],
    [0, 'Their real bio line appears beside it: "Yes, We Are A Real Band & We Never Use AI #NeverAI".', 'swears'],
    [1, 'A line strikes through the bio, and the Suno logo arrives beside the page.', 'Suno'],
  ],
  onScreen: ['The Velvet Sundown', 'the listener count', 'Yes, We Are A Real Band & We Never Use AI #NeverAI', 'the Suno logo'],
  purpose: 'A true story with a twist in the first ten seconds: an AI band nobody caught.',
  establishes: ['The Velvet Sundown page', 'Suno'],
  link: 'And almost nobody can hear it.',
  keep: ['The band page returns in the close with an AI-generated tag'],
});
S('nobody-can-tell', '97 out of 100', '97 of 100', 'hook', {
  camera: ['A crowd of 9,000 figures seen from above, so the 97 out of 100 who turn to "?" read as an area', ISO, MOVE, 'Dissolve from the band page'],
  say: [
    "And almost nobody can hear it, because in a blind test with 9,000 listeners, 97 out of 100 can't tell which songs are made by AI.",
  ],
  see: [
    [0, 'A crowd of 9,000 small figures, standing still.', '9,000'],
    [0, '97 of every 100 figures turn to a "?". Three stay lit.', '97'],
  ],
  onScreen: ['9,000', '97%'],
  purpose: 'Why it matters: the ear cannot catch it.',
  establishes: ['The crowd, 97% "?"'],
  link: 'So how does a machine write a song?',
  keep: ['The crowd returns in the close'],
});
S('the-promise', 'Guesses and a fingerprint', 'The promise', 'hook', {
  camera: ['A row of chips with a wave pouring out of its end, read left to right', FLAT, MOVE, 'Dissolve from the crowd'],
  say: [
    "So how does a machine write a song in thirty seconds? It guesses, thousands of times in a row, and every song it makes carries a fingerprint that no listener can hear. Here's how both of those work.",
  ],
  see: [
    [0, 'A row of small chips is laid down fast, one at a time, and a sound wave pours out of the end of the row.', 'guesses'],
    [0, 'For one moment a faint comb of evenly spaced spikes glints along the wave, then hides.', 'fingerprint'],
  ],
  purpose: 'The promise before 0:45: the guesses and the fingerprint, both paid off later.',
  establishes: ['The row of chips', 'The comb glint'],
  link: "Let's follow one song.",
  keep: ['The row pouring out its wave, with the comb, is the last picture of the video'],
});

// ───────────────────────────── ONE SONG ─────────────────────────────
S('our-song', 'Nine words in, three minutes out', 'Our song', 'song', {
  hero: true,
  camera: ['The prompt box and the waveform', FLAT, MOVE, 'Continues from the row'],
  say: [
    "Let's follow one song all the way through. We type nine words: an eighties synthpop sea shanty about losing the Wi-Fi.",
    'Seconds later, this is what comes out.',
    { pause: 'our shanty plays, with no words over it', seconds: 8 },
  ],
  see: [
    [0, 'The prompt is typed into a box. Small numbers 1–9 mark the words.', 'nine'],
    [1, 'The waveform starts to draw out of the box.', 'comes'],
    [2, 'The song plays for 8 seconds, with no words over it. Its three-minute waveform scrolls by.'],
  ],
  onScreen: ['an eighties synthpop sea shanty about losing the Wi-Fi', '3:00'],
  purpose: 'The running example: our own song, heard once, so every later scene is about something the viewer has heard.',
  establishes: ['The nine-word prompt', "Our shanty's waveform"],
  link: 'To a computer, this song is a wave.',
  keep: ['The prompt (S15) and the waveform (S05, S22) are this same object'],
});

// ───────────────────────────── THE WALL ─────────────────────────────
S('a-song-is-a-wave', 'Almost eight million numbers', 'A wave', 'wall', {
  camera: ['A wave and its dots, as a line', FLAT, MOVE, 'Continues from the waveform'],
  say: [
    "To a computer, this song isn't notes or words. It's a wave, the shape of the air pushing on your ear, and the computer measures that shape 44,100 times every second.",
    'Each measurement is a single number, so our three-minute shanty is almost eight million numbers in a row.',
  ],
  see: [
    [0, "A zoom into our song's waveform until the single measurements show as dots on thin stems.", 'wave'],
    [0, 'A readout appears beside the dots: 44,100 / s.', '44,100'],
    [1, 'A pull-out: the dots run together into one long ribbon. A counter rolls to 7,938,000.', 'eight'],
  ],
  onScreen: ['44,100 / s', '7,938,000'],
  purpose: 'The size of the problem, in our own song.',
  assumes: ["Our shanty's waveform"], establishes: ['The ribbon of numbers'],
  link: 'Now try writing that one number at a time.',
});
S('too-far-back', 'A minute is 2.6 million numbers', 'Too far back', 'wall', {
  camera: ['The ribbon and the arc over it', FLAT, MOVE, 'Continues from the ribbon'],
  say: [
    'Now try writing that one number at a time. Every number has to fit the one before it, and the chorus has to come back a minute later, more than two and a half million numbers back.',
    'No model keeps a tune across a gap that long, so before a machine can write music, the music has to get much shorter.',
  ],
  see: [
    [0, 'A cursor at the end of the ribbon adds dots one by one.', 'one'],
    [0, 'An arc springs from the cursor back to the first chorus, far to the left. It reads 2,646,000.', 'chorus'],
    [1, 'The arc frays and snaps.', 'gap'],
    [1, 'The ribbon is gripped at both ends, ready to be squeezed.', 'shorter'],
  ],
  onScreen: ['2,646,000'],
  purpose: 'The wall: a tune cannot be kept across millions of numbers, so music must get shorter first.',
  assumes: ['The ribbon'], establishes: ['The snapped arc'],
  link: 'That job belongs to a codec.',
  keep: ['The snapped arc returns in S14'],
});

// ───────────────────────────── SOUND BECOMES TOKENS ─────────────────────────────
S('the-codec', 'An MP3 that taught itself', 'The codec', 'tokens', {
  camera: ['The codec box, the three model cards, the wave cut into 50 slices', FLAT, MOVE, 'Continues from the gripped ribbon'],
  say: [
    'That job belongs to a helper model called a codec, which works like an MP3 that taught itself how to compress.',
    "Suno keeps its exact model secret, but the idea goes back to OpenAI's Jukebox in 2020, then Google's MusicLM and Meta's MusicGen in 2023, and MusicGen's insides are public, so let's open it.",
    'It listens at a slightly coarser 32,000 numbers a second and cuts every second into 50 thin slices.',
  ],
  see: [
    [0, 'A box labelled codec. The ribbon runs into it.', 'codec'],
    [1, 'Three cards arrive in a row: OpenAI Jukebox 2020, Google MusicLM 2023, Meta MusicGen 2023, each with its logo.', 'Jukebox'],
    [1, 'The MusicGen card opens, and its inside becomes the stage for the next scenes.', 'open'],
    [2, 'The readout changes to 32,000 / s as the wave enters.', '32,000'],
    [2, 'One second of the wave is cut by 50 thin lines into slices.', '50'],
  ],
  onScreen: ['codec', 'OpenAI Jukebox 2020', 'Google MusicLM 2023', 'Meta MusicGen 2023', '32,000 / s', '50'],
  purpose: 'Names the codec and why we open MusicGen: Suno is secret, MusicGen is public.',
  establishes: ['The codec', 'MusicGen as the model we open', '50 slices a second'],
  link: 'Take one slice.',
});
S('one-slice', '640 numbers, one token', 'One slice', 'tokens', {
  camera: ['The 640 dots as a line; then the table of 2,048 tiles as a 64 × 32 tray on the floor, the search sweeping across it', `${FLAT}, then isometric at "2,048"`, MOVE, 'Continues; dissolves to iso at "2,048"'],
  say: [
    "Take one slice, 640 numbers long. The codec squeezes it into a short description, then finds the closest match in a table of 2,048 little sound shapes, and keeps only that entry's number.",
    'That number is a token.',
  ],
  see: [
    [0, 'One slice lifts out, and its 640 dots spread across the frame.', '640'],
    [0, 'The dots press down into a short bar of a few values.', 'squeezes'],
    [0, 'A tray of 2,048 tiles. A search sweeps it, and one tile lights.', '2,048'],
    [1, "A single chip drops out, carrying that tile's number (1,409).", 'token'],
  ],
  onScreen: ['640', '2,048', '1,409'],
  purpose: 'What a token is: one entry number from a table of sound shapes.',
  establishes: ['The tray of 2,048 tiles', 'The chip'],
  link: 'One token misses the detail.',
  keep: ['The same tray returns in S13 with the odds as pillars'],
});
S('leftovers', 'Four tokens, each fixing the last', 'Leftovers', 'tokens', {
  camera: ['Four trays one behind another; the four chips stack into a column visibly four high', ISO, MOVE, 'Continues in iso'],
  say: [
    "One token gets the rough shape but misses the detail, so the codec measures what's left over and looks that up in a second table, then a third, then a fourth.",
    'That makes four tokens per slice, and each one fixes the mistake of the one before it.',
  ],
  see: [
    [0, "The slice and the token's rough shape are laid over each other. The gap between them glows.", 'left'],
    [0, 'The glowing leftover goes to a second tray, which gives a second chip. Then a third and a fourth follow, each leftover smaller.', 'second'],
    [1, 'The four chips stack into one column, read top to bottom 1–4 like a table\'s rows, the biggest correction on top (so S13\'s "each one just a step behind the last" holds).', 'four'],
  ],
  onScreen: ['1', '2', '3', '4'],
  purpose: 'Why a slice is four tokens, not one.',
  assumes: ['The tray', 'The chip'], establishes: ['The four-chip column'],
  link: 'Nobody writes those tables by hand.',
});
S('how-it-learns', 'Squeeze, rebuild, compare', 'How it learns', 'tokens', {
  camera: ['The encoder, the tokens and the decoder on the floor as one loop; the two waves compared on a card facing the camera', ISO, MOVE, 'Continues in iso'],
  say: [
    'Nobody writes those tables by hand. The codec learns them by squeezing millions of clips into tokens, rebuilding each clip from the tokens with its other half, the decoder, and adjusting itself whenever the copy comes out wrong.',
  ],
  see: [
    [0, 'A loop: a clip goes in, tokens come out, and a rebuilt clip comes back.', 'squeezing'],
    [0, 'The half that rebuilds is labelled decoder; it is the same box that returns in S21.', 'decoder'],
    [0, 'The rebuilt wave is laid over the original. The difference between them shrinks with each turn of the loop.', 'wrong'],
  ],
  onScreen: ['encoder', 'decoder'],
  purpose: 'How the codec learns, and the decoder named early so the ending can use it.',
  establishes: ['The decoder'],
  link: 'So one second becomes 200 tokens.',
  keep: ['The decoder returns in S21, S22 and S25'],
});
S('a-book-of-sound', '36,000 tokens', 'A book of sound', 'tokens', {
  camera: ['The rows of chips folding onto pages lying open like a book', ISO, MOVE, 'Continues in iso'],
  say: [
    'So one second of music becomes 200 tokens instead of 32,000 numbers, and our whole shanty becomes 36,000 tokens, which is as long as a short book written in an alphabet of sound.',
  ],
  see: [
    [0, 'The readout changes from 32,000 / s to 200 / s.', '200'],
    [0, 'The ribbon folds into rows of chips like lines of text on pages, and the counter shows 36,000.', '36,000'],
  ],
  onScreen: ['200 / s', '36,000'],
  purpose: 'The payoff of the codec: music becomes a text-sized alphabet.',
  establishes: ['36,000 tokens'],
  link: 'And once music is an alphabet…',
});

// ───────────────────────────── THE NEXT TOKEN ─────────────────────────────
S('like-chatgpt', 'Odds for the next chip', 'Like ChatGPT', 'predict', {
  camera: ['The ChatGPT sentence, then the odds over the empty slot as a bar chart', FLAT, MOVE, 'Dissolve back to flat'],
  say: [
    'And once music is written in an alphabet, a machine can write it the way ChatGPT writes a sentence.',
    'A transformer reads every token so far and gives odds for what comes next, not one answer but a score for all 2,048 entries.',
  ],
  see: [
    [0, 'The ChatGPT logo. A sentence grows word by word, and its words turn into a row of chips.', 'ChatGPT'],
    [1, 'Above the next empty slot, 2,048 thin bars rise. A few are tall.', 'odds'],
  ],
  onScreen: ['the ChatGPT logo', 'transformer', '2,048'],
  purpose: 'Ties music generation to what viewers already know: next-word prediction.',
  establishes: ['The odds bars over the slot'],
  link: 'It picks one, and asks again.',
});
S('pick-and-repeat', '9,000 guesses', '9,000 guesses', 'predict', {
  hero: true,
  camera: ["The odds as pillars on S08's tray, all 2,048 entries on screen; the four rows' stagger as a staircase at the row's end (still: renders/art-direction/ai-music/next-chip.iso.jpg)", ISO, MOVE, "Match cut from S12's bars to the pillars"],
  say: [
    'It picks one, adds it to the row, and asks again. With a clever stagger, MusicGen predicts all four token layers at once, each one just a step behind the last, so a second of music takes only 50 guesses, and a three-minute song like ours takes 9,000.',
    { pause: 'the count holds at 9,000', seconds: 1 },
  ],
  see: [
    [0, 'A tall pillar wins, its chip drops into the slot, and new pillars rise over the next slot.', 'picks'],
    [0, 'Four rows fill together on a staggered diagonal, each one step behind the row above.', 'four'],
    [0, 'A step counter runs to 9,000.', '9,000'],
  ],
  onScreen: ['50 / s', '9,000'],
  purpose: "The guesses promised in the hook, counted.",
  assumes: ['The tray', 'The four-chip column'], establishes: ['9,000 steps'],
  link: 'And it looks back over the whole row.',
  keep: ['This row pours out its wave in the close'],
});
S('close-enough', 'A minute is 3,000 steps', 'Close enough', 'predict', {
  camera: ["S06's arc in S06's view", FLAT, MOVE, 'Dissolve to flat'],
  say: [
    "And the transformer looks back over the whole row at every step, so the chorus from a minute ago isn't two and a half million numbers away anymore. It's 3,000 steps back, close enough to remember.",
  ],
  see: [
    [0, 'The snapped arc from S06 reappears, labelled 2,646,000.', 'two'],
    [0, 'The arc shrinks and holds solid, now labelled 3,000.', '3,000'],
    [0, "The first chorus's chips light, and the new chorus's chips are laid in the same pattern.", 'remember'],
  ],
  onScreen: ['2,646,000', '3,000'],
  purpose: 'The wall from S06, solved.',
  assumes: ['The snapped arc'], establishes: [],
  link: 'Nothing so far says sea shanty.',
});

// ───────────────────────────── HOW THE PROMPT STEERS IT ─────────────────────────────
S('words-to-numbers', 'The prompt becomes numbers', 'Words to numbers', 'prompt', {
  camera: ['Words in, columns of numbers out', FLAT, MOVE, 'Continues'],
  say: [
    "Nothing so far tells it to write a sea shanty. That's the prompt's job, so our nine words go through a language model of their own and come out as rows of numbers the music model can read.",
  ],
  see: [
    [0, 'The row of chips stops, waiting.', 'shanty'],
    [0, 'The nine words from S04 pass through a box, and each comes out as a short column of numbers.', 'numbers'],
  ],
  onScreen: ['an eighties synthpop sea shanty about losing the Wi-Fi'],
  purpose: 'Where the prompt enters.',
  assumes: ['The nine-word prompt'], establishes: ['The nine word columns'],
  link: 'At every step, it looks across at them.',
});
S('cross-attention', 'Which words matter right now', 'Cross-attention', 'prompt', {
  camera: ["Lines from the slot to the nine word columns; each line's thickness is its weight, which reads only front-on", FLAT, MOVE, 'Continues'],
  say: [
    "At every one of the 9,000 steps, the music model looks across at those words and weighs which ones matter right now. That look across is called cross-attention, and it's how nine words steer 36,000 tokens.",
    "When the next slice is a drum hit, eighties synthpop weighs most, and when it's the swaying melody, sea shanty takes over.",
  ],
  see: [
    [0, "Lines run from the slot being written across to the nine word columns. Each line's thickness is the weight.", 'across'],
    [0, 'The term appears once, small, at the lines.', 'cross-attention'],
    [1, 'On a drum-hit slot, the lines to "eighties synthpop" turn thick.', 'drum'],
    [1, 'On a melody slot, the lines to "sea shanty" turn thick.', 'melody'],
  ],
  onScreen: ['cross-attention', 'the nine words'],
  purpose: 'How nine words steer 36,000 tokens.',
  assumes: ['The nine word columns', '9,000 steps'], establishes: ['Cross-attention lines'],
  link: 'Our shanty has no singer, but Suno songs do.',
});
S('the-voice', 'A voice is more tokens', 'The voice', 'prompt', {
  camera: ['A typed line in, voice chips out', FLAT, MOVE, 'Continues'],
  say: [
    "Our shanty has no singer, but Suno's songs do, and their lyrics steer the model the same way. Suno's open speech model, Bark, shows the idea: typed words go in, and the tokens of a voice saying them come out.",
    'So a singing voice is just more tokens, steered by the words.',
  ],
  see: [
    [0, 'The Bark name with the Suno logo. A typed line goes in, and a row of voice chips comes out.', 'Bark'],
    [1, 'A sung line sits above its voice chips, word by word (not ours: our shanty is instrumental).', 'singing'],
  ],
  onScreen: ['Bark', 'the Suno logo', 'the sung line'],
  purpose: 'Answers the most asked question (where does the voice come from) without a new mechanism.',
  establishes: [],
  link: 'So how does it write a song that does not exist?',
});
S('never-heard', "A song that doesn't exist yet", 'Never heard', 'prompt', {
  camera: ['A map of styles on the floor, the two styles as far-apart markers, the chip pulled between them', ISO, MOVE, 'Dissolve to iso'],
  say: [
    'So how does it write an eighties synthpop sea shanty when no such song exists? It never needs one, because from millions of songs it learns what each word does to the sound.',
    'Shanty pulls toward a swaying beat and a rolling folk tune, synthpop toward bright synths and big echoing drums, and asking for both pulls every step both ways at once.',
  ],
  see: [
    [0, 'A map of styles: "sea shanty" and "80s synthpop" are two far-apart points, with nothing between them.', 'exists'],
    [1, 'Two arrows pull the next chip toward each point.', 'both'],
    [1, 'The chip lands between them, and the next one is pulled the same two ways.', 'once'],
  ],
  onScreen: ['sea shanty', '80s synthpop'],
  purpose: 'Why a model can make something new: it learns what words do, not songs to copy.',
  establishes: ['The style map'],
  link: 'All of that is learned from music.',
});

// ───────────────────────────── WHERE IT LEARNED ─────────────────────────────
S('all-the-music', 'Tens of millions of recordings', 'All the music', 'learned', {
  camera: ['A sea of song tiles pouring into the model; then the court line as a document', `${ISO}, then front-on at "essentially"`, MOVE, 'Continues in iso; dissolves to flat at "essentially"'],
  say: [
    'All of that is learned from music, and a lot of it. In court in 2024, Suno says its model is trained on tens of millions of recordings, essentially all the music files of reasonable quality on the open internet.',
  ],
  see: [
    [0, 'A sea of song tiles pours into the model.', 'tens'],
    [0, "The real line from Suno's August 2024 answer, with the court caption readable.", 'essentially'],
  ],
  onScreen: ['the quoted line from the filing', 'Aug 2024'],
  purpose: 'Where the knowledge comes from, in Suno\'s own words.',
  establishes: ["Suno's court answer"],
  link: 'The labels that own that music sue.',
});
S('the-labels', 'Sued, then licensed', 'The labels', 'learned', {
  camera: ['Logos and documents facing each other', FLAT, MOVE, 'Continues'],
  say: [
    'The labels that own much of that music, Universal, Sony and Warner, sue Suno and its rival Udio in June 2024.',
    'Warner settles, and in September 2026 Suno releases version 6, trained on music licensed from Warner, BMG and Believe, and retires its older models, while Universal and Sony fight on in court.',
  ],
  see: [
    [0, "Three label logos and the complaint's first page, facing the Suno and Udio logos.", 'sue'],
    [1, "The Warner logo moves to Suno's side, and the BMG and Believe logos join it.", 'licensed'],
    [1, 'Cards for the older Suno versions fade out.', 'retires'],
    [1, 'Universal and Sony stay facing Suno.', 'fight'],
  ],
  onScreen: ['Jun 2024', 'Sep 2026', 'v6', 'the label logos', 'Suno', 'Udio'],
  purpose: 'Where that leaves the training data today.',
  establishes: ['Udio'],
  link: 'Back to our song…',
});

// ───────────────────────────── BACK TO SOUND ─────────────────────────────
S('back-to-sound', 'The decoder stretches it back', 'Back to sound', 'back', {
  camera: ["S10's decoder, its layers as stages one behind another, the wave longer and finer after each", ISO, MOVE, 'Dissolve to iso'],
  say: [
    'Back to our song: once the 9,000th guess is done, the decoder takes the 36,000 tokens and stretches them back into a wave, from 50 slices a second to 32,000 numbers a second, layer by layer, until the speakers can move the air.',
    { pause: 'the song plays, with no words over it', seconds: 3 },
  ],
  see: [
    [0, 'The chip rows feed into the decoder from S10.', 'decoder'],
    [0, 'The wave grows in stages, each layer stretching it longer and finer.', 'stretches'],
    [0, 'A readout climbs from 50 / s to 32,000 / s.', '32,000'],
    [1, 'The song plays for 3 seconds.'],
  ],
  onScreen: ['50 / s', '32,000 / s'],
  purpose: 'Closes the loop: tokens back to sound, through the decoder that leaves the mark.',
  assumes: ['The decoder', '36,000 tokens'], establishes: ['The decoder stretch, layer by layer'],
  link: 'Not every model writes left to right.',
});
S('the-other-way', 'Diffusion, the other family', 'The other way', 'back', {
  camera: ["A slab of noise the song's length clearing everywhere at once, then the same decoder as S21", ISO, MOVE, 'Continues in iso'],
  say: [
    "Not every model writes left to right, and the one that made our shanty doesn't. A rival model, Stable Audio, starts from pure noise and cleans the whole song at once, step by step, the trick image generators use, and then a decoder stretches the result back into sound.",
  ],
  see: [
    [0, "Our song's waveform from S04, with the Stable Audio name beside it.", 'shanty'],
    [0, 'A block of noise the length of the song clears into structure everywhere at once.', 'noise'],
    [0, 'The same decoder stretch as in S21.', 'decoder'],
  ],
  onScreen: ['Stable Audio'],
  purpose: 'The honest turn: our own song was made by diffusion, the other family.',
  assumes: ["Our shanty's waveform", 'The decoder stretch'], establishes: ['Diffusion'],
  link: "And the codec's stretch leaves a mark.",
});

// ───────────────────────────── THE FINGERPRINT ─────────────────────────────
S('the-mark', 'Evenly spaced spikes', 'The mark', 'mark', {
  camera: ["A spectrum, the comb and a ruler as lines; the paper's title page", FLAT, MOVE, 'Dissolve to flat'],
  say: [
    "And the codec's stretch leaves a mark. In 2025, researchers at Deezer show that each of its stretching layers adds tiny, evenly spaced spikes across the sound's pitches, like the teeth of a comb, far too quiet for anyone to hear.",
  ],
  see: [
    [0, 'The wave turns into its spectrum, low to high frequencies, left to right.', 'mark'],
    [0, 'A comb of tiny, evenly spaced spikes rises out of the spectrum.', 'spikes'],
    [0, 'A ruler shows the gaps are all equal.', 'teeth'],
  ],
  onScreen: ['the Deezer logo', 'A Fourier Explanation of AI-music Artifacts'],
  purpose: 'The fingerprint promised in the hook.',
  assumes: ['The decoder stretch'], establishes: ['The comb'],
  link: 'A simple check finds it.',
});
S('the-check', '99 out of 100', '99 of 100', 'mark', {
  camera: ['A floor of song tiles, a scan sweeping across it, the AI-made ones flagging up', ISO, MOVE, 'Dissolve to iso'],
  say: [
    'A simple check that looks only for those spikes catches AI-made tracks more than 99 times out of 100 in their tests, and the spikes show up in songs from Suno and Udio too.',
  ],
  see: [
    [0, 'A scan passes over a floor of song tiles, and the AI-made ones flag.', '99'],
    [0, 'The comb lights on tracks under the Suno and Udio logos.', 'Udio'],
  ],
  onScreen: ['99%', 'Suno', 'Udio'],
  purpose: 'The mirror of S02: the ear misses it, a check catches it.',
  assumes: ['The comb'], establishes: [],
  link: 'So 97 out of 100 listeners can\'t hear it…',
});
S('the-close', 'Signed in every second', 'The close', 'mark', {
  hero: true,
  camera: ['The callbacks (the crowd, the band page, the row with its comb) seen front-on, as an ending', FLAT, MOVE, 'Dissolve to flat'],
  say: [
    "So 97 out of 100 listeners can't hear the difference, while on its busiest days more than half the new music arriving at Deezer is made by AI, and Deezer marks those albums, The Velvet Sundown's included, as AI-generated.",
    'And behind the scenes, a three-minute song from a token model comes down to the same recipe: nine words, 9,000 guesses, 36,000 tokens, and one decoder that signs every second of it.',
  ],
  see: [
    [0, 'The crowd from S02 (97% "?") beside a Deezer daily-upload counter passing 50%.', 'half'],
    [0, 'The Velvet Sundown page from S01, now with an AI-generated tag.', 'marks'],
    [1, "S13's row of chips pours out its wave, with the comb glinting along its whole length. Readouts: 9 · 9,000 · 36,000.", 'signs'],
  ],
  onScreen: ['50%', 'AI-generated', '9', '9,000', '36,000'],
  purpose: 'The callbacks answered: the crowd, the band, and the row with its mark.',
  assumes: ['The crowd', 'The band page', 'The row of chips', 'The comb'], establishes: [],
  link: '',
});

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 165 });
const doc = {
  version: 1, id: ID,
  title: 'AI Music Explained in 7 Minutes',
  kicker: 'Nine words in, three minutes out: how a machine writes a song, and the fingerprint it leaves',
  lede: 'A band that swore it was real turns out to be made by Suno, and 97 out of 100 listeners cannot tell. We follow one song of our own from nine typed words: why a song is too many numbers to write one by one, how a codec turns sound into tokens, how a transformer picks the next one 9,000 times while the prompt steers it, where the training music came from, and the mark the decoder leaves that no ear can hear but a simple check finds.',
  source: 'docs/ai-music-explained/script-v1.md (beats approved 2026-12-18; look pencil + iso and song Stable Audio take 3, 2026-12-19). A remake of a Kind of Burgundy hit, improved (memory remake-strategy).',
  duration,
  legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};

await importBoard(doc, CHAPTERS, words);
