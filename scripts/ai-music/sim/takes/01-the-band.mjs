// S01 · the-band in the Sim Sheet look (plan docs/ai-music-explained/plans/01-the-band-sim.md v2): front-on,
// orthographic, one slow push. A crowd of Spotify listeners streams into The Velvet Sundown's card (one, a few, then a
// flood on "climbs"), the counter racing to 987,412 by "listeners"; the bio on "bio", its marker on "never … AI"; the
// strike on "admits"; the tracks red on "every … songs"; the Suno tile lands by "called", its tag on "Suno".
import { take } from '../../../sff/kit.mjs';
export const BOARD = 'ai-music-explained-sim';

// the camera looks straight on: world x = frame x − 800, y = 450 − frame y; [frame x, frame y, visible height]
const VIEW = (fx, fy, H) => [fx - 800, 450 - fy, 0, 0, 0, 2400, 24, H];

export function build() {
  const X = take(BOARD, 'the-band'), { T, E, L } = X, k = (id, ch, t, v, e) => X.key(id, ch, t, v, e), go = X.go;
  X.node({ id: 'camera', type: 'camera', about: 'Front-on, orthographic: the whole sheet, one slow push towards the card.', at: { x: 0, y: 0, z: 0 }, params: { orbit: VIEW(800, 450, 900) } });
  X.node({ id: 'band', type: 'bandsim', about: 'Spotify listeners (left) streaming into The Velvet Sundown\'s artist card (centre), the dashboard (right), the bio above the card, the Suno app tile right of the tracks.', means: 'a band with almost a million listeners that turns out to be made by an app', at: { x: 0, y: 0, z: 0 },
    params: { first: [0.4, 1.45], trickle: [2.3, 4.2, 8], flood: [+(T('climbs') + 0.04).toFixed(2), +E('listeners').toFixed(2), 72], steady: [6.6, 16.2, 30], peak: 987412 } });

  const june = T('june'), two = T('two'), band = T('band'), velvet = T('velvet'), sundown = T('sundown'), spotify = T('spotify');
  const bio = T('bio'), swears = E('swears'), never = T('never'), ai = E('ai'), admits = T('admits'), admitsE = E('admits');
  const every = T('every'), songs = T('songs'), app = T('app'), suno = T('suno');

  // the camera: one slow push, the end view x 16–1590, y 12–898
  k('camera', 'orbit', 0, VIEW(800, 450, 900)); k('camera', 'orbit', L, VIEW(803, 455, 885), 'linear');
  k('band', 'clock', 0, 0); k('band', 'clock', L, L, 'linear');

  // 1 · June 2025; listener #1 (its trip is in the params); the band and its name
  go('band', 'june', june, june + 0.3, 0, 1, 'linear');
  go('band', 'year', two, two + 0.45, 0, 1, 'linear');
  X.beat(0.4, ['band'], 'one listener picks a song: the first trip, followed by the reticle');
  go('band', 'members', band, band + 0.45, 0, 4, 'linear');
  k('band', 'name', 0, 0); k('band', 'name', velvet, 0); k('band', 'name', velvet + 0.3, 1, 'eio'); k('band', 'name', sundown, 1); k('band', 'name', sundown + 0.3, 2, 'eio');
  X.beat(band, ['band'], 'the band: its members, then its name');

  // 2 · the flood on "climbs … listeners" (params); a swell on "spotify"; the listener rows step back
  X.beat(T('climbs'), ['band'], 'the flood: the counter races to 987,412 by "listeners"');
  k('band', 'pulse', 0, 0); k('band', 'pulse', spotify, 0); k('band', 'pulse', spotify + 0.25, 1, 'eout'); k('band', 'pulse', spotify + 0.6, 0, 'eio');
  go('band', 'spot', spotify, E('spotify'), 0, 1, 'eio');

  // 3 · the bio types on; its marker on "never … AI"
  go('band', 'quote', bio, bio + 0.36, 0, 1, 'eout');
  go('band', 'typed', bio + 0.02, bio + 0.62, 0, 1, 'linear');
  go('band', 'marker', never, ai, 0, 1, 'eio');
  X.beat(bio, ['band'], 'the bio: "Yes, we are a real band & we never use AI"');

  // 4 · "admits": the strike and the red tag; "every … songs": the tracks one by one, 26 / 26 with the sixth
  go('band', 'strike', admits, admitsE, 0, 1, 'eio');
  go('band', 'qred', admits + 0.05, admitsE, 0, 1, 'linear');
  X.beat(admits, ['band'], 'the claim struck in red');
  go('band', 'slots', every, songs, 0, 6, 'linear');
  X.beat(every, ['band'], 'every track turns red; AI-made songs 26 / 26');

  // 5 · the Suno tile lands by "called"; its tag on "Suno"; the arrows into the tracks
  go('band', 'tile', app - 0.19, app + 0.41, 0, 1, 'linear');
  go('band', 'sunoTag', suno, suno + 0.19, 0, 1, 'eout');
  go('band', 'arrows', suno + 0.04, suno + 0.39, 0, 1, 'linear');
  X.beat(app - 0.19, ['band'], 'where the songs came from: the Suno app, arrows into every track');

  const g = X.done('S01 staged by hand in the Sim Sheet look from plan docs/ai-music-explained/plans/01-the-band-sim.md v2 (scripts/ai-music/sim/takes/01-the-band.mjs). The first scene of the video: no transition in (a dissolve from nothing opened it on black).');
  g.dim = '3d';
  for (const n of g.instances) n.at = { x: 0, y: 0, z: 0, a: 1, rot: 0, sc: 1, ...(n.at ?? {}) };
  return { key: 'the-band@sim', graph: g };
}
