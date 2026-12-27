// Under the Hood, episode 4, DevOps: the storyboard, written by hand (2026-12-01). Every fare in the city reads zero, and
// the fix has to reach ninety-six running copies; every tool on the way makes one number smaller, how many people see it
// when you are wrong.
//
//     node scripts/uth/ep4-devops.mjs [--dry | --sheet]   (scripts/uth/series.mjs says what each does)
//
// The plan is docs/under-the-hood/ep4/plan.md. The look is not picked, so the pictures name things and events only.
import { BLOCK, CORNER, episode } from './series.mjs';

const CHAPTERS = [
  ['open', 'Zero euros', '#D9614C'], ['copy', 'By hand', '#6C7A89'], ['same', 'The same everywhere', '#4A5560'],
  ['scale', 'Ninety-six', '#2F8F83'], ['see', 'Eyes', '#D8A531'], ['break', 'All green', '#D9614C'], ['fix', 'Second try', '#2F8F83'], ['close', 'Almost nobody', '#22252B'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── ZERO EUROS ─────────────────────────────
S('zero-euros', 'Every fare is zero', '€0.00', 'open', {
  hero: true,
  camera: ['A phone with a fare on it; then the corner; then the city', 'Close, then from above', 'Rises from one phone to the whole city', 'The video opens on the fare'],
  say: [
    "Six o'clock, in the rain, and every fare in the city has just turned to zero.",
    'A hundred eighty thousand people are using the app, and right now all of them can ride for free.',
  ],
  see: [
    [0, 'From the first frame: a phone in the rain, a fare on it, €18.50, and above it its clock, 17:59. The clock turns to 18:00 and the fare to €0.00; on the phone beside it, the same; and the next.'],
    [1, 'The camera rises: fares over the whole city, all €0.00; a counter settles: 180,000.', 'hundred'],
  ],
  onScreen: ['17:59', '18:00', '€18.50', '€0.00', '180,000'],
  composition: 'One fare, large; then the city with one value on all of it.',
  purpose: "The title's picture in five seconds: a crowd, and a price that is wrong for everyone.",
  establishes: ['A bug that everyone sees at once'],
  link: 'So send a fix.',
  keep: ['18:00:00: the new evening prices come on, for the first time (otherwise yesterday would have shown it). A ride asked for before that (9042, 17:59:30) has its right fare, €18.50'],
});
S('seventy-eight-minutes', 'Seventy-eight minutes', 'CrowdStrike', 'open', {
  hero: true,
  camera: ['One small file, then a wall of screens', 'Straight on', 'Backs off from the file until the wall has no edge', 'The zeros become a wall of screens'],
  say: [
    'Why not just send everyone a fix? Because of the nineteenth of July, twenty twenty-four.',
    'At nine minutes past four in the morning, Universal Time, the security company CrowdStrike sent out an update. One file in it was bad. The program that checks such files had a bug of its own, and let it pass.',
    'No small group got it first. Seventy-eight minutes later it was pulled back, and about eight and a half million computers had been hit.',
  ],
  see: [
    [0, 'A typeset slip: 19 JULY 2024.', 'nineteenth'],
    [1, "04:09 UTC. A file slides under a checking light; the light itself has a crack in it, and shows a tick. CrowdStrike's real logo.", 'bad'],
    [2, 'The file goes out along every line at once. Screens turn blue, row after row, and among them real, licensed photographs from that morning: departure boards, a hospital desk, a shop. A counter to 8.5 million; a clock to 05:27.', 'group'],
  ],
  onScreen: ['19 JULY 2024', '04:09 UTC', '05:27 UTC', '8,500,000'],
  composition: 'The file alone, then a wall of screens that fills the frame.',
  purpose: 'A real event: one file that passed its check and went to everyone.',
  assumes: ['Everyone sees a bug at once'],
  establishes: ['A check can be wrong, and then it matters who gets the change first'],
  link: 'So the question is a different one.',
  keep: ["From CrowdStrike's own review: the validator's bug, 04:09 to 05:27 UTC", "8.5 million is Microsoft's first estimate, later said to be possibly off: say “about”"],
});
S('how-many', 'How many people see it', 'The number', 'open', {
  camera: ['One number on a dark ground', 'Straight on', 'Closes in on the number, then past it to the lifted block', 'The screens go out around their counter'],
  say: [
    'Everyone who writes software is wrong sometimes. So the question that counts is a different one. How many people see it when you are?',
    'That morning it was everyone behind eight and a half million computers. Everything in this video is a way of making that number smaller.',
  ],
  see: [
    [0, 'The counter stands alone; beneath it, small, an eye.', 'many'],
    [1, '8,500,000 over our own street; the block lifts like a hood, and under it stand, in a row, the places to come: a belt, a case, a page, ninety-six copies, three views, five lamps.', 'smaller'],
  ],
  onScreen: ['8,500,000'],
  composition: 'The number in the middle, nothing else; then the lifted block below it.',
  purpose: 'The question of the episode, as one number that shrinks from chapter to chapter.',
  assumes: ['Seventy-eight minutes'],
  establishes: ['The measure: how many people see a mistake'],
  link: 'The mistake itself is tiny.',
  keep: ['The number with the eye returns once a chapter, smaller each time: 8,500,000 · 180,000 · one machine · one neighborhood · 188'],
});

// ───────────────────────────── BY HAND ─────────────────────────────
S('one-line', 'One line', 'The bug', 'copy', {
  hero: true,
  camera: ['Two lines of code; then ninety-six places', 'Close, then from above', 'From the line out to the copies', 'Down through the lifted block to a screen with one line lit'],
  say: [
    'The bug is one line. At six, for the first time, the new evening prices came on, and with them a ride is paid by the second. A second costs about a cent and a half. Somebody rounded that to whole euros first, and then multiplied. Zero, twelve hundred fifty times.',
    "An engineer finds it within a minute. Round last, and ask the rider's card how many decimals its money has: two for euros, none for yen. The fix is one line as well.",
    'The hard part is that the old line is running in ninety-six places, and people are using every one of them.',
  ],
  see: [
    [0, 'Real code: round(rate) * seconds. The values drop into it: 0.0148 falls to 0, and 0 × 1250 is 0.', 'rounded'],
    [1, 'The line is put right: round(rate * seconds, card.currency.digits). The same values: 18.5, then 18.50.', 'last'],
    [2, 'The old line again and again, on ninety-six small machines, cards going in and out of every one; the eye, with 180,000.', 'ninety-six'],
  ],
  onScreen: ['round(rate) * seconds', 'round(rate * seconds, card.currency.digits)', '0.0148', '1250', '18.50', '180,000'],
  composition: 'One line across the frame, large enough to read; then the grid.',
  purpose: 'A small fix, and where it has to go. The word card in the fix is the plant for the twist, in plain sight.',
  assumes: ['The question'],
  establishes: ['Changing the code is easy; changing what is running is the work'],
  link: 'You could copy it over by hand.',
  keep: ['0.0148 × 1250 = 18.5; round(0.0148) = 0', 'The word card stays on screen for a full two seconds: twenty-seconds needs it', 'There are 96 copies from 17:59:00'],
});
S('the-eighth-server', 'The eighth server', 'Knight', 'copy', {
  hero: true,
  camera: ['Eight machines in a row', 'Level', 'Along the row; stops at the eighth', 'The grid thins to a row of eight'],
  say: [
    'You could copy it over by hand. In twenty twelve the trading firm Knight Capital did, over several days. There were eight servers. One was missed, and nobody checked.',
    'On the first of August the market opened. Seven servers did the new thing. The eighth woke up a piece of code that had not been used since two thousand three.',
    'Two hundred twelve small orders became millions. Forty-five minutes later the firm had lost more than four hundred sixty million dollars.',
  ],
  see: [
    [0, 'Eight machines. A sheet slides into one, the next, the next, day after day, 27 JULY 2012 and on; the eighth is passed by.', 'eight'],
    [1, '1 AUGUST 2012. Seven lamps of one colour; in the eighth, behind dust, an old lamp comes on: 2003.', 'eighth'],
    [2, '212 slips go into the eighth, and slips pour out of it without end; a clock to 45 min, a counter to $460,000,000.', 'millions'],
  ],
  onScreen: ['27 JULY 2012', '1 AUGUST 2012', '2003', '212', '45 MIN', '$460,000,000'],
  composition: 'The eighth machine, at the end of the row, is the subject throughout.',
  purpose: 'A real event: copying by hand.',
  assumes: ['What is running has to change'],
  establishes: ['By hand, one is missed'],
  link: 'So nobody copies anything.',
  keep: ["From the SEC's order: staged on successive days from 27 July; one technician, one of eight, no second check; code unused since 2003; 212 orders; 45 minutes; over $460 million", '1 August is when the market opened, not when it was copied'],
});
S('the-belt', 'The belt', 'CI', 'copy', {
  hero: true,
  camera: ['A belt, from a page of code to a shelf', 'Level, along the belt', 'Rides beside the change from one end to the other', 'The row of machines becomes a belt'],
  say: [
    'So nobody copies anything. A change goes onto a belt: GitHub Actions, or GitLab CI. It is built the same way every time, four hundred twelve tests are run against it, and if one of them fails, it is thrown off.',
    'What comes out at the end is sealed, stamped with a version, and put on a shelf. Two point four point one. From here on nobody can change it. They can only choose where it runs.',
  ],
  see: [
    [0, 'The new line rides onto a belt. It is put together under a press; 412 small lights pass over it. Beside it another change goes by with one red light, and is tipped off. Logos GitHub Actions, GitLab CI.', 'belt'],
    [1, 'A case closes on it; a stamp: v2.4.1. It stands on a shelf beside v2.4.0 and v2.3.9, and its seam is gone.', 'sealed'],
  ],
  onScreen: ['412', 'v2.4.1', 'v2.4.0'],
  composition: 'The change is always in the middle; the belt moves under it.',
  purpose: 'Continuous integration and a registry: one way for code to become a version.',
  assumes: ['By hand, one is missed'],
  establishes: ['Build, test, seal, shelve'],
  link: 'And a belt changes how much you put on it.',
  keep: ['GitHub Actions and GitLab CI are swaps; the shelf (a registry) is another thing'],
});
S('one-at-a-time', 'One at a time', 'Small changes', 'copy', {
  camera: ['A crate of eighty parts, then single parts on a belt', 'Level', 'From the crate to the belt', 'The shelf slides past; a crate stands at the end of it'],
  say: [
    'Back when a release cost a whole night, changes were saved up. Eighty at once, and if something broke, it could be any one of the eighty.',
    'With a belt there is nothing to save up for. One change goes out at a time. If something breaks, there is one thing it can be.',
    'DORA, the longest-running research into how software is shipped, keeps finding the same thing: speed and stability are not trade-offs. For most teams they come together.',
  ],
  see: [
    [0, 'A crate with eighty parts; smoke comes out of it somewhere; the parts are taken out one by one, and none of them is it.', 'eighty'],
    [1, 'Single parts on the belt, far apart; one lights red; it is lifted off, and the rest go on.', 'one'],
    [2, "Two needles on one dial, rising together. DORA's real logo.", 'together'],
  ],
  onScreen: ['80'],
  composition: 'The crate fills the frame; then one part alone in it.',
  purpose: 'Why shipping often is safer: a small change has few places to hide a fault.',
  assumes: ['The belt'],
  establishes: ['Small changes are easier to be wrong about'],
  link: 'What is in the sealed case?',
  keep: ["DORA's own words: “speed and stability are not tradeoffs”, the metrics “are correlated for most teams”", 'Eighty is illustrative'],
});

// ───────────────────────────── THE SAME EVERYWHERE ─────────────────────────────
S('one-laptop', 'On one laptop it runs', 'Containers', 'same', {
  camera: ['A laptop and a server; then one case opened in three places', 'Level', 'Follows the case from place to place', 'Off the end of the belt'],
  say: [
    "And what is a version sealed into? On the engineer's laptop the code runs. On the server it falls over, because one library there is a year older.",
    'So the code travels with everything it needs, down to that library, in a container: Docker or Podman. Open it on a laptop, on a test machine, on all ninety-six, and it is the same box.',
  ],
  see: [
    [0, 'The same small engine on two benches. On one it turns; on the other a part has an older number on it and it seizes. The eye, with 1.', 'library'],
    [1, 'A case packed in layers: the code, the library, the language, a thin system. It opens on three benches, and three engines turn. Logos Docker, Podman.', 'container'],
  ],
  onScreen: ['money 4.2', 'money 3.9', '1'],
  composition: 'Two benches; then one case three times.',
  purpose: 'Containers: the code and what it needs.',
  assumes: ['A sealed version'],
  establishes: ['The same box runs the same everywhere'],
  link: 'The place it lands in has to be the same, too.',
  keep: ['Docker and Podman are swaps', 'money is a made-up library name; one machine is how many see a laptop bug'],
});
S('written-down', 'A page of text', 'Infrastructure as code', 'same', {
  camera: ['Two rooms of switches; then a page; then two identical rooms', 'Straight on', 'From the one switch to the page to the rooms', 'The bench stands in a room'],
  say: [
    'The place it lands in has to be the same, too. Three months ago someone clicked one checkbox on the real servers and forgot about it. The test servers never had it.',
    'So the servers are written down. Terraform, OpenTofu, Pulumi: a page of text that says which machines, which doors, which settings. Build from it twice, and you get the same thing twice. Click something by hand, and the page says so.',
  ],
  see: [
    [0, 'Two rooms of switches that look alike; in one, a single switch is down.', 'checkbox'],
    [1, 'A page of text: lines light one by one, and a room builds itself from them, switch by switch; then again beside it, the same. A switch goes down by itself, and its line on the page lights. Logos Terraform, OpenTofu, Pulumi.', 'written'],
  ],
  onScreen: ['port = 5432', 'publicly_accessible = false'],
  composition: 'The page in the middle, a room on either side.',
  purpose: 'Infrastructure as code: the place, written down.',
  assumes: ['Containers'],
  establishes: ['Environments built from text, and drift that shows'],
  link: 'Ninety-six of them, though.',
  keep: ['Terraform, OpenTofu and Pulumi are swaps', 'No hand on the switch'],
});

// ───────────────────────────── NINETY-SIX ─────────────────────────────
S('eight-wanted', 'Eight wanted, seven running', 'The loop', 'scale', {
  hero: true,
  camera: ['A card with one number, and eight cases beside it', 'From above', 'Circles with the counting light', 'One of the rooms fills with eight cases'],
  say: [
    'Ninety-six copies. At two minutes to six there were eight, and nobody started the others.',
    'You do not tell Kubernetes what to do. You write down how many copies there should be, and it does one thing, over and over. It counts. Eight wanted, eight running. Eight wanted, seven running. So it starts one.',
    'A thermostat works like that. Nobody tells it when to heat. They tell it how warm it should be.',
  ],
  see: [
    [0, '17:58:00. Eight cases in a row of their own; the rain is only starting.', 'eight'],
    [1, 'A card: replicas: 8. A light runs along the cases and tallies 8, and again 8. One falls over; the light comes by and tallies 7; a new case stands up in the empty place, and it tallies 8. Logos Kubernetes, Amazon ECS, Nomad.', 'counts'],
    [2, 'The card becomes a dial on a wall with a small flame under it, and for a moment the light goes round between the two; then it is the card again.', 'thermostat'],
  ],
  onScreen: ['17:58:00', 'replicas: 8', '8', '7'],
  composition: 'The card and the row: the light goes round between them.',
  purpose: 'The one look inside a tool: wanted, counted, and the difference started.',
  assumes: ['The same box runs everywhere'],
  establishes: ['Desired state and a control loop'],
  link: 'Then it rains.',
  keep: ["The thermostat is the Kubernetes documentation's own example", 'Kubernetes, Amazon ECS and Nomad are swaps for this job'],
});
S('doubling', 'Every fifteen seconds', '8 to 96', 'scale', {
  hero: true,
  camera: ['Eight copies, then sixteen, then ninety-six', 'From above', 'Backs off at each doubling', 'Stays on the row as the rain comes down'],
  say: [
    'Then the rain begins, and all eight are drowning. A second loop watches how busy they are, and changes the number that is written down. At most it may double it, every fifteen seconds.',
    'Sixteen. Thirty-two. Sixty-four. Ninety-six. One minute, and nobody was called.',
  ],
  see: [
    [0, 'Each case has a gauge at the top; on the street spinners. A second light reads the gauges and writes on the card: 8 is struck out, 16 stands there.', 'changes'],
    [1, '16, 32, 64, 96, one each time a fifteen-second ring closes; the gauges sink at each step, and on the street the spinners stop. 17:59:00.', 'Sixteen'],
  ],
  onScreen: ['replicas: 16', '32', '64', '96', '15 s', '17:59:00'],
  composition: 'The grid grows and always fills the frame.',
  purpose: 'Autoscaling: a loop that changes what the other loop wants.',
  assumes: ['Wanted and running'],
  establishes: ['Autoscaling has a speed; nobody has to be there'],
  link: 'Now, before anyone changes anything: look.',
  keep: ['The default allows doubling (or four more) every 15 s: 8 → 96 in four steps', '8 × 12 = 96'],
});

// ───────────────────────────── EYES ─────────────────────────────
S('every-lamp-green', 'Every lamp is green', 'Blind', 'see', {
  hero: true,
  camera: ['The lit city with one dark patch; then a wall of green lamps', 'From above', 'Down into the patch, then back to the wall', 'Rises from the ninety-six'],
  say: [
    'Now, before anyone changes anything, look at this. The whole city is moving, except for one neighborhood. Nobody there can book. And every lamp on every machine is green.',
    'That is what being blind looks like. Nothing turns red. Nothing turns anything.',
  ],
  see: [
    [0, 'The city from above, all its cars moving; one patch stands still and dark. Below it, a wall of lamps: green, green, green.', 'neighborhood'],
    [1, 'The patch and the wall in one frame, and no line between them. The eye over the patch.', 'blind'],
  ],
  onScreen: [],
  composition: 'One dark patch in a moving city.',
  purpose: 'A fault no machine knows about.',
  assumes: ['Copies are kept alive'],
  establishes: ['Healthy machines can still fail people'],
  link: 'Three ways to see.',
  keep: ['The patch is found in three-views, and lights up there'],
});
S('three-views', 'That, where, why', 'Three views', 'see', {
  hero: true,
  camera: ['Three views of the same minute: a line, a path, a sentence', 'Straight on', 'From the line to the path to the sentence, closer each time', 'Into the dark patch'],
  say: [
    'So a system is watched in three ways. Metrics, numbers over time, in Prometheus and Grafana, say that something is wrong: one line, a little too high.',
    'A trace follows one single ride through every box it touches, and says where. OpenTelemetry writes it.',
    'And the log, line by line, says why: one old address, in one settings file. The neighborhood lights up.',
  ],
  see: [
    [0, 'A wall of flat lines; one of them a hair above its band. Logos Prometheus, Grafana.', 'Metrics'],
    [1, 'One ride from the dark patch drawn as a path through the boxes; one step of it twice as long as it should be. Logo OpenTelemetry.', 'trace'],
    [2, 'A scroll of lines running past; it stops on one, a real NGINX error: connect() failed (113: No route to host) … upstream: "http://10.0.3.7:8080". The address is changed, and the dark patch of the city starts to move. Logos Loki, Elasticsearch.', 'log'],
  ],
  onScreen: ['p99', 'connect() failed (113: No route to host) … upstream: "http://10.0.3.7:8080"'],
  composition: 'One view at a time, filling the frame.',
  purpose: 'Metrics, traces and logs, by what each can say.',
  assumes: ['Blind'],
  establishes: ['That, where, why'],
  link: 'Seeing is half of it.',
  keep: ['Metrics, traces and logs are three views, not swaps', '10.0.3.7 is a private address'],
});
S('ninety-seven', 'Ninety-seven emails', 'An alarm', 'see', {
  camera: ['A tray of envelopes under a bell; then a line on a chart', 'Level, then straight on', 'From the tray up to the bell, then onto the chart', 'The last log line folds into an envelope'],
  say: [
    "Seeing is half of it. On that August morning, in the hour and a half before the market opened, Knight's own systems sent ninety-seven emails naming the error. They were not built as alarms, and nobody acted on them.",
    'So a line is drawn beforehand. This many errors, in this many seconds, and something happens by itself.',
  ],
  see: [
    [0, 'Envelopes drop into a closed tray, one after another; a clock from 08:01 to 09:30; 97. Over the tray hangs a bell with no rope.', 'ninety-seven'],
    [1, 'A flat line on a chart; above it a second, ruled line. A rope runs from the ruled line to the bell.', 'drawn'],
  ],
  onScreen: ['08:01', '09:30', '97', '> 1% · 10 s'],
  composition: 'The bell over the tray; then the ruled line alone.',
  purpose: 'Seeing is not the same as being told; the limit that is set beforehand is the plant for the rollback.',
  assumes: ['Three views'],
  establishes: ['An alarm is a limit somebody drew, with something tied to it'],
  link: 'Now push the fix.',
  keep: ["97 emails between 08:01 and 09:30, not designed as alerts: from the SEC's order as retold; read the order's own wording before voicing", 'The ruled line returns in twenty-seconds'],
});

// ───────────────────────────── ALL GREEN ─────────────────────────────
S('four-hundred-twelve', 'Five out of ninety-six', 'Canary', 'break', {
  hero: true,
  camera: ['The case off the belt; the grid of ninety-six', 'From above', 'Follows the case to its five places', 'The belt delivers into the grid'],
  say: [
    'Two minutes past six. Two point four point one comes off the belt. Four hundred twelve tests, four hundred twelve green.',
    'It goes to five copies out of ninety-six. That is about one rider in twenty. They call it a canary, after the birds that miners carried.',
  ],
  see: [
    [0, '18:02:00. v2.4.1, with 412 lit points round it.', 'green'],
    [1, 'Five places in the grid take the new case; the other ninety-one keep v2.4.0. Of twenty cards, one goes to the five. Beside them, for a moment, a small bird in a cage. Logos Argo Rollouts, Flagger.', 'five'],
  ],
  onScreen: ['18:02:00', '412 / 412', 'v2.4.1', '5 OF 96'],
  composition: 'The five, together, in the middle of the grid.',
  purpose: 'A progressive release.',
  assumes: ['A limit drawn beforehand'],
  establishes: ['A canary: a few copies, a share of the riders, watched'],
  link: 'The fares are right.',
  keep: ['5 / 96 = 5.2%, about one in twenty', 'A plain Kubernetes rollout replaces copies; sending a share of traffic is a separate controller', 'Argo Rollouts and Flagger are swaps'],
});
S('twenty-seconds', 'Twenty seconds', 'It breaks', 'break', {
  hero: true,
  camera: ['The five; a rider with no card; a line crossing another line', 'From above, then close', 'Into one of the five, and out as they change back', 'Stays on the five'],
  say: [
    'In those five the fares are right again. And then a few riders start to see an error.',
    'They are riders whose company pays by invoice. They have no card. The new line asks a card that is not there, and none of the four hundred twelve tests had ever had such a rider in it.',
    'Twenty seconds later the five are put back, by themselves, because the errors crossed the line.',
    'A hundred eighty-eight people saw it. On all ninety-six it would have been three thousand six hundred, until somebody noticed.',
  ],
  see: [
    [0, '€18.50 on the phones of the five. Then, on one of them, 500.', 'error'],
    [1, "The new line again, the word card in it lit; a rider's record slides under it: card: null. The line closes on nothing. Behind it a row of 412 little test riders, every one of them holding a card.", 'invoice'],
    [2, 'The errors of the five climb and cross the ruled line; the five cases swap back to v2.4.0 on their own. 18:02:20.', 'crossed'],
    [3, 'The eye, and 188. Beside it, faint, 3,600.', 'saw'],
  ],
  onScreen: ['500', 'card.currency.digits', 'card: null', '18:02:20', '188', '3,600'],
  composition: 'The empty place where a card should be, very close.',
  purpose: 'The bug nobody had thought of, caught by the five.',
  assumes: ['Canary', 'The word card in the fix'],
  establishes: ['Automatic rollback on a limit set beforehand'],
  link: 'Every test passed.',
  keep: ['2% of riders pay by invoice: 3,600 of 180,000; × 5/96 = 188', 'A rider stays with one copy during the canary, so 188 is people, not requests', 'Only the five go back'],
});
S('the-last-test', 'The last test', 'The twist', 'break', {
  hero: true,
  camera: ['The four hundred twelve test riders, and behind them a street of real ones', 'Level', 'Past the test riders, out to the street', 'The 188 turns into the row'],
  say: [
    'Every test passed, and it still broke. Nobody was careless. A test can only look for the mistakes you have already thought of.',
    'So the last test is always the same one, real people, and it cannot be skipped. All you can choose is how many of them.',
  ],
  see: [
    [0, 'The 412 test riders in a neat row, each holding a card. Past the end of the row it is dark.', 'thought'],
    [1, 'The dark opens on the street: markers of every kind, round, square, and one with no card. A dial beside it: ALL, 1 IN 20.', 'people'],
  ],
  onScreen: ['ALL', '1 IN 20'],
  composition: 'The neat row and the open street behind it.',
  purpose: 'The twist: releasing is a test, and the only choice is on how many.',
  assumes: ['Twenty seconds'],
  establishes: ['Tests look backward; a release looks forward'],
  link: 'It could be put back. Why?',
  keep: ['No one is blamed'],
});

// ───────────────────────────── SECOND TRY ─────────────────────────────
S('two-at-once', 'Two versions, one table', 'The way back', 'fix', {
  camera: ['One table with two versions pulling at it', 'Level, close', 'Follows one column as it is added and another as it is taken away', 'The five and the ninety-one drop a line each to one table'],
  say: [
    'For those twenty seconds two versions were running side by side, on the same table. Going back was possible because the old one could still read everything that the new one had written.',
    'So when the shape of the data has to change, it changes in steps, days apart. Add the new column. Fill both. Move the readers over. And only when nobody reads the old one any more, take it away.',
  ],
  see: [
    [0, 'One table; from the left five cases of v2.4.1 read and write it, from the right ninety-one of v2.4.0. Every row fits both.', 'side'],
    [1, 'Another day, the same table: beside fare a column fare_cents is set in; both fill; the lines of the readers move across one by one; the old column is empty of lines, and slides out.', 'steps'],
  ],
  onScreen: ['v2.4.0', 'v2.4.1', 'fare', 'fare_cents'],
  composition: 'The table in the middle, one version on either side.',
  purpose: 'What makes going back possible, and how data changes shape without stopping.',
  assumes: ['The five were put back'],
  establishes: ['Two versions always run at once; expand, then contract'],
  link: 'Now the second try.',
  keep: ['Parallel change: expand, migrate, contract', "Tonight's fix changes no data: the second half is another day"],
});
S('second-try', 'Four hundred thirteen', 'v2.4.2', 'fix', {
  hero: true,
  camera: ['The same belt, the same five, then the whole grid', 'From above', 'Backs off as the share grows', 'A rider without a card is set at the end of the row'],
  say: [
    'Five minutes later there are four hundred thirteen tests, and two point four point two.',
    'Five copies. The lines stay flat. Forty-eight. Flat. All ninety-six, at eight minutes past six.',
    'And no ride is cut off on the way. A copy that is about to go takes no new riders, finishes the ones it has, and only then lets go.',
  ],
  see: [
    [0, 'One more test rider stands at the end of the row, with no card: 413. A case comes off the belt: v2.4.2.', 'thirteen'],
    [1, '18:07:15. Five; a flat line. 48; flat. 96. 18:08:00.', 'Five'],
    [2, 'One old case, close: its door closes to new cards; the last card inside is finished and leaves; the case folds up.', 'finishes'],
  ],
  onScreen: ['413', 'v2.4.2', '18:07:15', '5', '48', '96', '18:08:00'],
  composition: 'The grid turning from one version to the other in three steps.',
  purpose: 'The fix ships, and nobody is cut off.',
  assumes: ['Canary and rollback'],
  establishes: ['Progressive delivery to the end; a graceful stop'],
  link: 'Up on the street.',
  keep: ['18:07:15 to 18:08:00: two minutes after the writes are back (18:05:08), since nobody ships into a fire', 'A copy drains before it goes'],
});
S('fares-come-back', 'Corner by corner', 'Fixed', 'fix', {
  camera: ['The corner, then the city', 'From above', 'Rises slowly as the fares turn', 'Up through the block'],
  say: [
    'On the street the fares come back, corner by corner. And the rain stops.',
  ],
  see: [
    [0, 'The phone of the opening: €0.00 turns to €18.50. Then the next corner, then the city, like windows being lit.', 'fares'],
    [0, 'The last drops on the glass.', 'rain'],
  ],
  onScreen: ['€18.50', '18:08:00'],
  composition: "The opening's phone, and the city behind it.",
  purpose: 'The title paid off.',
  assumes: ['v2.4.2 everywhere'],
  establishes: ['The app was fixed while in use'],
  link: 'And that is one belt.',
  keep: ["The opening's phone and framing"],
});

// ───────────────────────────── ALMOST NOBODY ─────────────────────────────
S('beside-the-belt', 'Beside the belt', 'The rest', 'close', {
  camera: ['The belt and what stands beside it', 'From above and a little to one side', 'One slow pass along the belt', 'Down from the city to the belt'],
  say: [
    'There is more beside the belt, and each piece makes the number smaller. A switch inside the app, so that something new can be turned off without shipping anything.',
    'Secrets that are handed out at the door, and never written in the code.',
    'A phone that rings somebody, and a page that tells them what to try first.',
  ],
  see: [
    [0, 'A row of switches inside the case; one goes off, and a button on a thousand phones goes quiet. Logos LaunchDarkly, Unleash.', 'switch'],
    [1, 'At the mouth of the grid each case is given a sealed slip as it enters. Logo HashiCorp Vault.', 'Secrets'],
    [2, 'The bell, with its rope; under it a page with three lines. Logos PagerDuty, incident.io.', 'rings'],
  ],
  onScreen: [],
  composition: 'Each piece in the middle as it is named.',
  purpose: 'The rest of the DevOps roadmap in passing.',
  assumes: ['The belt, the grid, the eyes'],
  establishes: ['Feature flags, secret stores, on-call'],
  link: 'Back to that July.',
  keep: ['Named in passing only', 'The bell of ninety-seven, with its rope'],
});
S('almost-nobody', 'Almost nobody', 'Close', 'close', {
  hero: true,
  camera: ['The wall of screens, then five lamps, then the dry street', 'Straight on, then level with the street', 'Settles, and does not move as the block comes down', 'The bell becomes the counter'],
  say: [
    'After that July morning CrowdStrike promised to send its updates out in stages, starting with a canary deployment.',
    'That is most of DevOps. You are going to be wrong. Arrange to be wrong in front of almost nobody.',
  ],
  see: [
    [0, "The wall of screens again; this time a handful go blue, and the rest do not. CrowdStrike's real logo.", 'stages'],
    [1, 'The eye with its number: 8,500,000, 180,000, 188. The dry street, the right fares. The block lowers like a hood.', 'wrong'],
  ],
  onScreen: ['188'],
  composition: 'A handful of blue screens in a wall, then the street.',
  purpose: "The opening's event, answered, and the number at its smallest.",
  assumes: ['The whole video'],
  establishes: ['Be wrong in front of almost nobody'],
  link: 'Ends on the closed street.',
  keep: ["CrowdStrike's own words, spoken: “starting with a canary deployment”", 'The number with the eye, for the last time'],
});

await episode({
  n: 4, id: 'uth-4-devops', chapters: CHAPTERS, scenes,
  title: 'Fixing an App While 180,000 People Use It',
  kicker: 'every tool makes one number smaller: how many people see it when you are wrong',
  lede: 'At six the new evening prices come on for the first time, and every fare in the city reads zero. The fix is one line; the work is getting it into ninety-six copies that people are using. Every tool on the way makes one number smaller, how many people see it when you are wrong: everyone behind eight and a half million computers on one July morning, a hundred eighty-eight tonight. The fix passes four hundred twelve tests and breaks anyway, on five copies out of ninety-six.',
  entities: [
    CORNER, BLOCK,
    { id: 'fare', name: 'The fare', means: 'the thing that is wrong and is put right', states: ['€18.50', '€0.00'] },
    { id: 'eye', name: 'The number with the eye', means: 'how many people see it when you are wrong; once a chapter, smaller each time' },
    { id: 'code-line', name: 'The line of code', means: 'round(rate) * seconds, and its fix with the word card in it' },
    { id: 'eighth', name: 'The eighth server', means: 'Knight Capital, 2012: a true event' },
    { id: 'belt', name: 'The belt', means: 'build, test, seal, shelve' },
    { id: 'case', name: 'The case', means: 'a container image, stamped with its version' },
    { id: 'page', name: 'The page', means: 'the servers, written down' },
    { id: 'wish', name: 'The card with the number', means: 'how many copies there should be', states: ['replicas: 8', 'replicas: 16', 'replicas: 96'] },
    { id: 'grid', name: 'The ninety-six', means: 'the running copies of the ride code', states: ['8', '96 of v2.4.0', '5 of v2.4.1', '96 of v2.4.2'] },
    { id: 'views', name: 'The three views', means: 'a line, a path, a sentence: that, where, why' },
    { id: 'ruled', name: 'The ruled line', means: 'a limit drawn beforehand, with something tied to it' },
    { id: 'bell', name: 'The bell', means: 'an alarm: without a rope, then with one' },
    { id: 'test-riders', name: 'The test riders', means: '412 of them, every one holding a card; then 413' },
  ],
  production: {
    heroShots: [
      { title: 'Every fare', text: 'zero-euros and fares-come-back: one phone, then a city with one value on it.' },
      { title: 'One file', text: 'seventy-eight-minutes and almost-nobody: a wall of screens, all of them and then a handful.' },
      { title: 'The eighth', text: 'the-eighth-server: the last machine in a row, an old lamp behind dust.' },
      { title: 'The counting light', text: 'eight-wanted: a light that goes round between a card and a row.' },
      { title: 'Doubling', text: 'doubling: a grid that fills the frame four times.' },
      { title: 'card: null', text: 'one-line and twenty-seconds: a word in a line of code that closes on nothing.' },
      { title: 'The row and the street', text: 'the-last-test: 412 neat test riders, and behind them the open street.' },
    ],
    continuity: [
      'The number with the eye: 8,500,000 · 180,000 · 1 machine · 1 neighborhood · 188.',
      '17:58:00 rain, 17:59:00 ninety-six, 18:00:00 €0.00, 18:02:00 to 18:02:20 the canary, 18:07:15 to 18:08:00 the second try.',
      'v2.4.0 runs, v2.4.1 breaks, v2.4.2 fixes.',
      'The scale chapter goes back two minutes, to 17:58; every other scene is in order.',
      'The building that burns at 18:04 is not seen here.',
    ],
    openQuestions: ['LOOK: not picked.', "The SEC order's own wording on the 97 emails has to be read before voicing: sec.gov could not be opened from here on 2026-12-01, so the scene follows a retelling that quotes the order.", 'Licensed photographs of 19 July 2024 have to be found, or the wall is screens only.', 'VOICE: nothing spoken yet. src/voice/script.ts gives the voice its own spelling for GitLab CI; check that, OpenTofu, Pulumi, Podman and DORA on the first run.', "NUMBERS are illustrative except CrowdStrike's and Knight's."],
  },
  newTo: ['Continuous integration and a sealed version', 'Why small changes are safer', 'A container', 'Infrastructure as code', 'Desired state, a control loop, autoscaling', 'Metrics, traces, logs, and an alarm', 'A canary and an automatic rollback', 'Expand and contract'],
  brief: {
    topic: 'How software is changed while it is in use: continuous integration and sealed versions, small changes, containers, infrastructure as code, control loops and autoscaling, metrics, traces, logs and alarms, canary releases with automatic rollback, changing data in steps, and progressive delivery.',
    objective: 'The viewer can explain why a change that passed every test is still let out a little at a time, what makes going back possible, and what each tool on the way from a line of code to every running copy is for.',
    minutes: 9,
    hook: { mode: 'supplied', text: "Six o'clock, in the rain, and every fare in the city has just turned to zero. A hundred eighty thousand people are using the app, and right now all of them can ride for free. Why not just send everyone a fix? Because of the nineteenth of July, twenty twenty-four." },
    notes: ['ONE NUMBER, SHRINKING: how many people see it when you are wrong.', 'ONE TWIST: every test passed and it still broke; the last test is real people, and the only choice is how many. Planted in one-line (the word card in the fix), one-at-a-time and ninety-seven (the ruled line). Then the fix really ships.', 'NAMED ALOUD: container, Kubernetes, metrics, trace, log, canary. On screen only: p99, 500, card: null, replicas.'],
    facts: [
      { statement: "CrowdStrike, 19 July 2024: released 04:09 UTC, reverted 05:27 UTC; due to a bug in the Content Validator a bad Template Instance passed validation; remedies include a staggered deployment \"starting with a canary deployment\".", source: 'CrowdStrike, Preliminary Post Incident Review', status: 'checked' },
      { statement: "About 8.5 million Windows devices, less than one percent of all Windows machines (Microsoft's first estimate, later said to be possibly off).", source: 'Microsoft, 20 July 2024; TechRadar', status: 'checked' },
      { statement: 'Knight Capital, 2012: new code copied in stages on successive days from 27 July; one of eight servers missed, no second check; Power Peg unused since 2003; 212 small orders became millions over 45 minutes; over $460 million lost.', source: 'SEC order 34-70694, quoted by J. R. Varma', status: 'checked' },
      { statement: 'Ninety-seven automated emails naming the error ("Power Peg disabled") between 08:01 and 09:30, not designed as alerts; nobody acted on them before the open.', source: 'Doug Seven, Knightmare (2014), retelling the SEC order; the order itself is to be read before voicing', status: 'supplied' },
      { statement: "DORA's research has repeatedly demonstrated that speed and stability are not tradeoffs; the metrics are correlated for most teams. DORA is the largest and longest running research program of its kind.", source: 'dora.dev', status: 'checked' },
      { statement: 'A controller is a control loop that moves the current state closer to the desired state; the documentation\'s example is a thermostat.', source: 'kubernetes.io, Controllers', status: 'checked' },
      { statement: 'The default HorizontalPodAutoscaler may add at most 100% or 4 pods every 15 s when scaling up.', source: 'kubernetes.io', status: 'checked' },
      { statement: 'Kubernetes Deployments offer Recreate or RollingUpdate; Argo Rollouts adds canary steps and aborts when an analysis fails.', source: 'kubernetes.io; Argo Rollouts documentation', status: 'checked' },
      { statement: 'Parallel change: expand, migrate, contract.', source: 'Danilo Sato, martinfowler.com', status: 'checked' },
      { statement: '0.0148 × 1250 = 18.5; 8 × 12 = 96; 5/96 = 5.2%; 2% of 180,000 = 3,600; 3,600 × 5/96 = 188; 04:09 to 05:27 = 78 minutes.', source: 'Calculation', status: 'checked' },
    ],
    leaveOut: ['Version control basics', 'GitOps in depth', 'Service meshes', 'On-call practice in depth', 'Tool comparisons'],
    check: { question: 'Version 2.4.1 passed all 412 tests. Why did it break, why did only 188 people see it, and what made it possible to go back?' },
  },
});
