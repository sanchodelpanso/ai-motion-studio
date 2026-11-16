# The Blind Photographer of Berlin — chapter 1 "The box" as a collage

2026-11-16, second cut (after a review: too literal, flat pacing, a static top-down camera, a slow chronological
opening). One continuous shot, take `box@collage`, all seven scenes, 0–117 s. Scripts: `scripts/berlin-ch1.mjs`
(props, write, frames) and `scripts/berlin-ch1-take.mjs` (layout, timing, camera, the look turn, the subtitles).

**Third pass (2026-11-16/17, the creator: "make box real 3d with textures… website is scrolled on laptop not on paper…
light as spotlight so it feels more intriguing"; Faminsky's frames added to the berlin and crimea folders)**
- The box is built in 3D (part `box3d`): board walls and floor with thickness under a CC0 scan of cardboard (ambientCG
  Cardboard004, colour and normal maps in the board's Textures folder, drawn greyer), a lid hinged at the back, four rows
  of upright envelopes behind board partitions, manila divider cards pencilled with month and year, a typed label. It
  drops shut, SOLD lands on its lid, and on "Inside" the lid swings up out of the frame as the camera goes down into the
  rows. The autobiography's box is the same part, open.
- Both web pages are on a laptop's screen (part `laptop`, a generic silver laptop of about 2016, no maker's mark): the
  auction's feed scrolls on the screen and the pointer clicks the lot; the search is typed on the screen and 0 RESULTS
  is stamped across it. The camera goes down to each screen and looks at it square on.
- The light is one warm spot over the station the camera is at, a soft-edged pool with the desk falling into a cool
  shade round it; it slides to the next station as the camera travels and leans partway toward what the camera looks at.
- Every photo of "his" frames is now Valery Faminsky's own (the board's berlin and crimea folders): his ruined Reichstag
  answers Khaldei's staged flag at the open and again at the end; Crimea frames lie at the Crimean end of the route,
  Berlin frames at the Berlin end.
- The sound effects play on their words. The second cut's script tags had left all 24 at their scene's first second
  (`node scripts/berlin-ch1.mjs sfx` places them).

**What changed from the first cut**
- The script opens on the contrast (the staged Reichstag flag, then his raw frames) and rewinds to 2016. The sale
  and "amateur's leftovers" lines are cut. The diary line no longer repeats "never meant to be at the front", which
  moved into the hook. Changed lines were re-voiced in the same Kokoro voice (af_heart); the board's voice setting
  now names that voice (it said xtts "Ana Florence", which no clip used).
- Almost no sticky notes. One location note (MOSCOW · 2016), stamps (STAGED, RETOUCHED, 0 RESULTS, SOLD), one ring,
  one route. Objects carry the story. English subtitles (takes/box@collage/overlay.js) translate the Russian on
  screen.
- The desk is a row of stations the camera travels between, tilted 52–74°, turning, pushing in to close-ups, with
  depth of field on what it looks at and a rack focus at the end.
- New 3D parts: a lightbox that glows on; a magnifying glass whose lens shows the negative as a positive as it glides
  along the strip; thick concave glasses.
- Sound: 24 effects on their words, and a music bed that stops when the box opens and comes back for the glass.

| Time | Narration | On screen |
|---|---|---|
| 0.0 | *(hold)* This is how the end of the Second World War was meant to look. | The Khaldei flag photograph drops onto the desk; the camera leans in. |
| 4.6 | A red flag over the Reichstag: staged, retouched, | STAGED stamped on it, then RETOUCHED. |
| 8.3 | and printed in Soviet history books for generations. | It lifts away; Soviet textbook pages with the same picture drop one on another (subtitle: History of the USSR). |
| 11.3 | And this is how it looked to a man who was never meant to be at the front. | His raw frames slam down, one on each beat. |
| 15.1 | For seventy-one years, nobody saw these pictures. Nobody even knew his name. | A kraft envelope slides over them; a blank tag with a "?". |
| 19.9 | Then, in 2016, a Ukrainian documentary photographer named Arthur Bondar was scrolling through an online auction in Moscow, and one listing stopped him. | The camera whips across the desk to a laptop; MOSCOW · 2016; Bondar's tag; down to the screen, where the feed flicks and stops; the pointer clicks the lot. |
| 30.5 | Someone was selling nearly five hundred negatives from the Second World War. | Close on the screen; "≈ 500 шт." ringed; subtitle with the translation. |
| 34.8 | No prints, no postcards. These were the original strips of thirty-five millimeter film. | A print and a postcard flick in and are swept away; a lightbox switches on and the strip slides onto it; the camera goes down to it. |
| 40.5 | The seller gave the photographer's name: Valery Faminsky. Bondar knew Soviet war photography inside out, and he had never heard it. | The name tag; the war photographers he knew fan out; the name ringed, a "?". |
| 48.6 | So he typed it into Google. Nothing. No article, no exhibition, not one photograph. | A laptop slides in; down to its screen: the name typed into Google, nothing, 0 RESULTS stamped across the screen; three quick searches, each empty. |
| 55.9 | How does a man shoot nearly five hundred frames of a world war and leave no trace at all? | A strip of his frames beside the empty search; a print with only a "?". |
| 61.5 | Bondar met the sellers and bought the whole archive on the spot. | Bondar's tag; the 3D box drops shut; SOLD on its lid. The music stops. |
| 65.8 | Inside stood rows of small paper envelopes. | The lid swings open (lid and paper rustle); the camera goes down into the rows of envelopes and divider tabs. |
| 68.6 | Then he put the envelopes under a magnifying glass. | A second lightbox lights a strip of negatives; the glass glides along it, the frames turning positive inside its lens. |
| 71.5 | Each frame had been cut from its roll by hand, wrapped in acid-free paper, captioned in handwriting, | A single cut frame; the envelope; the camera goes close as the caption writes itself (subtitle: Berlin, May 1945 · Reichstag). |
| 77.8 | and paired with a tiny contact print, a positive no bigger than the negative itself. | The contact print beside the frame; two red lines carry its width across. |
| 83.9 | At the bottom of the box lay a typewritten autobiography, signed by the photographer himself. | The typed page; the signature writes itself and is ringed (subtitle: the first line, translated). |
| 90.2 | This was no pile of snapshots. It was an archive, with its author's life story attached. | A handful of snapshots tossed down and swept away; the box beside the page, an arrow. |
| 95.4 | What the envelopes held was an uncensored diary in pictures: the last days of the war in Europe, from Crimea to Berlin. | The map with the prints on it; a red line from Crimea to Berlin, a pin at each end; the camera follows it north. |
| 104.2 | These frames look nothing like the Soviet war pictures printed in history textbooks. | Back where it began: his frame, and the staged flag wiping across it beat after beat. |
| 110.0 | The reason they look different is also the reason nobody knew his name, and it begins with a pair of thick glasses. | The name tag beside his frame; his frame goes; thick glasses drop; the camera pushes in and the focus pulls through the lens to the paper. |

**Open questions for the creator**
- The typed autobiography, the envelope caption and the asking price are illustrative, not the real documents.
- The prints are Faminsky's own frames (the berlin and crimea folders). The flag photo is Khaldei's (public domain on
  Commons). The divider tabs' months are illustrative.
- The route is drawn by eye on a generated map: illustrative, not his exact path.
- No real photo of Faminsky is used; the review suggested opening the glasses beat on one.
