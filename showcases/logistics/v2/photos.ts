// Varden Freight v2's photos (showcases/logistics/PLAN-v2.md): generated on this Mac, bright and slightly cool daylight,
// no words, numbers or logos in any of them (every status pill, reading and name is drawn by the page over them). The
// people are fictional. Each is made once: a photo already in the folder is kept. Run from the repo:
//   node --import tsx showcases/logistics/v2/photos.ts [id ...]
import { generatePictures } from '../../../tools/imagegen.ts';
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
const OUT = new URL('../../../scenes/assets/varden-freight/photos', import.meta.url).pathname;
const STYLE = 'editorial photograph, bright slightly cool natural daylight, clean, high detail, realistic, no text, no logos, no signage, no lettering';
const TRUCK = 'a dark navy blue semi truck tractor with a thin orange stripe along its side, plain paint, no text, no logos, no lettering';
const FACE = 'natural editorial portrait photograph, soft window daylight, bright modern office softly blurred behind, realistic skin, shallow depth of field, no text';
// [id, prompt, width, height, longest side of the JPG kept]
const shots: [string, string, number, number, number][] = [
  // the hover badges (phase 1)
  ['charlotte', `aerial view of a modern white cross-dock logistics warehouse with dozens of loading dock doors, white and navy semi-trailers backed in, a few amber trailers, tidy truck yard, trees, ${STYLE}`, 640, 640, 480],
  ['newark', `modern glass and steel logistics headquarters building beside a container port with gantry cranes in the distance, blue sky, ${STYLE}`, 640, 640, 480],
  ['savannah', `container port terminal with tall ship-to-shore gantry cranes loading a large container ship, stacked containers, ${STYLE}`, 640, 640, 480],
  // the hubs' dossiers and hotspot cards
  ['clt-floor', `interior of a huge bright cross-dock warehouse, polished pale concrete floor, tall blue pallet racks with orange beams holding shrink-wrapped pallets on the right, two orange forklifts, a long row of loading dock doors along the left wall, skylights, wide angle, ${STYLE}`, 1024, 640, 960],
  ['clt-sort', `automated parcel sortation conveyor lines in a modern distribution center, cardboard boxes riding grey roller conveyors and merges, seen from slightly above, ${STYLE}`, 896, 640, 640],
  ['clt-dock', `inside a warehouse loading dock, a row of open dock doors with the backs of white semi-trailers docked, a pallet jack with a shrink-wrapped pallet, bright, ${STYLE}`, 896, 640, 640],
  ['sav-yard', `container terminal at a seaport, long rows of stacked shipping containers in muted colours, tall ship-to-shore gantry cranes, a large container ship at the berth, morning light, ${STYLE}`, 1024, 640, 960],
  ['sav-crane', `a ship-to-shore gantry crane lifting a shipping container off a large container ship, seen from the quay, ${STYLE}`, 896, 640, 640],
  ['sav-gate', `semi trucks carrying shipping containers queuing through the automated gate lanes of a container port, canopy over the lanes, ${STYLE}`, 896, 640, 640],
  ['ewr-dc', `a modern white distribution center near a seaport, loading docks with semi-trailers, container cranes in the far background, ${STYLE}`, 1024, 640, 960],
  // the fleet
  ['fleet-reefer', `${TRUCK}, pulling a white refrigerated trailer on an empty coastal highway, three-quarter front view, sunny morning, clean, realistic photograph`, 1024, 640, 960],
  ['fleet-display', 'close-up photograph of the control panel of a truck refrigeration unit, one small dark blank rectangular LCD screen in the middle with four small round buttons under it, black plastic housing on brushed aluminium, shallow depth of field, soft daylight, no text, no numbers, no symbols', 768, 640, 640],
  ['fleet-container', `${TRUCK}, hauling a single 40-foot shipping container on a chassis along a highway near a port, three-quarter view, sunny, realistic photograph`, 1024, 640, 960],
  ['fleet-hauler', `${TRUCK}, pulling a two-deck car carrier trailer loaded with new cars on a highway, three-quarter view, sunny, realistic photograph`, 1024, 640, 960],
  ['fleet-yard', 'a row of identical dark navy blue semi truck tractors with a thin orange stripe parked side by side at a clean fleet depot at sunrise, realistic photograph, no text, no logos, no lettering', 1024, 640, 960],
  // the offices and their people
  ['ofc-newark', `a 24/7 logistics control tower operations room, operators at desks with several monitors, a large video wall of glowing abstract blue map shapes, glass walls, modern office with daylight, ${STYLE}`, 1024, 640, 960],
  ['ofc-boston', `a modern regional sales office with a glass-walled meeting room, three people talking at a table, harbour view through tall windows, ${STYLE}`, 1024, 640, 960],
  ['ofc-baltimore', `a customs brokerage office, a tidy desk with paper documents and two monitors, a window looking over a port with cranes, ${STYLE}`, 1024, 640, 960],
  ['exec-newark', `${FACE}, a confident woman in her forties, operations executive, light beige blazer, arms crossed, warm smile, looking at the camera`, 640, 768, 480],
  ['exec-boston', `${FACE}, a friendly man in his fifties with short grey hair, regional sales director, navy jacket, open collar white shirt, slight smile, looking at the camera`, 640, 768, 480],
  ['exec-baltimore', `${FACE}, a woman in her thirties with dark curly hair, customs compliance manager, white shirt, calm smile, looking at the camera`, 640, 768, 480],
  // the case studies' handoffs
  ['cs-relay', `two truck drivers shaking hands beside ${TRUCK} at a well-lit truck stop at night, warm lights, realistic photograph`, 896, 640, 640],
  ['cs-bridge', `${TRUCK}, crossing a long highway bridge over a wide river at dawn, seen from a distance, realistic photograph`, 896, 640, 640],
  ['cs-coffee', `a delivery driver wheeling stacked boxes and coffee sacks on a hand truck from a small box truck into a little coffee roastery in a brick neighbourhood street, morning, ${STYLE}`, 896, 640, 640],
  ['cs-pharma', `a temperature-controlled pharmaceutical warehouse, insulated white pallets on white racks, staff in white coats, cool clean light, ${STYLE}`, 896, 640, 640],
  ['cs-reefer-load', `loading insulated pharmaceutical pallets into a refrigerated trailer at a warehouse dock, a wisp of cold air, ${STYLE}`, 896, 640, 640],
  ['cs-hospital', `a courier delivering insulated medical boxes on a cart at a hospital receiving dock, morning, ${STYLE}`, 896, 640, 640],
  ['cs-roro', `new cars and auto parts crates on the quay of a port terminal beside a large car carrier ship, ${STYLE}`, 896, 640, 640],
  ['cs-parts', `pallets and crates of automotive parts, engine components and wheel hubs, in a bright warehouse, ${STYLE}`, 896, 640, 640],
  ['cs-plant', `the receiving dock of an automotive assembly plant, parts bins and racks, robots on the assembly line in the background, ${STYLE}`, 896, 640, 640],
  // the other hubs' dossiers (every hub on the map opens one)
  ['hub-atlanta', `aerial view of a large modern white distribution center on the edge of a city with a green tree canopy, rows of loading docks with white and navy semi-trailers, a city skyline far in the haze, ${STYLE}`, 1024, 640, 960],
  ['hub-charleston', `a container terminal on a river harbour with low-country marsh around it, gantry cranes and stacked containers, a long cable-stayed bridge in the distance, ${STYLE}`, 1024, 640, 960],
  ['hub-norfolk', `a deep-water seaport terminal with a large car carrier ship and a container ship at the quay, rows of new cars on the quay, gantry cranes, ${STYLE}`, 1024, 640, 960],
  ['hub-richmond', `a busy truck relay yard beside an interstate at dusk, rows of parked ${TRUCK}s under bright yard lights, a small terminal building, realistic photograph`, 1024, 640, 960],
  ['hub-baltimore', `a cross-dock warehouse beside a harbour with brick industrial buildings and cranes, semi-trailers at the docks, morning light, ${STYLE}`, 1024, 640, 960],
  ['hub-harrisburg', `aerial view of a big white distribution warehouse among rolling green Pennsylvania farmland and low hills, a river in the distance, trailers at the docks, ${STYLE}`, 1024, 640, 960],
  ['hub-boston', `a harbourside logistics terminal with a city skyline across the water, container cranes, a small box truck and a semi-trailer at the docks, crisp morning, ${STYLE}`, 1024, 640, 960],
];
const only = process.argv.slice(2);
for (const [id, prompt, w, h, keep] of shots) {
  if (only.length ? !only.includes(id) : existsSync(`${OUT}/${id}.jpg`)) continue;
  const [r] = await generatePictures({ prompt, w, h, seeds: [7], dir: OUT, say: () => {} });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', '-Z', String(keep), r.file, '--out', `${OUT}/${id}.jpg`], { stdio: 'ignore' });
  rmSync(r.file);
  console.log(id, 'done');
}
