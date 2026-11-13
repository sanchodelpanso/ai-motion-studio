// "Every Type of Computer Memory Explained": the storyboard, planned by hand (2026-11-13) and imported through the API.
//   node scripts/memory-board.mjs [--dry]     (--dry prints the timings and writes nothing)
// The thread is one clock: slow the computer until one step of work takes one second, and every memory gets its
// distance on that clock (1 second … 6,000 years). Each kind is told in the same three beats — where it lives, how it
// physically holds one bit, its time on the clock and its price — and ends as a card on one ladder. Halfway, the plug
// is pulled: everything above forgets, everything below remembers. Times are estimated from the words at the
// channel's pace (152 words a minute); the voice measures them again once it is generated.
const ID = 'every-type-of-computer-memory-explained', API = process.env.CS_MOTION_API ?? 'http://127.0.0.1:5845';
const WPS = 152 / 60, GAP = .35, TAIL = .6;

const CHAPTERS = [
  ['hook', 'The wait', '#E2553A'], ['ladder', 'Why a ladder', '#B7A26A'], ['registers', 'Registers', '#30343A'], ['cache', 'Cache', '#5B79B8'],
  ['ram', 'RAM', '#2C54C6'], ['vram', 'VRAM', '#4F8EC2'], ['hbm', 'HBM', '#1F3E9A'], ['power', 'Pull the plug', '#E2553A'],
  ['firmware', 'ROM and firmware', '#C4775E'], ['flash', 'Flash and SSDs', '#D9B45A'], ['hdd', 'Hard disks', '#6F7780'], ['tape', 'Tape', '#8A7A5C'],
  ['virtual', 'Virtual memory', '#8FA6E6'], ['close', 'The whole ladder', '#E2553A'],
];

const scenes = [];
/** One scene. say: sentences, or {pause, seconds}. see: [part index, what happens, word in that part it lands on?]. */
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── THE WAIT ─────────────────────────────
S('the-clock', 'One step, one second', 'The clock', 'hook', {
  hero: true,
  camera: ['Close on one processor core on the cream paper', 'Three-quarter from above, long lens', 'A slow push of about 6% toward the core, settled by "second"', 'Opens the video'],
  say: ['Your computer finishes one step of work in a third of a nanosecond.', "That's too small to picture. So slow it down, until one step takes one second."],
  see: [
    [0, 'Cream paper, soft light. One processor core lies on it, lid off: a charcoal die, blue blocks of logic, fine gold bond pads round its edge. A coral pulse crosses the core so fast it is only a flicker; a small white tag beside it reads 0.3 NS.'],
    [1, 'The flicker slows until it is one pulse crossing the core, then stopping, once a second. The tag turns over like a flap display and reads 1 SECOND, with "really 0.3 ns" small under it. This tag is the clock: it stays for the whole video.', 'slow'],
  ],
  onScreen: ['0.3 NS', '1 SECOND', 'really 0.3 ns'],
  composition: 'The core fills the middle third; the clock tag at its upper right, large enough to read on a phone. Nothing else on the paper.',
  purpose: 'Sets the one ruler of the video: a clock on which one step of the processor takes one second.',
  assumes: [], establishes: ['One step of work takes about 0.3 ns', 'The clock: one step = 1 second'],
  link: 'On that clock, how far away is everything else?',
  keep: ['The tag reads 1 SECOND after the turn', 'One pulse per second once slowed'],
});
S('the-gap', 'Six minutes, four days, a year', 'The gap', 'hook', {
  hero: true,
  camera: ['The long road of memories, the core at its near end', 'Three-quarter from above', 'Travels up the road from the core to the hard disk, each stop reached on its word; settles wide on the whole road', 'Pulls back from the core without a cut'],
  say: ['On that clock, fetching a number from memory takes six minutes.', 'From the SSD, four days.', 'From a hard disk: a year.', { pause: 'The number 33,000,000× settles behind the road.', seconds: 1 }, 'A year, for one number.'],
  see: [
    [0, 'The core turns out to stand at the near end of a long pale road running away to the upper right. A coral cube, one byte, sets off down it. The camera passes the cache (not yet named) and reaches two RAM sticks standing in their slots: a tag lands, RAM · 6 MINUTES.', 'memory'],
    [1, 'Further up the road, an M.2 SSD lying flat: SSD · 4 DAYS.', 'SSD'],
    [2, 'At the far end, a hard disk with its lid off, the platter turning: HARD DISK · 1 YEAR. Each tag carries its real time small under it (100 ns, 0.1 ms, 10 ms).', 'hard'],
    [3, 'Wide on the whole road. Behind it, very large and pale in the paper: 33,000,000×.'],
  ],
  onScreen: ['RAM · 6 MINUTES', 'SSD · 4 DAYS', 'HARD DISK · 1 YEAR', '33,000,000×'],
  composition: 'The road runs from lower left to upper right; tags sit in the empty lower-right; the big number in the empty upper-left, behind everything.',
  purpose: 'The hook: on a human clock the distances between memories are absurd.',
  assumes: ['The clock'], establishes: ['RAM is 6 minutes away, an SSD 4 days, a hard disk a year', 'The slowest is tens of millions of times slower than the fastest'],
  link: 'So what does the processor do all that time?',
  keep: ['6 minutes, 4 days, 1 year, in that order along the road', 'The coral cube is the one byte being fetched'],
});
S('the-wait', 'Mostly, it waits', 'Waiting', 'hook', {
  camera: ['Back on the core, then wide on the road', 'Three-quarter from above', 'Close on the core for the first line; a steady pull back to the whole road as the nine shapes light', 'Cuts to the core'],
  say: ["So most of the time, your processor isn't working. It's waiting.", 'And nearly everything inside a computer is there to shorten that wait: ten different kinds of memory, each one a different bargain.', "Here's every one."],
  see: [
    [0, 'The core again. Under it a strip fills like a timeline of one moment of its life: a thin coral sliver (working), then a long pale stretch (waiting). The pulse on the core sits still.'],
    [1, 'Pull back along the road. Nine shapes stand along it as pale, unlit models: only their outlines read. From the near end they light one after another, in colour. Between the RAM sticks and the SSD, a tenth place stays empty: a faint pane of glass with nothing behind it.', 'ten'],
    [2, 'Nine lit, a full line of hardware from a core to a tape cartridge; the glass pane catches the light and stays empty.'],
  ],
  onScreen: ['WORKING', 'WAITING'],
  composition: 'The strip sits directly under the core, as wide as the core. For the pull back, the road as in the scene before, the nine shapes evenly spaced, the glass pane between RAM and SSD.',
  purpose: 'Names the problem (waiting) and the promise (ten kinds, all of them).',
  assumes: ['The gap'], establishes: ['A processor mostly waits for memory', 'There are ten kinds of memory to see'],
  link: 'Why ten? Why not one?',
  keep: ['The working sliver is much thinner than the waiting stretch', 'Nine shapes of hardware and one empty glass pane'],
});

// ───────────────────────────── WHY A LADDER ─────────────────────────────
S('light', 'Nine centimetres', 'Light', 'ladder', {
  camera: ['A motherboard from above, the processor in the middle', 'Nearly straight down, a slight tilt', 'Still; a small push as the ring stops', 'Cuts in'],
  say: ['Why not build all of it from the fastest kind?', 'Start with light. In the time one step takes, light itself travels about nine centimetres: the width of your hand. A signal in a wire, less.', 'So the fastest memory has to sit within millimetres of the processor. It has to be tiny.'],
  see: [
    [0, 'A motherboard on the paper, in real detail: the processor in its socket, two RAM sticks in their slots a hand away, an SSD further off, traces running between them.'],
    [1, 'A coral ring of light leaves the core and spreads across the board for exactly one tick of the clock, then stops. A ruler printed on the board measures it: 9 CM. The RAM sticks stand just outside the ring; the SSD far outside.', 'light'],
    [2, 'Everything outside the ring dims. Inside it, close round the core, a small bright patch remains: the only place memory can be reached in one step.', 'millimetres'],
  ],
  onScreen: ['9 CM', '1 SECOND'],
  composition: 'The processor dead centre; the ring is the picture. The RAM sticks clearly outside its edge.',
  purpose: 'The physical reason fast memory must be small: even light is too slow.',
  assumes: ['The clock'], establishes: ['In one step light travels about 9 cm', 'Fast memory must be millimetres from the core, so it is tiny'],
  link: 'And there is a second reason.',
  keep: ['The ring stops at 9 cm after one tick', 'RAM is outside the ring'],
});
S('the-ladder', 'A little instant, a lot far away', 'The ladder', 'ladder', {
  hero: true,
  camera: ['The ladder of memories, whole', 'Three-quarter from above', 'Rises from the top step to show all nine steps as they build', 'The ring shrinks into the top step of the ladder'],
  say: ["And it's expensive. The fastest kind spends six transistors on every single bit; a terabyte of it would take thousands of chips.", 'So a computer does what you do with your own things. Keys in your pocket. Books on a shelf. Old boxes in the attic.', "A little memory that's instant, more that's near, and a great deal that's far.", "A ladder. Every step down is bigger, cheaper, and slower. We'll take it from the top."],
  see: [
    [0, 'One bit of the fastest memory as six tiny transistors on silicon. It multiplies into a sheet, the sheet into chips, the chips into a stack of thousands: a price tag swings on the stack.'],
    [1, 'The stack folds away. Three small models stand on the paper in a row, each further from the camera than the last: a key, a short shelf of books, a taped cardboard box.', 'Keys'],
    [2, 'The three sink into the paper and a staircase builds where they stood, step by step: the top step small and high, each one below wider and lower, nine in all (the third, fourth and fifth stand level, side by side, as one broad landing). They are empty, each with a blank card standing on it.', 'little'],
    [3, 'An arrow lies on the paper along the foot of the stairs: FAST · TINY at the top end, SLOW · HUGE at the bottom. The top step lights.', 'ladder'],
  ],
  onScreen: ['FAST · TINY', 'SLOW · HUGE'],
  composition: 'The stairs descend from upper left to lower right and fill the frame; cards stand toward the upper right of each step.',
  purpose: 'The second reason (price) and the shape of the whole video: one ladder, taken from the top.',
  assumes: ['Fast memory must be tiny'], establishes: ['Fast memory costs six transistors a bit', 'Memory is a ladder: each step down is bigger, cheaper, slower'],
  link: 'The top step.',
  keep: ['Nine steps; steps 3–5 level on one landing', 'Each step lower and wider than the one above'],
});

