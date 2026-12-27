// Under the Hood, episode 2, Frontend: the storyboard, written by hand (2026-12-01). What a phone shows before it knows,
// from the first white screen to a car that is guessed sixty times a second.
//
//     node scripts/uth/ep2-frontend.mjs [--dry | --sheet]   (scripts/uth/series.mjs says what each does)
//
// The plan is docs/under-the-hood/ep2/plan.md. The look is not picked, so the pictures name things and events only.
import { BLOCK, CORNER, episode } from './series.mjs';

const CHAPTERS = [
  ['open', "The car that isn't there", '#22252B'], ['load', 'Before the first tap', '#6C7A89'], ['tap', 'The tap', '#2F8F83'],
  ['truth', 'One truth', '#4A5560'], ['ghost', 'The ghost', '#D9614C'], ['close', 'Where they meet', '#22252B'],
];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, ...o }); }

// ───────────────────────────── THE CAR THAT IS NOT THERE ─────────────────────────────
S('ghost-car', 'Two cars', 'Two cars', 'open', {
  hero: true,
  camera: ['A phone with a car gliding on its map; past its top edge, the real street', "Over the phone's top edge", 'Tips up from the screen to the street and stops with both in the frame', 'The video opens on the phone, rain on its glass'],
  say: [
    'On the phone, the car has turned the corner.',
    "On the street, it hasn't moved. It is sitting at a red light, forty meters back.",
    'Nothing is broken. The car on your screen was never really there.',
  ],
  see: [
    [0, 'From the first frame: a phone, close, rain on its glass. On its map car 714 glides smoothly round a corner.'],
    [1, "The camera tips up past the phone's edge. On the real street the same car stands at a red light.", 'street'],
    [1, 'Both in one frame, and a line from the one to the other: 40 m.', 'forty'],
    [2, 'The car on the map drives on. The one on the street does not.', 'never'],
    [2, 'For a breath the gliding car comes apart into a row of faint frames with one solid one among them, and closes again.', 'really'],
  ],
  onScreen: ['714', '40 m'],
  composition: 'The phone in the lower half, the street above its edge; the line between the two cars is the one bright thing.',
  purpose: "The title's picture in five seconds: two cars that should be one.",
  establishes: ['What a screen shows and what is there can differ while everything works'],
  link: 'It would not be the first map to do that.',
  keep: ['This is the moment explained in red-light: the same corner, the same 40 m', 'Car 714, on its way to rider 4821 (round)'],
});
S('phantom-cabs', 'A screen saver', 'Phantom cabs', 'open', {
  hero: true,
  camera: ['Another map, with four cars by a pin; then the same map twice', 'Straight on', 'Holds on the one map, then on the two side by side', "The phone's map changes into another phone's map"],
  say: [
    'In twenty fifteen an Uber driver opened the passenger app. The map showed four cars right beside her. The nearest, it said, was seventeen minutes away.',
    'She asked. A support agent told her to think of the map as a screen saver.',
    'A spokesperson said the cars and their positions were generally accurate.',
    'Whatever they were, she had booked none of them. The one you book is real, and a frontend still makes up most of what you see.',
  ],
  see: [
    [0, 'A plain map, a pin, and four cars standing right beside it; under them: 17 MIN.', 'four'],
    [1, "The four cars leave their streets and drift, bouncing off the edges of the map as on an old computer left alone. Uber's real logo.", 'screen'],
    [2, "Beside it, the same size, the same map once more, standing still: four cars on their streets, a tick at each. Uber's logo again.", 'spokesperson'],
    [3, 'Both maps stand there for a moment, neither larger; then the four cars go out one after another.', 'booked'],
    [3, 'One car is left, the booked one, 714: solid for one frame, faint for a long row of others. Then only the glass of the phone, dark, with rain on it.', 'frontend'],
  ],
  onScreen: ['17 MIN', '714'],
  composition: 'The two maps the same size, one beside the other: neither wins.',
  purpose: 'A real dispute about the same thing: the map that shows what is not there.',
  establishes: ['Even companies describe their own maps in two ways'],
  link: 'What is a screen?',
  keep: ['Both answers at the same size: Uber disputed the claim', 'The dispute was about cars she had not booked; the twist is about the one that is. The line says the difference and takes no side', 'The words, for the description: “think of this as a screen saver on a computer”; “The number of cars and their location are generally accurate.”', "The driver is not named; the article changed her name", 'Never a faked page'],
});
S('the-trick', 'Before it knows', 'The trick', 'open', {
  camera: ['The dark glass of the phone; the street far behind it', 'Straight on, then through', 'Goes through the glass', 'The four cars go out'],
  say: [
    'A phone cannot see the street. Everything on it happened somewhere else, a moment ago, and came through the air in pieces.',
    'So every good screen plays the same trick. It shows you something before it knows, and puts it right before you notice.',
    'Follow one ride from the first white screen to the curb, and you meet the whole frontend doing that, one piece at a time.',
  ],
  see: [
    [0, 'Behind the glass, far off, the street; from it single pieces float in through the rain and land on the glass, one late, one out of order.', 'pieces'],
    [1, 'On the glass a faint picture appears before its pieces do; the pieces land and the faint picture turns solid, shifting by a hair.', 'before'],
    [2, 'The block lifts under the phone like the hood of a car. Under it this time: not servers, but the inside of the phone, laid out in a row.', 'Follow'],
  ],
  onScreen: [],
  composition: 'The glass fills the frame, then the lifted block.',
  purpose: 'The thesis of the episode: show it before you know it, put it right before they notice.',
  assumes: ['Two cars that should be one'],
  establishes: ['A frontend shows likely things early and corrects them'],
  link: 'The first thing it shows is nothing.',
  keep: ['Faint = a guess, solid = known: this pair is used in every scene from here on'],
});

