# Episode 1 on YouTube: title, thumbnail, description, tags (2026-12-02)

Asked by the creator with four proposed thumbnails: "find best title desc and tags … research similar fin edu content … historical changes over thumbnails and title". The draft is in the board (`youtube`), the thumbnails in `renders/thumbnails/sff-1-is-the-stock-market-random/` (sources in `src/`, the raw research in `research/`).

## Where the numbers come from

- YouTube Data API (the app's sign-in): 1,528 videos from 35 searches, and six title forms counted by upload date, so that the ones nobody watched are counted too.
- TubeBuddy: tag scores (about 125 phrases) and outliers for 18 channels.
- **TubeBuddy has no history of other creators' titles or thumbnails** in its extension's API (only your own A/B tests). Two other sources have it: the `etag` of `i.ytimg.com/vi/<id>/maxresdefault.jpg` is the second the thumbnail was last set (7, 9, 14 or 21 days after publishing is usually a finished Test & compare), and the web archive keeps dated copies of thumbnails (`cdx` with `collapse=digest`) and of the watch page (the title). It only has videos somebody archived, so small channels are thin.

## What creators changed

| Video | Title | Thumbnail |
|---|---|---|
| Veritasium, 18M | The Trillion Dollar Equation → **The Equation That Beat Wall Street** | same equation, "This is it." |
| Veritasium, 13M | The Russian Math Feud Behind Google's Trillion Dollar Algorithm → **The Strange Math That Predicts (Almost) Anything** | six changes in 24 days: two men arguing → logo → diagram → cards → **one diagram + its name** |
| Veritasium, 12M | This Graph Will Change How You See the World → **You've (Likely) Been Playing the Game of Life Wrong** | abstract tree "This Governs Our Lives" → **people on a seesaw, "Working Hard Is Not Enough"** |
| Art of the Problem, 786k | Why Betting Markets Beat the Experts → **The Polymarket Paradox** | the line "HOW IS THIS POSSIBLE?" removed; label → SMART MONEY |
| Art of the Problem, 1.7M | WW3 Will Be Fought With Money → **The Debt Paradox** | burning note alone → **note under a huge red negative number** |
| Art of the Problem, 2.5M | The Stock Market Always Wins | coins +509,900% → heat map without words → **heat map + THE BUFFET PARADOX** |
| Krafer, 1.2M (68k subs) | I Built a… → I made a Market Simulation to see if Patterns are Real | two halves kept; "or" moved up, a figure added |
| Krafer, 352k | I made an AI that predicts Bitcoin → **I made an AI learn Stock Market Patterns** | Prediction / Reality |
| tastylive, 2.0M, on this very crash | The Stock Market Crash of 1987 \| Cancel Crash → **The Worst Day In Market History Explained** (between 2023 and 2026) | set again in March 2025 |
| Fractal Manhattan, 32k (16k subs) | same | second graph removed; **−51% larger, inside the chart** |

They go one way: fewer things (one chart, one number, two to four words), a red negative number, words that are not the title's, and a title that names a consequence or a known name (Wall Street) instead of the mathematics. None of them carries a series or episode mark.

## What works and what does not

- Videos titled with the question flopped: "Is The Stock Market Random Or Predictable?" 5.4k views from 713k subscribers, "IS THE STOCK MARKET A RANDOM WALK?" 6.5k from 273k. It is still an open search phrase (32/26), so it is in the description, the tags and the titles to test.
- Titles with Black Monday in them on channels under 2k subscribers since June: 26 uploads, median 13 views, one over 1k.
- "If You Don't Understand X, You Don't Understand Money" (3.2M at Lock Stock Finance, 525k for "If You Master Volatility, You Master Money") has made hits on small channels, but of 159 uploads since August from channels under 2k subscribers the median is 19 views and one passed 10k. Flooded; left out.
- Closest hits from small channels: "How Did Randomness Make Markets More Predictable?" 218k from 16k, "The 600-Year-Old Formula Wall Street Still Uses Today" 188k from 2.2k, "The Four Signs Before Black Monday Are All Back" 419k from 1.8k (thumbnail −22.6% / BLACK MONDAY, set 19 days after publishing).
- On a channel this size most uploads of any form get under 100 views; the form helps, it does not carry.

## The package

**Title (the creator's choice, 2026-12-02): Wall Street Still Uses Math That Says Crashes Can't Happen.** No year in it (tastylive dropped theirs). The first three sentences of the video are this title, inside 20 s.

**Thumbnails to test under it:** `A-final.jpg` (−22.6% IN ONE DAY, the red fall cracking a bell of glass) and `B-final.jpg` (7% CRASHES SINCE BLACK MONDAY: EXPECTED 0 in blue marker on a pane of glass, HAPPENED 9 with the nine real falls glowing). A is the default. Made 2026-12-02 on the creator's word with Higgsfield (GPT Image 2.6, max, 1K, 4.5 credits each, 18 in all; two takes each in `gen/`), from layouts drawn in code with the real numbers (`src/mk.mjs` a5, e2 → `src/refs/`), the creator's own A and two pictures of the video's glass; type: the video's heading serif. Checked at full size: spelling, nine bars, and their heights, which keep the real proportions (about 20 px a percent on all nine). Earlier ones and why they went: THE MATH: NEVER (had to be explained), CRASHES NOT INCLUDED ("not informative"), condensed sans versions A2, A4, E (the serif is the video's). **Later the same day:** the creator's own A (`yours/A-yours-2.webp`, condensed heavy sans, near-black, coin) and, at their request, one B made with Nano Banana 2 (`nano_banana_flash`, 1.5 credits) in that type and those colours, marker on bare dark glass, no histogram: `B-nb2.jpg` (layout `src/refs/layout-b3.jpg`, prompt `src/prompts/b3.txt`). Nine bars, heights in proportion (about 21 px a percent on all nine), spelling right; the model wrote HAPPENED in warm white instead of red, and the marker reads clean rather than streaky. B (IT WAS A COIN) and C (WHICH IS REAL?) belong to the coin titles ("Is the Stock Market Random?", "Why the Stock Market Looks Random (Until It Doesn't)") and stay for a later change of title and picture together.

The board's four chapters became eight, one a scene, so that the description's timestamps are useful (0:00, 0:29, 1:19, 2:32, 4:18, 6:15, 7:35, 8:54). Sixteen tags, 442 of YouTube's 500 characters.

## The four proposed thumbnails

All four repeat the title and carry EPISODE 1. 1: too many things; the coin reads HEADS H TAILS. 2: the coin reads 13; the years run 1988, 1800, 1920, 1940 and the prices $660, $440, $560. 3: the best idea, but its labels give the answer away. 4: closest to what works; the coin reads 13, and the number is small at feed size. A, B and C are ideas 4, 2 and 3 with one thing each, in the video's own paper, coin and data.
