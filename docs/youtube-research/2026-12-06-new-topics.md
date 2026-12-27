# New topics: wanted elsewhere, thin on YouTube (2026-12-06)

The question: can research find topics no other channel has done, so VisuPlain does not repeat anyone?

## What was measured

- **Demand outside YouTube.** 1,853 Hacker News stories from the last 365 days (over 200 points), filtered to 345 explainer-style titles. Points show how many developers cared, so this leans technical. The year's top-voted questions on eight Stack Exchange sites were also read; they added one topic (fake CAPTCHA). Reddit is not in this: it refuses automated reads, and both browsers (built-in and Chrome) block the site for the assistant.
- **Supply on YouTube.** 59 searches. For each: the top results longer than two minutes, their views and upload month.
- **Search interest over time.** Google Trends, YouTube search, worldwide, last 12 months (added later the same day; see the section below).
- **Search volume.** TubeBuddy tag score for 50 phrases, for the VisuPlain channel. Volume and competition are relative scores from 0 to 100, not counts of searches.

## What the numbers can and cannot say

- A topic with no video at all is rare. Small automated channels already hold the exact titles for CAPTCHA, computer time, KV cache and autocorrect, each under 500 views. So "nobody has this title" proves nothing. The useful test is: people want it, and no video does it well.
- Search is not how VisuPlain's videos are found (Home carries the channel). Search volume shows that the question exists in people's heads. It does not predict views.
- None of this predicts a hit. It removes topics that are owned or dead, and it finds hooks with evidence behind them.

## Ranked candidates

Views are the best on-topic video's, with its upload month. "HN" is Hacker News points.

| # | Topic and working hook | Demand outside | YouTube today | TubeBuddy (volume / competition) | Fit with Bench and Machine |
|---|---|---|---|---|---|
| 1 | **Kernel anti-cheat.** "This game starts before Windows does." | HN 367 (Mar 2026) | Hot: 2.04M (Oct 2026), 1.09M, 556k. All are commentary by gamers. No animated explainer of the mechanism. | how anti cheat works 32 / 27; kernel anti cheat 37 / 64 | Strong. Bench: one cheat reads one number in the game's memory. Machine: the rings of the system, and the guard below them. |
| 2 | **Why apps are so big.** "This mail app is 700 MB." | HN 436 (Gmail app, Jan 2026) | Empty. Best on-topic video: 3.4k (Jun 2026). | why apps are so big 27 / 23 | Strong, and a direct sequel to compression: unpack one app on the bench, weigh the parts on the ruler. |
| 3 | **How Linux runs Windows games.** "This game was never made for this computer." | HN 1,306 (Wine 11, Mar 2026), 738 | Thin: 224k (a how-to), 56k, 22k. No animated explainer. | how proton works 28 / 26; linux gaming 91 / 80 | Good. Bench: one call from the game translated by hand. Machine: thousands a frame. |
| 4 | **The computer that may not crash** (spacecraft, Artemis II). | HN 645 and 498 (Apr 2026) | Empty for the computer itself. Nearest: 259k from 2020, about radiation. | fault tolerant computer 26 / 27 | Strong. Several computers vote; a particle flips one bit. It reuses the memory video's bit-flip picture. |
| 5 | **Why AI gets worse the longer you talk.** | HN 511, 494, 211 | IBM 270k (Jun 2026) on the cache only. The plain-language versions: 1 to 500 views. | kv cache 18 / 17; context window 89 / 100 | Strong. Bench: one short chat, word by word. Machine: a long one filling the window. |
| 6 | **How a game pauses.** "Pause is one of the hardest buttons in a game." | HN 452 (Apr 2026) | Empty as an explainer. A video on pause menus has 709k (2024). | not scored | Medium. The game loop is abstract; it needs one concrete game. |
| 7 | **Your typing rhythm leaks your password.** | HN 662 (Jan 2026) | Nothing. | not scored | Good: keystrokes as dots on a time line, then fake ones mixed in. Narrow audience. |
| 8 | **The CAPTCHA that hacks you.** | Security Stack Exchange's most-viewed new question of the year | Taken in part: 1.63M (Apr 2025, a 4-minute warning), 196k. | fake captcha 56 / 90 | Good, and it needs no people: a checkbox, the clipboard, one pasted line. |
| 9 | **Ads inside ChatGPT answers.** | HN 509 (Apr 2026) | Only tutorials for advertisers (79k). Nothing for viewers. | how chatgpt ads work 36 / 39 | Medium. The facts are new and need careful sourcing. |
| 10 | **Why Switzerland has 25-gigabit home internet.** | HN 812 and 546 | Empty: 3.8k (Apr 2026). | how fiber internet works 58 / 65 | Medium. More infrastructure and policy than mechanism. |
| 11 | **A chip that is one AI model** (Taalas, bought by AMD). | HN 429 (Feb 2026) | Small: 35k. | how ai chips work 50 / 68 | Better as the hook of the GPU video than as its own video. |
| 12 | **How text gets drawn on a screen.** | HN 1,353 (ASCII rendering, Jan 2026) | Owned in long form: Sebastian Lague, 1.22M, 70 minutes. No 7-minute version. | how font rendering works 26 / 19 | Strong, and it belongs to the planned screens video. |
| 13 | **How computers agree on the time.** | none found | Only automated channels, under 200 views. | how computers keep time 29 / 37 | Good, but there is no sign anyone is asking. |
| 14 | **Undo, and how programs compare two files.** | none found | 75k (diff); under 5k (undo). | how undo works 29 / 51; how git diff works 27 / 25 | Good, but for developers only. |
| 15 | **AI text watermarks.** | HN 451 (Aug 2026) | Taken. The wave was August to September 2026: 1.18M, 661k, 538k, 210k. | ai watermark 100 / 60 | Strong, but late. Only with a new angle. |