// ───────────────────────────── REGISTERS ─────────────────────────────
S('registers-where', 'Inside the core', 'Registers', 'registers', {
  camera: ['Into the core', 'Three-quarter, then nearly square-on above the register file', 'Dives from the top step into the core; settles over the row of registers', 'The top step opens into the core'],
  say: ['The top step is inside the processor core itself.', 'Registers: the few numbers the core is working on this instant.', 'To add two numbers, both have to be in registers first, and the answer lands in a third.', 'On most chips a program can name just sixteen of them. About a hundred bytes.'],
  see: [
    [0, 'The core from the opening, now filling the frame: blocks of logic in blue on the charcoal die, fine wiring between them.'],
    [1, 'One block lifts its roof: sixteen long trays side by side, each a row of 64 small cells, some coral (ones), some empty. The coral byte from the road sits in one of the trays.', 'Registers'],
    [2, 'Two trays send their numbers along short wires into an adder beside them; the result comes out and lands in a third tray.', 'add'],
    [3, 'A small count beside the trays: 16.', 'sixteen'],
  ],
  onScreen: ['16'],
  composition: 'The sixteen trays run across the frame like the rows of a table; the adder at their right end.',
  purpose: 'Where registers are and how few there are.',
  assumes: ['The ladder'], establishes: ['Registers are inside the core', 'A program can name about sixteen: roughly a hundred bytes'],
  link: 'How does one of those cells hold its bit?',
  keep: ['Sixteen trays', 'The adder takes two and writes a third'],
});
S('registers-how', 'A loop that holds itself', 'The loop', 'registers', {
  camera: ['One cell of a register, very close; then the ladder', 'Square-on, then three-quarter', 'Holds on the loop; cuts wide to the ladder for the card', 'Pushes into one cell'],
  say: ['Each bit is a few transistors wired in a loop, each half holding the other in place.', 'Flip it to a one, and it locks itself there.', 'Nothing is fetched. The wires feed straight into the core.', 'On our clock: one second. The price: there is almost none of it.'],
  see: [
    [0, 'One cell, enlarged: two small gates facing each other, the output of each wired into the other, like two doors leaning shut against each other. One side glows coral (high); it holds the other side dark (low), and the dark side holds it high. Nothing moves: the state is simply locked.'],
    [1, 'A pulse on the input: the coral jumps to the other side and the two gates brace again, the other way round. It stays.', 'locks'],
    [2, 'Wires lead straight from the loop to the adder. The value is simply there at the end of them: no door to open, no trip to make.'],
    [3, 'The ladder. On its top step a small chip settles and its card turns over: REGISTERS · 1 SECOND · 100 BYTES.', 'clock'],
  ],
  onScreen: ['REGISTERS · 1 SECOND · 100 BYTES'],
  composition: 'The loop fills the frame for the first three lines. On the ladder, the top step and its card are lit; the nine below wait, dim.',
  purpose: 'How a register holds a bit, its time and its price: the first card.',
  assumes: ['Registers are inside the core'], establishes: ['A register bit is a loop of transistors that holds itself, with no current circling', 'Registers: 1 second, about 100 bytes'],
  link: 'A hundred bytes is nothing. What holds the rest?',
  keep: ['The card reads 1 SECOND and 100 BYTES'],
});

// ───────────────────────────── CACHE ─────────────────────────────
S('cache-idea', 'What you just used', 'The bet', 'cache', {
  camera: ['The core and the small memory beside it', 'Three-quarter from above', 'A slow drift from the core to the stash beside it', 'Returns to the core from the ladder'],
  say: ["A hundred bytes can't hold a program. So beside each core sits a private stash of whatever it used most recently. The cache.", "The bet is simple: what you just used, you'll need again.", 'And it pays off, because programs repeat themselves: a loop runs the same few instructions a million times over.'],
  see: [
    [0, 'The core at work: bytes it asks for arrive from far off the edge of the frame, slowly, along a long trace. Each one, as it arrives, leaves a copy in a small tray set right against the core.', 'stash'],
    [1, 'The core asks for the same byte again. This time it comes from the tray, at once; the long trace stays empty.'],
    [2, 'A short loop of instructions, eight small tiles in a ring, turns beside the core. Every lap is served from the tray; a counter runs up to 1,000,000.', 'loop'],
  ],
  onScreen: ['1,000,000'],
  composition: 'The core left of centre, the tray tight against its right side, the long trace leaving to the far right edge.',
  purpose: 'The idea of a cache: keep what was just used close by.',
  assumes: ['Registers are tiny'], establishes: ['A cache keeps recently used data beside the core', 'It works because data is reused'],
  link: 'There is more than one of them.',
  keep: ['The second fetch comes from the tray, not the trace'],
});
S('cache-levels', 'Three sizes', 'L1 · L2 · L3', 'cache', {
  hero: true,
  camera: ['The whole processor die, lid off', 'Three-quarter from above', 'Rises from one core to the whole die; a small move toward each level as it is named', 'Pulls up from the core'],
  say: ['It comes in three sizes.', 'L1, inside the core: three seconds away.', 'L2, beside it: twelve seconds.', 'L3, shared by every core: about a minute.', 'Each one bigger than the last, and each one further away.'],
  see: [
    [0, 'The whole die on its package: gold pads round the package edge, four cores in blue, each with a coral L1 set into it and a paler L2 strip beside it, and one large pale L3 sheet along the side, its surface a fine grid.'],
    [1, 'The L1 blocks light: tag L1 · 3 SECONDS · 48 KB.', 'L1'],
    [2, 'The L2 strips light: tag L2 · 12 SECONDS · 2 MB.', 'L2'],
    [3, 'The L3 sheet lights: tag L3 · 1 MINUTE · 32 MB.', 'L3'],
    [4, 'All three lit together, their tags standing in a row from the core outward: small and near, large and far.'],
  ],
  onScreen: ['L1 · 3 SECONDS · 48 KB', 'L2 · 12 SECONDS · 2 MB', 'L3 · 1 MINUTE · 32 MB', 'CORE'],
  composition: 'The die square in the frame; one tag per level, placed in the empty paper round the package, never over the die.',
  purpose: 'The three cache levels, where each sits, and their times.',
  assumes: ['What a cache is'], establishes: ['L1 is in the core (3 s), L2 beside it (12 s), L3 shared (1 min)', 'Each level is bigger and slower'],
  link: 'What are they made of?',
  keep: ['Four cores', 'L1 inside each core, L2 beside each, one L3 shared', '3 seconds, 12 seconds, 1 minute'],
});
S('cache-sram', 'Six transistors a bit', 'SRAM', 'cache', {
  camera: ['Into the L3 sheet, then back to the die', 'Close and square-on, then three-quarter', 'Pushes into the grid until single cells read; pulls back to the whole die', 'Pushes into the L3'],
  say: ['All three are built like registers: six transistors for every bit, locked in a loop.', 'That makes them fast, and bulky. On a modern processor, cache covers about half the chip, and still holds only megabytes.'],
  see: [
    [0, 'The fine grid of the L3 resolves into rows of identical cells, each one six tiny transistors: the two braced gates of the register loop, coral locked on one side, repeated without end.'],
    [1, 'Back out to the die. Everything that is cache tints coral: the L1s, the L2s and the whole L3. About half the die is coral.', 'half'],
  ],
  onScreen: ['6 TRANSISTORS · 1 BIT'],
  composition: 'Close: a field of cells, one in the middle held large. Wide: the die as in the scene before, tinted.',
  purpose: 'Cache is register-style memory: fast because it holds itself, bulky for the same reason.',
  assumes: ['The register loop', 'The three levels'], establishes: ['Cache spends six transistors a bit', 'Cache covers about half the chip and holds megabytes'],
  link: 'And when what the core wants is not in any of them?',
  keep: ['Six transistors in each cell', 'About half the die tinted'],
});
S('cache-miss', 'A miss', 'The miss', 'cache', {
  camera: ['The die, then out along the trace to the RAM', 'Three-quarter from above', 'Follows the request outward across the die and off the chip; ends wide on the ladder', 'Stays on the die'],
  say: ["When the number is in the cache, that's a hit.", "When it isn't, a miss, the core has to go all the way out to RAM. Stop everything, and wait six minutes.", 'So when it goes, it never brings back just one number. It brings the whole row around it, sixty-four bytes, and guesses what you will ask for next, before you ask.', 'Fast programs are mostly programs that miss less.'],
  see: [
    [0, 'A core asks for a byte: it is in its L1. A short coral hop, a quick green tick on the L1, and the core carries on.'],
    [1, 'The next request finds nothing: L1, L2 and L3 each flash empty in turn. The request leaves the die along a dotted coral path, out over the package and away down a trace toward the RAM sticks. The clock tag runs up to 6 MINUTES; the core sits idle, its strip all pale.', 'miss'],
    [2, 'The answer comes back up the trace not as one cube but as a tray of 64 coral cubes, a cache line, set down in the L1 together. The core reads along the tray, one after the next, each one already there.', 'row'],
    [2, 'Ahead of it, the next tray is already on its way in, before it is asked for.', 'guesses'],
    [3, 'The ladder: the second step takes its part, a die with its three levels, and its card turns over: CACHE · 3 SECONDS – 1 MINUTE · MEGABYTES.', 'Fast'],
  ],
  onScreen: ['6 MINUTES', '64 BYTES', 'CACHE · 3 SECONDS – 1 MINUTE · MEGABYTES'],
  composition: 'The dotted path leads the eye from the core at the left to the frame edge at the right. On the ladder, two steps are lit.',
  purpose: 'What a miss costs, and the cache card.',
  assumes: ['The three levels', 'RAM is 6 minutes away'], establishes: ['A miss sends the core to RAM: a six-minute wait', 'A miss brings back a 64-byte line and the next is fetched ahead', 'Speed is largely about missing less'],
  link: 'Follow the request out to where it was going.',
  keep: ['L1, L2, L3 tried in that order', 'The clock reads 6 MINUTES on the miss'],
});

