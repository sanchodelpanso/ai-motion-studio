# Under the Hood: frames to try a look on

The look is not picked (2026-12-01). These six moments of episode 1 ask different things of a look, so the same six in each candidate can be laid side by side. They are written as pictures, with no style in them: put the style where it says **[style]** if you generate them.

| # | Scene | What it tests | Must read at phone size |
|---|---|---|---|
| 1 | `two-taps`, 0:13 | street, rain, evening, two small phones, one car | 714 on both phones; two lines on one door |
| 2 | `the-question`, 0:40 | the signature move: the block lifts, street above, machine below | that the machine is under the street |
| 3 | `one-door`, 1:50 | a crowd in motion, one thing stopping it, real logos | 429, and which cards are refused |
| 4 | `quarters`, 4:50 | fifty thousand points, numbers, going from huge to small | the nine lit squares; 714 and 809 |
| 5 | `one-row`, 8:50 | quiet and close: one line of text the width of the frame, and one under it | 714 · taken, 9042, locked |
| 6 | `pull-back`, 10:20 | everything at once, without turning to dust | shapes of the five places; two buildings |

## The pictures

1. **[style]** A rainy street corner at dusk seen from above and a little to one side. Two small markers stand on the pavement, one round, one square, a phone standing beside each; both phones show the same small car and the number 714. From each phone a line runs down the wet street to a single taxi at its far end; the two lines lock on the same rear door.
2. **[style]** The same corner. The whole block of street is lifted at one edge like the hood of a car. Under it, light and machinery in one long row: a door, a box, a wall of small lights, a long tray, a heavy table at the far end. The taxi and the two markers still stand on the lifted street.
3. **[style]** Under the street: a river of small cards runs at a single door. Most cards are blank and bounce back with the number 429; a few marked with a round or a square sign pass under it and fan out into three lanes. The logos of NGINX, Envoy and Kong float over the door.
4. **[style]** A whole city from straight above, fifty thousand points of light. It is cut into four, one quarter into four again, and so on toward the middle, where nine small squares stay lit and the rest is dark. Two points are marked: 714, 1,100 m and 809, 1,500 m.
5. **[style]** Very close: one row of a table, the width of the frame: 714 · taken. A bar is closed across it. A slip with a round sign is inside the bar; a slip with a square sign waits just outside. Right under the row, in a second list, one line has just been written: 9042 · car 714 · active.
6. **[style]** Pulled far back: the lifted block with all its machinery, each piece now in a case, the same case repeated 96 times, standing on the floors of a building; a second building beside it holds the same. Thin lines rise to one wall of moving traces. A rail runs in from the side.

## What any look has to carry

- **Two weights.** What is *passing* (a moment old, in memory) and what is *final* (on disk) have to look different without colour.
- **Riders.** Round, square and (episode 5) triangle, apart from colour too.
- **Four roles:** go, stop, passing, final. The look picks the colours.
- **A street with weather and a machine under it**, in one world. Not two panels.
- **Real logos** in their own colours, small, without fighting the roles.
- **Type that holds still** when the camera moves: Statistics for Finance left flat canvas on 1 December because its animation read badly.
- **Crowds:** 3,000 things entering a room in a second, 50,000 points of light.

## What the other four episodes will ask of it

The six frames above are enough to choose between looks. Before a look is final, try these on it: each asks for something that episode 1 does not.

| Episode · scene | Picture | What it tests |
|---|---|---|
| 2 · `ghost-car`, 0:08 | Over the top edge of a phone: on its map the car has turned a corner, on the street behind it the same car stands at a red light; a line between the two, 40 m | a screen and a street in one frame, and the same car twice: solid and faint |
| 2 · `the-wires`, 4:55 | eighteen pieces of a screen lifted off the glass, 153 wires between them; then all the wires fall and one card stands in the middle | a tangle that can still be read |
| 3 · `tonight`, 0:45 | a car with a rider aboard on a wet road; under the lifted street a building, one floor of it burning | fire, without drama; a building under a street |
| 3 · `someone-is-looking`, 1:45 | a dark plain with eighty small tables, and a light that goes down the rows | emptiness and number |
| 3 · `tokyo`, 3:25 | a map with one cable from edge to edge | a map of the world in the same look as a street corner |
| 4 · `one-line`, 1:20 | one line of code, the width of the frame, with one word lit | type as the subject |
| 4 · `doubling`, 4:40 | ninety-six small cases filling the frame | ninety-six of one thing, each with a gauge |
| 5 · `empty-corner`, 0:05 | a car with its indicator on, a wet pavement, nobody | quiet: the same corner as episode 1 after the rain |
| 5 · `twenty-eight`, 3:50 | two bars over a ruler; the space between their ends is the largest thing in the frame | an absence as the subject |

**Three kinds of not-there** have to look different from one another: *faint* (a guess, 2), an *empty outline* (what if this one is gone, 3), and *dark* (nobody owns it, 5).

## Already tried, for reference

Earlier rounds, all on the old "Place Order" example, are in `~/.gemini/antigravity/brain/9d0099d7-ac2c-48e6-a1df-381652869954/`:

| Round | Files | Note |
|---|---|---|
| Hardware lab | `direction_a_braun_hardware_*.jpg` | objects with weight; no street |
| Editorial cutaway | `direction_b_editorial_blueprint_*.jpg` | a section through a building: closest to street and machine |
| Smoked glass | `direction_c_obsidian_telemetry_*.jpg` | dark; suits rain and evening |
| Clay tabletop | `direction_d_tactile_diorama_*.jpg` | close to the first VibeLens look |
| Flat Swiss paper | `variation_2d_1_swiss_editorial_canvas.png` | most labels 10 to 13 px on a 1920 frame; episode header not allowed |
| Flat midnight | `variation_2d_2_dark_telemetry_canvas.png` | the same |

Already built in the studio: `porcelain-iso` (43 parts, on the VibeLens v2 board, copied over by hand if chosen) and `paper-desk` (Statistics for Finance).
