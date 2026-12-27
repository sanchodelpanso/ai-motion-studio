// Under the Hood, episode 3, Cloud: the storyboard, written by hand (2026-12-01). A building burns with the rider aboard;
// every piece of a cloud is an answer to one question, what if this one is gone.
//
//     node scripts/uth/ep3-cloud.mjs [--dry | --sheet]   (scripts/uth/series.mjs says what each does)
//
// The plan is docs/under-the-hood/ep3/plan.md. The look is not picked, so the pictures name things and events only.
import { BLOCK, CORNER, episode } from './series.mjs';

const CHAPTERS = [
  ['open', 'The fire', '#D9614C'], ['rent', 'A slice', '#6C7A89'], ['wall', 'The wall', '#22252B'],
  ['cable', 'The cable', '#2F8F83'], ['two', 'Two buildings', '#4A5560'], ['gap', 'Sixty-eight seconds', '#D8A531'], ['close', 'Where is it', '#22252B'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── THE FIRE ─────────────────────────────
S('the-fire', 'Strasbourg', 'The fire', 'open', {
  hero: true,
  camera: ['A five-storey building at night, one floor of it glowing; a road in front', 'Level, from across the road', 'A slow push toward the glow', 'The video opens on the glow'],
  say: [
    'On the tenth of March, twenty twenty-one, a data center in Strasbourg burned down.',
    'Three point six million websites went dark. Banks, shops, news, government pages.',
  ],
  see: [
    [0, 'From the first frame: a building at night with one floor glowing, then two, then all of it; on the road in front a car drives on through the light.'],
    [0, 'A real, licensed photograph of the Strasbourg fire as a print: 10 MARCH 2021. The real OVHcloud logo.', 'Strasbourg'],
    [1, 'From the building thin lines run out over the land to thousands of small lights. They go out in waves; a count runs: 3,600,000.', 'went'],
  ],
  onScreen: ['10 MARCH 2021', '3,600,000'],
  composition: 'The glowing building in the middle, the car small and moving in front of it.',
  purpose: "The title's picture from the first frame, and a real event told at once.",
  establishes: ['The internet stands in buildings, and buildings burn'],
  link: 'Not everything in it died.',
  keep: ['The count of websites is Netcraft\'s', 'Start time and number of servers differ between sources: neither is said', 'Only documented facts; no invented scene inside the building'],
});
S('two-outcomes', 'What came back', 'Rust', 'open', {
  hero: true,
  camera: ['A map from Strasbourg to Poland, then the burned site', 'From above', 'Follows the servers east; comes back to the smoke', 'One of the lights that went out is on a map'],
  say: [
    'One of the things inside was a video game called Rust. Eleven hours later its twenty-five servers were running again, a thousand kilometers away.',
    "The players' progress was gone for good. It had been backed up, on the same site.",
    'Same fire, same game. The difference was one question that somebody had asked, or had not. What if this one is gone?',
  ],
  see: [
    [0, "The game's real logo on one light; the light goes out, and a clock runs 11 h while twenty-five small machines light up far to the east: 1,000 km.", 'Rust'],
    [1, 'Beside the burned building, close enough to touch it, a second small box with a copy in it. The smoke takes both.', 'progress'],
    [2, 'Two copies on one map: one far away and lit, one beside the fire and dark; then, where the dark one stood, its empty outline.', 'question'],
  ],
  onScreen: ['25', '11 h', '1,000 km'],
  composition: 'Two copies, one near and one far; the distance is the subject.',
  purpose: 'The same fire with two outcomes: the bug and the answer in one true story.',
  assumes: ['The fire'],
  establishes: ['A copy saves you only if it is somewhere else'],
  link: 'Tonight it is ours.',
  keep: ['From PC Gamer\'s interview with the studio: 11 hours, OVH Poland, progress not backed up offsite', 'This returns in where-is-it'],
});
S('tonight', 'Four minutes past six', 'Tonight', 'open', {
  hero: true,
  camera: ['The street with the car; then the block lifts, and under it a building', 'From above and a little to one side', 'Rises from the car; stops at the lifted edge', 'The far lit copy becomes a window on our own street'],
  say: [
    'Tonight it is ours. Four minutes past six, in the rain, with a rider halfway home, the building their ride runs in is on fire. For sixty-eight seconds nothing in it can be made final, and the car keeps going.',
    "Why does it keep going? Because every piece of a cloud is somebody's answer to that question.",
  ],
  see: [
    [0, '18:04:00. Car 714 on the wet road with the round marker aboard. The block beside it lifts like a hood: under it stands a building, and one floor of it glows.', 'fire'],
    [0, 'A clock over the road, 68 s, starts to run; under it the car drives on, and nothing on the street changes.', 'sixty-eight'],
    [1, 'The pieces of the machine on its floors, one after another, each with an empty outline of itself beside it.', 'question'],
  ],
  onScreen: ['18:04:00', '68 s'],
  composition: 'The moving car above, the burning floor below, in one lifted cut.',
  purpose: 'Our own fire, and the question the episode keeps asking.',
  assumes: ['Where the copy was'],
  establishes: ['Every cloud piece answers: what if this one is gone'],
  link: 'Begin with the machine.',
  keep: ['It burns; it is not lightning', 'The rider has been aboard since 18:02:30', 'The empty outline beside a piece means: what if this one is gone'],
});

// ───────────────────────────── A SLICE ─────────────────────────────
S('a-slice', 'A slice of a machine', 'A slice', 'rent', {
  hero: true,
  camera: ['A hall of machines; one machine; a slice of it', 'Level', 'Down an aisle, into one machine, into one slice', 'Into a cold floor of the same building, six minutes earlier'],
  say: [
    'Start six minutes earlier. At two minutes to six, twelve times the usual crowd arrives in one minute. Nobody can buy a server in one minute.',
    'So nobody does. The building is full of machines that software has cut into slices. A slice is yours less than a minute after you ask for it: EC2 at Amazon, Compute Engine at Google, virtual machines at Azure.',
    'You pay for it by the second. If it dies, you ask for another. When the rain stops, you give it back.',
  ],
  see: [
    [0, '17:58:00. On the street the crowd, × 12; below, eight small machines with their lamps at the top.', 'twelve'],
    [1, 'One machine in a rack is cut across like a loaf; a slice lights and slides out, ours. Then another, and another. Real logos Amazon EC2, Google Compute Engine, Azure.', 'slices'],
    [2, 'A meter by the second beside a slice. The slice goes dark; its outline beside it fills. The rain stops, and the slices slide back in.', 'dies'],
  ],
  onScreen: ['17:58:00', '× 12'],
  composition: 'One machine, cut, the slice larger than the rest.',
  purpose: 'The first answer: a machine you can ask for again.',
  assumes: ['What if this one is gone'],
  establishes: ['A virtual machine is a rented slice, by the second'],
  link: 'It has an address.',
  keep: ['EC2, Compute Engine and Azure VMs are swaps', '"Less than a minute", not instant'],
});

// ───────────────────────────── THE WALL ─────────────────────────────
S('someone-is-looking', 'Someone is always looking', 'The open port', 'wall', {
  hero: true,
  camera: ['A database standing in the open with a number on it', 'From above', 'Holds while probes come past; a clock in the frame', 'The slice is set down in the open'],
  say: [
    'But a machine with an address on the internet can be found by anyone on the internet, and someone is always looking.',
    'In twenty twenty-one, researchers at Unit 42 left eighty Postgres databases open on purpose, with weak passwords, and waited. On average, the first break-in came after eight and a half hours. One attacker went through seventy-seven of the eighty in thirty seconds.',
    'Ours holds every rider, every trip and every payment.',
  ],
  see: [
    [0, 'A heavy table standing in the open, 198.51.100.42 on it. Small probes come past, try the handle, and go on. Another. Another.', 'found'],
    [1, 'Eighty such tables on a dark plain. A clock runs to 511 min, and the first one opens. Then, in one sweep, a light goes down the rows: 77 OF 80 · 30 s. Unit 42\'s real logo.', 'eighty'],
    [2, 'Back to the one: its drawers, riders, trips, payments, unlocked.', 'Ours'],
  ],
  onScreen: ['198.51.100.42', '511 MIN', '77 OF 80 · 30 s'],
  composition: 'One table alone on an empty ground; then the plain of eighty.',
  purpose: 'Why a public address is a problem, with a real experiment.',
  assumes: ['A rented machine'],
  establishes: ['Anything public is found and tried'],
  link: 'Draw a wall.',
  keep: ['511 minutes is the average time to a first break-in; 96% (77 of 80) in 30 s is one attacker\'s sweep', 'The passwords were weak on purpose: a small caption says so', '198.51.100.42 is a documentation address'],
});
S('the-wall', 'One thing stands in front', 'Private network', 'wall', {
  camera: ['The pieces of the machine, and a wall going up round them', 'From above', 'Backs off as the wall is drawn; comes round to its one opening', 'Stays with the one table'],
  say: [
    'So before anything is switched on, you draw a wall. Inside it is a private network. The machines can talk to each other, and none of them has an address outside.',
    'The database goes in. The code goes in. Redis, the queue, all of it.',
    'One thing stands in front, a load balancer, with the only public address. It can pass requests in to the code, and that is all it can do.',
    'The probes keep coming. They find a wall.',
  ],
  see: [
    [0, 'A line is drawn on the ground round an empty yard and rises into a wall. Inside, machines light and join; their outside numbers fade.', 'wall'],
    [1, 'The heavy table is set inside, at the back; the ride code, the light store (logo Redis, on its word) and the line in front of it.', 'database'],
    [2, 'One piece in the wall\'s single opening, with the number on it and the name api.rides.example. From it one way runs in, through the door, to the ride code, and to nothing else.', 'balancer'],
    [3, 'The probes come, touch the wall, go along it, and go away.', 'probes'],
  ],
  onScreen: ['198.51.100.42', 'api.rides.example'],
  composition: 'The walled yard from above; the opening toward the viewer.',
  purpose: 'The second answer: nothing that matters can be reached.',
  assumes: ['Someone is looking'],
  establishes: ['A private network, and one public front'],
  link: 'A wall is no use if the key is in the street.',
  keep: ['The seal on a request (TLS) is opened at the door, not here: the load balancer passes sealed requests on to the door of either building (layer 4), and the door reads, sorts and counts, as in Backend. The voice says "to the code" because this video has no door of its own', 'Public and private parts of one network, not swaps', 'The order inside: code and store in front, table at the back'],
});
S('five-minutes', 'Five minutes', 'The key', 'wall', {
  camera: ['A key in a page of code; then a street of pages', 'Close, then from above', 'Follows the page out; holds on the clock', 'Through the opening, out'],
  say: [
    'A wall is no use if the key is lying in the street. Someone is testing something late at night, writes a key into a file, and the file goes up to a public page with the rest of the code.',
    'Unit 42 tried that too, in twenty twenty-three. A stranger was using the key within five minutes.',
  ],
  see: [
    [0, 'A file with one line lit, AWS_SECRET_ACCESS_KEY=…, and the page it is on sliding out under the wall into the street.', 'key'],
    [1, 'A clock beside the page; before it reaches 5 MIN the line is lifted off, and somewhere a row of rented machines lights up for somebody else.', 'stranger'],
  ],
  onScreen: ['AWS_SECRET_ACCESS_KEY=…', '5 MIN'],
  composition: 'One lit line on a dark page.',
  purpose: 'A key that lasts is a key that leaks.',
  assumes: ['The wall'],
  establishes: ['Keys in public code are found in minutes'],
  link: 'Carry no keys.',
  keep: ['Unit 42, 2023: detected and used within five minutes of exposure on GitHub', 'No real key format beyond the variable\'s name'],
});
S('badges', 'Part of an hour in one room', 'Badges', 'wall', {
  camera: ['Machines being handed badges at the door', 'Level', 'Along the row of machines', 'Back in through the opening'],
  say: [
    'So the machines do not carry keys. Each one is handed a badge when it starts: this job, these doors, the next hour. Before the hour is up it gets a new one, and nobody has to touch it.',
    'Steal the badge, and you have part of an hour in one room. What if this one is gone? It runs out.',
  ],
  see: [
    [0, 'Each machine, as it lights, gets a badge: a job, two doors, a ring that runs down. Near the end of the ring a fresh badge drops into place.', 'badge'],
    [1, 'One badge is carried off; only one door opens for it, and in the next moment its ring runs out and it greys. Its empty outline is already filled.', 'Steal'],
  ],
  onScreen: ['1 h'],
  composition: 'The badge, close, with its ring.',
  purpose: 'The third answer: permission that runs out by itself.',
  assumes: ['The key'],
  establishes: ['Roles: short-lived, narrow permissions'],
  link: 'Now somebody taps in Tokyo.',
  keep: ['A role\'s credentials are temporary and replaced automatically'],
});

// ───────────────────────────── THE CABLE ─────────────────────────────
S('tokyo', 'Two hundred thirty-five', 'The cable', 'cable', {
  hero: true,
  camera: ['A map with one long cable from Tokyo to Frankfurt', 'From above', 'Runs along the cable, there and back', 'Out of the yard along its line'],
  say: [
    'Now someone taps in Tokyo. The question goes to Frankfurt, and the answer is back two hundred thirty-five milliseconds later.',
    'Some of that is physics. Even in a straight line, light in glass would need ninety-three. And cables do not run straight. They go around continents.',
    'And one tap is not one trip. Say hello, agree on a secret, and only then ask: three round trips, seven tenths of a second, before the first answer.',
  ],
  see: [
    [0, 'A bright point leaves Tokyo, runs a long way round to Frankfurt and back: 235 ms.', 'Tokyo'],
    [1, 'A ruler laid straight across the map: 93 ms. The cable beside it bends round coasts and continents.', 'straight'],
    [2, 'The same cable, three times there and back: the marks hello, a lock, a question; the timer ends at 705 ms.', 'three'],
  ],
  onScreen: ['235 ms', '93 ms', '705 ms'],
  composition: 'The cable fills the frame from edge to edge.',
  purpose: 'What distance costs.',
  assumes: ['The yard is in Frankfurt'],
  establishes: ['Distance is time, several times per tap'],
  link: 'Move what you can.',
  keep: ['9,300 km straight, 93 ms there and back in glass; the measured route is far longer', 'Connection, encryption, request: 3 × 235 = 705'],
});
S('copies-nearby', 'A ride is not a file', 'Edge copies', 'cable', {
  camera: ['Shelves in cities round the world; then one phone in Tokyo', 'From above, then close', 'Drops from the world to one shelf to one phone', 'From the cable to the city at its end'],
  say: [
    "For things that do not change, there is an easy way out. Keep copies nearby. The pictures, the map, the app's own code wait on shelves in cities all over the world: Cloudflare, CloudFront, Fastly. Eleven milliseconds.",
    'The map is there at once. Then the rider taps, and it is slow again. A ride is not a file. Nobody can keep a copy of something that has not happened yet.',
  ],
  see: [
    [0, 'From one shelf in Frankfurt copies go out to shelves in a hundred cities; one is round the corner from the phone in Tokyo: 11 ms. Real logos Cloudflare, CloudFront, Fastly.', 'copies'],
    [1, "The phone's map is there. The button sinks, and a point sets out along the whole long cable, three times there and back: 705 ms.", 'taps'],
    [1, 'On the shelf by the phone an empty place, with nothing to put in it.', 'happened'],
  ],
  onScreen: ['11 ms', '705 ms'],
  composition: 'The near shelf large; the far yard small at the end of its line.',
  purpose: 'Half the answer, and where it stops.',
  assumes: ['Distance is time'],
  establishes: ['A CDN serves what does not change; work has to happen somewhere'],
  link: 'So the work must move.',
  keep: ['Cloudflare, CloudFront and Fastly are swaps', 'Only files: the tap still crosses', 'A first tap: the phone has spoken to the shelf nearby and has no open line to Frankfurt yet, so all three trips are due, 705 ms'],
});
S('a-city-of-its-own', 'Nobody in Shibuya', 'A region', 'cable', {
  camera: ['Two yards on one map, Tokyo and Frankfurt', 'From above', 'Comes down between the two, then over the second', 'Along the cable for the last time'],
  say: [
    'So the work has to move too. A region is a group of buildings in one part of the world, and in Tokyo you can rent exactly what you rent in Frankfurt.',
    'Usually that is where the trouble starts, because two regions have to agree on the same data. Rides are the lucky case. Nobody in Shibuya will ever take a car in Berlin. Each city keeps its own cars and its own trips, and never has to ask the other.',
  ],
  see: [
    [0, 'A second yard rises in Tokyo, wall and all, the same pieces in the same places. The point from the phone turns in there: 11 ms.', 'region'],
    [1, 'The cable between the two yards goes quiet. Shibuya: a crossing, riders and cars. Berlin: a wet street, riders and cars. Not one line joins them.', 'Shibuya'],
  ],
  onScreen: ['TOKYO', 'FRANKFURT'],
  composition: 'Two equal yards, the silent cable between them.',
  purpose: 'The fourth answer, and the insight that makes rides easy.',
  assumes: ['The long cable'],
  establishes: ['Regions, and data that belongs to one place'],
  link: 'Back to the fire.',
  keep: ['Each region has its own store and its own table'],
});

// ───────────────────────────── TWO BUILDINGS ─────────────────────────────
S('two-buildings', 'One fire stays one fire', 'Two zones', 'two', {
  hero: true,
  camera: ['Two buildings, the same floors in each, and a small third one', 'Level', 'From one to the other and back, then to the third', 'Along the cable to Frankfurt; the glow is in the frame'],
  say: [
    'Back to Frankfurt, and the fire. A region is not one building. It is several sites, called availability zones, each of one building or more, up to a hundred kilometers apart. Far enough that one fire stays one fire, and close enough to answer each other in a few milliseconds.',
    'So everything runs twice. Forty-eight copies of the ride code in Zone A, forty-eight in Zone B. The load balancer deals to both, and every few seconds it asks each one, are you well?',
    'A third site, Zone C, holds very little: one more copy of the queue, and a vote. Two can never agree on which of them is gone. Three can.',
  ],
  see: [
    [0, 'Two buildings in the rain, far apart, a quick light passing between them; a ruler: UP TO 100 km.', 'zones'],
    [1, 'The same floors in both: 48 and 48. At the front one piece deals cards left and right; every few seconds a small lamp blinks on every copy, and each blinks back.', 'twice'],
    [2, 'Behind them, smaller, a third site with one short line of slips and one lamp; a thin thread from each site to the two others.', 'third'],
    [2, 'The thread between the two large ones goes dark for a moment; each of their lamps points at the other, and stays so. The third lamp points at one of them.', 'Two'],
  ],
  onScreen: ['ZONE A', 'ZONE B', 'ZONE C', 'UP TO 100 km', '48', '48'],
  composition: 'Two buildings of the same size with an empty distance between; the third small, behind.',
  purpose: 'The fifth answer: everything, twice, apart, and a third to say which.',
  assumes: ['The wall and its front'],
  establishes: ['Availability zones, and health checks', 'A majority: two members cannot lose one, three can'],
  link: 'Now one of them burns.',
  keep: ['AWS: up to about 100 km apart, single-digit milliseconds', '48 + 48 = 96; Zone C runs no copy of the ride code', 'The queue stands in all three sites and goes on writing with two of them'],
});
S('half-of-them-stop', 'The wipers go back and forth', 'Zone A', 'two', {
  hero: true,
  camera: ['Zone A going dark; then Zone B; then inside the car', 'Level, then through a windscreen', 'From the dark building to the lit one to the street', 'Stays between the buildings'],
  say: [
    'At four minutes past six, half of them stop answering. Two missed answers in a row, and nothing more is sent there.',
    'The other forty-eight take it all, and more are already starting. Redis has a copy in the other building, too.',
    'On the street, the wipers go back and forth, and that is all that happens.',
  ],
  see: [
    [0, "18:04:00. Zone A's lamps stop blinking back; one beat, two; and nothing more is dealt to that side.", 'half'],
    [1, "Zone B's floors brighten; more copies light above them, 48 → 96. The light store's twin is already full.", 'forty-eight'],
    [2, 'Through a windscreen: rain, wipers, a wet road, the round marker beside the wheel. Nothing else.', 'wipers'],
  ],
  onScreen: ['18:04:00', '48 → 96'],
  composition: 'The dark building, the lit one, then the windscreen: three quiet frames.',
  purpose: 'The fire, survived, so far.',
  assumes: ['Health checks'],
  establishes: ['Traffic leaves a dead zone in seconds'],
  link: 'So far.',
  keep: ['Zone B alone goes from 48 copies back to 96: 96 is the copies and nothing else, and DevOps finds 96 at 18:07:15', 'Within seconds, depending on how often health is checked', 'Nothing happens on the street: that is the event'],
});

// ───────────────────────────── SIXTY-EIGHT SECONDS ─────────────────────────────
S('the-one-that-cannot', 'The one that cannot', 'The twin', 'gap', {
  hero: true,
  camera: ['The heavy table in Zone A and its twin in Zone B', 'Level', 'From the table to its twin, close', 'Down through the floors to the bottom one'],
  say: [
    'But one thing here cannot simply run twice. The database.',
    'It has a twin in Zone B, with every row, written at the same moment. And the twin is only allowed to listen. If both could write, both could give away the same car, and there would be nobody to say which of them was right.',
    'So one of them is the real one. It was in the building that is burning.',
  ],
  see: [
    [0, 'On the lowest floor of each building, a heavy table: the only piece with a mark on it.', 'database'],
    [1, 'Each row pressed into the one appears in the other in the same beat. A slip tries to write on the twin, and cannot. For a moment, as it must not be: both write 714, for two riders.', 'twin'],
    [2, 'The mark, REAL, is on the table in Zone A. The glow has reached its floor.', 'burning'],
  ],
  onScreen: ['714', 'ZONE A', 'ZONE B'],
  composition: 'Two identical tables and one mark.',
  purpose: 'Why one place must be the one that decides, and what that costs.',
  assumes: ['Two buildings'],
  establishes: ['A standby has everything and may not write'],
  link: 'It has to move.',
  keep: ['The twin is written in step (synchronously)', 'Two writers would mean two answers'],
});
S('sixty-eight', 'Sixty-eight', 'Failover', 'gap', {
  hero: true,
  camera: ['The dark table seen from Zone B; then its twin, and a clock', 'Level', 'Looks from B toward A, once; then does not move: the clock is the only motion for a while', 'The table goes dark in the frame'],
  say: [
    'Something has to decide that it is dead, and not just slow. From Zone B, a burned building and a cut cable look the same. So Zone C is asked as well, and two out of three agree.',
    'The twin finishes what it was told, and becomes the real one. Then everyone who knew the old one by name is sent to the new one.',
    "Amazon's own documents say to expect sixty to a hundred twenty seconds. Tonight it takes sixty-eight.",
    'For sixty-eight seconds, nothing in the whole system can be made final.',
  ],
  see: [
    [0, 'From Zone B along its thread toward A, twice, one over the other: at the end of the one a burned building, at the end of the other a cut cable. From where B stands the dark is the same.', 'same'],
    [0, "Zone C's lamp looks the same way, finds the same dark, and lights beside B's: 2 OF 3.", 'agree'],
    [1, 'The twin presses its last rows. The mark lifts off the one and travels to the other; a name, db.internal, lets go of the one and finds the other.', 'twin'],
    [2, 'A slip with 60–120 s and the Amazon RDS logo; beside it our clock, at 68.', 'sixty'],
    [3, 'The log strip under both tables: blank, running, blank.', 'final'],
  ],
  onScreen: ['2 OF 3', 'db.internal', '60–120 s', '68 s'],
  composition: 'The travelling mark in the middle, the clock above it.',
  purpose: 'What a failover is: a vote, and a wait.',
  assumes: ['The twin', 'A third site with a vote'],
  establishes: ['Agree, promote, point the name: about a minute'],
  link: 'And meanwhile?',
  keep: ['Zone B never promotes itself: that would be the two writers of the-one-that-cannot', "In a managed database the vote is the provider's own control, which stands across the zones; Zone C's lamp stands for it", 'AWS documents 60 to 120 s, and that it changes the DNS name; never 0', '18:04:00 to 18:05:08'],
});
S('the-line-holds', 'Sixty-eight seconds in a line', 'The line holds', 'gap', {
  hero: true,
  camera: ['The line filling; the street; the twin starting to write', 'From above, then level', 'From the crowd to the line, up to a car, down to the table', 'The blank log strip becomes the line'],
  say: [
    'A hundred eighty thousand people are using it, and every second thousands more tap. Some phones will give up waiting. The servers refuse nobody.',
    'The new rides stand in the queue, on disk, in the two sites that are not burning. The rides already under way do not need the database at all. The driver has the route, and the positions are in memory.',
    'At five minutes and eight seconds past six the twin starts to write, and the line runs down. Anything that was sent twice carries the same key, and is written once.',
    'People call that zero downtime. The downtime was sixty-eight seconds. It was spent standing in a line, behind the wall.',
  ],
  see: [
    [0, 'Phones that have just tapped, all over the city: MATCHING. On a few a ring runs out.', 'phones'],
    [0, 'Under them every slip goes into the line, in Zone B and in the small third site in the same beat, and the line grows out of the frame.', 'refuse'],
    [1, 'Car 714 on the road: its route a line ahead of it, its dots falling into the light store. The heavy table is not joined to any of it.', 'route'],
    [2, '18:05:08. The twin presses a row, and another, and the line shortens from the front. Two slips with the same key come up together; one is written.', 'twin'],
    [3, 'The whole minute as one strip: the rides under way above, unbroken; under it sixty-eight seconds of line, inside the wall.', 'zero'],
  ],
  onScreen: ['MATCHING', '2 OF 3', '18:05:08', '68 s'],
  composition: 'The line is the subject: it grows, holds, and runs down.',
  purpose: 'The twist: the outage happened; it was held in a line, behind the wall.',
  assumes: ['Failover is a wait'],
  establishes: ['Zero downtime is a wait held by a queue'],
  link: 'And that is why the ride keeps going.',
  keep: ['The servers refuse nobody; a phone that has waited 30 s gives up by itself, and whoever tapped before 18:04:38 may have seen that (its own story: episode 5). So nothing here says that nobody saw it', 'Same key, written once'],
});

// ───────────────────────────── WHERE IS IT ─────────────────────────────
S('also-for-rent', 'Also for rent', 'The rest', 'close', {
  camera: ['The two buildings, floor by floor', 'Level', 'One slow rise past the floors', 'Up from the lowest floor'],
  say: [
    'The same buildings rent out a great deal more. Shelves for files, for photos and receipts, that grow without anyone buying a disk.',
    'Functions that exist only while they run, for the receipt at the end of the ride.',
    'Even that database and its twin, and the queue, are rented whole. Someone else repairs them at three in the morning.',
    'All of it rented, and all of it standing somewhere.',
  ],
  see: [
    [0, 'A floor of shelves that lengthen as boxes are put on them; logos Amazon S3, Google Cloud Storage, Cloudflare R2.', 'Shelves'],
    [1, 'An empty floor; a small machine appears, prints one receipt, and is gone; logos AWS Lambda, Google Cloud Run.', 'Functions'],
    [2, 'The floor with the heavy table: it is taken apart and put back at 03:00 with nobody of ours there, while its twin holds the mark; logo Amazon RDS, again, and Google Cloud SQL.', 'database'],
    [3, 'All the floors at once, and the sites standing in the rain.', 'somewhere'],
  ],
  onScreen: ['03:00'],
  composition: 'One floor at a time fills the frame.',
  purpose: 'The rest of the cloud roadmap in passing.',
  assumes: ['The buildings'],
  establishes: ['Object storage, functions, managed services'],
  link: 'The ride ends.',
  keep: ['The database of scenes 14 to 16 is a rented one (Amazon RDS): this scene says so, it does not bring a new one', 'Named in passing only', 'Swaps within each floor, not across floors'],
});
S('where-is-it', 'What if this one is gone', 'Close', 'close', {
  hero: true,
  camera: ['The street at 18:24; then the two copies of Strasbourg; then the street', 'Level with the car', 'Settles, and does not move as the block comes down', 'Down from the buildings to the road'],
  say: [
    'Twenty-four minutes past six. The rider gets out, and never knows.',
    'In Strasbourg the game came back, because there was room for it a thousand kilometers away. The progress did not, because every copy of it was on the same site.',
    "That is the cloud. It is always somebody's building. So of everything you keep there, ask: what if this one is gone?",
  ],
  see: [
    [0, '18:24. Car 714 at a curb; its door opens and the round marker stands on the pavement. Behind it, far off, one building is dark and one is lit.', 'rider'],
    [1, 'The two copies again, the far one lit and the near one dark.', 'Strasbourg'],
    [2, 'The lit building, and beside it, for the first time, its own empty outline. The block lowers like a hood.', 'building'],
  ],
  onScreen: ['18:24'],
  composition: 'The rider small at the curb, the two buildings behind.',
  purpose: "The opening's question, left with the viewer.",
  assumes: ['The whole video'],
  establishes: ['Ask of everything where it is and what if it is gone'],
  link: 'Ends on the closed street.',
  keep: ['Only documented facts about Strasbourg', 'The empty outline beside the building that survived'],
});

await episode({
  n: 3, id: 'uth-3-cloud', chapters: CHAPTERS, scenes,
  title: 'The Data Center Burned Down. Your Ride Kept Going.',
  kicker: 'every piece of a cloud answers one question, what if this one is gone',
  lede: "A building burns with the rider aboard, and the ride goes on. Every piece of a cloud is somebody's answer to one question: what if this one is gone? A slice you can ask for again, a wall, a badge that runs out, copies nearby and a region far away, everything twice in two buildings, with a third site to say which of them is gone. And then the one thing that cannot be in two places has to move, and for sixty-eight seconds nothing can be made final, while no server turns anyone away: the new rides stand in a line.",
  entities: [
    CORNER, BLOCK,
    { id: 'building', name: 'Zone A and Zone B', means: 'two buildings far apart with the same floors', states: ['both lit', 'Zone A glowing', 'Zone A dark'] },
    { id: 'zone-c', name: 'Zone C', means: 'a small third site: one more copy of the queue, and a vote' },
    { id: 'outline', name: 'The empty outline', means: 'beside a piece: what if this one is gone' },
    { id: 'slice', name: 'A slice', means: 'a rented part of a machine' },
    { id: 'yard', name: 'The walled yard', means: 'the private network: one front, everything else inside' },
    { id: 'badge', name: 'A badge', means: 'a permission for one job that runs out' },
    { id: 'cable', name: 'The cable', means: 'Tokyo to Frankfurt, far longer than the straight line' },
    { id: 'shelf', name: 'Shelves', means: 'copies of files, near the rider (edge) or in the building (storage)' },
    { id: 'table', name: 'The heavy table and its twin', means: 'the database and its standby; only the one with the mark may write' },
    { id: 'line', name: 'The line', means: 'the queue, on disk in all three sites, where new rides wait; it goes on with two of them' },
    { id: 'rust-copy', name: 'The two copies of Strasbourg', means: 'a true event: servers rebuilt 1,000 km away, progress lost with the site' },
  ],
  production: {
    heroShots: [
      { title: 'The glow and the car', text: 'the-fire and tonight: a burning building and a car that drives on.' },
      { title: 'The sweep', text: 'someone-is-looking: 77 of 80 tables in one pass of light.' },
      { title: 'Nobody in Shibuya', text: 'a-city-of-its-own: two yards and a silent cable.' },
      { title: 'The wipers', text: 'half-of-them-stop: the event is that nothing happens.' },
      { title: 'The travelling mark', text: 'sixty-eight: one mark goes from one table to the other.' },
      { title: 'The strip', text: 'the-line-holds: rides under way, unbroken, over sixty-eight seconds of line.' },
    ],
    continuity: [
      'The empty outline beside a piece always means: what if this one is gone.',
      '18:04:00 the fire, 18:05:08 writes back, 18:24 the rider out; round marker, car 714.',
      'Frankfurt is our yard; Tokyo is the one step outside the storm.',
      'It burns. It is never lightning.',
    ],
    openQuestions: ['LOOK: not picked.', 'A licensed photograph of the Strasbourg fire has to be found, or the print becomes a typeset slip.', 'VOICE: nothing spoken yet. src/voice/script.ts gives the voice its own spelling for EC2; check that, Unit 42, Shibuya and Strasbourg on the first run.', 'NUMBERS are illustrative except the fire, Rust, Unit 42 and the AWS failover time.'],
  },
  newTo: ['A virtual machine as a rented slice', 'A private network and a load balancer', 'A role: permission that runs out', 'A CDN, and where it stops', 'A region and an availability zone', 'A standby, and what a failover takes'],
  brief: {
    topic: 'What the cloud is, told as answers to "what if this one is gone": virtual machines, a private network and load balancer, short-lived roles, distance, CDNs and regions, availability zones, and the failover of a database.',
    objective: 'The viewer can say what a virtual machine, a private network, a role, a CDN, a region and an availability zone each protect against, and why a failover is a wait that something has to hold.',
    minutes: 8,
    hook: { mode: 'supplied', text: 'On the tenth of March, twenty twenty-one, a data center in Strasbourg burned down. Three point six million websites went dark. One of the things inside was a video game called Rust. Eleven hours later its twenty-five servers were running again, a thousand kilometers away. The players\' progress was gone for good. It had been backed up, on the same site.' },
    notes: ['ONE QUESTION, EVERY CHAPTER: what if this one is gone? (asked aloud in two-outcomes, badges and where-is-it; everywhere else by the empty outline).', 'ONE TWIST, LAST: the one that decides was in the building that burned; zero downtime was sixty-eight seconds in a line behind the wall. It is never said that nobody saw it: phones give up after thirty seconds.', 'THE EVENT COMES FIRST here, in the first frame: no other episode opens that way.'],
    facts: [
      { statement: 'OVHcloud Strasbourg, 10 March 2021: SBG2 destroyed, SBG1 damaged; 3.6 million websites across 464,000 domains, by Netcraft\'s count, including banks, news, shops and government sites.', source: 'Netcraft; The Register; Data Center Dynamics', status: 'checked' },
      { statement: 'Facepunch (Rust): 25 EU servers lost; all running again within 11 hours, at OVH Poland, about 1,000 km away; player progression was not backed up offsite.', source: 'PC Gamer interview, March 2021', status: 'checked' },
      { statement: 'Unit 42, 2021: 80 Postgres honeypots with weak credentials; mean time to first compromise 511 minutes; one actor compromised 96% of the 80 within 30 seconds.', source: 'Unit 42; Security Affairs', status: 'checked' },
      { statement: 'Unit 42, 2023: an actor detected and used exposed IAM credentials within five minutes of exposure on GitHub.', source: 'Unit 42, EleKtra-Leak', status: 'checked' },
      { statement: 'AWS availability zones: meaningfully distant, up to 60 miles (100 km), single-digit millisecond latency, synchronous replication possible.', source: 'AWS Fault Isolation Boundaries', status: 'checked' },
      { statement: 'RDS Multi-AZ failover times are typically 60–120 seconds; the failover changes the DNS record of the instance to point to the standby.', source: 'Amazon RDS User Guide', status: 'checked' },
      { statement: 'A cluster of two has a majority of 2 and tolerates no failure; a cluster of three has a majority of 2 and tolerates one. A quorum queue on two nodes is not tolerant to a network partition; on three it is.', source: 'etcd FAQ; RabbitMQ documentation, Quorum Queues', status: 'checked' },
      { statement: 'Tokyo to Frankfurt and back about 229–235 ms measured; 9,333 km straight, 93 ms there and back in fibre; three round trips = 705 ms; 48 + 48 = 96; 18:04:00 + 68 s = 18:05:08.', source: 'economize.cloud; calculation', status: 'checked' },
    ],
    leaveOut: ['Pricing', 'Provider comparisons', 'Kubernetes in the cloud', 'Multi-region databases', 'Serverless beyond one line', 'The way out (a NAT gateway): workers inside still call the bank', 'DNS beyond the name that moves'],
    check: { question: 'For sixty-eight seconds nothing could be made final. What held the new rides, why did the rides under way not notice, and why did it take a third site to decide?' },
  },
});