// ───────────────────────────── RAM ─────────────────────────────
S('ram-where', 'Where programs live', 'RAM', 'ram', {
  camera: ['The RAM sticks on the motherboard', 'Three-quarter from above, low', 'Arrives along the trace; settles on the two sticks', 'Follows the trace from the processor'],
  say: ['RAM: the sticks on the motherboard. Every program you have open is living in here.', "That's what loading is: copying a program up from the drive into RAM, where the processor can reach it.", 'It holds gigabytes, not megabytes, because each bit is built far more cheaply.'],
  see: [
    [0, 'Two memory sticks standing in their slots, in real detail: blue boards, eight black chips on each with fine markings, a row of gold contacts along the foot, the notch, the clips at each end. The request arrives along the trace and goes in.'],
    [0, 'Bands of colour run along the chips, each a program held in memory, with its real logo on its band: a browser, a music player.', 'program'],
    [1, 'A game, shown as a card with its real logo, travels the long way across the board from the SSD, a progress bar filling under it, and settles into the sticks as a third band.', 'loading'],
    [2, 'One chip lifts its lid to show a sheet of cells far finer than the cache grid.', 'gigabytes'],
  ],
  onScreen: [],
  composition: 'The two sticks fill the frame on a diagonal; the processor stays in the far corner, out of focus.',
  purpose: 'What RAM is and what lives in it.',
  assumes: ['A miss goes out to RAM'], establishes: ['RAM holds every open program', 'It holds gigabytes because its bits are cheap'],
  link: 'What does a cheap bit look like?',
  keep: ['Two sticks', 'Programs shown by their real logos'],
});
S('ram-bucket', 'One bucket, one bit', 'The bucket', 'ram', {
  hero: true,
  camera: ['A small block of memory cells, very close', 'Three-quarter from above', 'Pushes in from the chip to a block of twenty cells; holds', 'Pushes through the lifted lid'],
  say: ['One transistor, and one tiny bucket: a capacitor.', "Filled with charge, a few tens of thousands of electrons, it's a one. Empty, it's a zero.", 'A single stick holds more than a hundred billion of them.'],
  see: [
    [0, 'Twenty cells on a dark slab of silicon, five by four. Each is a small blue transistor beside a glass bucket; thin gold lines run one way under the cells, thin blue lines the other.'],
    [1, 'Some buckets fill with coral charge to the brim, others stay empty. Over each, a small white badge shows its bit: 1 over the full ones, 0 over the empty.', 'Filled'],
    [2, 'The view pulls up fast: the twenty become thousands, a sheet, a chip, the stick. A count runs up to 128,000,000,000.', 'hundred'],
  ],
  onScreen: ['1', '0', 'ONE BIT · 1 TRANSISTOR + 1 CAPACITOR', '128,000,000,000'],
  composition: 'The block of cells square in the frame, the badges standing clear above the buckets.',
  purpose: 'How RAM holds a bit: charge in a bucket.',
  assumes: ['RAM bits are cheap'], establishes: ['A RAM bit is one transistor and one capacitor', 'Full is 1, empty is 0', 'A stick holds over a hundred billion'],
  link: 'There is a catch with buckets.',
  keep: ['Full = 1, empty = 0', 'One transistor beside each bucket'],
});
S('ram-leak', 'The buckets leak', 'The leak', 'ram', {
  camera: ['The same block of cells', 'Three-quarter from above', 'Still; a slight drift with the sweep as it crosses', 'Stays'],
  say: ['But the buckets leak. Left alone, a one fades to a zero in a fraction of a second.', 'So, every thirty-two milliseconds, the computer reads every bucket and pours it back in, full.', 'Your memory is rewritten thirty times a second, for as long as the power is on.'],
  see: [
    [0, 'The charge in every full bucket sinks, small coral wisps drifting off the tops. One bucket falls to half and its badge turns from 1 to a coral question mark.'],
    [1, 'A pale blue band sweeps across the block, row by row. Where it passes, each sinking bucket is read and filled back to the brim; the question mark turns back to 1. A small counter: 32 MS.', 'thirty-two'],
    [2, 'The sweep comes round again, and again, a steady pulse: thirty passes in one second on the counter.', 'thirty'],
  ],
  onScreen: ['?', '32 MS', '30× A SECOND'],
  composition: 'As the scene before. The sweep crosses from the back row to the front row.',
  purpose: 'RAM leaks and must be refreshed: the D in DRAM.',
  assumes: ['The bucket'], establishes: ['RAM cells leak in a fraction of a second', 'They are refreshed every 32 ms, about thirty times a second'],
  link: 'So what is its place on the ladder?',
  keep: ['Levels sink before the sweep and are full after it', '32 ms'],
});
S('ram-card', 'Only while it is fed', 'RAM · card', 'ram', {
  camera: ['The ladder', 'Three-quarter from above', 'A small push toward the third step', 'Cuts to the ladder'],
  say: ['On our clock: six minutes.', 'DDR4, DDR5: the number is only the generation. Faster each time; the same leaking buckets.', 'The price: it only remembers while it is fed. Keep that in mind.'],
  see: [
    [0, 'The third step takes its part: the two sticks in their slots. The card turns over: RAM · 6 MINUTES · 32 GB. Under the time, a narrow band of coral lanes, the width of its road: 100 GB/S.'],
    [1, 'Two sticks lie side by side, one marked DDR4, one DDR5. Their lids lift: under both, the same sheet of buckets.', 'DDR4'],
    [2, 'A thin coral power line comes up through the paper and runs into the sticks, and on into the cache and the registers above: the three lit steps all hang on it.', 'fed'],
  ],
  onScreen: ['RAM · 6 MINUTES · 32 GB', '100 GB/S', 'DDR4', 'DDR5'],
  composition: 'Three steps lit; the power line is thin but plainly reaches each of them.',
  purpose: 'The RAM card, and the seed of the midpoint: it needs power to remember.',
  assumes: ['RAM is refreshed constantly'], establishes: ['RAM: 6 minutes, gigabytes', 'It forgets without power'],
  link: 'RAM has two specialised cousins.',
  keep: ['The power line reaches registers, cache and RAM'],
});

// ───────────────────────────── VRAM ─────────────────────────────
S('vram', 'RAM for pictures', 'VRAM', 'vram', {
  camera: ['A graphics card with its cooler off', 'Three-quarter from above', 'Circles a quarter turn round the board, ends close on the chips beside the GPU; cuts to the ladder for the card', 'Cuts in'],
  say: ['A graphics card carries RAM of its own. VRAM.', 'The same leaking buckets, and the same six minutes for any one number.', "What changes is the width. Instead of two sticks across the board, a ring of chips sits millimetres from the graphics chip, moving ten times as much every second: every texture, every frame you're about to see.", "It's why a game asks how much VRAM you have. Run out, and the card reaches back to ordinary RAM, the long way round.", 'Phones and most laptops skip the split: the processor and the graphics share one pool of memory, right on the chip.'],
  see: [
    [0, 'A graphics card on the paper, cooler lifted off beside it: the big GPU chip in the middle of the board, and round it a ring of eight smaller black chips, each marked, with rows of tiny capacitors between.'],
    [1, 'One coral cube leaves a memory chip for the GPU; the clock tag over it reads 6 MINUTES, the same as RAM.', 'six'],
    [2, 'Beside it, the RAM road from the motherboard: a narrow lane, cubes arriving one behind another. Then the graphics card\'s road: the same speed, but a wall of coral cubes arriving side by side, ten times as many each second.', 'width'],
    [2, 'Textures arrive as flat tiles (a brick wall, a face, a sky) and stack inside the small chips; whole frames leave the GPU, one after another, toward the display connector.', 'texture'],
    [3, 'The small chips fill to the brim; the next tile cannot fit and has to come the long way across the motherboard from the RAM sticks, slowly.', 'Run'],
    [4, 'A phone\'s chip package beside the card, lid off: the processor die and its memory chips side by side on one package, one pool, no road between them.', 'Phones'],
    [4, 'The ladder: a fourth step, standing level with RAM beside it, takes the card: VRAM · 6 MINUTES · 16 GB, its lane band ten times wider than RAM\'s: 1 TB/S.', 'pool'],
  ],
  onScreen: ['6 MINUTES', 'VRAM · 6 MINUTES · 16 GB', '1 TB/S'],
  composition: 'The GPU chip dead centre, the eight memory chips evenly round it; the cooler sits off to one side as a prop. The two roads run side by side across the lower third, the narrow one above.',
  purpose: 'VRAM: the same RAM with the same wait, placed beside the GPU on a far wider road.',
  assumes: ['RAM'], establishes: ['VRAM is RAM beside the graphics chip', 'One number still takes 6 minutes; VRAM moves about ten times more each second', 'It holds textures and frames', 'Running out sends the card to ordinary RAM', 'Phones and most laptops share one pool on the package'],
  link: 'One more cousin, and it is the one everyone is fighting over.',
  keep: ['Eight memory chips round one GPU chip', 'The clock stays 6 MINUTES: width changes, not the wait'],
});

