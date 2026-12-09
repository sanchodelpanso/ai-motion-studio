---
name: board-comments
description: How to fix the creator's in-app comments on a video board (AI Motion Studio) — find each open comment's frame, read its picture, fix the drawing code, check at full size, and close it with a reply. Load when the creator says they left comments, or names a comment number.
---

# Fixing the creator's comments

## Find them

```bash
curl -s localhost:5845/api/storyboards/<board> | python3 -c "
import json,sys;d=json.load(sys.stdin);ns=d.get('sequence',d).get('notes',[])
for i,n in enumerate(ns,1):
  if n.get('done') or n.get('declined'): continue
  print(i,n['id'],n.get('start'),n.get('by'),'|',n.get('text','').replace('\n',' / '),n.get('images',''))"
```
- The number shown in the app is the comment's place in the list (1-based). `by` set = a reviewer's note, not the creator's.
- The text ends with `[Area: x a–b%, y c–d% of the frame; frame F at 24 fps; covers <part> "<word>"; take <key>]`:
  the marked box, the part under it and the take.
- `images: ["refs/…"]` → `scenes/refs/…`: the creator's picture of how it should look. Read it.
- `[Repeats comment N …]` means an earlier fix missed: rebuild to the picture, don't tune the last fix.

## See the frame

Scene = the one whose `[start, end)` holds the note's `start` (board `scenes`); take time = `start − scene.start`.
Render it (`scripts/sff3d.mjs frames <board> <take> <t>`), Read the frame, then crop the marked box at full size or
larger (ffmpeg `crop`, `scale=iw*2:-1:flags=lanczos`). Put your crop and the picture side by side and **list the
picture's shape features first** (silhouette, how parts join, what bends where), then colour.

## Fix

- Find what the part draws in the box (skill `paper-desk-stage` for 3D boards) and edit that code in the board folder.
- A comment about a bend, twist, curl, roll or fold on a paper-desk board is a painted picture breaking: build the
  thing (skill `blender-3d`), don't tune the painting.
- A note is a pattern: apply its intention everywhere the same thing appears in the video (all arrows, all rolls).
- If the picture is shot from another camera or layout than the board can show, say so in the first reply and offer a
  choice (variants side by side, a marked-up frame of our shot, a cut-out). Don't iterate toward an unreachable target.

## Check, then close

- Frames at full size around the moment, and the moments the change also touches (the same helper used elsewhere).
- A comment with a picture can be held up to it: `POST /api/storyboards/<board>/notes/<id>/proof {save: true}` (side
  by side + a strict check; its verdicts vary between runs, treat them as a second opinion) or close through it:
  `POST …/notes/<id>/close {reply}` (stays open on "off"). Each run costs a model call and adds a Reviewer reply.
- Close by hand when you have checked it yourself, or when the creator changed what they want:
  `PATCH /api/storyboards/<board>` with `{"notes":{"change":{"<id>":{"done":{"at":<ms>,"reply":"…"}}}}}`.
- Replies are for the creator: what changed, in plain words; no file paths, frame paths or code.
- The creator watches in the app: no video export per change.
