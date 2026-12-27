// Under the Hood, episode 5, Full-Stack: the storyboard, written by hand (2026-12-01). A ride nobody lost and nobody got:
// every part did what it was built to do, and the fault is between two of them. Told as a whodunit.
//
//     node scripts/uth/ep5-fullstack.mjs [--dry | --sheet]   (scripts/uth/series.mjs says what each does)
//
// The plan is docs/under-the-hood/ep5/plan.md. The look is not picked, so the pictures name things and events only.
import { BLOCK, CORNER, episode } from './series.mjs';

const CHAPTERS = [
  ['open', 'The complaint', '#D9614C'], ['suspects', 'Four alibis', '#6C7A89'], ['trace', 'One number', '#2F8F83'],
  ['gap', 'Twenty-eight seconds', '#D8A531'], ['until', 'Until', '#2F8F83'], ['close', 'Three pieces', '#22252B'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── THE COMPLAINT ─────────────────────────────
S('empty-corner', 'An empty corner', 'The empty corner', 'open', {
  hero: true,
  camera: ['A car waiting at an empty corner; then a phone somewhere dry', 'Level with the car', 'A slow drift along the car to the empty pavement', 'The video opens on the waiting car'],
  say: [
    'Nine minutes past six. The rain has stopped. A car is waiting at an empty corner.',
    'The rider has gone. Their phone told them there were no cars.',
    'Two minutes later it charges them five euros, for not being there.',
  ],
  see: [
    [0, 'From the first frame: car 551 at a curb on a wet, quiet street, its indicator blinking. On the pavement beside it nobody; only a faint triangle where a marker stood. 18:09:12.'],
    [1, "The triangle rider's phone in another place, under a roof: a map with no car on it, and a car sign crossed out.", 'phone'],
    [2, 'On the same phone a small slip slides up: −€5.00. 18:11:12. At the corner the indicator goes off, and the car pulls away.', 'charges'],
  ],
  onScreen: ['551', '18:09:12', '18:11:12', '−€5.00'],
  composition: 'The car in the middle and the empty pavement beside it; nothing else moves.',
  purpose: "The title's picture from the first frame: the ride arrived and nobody was there.",
  establishes: ['A ride that came to nobody, and a charge'],
  link: 'So here is the complaint.',
  keep: ['Rider 3360 (triangle), ride 9107, car 551', 'The rider is never seen leaving: the marker is simply not there'],
});
S('two-true-things', 'Two true things', 'The complaint', 'open', {
  camera: ['The phone, then the wall of lamps under the street', 'Straight on', 'Goes down through the pavement beside the car', "From the phone's screen into the block"],
  say: [
    'So here is the complaint. Your app told me there were no cars. Then it sent one, and charged me for it.',
    'Both halves are true. And in the whole system there is not one error. Every part did exactly what it was built to do.',
  ],
  see: [
    [0, 'Three states of one phone side by side, each with its time: the crossed-out car, 18:04:40; car 551, 18:09:12; −€5.00, 18:11:12.', 'complaint'],
    [1, 'The block lifts like a hood. Under it every piece with a lamp, and every lamp is on. A light runs along them, looking; it finds nothing. Between the pieces it is dark, and the light does not go there.', 'error'],
  ],
  onScreen: ['18:04:40', '18:09:12', '18:11:12', '−€5.00', '0'],
  composition: 'Three phones in a row; then the long row of lamps.',
  purpose: 'The puzzle: both statements hold, and nothing has failed.',
  assumes: ['The empty corner'],
  establishes: ['A fault without an error'],
  link: 'It has happened with more than five euros.',
  keep: ['The complaint itself is not written on screen: the three times say it'],
});
S('mars', 'Pound-seconds', 'Mars', 'open', {
  hero: true,
  camera: ['A spacecraft and a planet; then two programs with a number between them', 'Level with the craft, then straight on', 'Follows the craft in; stops on the number', 'The last lamp in the row becomes a light in the dark'],
  say: [
    'It has happened with more than five euros. In September nineteen ninety-nine, after nine months on the way, a spacecraft reached Mars, and was never heard from again.',
    'One program on the ground gave out its numbers in pound-seconds. The program that read them expected newton-seconds.',
    'Both programs ran. They did not mean the same thing by the same number.',
  ],
  see: [
    [0, "NASA's own picture of the Mars Climate Orbiter as a print; 23 SEPTEMBER 1999. Its track is drawn toward the planet, passes too low, and ends. NASA's real logo.", 'spacecraft'],
    [1, 'Two machines, one handing a slip to the other: the slip says 1.0. On the sender a unit, lbf·s; on the reader, N·s.', 'pound'],
    [2, 'The slip between the two: 1.0 on both sides, and under it 4.45. Both lamps are on.', 'same'],
  ],
  onScreen: ['23 SEPTEMBER 1999', 'lbf·s', 'N·s', '4.45'],
  composition: 'The track and the planet; then the one slip, large, between two small machines.',
  purpose: 'A real event with the same shape as the twist: two working parts, one number, two meanings.',
  assumes: ['A fault without an error'],
  establishes: ['Parts can agree on a number and not on what it means'],
  link: 'So look for this one.',
  keep: ["NASA's Mishap Investigation Board, Phase I: pound-seconds instead of newton-seconds, factor 4.45, root cause the ground file not in metric units", 'The written agreement between the two had named the unit; only that is claimed, nothing about blame', 'Nine months: launched 11 December 1998'],
});
S('the-gap', 'One ride, four places', 'Four places', 'open', {
  camera: ['The lifted block with four places in a row; the street above it; the row again', 'From above and a little to one side', 'Along the row, up to the street, and back down along one track', 'The slip drops back through the street'],
  say: [
    'It takes somebody who can look into every layer to find a mistake like that. The word is full-stack.',
    'There are two hundred like it that evening, all from the same minute. Follow one of them. One ride, and four places where it could have been lost.',
  ],
  see: [
    [0, 'The block is lifted. In a row: a phone; a line of slips; a building and its twin; a wall of lamps. Between them it is dark.', 'layer'],
    [1, 'The street from above: here and there a car stands at a corner with its indicator on, and nobody. 206. They go out, all but one.', 'two'],
    [1, 'One thin track with a triangle on it runs through all four places, and out to the empty corner.', 'places'],
  ],
  onScreen: ['206', '9107'],
  composition: 'Four places of the same size, and one thin track.',
  purpose: 'The promise: a search through the whole stack.',
  assumes: ['Same number, two meanings'],
  establishes: ['Four suspects'],
  link: 'First, the phone.',
  keep: ['The order: phone, line, building, lamps', 'It is not one ride: whoever tapped in the first half of the outage was told no after thirty seconds. Most tapped again and stayed; 206 left, and a car came. The video follows one of them'],
});

// ───────────────────────────── FOUR ALIBIS ─────────────────────────────
S('the-phone', 'Thirty seconds', 'The phone', 'suspects', {
  hero: true,
  camera: ['The triangle phone in the rain, close', 'Close', 'Does not move while the ring runs down', 'Stops on the first of the four'],
  say: [
    'First, the phone. Four minutes and ten seconds past six, in the middle of the storm, the rider taps. The screen says matching at once: it shows what it expects, and asks.',
    'Then it waits. After about ten seconds without news, people turn to something else; that has been known since the sixties. This phone gives it thirty, says there are no cars, and lets them go.',
    'Somebody chose those thirty seconds, and chose well. The phone is fine.',
  ],
  see: [
    [0, '18:04:10. The triangle phone: the button sinks, MATCHING stands there faint, a card with a triangle leaves, on it the key c41e. Logo React.', 'taps'],
    [1, 'A ring on the phone runs down, rain on the glass; a mark on it at 10 s, where the street behind comes into focus; on to 30 s. At the end: the car sign, crossed out. 18:04:40.', 'waits'],
    [2, 'The line of code it comes from, setTimeout(giveUp, 30_000), with a lamp beside it, on.', 'chose'],
  ],
  onScreen: ['18:04:10', 'MATCHING', 'Idempotency-Key: c41e', '10 s', '30 s', '18:04:40', 'setTimeout(giveUp, 30_000)'],
  composition: 'The ring, in the middle of the phone, is the only motion.',
  purpose: 'The first alibi: a timeout is kindness.',
  assumes: ['Four suspects'],
  establishes: ['The phone waits thirty seconds and lets go'],
  link: 'Next, the backend.',
  keep: ['Ten seconds is “about the limit for keeping the user\'s attention” (Nielsen, after Miller 1968)', 'It waits for the news of a car on the open line; the request itself was answered in 28 ms', 'Faint = expected, solid = known'],
});
S('the-line', 'It never forgets', 'The backend', 'suspects', {
  hero: true,
  camera: ['The card through a door and a gate, into a line', 'Level, along its way', 'Rides with the card and stops when it lies in the line', 'Leaves the phone with the card'],
  say: [
    'Next, the backend. The request came through the door and past the gate, and was answered in twenty-eight milliseconds: accepted. It was written into the queue, on disk, so that it could not get lost.',
    'Even a worker only gets a job on loan. Until it says done, the queue keeps the job, and would give it to someone else. It never forgets. The backend is fine.',
  ],
  see: [
    [0, 'The triangle card goes under a door, past a gate that looks at its seal, and lands as a slip in the line: 9107. Back up the way runs a 202, 28 ms. Logos NGINX, JWT, RabbitMQ.', 'door'],
    [1, 'A worker is given another slip, and its outline stays in the line; the worker goes dark, and the slip is solid in the line again. 9107 lies where it lay. A lamp, on.', 'loan'],
  ],
  onScreen: ['202', '28 ms', '9107'],
  composition: 'The slip is always in the middle; the machine passes round it.',
  purpose: 'The second alibi: a queue that keeps.',
  assumes: ['The phone let go'],
  establishes: ['A queue keeps a job until it is told that it is done'],
  link: 'Then the cloud.',
  keep: ['28 ms returns in twenty-eight', 'Logos in passing, as they are met: none of these are swaps for each other'],
});
S('the-building', 'Sixty-eight seconds', 'The cloud', 'suspects', {
  hero: true,
  camera: ['Two buildings, one on fire', 'Level', 'From the burning one to the other, down to its lowest floor', 'The line stands on a floor of a building'],
  say: [
    'Then the cloud. At four minutes past six, one of its buildings burned. The database moved to its twin in another, which takes about a minute. That night, sixty-eight seconds. Nothing was lost, and nothing was written twice.',
    'And when the twin came up, the workers did what they were built to do. They went through everything that had been waiting. The cloud is fine.',
  ],
  see: [
    [0, '18:04:00. Zone A glows and goes dark; Zone B and the lamp of a small third site agree that it is gone. A mark lifts off one heavy table and travels to its twin in Zone B; a clock runs to 68 s. 18:05:08. Logo AWS.', 'burned'],
    [1, 'The twin presses rows, one after another; the line shortens from the front. A lamp, on.', 'workers'],
  ],
  onScreen: ['18:04:00', 'ZONE A', 'ZONE B', '68 s', '18:05:08'],
  composition: 'Two buildings and one travelling mark.',
  purpose: 'The third alibi: a failover that loses nothing.',
  assumes: ['The job is kept'],
  establishes: ['The database was away for sixty-eight seconds, and everything was worked off afterwards'],
  link: 'And the people watching?',
  keep: ['18:04:00 to 18:05:08', 'It burns; it is never lightning'],
});
S('all-green', 'One of the good ones', 'The watchers', 'suspects', {
  camera: ['A wall of flat lines; one small green tick on it', 'Straight on', 'Closes in on the tick', 'The twin\'s last row becomes a point on a line'],
  say: [
    'And the people watching it all? Every line is flat. No errors. No failed rides. This one even counts as a success: requested, matched, car arrived.',
    'They count what went wrong, and nothing did. To the dashboards, it is one of the good ones.',
  ],
  see: [
    [0, 'A wall of lines, all flat, all green. In a row of finished rides, 9107 with three small ticks: a tap, a car, a curb. Logos Prometheus, Grafana.', 'success'],
    [1, 'The same three ticks; behind them, small, the empty corner with the car at it.', 'good'],
  ],
  onScreen: ['9107', '0'],
  composition: 'The three ticks, very large, and the corner seen through them.',
  purpose: 'The fourth alibi: what is measured is true, and misses it.',
  assumes: ['Everything was worked off'],
  establishes: ['A success in the numbers can be a failure on the street'],
  link: 'Four alibis.',
  keep: ['The numbers shown are correct'],
});
S('four-alibis', 'Four alibis', 'Four alibis', 'suspects', {
  camera: ['The four places with their lamps, the empty corner above', 'From above and a little to one side', 'Rises until all four are in the frame', 'The wall of lines shrinks into the row'],
  say: [
    'Four teams, four alibis, and a car at an empty corner.',
    'You could look at any one of these parts for a year, and never find it.',
  ],
  see: [
    [0, 'The four places with their four lamps, all on; above them, small, the car and the empty pavement.', 'alibis'],
    [1, 'A light goes into each place in turn, and comes out with nothing. Between the second place and the third a dark strip, where the light does not go.', 'year'],
  ],
  onScreen: [],
  composition: 'Four lit places, and the unlit strips between them.',
  purpose: 'The search has failed, because it looked inside.',
  assumes: ['Four alibis'],
  establishes: ['The fault is in none of the parts'],
  link: 'So stop looking at parts.',
  keep: ['The dark strips are between the places: the answer is in the picture before it is said'],
});

// ───────────────────────────── ONE NUMBER ─────────────────────────────
S('one-number', 'One number', 'A trace', 'trace', {
  hero: true,
  camera: ['One ride with a number on it, passing through four places', 'Level, beside it', 'Goes along beside the number, then looks at the notes from above', 'Out of a dark strip, with the track'],
  say: [
    'So stop looking at parts. Look at the ride. When it leaves the phone it is given a number, and everything that touches it writes down three things: that number, when it got the ride, and when it let go.',
    'The notes all go into one drawer, among millions of others, and nobody sorts them. But ask for the number, and they fall into place by themselves, one under the other, on one clock. That is a trace.',
  ],
  see: [
    [0, 'The triangle card leaves the phone with a line of type on it: traceparent: 00-0af76519…-b7ad6b71…-01. At each place it passes, a small note is written: the number, an arrow in, an arrow out.', 'number'],
    [1, 'From every place the notes drop into one drawer, mixed with millions of others. The number is asked for; its few notes lift out and settle as bars, one under the other, over a ruler of seconds. Logo OpenTelemetry.', 'fall'],
  ],
  onScreen: ['traceparent: 00-0af76519…-b7ad6b71…-01', '18:04', '18:05'],
  composition: 'One card in the middle; then five bars over one ruler.',
  purpose: 'The one look inside a tool: how a trace is made without anyone in charge of it.',
  assumes: ['The fault is in none of the parts'],
  establishes: ['Each part notes the number, in and out; put together they are one ride'],
  link: 'Read it.',
  keep: ["The number is the example from the W3C's own specification, shortened", 'Computers\' clocks differ by thousandths of a second, which is nothing here'],
});
S('two-bars', 'Two bars', 'Thirty and sixty-two', 'trace', {
  hero: true,
  camera: ['Two bars out of the five, over one ruler', 'Straight on', 'Runs along the ruler with the light', 'Comes down on two of the bars'],
  say: [
    'Here is the phone. It holds on for thirty seconds. And here is the queue. It holds on for sixty-two.',
    'Two bars that should end together. They do not.',
  ],
  see: [
    [0, 'Over the ruler, the phone\'s bar from 18:04:10 to 18:04:40; under it the line\'s bar from the same place to 18:05:12.', 'thirty'],
    [1, 'The other bars fade. A light runs along the ruler: at 18:04:40 the upper bar stops, and the lower one goes on.', 'together'],
  ],
  onScreen: ['18:04:10', '18:04:40', '18:05:12', '30 s', '62 s'],
  composition: 'Two bars, edge to edge, and nothing else.',
  purpose: 'The evidence, seen before it is explained.',
  assumes: ['A trace'],
  establishes: ['One part let go while another held on'],
  link: 'What lies between?',
  keep: ['18:04:10 + 30 s = 18:04:40; 18:04:10 to 18:05:12 = 62 s'],
});

// ───────────────────────────── TWENTY-EIGHT SECONDS ─────────────────────────────
S('twenty-eight', 'Nobody told the line', 'The twist', 'gap', {
  hero: true,
  camera: ['The space after the end of the upper bar', 'Straight on, close', 'Goes into the space and stays in it', 'Into the place where one bar ends'],
  say: [
    'The phone promised to wait thirty seconds. The queue promised to keep the job, and never said until when.',
    'The phone let go. Twenty-eight seconds later the twin came up, and the job was still there, as good as new.',
    'In twenty-eight milliseconds this ride was accepted. In twenty-eight seconds it was lost. The rider had stopped waiting, and nobody told the line.',
  ],
  see: [
    [0, 'On the upper bar, at its end, a small closed ring: 30 s. On the lower bar, at the same place, a ring that was never drawn.', 'until'],
    [1, 'The space between 18:04:40 and 18:05:08 lights: 28 s. In it the slip 9107 lies in the line, clean, its triangle bright; above it the corner, where the faint marker goes out.', 'Twenty-eight'],
    [2, 'Two rulers one over the other, 28 ms and 28 s; on the long one the phone, dark, and the slip moving up to the front of the line. No thread runs from the one to the other.', 'told'],
  ],
  onScreen: ['18:04:40', '18:05:08', '28 s', '28 ms'],
  composition: 'The empty space is the subject: it is the largest thing in the frame.',
  purpose: 'The twist: the fault is a promise without an end.',
  assumes: ['Two bars'],
  establishes: ['A timeout on one side and a queue on the other have to share an end'],
  link: 'The rest follows by itself.',
  keep: ['18:04:40 to 18:05:08 = 28 s', 'The marker goes out; it does not walk away'],
});
S('same-word', 'The same word', 'Matched', 'gap', {
  camera: ['The slip to a worker, to a car, to a charge', 'Level', 'Follows the slip out of the line and up to the street', 'The front of the line'],
  say: [
    'The rest follows by itself. A worker takes the job and gives it car five fifty-one. The news goes out on an open line, to an app that has been closed.',
    'Then the part that charges reads one word: matched. To the worker, matched means a car is taken. To the part that charges, it means a rider knows about it.',
    'The same word, two meanings. Nobody has seen an error yet.',
  ],
  see: [
    [0, '18:05:12. The slip is lifted off; a row is written, 9107 and 551. A dot runs out on a line toward the triangle phone, whose screen is dark, and stops at its edge.', 'news'],
    [1, 'One slip with status: "matched" on it, handed from a worker to a till. On the worker\'s side of it a car with a lock; on the till\'s side a phone with a tick.', 'matched'],
    [2, 'The till opens: −€5.00. Its lamp, and all the others, are green; for a moment the slip is the one of Mars, with 1.0 on both sides.', 'meanings'],
  ],
  onScreen: ['18:05:12', 'status: "matched"', '9107', '551', '−€5.00'],
  composition: 'The one slip, large, seen from both sides.',
  purpose: "The second half of the complaint, and the opening's event again: one word, two meanings.",
  assumes: ['Nobody told the line'],
  establishes: ['A word that crosses between parts needs one meaning'],
  link: 'So how is it fixed?',
  keep: ['No-show fee after two minutes at the corner: 18:09:12 + 2 min = 18:11:12', 'The word on the slip is code: status: "matched"'],
});

// ───────────────────────────── UNTIL ─────────────────────────────
S('until', 'Until', 'The deadline', 'until', {
  hero: true,
  camera: ['The card with a stamp on it, passing through the same places', 'Level, beside it', 'Rides with the card; stops when its ring is empty', 'Back to the phone, before the tap'],
  say: [
    'The fix is one word: until.',
    'The phone stamps on its request how long it will wait. The stamp goes with the ride, through the door, the code, the queue and the worker, and each of them takes off the time that it has held it. It is called a deadline.',
    'And when the phone gives up, it says so, with the same key: never mind. To the rider it no longer says there are no cars. It says what it knows: no answer in time.',
  ],
  see: [
    [0, 'The ring that was never drawn closes on the lower bar.', 'until'],
    [1, 'The triangle card with a small ring and a line of type on it, wait: 30 s. Past the door the call into the code says grpc-timeout: 29990m; the slip in the line says expiration: "29972", and goes on running down while it lies there: 20000, 10000, 0. It greys where it lies. Logos gRPC and RabbitMQ, each at its own place.', 'stamps'],
    [2, 'At the moment the ring on the phone is empty a second card leaves it, with the same key, c41e, and takes the first one out of the line.', 'key'],
    [2, 'On the phone the crossed-out car sign gives way to a clock that has run out.', 'knows'],
  ],
  onScreen: ['wait: 30 s', 'grpc-timeout: 29990m', 'expiration: "29972"', 'DELETE /rides', 'Idempotency-Key: c41e'],
  composition: 'The ring on the card is the subject in every place it passes.',
  purpose: 'The fix: the end of a promise travels with the request.',
  assumes: ['A promise without an end'],
  establishes: ['Deadlines travel and count down; giving up is a message'],
  link: 'Run the night again.',
  keep: ['A timeout is not a no: the crossed-out car of the-phone was a guess', 'Time left, not a time of day: clocks differ between machines (gRPC passes on what is left)', '30,000 − 10 ms to the door = 29,990; − 28 ms to the line = 29,972', 'grpc-timeout (with m for milliseconds) is a gRPC header, expiration is RabbitMQ\'s per-message expiry, a string of milliseconds', 'gRPC and RabbitMQ are not swaps: one for calls, one for a line'],
});
S('run-it-again', 'The night again', 'Again', 'until', {
  hero: true,
  camera: ['The whole night once more, fast, in one move', 'From above and a little to one side', 'One pass from the tap to the corner, without stopping', 'Pulls back from the greyed slip to the whole block'],
  say: [
    'Run the night again. The building burns. The phone waits thirty seconds, says there was no answer, and takes its request back.',
    'Suppose that message is lost in the rain. The twin comes up, the line starts to move, and when the turn of this job comes, there is no time left on its stamp. It is dropped.',
    'Nobody drives to the corner. And nobody is charged for not being there.',
  ],
  see: [
    [0, '18:04:00, 18:04:10, 18:04:40, each as its place lights: the glow, the tap, the clock that has run out; the second card sets out from the phone.', 'burns'],
    [1, 'The second card does not arrive. 18:05:08: the mark reaches the twin; the slip comes to the front of the line, its ring empty, and falls away.', 'lost'],
    [2, 'The corner at 18:09:12: wet, empty, quiet. Car 551 passes through the frame with its roof light on, and stops further on, at a round marker.', 'corner'],
  ],
  onScreen: ['18:04:00', '18:04:10', '18:04:40', '18:05:08', '18:09:12'],
  composition: "The opening's framing of the corner, this time with nothing in it.",
  purpose: 'The fix, seen: the same night without the fault.',
  assumes: ['Deadlines'],
  establishes: ['The same events, harmless'],
  link: 'Why had nobody fixed it?',
  keep: ["The opening's corner, frame for frame"],
});
S('five-small-changes', 'Five small changes', 'The cut', 'until', {
  camera: ['The four places from the side, and one line going down through all of them', 'Level, from the side', 'Down the line, stopping at each of five small cuts', "From the corner, straight down"],
  say: [
    'Count what that took. A stamp in the app, and an honest sentence. A line in the code that passes it on. An expiry in the queue. A check before anyone is charged. And on the wall one more line, for cars that came to nobody.',
    'Five small changes, an afternoon each. None of them does anything without the others.',
  ],
  see: [
    [0, 'One thin line goes down through the phone, the code, the queue, the till and the wall; at each a single line of type is set in as it is named, and lights. On the wall a new line appears, and stands at 206.', 'stamp'],
    [1, 'The five light together. One goes out, and the thin line is dark from there on down. It comes back.', 'none'],
  ],
  onScreen: ['wait: 30 s', 'grpc-timeout', 'expiration', 'if (ride.told)', 'arrived_unmet_total 206'],
  composition: 'One line from the top of the frame to the bottom, five lights on it.',
  purpose: 'What full-stack work looks like: one narrow cut through everything.',
  assumes: ['The fix'],
  establishes: ['A fix between parts touches every part a little'],
  link: 'Who makes a change like that?',
  keep: ['The new line on the wall is the watchers\' alibi, closed'],
});
S('who-owns-it', 'Who owns the gap', 'Full-stack', 'until', {
  camera: ['The four places and the dark strips between them', 'From above and a little to one side', 'Along the strips, not the places', 'Swings up from the side to look down on the row'],
  say: [
    'No team was wrong, so no team would ever have fixed it. The thirty seconds belong to one of them, the sixty-eight to another. The gap belonged to nobody.',
    'That is what full-stack means. Somebody who owns the space between the parts.',
  ],
  see: [
    [0, 'The four places, each in its own light; 30 s hangs in one, 68 s in another. The strip between them is dark.', 'gap'],
    [1, 'The strips light, one after another, and a line runs through all of them, from the phone to the corner.', 'space'],
  ],
  onScreen: ['30 s', '68 s', '28 s'],
  composition: 'The strips are in focus; the places are only their edges.',
  purpose: 'The thesis: full-stack is the space between.',
  assumes: ['Five changes in five places'],
  establishes: ['Full-stack means owning what is between the parts'],
  link: 'And it says something about day one.',
  keep: ['Nothing is said against specialists'],
});

// ───────────────────────────── THREE PIECES ─────────────────────────────
S('count-the-gaps', 'Count the gaps', 'Thirty or three', 'close', {
  hero: true,
  camera: ['All of the night\'s pieces with a line between any two; then three of them', 'From above', 'Backs off as the lines are drawn; comes close again on the three', 'The strips become lines'],
  say: [
    'It also tells you something about the first day. Count the pieces of tonight: thirty or so. Any two of them can disagree about something. That is more than four hundred places for a ride to fall.',
    'On launch night there were fifty riders, twelve cars, and three pieces. One program, one database, and one button that ships it. Three places.',
    'Every box you add solves one problem, and makes promises to all the others.',
  ],
  see: [
    [0, 'Thirty pieces on a ring, unlabelled; lines drawn from each to each until the middle is a web: 435.', 'disagree'],
    [1, 'The same street on a dry evening: fifty markers, twelve cars. Under the block three pieces, a triangle of three lines between them: 3.', 'launch'],
    [2, 'A fourth piece is set down, and three lines at once run to it; a fifth, and four.', 'add'],
  ],
  onScreen: ['30', '435', '50', '12', '3'],
  composition: 'The web fills the frame; then three pieces stand in the same space.',
  purpose: 'The lesson for anyone starting: gaps grow faster than parts.',
  assumes: ['The space between the parts'],
  establishes: ['n pieces, n × (n − 1) / 2 gaps: start with few'],
  link: 'Back to the corner.',
  keep: ['30 × 29 / 2 = 435; 3 × 2 / 2 = 3', 'Not a claim that small is always better: every box solves a problem'],
});
S('the-promise', 'Until when', 'Close', 'close', {
  hero: true,
  camera: ['The corner, dry, with a triangle standing on it', 'Level with the street', 'Settles, and does not move as the block comes down', 'Down from the three pieces to the street'],
  say: [
    'The five euros were paid back. The rider never heard about the fire, or the queue, or the twin.',
    'The parts are the easy half. A system is what they promise each other, and until when.',
  ],
  see: [
    [0, "Another evening, dry. The triangle marker on its corner; on its phone a small slip, +€5.00, and a car that is coming.", 'paid'],
    [1, 'The car at the curb; under it, through the last of the gap, the pieces and the thin closed rings between them. The block lowers like a hood.', 'promise'],
  ],
  onScreen: ['+€5.00'],
  composition: "The opening's corner, with someone there.",
  purpose: "The opening's picture, resolved.",
  assumes: ['The whole video'],
  establishes: ['A system is promises with an end'],
  link: 'Ends on the closed street.',
  keep: ['The same corner and framing as empty-corner'],
});

await episode({
  n: 5, id: 'uth-5-fullstack', chapters: CHAPTERS, scenes,
  title: 'Every Part Worked. The Ride Still Vanished.',
  kicker: 'a whodunit with four alibis: the fault is between the parts',
  lede: 'A car waits at an empty corner. The rider was told there were no cars, then charged for not being there, and in the whole system there is not one error. The search goes through the phone, the backend, the cloud and the people watching; each has an alibi, and each alibi is good. Only a trace of that one ride shows it: the phone had promised to wait thirty seconds, the queue had promised to keep the job, and nobody had said until when.',
  entities: [
    CORNER, BLOCK,
    { id: 'rider-triangle', name: 'Rider 3360', means: 'a triangle marker that stands still on its corner; gone at 18:04:40', states: ['there', 'faint', 'not there'] },
    { id: 'car-551', name: 'Car 551', means: 'the car that is sent to nobody' },
    { id: 'card', name: 'The triangle card', means: "the ride request, 9107, with its number and, once fixed, its ring", states: ['without a ring', 'with a ring that runs down'] },
    { id: 'places', name: 'The four places', means: 'the phone, the line, the building and its twin, the wall of lamps', states: ['lamp on'] },
    { id: 'strips', name: 'The dark strips', means: 'the space between the places: where the fault is' },
    { id: 'bars', name: 'The bars', means: 'a trace: what held the ride, from when to when, on one ruler' },
    { id: 'mars-slip', name: 'The slip', means: 'one number or word handed from one part to another, seen from both sides; a true event in 1999' },
    { id: 'ring', name: 'The ring', means: 'how long a promise lasts', states: ['never drawn', 'running down', 'empty'] },
    { id: 'web', name: 'The web', means: 'every pair of pieces: 435 lines, or 3' },
  ],
  production: {
    heroShots: [
      { title: 'The empty corner', text: 'empty-corner, run-it-again, the-promise: one framing three times, with a car and nobody, with nothing, with a rider.' },
      { title: 'The slip from both sides', text: 'mars and same-word: one thing that two parts read differently.' },
      { title: 'Four lamps', text: 'four-alibis: everything lit, and the dark strips between.' },
      { title: 'The notes fly together', text: 'one-number: a few notes out of one drawer become bars on one ruler.' },
      { title: 'The space', text: 'twenty-eight: the emptiness between two bars, larger than the bars.' },
      { title: 'The web', text: 'count-the-gaps: 435 lines, then three.' },
    ],
    continuity: [
      'Triangle is rider 3360, ride 9107, car 551: never told apart by colour alone.',
      '18:04:00 the fire, 18:04:10 the tap, 18:04:40 the phone lets go, 18:05:08 the twin writes, 18:05:12 car 551 is given, 18:09:12 it arrives, 18:11:12 the fee.',
      'Every lamp stays on from two-true-things to same-word.',
      'The dark strips are in every picture of the four places, from the-gap on.',
      'A ring that is closed is a promise with an end; the one on the line is missing until the scene until.',
    ],
    openQuestions: ['LOOK: not picked.', "NASA's picture of the spacecraft: free to use with credit, to be collected.", 'VOICE: nothing spoken yet. Check pound-seconds, newton-seconds, five fifty-one on the first run.', "NUMBERS are illustrative except the Mars Climate Orbiter's."],
  },
  newTo: ['A timeout as a promise', 'A job that is kept until it is acknowledged', 'A trace, and how to read one', 'A deadline that travels with a request', 'A word that means two things in two parts', 'Why gaps grow faster than parts'],
  brief: {
    topic: 'What full-stack means, told as one lost ride: client timeouts, queues that keep work, database failover, dashboards that count successes, distributed traces, deadlines that travel with a request, cancellation, shared meanings, and how gaps grow with the number of parts.',
    objective: 'The viewer can explain how a system can fail while every part of it works, read a simple trace, say what a deadline is and why it has to travel with the request, and why a small system has fewer places for that to happen.',
    minutes: 7,
    hook: { mode: 'supplied', text: 'Nine minutes past six. The rain has stopped. A car is waiting at an empty corner. The rider has gone. Their phone told them there were no cars. Two minutes later it charges them five euros, for not being there.' },
    notes: ['A WHODUNIT: four places, four alibis, all of them good. The answer (the dark strips between the places) is in the picture from the-gap on, and said only in twenty-eight.', 'ONE TWIST, LAST: the phone let go, the queue held on, and nobody had said until when. The real event (Mars Climate Orbiter) is the same fault: a number without an agreed meaning.', 'NOT A RECAP: nothing is explained that needs another video, and no other video is mentioned.', 'NAMED ALOUD: full-stack, queue, trace, deadline. On screen only: traceparent, grpc-timeout, expiration, setTimeout(giveUp, 30_000), status: "matched".'],
    facts: [
      { statement: 'Mars Climate Orbiter, lost 23 September 1999: ground software gave impulse data in pound-seconds where newton-seconds were expected (factor 4.45); the root cause was the failure to use metric units in the ground software file "Small Forces"; the interface specification had defined the unit.', source: 'NASA, Mars Climate Orbiter Mishap Investigation Board Phase I Report, November 1999', status: 'checked' },
      { statement: 'Launched 11 December 1998: nine months on the way.', source: 'NASA', status: 'checked' },
    { statement: '“10 seconds is about the limit for keeping the user\'s attention focused on the dialogue”; the advice goes back to Miller, 1968.', source: 'Nielsen Norman Group, Response Times: The 3 Important Limits', status: 'checked' },
    { statement: 'A consumer acknowledges a delivery; what is not acknowledged is requeued when the connection is lost.', source: 'rabbitmq.com, Consumer Acknowledgements', status: 'checked' },
      { statement: 'gRPC propagates a deadline by converting it to a timeout from which the time already elapsed has been deducted, because clocks on two servers may differ.', source: 'grpc.io, Deadlines', status: 'checked' },
      { statement: 'RabbitMQ: a per-message expiration can be set, as a string of milliseconds; consumers do not have expired messages delivered to them.', source: 'rabbitmq.com, Time-To-Live and Expiration', status: 'checked' },
      { statement: 'traceparent: version, trace id, parent id, flags; every tracing tool must propagate it. The example on screen is the specification\'s own.', source: 'W3C Trace Context', status: 'checked' },
      { statement: '18:04:10 + 30 s = 18:04:40; 18:04:40 to 18:05:08 = 28 s; 18:04:10 to 18:05:12 = 62 s; 30 × 29 / 2 = 435; 3 × 2 / 2 = 3.', source: 'Calculation', status: 'checked' },
    ],
    leaveOut: ['What each layer does in itself', 'Service meshes and sagas', 'Contract testing', 'Hiring, roadmaps and which to learn first'],
    check: { question: 'Nothing failed, and the ride was still lost. What had the phone and the queue each promised, and what was missing?' },
  },
});