// ───────────────────────────── HBM ─────────────────────────────
S('hbm-problem', 'Waiting on memory', 'The AI problem', 'hbm', {
  camera: ['An AI accelerator chip, lid off', 'Three-quarter from above', 'A slow push toward the die while the field of numbers streams past', 'Cuts in'],
  say: ['Then AI broke the pattern.', 'A large model is hundreds of gigabytes of numbers. And to produce a single word, the chip reads through all of them.', "The processor isn't waiting on arithmetic. It's waiting on memory.", 'And ordinary RAM is no help: it sits centimetres away, at the end of a few hundred wires. Too far, and too narrow.'],
  see: [
    [0, 'A large processor die on a pale slab, capacitors in rows round the edge of its package. Beside it, off the package, a wide field of tiny blue tiles stretching away: the model, every tile a number.'],
    [1, 'The whole field streams toward the die in one long ribbon and through it. When the last tile has passed, one word appears in a white tag, a letter at a time. The ribbon starts again for the next word.', 'single'],
    [2, 'The strip under the die from the opening: a coral sliver of working, a long pale stretch of waiting.', 'waiting'],
    [3, 'The RAM sticks, far across the motherboard from the chip, joined to it by one thin bundle of traces. The ribbon of tiles squeezes into the bundle and slows to a trickle.', 'ordinary'],
  ],
  onScreen: ['WORKING', 'WAITING'],
  composition: 'The die at the right, the field of tiles filling the left two thirds; the word tag above the die.',
  purpose: 'Why AI is limited by memory speed, not arithmetic.',
  assumes: ['The working / waiting strip'], establishes: ['A model is hundreds of gigabytes of numbers', 'Each word reads all of them', 'AI chips wait on memory'],
  link: 'So the memory had to change shape.',
  keep: ['The whole field passes for one word'],
});
S('hbm-stack', 'Memory went up', 'HBM', 'hbm', {
  hero: true,
  camera: ['The package: the die with six towers of memory beside it', 'Three-quarter from above', 'Rises with the lifted tower as it comes apart; settles on the whole package', 'The field of tiles folds up into the towers'],
  say: ['So memory went up.', 'High-bandwidth memory: eight or more RAM chips, ground thinner than paper and stacked, with thousands of wires drilled straight down through the silicon.', { pause: 'The lifted tower hangs apart, the gold wires running through it.', seconds: 1.2 }, 'The towers stand right against the processor, on one shared slab.'],
  see: [
    [0, 'The field of tiles folds up into six low towers, three along each side of the die, all standing on the same pale silicon slab; a metal stiffener frames the package, rows of tiny capacitors inside it.'],
    [1, 'One tower lifts apart: a dark base chip and eight thin blue chips above it, with gaps between. Columns of fine gold wire run straight down through every chip, top to bottom; rows of tiny silver bumps under the lowest.', 'eight'],
    [3, 'The tower closes again. Fine blue wiring printed on the slab joins every tower to the edge of the die beside it: a few millimetres.', 'towers'],
  ],
  onScreen: ['HBM · 8 MEMORY CHIPS, STACKED', 'THROUGH-SILICON WIRES'],
  composition: 'The die in the middle, three towers each side. The lifted tower is the one nearest the camera at the left, so nothing hides it.',
  purpose: 'What HBM is: RAM stacked and wired vertically, beside the processor.',
  assumes: ['AI chips wait on memory', 'RAM cells'], establishes: ['HBM is eight or more RAM chips stacked', 'Wires run straight down through the silicon', 'It sits millimetres from the processor'],
  link: 'What does that buy?',
  keep: ['Six towers', 'Eight memory chips over one base chip', 'Gold wires run through every chip'],
});
S('hbm-card', 'The scarcest memory', 'HBM · card', 'hbm', {
  camera: ['The package, then the ladder', 'Three-quarter from above', 'Holds on the package as the data pours in; cuts to the ladder', 'Stays'],
  say: ['One number still takes six minutes.', 'But six towers, each a thousand wires wide, move terabytes every second.', "It's the most expensive memory there is, and the scarcest. How much of it exists decides how many AI chips get built."],
  see: [
    [0, 'One coral cube from one tower to the die: the clock tag over it reads 6 MINUTES, no faster than RAM.'],
    [1, 'Then all six towers at once: six broad walls of coral cubes side by side, pouring into the die. The word tag over the die now fills quickly, word after word. The strip under the die turns mostly coral.', 'six'],
    [2, 'The ladder: a fifth step, level with RAM and VRAM, takes the package as its part. The card: HBM · 6 MINUTES · 192 GB, its lane band the widest on the ladder, fifty times RAM\'s: 5 TB/S.', 'scarcest'],
  ],
  onScreen: ['6 MINUTES', 'HBM · 6 MINUTES · 192 GB', '5 TB/S'],
  composition: 'On the ladder, RAM, VRAM and HBM stand side by side on one broad level: three kinds of the same memory, the same 6 MINUTES on all three cards, their lane bands narrow, wide, widest.',
  purpose: 'What HBM gives and costs: the HBM card.',
  assumes: ['The towers'], establishes: ['One number from HBM still takes 6 minutes', 'HBM moves terabytes a second', 'It is the most expensive and scarcest memory', 'RAM, VRAM and HBM are one level of the ladder'],
  link: 'Five kinds of memory, all with the same weakness.',
  keep: ['RAM, VRAM and HBM on one level', 'All three cards read 6 MINUTES; only the lane bands differ'],
});

// ───────────────────────────── PULL THE PLUG ─────────────────────────────
S('power-cut', 'Pull the plug', 'Power off', 'power', {
  hero: true,
  camera: ['The ladder, its upper half lit', 'Three-quarter from above', 'Still, wide; a slow push toward the dark lower half on the question', 'Stays on the ladder'],
  say: ['Now pull the plug.', { pause: 'The power line goes dark.', seconds: 1.2 }, 'Registers: gone. Cache: gone. Every bucket in RAM drains in under a second.', 'Everything so far forgets. So how does a computer ever wake up again?'],
  see: [
    [0, 'The ladder with its five lit steps, the thin coral power line feeding each of them.'],
    [1, 'The line goes dark from the wall inward.'],
    [2, 'The registers go grey, their coral cells gone; then the cache; then, in a small inset on the RAM step, the buckets drain to nothing and every badge reads 0. VRAM and HBM grey with them.', 'Registers'],
    [3, 'The upper half of the ladder stands colourless. Below it, the five empty steps wait; on the nearest of them something small glows faintly.', 'wake'],
  ],
  onScreen: ['0'],
  composition: 'Wide on the whole ladder: grey above, the one faint glow below drawing the eye.',
  purpose: 'The midpoint: everything so far is volatile. Opens the second half.',
  assumes: ['RAM only remembers while fed', 'The five cards so far'], establishes: ['Registers, cache, RAM, VRAM and HBM forget without power'],
  link: 'With memory that cannot forget.',
  keep: ['All five upper steps go grey', 'The buckets read 0'],
});

