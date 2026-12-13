// "Local AI explained": the storyboard, planned by hand (2026-12-13) from docs/local-ai-video/plan-v2.md and imported
// through the API.     node scripts/local-ai-board.mjs [--dry]     (--dry prints the timings and writes nothing)
//
// One file (Qwen3.5-9B-Q4_K_M.gguf, 5.63 GB) is traced onto one laptop (MacBook Air, 16 GB, 153 GB/s). Each tag on the
// download is a physical limit: 9B = the weights, Q4_K_M = how finely each is written, 5.63 GB = what is read for
// every token. The visual direction is NOT chosen yet: `see` says what happens and what must be readable, not how it
// is drawn, and the camera lines are placeholders.
// Facts and their sources: docs/local-ai-video/plan-v2.md ("Facts"). On-screen speeds and percentages are plausible,
// not measured (the creator's call, 2026-12-13); the narration states only what the sources support.
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'local-ai-explained';
const CHAPTERS = [
  ['hook', 'Wi-Fi off', '#B5483A'], ['file', 'Inside the file', '#6F7780'], ['shrink', 'Shrinking the numbers', '#B5483A'],
  ['speed', 'What sets the speed', '#5E6B7A'], ['chat', 'Long chats', '#8E8E93'], ['cost', 'What it gave up', '#3A3F47'], ['close', 'Read the label', '#B5483A'],
];
const CAM = ['To be set with the visual direction', 'Front-on', 'Holds', 'Continues from the scene before'];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, camera: CAM, onScreen: [], assumes: [], establishes: [], keep: [], ...o }); }

// ───────────────────────────── WI-FI OFF ─────────────────────────────
S('wifi-off', 'The Wi-Fi is off and it still answers', 'Wi-Fi off', 'hook', {
  hero: true,
  camera: ['The laptop, open, filling most of the frame', 'Front-on', 'Holds', 'Opens the video'],
  say: [
    "Switch off your laptop's Wi-Fi, and local AI still answers you.",
    'Everything it knows is in one file.',
  ],
  see: [
    [0, 'A MacBook Air, open. Its Wi-Fi symbol goes grey with a stroke through it.', 'Wi-Fi'],
    [0, 'A question is typed and the answer streams out word by word, with the Wi-Fi still off.', 'answers'],
    [1, 'One file appears beside the laptop: Qwen3.5-9B-Q4_K_M.gguf, 5.63 GB. A thin line ties it to the streaming answer.', 'one'],
  ],
  onScreen: ['Qwen3.5-9B-Q4_K_M.gguf', '5.63 GB'],
  purpose: "The title's claim, shown in the first five seconds: AI running with no connection, from one file.",
  establishes: ['The laptop', 'The file and its name', 'The answer streaming with the Wi-Fi off'],
  link: 'Where did that come from?',
  keep: ['The same laptop, the same file and the same question return in the last scene'],
});
S('the-note', 'Hacked in an evening', 'The note', 'hook', {
  say: [
    'It goes back to the 10th of March, 2023, when a programmer got a language model running on a MacBook.',
    'He published it with a note: this was hacked in an evening. I have no idea if it works correctly.',
  ],
  see: [
    [0, "The real page of the llama.cpp repository as it stood on 10 March 2023, with the date readable.", '10th'],
    [0, 'Its own first line of purpose is marked: "The main goal is to run the model using 4-bit quantization on a MacBook."', 'MacBook'],
    [1, 'The README line lifts off the page as a strip of its own: "This was hacked in an evening - I have no idea if it works correctly."', 'hacked'],
  ],
  onScreen: ['llama.cpp', '10 March 2023', 'This was hacked in an evening - I have no idea if it works correctly.'],
  purpose: 'The small true story that earns the rest of the video, from a real document. Kept to one sentence so the content starts near 0:35.',
  establishes: ['The note: "I have no idea if it works correctly"'],
  link: 'And what did it leave us with?',
  keep: ['The note returns word for word in the last scene'],
});
S('the-tags', 'Three tags, three limits', 'The tags', 'hook', {
  say: [
    'Today that file comes with tags like these: 9B. Q4, K, M. 5.6 gigabytes.',
    'Each one is a physical limit inside your laptop. Here is why this file fits, what sets its speed, and what it gave up.',
  ],
  see: [
    [0, 'A real download row for the model. The filename takes the middle of the frame.', 'file'],
    [0, '"9B" lights in the filename.', '9B'],
    [0, '"Q4_K_M" lights.', 'Q4'],
    [0, '"5.63 GB" lights.', '5.6'],
    [1, 'The three tags drop into three empty slots drawn inside the laptop: memory, the path memory is read along, and the answer on its screen.', 'limit'],
  ],
  onScreen: ['9B', 'Q4_K_M', '5.63 GB'],
  purpose: 'The promise, before 0:45: three tags, three questions the video answers.',
  establishes: ['The three tags as the video\'s map'],
  link: 'Start with what the file is.',
  keep: ['The three tags, in this order, are the recap in the close'],
});