Owned by large channels, so left out: GPS, QR codes, Wi-Fi, passkeys, Shazam, error correction, credit card rewards.

## Google Trends (YouTube search, worldwide, 12 months)

Trends gives relative interest, so every group was compared against one anchor: "zip bomb" = 1.

| Search | Level against "zip bomb" | First 3 months → last 3 months | Reading |
|---|---|---|---|
| ps5 jailbreak | about 17 to 27× | 14 → 49 | The largest riser found. New firmware versions keep it alive. |
| anti cheat | about 10× | 79 → 66 | Large and steady. The searches name games (Easy Anti-Cheat, Faceit, Rocket League, Arc Raiders), not "how it works". |
| linux gaming | about 9× | 89 → 64 | Large, a little down. "best linux distro for gaming 2026" and "ps5 linux gaming" are rising. |
| steamos | about 10× | 41 → 42 | Steady. |
| navier stokes | about 3× | 2 → 9 | One spike in September (an AI proof); covered within the month. |
| zip bomb | 1 | 2.5 → 10 | Four times higher than a year ago. Peak in August. |
| chatgpt ads | about 1 to 2× | 4 → 15 | Rising. |
| kv cache | about 0.5× | 0.2 → 9 | Rising from nothing. |
| context window | about 0.7× | 2.5 → 7.5 | Rising. |
| how chatgpt works | about 0.8× | 1.1 → 2.1 | "zip bomb" is searched about as much as this. |
| how the internet works | about 0.6× | flat | |
| app size | not usable | | The searches are about icon size, not storage. |
| kernel anti cheat, how zip works, how nat works, how ssd works | near 0 | | Nobody types the mechanism phrase. |

What this adds:

- **The compression video's hook is confirmed.** "how does a zip bomb work", "42.zip" and "what's a zip bomb" are all breakout searches, and Dinjik's video is at 4.75M. Put the words "zip bomb" in the title or its first line; the current title has neither.
- **People search for the thing, not the explanation.** Mechanism phrases are near zero everywhere. The title has to carry the object ("zip bomb", "anti-cheat", "PS5"), and the explanation is what the video delivers.
- **A new candidate: how the PS5 was broken open.** It is the strongest rising search here. This autumn's videos are how-tos (434k, 371k, 141k); none explains the exploit. Older console-security explainers did well: 5.75M, 1.47M, 773k, and 2.79M in January for "How Hackers Crack Every Single Game". It must explain the security, never instruct, and the facts are new and need sourcing.
- **Gaming internals is a cluster.** Anti-cheat, Windows games on Linux and the console jailbreak all draw the same picture (who controls the machine) and the same audience. Anti-cheat is also the main reason some games do not run on Linux, so topics 1 and 3 can share a hook.
- **"Why apps are so big" lost ground.** It is still empty on YouTube, but its only proof of demand is one Hacker News thread; Trends shows nothing.
- **Taken or owned, checked and dropped:** AI solving Navier–Stokes (1.64M, 1.10M in September), Starlink (4.93M in September), tap to pay (Branch Education, 787k in September), NAT, Face ID.

## Reading of the list (revised after Trends)

1. **Kernel anti-cheat.** Views in the millions this autumn, a large steady search, and no explainer of the mechanism. *Chosen on 2026-12-07: docs/anti-cheat/script-v1.md.*
2. **How Linux runs Windows games.** The largest measured interest among the empty topics, with an event this year.
3. **How the PS5 was broken open** (new). The strongest riser, with the most care needed. *Dropped on 2026-12-07: the script could not be written (stopped by the assistant's safety check).*
4. **The spacecraft computer.** An event and an empty shelf; no search signal either way.
5. **Why AI gets worse the longer you talk.** Small but rising on every measure.
6. **Why apps are so big.** Empty, with thin proof of demand.

Topics 11 and 12 in the table are hooks for videos already planned (GPUs, screens), not new videos.

## Before scripting any of these

The hooks above come from titles and headlines. Check each fact first: what loads at boot and when, the 700 MB figure and what is inside it, how many computers the spacecraft carries and how they vote, what Wine 11 changed.

## Method notes

- Hacker News: Algolia search API, `numericFilters=points>200,created_at_i>…`, sent with `curl -G --data-urlencode`.
- YouTube supply: `yt-dlp --flat-playlist -J "ytsearch12:…"`, then upload dates from the Data API (`videos.list`, one unit per 50 videos).
- Google Trends: read in Chrome, from the Explore page's own data requests, five terms a group with a shared anchor. Related rising queries come per term; broad seeds ("how", "explained") are useful only inside a category (Computers & Electronics, Science).
- TubeBuddy: one tag per call. After about 20 calls in a row it answers "An error has occurred"; with 2.5 seconds between calls all 50 went through.