// ───────────────────────────── ROM AND FIRMWARE ─────────────────────────────
S('rom', 'Wired in at the factory', 'ROM', 'firmware', {
  camera: ['An old ROM chip on a board, then inside it', 'Three-quarter, then square-on above the grid', 'Pushes through the top of the chip to its grid; holds', 'Pushes into the glow on the sixth step'],
  say: ["With memory that can't forget.", 'The first kind was ROM, read-only memory: ones and zeros wired in at the factory, impossible to change.', 'It held the first instructions the machine would ever run: check the hardware, find the disk, load the system.'],
  see: [
    [0, 'The glow is a long old chip with two rows of legs, soldered to a tan board. No power line runs to it; it is lit all the same.'],
    [1, 'Inside: a grid of crossing wires. At some crossings a small link joins the two wires (a one, coral); at others there is none (a zero). The pattern is fixed: nothing in it can move.', 'ROM'],
    [2, 'Rows of the grid are read off one at a time, and three small marks light beside the chip in turn: a board, a disk, a window.', 'check'],
  ],
  onScreen: ['1', '0'],
  composition: 'The grid square to the camera, links clearly present or absent at each crossing.',
  purpose: 'The first memory that survives power: ROM, fixed at the factory, holding the start-up instructions.',
  assumes: ['Everything above forgets'], establishes: ['ROM is fixed when it is made', 'It holds the first instructions a computer runs'],
  link: 'That chip is still on every board. It has only changed what it is made of.',
  keep: ['A link at a crossing = 1, none = 0', 'Three steps: hardware, disk, system'],
});
S('eprom', 'A window in the lid', 'Erasable', 'firmware', {
  camera: ['The ROM chip, now with a small round window in its lid', 'Three-quarter from above, close', 'A slow push to the window', 'The old chip gains a window'],
  say: ['Then came chips you could wipe and write again.', 'First with ultraviolet light, shone through a tiny window in the lid.', 'Then with electricity alone.'],
  see: [
    [0, 'The same long chip, now with a small round quartz window in the middle of its lid. Through it the tiny silicon die and its gold wires can be seen.'],
    [1, 'A violet lamp comes over the window. Inside, the coral ones fade out of the grid until it is blank; the lamp leaves and a new pattern is written in.', 'ultraviolet'],
    [2, 'The window closes over. A small spark at one leg wipes the grid, another writes it again: no lamp.', 'electricity'],
  ],
  onScreen: [],
  composition: 'The window is the centre of the frame, the die small and exact inside it.',
  purpose: 'How fixed ROM became rewritable: the step that leads to flash.',
  assumes: ['ROM'], establishes: ['ROM became erasable: first with ultraviolet light, then electrically'],
  link: 'That last kind has a name you know.',
  keep: ['The die is visible through the window'],
});
S('firmware', 'The first memory awake', 'Firmware', 'firmware', {
  camera: ['A modern motherboard, dark, one small chip lit', 'Three-quarter from above', 'Close on the small chip; pulls back as the board wakes; cuts to the ladder', 'The old chip shrinks into the small one'],
  say: ["Today that chip is a tiny piece of flash beside the processor, so it can be rewritten. That's all a firmware update is.", 'The job is the same. It is the only memory awake when you press the power button.', "On our clock, reading it takes about three hours. It's slow, and it doesn't matter. It only runs to wake the rest."],
  see: [
    [0, 'The old chip shrinks to a tiny black chip with eight legs beside the processor on the motherboard from before. A new pattern is written into it, row by row, and it settles.'],
    [1, 'The board is dark. The power button at its edge is pressed: the press shows on the button itself, a coral ring spreading from it. The small chip lights first, alone; then, from it, the processor, the RAM sticks and the SSD light one after another.', 'awake'],
    [2, 'The clock tag over the small chip turns to 3 HOURS. Then the ladder, its upper half lit again. The sixth step takes the small chip: FIRMWARE · 3 HOURS · 32 MB.', 'clock'],
  ],
  onScreen: ['3 HOURS', 'FIRMWARE · 3 HOURS · 32 MB'],
  composition: 'The small chip is tiny on the board: the camera starts close enough that it fills a fifth of the frame.',
  purpose: 'ROM today: a small flash chip holding the firmware, the first thing to run.',
  assumes: ['ROM'], establishes: ['Firmware lives on a small rewritable flash chip', 'It is the first memory used at power-on', 'Firmware: about 3 hours on the clock'],
  link: 'Flash. That is the invention the whole lower ladder stands on.',
  keep: ['The small chip lights before anything else', 'No finger on the power button'],
});

// ───────────────────────────── FLASH AND SSDs ─────────────────────────────
S('flash-cell', 'An island for electrons', 'The trap', 'flash', {
  hero: true,
  camera: ['One flash cell cut in half', 'Square-on to the cut face', 'A slow push; holds while the electrons cross and stay', 'Pushes into the small chip'],
  say: ['Flash is how memory learned to remember without power.', 'Take a transistor and bury a tiny island inside it, walled in by insulator.', "Force electrons onto the island with a jolt of about twenty volts, and they're trapped. No leak. No refresh. They'll stay for ten years."],
  see: [
    [0, 'One transistor cut in half like a model in a museum: a gate across the top, a channel through the silicon below, a contact at each end.'],
    [1, 'Between the gate and the channel, inside a clear glassy wall, a small island lights up: it touches nothing.', 'island'],
    [2, 'A spark at the gate: 20 V. Coral electrons are driven up through the wall and onto the island. The spark goes; they stay, crowded on the island. A small calendar beside the cell turns over year after year to 10 YEARS, and they have not moved.', 'jolt'],
  ],
  onScreen: ['20 V', '10 YEARS'],
  composition: 'The cut face fills the frame: gate above, island in the middle, channel below, like a labelled cross-section.',
  purpose: 'How flash holds a bit without power: electrons trapped on an insulated island.',
  assumes: ['Firmware is flash', 'A transistor'], establishes: ['A flash cell traps electrons on an insulated island', 'It needs no power or refresh', 'The charge stays for about ten years'],
  link: 'And one island can hold more than one bit.',
  keep: ['The island touches nothing', 'The electrons stay after the spark has gone'],
});
S('flash-levels', 'Three bits in one cell, 200 layers high', 'Levels and layers', 'flash', {
  camera: ['The same cell, then a tower of them', 'Square-on, then three-quarter from below the top of the tower', 'Holds on the gauge; pulls back and rises as the layers stack', 'Stays on the cell'],
  say: ["And a cell doesn't have to hold just one bit. Measure how much charge is trapped, eight different levels, and one cell stores three.", 'Then stack the cells, more than two hundred layers tall.'],
  see: [
    [0, 'A gauge stands beside the island with eight marks, from empty to full, each marked with three bits: 000 at the bottom, 111 at the top. The island fills to the sixth mark: 101.', 'eight'],
    [1, 'The cell shrinks and repeats: a row, a sheet, then sheets stacked one on another, pierced by fine vertical channels, rising into a tower like a block of flats. A count climbs with it past 200.', 'stack'],
  ],
  onScreen: ['000', '111', '101', '200+ LAYERS'],
  composition: 'The gauge right beside the island, the same height as the cell. The tower is seen from low enough to feel tall.',
  purpose: 'Why flash is dense: several bits a cell, and cells stacked in hundreds of layers.',
  assumes: ['The trapped charge'], establishes: ['Eight charge levels store three bits in one cell', 'Cells are stacked over 200 layers high'],
  link: 'It is not free.',
  keep: ['Eight levels', 'Three bits beside each level'],
});
S('flash-wear', 'Every write wears the wall', 'Wear', 'flash', {
  camera: ['The cell wall, close; then a sheet of cells', 'Square-on, then three-quarter from above', 'Close on the wall; pulls back to the sheet', 'Returns to the cell'],
  say: ['The price: every write wears the wall a little. After a few thousand rewrites, a cell stops holding.', 'So a drive quietly spreads its writes around, wearing every cell evenly.'],
  see: [
    [0, 'The spark again and again. With each one, a faint flaw appears in the glassy wall. A counter runs up: 3,000. Then one electron slips back out through a flaw, and another.', 'wears'],
    [1, 'A sheet of cells from above, each with a small wear bar. A few bars are much higher than the rest; then new writes land only on the freshest cells, and the bars level out across the sheet.', 'spreads'],
  ],
  onScreen: ['3,000'],
  composition: 'Close: the wall is the picture. Wide: a regular sheet of cells, the wear bars reading like a small bar chart.',
  purpose: 'The price of flash: cells wear out, so drives level the wear.',
  assumes: ['Writing forces electrons through the wall'], establishes: ['A cell survives a few thousand rewrites', 'Drives spread writes evenly'],
  link: 'Put billions of them on a board.',
  keep: ['The wall is damaged by writing, not by holding'],
});
S('ssd-card', 'No moving parts', 'SSD · card', 'flash', {
  camera: ['An SSD, then the ladder', 'Three-quarter from above', 'A slow turn over the drive; cuts to the ladder', 'The sheet of cells folds into the chips of a drive'],
  say: ['An SSD is a slab of these, with no moving parts. So is a memory card, a thumb drive, and the storage in your phone.', 'On our clock: four days.', 'Which sounds terrible, until you see what it replaced.'],
  see: [
    [0, 'An M.2 drive in real detail: a narrow black board, a controller chip, two long flash chips with fine markings, a row of small capacitors, the gold edge connector with its notch, the half-moon for its screw.'],
    [0, 'Beside it, for a moment, a memory card, a thumb drive and the storage chip from a phone, each opened to show the same black flash chip inside.', 'memory'],
    [1, 'The ladder: the seventh step takes the drive. SSD · 4 DAYS · 2 TB.', 'clock'],
    [2, 'On the step below, something large and round begins to turn in the half-dark.', 'replaced'],
  ],
  onScreen: ['SSD · 4 DAYS · 2 TB'],
  composition: 'The drive lies on a diagonal across the frame. On the ladder, seven steps lit; the eighth just stirring.',
  purpose: 'The SSD card, and the hand-over to the hard disk.',
  assumes: ['Flash cells'], establishes: ['An SSD is flash with no moving parts', 'SSD: 4 days, terabytes'],
  link: 'What it replaced.',
  keep: ['The card reads 4 DAYS'],
});