// ───────────────────────────── INSIDE THE FILE ─────────────────────────────
S('nine-billion', 'Nine billion numbers', '9 billion', 'file', {
  say: [
    'Open the file, and there is almost no program in it. Nearly all of it is numbers.',
    'Take one. When a word comes in, it is turned into numbers too, and this one multiplies one of them, nudging the model a little toward one next word and away from another.',
    'One number does almost nothing. But this file holds about 9 billion of them, and every answer is all of those small nudges added up.',
    'These numbers are the weights. They were set once, in training, and they never change again. That is what 9B counts: 9 billion weights.',
  ],
  see: [
    [0, 'The file opens. A thin strip of header, then a slab of numbers that runs far out of the frame.', 'Open'],
    [1, 'One number is picked out of the slab and shown large, with all its decimal places.', 'Take'],
    [1, 'A word enters as a short row of numbers. The picked number multiplies one of them, and one of two candidate next words gains a little while the other loses a little.', 'multiplies'],
    [2, 'The view pulls back: one number, then a small grid of them at work, then the whole slab, with a counter running up to 9,000,000,000.', 'holds'],
    [3, 'The slab stays still while questions pass through it: nothing in it changes.', 'never'],
    [3, 'The "9B" tag sits on the slab.', '9B'],
  ],
  onScreen: ['9,000,000,000', 'weights'],
  purpose: 'What the file is: fixed numbers, not a program. Names "weights" after showing one at work.',
  assumes: ['The file and its name'], establishes: ['A weight multiplies and nudges', 'The file is about 9 billion weights', '9B = the count of weights'],
  link: 'So how big is that?',
});
S('does-not-fit', 'As it was made, it does not fit', 'Too big', 'file', {
  hero: true,
  say: [
    'Now the problem. As the model was trained, each weight takes 16 bits. 9 billion of them come to almost 18 gigabytes.',
    'This laptop has 16. The model, as it was made, does not fit.',
  ],
  see: [
    [0, 'One weight is shown as 16 bit cells in a row.', '16'],
    [0, 'The slab is weighed: 17.92 GB.', '18'],
    [1, "The laptop's memory appears as one bar marked 16 GB. The slab is lowered onto it and overhangs the end.", '16'],
  ],
  onScreen: ['16 bits', '17.92 GB', '16 GB'],
  purpose: 'The wall the next chapter climbs: the original is bigger than the laptop.',
  assumes: ['The file is about 9 billion weights'], establishes: ['16 bits a weight = 17.92 GB', 'The laptop has 16 GB', 'The memory bar'],
  link: 'So each number has to get smaller.',
  keep: ['The memory bar is the same bar in every later scene'],
});