// ───────────────────────────── BEFORE THE FIRST TAP ─────────────────────────────
S('white-screen', 'Nothing but white', 'White', 'load', {
  hero: true,
  camera: ["A white phone in the rain, the street behind it", 'Level with the phone', 'Does not move: the waiting is the picture', 'Back out through the glass, to the corner'],
  say: [
    'One minute to six, in the rain. The rider opens the app, as it was first built, and for more than five seconds there is nothing there.',
    'A free car drives past behind the phone.',
    'Nothing has crashed. The phone is still unpacking.',
  ],
  see: [
    [0, "The round rider's phone: white, with rain on it. A small timer beside it runs: 5.4 s.", 'nothing'],
    [1, 'Behind it a car with its roof light on comes into the frame, passes, and is gone.', 'drives'],
    [2, 'Through the white, faintly, a very large parcel coming down a thin pipe.', 'unpacking'],
  ],
  onScreen: ['5.4 s'],
  composition: 'The white phone in the middle of a moving street: the only still thing.',
  purpose: 'The crisis of loading, seen on the street.',
  assumes: ['The trick'],
  establishes: ['An app has to arrive before it can do anything'],
  link: 'What is in there?',
  keep: ['5.4 s on 4G for 3.8 MB', 'The same street and the same kind of car as later in cut-by-screen'],
});
S('the-parcel', 'One box with everything in it', 'The parcel', 'load', {
  camera: ['The parcel, opened', 'From above', 'Goes into the box, layer by layer', 'Into the white of the screen'],
  say: [
    'What is coming down is one file of JavaScript, three point eight megabytes. Open it up. A map engine. Charts for a page of past trips. The whole settings screen. And a crowd of small helpers, each one brought along by another.',
    'Nobody decided to send all that. Every part of an app asks for what it needs, and it all gets packed into one box.',
    'And until the box has arrived and been read to the end, the phone cannot draw a single button.',
  ],
  see: [
    [0, 'A box marked app.js · 3.8 MB on a scale. It opens: a huge block (the map engine), charts, a settings screen, and dozens of small blocks strung to one another.', 'Open'],
    [1, 'Threads: one small button pulls a block, that block pulls three, those pull ten, and all of them fall into the same box.', 'asks'],
    [2, 'A reading light moves through the box from front to back. At the very back, small: the button. The screen outside is still white.', 'read'],
  ],
  onScreen: ['app.js · 3.8 MB'],
  composition: 'The box fills the frame; the button is the smallest thing in it.',
  purpose: 'Where the weight comes from: nobody chose it.',
  assumes: ['The white screen'],
  establishes: ['Dependencies bring dependencies; one bundle makes everything wait for everything'],
  link: 'Cut it.',
  keep: ['Types add nothing to this box: TypeScript is gone before it ships', 'The map engine is the heaviest part'],
});
S('cut-by-screen', 'The first ninety-two kilobytes', 'Bundler', 'load', {
  hero: true,
  camera: ['The box on a cutting table; then the phone', 'From above, then level with the phone', 'Follows the first small box out to the glass', 'Out of the box'],
  say: [
    'The tool that packs the box can also cut it. It is called a bundler: Vite, Rspack or webpack. It works out which screen needs which piece, throws out what nothing uses, and packs a box for each.',
    'The first one is ninety-two kilobytes. In six tenths of a second there is a button.',
    'The map is still on its way, so the screen draws an empty gray street with a place for it. Nobody minds. They were looking for the button.',
    'Frameworks like Next and Nuxt go one step further. A server draws that first screen, and sends it already drawn.',
  ],
  see: [
    [0, 'Lines run from each screen to the pieces it uses. Pieces no line reaches fall away. The rest parts into small boxes, one a screen. Logos Vite, Rspack, webpack.', 'bundler'],
    [1, 'The smallest box goes first: 92 KB. The phone outside: 0.6 s, and a button.', 'ninety-two'],
    [2, 'Behind the button an empty street in faint lines, with an outline where the map will be. The map arrives and fills the outline.', 'gray'],
    [3, 'The first screen again, coming down the pipe as a finished picture instead of a box; logos Next.js and Nuxt.', 'server'],
  ],
  onScreen: ['92 KB', '0.6 s'],
  composition: 'The first small box is the subject: it leaves, and the camera goes with it.',
  purpose: 'Splitting by screen, and the placeholder: the trick for the first time.',
  assumes: ['The parcel'],
  establishes: ['A bundler splits and drops code', 'A placeholder holds the place of what has not come'],
  link: 'Now there is a button.',
  keep: ['Vite, Rspack and webpack are swaps; Next.js and Nuxt are a different thing, shown later and apart', 'Faint outline = not here yet'],
});