// ───────────────────────────── HARD DISKS ─────────────────────────────
S('hdd-machine', 'A machine that remembers', 'The hard disk', 'hdd', {
  hero: true,
  camera: ['A hard disk with its lid off', 'Three-quarter from above', 'A slow quarter turn round the drive; ends near the head', 'Pushes into the turning shape on the eighth step'],
  say: ['The hard disk.', 'A mirror-smooth platter spinning seven thousand two hundred times a minute, its edge moving faster than a hundred kilometres an hour, and a head flying a few nanometres above it.', 'At that scale, it is a jumbo jet flying a millimetre above the ground.'],
  see: [
    [0, 'The drive in full: a cast case with a raised rim and screw holes, the lid lying beside it. Inside, a mirror platter under its clamp ring and six screws, an arm with lightening holes reaching over it, a coral coil behind the pivot between two steel magnets, a ramp at the platter edge, a gold ribbon cable.'],
    [1, 'The platter spins up to a blur, light sliding across its mirror. A small gauge reads 7,200 RPM, then 120 KM/H at its edge.', 'spinning'],
    [1, 'Very close on the tip of the arm: the head rides just over the surface, the gap marked 5 NM.', 'head'],
    [2, 'A small inset beside the head: a jumbo jet drawn to the scale of the gap, skimming a runway with only a sliver of light under it.', 'jumbo'],
  ],
  onScreen: ['7,200 RPM', '120 KM/H', '5 NM'],
  composition: 'The platter is the largest thing in the frame; the arm crosses it from the lower right.',
  purpose: 'What a hard disk is: a precise machine.',
  assumes: ['The SSD replaced something'], establishes: ['A hard disk is a platter spinning 7,200 times a minute', 'A head flies nanometres above it'],
  link: 'Where is the bit?',
  keep: ['One platter, one arm', 'The head does not touch the platter'],
});
S('hdd-bits', 'A patch of magnetism', 'Magnetic bits', 'hdd', {
  camera: ['The track under the head, through a lens', 'Three-quarter from above; the lens square-on', 'Holds; follows the arm as it swings', 'Stays close on the head'],
  say: ['Each bit is a patch of magnetism, pointing one way or the other.', 'To read one, the arm swings to the right track, then waits for the platter to bring it round.'],
  see: [
    [0, 'A round lens opens over the track under the head: rows of small patches, blue ones pointing one way with a white arrow, coral ones the other. Blue is a one, coral a zero.'],
    [1, 'The arm swings across the platter to another track, its coil pulling it. Then it holds still, and the wanted patch, ringed, comes round with the platter until it passes under the head.', 'swings'],
  ],
  onScreen: ['ONE BIT · A PATCH OF MAGNETISM'],
  composition: 'The lens in the upper right, joined to the head by two fine lines; the drive fills the rest.',
  purpose: 'How a hard disk holds and finds a bit, and where its wait comes from.',
  assumes: ['The platter and the head'], establishes: ['A bit is a patch of magnetism pointing one of two ways', 'Reading means swinging the arm, then waiting for the platter'],
  link: 'That wait has a number.',
  keep: ['Two directions of magnetism', 'First the arm moves, then the platter brings the bit'],
});
S('hdd-card', 'The year', 'HDD · card', 'hdd', {
  camera: ['Shelves of drives, then the ladder', 'Three-quarter from above', 'Pulls back from one drive to a wall of them; cuts to the ladder', 'Pulls back from the drive'],
  say: ['That wait is the year.', 'But nothing is cheaper for what it holds: about a fifth the price of an SSD. Most of the photos and video on the internet still sit on these.'],
  see: [
    [0, 'The clock tag over the drive: 1 YEAR.'],
    [1, 'Pull back: the drive is one of dozens in a tray, the tray one of many in a tall rack, the rack one of a row. Small flat pictures and film frames drift into the drives.', 'cheaper'],
    [1, 'The ladder: the eighth step. HARD DISK · 1 YEAR · 20 TB.', 'internet'],
  ],
  onScreen: ['1 YEAR', 'HARD DISK · 1 YEAR · 20 TB'],
  composition: 'The rack row recedes to the upper right; the pictures drift in from the left.',
  purpose: 'The hard disk card: slow, but the cheapest thing that spins.',
  assumes: ['Seek and spin'], establishes: ['Hard disk: 1 year, tens of terabytes', 'It is the cheapest for what it holds, so the cloud still uses it'],
  link: 'There is one step lower.',
  keep: ['The card reads 1 YEAR'],
});

// ───────────────────────────── TAPE ─────────────────────────────
S('tape', 'A kilometre in your hand', 'Tape', 'tape', {
  hero: true,
  camera: ['A tape cartridge, then a tape library aisle', 'Three-quarter from above', 'Close on the cartridge as it opens; follows the tape through the drive; pulls back down the aisle; cuts to the ladder', 'Cuts in'],
  say: ['And below the hard disk, one more step. Tape.', 'Over a kilometre of it in a cartridge the size of your hand: thirty terabytes, good for thirty years on a shelf, using no power at all.', 'The catch: to reach a file, the tape has to wind to it. On our clock, six thousand years.', "It's where the world keeps what it can't lose, and almost never reads."],
  see: [
    [0, 'A square grey cartridge on the paper, LTO-10 on its label. Its shell lifts off: one reel, wound tight with dark tape.'],
    [1, 'The tape is drawn out through a drive, across a small head, onto a second reel; along it run fine stripes of blue and coral patches, the hard disk\'s magnetic bits again. A counter runs the length past 1 KM. A small calendar: 30 YEARS.', 'kilometre'],
    [2, 'The reels spin and spin, the wanted patch, ringed, still far down the tape. The clock tag: 6,000 YEARS.', 'wind'],
    [3, 'An aisle of shelves holding thousands of cartridges, a robot arm travelling along it. Then the ladder: the ninth and lowest step. TAPE · 6,000 YEARS · 30 TB.', 'world'],
  ],
  onScreen: ['1 KM', '30 YEARS', '6,000 YEARS', 'TAPE · 6,000 YEARS · 30 TB'],
  composition: 'The cartridge large and central at first; the aisle recedes in one clean perspective line.',
  purpose: 'Tape: the bottom of the ladder, cheapest and slowest, for archives.',
  assumes: ['Magnetic bits'], establishes: ['A cartridge holds 30 TB on over a kilometre of tape for 30 years without power', 'Reaching a file means winding: 6,000 years on the clock', 'Archives live on tape'],
  link: 'Nine kinds of memory. A program sees none of them.',
  keep: ['The same magnetic patches as the hard disk', 'The card reads 6,000 YEARS'],
});

// ───────────────────────────── VIRTUAL MEMORY ─────────────────────────────
S('virtual', 'The one that is not there', 'Virtual memory', 'virtual', {
  camera: ['Three program cards in front of the ladder', 'Three-quarter from above', 'Square on the three grids; then orbits round to their side, revealing them hollow, and settles with the glass lens in front of the RAM and SSD steps', 'Cuts to the ladder, whole and lit'],
  say: ['Nine kinds of memory. And a program sees none of them.', 'The operating system hands every program one simple, endless-looking memory, and quietly moves the real data up and down the ladder behind it.', "That's the tenth kind. Virtual memory: the one that isn't really there."],
  see: [
    [0, 'The whole ladder, nine cards standing. In front of it, three programs, each a card with its real logo (Chrome, Blender, VS Code), facing away from the ladder.'],
    [1, 'Each card has its own neat, unbroken grid of page tiles, numbered from 0, as if it owned all the memory there is. The camera orbits to the side: each grid is a hollow frame. Thin leader lines run from its tiles to where they really are, most to the RAM step, a few down to the SSD step; tiles hop between the two steps without the grids changing at all.', 'endless'],
    [2, 'The empty glass pane from the opening stands up in front of the ladder, over the RAM and SSD steps, as a translucent lens card: through it the two steps read as one giant step. VIRTUAL MEMORY · 6 MINUTES ↔ 4 DAYS.', 'tenth'],
  ],
  onScreen: ['0', 'VIRTUAL MEMORY · 6 MINUTES ↔ 4 DAYS'],
  composition: 'The three grids across the lower third; the ladder behind them; the leader lines fan up from one to the other. The lens card covers the RAM and SSD steps only, never takes a step of its own.',
  purpose: 'The tenth kind: the single simple memory a program is shown, mapped onto the real ladder.',
  assumes: ['The nine cards'], establishes: ['Each program sees one simple memory of its own', 'The operating system maps it onto RAM and the SSD and moves pages between them', 'Virtual memory has no step: it is a lens over RAM and the SSD'],
  link: 'Usually you never notice it.',
  keep: ['The grids stay unbroken while the pages move', 'The tenth card is glass, over RAM and SSD, on no step'],
});
S('swap', 'Six minutes becomes four days', 'The freeze', 'virtual', {
  camera: ['The RAM and SSD steps of the ladder', 'Three-quarter from above', 'Close on the two steps; a small push on the clock tag as it turns', 'Stays'],
  say: ['Usually you never notice.', 'Until RAM fills up, and pieces of your programs get pushed down to the SSD. Six minutes becomes four days.', 'That is the moment your computer freezes.', 'Close a few programs, and it is six minutes again.'],
  see: [
    [0, 'The RAM step, comfortably half full of page tiles, pages hopping in and out easily.'],
    [1, 'One more heavy program opens, a card with its logo, pouring tiles onto the RAM step until it overflows. A shower of the oldest tiles falls off its edge, down onto the SSD step, through the glass lens. A program asks for one of them: the clock tag over the request flaps hard through the hours and turns from 6 MINUTES to 4 DAYS.', 'fills'],
    [2, 'The core, far up the ladder: its strip goes solid pale, all waiting. Every program card greys and stops.', 'freezes'],
    [3, 'Three program cards close and their tiles vanish from the RAM step. The pushed-down tiles hop back up, the clock tag turns back to 6 MINUTES, and every card regains its colour.', 'Close'],
  ],
  onScreen: ['6 MINUTES', '4 DAYS', 'WAITING'],
  composition: 'The RAM step above and left, the SSD step below and right, the falling tiles between them.',
  purpose: 'The clock pays off on something every viewer has felt: a full RAM and a frozen computer.',
  assumes: ['Virtual memory', 'RAM is 6 minutes, SSD is 4 days'], establishes: ['When RAM is full, pages move to the SSD', 'Each one then costs 4 days instead of 6 minutes: the freeze'],
  link: 'So that is all of them.',
  keep: ['The tag turns from 6 MINUTES to 4 DAYS'],
});

