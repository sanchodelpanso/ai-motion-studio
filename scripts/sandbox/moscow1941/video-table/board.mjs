// "Take Moscow away": scenes 1 and 2 (docs/sandbox/moscow-1941/plan.md).
//     node scripts/sandbox/moscow1941/video/board.mjs [--dry]
import { buildScenes, importBoard } from '../../../hand-board.mjs';
const ID = 'moscow-1941', CHAPTERS = [['open', 'Take Moscow away', '#A8483A'], ['trust', 'Can we trust it?', '#C79A45']];
const scenes = [{
  id: 'take-moscow-away', title: 'Take Moscow away', short: 'Cold open', chapter: 'open', hero: true, assumes: [],
  camera: ['A cardboard map of the eastern front on a dark table', 'Front-on from above, constant', 'Push in to Moscow, then pull back', 'Opens the video'],
  say: [
    'Autumn, nineteen forty-one. City after city falls, and the German army closes in on Moscow. Then it stops.',
    'So what if it hadn\'t? We rebuilt that war as a machine. Every army, every factory, every railway. And look where the railways meet.',
    'Now we reach in, and take Moscow away.',
    '[seed:481204] We ran what happens next more than sixteen hundred times. The first thing to break isn\'t the army.',
    { pause: 'The queues reach back down every line.', seconds: 0.35 },
    '[emotion:slow] [seed:481202] It\'s the trains.',
    { pause: 'Red lamps blink along the cut lines.', seconds: 0.5 },
    '[emotion:slow] [seed:481203] And in the end, it changes who gets to Berlin.',
    { pause: 'Both fronts stand at Berlin; the table goes dark.', seconds: 0.6 },
  ],
  see: [
    [0, 'The date runs from September to 3 December; slate sweeps over the red regions in the order the run took them, the four panzer groups roll and towers of counters follow.', 'Autumn'],
    [0, 'Everything stops one region short of Moscow\'s lit skyline.', 'stops'],
    [1, 'The counters hop, a wave across the front.', 'army'], [1, 'Chimneys rise on the industrial regions.', 'factory'], [1, 'The lines light up and trains start to flow.', 'railway'], [1, 'The lines into Moscow brighten: nine of them meet there.', 'meet'],
    [2, 'The whole Moscow region with its skyline rises out of the map and leaves a hole.', 'take'],
    [3, 'The skyline goes dark.', 'ran'], [3, 'Trains brake and back up down every line into the hole.', 'break'], [5, 'The nine cut lines blink red.', 'trains'], [7, 'Pull back to Berlin: two fronts, one from the east and one from the west, run at it.', 'Berlin'],
  ],
  onScreen: ['MOSCOW', 'BERLIN', 'the date'], purpose: 'One picture of the whole question: a map with its capital lifted out, and where to look.',
  establishes: ['Red = Soviet, slate = German', 'Lit trains = a working railway', 'The hole'], link: 'First: is the machine any good?', keep: ['The map, the date plate and the hole stay for the whole film'],
}, {
  id: 'can-we-trust-it', title: 'Can we trust it?', short: 'The test', chapter: 'trust', hero: true, assumes: ['Red = Soviet, slate = German', 'The hole'],
  camera: ['The same war table, then 3,000 of them', 'Front-on from above, constant', 'Into the front, down to the sliders, back until the map is one card of 3,000, into one card', 'Carries on from the last frame of the cold open'],
  say: [
    'Before we trust any of that, put Moscow back. A machine like this has to pass one test first. Can it replay the war that really happened?',
    'This is its best run, on the first of December, nineteen forty-one. And this is where the real front stood.',
    'Sixty-six places to get right. It gets sixty-five. The one it misses is Tikhvin, a railway town the Germans held for a month. Over the whole war, it\'s wrong about one place in six.',
    'And some things nobody knows. How far a truck could haul supplies. How much a country can take before it breaks. So we change those numbers, and run the whole war again. Three thousand times.',
    '[seed:481205] Some of those wars go wrong. The Soviet Union breaks, Japan attacks, or it\'s all over too soon. None of that happened. So those go.',
    'We keep only the wars where Moscow holds, and Germany falls about when it really did. Those machines have passed the test. Now we can change something.',
    { pause: 'The camera settles on one card.', seconds: 1.7 },
  ],
  see: [
    [0, 'The city drops back into its hole with a ring of dust; its windows come on.', 'back'], [1, 'The date plate reads 1 DECEMBER 1941.', 'December'], [1, 'A gold cord draws itself along the real front, north to south.', 'real'],
    [2, '66 pins drop in a wave over the map.', 'Sixty-six'], [2, 'Their heads light, all but one.', 'sixty-five'], [2, 'Push in: the cord loops round one red region, plate TIKHVIN.', 'Tikhvin'], [2, 'One pin in six goes out.', 'wrong'],
    [3, 'A row of brass sliders, one for each number in the model; one rises and lights: TRUCK RANGE.', 'truck'], [3, 'A second: BREAKING POINT.', 'breaks'], [3, 'All the sliders move.', 'change'], [3, 'The table shrinks to one card among 3,000, each a real run, each playing its own war.', 'again'],
    [4, 'The cards where the USSR broke rise and glow.', 'breaks'], [4, 'Then those where Japan attacked.', 'Japan'], [4, 'Then those that ended too early.', 'soon'], [4, 'All of them tip and fall into the dark; the counter runs from 3,000 to 1,679.', 'go'],
    [5, 'The cards left slide together; one amber light on each: Moscow.', 'Moscow'], [5, 'The camera goes down to one card.', 'change'],
  ],
  onScreen: ['1 DECEMBER 1941', 'TIKHVIN', 'TRUCK RANGE', 'BREAKING POINT', '3,000 WARS to 1,679 WARS'], purpose: 'A machine earns the right to answer "what if" only by replaying what happened; and where it is weak.',
  establishes: ['A card = one whole war', 'Amber dot = Moscow held', 'The breaking point is a number nobody knows'], link: 'Next: could Germany have taken Moscow at all?', keep: ['The cards left'],
}];
const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 152 });
const doc = {
  version: 1, id: ID, title: 'We Took Moscow Out of WW2', kicker: 'A simulation of the eastern front, run live', lede: 'Take Moscow out of the 1941 war and watch what actually breaks.',
  source: 'Written by hand on 2026-12-17 from docs/sandbox/moscow-1941/plan.md; figures from scripts/sandbox/moscow1941/RESULTS.md.', duration, legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])), chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })), scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};
if (process.argv.includes('--dry')) { for (const s of built) console.log(s.id.padEnd(18), (s.end - s.start).toFixed(1)); console.log('total', duration); }
else await importBoard(doc, CHAPTERS, words);
