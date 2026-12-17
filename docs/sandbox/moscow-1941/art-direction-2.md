# Art direction 2: porcelain and oak (17 December 2026, from the creator's three pictures)

References: `scenes/refs/moscow-1941/1–3.webp`. They replace the dark war table (kept in `video-table/`).

| Thing | Look |
|---|---|
| Ground | One thick slab of matte porcelain, cream `#EBE6D9`; regions are thin engraved lines; shores and lakes are cut cliffs |
| Water | Flat dusty blue `#8FB0BC`, lower than the land |
| Who holds it | Soviet land is the bare porcelain. German land is washed pale blue `#C6D4DB`. Later, the West pale green |
| The front | One red dashed line `#C2493F`, lying exactly where the wash ends. It is the thing that moves |
| Moscow | A hexagonal platform, oak edge, on four brass posts and a screw; under it a charcoal well of brass gears with a track through it |
| Machines | Matte clay, one tone each: taupe tanks, charcoal engines, brick and taupe wagons |
| Armies | War-game blocks: slate for Germany, brick for the Soviets |
| Trees | Faceted sage pines and round trees, in woods |
| Brass | Only what we set ourselves: posts, sliders, pins |
| Words | Dark sans capitals straight on the map; names that matter on cream plates with a thin brass line |
| The 3,000 wars | Porcelain tiles in a walnut tray in a dark room, a warm light on each tile where Moscow held |
| Light | Broad, soft, from the upper left; short soft shadows; no dark corners |
| Camera | Front-on from above, one angle all through; pans and zooms only (the tiles are seen front-on too, not from the corner as in picture 2) |

Numbers in the pictures that are not ours and stay out: "collapse 38%, stalemate 45%, recovery 17%", "run 1,042", "65 / 66 failures at Tikhvin".
The film uses the counted piles (895, 559, 220, 5), and Tikhvin is the one place in 66 our machine gets wrong.

## How it is built (takes `@porcelain`)
- `scripts/sandbox/moscow1941/viz/coast.py` draws shores, lakes and rivers from known coordinates (lon, lat) in the map's own projection. 1941: no Rybinsk reservoir.
- `video/look-porcelain.js` light, finish, colours (`POR`), labels, plates. `video/parts/theatre.js` the map: the German wash and the red line come from one field, so they always agree.
- The platform is bigger than Moscow's region, so the region is drawn as a 238 km ring and the armies, pins and the real front beside it make room.
- Models: sculta `m41p-*` (well, platform, workshop, house, trees, wagon); Higgsfield plates to Tripo for the Kremlin and the tank (`blender/models/m41-gen`, cleaned to matte clay by `clay.py`); the engine and tender are the older generated ones.
- `video/go.sh <scene> <t…>` writes a take and draws moments; `video/sheet.sh` lays frames side by side.
- The dark war table (`@table`) is kept in `scripts/sandbox/moscow1941/video-table` (source and `board/`).