// ───────────────────────────── THE WHOLE LADDER ─────────────────────────────
S('the-whole-ladder', 'Every memory in a computer', 'The whole ladder', 'close', {
  hero: true,
  camera: ['The whole ladder, every card standing', 'Three-quarter from above', 'A slow rise from the lowest step to the top, with the byte; ends wide', 'Pulls back'],
  say: ['So that is every memory in a computer.', 'A loop of transistors. A leaking bucket. A trapped electron. A patch of magnetism.', 'Each one faster and smaller than the one below it, or slower and vaster than the one above.', 'None of them is the best. Together, they build a machine that almost never has to wait.', { pause: 'The byte reaches the register; the clock ticks once.', seconds: 1 }, 'Almost.'],
  see: [
    [0, 'The whole ladder in full colour, nine cards on their steps with their hardware, the glass lens card over RAM and SSD.'],
    [1, 'Four small insets light in turn beside their steps: the loop, the bucket, the island, the magnetic patch.', 'loop'],
    [2, 'The coral byte from the opening starts on the lowest step and climbs: tape, hard disk, SSD, RAM, cache. At each step the clock tag over it shows that step\'s time, shrinking from 6,000 YEARS toward seconds.', 'faster'],
    [3, 'It lands in a register on the top step. The clock: 1 SECOND. The core beside it pulses once.', 'Together'],
    [5, 'The clock ticks once more. Hold on the ladder.'],
  ],
  onScreen: ['1 SECOND'],
  composition: 'The ladder as in "the-ladder", now full. The byte and its clock tag are the only things moving.',
  purpose: 'The close: all ten kinds in one picture, the four ways of holding a bit, and the opening clock again.',
  assumes: ['All nine cards and the lens'], establishes: ['Every kind of memory is a different trade of speed for size', 'Together they hide most of the wait'],
  link: 'Ends the video on the clock it began with.',
  keep: ['Nine cards and the glass lens', 'The byte climbs from the lowest step to the top', 'The last reading is 1 SECOND'],
});

// ───────────────────────────── the board ─────────────────────────────
const words = s => s.trim().split(/\s+/).length;
const first = s => s.trim().split(/\s+/)[0].replace(/^[^\w]+|[^\w]+$/g, '');
let t = 0, total = 0;
const built = scenes.map((s, i) => {
  const n = String(i + 1).padStart(2, '0'), parts = [], startOf = [], durOf = [];
  let at = 0;
  s.say.forEach((p, j) => {
    const id = `p${n}${String(j + 1).padStart(2, '0')}`;
    startOf.push(at);
    if (typeof p === 'string') { const d = words(p) / WPS; durOf.push(d); parts.push({ id, say: p }); total += words(p); at += d + GAP; }
    else { durOf.push(p.seconds); parts.push({ id, pause: p.pause, seconds: p.seconds }); at += p.seconds + GAP; }
  });
  const length = at - GAP + TAIL;
  const beats = s.see.map(([j, text, word]) => {
    const p = s.say[j]; let when = startOf[j], on = typeof p === 'string' ? first(p) : null;
    if (word && typeof p === 'string') { const ws = p.split(/\s+/), k = ws.findIndex(w => w.toLowerCase().includes(word.toLowerCase())); if (k < 0) throw new Error(`${s.id}: "${word}" is not in part ${j + 1}`); when += durOf[j] * k / ws.length; on = ws[k].replace(/^[^\w]+|[^\w]+$/g, ''); }
    const line = on ? `On "${on}": ${text}` : text;
    return [Math.round(when * 100) / 100, line, { part: parts[j].id }];
  }).sort((a, b) => a[0] - b[0]);
  const scene = {
    id: s.id, title: s.title, short: s.short, start: Math.round(t * 1000) / 1000, end: Math.round((t + length) * 1000) / 1000,
    category: s.chapter, chapter: s.chapter, ...(s.hero && { hero: true }),
    camera: { shot: s.camera[0], angle: s.camera[1], move: s.camera[2], transition: s.camera[3] },
    narration: parts, visuals: beats.map(b => `${b[0].toFixed(1)}s ${b[1]}`), beats, motion: [], onScreen: s.onScreen, composition: s.composition,
    purpose: s.purpose, assumes: s.assumes, establishes: s.establishes, link: s.link, keep: s.keep, thumb: .5,
  };
  t += length;
  return scene;
});