// ───────────────────────────── THE TAP ─────────────────────────────
S('one-bar', 'The button answers first', 'Optimistic', 'tap', {
  hero: true,
  camera: ["The round rider's button and its answer; then a phone on the next corner with one bar of signal", 'Close', 'From the one phone along the wet street to the other; holds there through two versions of the same tap', 'Stays on the phone as the rain gets heavier'],
  say: [
    'Now the tap. Here the answer is back in twenty-eight milliseconds. One street on, with one bar of signal, it takes a second or two. And no phone knows beforehand which it will be.',
    'If the button waited for it, it would just sit there looking dead, and the rider would press it again.',
    'So it does not wait. The moment it sinks, the screen says matching, and nothing has left the phone yet.',
    'That is an optimistic update. Show the answer you expect, send the question, and be ready to take it back.',
  ],
  see: [
    [0, "The round rider's button sinks, a card leaves, and the answer is back: 202, 28 ms.", 'answer'],
    [0, 'The camera goes on along the wet street to the next corner: a plain marker, its phone with one bar of signal, the button still up.', 'bar'],
    [1, 'The same tap on that phone, as it would be: the button sits sunk and gray. It sinks again, and again.', 'waited'],
    [2, 'The tap once more: in the same frame the button sinks, a faint MATCHING is on the screen; the card is still standing at the edge of the phone.', 'matching'],
    [3, 'Faint MATCHING, the card leaving into the rain, and a thin thread between them, so that the one can be pulled back by the other.', 'ready'],
  ],
  onScreen: ['202', '28 ms', 'MATCHING'],
  composition: 'The button in the middle, large; the bar of signal readable.',
  purpose: 'The trick again: the answer is shown before the question is sent.',
  assumes: ['Faint = a guess'],
  establishes: ['An optimistic update shows the likely answer at once, because the phone cannot know how long the real one will take'],
  link: 'The question is out in the rain.',
  keep: ['The round rider (4821) is answered in 28 ms, as in every episode: nothing on that phone is lost or late', 'The one-bar phone belongs to another rider, a plain marker one street on', 'MATCHING is faint until the answer is back', 'A tap is the button sinking, never a finger'],
});
S('the-phones-copy', "The phone's copy", 'Server state', 'tap', {
  camera: ['The card in the rain; then a small shelf inside the phone', 'Follows the card; then close on the shelf', 'Out with the card, back with the answer, in to the shelf', 'Leaves the one-bar phone with the card'],
  say: [
    'On its way, the first try is lost. The app sends it again. It carries the same key, so sending it twice is safe, and this one gets through.',
    'Now and then the answer is no: a sign-in has run out. Then the screen takes its word back, gives the rider the button again, and says why.',
    'So the phone keeps a copy of what the server knows, and has to know how old that copy is. Libraries like TanStack Query and SWR look after it: what was asked, what came back, and what is only hoped for.',
  ],
  see: [
    [0, 'The card goes out into the rain and does not arrive. A second one follows with the same key on it, b20d, and gets through; a 202 comes back along the same way and MATCHING turns solid.', 'lost'],
    [1, 'A third phone, another answer: 401, before anything was accepted. The faint MATCHING is drawn back along its thread, the button rises again, and beside it stands a seal whose ring has run out.', 'sign-in'],
    [2, 'Inside the phone a short shelf of cards: one asked, one answered, one only hoped for and faint; each with a small clock. Logos TanStack Query and SWR.', 'copy'],
  ],
  onScreen: ['Idempotency-Key: b20d', '202', 'MATCHING', '401'],
  composition: 'The card alone in the rain; then the shelf, three cards and three clocks.',
  purpose: 'Sending again, taking back, and the copy of the server that every app keeps.',
  assumes: ['Optimistic update'],
  establishes: ['Server state is a copy with an age', 'A repeated request carries the same key'],
  link: 'And on the first corner the answer comes.',
  keep: ['202 = accepted, not finished: from then on MATCHING is true, and solid. Only what is refused before it (401) takes a faint MATCHING back; a bank card that fails later, in the queue, comes as news and not as a take-back', "Sending again is the app's own doing, and safe because of the key: TanStack Query repeats queries by itself, and mutations only when told to", 'TanStack Query and SWR are swaps; Zustand and Redux are a different job and are not shown'],
});
S('nan-minutes', 'NaN minutes', 'The contract', 'tap', {
  hero: true,
  camera: ['The card on the round rider\'s phone; then the two pieces of code it fell between', 'Close', 'From the screen to the server\'s reply and back', 'Back along the wet street to the first corner'],
  say: [
    'Back on the first corner, the answer comes: seven-fourteen, three minutes. One evening last spring it said: NaN minutes.',
    'That afternoon someone on the server had renamed a field, from eta minutes to eta seconds. The screen still asked for the old name, got nothing, and rounded it.',
    'The app is written in TypeScript, which checks that every piece fits every other piece. But it checked the app against the app. Nobody had told it that the server had changed.',
    "So teams write the agreement down once, in OpenAPI or Protocol Buffers, and build both sides from it. Now the same rename turns a line red on a developer's screen, before it can reach anyone's phone.",
  ],
  see: [
    [0, 'The answer lands on the card: 714 · 3 MIN.', 'three'],
    [0, 'The same card on another evening, no rain on the glass: 714 · NaN MIN.', 'NaN'],
    [1, "The server's reply, real code: { \"car\": 714, \"eta_seconds\": 180 }. Under it the screen's line: Math.round(reply.eta_mins). The name in it finds nothing to hold on to.", 'renamed'],
    [2, "Two halves of one sheet: the app's pieces all tick against each other inside their half. The server's half is torn off and has moved. Logo TypeScript.", 'TypeScript'],
    [3, 'One sheet in the middle with the field on it; both halves are cut from it. The name is changed on the sheet, and in the same moment the line eta_mins turns red on a developer\'s screen. Logos OpenAPI, Protocol Buffers.', 'agreement'],
  ],
  onScreen: ['714 · 3 MIN', '714 · NaN MIN', 'eta_seconds', 'Math.round(reply.eta_mins)'],
  composition: 'The line of code and the reply one over the other, large enough to read both names.',
  purpose: 'A broken contract, and why types alone do not see it.',
  assumes: ["The phone's copy"],
  establishes: ['Types check the app against itself', 'A shared contract checks both sides'],
  link: 'The number is right now. The screen is not.',
  keep: ['Tonight the answer is 3 MIN, as in every episode: NaN is another evening', 'OpenAPI and Protocol Buffers are agreements written down, in no language\'s hands; tRPC is not (it reads the types off a TypeScript server, without a schema), so it is not a swap here', 'TypeScript alone does not catch this: types built from the API do', 'Math.round(undefined) is NaN'],
});

