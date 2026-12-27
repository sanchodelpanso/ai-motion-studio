# Every data structure: facts and numbers (checked 2026-12-12)

What the script may say, and where it comes from. "Model" numbers are illustrative (plausible, computed, never measured); everything said about a real system has a source.

## Real systems and events

| Claim in the script | Status | Source |
|---|---|---|
| Facebook, WhatsApp and Instagram each have about 3 billion monthly users | Checked (Instagram announced Sept 2025; one tracker says 2.99 B) | [Neowin](https://www.neowin.net/news/instagram-joins-the-3-billion-monthly-active-club-alongside-facebook-and-whatsapp/) |
| Databases keep a Bloom filter in memory so that most lookups for rows that don't exist never touch the disk | Checked: the Bigtable paper's wording; Cassandra does the same per file, false-positive rate tunable 1–10 % | [Google Cloud](https://cloud.google.com/blog/products/databases/cloud-bigtable-improves-single-row-read-throughput-by-up-to-50-percent), [Cassandra docs](https://cassandra.apache.org/doc/4.0/operating/bloom_filters.html), [LSM survey](https://arxiv.org/pdf/1812.07527) |
| A sign-up box's own "is it taken?" check uses a Bloom filter | **Not documented** for any named app (an interview example). The script says only what databases do | — |
| Bloom filter: Burton Bloom, 1970; his example was a hyphenation dictionary where 10 % of words needed a disk lookup | Checked (the 500,000-word figure is Wikipedia's reading; not used) | [CACM 1970](https://cacm.acm.org/research/space-time-trade-offs-in-hash-coding-with-allowable-errors) |
| HyperLogLog in Redis: 12 KB, standard error 0.81 %, 16,384 registers of 6 bits | Checked | [Redis docs](https://redis.io/docs/latest/develop/data-types/probabilistic/hyperloglogs/), [antirez](https://antirez.com/news/75) |
| Reddit counted unique views with HyperLogLog | Checked through secondary sources only; not named in the script | [InfoQ](https://www.infoq.com/presentations/algorithms-counting-reddit) |
| Hash flooding: 28 Dec 2011, Klink and Wälde at 28C3; crafted requests cost "several minutes of CPU time"; PHP, ASP.NET, Java, Python, Ruby affected; fixed by randomised hashing | Checked. The "100 kB, 90 seconds" ASP.NET figure was not confirmed and is not used | [CCC](https://events.ccc.de/en/2011/12/28/crypto-talk-at-28c3-effective-denial-of-service-attacks-against-web-application-platforms-day-2-1400-saal-1/), [LWN](https://lwn.net/Articles/475166) |
| Go 1.24's built-in map, Rust's HashMap (since 1.36) and Google's Abseil C++ tables are Swiss tables: a group of slots is compared at once | Checked. Abseil compares 16 slots with one SIMD instruction; Go compares 8. The script says "a whole group" | [Go blog](https://go.dev/blog/swisstable), [hashbrown](https://docs.rs/crate/hashbrown/latest) |
| Default page sizes: InnoDB 16 KB, PostgreSQL 8 KB, SQLite 4 KB | Checked | [SQLite](https://sqlite.org/pgszchng2016.html), [Percona](https://www.percona.com/blog/2006/06/04/innodb-page-size/) |
| B-tree: Bayer and McCreight, Boeing Research Labs, 1970 | Checked (not said in the script; kept for a caption) | [Comer, The Ubiquitous B-Tree](https://users.cs.utah.edu/~pandey/courses/cs6530/fall24/papers/trees/p121-comer.pdf) |
| "Nearly every database finds its rows with a B+ tree" | True of indexes in InnoDB, PostgreSQL, SQLite. Not "keeps its tables in one": PostgreSQL tables are heap files | general |
| Apps storing trillions of messages run on LSM-tree databases | Checked: Discord on Cassandra, then ScyllaDB | [Discord](https://discord.com/blog/how-discord-stores-trillions-of-messages) |
| A cache = hash table + doubly linked list in recency order | Checked: memcached | [memcached](https://memcached.org/blog/modern-lru/), [MemC3](https://www.pdl.cmu.edu/PDL-FTP/Storage/CMU-PDL-12-116.pdf) |
| Real tries are packed into one block | Checked: Lucene packs its FST "into a compact byte array" | [LUCENE-2792](https://issues.apache.org/jira/browse/LUCENE-2792) |
| Arrays against linked lists | Nuanced: the array wins when the spot must be searched for (Stroustrup); the list wins on big elements when the spot is known. The script says exactly that | [Stroustrup](https://isocpp.org/blog/2014/06/stroustrup-lists), [Wicht's benchmark](https://isocpp.org/blog/2012/11/c-benchmark-stdvector-vs.-stdlist-baptiste-wicht) |
| The processor fetches 64 bytes at a time | Typical (x86, most ARM). Apple silicon reports 128. On screen `64 B`; the voice says "sixty-four bytes" | [cpufun](https://cpufun.substack.com/p/more-m1-fun-hardware-information) |
| Graphs flattened into two blocks (compressed sparse row) | Standard format in graph engines; from general knowledge, no product named | — |
| World population about 8.3 billion | General knowledge, not re-checked | — |

## The model behind the meter

Round figures: one step among neighbours already fetched ≈ 1 ns; one trip to memory ≈ 100 ns; one page from a fast disk ≈ 0.1 ms ([latency numbers](https://dzone.com/articles/latency-numbers-everyone-should-know): 0.5–1.5 ns, 46–100 ns, 16–150 µs). The meter's line is 1 ms: one processor answering a thousand checks a second.

| N | Place | Operation | Steps | Time shown |
|---|---|---|---|---|
| 10 | a family chat | walk the block | ≤ 10 | 10 ns |
| 10,000 | a small town | serve the whole line from the front of a block | 49,995,000 moves | — |
| | | ring buffer | 0 moves | — |
| | | walk 10,000 arrows / 10,000 neighbours | | 1 ms / 10 µs |
| 1,000,000 | a city | walk the block for a free name | 1,000,000 | 1 ms |
| | | halving in a sorted block | 20 | 1 µs |
| | | sign-up into the sorted block | 500,000 shifted | 0.4 ms |
| | | hash map (the same at 10,000,000) | 1 jump, 30 % of slots empty | 0.1 µs |
| | | heap: take the next timer | 20 swaps | — |
| | | balanced tree | 20–29 hops | 2 µs |
| 100,000,000 | a country | names starting with m, walked for the five most followed | 8,000,000 | 8 ms+ |
| | | trie, three letters, five best kept at each letter | 3 hops | — |
| | | 20 billion follows as boxes / as two blocks; the machine's memory | | 480 GB / 80 GB; 256 GB |
| | | people you may know: 200 × 200 to count and rank | 40,000 | 4 ms |
| 1,000,000,000 | the biggest apps | accounts at 1 KB each | | 1 TB |
| | | two-way tree on disk | 30 reads | 3 ms |
| | | B+ tree, 500 names a page | 4 levels, 1–2 reads | 0.2 ms |
| 10,000,000,000 | more accounts than people | a free name in an LSM tree of 12 files | 12 reads | 1.2 ms |
| | | Bloom filter per file, 10 bits a name, 7 scrambles, 1 % false alarms a file | 0 reads | 12 GB guarding 10 TB |
| | | exact count of 2 billion visitors / HyperLogLog | | 16 GB / 12 KB |

The clock (chapter 9): a step between neighbours 1 s → memory 100 s ("two minutes") → a page from a fast disk 27.8 h ("more than a day"); 30 pages = 35 days ("a month"); 12 pages = 13.9 days ("almost two weeks"); a spinning disk 116 days a page (not said).