// ───────────────────────────── SHRINKING THE NUMBERS ─────────────────────────────
S('sixteen-marks', 'From 65,000 values to 16', '16 marks', 'shrink', {
  say: [
    'So each number has to get smaller. 16 bits can write 65,000 different values. 4 bits can write 16.',
    "Picture a ruler with 16 marks. Every weight moves to the nearest mark, and is stored as that mark's number.",
    'For one weight, that is a tiny error. The trouble starts with a whole row of them.',
  ],
  see: [
    [0, 'The 16 bit cells of one weight; beside them the count of values they can write: 65,536.', '65,000'],
    [0, 'Twelve cells fall away. Four are left: 16 values.', '4'],
    [1, 'A ruler with 16 marks, numbered -8 to 7. The weight slides to its nearest mark and its long decimal is replaced by that mark\'s small number.', 'ruler'],
    [2, 'A small gap between where the weight was and the mark it took.', 'tiny'],
    [2, 'A row of 32 weights arrives above the ruler.', 'row'],
  ],
  onScreen: ['65,536', '16', '-8 … 7'],
  purpose: 'What "4-bit" means, on a real number: snap to one of 16 marks.',
  assumes: ['16 bits a weight'], establishes: ['The ruler with 16 marks', 'A weight is stored as a mark number'],
  link: 'What goes wrong with a row?',
});
S('the-outlier', 'One large weight ruins the ruler', 'The outlier', 'shrink', {
  hero: true,
  say: [
    'Most weights are small and sit close together. But here and there is one that is much larger. The ruler has to stretch to reach it, and now its 16 marks are so far apart that the small weights all land on the same one.',
    "They were different numbers. Now they are the same number, and the model's answer turns to nonsense.",
  ],
  see: [
    [0, 'The row of weights sits in a tight cluster near the middle of the ruler, each on its own mark.', 'small'],
    [0, 'One weight far out to the side lights up.', 'larger'],
    [0, 'The ruler stretches until its last mark reaches the far weight. The marks spread apart.', 'stretch'],
    [0, 'The cluster of small weights slides onto a single mark.', 'same'],
    [1, "On the laptop, the streaming answer breaks into wrong and repeated words.", 'nonsense'],
  ],
  purpose: 'The real failure that the block scheme exists to fix.',
  assumes: ['The ruler with 16 marks'], establishes: ['One outlier stretches the ruler and collapses the rest'],
  link: 'The fix is to stop using one ruler.',
});
S('blocks', 'A ruler for every 32', 'Blocks of 32', 'shrink', {
  say: [
    'The fix is to stop using one ruler. Cut the weights into blocks of 32, and give every block its own ruler, stretched only as far as that block needs.',
    'A large weight now spoils one block, not the whole row. The small ones spread back out over their marks, and the answer comes back.',
    'Some layers get a finer ruler, 6 bits instead of 4. And the file falls from almost 18 gigabytes to 5.6.',
  ],
  see: [
    [0, 'Cuts fall across a long row of weights, every 32.', 'Cut'],
    [0, 'Each block gets a short ruler of its own, each a different length.', 'own'],
    [1, 'Only the block holding the large weight has a stretched ruler. In every other block the small weights sit on separate marks again.', 'one'],
    [1, "The laptop's answer becomes readable again.", 'answer'],
    [2, 'The whole model as a stack of 32 layers: most thin to 4 bits, some stay thicker at 6.', '6'],
    [2, 'The slab shrinks, 17.92 GB to 5.63 GB, and drops inside the 16 GB memory bar.', 'falls'],
  ],
  onScreen: ['32', '4 bits', '6 bits', '17.92 GB → 5.63 GB'],
  purpose: 'The mechanism of the download most people use: a scale per block, and a mix of 4 and 6 bits.',
  assumes: ['One outlier stretches the ruler'], establishes: ['Blocks of 32 with their own rulers', 'The file is now 5.63 GB and fits'],
  link: 'And this has a name.',
});
S('the-middle-tag', 'Q4_K_M, read out', 'Q4_K_M', 'shrink', {
  say: [
    'This is quantization, and it is what the middle tag means. Q4: 4 bits. K: the scheme with blocks. M: medium, the mix of 4 and 6.',
    "Less than a third of the size, and it fits in the laptop's memory with room to spare.",
  ],
  see: [
    [0, 'The word "quantization" is set over the shrunk slab.', 'quantization'],
    [0, 'In the tag, "Q4" lights and points at the four bit cells.', 'Q4'],
    [0, '"K" lights and points at the blocks with their rulers.', 'K'],
    [0, '"M" lights and points at the stack of thin and thicker layers.', 'M'],
    [1, 'The memory bar: 5.63 GB filled of 16.', 'fits'],
  ],
  onScreen: ['quantization', 'Q4_K_M', '5.63 GB of 16 GB'],
  purpose: 'Names the term after it has been seen, and decodes the second tag.',
  assumes: ['Blocks of 32 with their own rulers'], establishes: ['Q4_K_M decoded'],
  link: 'It fits. So how fast is it?',
});

