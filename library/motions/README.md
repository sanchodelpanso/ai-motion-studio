# Motion library

Motion taken from videos of characters, kept as curves on the character channels (`channels.json`), so it plays on any
character drawn from a picture whose rig takes those channels.

- `specs/<source>-shotNN.json`: where each character's parts are in a shot's first frame (head and body boxes and their
  pivots, the eyes and mouth, a hand's colour), for `tools/motion/video_motion.py`.
- `<source>.json`: the actions found in the source's shots and the templates made from them.
  - `actions`: one channel's move in one shot: its kind (`dip` comes back, `shift` goes somewhere new, `sway` goes back
    and forth), name (nod, blink, wave, talk…), how far (`amount`, in the channel's unit), how long, its curve as keys
    `[fraction, value from its start, ease]` in the engine's eases, the same character's moves with it (`with`) and
    the others' (`reactions`), each `after` frames later (24 a second).
  - `templates`: each kind of action: how often it came, its typical length and amount and their ranges, and the keys
    of its most typical occurrence (`from`); a talk's rate in syllables a second.

To place a template on a character: a keys clip on its channel, `length` the template's (or longer, slower), each key's
value scaled to the amount wanted and added to where the channel is.

## Building it from a video

```
python tools/motion/video_motion.py '{"mode":"shots","video":"<video>","out":"renders/motion-video/<source>"}'
# per shot: write specs/<source>-shotNN.json from renders/motion-video/<source>/shot-NN/grid.jpg (and heat.jpg)
python tools/motion/video_motion.py '{"mode":"track","out":"renders/motion-video/<source>","shot":N,"spec":{…},"name":"rel"}'
python tools/motion/video_motion.py '{"mode":"library","out":"library/motions","name":"<source>","tracks":[…rel.json]}'
```

A shot replays on rigs with `track` against the rigs' picture (`picture`), then `clips` (keys for every channel, the
camera's view and an effect's pop); `compare` scores a replay's motion against the video's, both measured the same way.

## How close

The first shot of `ai-explainer` replays in the lab board `character-measure-lab` (scene "Shot 1 of the video,
repeated"). Fitted keys follow the measured curves at 99.6% on average (98.7–100% per channel). Measured on the
rendered replay, the big moves repeat at about 99% (the hand's path 99.1–99.4%) and the mean over 18 channels is
93.9%, against 94.1% for the video measured against itself with slightly different boxes: on moves of a few pixels the
measuring, not the replay, sets the limit. Some readings fail (a kid small behind flying cards, a dad behind posts):
they are flagged `unreliable` in their track and kept out of the library.
