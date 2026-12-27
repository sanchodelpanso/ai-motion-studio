# Every Data Structure · pilot script v4 ("One app, breaking", directed)

Written 2026-12-12 from the creator's pasted notes on the v3 pilot: questions instead of flat statements, the puzzle felt
before the answer (bet → absurd consequence → flip), a camera that moves, no fixed dashboard, music and foley. The art
(paper, orange, phone, wall of ten thousand, ring) is kept. Board `every-data-structure-pilot`; a line is one narration
part, `(pause n)` is a silent part.

## The flood (hook and promise)

| # | Narration | On screen |
|---|---|---|
| 0101 | In December twenty eleven, someone sent a web server one request. No malware. No stolen password. Just sixty-five thousand short, harmless words. | Close on one `POST /login` card, nothing else; the frame creeps in while its words roll by, faster at "no malware" and faster again at "just", when `65,536 words` turns orange. |
| 0102 | A server files each word it receives in a numbered slot. Normally, they scatter. | The frame eases out to the table of slots under the card. A grey everyday request beside it: one of its words goes through `H(x)` into slot 3, another into slot 10. `CPU 3 %`. |
| 0103 | These all landed in slot seven. And the server froze solid, for minutes. Why? Because whoever built it picked a data structure that looks instant, until you know its one blind spot. | The rolling words all hit slot 7; `CPU` jumps to `100 %`. The pile becomes a tower and the frame pushes in and races up it, a height scale flying past; `checks` runs past two billion, the stopwatch runs. The frame stops at the top. |
| 0104 | Every data structure in computer science has a blind spot like that. | The frame pulls all the way back: the tower shrinks to one orange tick on a dial that has drawn itself round it, the hash table's picture over the tick. Then the needle sweeps to `10B`, each structure's picture appearing at its tick and struck out as it passes. |
| 0105 | And the weirdest part? None of the trees, rings or webs in the textbooks exist inside your computer. Memory is one flat line of numbered cells. | The dial leaves as a tree, a ring and a web appear on their words; each is pressed flat into the same single line of numbered cells. |
| 0106 | So let's drop ten names into that line, crank this dial to ten billion, and watch every structure break. You'll invent each fix yourself. | Ten names drop into the first ten cells. The needle sweeps from `10` to `10,000,000,000`, each structure struck out as it passes. |

## Ten

| # | Narration | On screen |
|---|---|---|
| 0201 | Ten short usernames. A family group chat. They sit side by side in that line, so close that the processor grabs all ten in one gulp of sixty-four bytes. | The dial is gone. The frame dives into the first ten cells; the phone (the app, `10 users`) slides in beside them. The frame pushes in on the ten, the phone dimmed, under one bracket, `64 B`; all ten flash orange at once on "gulp". |
| 0202 | Is a name taken? One gulp, ten looks, done. | The dimming lifts and a name is typed; an orange mark runs along all ten; the phone stamps `taken`. |
| 0203 | Hold on to that sixty-four-byte gulp. It's going to ruin everything later. | The phone leaves and the ten alone fill the frame; all ten light at once on "gulp" and stay lit; `64 B` grows. |

## Ten thousand: the line