// ───────────────────────────── WHAT SETS THE SPEED ─────────────────────────────
S('every-weight', 'Every weight, for every token', 'Read it all', 'speed', {
  say: [
    'It fits. So how fast does it answer? The chip in this laptop can do trillions of operations a second, and the model still writes only a couple of dozen tokens a second. A token is a word, or a piece of one.',
    'The reason is in how one token is made. To pick it, the model uses every weight it has. All 9 billion are read out of memory, multiplied, and set aside. Then, for the next token, all of them are read again.',
  ],
  see: [
    [0, "The answer on the laptop, streaming at a steady, unhurried rate, with a counter of tokens a second beside it.", 'answer'],
    [0, 'The answer is cut into its tokens: whole words and pieces of words.', 'token'],
    [1, 'The whole 5.63 GB slab runs out of the memory bar through a channel to the chip, end to end. Only when its last part has passed does one token appear.', 'every'],
    [1, 'The slab runs through again from the start. A second token appears.', 'again'],
  ],
  onScreen: ['tokens a second', '5.63 GB per token'],
  purpose: 'The surprising cause of the speed: the whole file is read for each token.',
  assumes: ['The file is 5.63 GB and sits in memory'], establishes: ['One token = one full read of the weights', 'The channel between memory and chip'],
  link: 'So what is the limit?',
});
S('the-division', '153 divided by 5.63', 'The ceiling', 'speed', {
  hero: true,
  say: [
    'So the limit is not how fast the chip can multiply. It is how fast memory can be read. This laptop reads 153 gigabytes a second.',
    'Divide that by the file, 5.6 gigabytes, and you get the ceiling: about 27 tokens a second. Real speed lands a little under it.',
    'Try the same division with the file before it was shrunk: about 8. Quantization did not only make the model fit. It made it three times faster.',
  ],
  see: [
    [0, 'Two gauges: the chip, mostly idle; the channel from memory, full.', 'limit'],
    [0, 'The channel is marked 153 GB/s.', '153'],
    [1, 'The sum is written out with the real things: 153 GB/s over the 5.63 GB slab = 27.', 'Divide'],
    [1, 'The token counter settles a little under 27.', 'under'],
    [2, 'The 17.92 GB slab is put through the same channel: the counter falls to 8.', '8'],
  ],
  onScreen: ['153 GB/s', '153 ÷ 5.63 ≈ 27', '153 ÷ 17.92 ≈ 8'],
  purpose: "The video's one formula: memory speed divided by file size is the ceiling.",
  assumes: ['One token = one full read of the weights'], establishes: ['Ceiling ≈ 27 tokens a second', 'Shrinking the file also made it faster'],
  link: 'The same division explains two more things.',
});
S('other-channels', 'A wider channel, and a thread', 'Card and disk', 'speed', {
  say: [
    'It is also why a gaming graphics card answers several times faster: its memory can be read more than six times as quickly.',
    'And why a model too big for memory is useless: the part that spills onto the disk is read so slowly that every word takes seconds.',
    'That is the third tag. The size of the file is the amount that must be read for every single token.',
  ],
  see: [
    [0, 'Beside the laptop\'s channel, a much wider one from a graphics card\'s own memory. The same slab passes through it several times in the time the laptop manages one.', 'graphics'],
    [1, 'A slab too long for the memory bar: its overhang drops to the disk, tied to the chip by a thread. The token counter falls under 1.', 'spills'],
    [2, 'The "5.63 GB" tag lights on the slab as it makes one more pass.', 'third'],
  ],
  onScreen: ['153 GB/s', '1,008 GB/s', '5.63 GB'],
  purpose: 'Two consequences of the same rule, then the third tag decoded.',
  assumes: ['Ceiling = memory speed ÷ file size'], establishes: ['5.63 GB decoded: what is read for every token'],
  link: 'There is one more thing in memory.',
});

