---
name: youtube-research
description: How to research YouTube for this project (AI Motion Studio / the VisuPlain channel) — topic demand, another channel's hits, a video's script and frames, TubeBuddy tag scores, our own analytics. Load before picking or checking a video topic, looking at a competitor channel or video, or calling TubeBuddy, so you use the scripts and sign-ins that already exist instead of searching for them.
---

# YouTube research: what exists, what to run

Read the earlier findings first: `docs/youtube-research/` (dated notes) and the memory `tubebuddy-topic-research` (a dated log). Much has been checked already; do not re-derive it.

## Which tool for which question

| Question | Run | Needs |
|---|---|---|
| Is there demand for a title term? | `node scripts/youtube-terms.mjs "<phrase>" …` → median views of last-year uploads, count over 100k, top six | yt-dlp only |
| Search volume / competition of a phrase | `node scripts/tubebuddy-score.mjs "<phrase>" …` | TubeBuddy token (below) |
| What do the top videos on a topic already cover? | `node scripts/youtube-coverage.mjs <slug> "<query>" …` → `renders/youtube-research/coverage/<slug>/` (table + transcripts) | yt-dlp only |
| Which "Every X Explained" topics are open? | `node scripts/youtube-every-x.mjs` (`--show <n>`) | the app's YouTube sign-in |
| What is YouTube pushing in the last 48 h? | `node scripts/youtube-boosted.mjs [phrase …]` | the app's YouTube sign-in |
| A channel's videos with views | `yt-dlp --flat-playlist --print "%(id)s \| %(view_count)s \| %(duration_string)s \| %(title)s" "https://www.youtube.com/@handle/videos"` | — |
| One video's date, likes, channel size | `yt-dlp --skip-download --print "%(upload_date)s \| %(view_count)s \| likes %(like_count)s \| subs %(channel_follower_count)s \| %(channel)s \| %(title)s" <url>` | — |
| A video's script | `yt-dlp --skip-download --write-subs --write-auto-subs --sub-langs "en.*" --sub-format vtt -o "%(id)s.%(ext)s" <url>`; `<id>.en.vtt` is the creator's own captions when it exists (small, clean), `en-orig` the automatic ones | — |
| A video's look | 360p copy to the scratchpad, then `ffmpeg -i <id>.mp4 -vf "fps=1/15,scale=320:-1,tile=8x6" -frames:v 1 sheet.jpg`; the first minute at `fps=1/2.5`. Thumbnail: `https://i.ytimg.com/vi/<id>/maxresdefault.jpg` | — |
| Our own numbers | YouTube Analytics through the app's sign-in; use engagedViews by traffic source, never raw views (memory `v3-launch-numbers`) | the app's YouTube sign-in |

Put downloads in the scratchpad, never in the repo.

## Sign-ins

- **YouTube (Data + Analytics API):** the app's own sign-in, files in `~/Library/Application Support/Explanation Motion Studio/auth/youtube/` (`client.json`, `token.json`). The scripts above refresh it themselves. Each search costs ~100 quota units.
- **TubeBuddy:** two headers, `currentchannelid` (VisuPlain: `UCW5Uc027FVta4vo9R18lmEw`) and `currentchanneltoken`.
  - The app gets the token by its own sign-in window (`electron/main.ts` `tubebuddySignIn`, UI in `src/storyboard/tubebuddy-auth.tsx`) and keeps it in the app page's storage. The creator sees it under **TubeBuddy connection** (Tag explorer and the Publish dialog; "Show" reveals it).
  - **Where the token is** (the creator, 2026-12-13: "stored in app, find it and save in skills where to look for it"): the app's page storage, key `cs-motion.tubebuddy.token` (channel: `cs-motion.tubebuddy.channel`; names in `src/storyboard/tag-explorer.ts`), on disk in `~/Library/Application Support/Explanation Motion Studio/Local Storage/leveldb/` (`*.ldb`, `*.log`). `scripts/tubebuddy-score.mjs` looks in this order: `TUBEBUDDY_TOKEN`, the keychain item `tubebuddy-token`, then those files (newest first; LevelDB shortens the key, so it matches `tubebuddy.` … `token` … a UUID). Just run the script; a new script that needs the token should copy that lookup. Never read a browser's storage for it.
  - Never write the token into a file, a memory or a reply. If the script reports no token, the app has not been signed in to TubeBuddy on this machine: ask the creator to sign in under TubeBuddy connection. A 401 means it expired: ask them to sign in again there.

## TubeBuddy calls (read-only)

- `POST https://www.tubebuddy.com/api/tagscore/get`, body `{Region:'us',Tags:[ONE phrase],Language:'en'}` → `[{SearchVolume, Competition, Score, ScoreRating}]`, each 0–100. Several phrases or extra fields → 400/500. Space calls 2.6 s.
- `GET /api/outliervideos/getoutliervideosbychannel?limit=100&sort_by=outlier_score&sort_desc=true&date_filter=-365&channelId=<UC…>&track_channel=false&is_short=false` → any channel's videos against its own baseline.
- `GET /api/data/getchannelcompetitorstatistics?channelId=<ours>&competitorChannelId=<UC…>&type=1&days=30` → daily channel totals. No per-video history exists.
- The app's own route for scoring tags is in `tools/tag-explorer.ts` (used by the Tag explorer and the Publish dialog).
- More endpoints: the unpacked extension in `~/Desktop/TubeBuddy` (`tubebuddymaster1.js`).

## Reading the results

- Head terms in this niche all score competition ~90–100: the hits come from Home and Suggested, not search. Use the score to choose title words, not to choose topics.
- Score rewards low competition far more than volume. Always show volume beside it.
- Compare against small channels, not niche giants: check channel size and upload date for every video you cite.
- Check the newest uploads on a topic, not only its best: a window closes after the third copy.
- Search results show survivors and at most ~40–50 videos. Say so when you report.
- Titles and descriptions are not facts: verify before a script uses them.
- Reddit refuses automated reads in both browsers: ask the creator to paste threads.

## Rules from the creator

- A topic must matter to viewers and the angle must be new against the top videos; approved before any script (memory `angle-before-build`).
- Copy a format, not the topics (memory `codist-format-direction`).
- After research, add the dated finding to `docs/youtube-research/` when the creator asks for a write-up, and one short entry to the memory `tubebuddy-topic-research`.