const doc = {
  version: 1, id: ID, plan: 'graph', approach: 'full-3d',
  title: 'Every Type of Computer Memory Explained',
  kicker: '15 minutes · one clock, ten kinds of memory, from a loop of transistors to a kilometre of tape',
  lede: 'Slow a computer down until one step of its work takes one second. On that clock, RAM is six minutes away, the SSD four days, a hard disk a year. Ten kinds of memory exist to shorten that wait. Each is shown the same way: where it lives, how it physically holds one bit, its time on the clock and what it costs. Halfway, the plug is pulled, and the ladder splits into the memories that forget and the ones that remember.',
  source: 'Planned by hand on 2026-11-13 from the creator\'s direction: an "Every X Explained" video in the model look (cream paper, cobalt, coral, charcoal; detailed hardware), compact per kind, with one thread through all of it.',
  duration: Math.round(t * 1000) / 1000,
  legend: [
    { color: '#E2553A', label: 'Coral: the bit being held, charge, and data on the move' },
    { color: '#2C54C6', label: 'Blue: memory itself' },
    { color: '#30343A', label: 'Charcoal: the processor, chips and cases' },
  ],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  entities: [
    { id: 'paper', name: 'Paper', means: 'the ground of every scene: warm cream paper under soft light, no grid; real 3D hardware stands on it with soft shadows' },
    { id: 'clock', name: 'The clock', means: 'a white tag that reads a time on the human scale (1 SECOND, 6 MINUTES, 4 DAYS, 1 YEAR, 6,000 YEARS), sometimes with the real time small under it; it turns over like a flap display when the time changes' },
    { id: 'byte', name: 'The byte', means: 'one small coral cube: the piece of data being fetched; it travels the road in the hook and climbs the whole ladder at the end' },
    { id: 'strip', name: 'Working / waiting strip', means: 'a bar under a processor: a coral sliver for the time it works, a long pale stretch for the time it waits', states: ['mostly waiting', 'mostly working', 'all waiting'] },
    { id: 'road', name: 'The road', means: 'the long pale road of the hook, the memories standing along it at their distances from the core' },
    { id: 'ladder', name: 'The ladder', means: 'a staircase of nine steps, each lower and wider than the one above (RAM, VRAM and HBM stand level, side by side, on one broad landing); every kind of hardware memory ends on a step with its card; virtual memory has no step, it is a glass lens card over RAM and the SSD', states: ['empty', 'filling', 'upper half dark', 'full'] },
    { id: 'card', name: 'Memory card', means: 'the card standing on a step of the ladder: the memory\'s name, its time on the clock, its size; RAM, VRAM and HBM cards also carry a band of coral lanes showing how wide their road is (100 GB/S, 1 TB/S, 5 TB/S)', states: ['blank', 'turned over'] },
    { id: 'power-line', name: 'Power line', means: 'a thin coral line feeding the upper steps of the ladder', states: ['live', 'dark'] },
    { id: 'core', name: 'Processor core', means: 'one core with its lid off: a charcoal die, blue blocks of logic, gold bond pads; a coral pulse crosses it once per step' },
    { id: 'registers', name: 'Registers', means: 'sixteen long trays of 64 cells inside the core, beside an adder' },
    { id: 'loop', name: 'The loop', means: 'one register or cache bit: two small gates wired back to back, each holding the other; coral sits locked on one side, nothing circles', states: ['holding 0', 'holding 1'] },
    { id: 'lanes', name: 'Road width', means: 'parallel coral lanes: one number takes the same time on each, but a wider road delivers more side by side; RAM narrow, VRAM wide, HBM widest' },
    { id: 'lens', name: 'Virtual memory lens', means: 'a pane of translucent glass: empty in the opening, then the tenth card standing over the RAM and SSD steps, making them read as one step', states: ['empty pane', 'lens card'] },
    { id: 'die', name: 'Processor die', means: 'the whole chip with its lid off: four cores, an L1 in each, an L2 beside each, one shared L3 sheet, on a package with gold pads' },
    { id: 'motherboard', name: 'Motherboard', means: 'a board in real detail: the processor in its socket, two RAM sticks, an SSD, a tiny firmware chip, a power button at its edge, traces between them' },
    { id: 'ram-stick', name: 'RAM stick', means: 'a memory stick in real detail: blue board, eight black chips with markings, gold contacts, the notch, clips' },
    { id: 'bucket', name: 'RAM cell', means: 'one transistor beside a glass bucket of coral charge, with a white badge over it showing its bit', states: ['full: 1', 'empty: 0', 'half: ?'] },
    { id: 'graphics-card', name: 'Graphics card', means: 'a graphics card with its cooler lifted off: the GPU chip ringed by eight memory chips' },
    { id: 'ai-chip', name: 'AI chip package', means: 'a large processor die on a silicon slab with six towers of stacked memory beside it, a metal stiffener and rows of capacitors round it', states: ['closed', 'one tower lifted apart'] },
    { id: 'model', name: 'The model', means: 'a wide field of tiny blue tiles, each a number: an AI model\'s weights' },
    { id: 'rom-chip', name: 'ROM chip', means: 'a long old chip with two rows of legs; inside, a fixed grid of wires joined at some crossings' },
    { id: 'firmware-chip', name: 'Firmware chip', means: 'the tiny eight-legged flash chip beside the processor that holds the firmware' },
    { id: 'flash-cell', name: 'Flash cell', means: 'a transistor cut in half: gate, a small island inside a glassy wall, channel; coral electrons trapped on the island', states: ['empty', 'charged', 'worn'] },
    { id: 'ssd', name: 'SSD', means: 'an M.2 drive in real detail: controller, two flash chips, capacitors, gold edge connector' },
    { id: 'hard-disk', name: 'Hard disk', means: 'a 3.5-inch drive with its lid off: cast case, mirror platter, clamp ring, arm and head, coral voice coil, magnets, ramp, ribbon cable', states: ['still', 'spinning'] },
    { id: 'magnifier', name: 'Magnifier', means: 'a round magnified view joined to a point by two fine lines; over a hard disk or tape it shows blue and coral patches of magnetism with arrows' },
    { id: 'tape-cartridge', name: 'Tape cartridge', means: 'a square grey cartridge with one reel of dark tape; in a drive the tape runs across a head to a second reel', states: ['closed', 'open', 'winding'] },
    { id: 'program', name: 'Program', means: 'a running program, shown as a card with its real logo' },
    { id: 'page', name: 'Page', means: 'a small tile of a program\'s memory, hopping between the RAM step and the SSD step; each program sees its own unbroken grid of them, which is hollow' },
    { id: 'cache-line', name: 'Cache line', means: 'a tray of 64 coral cubes: what a miss brings back from RAM' },
  ],
  production: {
    heroShots: [
      { title: 'The gap', text: 'the-gap: the road with the five memories and their human-scale times; 33,000,000× behind it. Key frame drawn (1).' },
      { title: 'The ladder', text: 'the-ladder: nine steps building on the paper; returns in every card scene, at the midpoint and at the close.' },
      { title: 'Cache on the chip', text: 'cache-levels: the die with four cores, L1, L2 and the shared L3. Key frame drawn (3).' },
      { title: 'One bit of RAM', text: 'ram-bucket: twenty glass buckets with their bit badges. Key frame drawn (2).' },
      { title: 'Memory went up', text: 'hbm-stack: the AI chip with six towers, one lifted apart, gold wires through it. Detailed key frame drawn (4).' },
      { title: 'Pull the plug', text: 'power-cut: the upper half of the ladder going grey.' },
      { title: 'The trap', text: 'flash-cell: a flash cell cut in half, electrons crossing the wall and staying.' },
      { title: 'The hard disk', text: 'hdd-machine: the drive with its lid off. Detailed key frame drawn (5).' },
      { title: 'Tape', text: 'tape: the cartridge open, the tape through the drive, the library aisle.' },
    ],
    continuity: [
      'The clock tag reads on the human scale everywhere: registers 1 second, L1 3 seconds, L2 12 seconds, L3 1 minute, RAM / VRAM / HBM 6 minutes, firmware 3 hours, SSD 4 days, hard disk 1 year, tape 6,000 years; virtual memory 6 minutes ↔ 4 days.',
      'VRAM and HBM are not faster than RAM: one number takes 6 minutes on all three. They differ in width, shown as lane bands (100 GB/s, 1 TB/s, 5 TB/s).',
      'Nine physical steps; virtual memory is a glass lens over RAM and the SSD, never a step. Step numbers: registers 1, cache 2, RAM 3, VRAM 4, HBM 5, firmware 6, SSD 7, hard disk 8, tape 9.',
      'A register or cache bit is two gates holding each other: coral locked on one side, never charge circling.',
      'The tape cartridge is marked LTO-10 (30 TB).',
      'Every kind ends as hardware on its step of the ladder with its card turned over; the ladder keeps what it has been given.',
      'RAM, VRAM and HBM stand side by side on one level of the ladder.',
      'Coral is always the bit, charge or data; blue is memory; charcoal is the processor and cases.',
      'A press is shown on the thing pressed (a ring from the power button), never with a finger or hand.',
      'No chapter headings or wordmark on screen; tags name parts and carry numbers, never the narration.',
      'Every company or program appears by its real logo.',
    ],
    openQuestions: [
      '"Sixteen registers a program can name" is the general-purpose set of a 64-bit x86 chip; a real core has many more (vector registers, hundreds of hidden physical ones).',
      '"Reads through all of them for a single word" is true of the model\'s weights in broad terms; it leaves out caching and batching.',
      '"The only memory awake when you press the power button" simplifies the start-up sequence (the processor has small built-in ROM too).',
      'Tape at 6,000 years uses an average wind of about a minute; hard disk and SSD times are round figures (10 ms, 0.1 ms). 4 days (≈115 µs) is a queue-depth-1 random read on a consumer NVMe drive; the fastest drives are nearer 1–2 days.',
      'Firmware breaks "each step down is bigger and cheaper" (32 MB, sorted by time only); the ladder narration does not address it.',
      'Firmware 3 hours ≈ a few µs for a random read from an SPI NOR chip.',
      'VRAM "ten times as much every second" compares a ~1 TB/s card with ~100 GB/s dual-channel DDR5; HBM 5 TB/s is six HBM3e stacks.',
      'Cache as "about half the chip" is a round figure for a desktop processor.',
    ],
  },
  brief: {
    topic: 'Every type of computer memory, explained on one clock: slow the computer until one step takes one second, then show each memory (registers, cache, RAM, VRAM, HBM, ROM and firmware, flash and SSDs, hard disks, tape, virtual memory) by where it lives, how it physically holds one bit, its time on that clock and what it costs.',
    objective: 'The viewer can name the ten kinds of memory, say how each one physically holds a bit, and explain why a computer needs all of them instead of one.',
    minutes: 15, language: 'English',
    hook: { mode: 'supplied', text: "Your computer finishes one step of work in a third of a nanosecond. That's too small to picture. So slow it down, until one step takes one second. On that clock, fetching a number from memory takes six minutes. From the SSD, four days. From a hard disk: a year." },
    notes: [
      'THE THREAD: one clock. One step of the processor = 1 second; every memory is given its time on that clock, and the numbers escalate from 1 second to 6,000 years. The clock tag closes every chapter, VRAM, HBM and firmware included; where memory is wider rather than nearer, the card adds a lane band.',
      'EVERY KIND IN THREE BEATS, kept short (about a minute a kind): where it lives (real hardware), how it physically holds one bit (the close-up), its time on the clock and its price; then its card on the ladder.',
      'THE MIDPOINT: pull the plug. Registers, cache, RAM, VRAM and HBM forget; ROM / firmware, flash, hard disk and tape remember.',
      'THE PAYOFF: virtual memory and the freeze: when RAM is full, 6 minutes becomes 4 days.',
      'THE LOOK: the model look. Cream paper, soft light, cobalt blue, coral, charcoal, a little gold; hardware as detailed 3D models (real parts: screws, contacts, markings, capacitors), white tags with fine leaders.',
      'No chapter headings, no wordmark, no finger or hand; text on screen names parts and gives numbers, never repeats the narration.',
      'Openings in the Veritasium / 3Blue1Brown manner: a surprising picture first, never a definition.',
      'Real logos for every company and program shown.',
    ],
    facts: [
      { statement: 'One step (clock cycle) of a modern processor takes about 0.2–0.3 ns.', status: 'supplied' },
      { statement: 'Typical access times: L1 cache about 1 ns, L2 about 4 ns, L3 about 15–20 ns, RAM about 100 ns, an NVMe SSD about 0.1 ms, a hard disk about 10 ms.', status: 'supplied' },
      { statement: 'Light travels about 9 cm in 0.3 ns.', status: 'supplied' },
      { statement: 'Cache and registers use static cells of six transistors a bit (SRAM).', status: 'supplied' },
      { statement: 'A DRAM cell is one transistor and one capacitor; DDR4 refreshes every 64 ms, DDR5 every 32 ms.', status: 'supplied' },
      { statement: 'An SRAM cell is two cross-coupled inverters plus two access transistors (6T); once latched it draws almost no current.', status: 'supplied' },
      { statement: 'A cache miss fetches a whole 64-byte line.', status: 'supplied' },
      { statement: 'GDDR and HBM have about the same access latency as DDR; they win on bandwidth (~1 TB/s for a GPU card, ~5 TB/s for six HBM3e stacks, ~100 GB/s for dual-channel DDR5).', status: 'supplied' },
      { statement: 'Phones and Apple Silicon laptops use unified memory: CPU and GPU share DRAM on the package.', status: 'supplied' },
      { statement: 'Firmware sits on an SPI NOR flash chip; a random read takes a few microseconds.', status: 'supplied' },
      { statement: 'HBM stacks 8 or more DRAM dies joined by through-silicon vias, placed beside the processor on a silicon interposer.', status: 'supplied' },
      { statement: 'Flash stores charge on an insulated floating gate or charge trap, programmed at about 20 V, retaining data for about 10 years; TLC stores 3 bits a cell in 8 levels; 3D NAND exceeds 200 layers; consumer cells endure a few thousand rewrites.', status: 'supplied' },
      { statement: 'A 7,200 rpm 3.5-inch platter moves at over 100 km/h at its edge; the head flies a few nanometres above it.', status: 'supplied' },
      { statement: 'An LTO-10 cartridge holds 30 TB native on over a kilometre of tape (LTO-9: 18 TB), with a shelf life of about 30 years.', status: 'supplied' },
    ],
  },
  voice: { engine: 'kokoro', source: 'narration', script: '', voice: 'af_heart', speed: 0.82 },
};

const mm = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
let chapter = '';
for (const s of built) { if (s.chapter !== chapter) { chapter = s.chapter; console.log(`\n${mm(s.start)}  ${CHAPTERS.find(c => c[0] === chapter)[1].toUpperCase()}`); } console.log(`   ${mm(s.start)}  ${(s.end - s.start).toFixed(0).padStart(3)} s  ${s.id}`); }
console.log(`\n${built.length} scenes · ${total} words · ${mm(t)}`);
if (process.argv.includes('--dry')) process.exit(0);
const res = await fetch(`${API}/api/storyboards/${ID}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(doc) });
const body = await res.json().catch(() => ({}));
if (!res.ok) { console.error(`\nThe import failed (${res.status}): ${body.error ?? JSON.stringify(body).slice(0, 600)}`); process.exit(1); }
console.log(`\nImported "${ID}": ${body.scenes?.length ?? built.length} scenes, ${mm(body.duration ?? t)}.`);