// ───────────────────────────── LONG CHATS ─────────────────────────────
S('long-chats', 'The part of memory that grows', 'Long chats', 'chat', {
  say: [
    'There is one more thing in memory, and it grows. For every token of your conversation, the program keeps a small record, so it never has to read the whole chat again.',
    'A short chat costs almost nothing. But paste in a long document and the records pile up. The space they may fill is the context window, and this model\'s goes up to a quarter of a million tokens.',
    'Fill it, and those records need gigabytes of their own, on top of the model. That is why a laptop that runs a model happily can stall on a long chat.',
  ],
  see: [
    [0, 'In the free part of the memory bar, one token of the chat stamps one small card.', 'record'],
    [1, 'A short chat: a thin stack of cards.', 'short'],
    [1, 'A long document is pasted in. The stack grows fast.', 'pile'],
    [1, 'A real "context length" slider, its top value 262,144.', 'context'],
    [2, 'The slider is dragged to the top. The stack fills the rest of the bar and pushes against the model.', 'Fill'],
    [2, 'The streaming answer stops.', 'stall'],
  ],
  onScreen: ['context length', '262,144', '5.63 GB'],
  purpose: 'Why a model that fits can still run out of room. Kept to memory only; no speed claim.',
  assumes: ['The memory bar with the model in it'], establishes: ['Each chat token keeps a record in memory', 'The context window is the room those records may take'],
  link: 'So what did this file give up?',
});

// ───────────────────────────── WHAT IT GAVE UP ─────────────────────────────
S('the-rounding', 'Four bits holds, two bits breaks', 'Rounding', 'cost', {
  say: [
    'So what did this file give up? Two different things, and they are easy to mix up.',
    'The first is the rounding. At 4 bits it costs very little: ask the full model and the shrunk one the same question, and the answers barely differ.',
    'Push further, to 2 bits, 4 marks on the ruler, and it breaks. One word comes out wrong, the next word builds on it, and the sentence falls apart.',
  ],
  see: [
    [0, 'Two empty columns open, one for each loss.', 'Two'],
    [1, 'The same question, answered by the 17.92 GB file and the 5.63 GB file side by side. The model\'s leading choices for one word are shown as bars under each: almost the same heights.', '4'],
    [2, 'A third file, 4.12 GB, with a ruler of only 4 marks. Its bars cross: a different word wins.', '2'],
    [2, 'Its sentence carries on from the wrong word and comes apart.', 'apart'],
  ],
  onScreen: ['17.92 GB', '5.63 GB', '4.12 GB'],
  purpose: 'The first loss, shown as output: rounding is nearly free at 4 bits and ruinous at 2.',
  assumes: ['The ruler with 16 marks'], establishes: ['Rounding at 4 bits barely changes answers'],
  link: 'The second loss is something else.',
});
S('the-nine-billion', 'What nine billion can hold', 'The size', 'cost', {
  say: [
    'The second loss has nothing to do with rounding. It is the 9 billion. The models that run in data centres are tens of times larger.',
    'Grammar and everyday knowledge show up so often in training that 9 billion weights hold them well. That is why a small model sounds just as fluent.',
    'Rare facts are where it slips. Ask for an obscure date or a small detail, and it may give you a wrong one in exactly the same confident voice.',
    'For drafting, summarising and everyday code, on your own machine, with nothing leaving it, that trade is often a good one.',
  ],
  see: [
    [0, 'The 9-billion slab beside a data-centre model\'s slab drawn to the same scale: it runs out of the frame.', 'larger'],
    [1, 'An everyday question answered by both: the two answers match.', 'fluent'],
    [2, 'A rare-fact question answered by both. One detail in the small model\'s answer differs, and is marked.', 'wrong'],
    [3, 'Back on the laptop: a draft, a summary and a few lines of code appear in turn, Wi-Fi still off.', 'drafting'],
  ],
  purpose: 'The second loss: capacity. And where the trade is worth it, so the video does not end on a negative.',
  assumes: ['9B = the count of weights'], establishes: ['Small models are fluent but weaker on rare facts'],
  link: 'So read the label once more.',
});

