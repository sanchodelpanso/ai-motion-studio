// Under the Hood, episode 1, Backend: the storyboard, written by hand (2026-12-01). The whole backend met by following
// one tap in a storm; two riders are promised the same car, and one row in a database decides.
//
//     node scripts/uth/ep1-backend.mjs [--dry | --sheet]   (scripts/uth/series.mjs says what each does)
//
// The plan is docs/under-the-hood/ep1/plan.md. The look is not picked, so the pictures name things and events only.
import { episode } from './series.mjs';

const ID = 'uth-1-backend';
const CHAPTERS = [
  ['open', 'One car', '#22252B'], ['door', 'Who is asking', '#2F8F83'], ['find', 'Where the cars are', '#D8A531'],
  ['wait', 'Nobody waits', '#6C7A89'], ['race', 'Who gets it', '#D9614C'], ['under', 'What it stands on', '#4A5560'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── ONE CAR ─────────────────────────────
S('two-taps', 'Two taps, one car', 'Two taps', 'open', {
  hero: true,
  camera: ['A street corner in the rain: two rider markers on the pavement, one free car at the far end of the street', 'From above and a little to one side', 'A slow push toward the two phones, then along the two lines down the street to the one car', 'The video opens here, already raining'],
  say: [
    'A wet Friday, just before six. Two strangers on one corner ask for a ride, twelve milliseconds apart.',
    'Both phones light up with the same promise: car seven-fourteen, three minutes away.',
    'There is only one car seven-fourteen.',
  ],
  see: [
    [0, 'From the first frame: the corner in the rain, two rider markers standing on it, a square one (7103) and a round one (4821), and far down the street a single car with its roof light on. Only the rain moves.'],
    [0, 'A phone stands up beside each marker. The square rider\'s button sinks first; a breath later the round rider\'s. A small tag between the two presses: 12 ms.', 'twelve'],
    [1, 'The same card opens on both phones in the same moment: a car, 714, 3 MIN.', 'promise'],
    [1, 'From each phone a line runs down the street toward the car.', 'three'],
    [2, 'Both lines reach the car and lock onto the same rear door, one on top of the other, and stay.', 'only'],
    [2, 'Along the foot of the curb, under the two markers, a hair-thin seam of light.', 'seven-fourteen'],
  ],
  onScreen: ['7103', '4821', '12 ms', '714 · 3 MIN'],
  composition: 'The two phones in the middle and largest; then the one door with two lines on it, alone in the frame.',
  purpose: 'The title\'s picture in the first seconds: two riders, one car, and both were promised it.',
  establishes: ['Two riders ask for a ride almost together', 'A badly built backend can promise one car twice'],
  link: 'It sounds like a small mistake.',
  keep: ['This is the evening as it goes when one thing is wrong: the-question takes it back before the tap, and tonight neither phone is promised 714 at first', 'The seam of light is the block, not yet lifted: the thumbnail\'s picture, teased', 'The square rider (7103) taps first: it pays off in who-tapped-first', '4821 is round and 7103 is square everywhere, so they can be told apart without colour', 'Two lines on one door: the picture of the race, shown again in both-free'],
});
S('flexcoin', 'The bank that closed', 'Flexcoin', 'open', {
  hero: true,
  camera: ['One ledger row with a stack of coins on it', 'Straight on', 'Holds close on the row while requests arrive; backs off as the coins pour out', 'The double line on the car door folds into the ledger row'],
  say: [
    'The same mistake once closed a bank.',
    'On the second of March, twenty fourteen, thousands of requests reached a bitcoin bank called Flexcoin at the same moment, all moving the same coins.',
    'Each one checked the balance before the others had changed it. Eight hundred ninety-six bitcoins left through that gap, and Flexcoin closed its doors.',
  ],
  see: [
    [0, 'The two lines on the car door fold together into one row of a ledger: BALANCE, and a small stack of coins standing on it.'],
    [1, 'A plain typeset slip: FLEXCOIN · 2 MARCH 2014.', 'second'],
    [1, 'A wall of identical request cards reaches the row in one instant, edge to edge.', 'thousands'],
    [2, 'Every card reads the row at once. A copy of the same coin stack lifts off with each of them; the row itself has not changed.', 'checked'],
    [2, 'The copies pour out to the side and pile up while a counter runs to 896 BTC. Only then does the row drop, past zero.', 'left'],
    [2, 'A shutter comes down over the ledger.', 'closed'],
  ],
  onScreen: ['FLEXCOIN · 2 MARCH 2014', 'BALANCE', '896 BTC'],
  composition: 'The one row in the middle; the crowd of cards comes to it from every side.',
  purpose: 'A real event with stakes: the same bug as the twist.',
  establishes: ['Many requests that read before any of them writes can all be given the same thing'],
  link: 'Back to the corner: how is it kept from happening tonight?',
  keep: ['Only the company\'s own figures; no invented motive, no balance figure on the row', 'A typeset slip of ours, never a faked page', 'This row comes back in both-free', 'Short on purpose: the hood has to be up before 0:45'],
});
S('the-question', 'Under the street', 'The question', 'open', {
  hero: true,
  camera: ['The curb with its seam of light, then the lifted block; the whole city; the corner again', 'From above and a little to one side', 'Stops at the lifted edge, rises from the corner to the city, and comes back down to the edge', 'The shutter becomes the dark face of the same curb'],
  say: [
    'What decides who gets that car is under the street. It is called a backend.',
    'One thing wrong in it, and two strangers are promised the same car. Tonight a hundred eighty thousand people want one of fifty thousand, most of them in the same minute.',
    'So how does it give one car to exactly one of them, before anyone gives up? Follow one tap all the way down. You will meet nearly everything people mean by backend, each piece at the moment something breaks without it.',
  ],
  see: [
    [0, 'The seam of light under the curb widens. The whole block lifts at one edge, like the hood of a car. Under the street there is light, and machinery.', 'under'],
    [0, 'A glimpse along the inside, nothing named yet: a door, a box, a wall of lights, a long line, one small table at the far end.', 'backend'],
    [1, 'On the lifted street the two lines let go of the car and run back into the phones; both cards close, and both buttons stand up again: the evening is back before the taps. 17:59.', 'strangers'],
    [1, 'The camera rises off the corner: the street is one of thousands. The city fills with moving car lights and standing markers; two counters settle: 180,000 RIDERS, 50,000 CARS.', 'hundred'],
    [2, 'Out of all of them the round marker stays lit, and one line from it to one car, with a question mark where the two lines met.', 'exactly'],
    [2, 'The camera drops back to the corner, to the lifted edge, and stops with its light on the round marker\'s phone.', 'down'],
  ],
  onScreen: ['17:59', '180,000 RIDERS', '50,000 CARS', '?'],
  composition: 'The lifted block fills the frame; then one marker in the middle of a whole city.',
  purpose: 'The promise of the title in the first forty-five seconds: one tap, the whole backend, under the street; and the question of the video with its scale.',
  assumes: ['Two riders, one car'],
  establishes: ['The machine is under the street', 'The opening was what happens when one thing is wrong; tonight starts now', 'Each part comes when something breaks without it'],
  link: 'The tap goes in.',
  keep: ['The hood is up, and the word backend is said, before 0:45', 'The evening visibly goes back before the taps: the promise of the opening is not tonight\'s, so no phone has to take it back', 'The lifting block is the series\' signature move; it closes the video in final-answer', 'The glimpse shows the five places in their final order'],
});

// ───────────────────────────── WHO IS ASKING ─────────────────────────────
S('the-request', 'A few hundred bytes', 'The request', 'door', {
  camera: ['The round rider\'s phone, then the card that leaves it', 'Close, level with the phone', 'Follows the card down through the pavement', 'Travels from the lifted edge to the phone above it'],
  say: [
    'The tap leaves the phone as a few hundred bytes: a ride, from this corner, for rider four eight two one.',
    'A few milliseconds later it arrives at the company\'s machines, together with everything else anyone sent in that moment.',
  ],
  see: [
    [0, 'The button on the round rider\'s phone sinks and turns into a small card that leaves the screen: POST /rides, and under it from: 52.517, 13.389 and rider: 4821, each line writing itself as it is said.', 'bytes'],
    [1, 'The card drops through the pavement into the space under the block and joins a river of other cards, all running the same way.', 'arrives'],
  ],
  onScreen: ['POST /rides', 'from: 52.517, 13.389', 'rider: 4821'],
  composition: 'The card in the middle of the frame, large enough to read all its lines.',
  purpose: 'What a tap is once it leaves the phone.',
  establishes: ['A request is a small message with a method, an address and some fields'],
  link: 'It is not alone in there.',
  keep: ['The round card keeps its round mark all the way to the row'],
});
S('one-door', 'One door', 'Reverse proxy', 'door', {
  hero: true,
  camera: ['The corner crowded with blank markers, then the river below it and the door across it', 'From above on the street; level with the river below', 'Street, down to the door, through it, and back up to the corner at the end', 'The camera passes up through the pavement with the river\'s noise'],
  say: [
    'Not all of it comes from riders. A script on a rented machine is asking for thousands of rides a second, and every fake request takes a turn that a real one was waiting for.',
    'So nothing from outside reaches the servers directly. It all comes through one door, a reverse proxy: NGINX, Envoy or Kong.',
    'The door undoes the encryption, reads the address on each request, and sends rides one way and payments another.',
    'It also counts. Ask too often and you get four twenty-nine, too many requests. Up on the street, a crowd that was never there disappears.',
  ],
  see: [
    [0, 'On the corner hundreds of identical blank markers appear on the pavement until the two real ones cannot be seen.', 'script'],
    [0, 'Below, the same thing: blank cards flood the river straight into three open ports. The round card is stuck behind them.', 'turn'],
    [1, 'One door drops across the river. The open ports behind it close. Everything now passes under it, one card at a time.', 'door'],
    [1, 'Three real logos float in over the door and leave: NGINX, Envoy, Kong.', 'NGINX'],
    [2, 'A sealed card opens as it passes. Its address line lights: /rides turns left, /payments turns right, /map goes on.', 'reads'],
    [3, 'A counter over the door ticks per sender. The blank sender\'s count runs away, and its cards bounce back marked 429.', 'counts'],
    [3, 'The corner: the blank markers go out row by row. The round and the square marker stand alone again.', 'street'],
  ],
  onScreen: ['/rides', '/payments', '/map', '429'],
  composition: 'The door in the middle with the river running at it; the corner fills the frame before and after.',
  purpose: 'The first job: one way in, that sorts, opens and turns away.',
  assumes: ['What a request is'],
  establishes: ['A reverse proxy is the single public door: it ends the encryption, routes by address and limits how often anyone may ask'],
  link: 'The two that got through still have to say who they are.',
  keep: ['NGINX, Envoy and Kong are swaps for one another', 'Encryption ends (is terminated) at the door', '429 = asked too often'],
});
S('who-are-you', 'Two different questions', '401 and 403', 'door', {
  hero: true,
  camera: ['A gate behind the door with two cards waiting at it', 'Close, straight on', 'Holds on the gate; looks up to the street for a moment at each refusal', 'Follows the round card on from the door'],
  say: [
    'The next question is who is asking. The message says rider four eight two one, but anyone can type a number.',
    'So when you signed in, the app was given a token, often a JWT: your number and your role, sealed with a signature only the company can make. From here on, only the sealed number counts.',
    'No token, or a broken seal, and the answer is four-oh-one. I don\'t know who you are.',
    'Then comes a different question. A rider with a perfect seal asks to accept trips as a driver. The answer is four-oh-three. I know exactly who you are, and no.',
    'Who you are is called authentication. What you may do is authorization.',
  ],
  see: [
    [0, 'Two cards stop at the gate. Both say 4821. One came from the round rider; the other from a blank marker that has just written the number on itself.', 'anyone'],
    [1, 'The round card turns over: a token is clipped to its back, sub 4821, role rider, closed with a seal. The other card\'s back is empty.', 'token'],
    [1, 'On the front the typed line, rider: 4821, is struck out and falls away; sub: 4821 in the seal stays lit.', 'counts'],
    [2, 'The gate holds each back to a light. The empty one drops off, 401, and on the corner the blank marker goes out.', 'four-oh-one'],
    [3, 'A third card with a whole seal, role rider, asks for /driver/accept. The seal lights, and the gate stays shut: 403.', 'different'],
    [3, 'On the street the same thing: a rider\'s marker at a car\'s driver side, and the door does not open.', 'driver'],
    [4, 'The two refusals side by side: 401 under a broken seal, 403 under a whole one.', 'authentication'],
  ],
  onScreen: ['sub: 4821', 'role: rider', '401', '/driver/accept', '403'],
  composition: 'The card being checked is the largest thing; the seal is readable.',
  purpose: 'The second job, as two questions that beginners run together.',
  assumes: ['The door'],
  establishes: ['401 = not known; 403 = known and not allowed', 'A signed token lets the server trust who is asking without looking it up'],
  link: 'The round card is through the gate.',
  keep: ['From here to the row the rider is the token\'s sub: the field typed in the message (the-request) is dropped and never comes back on the card', 'The seal is whole in the 403 case and missing in the 401 case', 'A token is a pass the server checks, not a password'],
});
S('the-code', 'The code that knows what a ride is', 'Ride service', 'door', {
  camera: ['One box behind the gate', 'Straight on', 'Creeps closer, then follows a line out of the box into the dark', 'Follows the round card into the box'],
  say: [
    'Both riders get through. Behind the gate sits the code that knows what a ride is. It reads the request, checks the rules, asks other systems for what it is missing, and answers.',
    'It can be written in Spring Boot, in FastAPI, in ASP.NET, in Go. The rider will never know which.',
    'Tonight it is missing one thing. Which free cars are near this corner?',
  ],
  see: [
    [0, 'The round card passes the gate, and a moment later the square one.'],
    [0, 'The round card goes into a box with four lamps along its side, each with a small sign: an eye, a rulebook, an arrow out, an arrow back. They light in turn; the arrow out stays on.', 'reads'],
    [1, 'Four real logo tags take turns on the box, Spring Boot, FastAPI, .NET, Go. The four lamps do not change.', 'Spring'],
    [2, 'From the arrow-out lamp a line runs into the dark and ends in an empty outline of a car.', 'missing'],
  ],
  onScreen: [],
  composition: 'The box in the middle with its four lamps facing the viewer.',
  purpose: 'Where the application code stands, and why its framework is a choice.',
  assumes: ['The gate'],
  establishes: ['A backend framework holds the rules of the app; frameworks and languages are swaps'],
  link: 'Where are the cars?',
  keep: ['Spring Boot, FastAPI, ASP.NET and Go are swaps for this box'],
});

// ───────────────────────────── WHERE THE CARS ARE ─────────────────────────────
S('seventeen-thousand', 'Seventeen thousand promises a second', '16,667 a second', 'find', {
  hero: true,
  camera: ['The street, then what falls through it onto one heavy table', 'From above on the street; level with the table below', 'Falls with the dots from one car to the table; looks up at the frozen street at the end', 'The line from the box reaches the street again from below'],
  say: [
    'Every three seconds every car reports where it is, and whether it is free. Fifty thousand cars, so almost seventeen thousand reports every second.',
    'The obvious home for them is the database that already keeps the riders, the cars, the rides and the payments. Say it is Postgres.',
    'Finding a car is not the problem. With the right index, Postgres answers that quickly. What wears it out is the writing.',
    'Everything you give it, it promises to keep: logged to disk, indexed, safe from a crash. Seventeen thousand promises a second, and it is ninety-eight percent busy.',
    'On the street every car freezes where it last was. And payments slow down with them, because they share the machine.',
  ],
  see: [
    [0, 'One car lets a small dot fall through the road, 714 · FREE on it, and another three seconds later. Then every car on the street, then the city: a steady rain of dots, 16,667 A SECOND.', 'reports'],
    [1, 'The dots fall toward one heavy table with riders, cars, rides and payments already on it; the real PostgreSQL logo beside it.', 'Postgres'],
    [2, 'One lookup runs through the table like a flash and comes back with a car. Then the rain lands.', 'Finding'],
    [3, 'Each dot is stamped three times as it lands, into the log, the index and the table. The stamps fall behind and a heap grows; a gauge climbs: CPU 98%.', 'logged'],
    [4, 'The corner: every car stands still in the middle of the road, and the cars on a phone\'s map stop with them.', 'freezes'],
    [4, 'Below, a payment waits under the heap.', 'payments'],
  ],
  onScreen: ['EVERY 3 s', '714 · FREE', '16,667 A SECOND', 'riders', 'cars', 'rides', 'payments', 'CPU 98%'],
  composition: 'The table in the middle under the rain; the gauge next to it, not in a corner.',
  purpose: 'The crisis that earns a second store: writing, not finding.',
  assumes: ['The box asks other systems'],
  establishes: ['A database promises to keep what it is given, and that promise costs work', '50,000 cars / 3 s = 16,667 writes a second'],
  link: 'But what is it working so hard to keep?',
  keep: ['Postgres answers the lookup quickly: the writing is the problem', '50,000 / 3 = 16,667', 'Riders, cars, rides and payments stay in this table for the whole video: one-row needs both cars and rides', 'FREE comes from the car\'s own report'],
});
S('three-seconds', 'Worth three seconds', 'Positions or records', 'find', {
  camera: ['One dot from the heap, large; then two places to keep things', 'Close, straight on', 'Pulls back from the dot to the two stores', 'Picks one dot out of the heap'],
  say: [
    'Now look at what it is working so hard to keep. A report is worth something for three seconds. Then the car sends another, and the old one is worth nothing.',
    'Nobody needs that kept safe from a crash. It has to be fast, and it has to be overwritten.',
    'So the reports move into memory: into Redis, or its fork, Valkey. Postgres keeps what has to last, and drops to fourteen percent.',
    'The cars move again.',
  ],
  see: [
    [0, 'One dot, large: 714 · FREE · 17:59:27. A ring round it runs down in three seconds and the dot greys; the next one lands on top of it, and the next.', 'three'],
    [1, 'Two shelves. On one a ride and a payment, heavy, bolted down; on the other a single slot that is wiped and written again.', 'safe'],
    [2, 'The rain swings over to a second, lighter store with one slot a car, each slot overwritten again and again; logos Redis and Valkey. The heap on the table drains: CPU 98% → 14%.', 'memory'],
    [3, 'The corner: the cars roll again.', 'move'],
  ],
  onScreen: ['714 · FREE · 17:59:27', 'CPU 98% → 14%'],
  composition: 'One dot alone; then the light store and the heavy one, the light one nearer.',
  purpose: 'Why some data belongs in memory: it is worth nothing a moment later.',
  assumes: ['The heap on the table'],
  establishes: ['Short-lived data goes in memory; what must last stays in the database'],
  link: 'Now find one car among fifty thousand.',
  keep: ['Redis and Valkey are swaps; Memcached is not (it cannot search by place)', 'The light store and the heavy store look clearly different in any look: passing and final'],
});
S('quarters', 'Never look at fifty thousand', 'Geohash', 'find', {
  hero: true,
  camera: ['The whole city from straight above, every car a point of light', 'Straight down', 'Dives square by square toward the round marker as the cuts are made', 'The slots of the light store spread out into the map'],
  say: [
    'Now find the nearest free car out of fifty thousand, in about a millisecond. The trick is never to look at fifty thousand.',
    'Cut the city into four. Cut each piece into four again, and keep cutting. Every cut adds a digit, so a square\'s number works like an address.',
    'Cars that share the first digits are in the same square. Sort the free cars by that number, and neighbors on the street mostly end up close together in the list.',
    'So Redis reads one square and the eight around it, measures the few cars inside, and skips the rest of the city.',
    'One point two milliseconds. For both riders the nearest free car is seven-fourteen, eleven hundred meters away. The next is eight-oh-nine, at fifteen hundred.',
  ],
  see: [
    [0, 'The city from straight above, 50,000 cars as points of light, the round and the square marker side by side in the middle.', 'fifty'],
    [1, 'One cut splits the city into four, numbered 0 to 3. The square with the marker splits again, and again; its digits stack up beside it: 2, 21, 213, 2130.', 'Cut'],
    [2, 'A list at the side: every free car\'s number in order. The cars of one square light up on the map, and in the same moment as one short run in the list.', 'Sort'],
    [3, 'Nine squares stay lit round the marker; the rest of the city goes dark. A handful of cars, a ruler line to each.', 'eight'],
    [4, 'Two are left: 714 · 1,100 m and 809 · 1,500 m. A small timer: 1.2 ms.', 'seven-fourteen'],
  ],
  onScreen: ['50,000', '2130', '714 · 1,100 m', '809 · 1,500 m', '1.2 ms'],
  composition: 'The map fills the frame; the list is a narrow column beside it only while it is being read.',
  purpose: 'How the fast store finds one car without searching: the video\'s one look inside a tool.',
  assumes: ['Reports live in memory'],
  establishes: ['A place can be turned into one sortable number, so nearby things sit together'],
  link: 'So fast must cost something.',
  keep: ['One square and the eight around it (Redis checks 1 + 8 areas)', '714 at 1,100 m, 809 at 1,500 m: the arrival times follow from these', 'Cars sharing first digits are close; not every close pair shares them, which is why the eight neighbours are read'],
});
S('everyone-reads', 'The same answer for everyone', 'Free to read', 'find', {
  hero: true,
  camera: ['The light store over the map it draws', 'Level', 'Closes on a single slot and holds there while the crowd comes and goes', 'Pulls back up out of the nine squares'],
  say: [
    'Memory has a price: it forgets. Pull the plug, and every report is gone.',
    'Three seconds later every car has reported again, and the map is whole. For this job, forgetting is fine.',
    'And reading takes nothing away. A thousand riders can ask about the same car in the same instant, and every one of them is told the same thing: seven-fourteen, free.',
    'Before this ride is over, that is going to matter.',
  ],
  see: [
    [0, 'The light store goes dark; on the map every light goes out at once.', 'plug'],
    [1, 'A three-second ring fills; the dots rain in; the map is whole again.', 'Three'],
    [2, 'One slot, close: 714 · FREE. Cards come at it from every side at once, and each leaves with its own copy. The slot has not changed.', 'thousand'],
    [3, 'The crowd is gone. Two copies stay in the frame a moment longer, one with a round mark and one with a square one.', 'matter'],
  ],
  onScreen: ['714 · FREE'],
  composition: 'One slot in the middle; the crowd comes to it from every side, as it came to Flexcoin\'s row.',
  purpose: 'The price of speed, and the plant for the race: a read holds nothing.',
  assumes: ['The light store'],
  establishes: ['Memory can lose everything and be right again in three seconds', 'Any number of readers get the same answer, because reading reserves nothing'],
  link: 'The code has its car. It still has errands.',
  keep: ['714 · FREE returns word for word in both-free', 'The same picture as Flexcoin\'s row: a crowd that reads, and a row that does not change', 'Nobody is said to take turns or not to: Redis runs one command at a time, and a read still reserves nothing'],
});

// ───────────────────────────── NOBODY WAITS ─────────────────────────────
S('four-errands', 'Count the crowd', 'The crowd inside', 'wait', {
  hero: true,
  camera: ['The ride code\'s box with a strip of errands; then inside it, a hall', 'Level with the box; inside, from a corner of the hall', 'Into the box as it opens, back out through its wall, up to the corner', 'Follows the answer 714 from the light store to the box'],
  say: [
    'A ride comes with errands: lock in a car, hold eighteen euros fifty on a card, tell the driver, update the prices.',
    'Do them in a row while the phone waits, and each request takes four tenths of a second. That sounds quick, until you count the crowd.',
    'Three thousand taps a second, each one staying four tenths, means twelve hundred requests inside at any moment.',
    'Then the bank has a slow evening, and one hold takes almost four seconds. Nothing has crashed. But now there are twelve thousand inside, all of them waiting for a bank.',
    'On the corner, people stare at a spinner while free cars drive past.',
  ],
  see: [
    [0, 'A strip of four errands in a row, each a small picture: a car with a lock, a bank card with €18.50, a steering wheel, a price tag. The round card stands at the first.', 'errands'],
    [1, 'A bar measures the strip from end to end: 400 ms.', 'four'],
    [2, 'The box opens into a hall. Cards come in at one side, 3,000 A SECOND, and leave at the other 400 ms later. The count of those inside settles: 1,200.', 'Three'],
    [3, 'The bank card\'s bar stretches to 3.8 s. Cards keep coming at the same rate and the hall fills to the walls: 12,000.', 'bank'],
    [4, 'The corner: every phone shows the same turning ring. A free car drives by, roof light on, and out of the frame.', 'spinner'],
  ],
  onScreen: ['€18.50', '400 ms', '3,000 A SECOND', '1,200', '3.8 s', '12,000'],
  composition: 'The strip alone first; then the hall fills the frame with its one count in the middle.',
  purpose: 'The crisis that earns the queue: waiting, counted.',
  assumes: ['The ride code'],
  establishes: ['Crowd inside = arrivals a second × time each stays', 'One slow outside system can hold everyone'],
  link: 'Let nobody wait for the work.',
  keep: ['3,000 × 0.4 = 1,200; 3,000 × 4.0 = 12,000 (0.18 s of errands + 3.8 s of bank, 4.0 s rounded)', 'Nothing has crashed'],
});
S('the-line', 'Write it down, and answer', 'Message queue', 'wait', {
  hero: true,
  camera: ['The box, and a long tray running away from it to three workers', 'Level, along the tray', 'Follows a job slip along the tray, then a reply card back up to the corner, then into the hall', 'Comes down from the corner with the next request'],
  say: [
    'The way out is to stop making people wait for the work. Check the request, write it down, put it in a line, and answer.',
    'The line is a message queue: Kafka, or RabbitMQ. It is kept on disk. Requests join at one end, and workers take them off the other, as fast as they can manage.',
    'The phone gets its answer in twenty-eight milliseconds. Two-oh-two: accepted, not finished. Matching.',
    'Three thousand a second, each staying twenty-eight milliseconds, makes eighty-four inside. If the bank slows down now, the line gets longer, and the building stays almost empty.',
  ],
  see: [
    [0, 'The strip of errands slides out of the box. The round card is stamped 9042, becomes a job slip, MATCHING, and goes out of the back of the box.', 'down'],
    [1, 'A long tray runs away from the box, slips standing in it in order; at the far end three workers lift them out one at a time. Logos Kafka and RabbitMQ.', 'queue'],
    [2, 'A reply card runs up to the corner: 202. On the round rider\'s phone the ring turns into a small car driving in place, MATCHING. A timer: 28 ms.', 'twenty-eight'],
    [3, 'The hall again, nearly bare: 84. The bank\'s bar stretches as before; the tray outside grows longer, and the count stays at 84.', 'eighty-four'],
  ],
  onScreen: ['9042 · MATCHING', '202', '28 ms', '84'],
  composition: 'The tray along the frame\'s long diagonal; then the bare hall, the same framing as when it was full.',
  purpose: 'The queue: accepting work apart from doing it.',
  assumes: ['The crowd inside'],
  establishes: ['202 means accepted, not finished', 'A queue keeps jobs safe and lets workers go at their own pace'],
  link: 'People do not trust a spinner.',
  keep: ['3,000 × 0.028 = 84', 'Nothing is written to the database before the reply: what is written down is the slip in the line, on disk', 'Kafka and RabbitMQ are swaps here', 'Same framing of the hall as in four-errands, full and bare'],
});
S('double-tap', 'The second tap', 'Same key', 'wait', {
  camera: ['A phone one street on, then two identical cards; then the corner', 'Close', 'Follows the second card down and stops where it meets the first; rises to the corner at the end', 'Rises from the hall to a street one corner on'],
  say: [
    'People in the rain don\'t trust a spinner. After a second, they tap again.',
    'So before the phone sends a ride, it stamps a key on it, and a second tap carries the same key. The server has seen that key. Same ride, no second car.',
    'That stops one rider from booking two cars. It does nothing about two riders booking one.',
  ],
  see: [
    [0, 'One street on, another rider, a plain marker with one bar of signal: a ring turns on the phone; the button sinks once more, and a second, identical card falls through the pavement.', 'again'],
    [1, 'The two cards side by side with the same key stamped on both, Idempotency-Key: b20d. The second slides onto the first and they become one. In the line there is still one slip from that phone.', 'same'],
    [2, 'Back on the corner: the round marker and its line. Then the square marker lights beside it, its own line reaching for the same car.', 'riders'],
  ],
  onScreen: ['Idempotency-Key: b20d'],
  composition: 'The two cards, large, become one in the middle of the frame.',
  purpose: 'Doubles from one rider are solved here, which leaves the real problem bare.',
  assumes: ['The slip in the line'],
  establishes: ['A key sent with the request lets the server recognise a repeat'],
  link: 'Two riders, one car.',
  keep: ['The key is made on the phone, before the first send', 'It is another rider who taps twice (a plain marker, one bar of signal, key b20d): nothing on the round rider\'s phone is late or sent twice'],
});

// ───────────────────────────── WHO GETS IT ─────────────────────────────
S('both-free', 'Both are told the truth', 'The race', 'race', {
  hero: true,
  camera: ['The end of the tray: two workers side by side', 'Level, close', 'Follows both to the light store and back; then holds on the two strips', 'Travels along the tray to its far end'],
  say: [
    'Which brings us back to the corner. Two workers take two rides off the line at the same moment.',
    'Time has passed, so each asks Redis again for the nearest free car, and each gets a true answer: seven-fourteen. If each now simply wrote that down, both phones would light up.',
    'Nobody has lied, and nothing is broken. There is a gap between reading and writing, a few thousandths of a second wide, and a second request has stepped into it.',
    'That is a race condition. It is what emptied Flexcoin.',
  ],
  see: [
    [0, 'Two workers side by side; one lifts the round slip off the front of the line, the other the square slip right behind it, in the same instant.', 'Two'],
    [1, 'Both go to the same slot, 714 · FREE, and each comes back with its own copy of it.', 'seven-fourteen'],
    [1, 'On the corner above, faint: both phones with 714 · 3 MIN, and two faint lines on one door. The opening, as it would be.', 'phones'],
    [2, 'The same moment as two strips, one above the other: READ … WRITE. The space between the words opens wide and lights; the second strip\'s READ falls inside it. Both WRITEs are still empty outlines.', 'gap'],
    [3, 'Flexcoin\'s row slides in under the strips: the same gap, with thousands of READs in it.', 'Flexcoin'],
  ],
  onScreen: ['714 · FREE', '714 · 3 MIN', 'READ', 'WRITE', '3 ms'],
  composition: 'The two strips across the middle, the lit gap the brightest thing in the frame.',
  purpose: 'The bug, seen from inside: no one did anything wrong.',
  assumes: ['A read reserves nothing', 'The queue and its workers'],
  establishes: ['A race condition: a second read fits between the first read and its write'],
  link: 'Close the gap.',
  keep: ['The worker asks again because the ride has stood in the line since the code first found 714', 'Both answers are true when they are given: the cause is the gap between reading and writing, not an old answer', 'Two faint lines on one door: what the opening showed, as a danger and not as an event', 'Flexcoin\'s row from the opening: the same read before the same write'],
});
S('smaller-gap', 'Two fixes that almost work', 'Almost', 'race', {
  camera: ['The strip again; then the light store and its standby', 'Straight on', 'Holds on each fix until it fails, then leaves both and travels to the heavy table', 'Stays on the strip'],
  say: [
    'The first thing everyone tries is to look again, just before writing. The gap gets thinner. It is still there.',
    'The second is to lock the car in Redis, in one step: set it only if nobody has. That works, most nights. But Redis copies itself to its standby a moment late. If it dies in that moment, the standby wakes up without the lock, and hands it out again.',
    'The final answer has to come from something that cannot forget it.',
  ],
  see: [
    [0, 'The strip: READ … READ · WRITE. The lit gap is a sliver, and one thin card still slips through it.', 'again'],
    [1, 'Real code at the slot: SET lock:714 9042 NX, and the answer OK. A second one, SET lock:714 9043 NX, is answered (nil). Beside it a second store, STANDBY, whose copy lags: no lock on it yet.', 'lock'],
    [1, 'The first store goes dark. The standby lights up; the square slip asks it the same, SET lock:714 9043 NX, and this time the answer is OK.', 'dies'],
    [2, 'The camera leaves both and travels on to the one heavy table from before, at the far end.', 'final'],
  ],
  onScreen: ['READ', 'WRITE', 'SET lock:714 9042 NX', 'OK', 'SET lock:714 9043 NX', '(nil)', 'STANDBY'],
  composition: 'One fix at a time, alone in the frame.',
  purpose: 'The two fixes a viewer would think of, and why they leak.',
  assumes: ['The gap'],
  establishes: ['Checking twice narrows a race but does not end it', 'A copy that lags can lose the last thing it was told'],
  link: 'The slow, careful one.',
  keep: ['SET … NX is atomic: the race is gone, and what is left is the forgetting', 'Redis copies to its standby asynchronously; its own page on locks describes exactly this failure', 'The lock works most nights: do not call it useless', 'A real lock also has an expiry (PX …): left off the line to keep it readable'],
});
S('one-row', 'One row', 'Row lock', 'race', {
  hero: true,
  camera: ['The heavy table, then one row of it filling the frame', 'Level, very close', 'Into the row; holds while the lock does its work; down one line to the rides; out as the second slip leaves', 'Arrives at the table from the light store'],
  say: [
    'So the last word goes to Postgres, slower and more careful. To Postgres, car seven-fourteen is one row in a table.',
    'Before a worker may change that row, it has to lock it. One worker gets the lock. The other one waits.',
    'The first one looks: the car is free. It marks it taken, writes ride nine oh four two among the rides, and commits. Postgres does not say yes until that is on disk, so cut the power now, and the ride is still there.',
    'The lock opens. The second worker finally sees the row, and now it says taken. So it asks for the next car, and gets eight-oh-nine.',
    'And in case a programmer ever forgets the lock, the rides have a rule of their own: one active ride per car. A second one is simply refused.',
  ],
  see: [
    [0, 'The cars, close. One row lifts out and fills the frame: 714 · free.', 'row'],
    [1, 'The round slip and the square slip arrive, SELECT … FOR UPDATE on both. A bar closes across the row with the round slip inside it. The square slip stops outside.', 'lock'],
    [2, 'Inside the bar the row is read, free, and changed: 714 · taken. Under it, in the rides, a line is written: 9042 · car 714 · active. One mark presses both into the log strip: COMMIT.', 'writes'],
    [2, 'The lights go out. When they return, both lines are still there.', 'power'],
    [3, 'The bar opens. The square slip slides in, reads taken, backs out, and comes back from the light store with 809. On the street the faint line lets go of the door and swings, solid now, to the second car.', 'taken'],
    [4, 'Along the edge of the rides, real code: UNIQUE INDEX ON rides (car) WHERE active. A stray slip without a lock tries to write 9043 · car 714 · active, and is thrown off: duplicate key.', 'rule'],
  ],
  onScreen: ['714 · free', '714 · taken', '9042 · car 714 · active', 'SELECT … FOR UPDATE', 'COMMIT', '809', 'UNIQUE INDEX ON rides (car) WHERE active', 'duplicate key'],
  composition: 'One row the width of the frame; the line in the rides appears right under it. Nothing else until the second slip leaves.',
  purpose: 'The mechanism the video is about: one place where requests take turns.',
  assumes: ['The race', 'What must last is in the table'],
  establishes: ['A row lock makes requests take turns', 'Commit means it is on disk', 'A unique rule on the rides refuses a second ride on the same car'],
  link: 'So who was it?',
  keep: ['The lock is taken on the row in cars; the rule stands on rides. On cars it could never fire: there is one row a car, and a forgotten lock would only overwrite it', 'In PostgreSQL the rule is a partial unique index (CREATE UNIQUE INDEX … WHERE), not a table constraint', 'Both lines are one transaction: one COMMIT', 'The round slip takes the lock, the square slip waits', 'The power cut comes after COMMIT', '809 is the second nearest from quarters'],
});
S('who-tapped-first', 'Who tapped first', 'Who gets it', 'race', {
  hero: true,
  camera: ['The opening corner again, slowed; then two paths side by side; then the two stores', 'From above and a little to one side, as in the opening', 'Runs along both paths at once from the phones to the row; ends between the two stores', 'Rises from the row to the corner through both paths'],
  say: [
    'So who got the car? Rider four eight two one. And the other one tapped first.',
    'Twelve milliseconds earlier. But that message went through a crowded mast, waited at a busy server, and came into the line behind.',
    'A backend cannot know who asked first. It knows who reached the row first, because the row is where it makes everyone take turns.',
    'Redis finds. Postgres decides. The fast answer is allowed to be wrong, because there is one place that is not.',
  ],
  see: [
    [0, 'The opening again, slowly, with clocks: the square button at 17:59:30.000, the round one at 17:59:30.012.', 'tapped'],
    [1, 'Both paths laid side by side from phone to row: the square one runs through a crowded mast and stands at a server with a crowd at its door. When it comes to the one line, the round slip is already in it; the square one goes in behind.', 'crowded'],
    [2, 'The two clock times fade. What stays is the order at the row: round, square.', 'row'],
    [3, 'The two stores, one light and quick, one heavy. From the first, many thin lines to many cars; from the second, one thick line to one car.', 'decides'],
  ],
  onScreen: ['17:59:30.000', '17:59:30.012'],
  composition: 'Two paths of equal size, then two stores of unequal weight.',
  purpose: 'The answer to the title\'s picture, and the surprise: first to ask is not first to arrive.',
  assumes: ['The row lock'],
  establishes: ['The order that counts is the order at the row', 'A fast, possibly wrong store and a slow, final one work as a pair'],
  link: 'All of this runs somewhere.',
  keep: ['The square rider tapped first, as the opening showed', 'There is one line, first in first out: all of the delay is before it', 'Order in the line and at the row: round first'],
});

// ───────────────────────────── WHAT IT STANDS ON ─────────────────────────────
S('pull-back', 'What it stands on', 'Pull-back', 'under', {
  hero: true,
  camera: ['The phone, then the whole machine under the block, then the building it stands in, and the one beside it', 'From above and a little to one side', 'One long pull back, never stopping for more than a breath', 'Starts from the round rider\'s phone'],
  say: [
    'One point four seconds after the tap, the card is held, the phone buzzes, and seven-fourteen turns around. Now pull back, because all of this has to run somewhere.',
    'Every box you saw travels in a container, usually Docker, packed with everything it needs, so it runs the same on any machine.',
    'One copy of each would have drowned tonight. Kubernetes had eight copies of the ride code running when the rain began, and ninety-six a minute later.',
    'They run on rented machines, in a cloud, in more than one building, because buildings burn.',
    'New versions come in on a belt that builds each change, tests it, and lets it out a little at a time.',
    'And all of it is watched, because the first to know that something broke should not be someone standing in the rain.',
  ],
  see: [
    [0, 'The round rider\'s phone: 714 · 3 MIN, this time alone. On the street 714 turns toward the corner. Then the camera moves back, and the whole machine under the block is in one picture for the first time.', 'pull'],
    [1, 'A case closes round each piece, one after another; Docker\'s logo.', 'container'],
    [2, 'The ride code\'s case doubles: 8, 16, 32, 64, 96; Kubernetes\' logo.', 'Kubernetes'],
    [3, 'Further back: the cases stand on the floors of a building, and a second building beside it holds the same. Logos AWS, Google Cloud, Azure. One window of the first glows for a second.', 'buildings'],
    [4, 'A rail runs into the buildings: a small case is put together, passes under a tick, and lands in 5 of the 96 places; 5%; GitHub Actions\' logo.', 'belt'],
    [5, 'Thin lines rise from every piece to one wall of moving traces; Prometheus and Grafana.', 'watched'],
  ],
  onScreen: ['714 · 3 MIN', '8 → 96', '5%'],
  composition: 'Each step of the pull-back puts the thing just named in the middle; what came before shrinks but stays readable as a shape.',
  purpose: 'The rest of the backend roadmap in one move, each with the reason it exists, and the way into the other episodes.',
  assumes: ['Every piece so far'],
  establishes: ['Containers, orchestration, cloud, delivery and observability are what the backend stands on'],
  link: 'Back to the corner.',
  keep: ['8 at 17:58:00, 96 at 17:59:00', 'Named in passing only: no explanations here'],
});
S('final-answer', 'One place where the answer is final', 'Close', 'under', {
  hero: true,
  camera: ['The corner at street level', 'Low, level with the cars', 'Settles, and does not move as the block comes down', 'Falls from the buildings back to the corner'],
  say: [
    'Rider four eight two one gets in. A minute later, eight-oh-nine pulls up for the other one.',
    'And that is a backend: thousands of fast guesses a second, and one place where the answer is final.',
  ],
  see: [
    [0, '714 at the curb, one line on its door; the door closes and the round marker is inside. 809 comes round the corner to the square marker.', 'gets'],
    [1, 'The block lowers like a hood. For a last moment, through the closing edge: many quick lights, and one row that stays lit. Then only the wet street.', 'backend'],
  ],
  onScreen: ['714', '809'],
  composition: 'The car at the curb in the middle, then the closing edge.',
  purpose: 'The opening\'s picture, resolved.',
  assumes: ['The whole video'],
  establishes: ['A backend is many fast, forgiving parts round one that is final'],
  link: 'Ends on the closed street.',
  keep: ['714 arrives three minutes after the tap, 809 a minute later (1,100 m and 1,500 m)', 'One line on the door this time'],
});

// ───────────────────────────── the board ─────────────────────────────
await episode({
  n: 1, id: ID, chapters: CHAPTERS, scenes,
  title: 'The Entire Backend, Explained by One Taxi Ride',
  kicker: 'two riders are promised one car, and one row decides',
  lede: 'Two strangers on a wet corner tap for a ride twelve milliseconds apart, and both phones promise car 714. Following one of those taps down through the street meets the whole backend, each piece at the moment something breaks without it: the door, the gate, the code, the store that is fast and tells everyone the same, the line that keeps nobody waiting, and the one row in one table where everyone has to take turns. The rider who tapped first does not get the car.',
  entities: [
    { id: 'corner', name: 'The corner', means: 'the street above the machine: one wet street corner, where every failure is also seen', states: ['raining', 'crowded with blank markers', 'cars frozen', 'running'] },
    { id: 'block', name: 'The block', means: 'the piece of street that lifts like a hood to show the machine under it; the series\' signature move', states: ['closed', 'lifted'] },
    { id: 'rider-round', name: 'Rider 4821', means: 'a round marker that stands still on the pavement, and the round mark on everything that rider sends' },
    { id: 'rider-square', name: 'Rider 7103', means: 'a square marker that stands still on the pavement, and the square mark on everything that rider sends; taps first' },
    { id: 'phone', name: 'A phone', means: 'a plain phone with a map, a car and one button; no app name', states: ['idle', 'pressed', 'spinner', 'matching', '714 · 3 MIN'] },
    { id: 'cars', name: 'Cars 714 and 809', means: '714 is 1,100 m away, 809 is 1,500 m away; a roof light that is on when the car is free' },
    { id: 'request', name: 'The request card', means: 'the tap once it has left the phone: POST /rides with its fields; carries the rider\'s round or square mark' },
    { id: 'door', name: 'The door', means: 'the reverse proxy: one way in, that opens, sorts and counts', states: ['open ports', 'one door', '429'] },
    { id: 'gate', name: 'The gate and the token', means: 'authentication (is the seal whole?) and authorization (is the role allowed?)', states: ['pass', '401', '403'] },
    { id: 'ride-code', name: 'The ride code', means: 'the application box with four lamps (an eye, a rulebook, an arrow out, an arrow back); its logo is a choice' },
    { id: 'table', name: 'The heavy table', means: 'Postgres: what must last. Riders, cars, rides and payments, with a log strip under them', states: ['calm', 'CPU 98%', 'CPU 14%', 'row locked'] },
    { id: 'store', name: 'The light store', means: 'Redis: one slot a car, where it is and whether it is free, as the car last said; overwritten every three seconds', states: ['filling', 'dark', 'standby'] },
    { id: 'squares', name: 'The squares', means: 'the city cut into four, again and again, each square a number' },
    { id: 'hall', name: 'The hall', means: 'how many requests are inside at once: arrivals a second × time each stays', states: ['1,200', '12,000', '84'] },
    { id: 'tray', name: 'The line', means: 'the message queue: job slips in order, taken off by workers at the far end' },
    { id: 'strips', name: 'The READ and WRITE strips', means: 'one worker\'s moment drawn as a strip; the lit space between READ and WRITE is the gap' },
    { id: 'flexcoin-row', name: 'Flexcoin\'s row', means: 'a balance read by thousands of requests before any of them changed it; a true event, 2 March 2014' },
    { id: 'cases', name: 'Cases, buildings, belt, traces', means: 'containers, the cloud, delivery and observability, met only in the pull-back' },
  ],
  production: {
    heroShots: [
      { title: 'One door, two lines', text: 'two-taps, both-free: two route lines locked on the same car door.' },
      { title: 'The hood lifts', text: 'the-question and final-answer: the block of street rises, and closes.' },
      { title: 'The squares', text: 'quarters: the city cut into four, and four, and four, down to nine lit squares.' },
      { title: 'The hall, full and bare', text: 'four-errands and the-line: the same room at 12,000 and at 84.' },
      { title: 'The gap', text: 'both-free: the lit space between READ and WRITE.' },
      { title: 'One row', text: 'one-row: a single row the width of the frame, with a bar across it.' },
      { title: 'The pull-back', text: 'pull-back: from a phone to two buildings in one move.' },
    ],
    continuity: [
      'Round is rider 4821 and square is rider 7103, on the street, on cards, on slips and at the row: never told apart by colour alone.',
      'The order of the places under the street never changes: door, gate, ride code, light store, line, workers, heavy table.',
      'The light store and the heavy table are visibly different in weight in every scene: passing and final.',
      'The clock is 17:59:30 when the taps happen; docs/under-the-hood/series-plan.md has the whole storm.',
      'Anything the sentence does not use is cleared or far away: stations are met one at a time, and seen together only in the pull-back.',
    ],
    openQuestions: [
      'LOOK: not picked. The creator is researching it; docs/under-the-hood/look-test-frames.md lists the six frames to try it on.',
      'TITLE: three to test, in docs/under-the-hood/ep1/plan.md. The board carries the first.',
      'VOICE: the channel\'s narrator is set; nothing is spoken yet. Names are written as they are read on screen; src/voice/script.ts gives the voice its own spelling for NGINX, JWT and ASP.NET. Check those, FastAPI, RabbitMQ and Valkey on the first run.',
      'NUMBERS are illustrative except Flexcoin\'s; they agree with one another and with the series\' locked table.',
    ],
  },
  newTo: ['A reverse proxy: one way in', 'Authentication and authorization as two questions, tokens, 401 and 403', 'Why positions and payments live in different stores', 'A geohash', 'A message queue, 202, an idempotency key', 'A race condition', 'A row lock'],
  brief: {
    topic: 'How a backend works, met by following one ride request through a storm: reverse proxy, authentication and authorization, application code, in-memory store, relational database, message queue, race condition, row lock; then, in one pull-back, containers, orchestration, cloud, delivery and observability.',
    objective: 'The viewer can say what each of the five jobs of a backend is for and what breaks without it, tell 401 from 403, explain why positions and payments live in different stores, why a queue answers before the work is done, and how one locked row gives one car to exactly one person.',
    minutes: 11,
    hook: { mode: 'supplied', text: 'A wet Friday, just before six. Two strangers on one corner ask for a ride, twelve milliseconds apart. Both phones light up with the same promise: car seven-fourteen, three minutes away. There is only one car seven-fourteen. The same mistake once closed a bank.' },
    notes: [
      'ONE TWIST, LAST: both workers are told the truth, and the rider who tapped first does not get the car. Planted in two-taps (the square rider taps first), flexcoin and everyone-reads (a crowd that reads, and nothing that changes); paid off in both-free, one-row and who-tapped-first.',
      'NAMED ALOUD: reverse proxy, token, authentication, authorization, message queue, race condition. On screen only: POST /rides, 429, 401, 403, 202, Idempotency-Key, SELECT … FOR UPDATE, UNIQUE, COMMIT.',
    ],
    facts: [
      { statement: 'Flexcoin, 2 March 2014: 896 BTC taken from its hot wallet; the company closed. Its statement: "By sending thousands of simultaneous requests, the attacker was able to \'move\' coins from one user account to another until the sending account was overdrawn, before balances were updated."', source: 'ESET WeLiveSecurity, 5 March 2014 (quotes the company\'s statement)', status: 'checked' },
      { statement: 'Redis GEOADD stores a place as a 52-bit geohash in a sorted set, and a radius search checks 1 + 8 areas and discards what is outside.', source: 'redis.io/docs, GEOADD', status: 'checked' },
      { statement: 'Redis replication is asynchronous by default, so a standby can miss the last writes.', source: 'redis.io/docs, replication', status: 'checked' },
      { statement: 'Redis on locks: "Client A acquires the lock in the master. The master crashes before the write to the key is transmitted to the replica. The replica gets promoted to master. Client B acquires the lock to the same resource …"', source: 'redis.io/docs, Distributed Locks with Redis', status: 'checked' },
      { statement: 'A partial unique index enforces uniqueness among the rows that satisfy its predicate: CREATE UNIQUE INDEX … ON … (…) WHERE ….', source: 'PostgreSQL documentation, Partial Indexes', status: 'checked' },
      { statement: 'SELECT … FOR UPDATE locks the rows until the transaction ends; others that want to change or lock them wait.', source: 'PostgreSQL documentation, explicit locking', status: 'checked' },
      { statement: 'A normal PostgreSQL commit waits for its log records to reach permanent storage before success is returned.', source: 'PostgreSQL documentation, asynchronous commit', status: 'checked' },
      { statement: '202: accepted for processing, not completed. 401: no valid credentials. 403: understood and refused.', source: 'RFC 9110', status: 'checked' },
      { statement: '50,000 cars reporting every 3 s = 16,667 writes a second. 3,000 requests a second × 0.4 s = 1,200 inside; × 4.0 s = 12,000; × 0.028 s = 84.', source: 'Calculation (Little\'s law)', status: 'checked' },
    ],
    leaveOut: ['Search and analytics stores', 'REST, gRPC and GraphQL compared', 'Sharding and replication beyond the one standby', 'Outbox and exactly-once delivery', 'Any claim that Redis or a queue is always needed'],
    check: { question: 'Two people tap for the same car at almost the same moment. What decides who gets it, and why is it not who tapped first?' },
  },
});
