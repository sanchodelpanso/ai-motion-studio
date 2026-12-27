# Every data structure: angle options (2026-12-11)

The creator chose the topic ("there are videos that took 500k with horrible video fidelity"); the angle is picked before anything is written ([memory: angle-before-build]).

## What the top videos already do

Transcripts in `renders/youtube-research/coverage/data-structures/` (`node scripts/youtube-coverage.mjs`).

- **Codist / Meta Code, "Every Data Structure Simply Explained in 25 Minutes!"** (567k, Apr 2026, 28 min): array, linked list, stack, queue, deque, hash map/set, tree, BST, heap, graph, trie, union-find, Bloom filter, LRU cache. Each gets an analogy (theatre seats, a treasure hunt, plates), a Big-O line ("inserting is instant", "retrieves any value instantly"), everyday uses (undo, back button, contacts, printer queue), and is chained as the fix for the one before ("invented specifically to fix the rigidity that arrays suffer from").
- Sajjaad Khader (1.4M, 2025), Tren Black (1.4M), CrashCourse (1.1M): Big-O first, then one structure per chapter.
- Everyday uses: ByteByteGo "10 Key Data Structures We Use Every Day" (457k).
- Arrays beat linked lists on real hardware: SimonDev (329k, 344k), PrimeTime (305k), Core Dumped (188k).
- Probabilistic structures: Fireship "5 wild data structures" (704k), ByteByteGo Bloom filters (315k).
- Read/update/memory as "pick two" (the RUM conjecture, Harvard 2016): only small database channels.
- Why each structure was invented: no top video. Years and names appear in none of the five main transcripts. The story form works with this audience: "The Untold Story of Databases" (CodeSource, 588k).

## Options

**A. Every data structure was invented to beat one machine (recommended).** Each structure arrives as the fix for a real limit of a real machine. Linked lists: RAND's 1956 AI program, whose memory could not be planned in advance. Hashing: IBM, 1953. The B-tree: Boeing, 1970, where one disk read cost as much as a million sums. The Bloom filter: 1970, a dictionary too big for core memory, so it agreed to be wrong sometimes. And so on. It ends in your phone, where memory is about 100× slower than the processor, so the oldest structure, the array, wins again.
- Simulation: the same ten values on one stage; each era's machine as a 3D model (core rack, drum, tape, disk pack, phone chip). The cost meter counts in that machine's own unit: microseconds of core, seconds of tape, milliseconds of disk, nanoseconds of cache.
- Title: "Every Data Structure Was Invented to Beat One Machine".
- New because: the top videos say what each structure is, never why it had to exist.
- To check before scripting: every name, year and figure (from memory now).

**B. Fast to read, fast to change, small: pick two.** One impossible demand; every structure is a different compromise, placed on a triangle map that fills in through the video. It closes on the ones that cheat by giving up a fourth thing: being exactly right (Bloom filter, HyperLogLog).
- Simulation: the same values in each structure; three meters (steps to read, steps to change, bytes) move the structure's dot on the triangle.
- Title: "Fast, Flexible, Small: Pick Two".
- New because: no "every" video gives the set one map; the triangle exists only in database talks.

**Not taken:** everyday uses at app scale (ByteByteGo, Codist); Big-O against real hardware as the whole video (SimonDev, PrimeTime), kept as A's ending; the same-ten-values race alone (staging, not an angle).

## The creator's angle (2026-12-12): C + D, "one flat line of bytes, from 10 items to 10 billion"

Pasted by the creator in place of A and B. Thesis: the shapes in textbooks don't exist inside the machine; memory is one numbered line of bytes, and every structure is built from two tricks (offsets: jump to a computed address; arrows: store another cell's address). A scale dial N climbs 10 → 10 billion, and each structure arrives when the previous layout breaks; at the top a third trick appears, giving up exactness. Split stage: the textbook picture on top, the byte strip under it, both animated together.

**Novelty check:** passes. "Data structures in memory" exists one structure at a time (CS Dojo 756k on arrays, JomaClass 65k on pointers), and "1 billion" appears in single-structure videos (HyperLogLog 23k, "How Databases Search a Billion Rows" 814). None shows every structure on the byte strip, and none climbs a scale ladder.

**To fix before scripting (my flags):**
1. The 10^4 step must not teach the linked-list myth. On real machines an array usually beats a linked list even for inserts in the middle, because finding the spot dominates (SimonDev, PrimeTime). Break instead on a queue served from the front (every take shifts everything) → ring buffer. Bring in the linked list for what it is really good at: splicing where you already hold the spot (LRU's list, undo history), with its scattered hops shown honestly on the strip.
2. A plain trie does not save memory: its nodes are pointer-heavy. Its reason is prefix search ("every name starting with pro"); only compressed forms (radix tree, FST) are compact.
3. A Bloom filter at 10^10 keys is about 12 GB at 1 % wrong answers (~10 bits a key), not megabytes. It is ~80× smaller than the keys. HyperLogLog does shrink to kilobytes (~12 KB counts billions at ~1–2 % error).
4. The hook "every shape is a lie" is a correction opener, the kind rejected before (memory: video-openings-hooks). It is also a pedant trap: physical DRAM is a 2D grid; the flat line is what programs see. Offer a paradox (the oldest structure loses at 10,000 and wins again at 10 billion), a documented event, or a scale fact.
5. Colours: keep the channel's pencil look (graphite, one lane colour: orange marks the break), not cobalt plus international orange and Swiss drafting.
6. Density: an N dial, two halves and three meters at once breaks "one big event at a time". Keep N always on; the latency meter is the main one; cache misses show as orange hops on the strip itself. Fourteen structures probably need 14–18 min, against the 8–12 min rule.
7. Anchor each N to a real thing (test 1: it matters to the viewer), with true or plausible figures.