// ───────────────────────────── READ THE LABEL ─────────────────────────────
S('read-the-label', 'The label, decoded', 'The label', 'close', {
  say: [
    'So read the label once more. 9B: how much the model can hold. Q4, K, M: how finely each number is written. 5.6 gigabytes: what has to fit in memory, and be read for every token.',
  ],
  see: [
    [0, 'The first frame again: the laptop, Wi-Fi off, the filename in the middle.', 'label'],
    [0, '"9B" lights, and the slab of weights shows small under it.', '9B'],
    [0, '"Q4_K_M" lights, and the ruler with its blocks shows small under it.', 'Q4'],
    [0, '"5.63 GB" lights, and the slab passing through the channel shows small under it.', '5.6'],
  ],
  onScreen: ['9B', 'Q4_K_M', '5.63 GB'],
  purpose: 'The recap, on the same filename the video opened with.',
  assumes: ['All three tags decoded'], establishes: [],
  link: 'And the newest models bend one of those rules.',
});
S('qwen-4', 'The newest model reads a slice', 'Qwen 4', 'close', {
  say: [
    'The newest models bend one of those rules. Qwen 4 came out in December 2026. At 4 bits it is 36 gigabytes, far too big for this laptop.',
    'But for each token it reads only a small slice of itself. So it can be bigger and faster at the same time.',
  ],
  see: [
    [0, 'A real download row for Qwen 4: Qwen4-35B-A3B-Q4_K_M.gguf, 36.08 GB.', 'Qwen'],
    [0, 'Its slab against the 16 GB memory bar: more than twice as long.', '36'],
    [1, 'The slab is shown as 256 blocks. For one token, 8 light up and only those pass through the channel. For the next token, a different 8.', 'slice'],
  ],
  onScreen: ['Qwen4-35B-A3B-Q4_K_M.gguf', '36.08 GB', '8 of 256'],
  purpose: 'Where this is going, with a real, current model, without opening a new chapter.',
  assumes: ['One token = one full read of the weights'], establishes: [],
  link: 'All of it goes back to one evening.',
});
S('it-works', 'It works', 'It works', 'close', {
  hero: true,
  say: [
    'All of it goes back to one evening in 2023, and a note that said: I have no idea if it works correctly.',
    'It does. Most local AI apps were built on that program, and it is running on the laptop in front of you, with the Wi-Fi off.',
  ],
  see: [
    [0, 'The strip with the README line returns: "I have no idea if it works correctly."', 'note'],
    [1, 'The real logos of LM Studio and Ollama settle on a block marked llama.cpp.', 'apps'],
    [1, 'The strip settles beside the laptop. The Wi-Fi symbol is still struck through, and the answer is still streaming.', 'running'],
  ],
  onScreen: ['I have no idea if it works correctly.', 'llama.cpp'],
  purpose: 'The callback: the opening picture and the note, answered.',
  assumes: ['The note', 'The laptop with the Wi-Fi off'], establishes: [],
  link: '',
});

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 160 });
const doc = {
  version: 1, id: ID,
  title: 'Local AI explained',
  kicker: 'One 5.63 GB file on one 16 GB laptop: why it fits, what sets its speed, what it gave up',
  lede: 'Switch off the Wi-Fi and local AI still answers. Everything it knows is one file, and every tag on that file (9B, Q4_K_M, 5.63 GB) is a physical limit inside the laptop. The video opens the file, shrinks its numbers from 16 bits to 4 without breaking them, shows why speed is memory speed divided by file size, and says plainly what a small file gives up.',
  source: 'Planned by hand on 2026-12-13 from docs/local-ai-video/plan-v2.md (a Gemini plan, trimmed and fact-checked). Visual direction not chosen yet.',
  duration,
  legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};

await importBoard(doc, CHAPTERS, words);