// ───────────────────────────── ONE TRUTH ─────────────────────────────
S('three-answers', 'One screen, three answers', 'Three answers', 'truth', {
  hero: true,
  camera: ["The phone's screen, then the same screen lifted apart into its pieces", 'Three-quarter', 'Comes round as the pieces lift', 'Stays on the phone'],
  say: [
    'Look again, though. Built piece by piece, a screen ends up like this. The banner says searching. The card says three minutes. The map shows no car at all. One screen, three answers.',
    'Each of them is right about something it heard. They just did not all hear it.',
  ],
  see: [
    [0, 'The screen: a banner with a turning ring, a card 714 · 3 MIN, an empty map.', 'banner'],
    [0, 'The three lift off the glass and stand apart, each with its own small note pinned on its back, and the three notes differ.', 'answers'],
    [1, 'A message comes down between them; it touches the card, and passes the banner and the map by.', 'all'],
  ],
  onScreen: ['714 · 3 MIN'],
  composition: 'Three pieces, the same size, at three heights.',
  purpose: 'The crisis of state: pieces that each keep their own.',
  assumes: ['The answer arrived'],
  establishes: ['Pieces of a screen can contradict each other'],
  link: 'It has happened to larger screens.',
  keep: ['The three notes: searching, matched, nothing'],
});
S('the-wires', 'A hundred fifty-three wires', 'The wires', 'truth', {
  camera: ['Two places on a page, then all the pieces of a screen and the wires between them', 'Three-quarter', 'Pulls back as wires are added', 'The three pieces become two of another page'],
  say: [
    'Facebook had this in its chat. One place showed a count of unread messages, another showed the list of conversations, and each kept its own record. Read one message, and two records had to change.',
    'When only one did, people were told about a message that was not there.',
    'You can wire the pieces to each other. But eighteen pieces can need a hundred fifty-three wires, and someone always forgets one.',
  ],
  see: [
    [0, "A small red 1, and beside it a list with one bright row; a note on the back of each. Facebook's real logo. The row is opened, and both notes have to be rewritten.", 'count'],
    [1, 'Only one is. The row is dark, and the 1 is still there.', 'told'],
    [2, 'Eighteen pieces of our screen; wires from each to each, added one by one until the pieces can hardly be seen: 153. One is missing.', 'hundred'],
  ],
  onScreen: ['1', '153'],
  composition: 'The red 1 alone first; then the tangle fills the frame.',
  purpose: 'A documented case, and why wiring does not scale.',
  assumes: ['Three answers'],
  establishes: ['Derived numbers kept apart drift apart'],
  link: 'Stop wiring.',
  keep: ["From Facebook's own Flux documentation (unread count and thread list) and InfoQ, 2014 (told of messages that were not there)", '18 × 17 / 2 = 153', 'React itself was public a year before Flux'],
});
S('one-state', 'The screen is a function', 'One state', 'truth', {
  hero: true,
  camera: ['The tangle, emptying; then one card in the middle and the pieces round it', 'Three-quarter', 'Closes in on the one card, then back out to the whole screen', 'The wires drop'],
  say: [
    'The way out was to stop wiring the pieces together. Keep one copy of what is true, in one place, and draw the whole screen from it.',
    'When something happens, change it there. The screen is worked out again, and only the pieces that came out different are touched.',
    'That is the idea inside React, Vue, Svelte and Angular. The screen is a function of the state. With one state, there is nothing left to disagree.',
  ],
  see: [
    [0, 'All the wires fall. The notes come off the backs of the pieces; one card stands in the middle: status: matched, car: 714, eta: 3.', 'copy'],
    [1, 'A field on the card changes. The whole screen is drawn again in faint lines; where it matches what is there, nothing happens; three pieces differ and are replaced.', 'worked'],
    [2, 'The line UI = f(state) over the card and the screen; real logos React, Vue, Svelte, Angular in turn. Banner, card and map all say the same.', 'React'],
  ],
  onScreen: ['status: matched', 'UI = f(state)'],
  composition: 'One card in the middle and the screen drawn round it.',
  purpose: 'The idea under every component framework.',
  assumes: ['The wires'],
  establishes: ['One state, and the screen is worked out from it', 'Component frameworks are swaps for this idea'],
  link: 'And now the car has to move.',
  keep: ['React, Vue, Svelte and Angular are swaps', 'Only the pieces that differ are touched'],
});