| # | Narration | On screen |
|---|---|---|
| 0301 | Now crank the dial. Ten thousand: a small town signs up in one evening, faster than the app can let them in. So they wait in line. | The row fades and the dial stands alone in the frame, clicks from `10` to `10,000` and leaves. Name tags stream in from both sides into the phone at centre: `waiting` climbs to `10,000` and sticks. |
| 0302 | Put them in the same neat row, oldest first. The first one goes in, and everyone behind steps one slot forward. Simple, right? | The row beside the phone. `ora` hops into the phone; the ones behind hop one slot forward, one after another; a `moves` plate counts one per hop and stops at `10`. |
| 0303 | Wait. Everyone? Nine thousand, nine hundred and ninety-nine moves. Just to let one person in. | The frame pulls back without a cut: the row is the first of ten thousand cells that fill the whole frame. An orange ripple races through them row by row. `moves 9,999`. |
| 0304 | Clearing the whole line takes fifty million. Just to open a door. | Ripple after ripple, the wall emptying from its tail; then `49,995,000` large across the emptied wall. |
| 0305 | So why are we moving ten thousand people at all? | The wall refills to seven thousand and the frame dives to its first corner: cell 0 orange, the rest slightly dimmed, `moves 49,995,000` still lit. |
| 0306 | (pause 1.5) | Nothing moves. The music is out. |
| 0307 | Just move the sign that says: front. | One sign, `front`, lands on cell 0 and steps forward along the row. Nothing else moves; a fresh plate, `moves 0`. |
| 0308 | Keep two signs: front, and back. Someone goes in, and front steps forward. Someone joins, and back steps forward. | Out to the whole wall. `back` lands at the end of the line. `front` runs down the wall; new cells fill behind `back`. |
| 0309 | And when back runs off the last slot? It wraps around to slot zero, which front left behind long ago. | The frame dives to the last cell as `back` reaches it, then whips across the wall to cell 0, where `back` lands and the freed cells fill behind it; out again: one orange arc from the last cell over the wall to cell 0, `front` and `back` both stepping. |
| 0310 | Nobody moves. Ever. Bend the row into a circle, and you've just invented the ring buffer: the classic way to build a queue. | `moves 0` grows. The wall folds into a ring of slots, `front` and `back` chasing the filled arc round it; `ring buffer` in its centre. |
| 0311 | The line clears in a blink. Everyone is inside. And the next thing breaks. | The ring drains. The phone on its sign-up screen (`10,000 users`) beside the whole wall: `kim` is typed, `checking…`, and an orange mark crawls through the ten thousand while `looks` counts up. |

## Sound

Built by `scripts/datastructures/sound/pilot-sound.mjs` (cues, effects, music, mix), then `pilot-trim.py` (cuts each
generated effect to one clean hit). Levels were measured; nobody has listened to the mix yet.

- Bed in three parts (Stable Audio, felt piano / Rhodes / plucked synth): **tension** under the request and the tower
  (0:00–0:26); **warm** from the pull-back to the bet (0:26–1:34), fading out as the question starts; nothing under the
  question and the silence; **click**, brighter, from "just move the sign" to "queue" (1:38–2:04); nothing under the
  last line. The beds duck under the voice.
- Foley, quiet: a tick per everyday word filed, a thud as the first chosen word lands, a hum rising with `CPU`, a whine
  up the tower that cuts off at the top, a whoosh on the pull-back, a ratchet when the dial is cranked; key ticks as the
  name is typed, a stamp on `taken`; a gear click to ten thousand, a ripple of clicks when the wall shifts and again
  for the clearing, a tap as the sign lands, a muted chime as `back` lands on slot zero.

## Where this differs from the pasted notes, and why

- "Froze solid for three minutes" is said as "for minutes": the 2011 demonstrations ran from about a minute to hours depending on the server, and I have no source for three.
- "Completely ordinary words" is "short, harmless words": the words were chosen, which is the point of the next beat.
- The pasted opening explains nothing about how the pile forms; `checks` and the height scale carry it on screen, and the hash table gets its own chapter later. If the opening should say why (each new word is compared with every word already in its slot), that is one sentence in 0103.
- "Pause for a second" as a spoken instruction is not used; the flip gets a real 1.5 s of silence instead (0306), and the question and its answer are two whole sentences so the cloned voice does not have to carry one sentence across the silence. This is the one place that bends the standing "questions answered at once" rule.
- The pasted opening has two words filed "normally" with no words said. A reviewer read that as dead air and as a contradiction (words of the attack request landing normally), so 0102 says one short sentence and the two words come from a grey everyday request.
- The last line says "everyone is inside": the phone then shows ten thousand users.
- The 64-byte promise ("ruin everything later") is paid in the linked-list chapter, which is not in the pilot.
- "Ten times the people means a hundred times the moves" (the ten walls) is cut for the bet → consequence → flip pace.