// ───────────────────────────── THE GHOST ─────────────────────────────
S('ask-or-be-told', 'Where is it? Where is it?', 'Polling', 'ghost', {
  camera: ['One phone and one car far apart; then the city', 'From above', 'Rises from one phone to fifty thousand', 'Out of the phone, up over the street'],
  say: [
    'Now the car has to move, and here is the trouble. It speaks once every three seconds.',
    'The obvious thing is to keep asking. Every second the phone asks, where is it? And two times out of three the answer is, nothing new.',
    'Fifty thousand people are watching a car tonight. That is fifty thousand questions a second, and thirty-three thousand of them are for nothing.',
    "Uber once counted. Four out of five requests that reached its servers were its own apps, asking again.",
  ],
  see: [
    [0, 'Car 714 lets out one dot; three seconds run down on a ring; another dot.', 'three'],
    [1, 'From the phone a question goes down every second; two come back empty, one with a dot.', 'asking'],
    [2, 'The city: 50,000 phones, and the empty answers as a rain that goes nowhere: 33,333 A SECOND.', 'thirty-three'],
    [3, "Five cards arrive at a door; four are blank. Uber's real logo.", 'Four'],
  ],
  onScreen: ['3 s', '2 OF 3 EMPTY', '33,333 A SECOND'],
  composition: 'One phone and one car with the questions between them; then the city.',
  purpose: 'Why asking again and again is waste.',
  assumes: ['One state'],
  establishes: ['Polling faster than the news is mostly empty'],
  link: 'Be told.',
  keep: ['At most 50,000 riders have a car to watch: 50,000 × 2/3 = 33,333', "Uber's own engineers: “80% of requests made to the backend API gateway were polling calls”, “at some point”, before it built its push platform"],
});
S('the-open-line', 'Leave the line open', 'Push', 'ghost', {
  camera: ['The same phone and car, one line between them', 'From above', 'Comes down the line toward the phone', 'Down from the city to the one phone'],
  say: [
    'So the phone asks once, and leaves the line open. A WebSocket, or server-sent events. When there is a new position, it comes down the line. When there is not, nobody says a word.',
    'That fixes the waste. It does not fix the car.',
  ],
  see: [
    [0, 'All the questions fold into one line that stays; at its end on the phone real code, new WebSocket(…), then new EventSource(…). A dot comes down it, and three seconds later another. Between them the line is quiet.', 'open'],
    [1, 'On the phone the car stands, then is somewhere else.', 'car'],
  ],
  onScreen: ['new WebSocket(…)', 'new EventSource(…)'],
  composition: 'One quiet line across the frame.',
  purpose: 'Push instead of poll, and the part it does not solve.',
  assumes: ['Polling'],
  establishes: ['An open connection is told, and only when there is news'],
  link: 'One dot every three seconds.',
  keep: ['The open line does not make the car smooth'],
});
S('skin-off', 'A dot, and three seconds of nothing', 'Skin off', 'ghost', {
  hero: true,
  camera: ['The map with its picture peeled away', 'Straight down', 'Does not move while the car jumps', "The map's picture lifts off like a sheet"],
  say: [
    'Peel the map away, and this is everything the phone was given. A dot. Three seconds of nothing. A dot.',
    'Play only the dots, and the car jumps down the street, twenty times a minute. It is perfectly honest, and nobody would trust it.',
    'A screen draws sixty pictures a second. So from one dot to the next there are a hundred eighty, and the phone has been told about one.',
  ],
  see: [
    [0, 'The map lifts off. Bare: a dot; a three-second ring; a dot further on.', 'Peel'],
    [1, 'The car drawn only on the dots: here, then there, then there.', 'jumps'],
    [2, 'The space between two dots is filled with a row of 180 small empty frames. One is solid. The rest are blank.', 'hundred'],
  ],
  onScreen: ['3 s', '180'],
  composition: 'Two dots and the row of frames between them, edge to edge.',
  purpose: 'What the phone really knows.',
  assumes: ['The open line'],
  establishes: ['Between two reports there are 180 frames and one fact'],
  link: 'Who draws the others?',
  keep: ['3 s × 60 = 180; 60 s / 3 s = 20 a minute'],
});
S('the-guess', 'A hundred seventy-nine', 'Dead reckoning', 'ghost', {
  hero: true,
  camera: ['The row of empty frames, filling', 'Straight down, then along the street', 'Runs along the frames as they fill', 'Stays on the two dots'],
  say: [
    'So it makes up the rest. It takes the last position, the last speed, and the route to your pin, and works out where the car would be by now. Then it draws that, a hundred seventy-nine times, until the next dot comes in.',
    'Sailors found their way across oceans like this, with a known speed, a known heading and a clock. They called it dead reckoning.',
  ],
  see: [
    [0, 'From the solid dot an arrow with its speed, 48 km/h, bends along the route to the pin. The empty frames fill one after another with a faint car, each a little further on.', 'works'],
    [1, "For a moment the street is a chart: a ship's position, a ruled line, a clock. Then the road is back.", 'Sailors'],
  ],
  onScreen: ['48 km/h'],
  composition: 'The faint cars in a line, each the size of the one before.',
  purpose: 'The mechanism: prediction along the route.',
  assumes: ['180 frames, one fact'],
  establishes: ['Dead reckoning: last position, speed and heading, and a clock'],
  link: 'As long as nothing changes.',
  keep: ['Prediction (extrapolation) along the route to the pin: that is why the drawn car turns the corner, and why the real one is bound to follow; an in-between of two known dots (lerp) is another thing and cannot overshoot', '48 km/h × 3 s = 40 m'],
});
S('red-light', 'Red', 'The ghost', 'ghost', {
  hero: true,
  camera: ['The guessed car on the map and the real one on the street, one over the other', 'Beside the street, the map laid over it', 'Follows both; the gap between them opens and closes', 'Lifts from the chart back to the corner of the opening'],
  say: [
    'Then the light turns red. The real car stops, and the phone has no idea. For up to three seconds the drawn one rolls on, round the corner, forty meters down a street the real one has not reached.',
    'The next dot lands, and the phone finds out that it was wrong.',
    'And it does not jump back, because a jump would show you that it had been guessing. It lets the drawn car slow down and wait, as if there were a light there too, until the real one catches up.',
    'Twenty times a minute your phone finds out how wrong it was. The whole craft is that you never see it.',
  ],
  see: [
    [0, "The light turns red. The real car stops. The faint car rolls on round the corner; the line between the two grows to 40 m: the opening's picture.", 'red'],
    [1, 'A dot comes down and lands on the real car, 40 m behind the faint one.', 'lands'],
    [2, 'First as it must not be: the car on the phone snaps backward. Then as it is: it slows, stands, and the real one comes round the corner and fills it.', 'jump'],
    [3, 'A minute of driving, fast: twenty dots, and at each a short line between faint and real, opening and closing. On the phone beside it the car only glides.', 'Twenty'],
  ],
  onScreen: ['40 m'],
  composition: 'The gap is the subject: it opens and closes in the middle of the frame.',
  purpose: "The twist: the screen is wrong all the time, and the work is in how it stops being wrong.",
  assumes: ['Dead reckoning'],
  establishes: ['Corrections are eased so that they are not seen'],
  link: 'And that is one piece of many.',
  keep: ['The same corner and the same 40 m as ghost-car', 'It waits; it never drives backward'],
});

// ───────────────────────────── WHERE THEY MEET ─────────────────────────────
S('around-it', 'Around it', 'The rest', 'close', {
  camera: ['The phone with its pieces laid out round it', 'From above and a little to one side', 'One slow pull back past each piece', 'From the gap back to the whole phone'],
  say: [
    'Around all this stands the rest of a frontend, and each piece is there because something went wrong without it.',
    'Styles that stay with their own piece, so that moving one button does not move forty others.',
    'A robot that taps through every screen before each release, because buttons do end up hidden behind banners, on phones nobody in the office owns.',
    "And a small reporter inside the app that sends a note home when a screen breaks in someone else's hand.",
  ],
  see: [
    [0, "The phone's inside laid out in its row: box, shelf, contract, state, line, guess. Round it, three more pieces, dark.", 'rest'],
    [1, 'One button is moved and forty others shift with it; then it is moved again, inside its own frame, and nothing else does. Logos Tailwind CSS and CSS Modules.', 'Styles'],
    [2, 'A row of phones of every size; a small light taps each screen in turn; on the narrowest a banner lies over the button, and the light stops there. Logos Playwright and Cypress.', 'robot'],
    [3, 'A phone far away goes dark; a small note leaves it and lands here. Logo Sentry.', 'reporter'],
  ],
  onScreen: [],
  composition: 'Each piece comes to the middle as it is named.',
  purpose: 'The rest of the frontend roadmap, each with its reason.',
  assumes: ['Every piece so far'],
  establishes: ['Styling, testing and error reports have reasons too'],
  link: 'Back to the corner.',
  keep: ['Named in passing only', 'Tailwind CSS and CSS Modules, and Playwright and Cypress, are swaps within their pair'],
});
S('where-they-meet', 'Where they meet', 'Close', 'close', {
  hero: true,
  camera: ['The corner, the phone in front of it', "Over the phone's top edge, as in the opening", 'Settles, and does not move as the block comes down', 'Comes down from the pieces to the phone'],
  say: [
    'Two and a half minutes past six. On the screen the car reaches the pin. On the street it reaches the curb. For the first time tonight, they are the same car.',
    'And that is a frontend. It shows you what is probably true, and gets it right before you look twice.',
  ],
  see: [
    [0, "18:02:30. On the screen the faint car comes to the pin; past the phone's edge the real one comes to the curb. The line between them shrinks, 12 m, 3 m, 0 m, and the two fall into one.", 'same'],
    [1, 'The phone is dark; the wet street, the car, the round marker aboard. The block lowers like a hood.', 'frontend'],
  ],
  onScreen: ['18:02:30', '0 m'],
  composition: "The opening's frame again, this time with one car.",
  purpose: "The opening's picture, resolved.",
  assumes: ['The whole video'],
  establishes: ['Show it before you know it, put it right before they notice'],
  link: 'Ends on the closed street.',
  keep: ['18:02:30, as in every episode', 'The same framing as ghost-car'],
});

await episode({
  n: 2, id: 'uth-2-frontend', chapters: CHAPTERS, scenes,
  title: "The Car on Your Screen Isn't Really There",
  kicker: 'what a phone shows before it knows, and how it puts it right',
  lede: 'On the phone the car has turned the corner; on the street it is still at a red light. Following one ride from the first white screen to the curb shows that the whole of a frontend is one trick: show it before you know it, and put it right before anyone notices. A placeholder before the map, an answer before the question, one truth for the whole screen, and a car that is worked out a hundred seventy-nine times for every once it is seen.',
  entities: [
    CORNER, BLOCK,
    { id: 'phone', name: 'The phone', means: 'the subject of the episode: its glass, its pieces, and its inside laid out in a row', states: ['white', 'button', 'matching, faint', 'matching, solid', '714 · 3 MIN'] },
    { id: 'real-car', name: 'The real car', means: 'car 714 on the street' },
    { id: 'other-rider', name: 'Another rider, one street on', means: 'a plain marker and a phone with one bar of signal: what is lost, late or refused happens there, never on the round rider\'s phone' },
    { id: 'guess', name: 'The guessed car', means: 'car 714 as the phone draws it: faint where it is worked out, solid where it is known' },
    { id: 'faint', name: 'Faint and solid', means: 'the episode\'s one pair: a guess, and something known' },
    { id: 'parcel', name: 'The parcel', means: "the app's code on its way to the phone", states: ['one box', 'cut by screen'] },
    { id: 'shelf', name: "The phone's shelf", means: 'its copy of what the server knows, each card with an age' },
    { id: 'contract', name: 'The sheet', means: 'the agreement both sides are cut from' },
    { id: 'pieces', name: 'The pieces', means: 'banner, card, map and the rest, each lifted off the glass', states: ['each with its own note', 'wired', 'drawn from one state'] },
    { id: 'line', name: 'The open line', means: 'a connection that is told when there is news' },
    { id: 'frames', name: 'The row of frames', means: '180 between two dots: one known, 179 worked out' },
    { id: 'two-maps', name: 'The two maps', means: 'a true dispute, 2015: both answers at the same size' },
  ],
  production: {
    heroShots: [
      { title: 'Two cars', text: 'ghost-car, red-light, where-they-meet: phone below, street above, and the line between the two cars at 40 m and at 0 m.' },
      { title: 'White', text: 'white-screen: the one still thing in a moving street.' },
      { title: 'NaN minutes', text: 'nan-minutes: one field with two names.' },
      { title: 'The tangle', text: 'the-wires to one-state: 153 wires, then none.' },
      { title: 'The row of frames', text: 'skin-off and the-guess: one solid frame in a hundred eighty.' },
    ],
    continuity: [
      'Faint is a guess and solid is known, in every scene, whatever the look.',
      'The red light of red-light is the one in ghost-car: same corner, same 40 m, same framing.',
      'Round is rider 4821; the car is 714; answered in 28 ms, told at 1.4 s, 18:02:30 at the curb, as in every episode. Nothing is lost on that phone.',
      'The inside of the phone is one row under the lifted block: box, shelf, contract, state, line, guess.',
    ],
    openQuestions: ['LOOK: not picked.', 'It is the app in a browser (a ride app\'s web version is real: Uber\'s m.uber core was about 50 KB, by its own account in 2017).', 'VOICE: nothing spoken yet. src/voice/script.ts gives the voice its own spelling for NaN, SWR and Vite (veet); check those, Nuxt and Rspack on the first run.', 'NUMBERS are illustrative and agree with the series\' table; the 2015 and 2014 events are documented.'],
  },
  newTo: ['A bundler, and a box per screen', 'An optimistic update', 'The phone\'s copy of what the server knows, with an age', 'A contract both sides are built from', 'A screen drawn from one state', 'Polling against push', 'Dead reckoning'],
  brief: {
    topic: 'How a frontend works: what is shipped and when, placeholders, optimistic updates, the copy of server state, a shared contract, one state for the whole screen, push instead of poll, and predicting a car between two positions three seconds apart.',
    objective: 'The viewer can explain why a car glides on a screen when its position arrives every three seconds, and say what a bundler, optimistic update, server-state library, generated types, component framework and push connection are each for.',
    minutes: 9,
    hook: { mode: 'supplied', text: "On the phone, the car has turned the corner. On the street, it hasn't moved. It is sitting at a red light, forty meters back. Nothing is broken. The car on your screen was never really there." },
    notes: ['ONE TRICK, EVERY CHAPTER: show it before you know it, put it right before they notice (placeholder, optimistic button, one state, predicted car).', 'ONE TWIST, LAST: the phone finds out how wrong it was twenty times a minute, and the craft is that nobody sees it.', 'NAMED ALOUD: bundler, optimistic update, TypeScript, WebSocket, server-sent events, dead reckoning. On screen only: UI = f(state), Idempotency-Key, 202, eta_seconds.'],
    facts: [
      { statement: 'Vice Motherboard, 27 July 2015: a driver saw four cars by her pin and a 17-minute wait; Uber Help told her to think of the map "as a screen saver on a computer"; a spokesperson said "The number of cars and their location are generally accurate."', source: 'vice.com, Uber\'s Phantom Cabs', status: 'checked' },
      { statement: "Facebook's Flux documentation: it set out to deal with derived data such as an unread count for message threads beside a list of threads; marking one read had to update both, and these cascading updates led to a tangled data flow.", source: 'facebookarchive.github.io/flux, In-Depth Overview', status: 'checked' },
      { statement: 'Uber: “At some point, 80% of requests made to the backend API gateway were polling calls.”', source: "Uber Engineering, Uber's Real-Time Push Platform", status: 'checked' },
      { statement: 'Flux helped Facebook remove a chat bug that told people of a new message when there was none.', source: 'InfoQ, May 2014', status: 'checked' },
      { statement: 'By default, TanStack Query will not retry a mutation on error; queries are retried three times.', source: 'TanStack Query documentation, Mutations and Query Retries', status: 'checked' },
      { statement: 'tRPC: fully typesafe APIs without schemas or code generation.', source: 'trpc.io', status: 'checked' },
      { statement: 'TypeScript types are erased: type annotations never change the runtime behavior of a program.', source: 'TypeScript Handbook, The Basics', status: 'checked' },
      { statement: '3 s × 60 pictures = 180; 60 / 3 = 20 a minute; 48 km/h for 3 s = 40 m; 18 × 17 / 2 = 153; 50,000 × 2/3 = 33,333.', source: 'Calculation', status: 'checked' },
    ],
    leaveOut: ['Styling systems compared', 'Testing in depth', 'Server rendering in depth', 'Native apps', 'State libraries compared'],
    check: { question: 'Why does the car on a map glide when its position arrives only every three seconds, and what does the phone do when it was wrong?' },
  },
});
