# Episode 2 · Frontend · full plan

Script v2, 2026-12-01 (the review carried out, below). Script, sentence-and-picture sheet, locked numbers, sources and decisions. Board `uth-2-frontend` carries the same nineteen scenes with this narration. **Nothing is voiced, drawn or rendered, and the look is not picked**, so the pictures say what is on screen and what happens to it, never a material or a style. It follows the [series plan](../series-plan.md).

The board and the tables below are written from [scripts/uth/ep2-frontend.mjs](../../../scripts/uth/ep2-frontend.mjs) (`node scripts/uth/ep2-frontend.mjs` for the board, `--sheet` for the tables). Once the narration is edited in the app, the board owns it.

## The episode in one paragraph

On the phone the car has turned the corner. On the street it is still at a red light, forty meters back. A phone cannot see the street, so every good screen plays one trick: it shows something before it knows, and puts it right before anyone notices. Following one ride from the first white screen to the curb meets the whole frontend doing that, one piece at a time: a small box that comes first while the map is still an outline; a button that answers before the question has left; one state that the whole screen is drawn from; and last the car itself, which reports once every three seconds and is drawn a hundred eighty times in between. The phone is wrong twenty times a minute, and the craft is that nobody sees it.

**Four jobs:** what is sent, and when · the tap, and the phone's copy of what the server knows · one truth for the whole screen · a car between two dots. **One trick, every chapter; one twist, last:** it is told how wrong it was twenty times a minute, and it does not jump back, because a jump would show that it had been guessing. **One look inside a tool:** a hundred eighty frames, one fact.

**After it the viewer can** say why a car glides when its position comes every three seconds, and what a bundler, an optimistic update, a server-state library, generated types, a component framework and a push connection are each for.

## Title, thumbnail, first thirty seconds

To agree before blocking.

**Titles to test (three, in Test & compare):**

1. **The Car on Your Screen Isn't Really There** (launch). A claim about something everyone has looked at.
2. **Your Phone Is Guessing. Twenty Times a Minute It's Wrong.** The twist as a number.
3. **How a Frontend Really Works (It Guesses)** Names the topic, for search.

**Thumbnails,** lettered by the image model, one per title:

- **A.** A real cab at a red light; over a phone's edge the same cab, see-through, already round the corner. `IT'S NOT` / `THERE` *In the video: 0:08.*
- **B.** A long row of frames with one solid cab and the rest faint. `ONE IS REAL.` / `179 ARE NOT.` *0:13, for a breath; explained from 6:40.*
- **C.** A phone with a cab half solid, half faint. `IT` / `GUESSES.` *0:13; the word frontend at 0:41.*

**The first thirty seconds** are scene 1 and most of scene 2: the two cars in one frame by 0:08, "the car on your screen was never really there" by 0:14, and the Uber driver with four cars beside her from 0:15.

**Two other openings, if this one does not hold:** start on the bare dots of scene 15 ("this is everything the phone was given") and reach the corner at 0:20; or start on the white screen of scene 4.

### Overlap to know about

**[The Genius System Behind the Uber App's Real-Time Map](https://www.youtube.com/watch?v=gHIs0Mdow8M)** (Philipp Lackner, 261k subscribers, 1 January 2026, 9:57) has **608k views**. By [a written summary of it](https://gist.ly/youtube-summarizer/how-uber-syncs-millions-of-drivers-in-real-time) it tells polling, push, dead reckoning and the phantom-cab story as Uber's system. That says two things: a car on a map pulls, and the fact under our twist is known to the people who watched it. Ours is the phone's side of the story, with no server in it; it shows the two cars in one frame; its twist is the correction, not the prediction; and the trick runs through the whole frontend. So: no "Uber" and no "real-time map" in title or thumbnail.

## Structure

| Chapter | Scenes | What breaks | What it earns | Seen on the street as |
|---|---|---|---|---|
| The car that isn't there (0:00) | 1–3 | the map and the street disagree; phantom cabs, 2015 | the trick: before it knows | one car round the corner, one at the light |
| Before the first tap (1:11) | 4–6 | 5.4 s of white | bundler, a box per screen, a placeholder, a first screen drawn on a server | a free car drives past a white phone |
| The tap (2:39) | 7–9 | another rider's one bar of signal; a sign-in that has run out; NaN minutes, one evening last spring | optimistic update, retry with the same key, the phone's copy, a shared contract | a button that answers; one that is given back |
| One truth (4:36) | 10–12 | one screen, three answers; Facebook's unread 1 | one state, a component framework | a phone that contradicts itself |
| The ghost (5:50) | 13–17 | 33,333 empty answers a second; a car that jumps | push, dead reckoning, a correction nobody sees | the drawn car rolls on past a red light |
| Where they meet (8:15) | 18–19 | forty buttons move; a hidden button; a screen that breaks elsewhere | scoped styles, browser tests, error reports | the two cars become one at the curb |

1,431 words, about **9:06** at the narrator's pace. It is not padded or cut toward a length.

Planted and paid off: 40 m and the red light (1 → 17) · faint and solid (3 → every scene → 19) · three seconds (13 → 15 → 17) · MATCHING, faint (7), then solid (8) · the block lifts (3) and closes (19).

## Numbers, locked

They agree with one another and with the [series' table](../series-plan.md#locked-numbers). All illustrative, except Uber's 80% and the two dated events.

| What | Number |
|---|---|
| The code | one box of 3.8 MB, 5.4 s of white → first box 92 KB, 0.6 s |
| Positions | one every 3 s; 20 a minute |
| Frames between two positions | 3 s × 60 = 180: 1 known, 179 worked out |
| The overshoot | 48 km/h × 3 s = 40 m |
| Asking every second | 2 of 3 answers empty; 50,000 × 2/3 = 33,333 a second |
| Uber's polling | 80% of requests to the API gateway, "at some point" |
| Wires between 18 pieces | 18 × 17 / 2 = 153 |
| The round rider's answer | 202 in 28 ms; 714 · 3 MIN at 1.4 s |
| The one-bar rider (another phone, one street on) | an answer takes a second or two; sent twice with one key, `b20d` |
| They meet | 18:02:30 |

## Said aloud, and only shown

**Said:** bundler, Vite, Rspack, webpack · Next, Nuxt · optimistic update · TanStack Query, SWR · TypeScript, OpenAPI, Protocol Buffers · React, Vue, Svelte, Angular · WebSocket, server-sent events · dead reckoning.

**Shown only:** `app.js · 3.8 MB` · `Idempotency-Key: b20d` · `202` · `401` · `eta_seconds` · `Math.round(reply.eta_mins)` · `UI = f(state)` · `new WebSocket(…)` · `new EventSource(…)` · Tailwind CSS, CSS Modules, Playwright, Cypress, Sentry.

**Real logos to collect once there is a look (21):** Uber, Vite, Rspack, webpack, Next.js, Nuxt, TanStack Query, SWR, TypeScript, OpenAPI, Protocol Buffers, Facebook, React, Vue, Svelte, Angular, Tailwind CSS, CSS Modules, Playwright, Cypress, Sentry. WebSocket and server-sent events are shown as the code that opens them.

## Narration and pictures

<!-- sheet: written by scripts/uth/ep2-frontend.mjs --sheet -->

### 1 · ghost-car · 0:00–0:15

The title's picture in five seconds: two cars that should be one.

| Line | Words | Picture |
|---|---|---|
| p0101 | On the phone, the car has turned the corner. | *On:* From the first frame: a phone, close, rain on its glass. On its map car 714 glides smoothly round a corner. |
| p0102 | On the street, it hasn't moved. It is sitting at a red light, forty meters back. | *street:* The camera tips up past the phone's edge. On the real street the same car stands at a red light. *forty:* Both in one frame, and a line from the one to the other: 40 m. |
| p0103 | Nothing is broken. The car on your screen was never really there. | *never:* The car on the map drives on. The one on the street does not. *really:* For a breath the gliding car comes apart into a row of faint frames with one solid one among them, and closes again. |

On screen: `714` · `40 m`.

### 2 · phantom-cabs · 0:15–0:45

A real dispute about the same thing: the map that shows what is not there.

| Line | Words | Picture |
|---|---|---|
| p0201 | In twenty fifteen an Uber driver opened the passenger app. The map showed four cars right beside her. The nearest, it said, was seventeen minutes away. | *four:* A plain map, a pin, and four cars standing right beside it; under them: 17 MIN. |
| p0202 | She asked. A support agent told her to think of the map as a screen saver. | *screen:* The four cars leave their streets and drift, bouncing off the edges of the map as on an old computer left alone. Uber's real logo. |
| p0203 | A spokesperson said the cars and their positions were generally accurate. | *spokesperson:* Beside it, the same size, the same map once more, standing still: four cars on their streets, a tick at each. Uber's logo again. |
| p0204 | Whatever they were, she had booked none of them. The one you book is real, and a frontend still makes up most of what you see. | *booked:* Both maps stand there for a moment, neither larger; then the four cars go out one after another. *frontend:* One car is left, the booked one, 714: solid for one frame, faint for a long row of others. Then only the glass of the phone, dark, with rain on it. |

On screen: `17 MIN` · `714`.

### 3 · the-trick · 0:45–1:11

The thesis of the episode: show it before you know it, put it right before they notice.

| Line | Words | Picture |
|---|---|---|
| p0301 | A phone cannot see the street. Everything on it happened somewhere else, a moment ago, and came through the air in pieces. | *pieces:* Behind the glass, far off, the street; from it single pieces float in through the rain and land on the glass, one late, one out of order. |
| p0302 | So every good screen plays the same trick. It shows you something before it knows, and puts it right before you notice. | *before:* On the glass a faint picture appears before its pieces do; the pieces land and the faint picture turns solid, shifting by a hair. |
| p0303 | Follow one ride from the first white screen to the curb, and you meet the whole frontend doing that, one piece at a time. | *Follow:* The block lifts under the phone like the hood of a car. Under it this time: not servers, but the inside of the phone, laid out in a row. |

On screen: nothing written.

### 4 · white-screen · 1:11–1:28

The crisis of loading, seen on the street.

| Line | Words | Picture |
|---|---|---|
| p0401 | One minute to six, in the rain. The rider opens the app, as it was first built, and for more than five seconds there is nothing there. | *nothing:* The round rider's phone: white, with rain on it. A small timer beside it runs: 5.4 s. |
| p0402 | A free car drives past behind the phone. | *drives:* Behind it a car with its roof light on comes into the frame, passes, and is gone. |
| p0403 | Nothing has crashed. The phone is still unpacking. | *unpacking:* Through the white, faintly, a very large parcel coming down a thin pipe. |

On screen: `5.4 s`.

### 5 · the-parcel · 1:28–2:00

Where the weight comes from: nobody chose it.

| Line | Words | Picture |
|---|---|---|
| p0501 | What is coming down is one file of JavaScript, three point eight megabytes. Open it up. A map engine. Charts for a page of past trips. The whole settings screen. And a crowd of small helpers, each one brought along by another. | *Open:* A box marked app.js · 3.8 MB on a scale. It opens: a huge block (the map engine), charts, a settings screen, and dozens of small blocks strung to one another. |
| p0502 | Nobody decided to send all that. Every part of an app asks for what it needs, and it all gets packed into one box. | *asks:* Threads: one small button pulls a block, that block pulls three, those pull ten, and all of them fall into the same box. |
| p0503 | And until the box has arrived and been read to the end, the phone cannot draw a single button. | *read:* A reading light moves through the box from front to back. At the very back, small: the button. The screen outside is still white. |

On screen: `app.js · 3.8 MB`.

### 6 · cut-by-screen · 2:00–2:39

Splitting by screen, and the placeholder: the trick for the first time.

| Line | Words | Picture |
|---|---|---|
| p0601 | The tool that packs the box can also cut it. It is called a bundler: Vite, Rspack or webpack. It works out which screen needs which piece, throws out what nothing uses, and packs a box for each. | *bundler:* Lines run from each screen to the pieces it uses. Pieces no line reaches fall away. The rest parts into small boxes, one a screen. Logos Vite, Rspack, webpack. |
| p0602 | The first one is ninety-two kilobytes. In six tenths of a second there is a button. | *ninety-two:* The smallest box goes first: 92 KB. The phone outside: 0.6 s, and a button. |
| p0603 | The map is still on its way, so the screen draws an empty gray street with a place for it. Nobody minds. They were looking for the button. | *gray:* Behind the button an empty street in faint lines, with an outline where the map will be. The map arrives and fills the outline. |
| p0604 | Frameworks like Next and Nuxt go one step further. A server draws that first screen, and sends it already drawn. | *server:* The first screen again, coming down the pipe as a finished picture instead of a box; logos Next.js and Nuxt. |

On screen: `92 KB` · `0.6 s`.

### 7 · one-bar · 2:39–3:15

The trick again: the answer is shown before the question is sent.

| Line | Words | Picture |
|---|---|---|
| p0701 | Now the tap. Here the answer is back in twenty-eight milliseconds. One street on, with one bar of signal, it takes a second or two. And no phone knows beforehand which it will be. | *answer:* The round rider's button sinks, a card leaves, and the answer is back: 202, 28 ms. *bar:* The camera goes on along the wet street to the next corner: a plain marker, its phone with one bar of signal, the button still up. |
| p0702 | If the button waited for it, it would just sit there looking dead, and the rider would press it again. | *waited:* The same tap on that phone, as it would be: the button sits sunk and gray. It sinks again, and again. |
| p0703 | So it does not wait. The moment it sinks, the screen says matching, and nothing has left the phone yet. | *matching:* The tap once more: in the same frame the button sinks, a faint MATCHING is on the screen; the card is still standing at the edge of the phone. |
| p0704 | That is an optimistic update. Show the answer you expect, send the question, and be ready to take it back. | *ready:* Faint MATCHING, the card leaving into the rain, and a thin thread between them, so that the one can be pulled back by the other. |

On screen: `202` · `28 ms` · `MATCHING`.

### 8 · the-phones-copy · 3:15–3:52

Sending again, taking back, and the copy of the server that every app keeps.

| Line | Words | Picture |
|---|---|---|
| p0801 | On its way, the first try is lost. The app sends it again. It carries the same key, so sending it twice is safe, and this one gets through. | *lost:* The card goes out into the rain and does not arrive. A second one follows with the same key on it, b20d, and gets through; a 202 comes back along the same way and MATCHING turns solid. |
| p0802 | Now and then the answer is no: a sign-in has run out. Then the screen takes its word back, gives the rider the button again, and says why. | *sign-in:* A third phone, another answer: 401, before anything was accepted. The faint MATCHING is drawn back along its thread, the button rises again, and beside it stands a seal whose ring has run out. |
| p0803 | So the phone keeps a copy of what the server knows, and has to know how old that copy is. Libraries like TanStack Query and SWR look after it: what was asked, what came back, and what is only hoped for. | *copy:* Inside the phone a short shelf of cards: one asked, one answered, one only hoped for and faint; each with a small clock. Logos TanStack Query and SWR. |

On screen: `Idempotency-Key: b20d` · `202` · `MATCHING` · `401`.

### 9 · nan-minutes · 3:52–4:36

A broken contract, and why types alone do not see it.

| Line | Words | Picture |
|---|---|---|
| p0901 | Back on the first corner, the answer comes: seven-fourteen, three minutes. One evening last spring it said: NaN minutes. | *three:* The answer lands on the card: 714 · 3 MIN. *NaN:* The same card on another evening, no rain on the glass: 714 · NaN MIN. |
| p0902 | That afternoon someone on the server had renamed a field, from eta minutes to eta seconds. The screen still asked for the old name, got nothing, and rounded it. | *renamed:* The server's reply, real code: { "car": 714, "eta_seconds": 180 }. Under it the screen's line: Math.round(reply.eta_mins). The name in it finds nothing to hold on to. |
| p0903 | The app is written in TypeScript, which checks that every piece fits every other piece. But it checked the app against the app. Nobody had told it that the server had changed. | *TypeScript:* Two halves of one sheet: the app's pieces all tick against each other inside their half. The server's half is torn off and has moved. Logo TypeScript. |
| p0904 | So teams write the agreement down once, in OpenAPI or Protocol Buffers, and build both sides from it. Now the same rename turns a line red on a developer's screen, before it can reach anyone's phone. | *agreement:* One sheet in the middle with the field on it; both halves are cut from it. The name is changed on the sheet, and in the same moment the line eta_mins turns red on a developer's screen. Logos OpenAPI, Protocol Buffers. |

On screen: `714 · 3 MIN` · `714 · NaN MIN` · `eta_seconds` · `Math.round(reply.eta_mins)`.

### 10 · three-answers · 4:36–4:54

The crisis of state: pieces that each keep their own.

| Line | Words | Picture |
|---|---|---|
| p1001 | Look again, though. Built piece by piece, a screen ends up like this. The banner says searching. The card says three minutes. The map shows no car at all. One screen, three answers. | *banner:* The screen: a banner with a turning ring, a card 714 · 3 MIN, an empty map. *answers:* The three lift off the glass and stand apart, each with its own small note pinned on its back, and the three notes differ. |
| p1002 | Each of them is right about something it heard. They just did not all hear it. | *all:* A message comes down between them; it touches the card, and passes the banner and the map by. |

On screen: `714 · 3 MIN`.

### 11 · the-wires · 4:54–5:22

A documented case, and why wiring does not scale.

| Line | Words | Picture |
|---|---|---|
| p1101 | Facebook had this in its chat. One place showed a count of unread messages, another showed the list of conversations, and each kept its own record. Read one message, and two records had to change. | *count:* A small red 1, and beside it a list with one bright row; a note on the back of each. Facebook's real logo. The row is opened, and both notes have to be rewritten. |
| p1102 | When only one did, people were told about a message that was not there. | *told:* Only one is. The row is dark, and the 1 is still there. |
| p1103 | You can wire the pieces to each other. But eighteen pieces can need a hundred fifty-three wires, and someone always forgets one. | *hundred:* Eighteen pieces of our screen; wires from each to each, added one by one until the pieces can hardly be seen: 153. One is missing. |

On screen: `1` · `153`.

### 12 · one-state · 5:22–5:50

The idea under every component framework.

| Line | Words | Picture |
|---|---|---|
| p1201 | The way out was to stop wiring the pieces together. Keep one copy of what is true, in one place, and draw the whole screen from it. | *copy:* All the wires fall. The notes come off the backs of the pieces; one card stands in the middle: status: matched, car: 714, eta: 3. |
| p1202 | When something happens, change it there. The screen is worked out again, and only the pieces that came out different are touched. | *worked:* A field on the card changes. The whole screen is drawn again in faint lines; where it matches what is there, nothing happens; three pieces differ and are replaced. |
| p1203 | That is the idea inside React, Vue, Svelte and Angular. The screen is a function of the state. With one state, there is nothing left to disagree. | *React:* The line UI = f(state) over the card and the screen; real logos React, Vue, Svelte, Angular in turn. Banner, card and map all say the same. |

On screen: `status: matched` · `UI = f(state)`.

### 13 · ask-or-be-told · 5:50–6:23

Why asking again and again is waste.

| Line | Words | Picture |
|---|---|---|
| p1301 | Now the car has to move, and here is the trouble. It speaks once every three seconds. | *three:* Car 714 lets out one dot; three seconds run down on a ring; another dot. |
| p1302 | The obvious thing is to keep asking. Every second the phone asks, where is it? And two times out of three the answer is, nothing new. | *asking:* From the phone a question goes down every second; two come back empty, one with a dot. |
| p1303 | Fifty thousand people are watching a car tonight. That is fifty thousand questions a second, and thirty-three thousand of them are for nothing. | *thirty-three:* The city: 50,000 phones, and the empty answers as a rain that goes nowhere: 33,333 A SECOND. |
| p1304 | Uber once counted. Four out of five requests that reached its servers were its own apps, asking again. | *Four:* Five cards arrive at a door; four are blank. Uber's real logo. |

On screen: `3 s` · `2 OF 3 EMPTY` · `33,333 A SECOND`.

### 14 · the-open-line · 6:23–6:40

Push instead of poll, and the part it does not solve.

| Line | Words | Picture |
|---|---|---|
| p1401 | So the phone asks once, and leaves the line open. A WebSocket, or server-sent events. When there is a new position, it comes down the line. When there is not, nobody says a word. | *open:* All the questions fold into one line that stays; at its end on the phone real code, new WebSocket(…), then new EventSource(…). A dot comes down it, and three seconds later another. Between them the line is quiet. |
| p1402 | That fixes the waste. It does not fix the car. | *car:* On the phone the car stands, then is somewhere else. |

On screen: `new WebSocket(…)` · `new EventSource(…)`.

### 15 · skin-off · 6:40–7:07

What the phone really knows.

| Line | Words | Picture |
|---|---|---|
| p1501 | Peel the map away, and this is everything the phone was given. A dot. Three seconds of nothing. A dot. | *Peel:* The map lifts off. Bare: a dot; a three-second ring; a dot further on. |
| p1502 | Play only the dots, and the car jumps down the street, twenty times a minute. It is perfectly honest, and nobody would trust it. | *jumps:* The car drawn only on the dots: here, then there, then there. |
| p1503 | A screen draws sixty pictures a second. So from one dot to the next there are a hundred eighty, and the phone has been told about one. | *hundred:* The space between two dots is filled with a row of 180 small empty frames. One is solid. The rest are blank. |

On screen: `3 s` · `180`.

### 16 · the-guess · 7:07–7:32

The mechanism: prediction along the route.

| Line | Words | Picture |
|---|---|---|
| p1601 | So it makes up the rest. It takes the last position, the last speed, and the route to your pin, and works out where the car would be by now. Then it draws that, a hundred seventy-nine times, until the next dot comes in. | *works:* From the solid dot an arrow with its speed, 48 km/h, bends along the route to the pin. The empty frames fill one after another with a faint car, each a little further on. |
| p1602 | Sailors found their way across oceans like this, with a known speed, a known heading and a clock. They called it dead reckoning. | *Sailors:* For a moment the street is a chart: a ship's position, a ruled line, a clock. Then the road is back. |

On screen: `48 km/h`.

### 17 · red-light · 7:32–8:15

The twist: the screen is wrong all the time, and the work is in how it stops being wrong.

| Line | Words | Picture |
|---|---|---|
| p1701 | Then the light turns red. The real car stops, and the phone has no idea. For up to three seconds the drawn one rolls on, round the corner, forty meters down a street the real one has not reached. | *red:* The light turns red. The real car stops. The faint car rolls on round the corner; the line between the two grows to 40 m: the opening's picture. |
| p1702 | The next dot lands, and the phone finds out that it was wrong. | *lands:* A dot comes down and lands on the real car, 40 m behind the faint one. |
| p1703 | And it does not jump back, because a jump would show you that it had been guessing. It lets the drawn car slow down and wait, as if there were a light there too, until the real one catches up. | *jump:* First as it must not be: the car on the phone snaps backward. Then as it is: it slows, stands, and the real one comes round the corner and fills it. |
| p1704 | Twenty times a minute your phone finds out how wrong it was. The whole craft is that you never see it. | *Twenty:* A minute of driving, fast: twenty dots, and at each a short line between faint and real, opening and closing. On the phone beside it the car only glides. |

On screen: `40 m`.

### 18 · around-it · 8:15–8:46

The rest of the frontend roadmap, each with its reason.

| Line | Words | Picture |
|---|---|---|
| p1801 | Around all this stands the rest of a frontend, and each piece is there because something went wrong without it. | *rest:* The phone's inside laid out in its row: box, shelf, contract, state, line, guess. Round it, three more pieces, dark. |
| p1802 | Styles that stay with their own piece, so that moving one button does not move forty others. | *Styles:* One button is moved and forty others shift with it; then it is moved again, inside its own frame, and nothing else does. Logos Tailwind CSS and CSS Modules. |
| p1803 | A robot that taps through every screen before each release, because buttons do end up hidden behind banners, on phones nobody in the office owns. | *robot:* A row of phones of every size; a small light taps each screen in turn; on the narrowest a banner lies over the button, and the light stops there. Logos Playwright and Cypress. |
| p1804 | And a small reporter inside the app that sends a note home when a screen breaks in someone else's hand. | *reporter:* A phone far away goes dark; a small note leaves it and lands here. Logo Sentry. |

On screen: nothing written.

### 19 · where-they-meet · 8:46–9:06

The opening's picture, resolved.

| Line | Words | Picture |
|---|---|---|
| p1901 | Two and a half minutes past six. On the screen the car reaches the pin. On the street it reaches the curb. For the first time tonight, they are the same car. | *same:* 18:02:30. On the screen the faint car comes to the pin; past the phone's edge the real one comes to the curb. The line between them shrinks, 12 m, 3 m, 0 m, and the two fall into one. |
| p1902 | And that is a frontend. It shows you what is probably true, and gets it right before you look twice. | *frontend:* The phone is dark; the wet street, the car, the round marker aboard. The block lowers like a hood. |

On screen: `18:02:30` · `0 m`.

<!-- /sheet -->

## Facts and sources

| Fact | Source | Status |
|---|---|---|
| A driver saw four cars beside her pin and a 17-minute wait; Uber Help: "think of this as a screen saver on a computer"; a spokesperson: "The number of cars and their location are generally accurate." | [Vice Motherboard, 27 July 2015](https://www.vice.com/en/article/ubers-phantom-cabs/) | Checked. Both answers get the same size on screen; the driver is not named |
| 80% of requests to Uber's API gateway were polling calls, "at some point" | [Uber Engineering, Real-Time Push Platform](https://www.uber.com/us/en/blog/real-time-push-platform/) | Checked |
| Unread count and thread list kept apart: cascading updates, tangled data flow | [Flux, In-Depth Overview](https://facebookarchive.github.io/flux/docs/in-depth-overview/) | Checked |
| Flux helped remove the phantom-message bug in chat | [InfoQ, May 2014](https://www.infoq.com/news/2014/05/facebook-mvc-flux) | Checked |
| By default TanStack Query does not repeat a mutation; queries it repeats three times | [Mutations](https://tanstack.com/query/latest/docs/framework/react/guides/mutations) · [Query retries](https://tanstack.com/query/latest/docs/framework/react/guides/query-retries) | Checked: the script credits the app, not the library, with sending again |
| tRPC works "without schemas or code generation" | [tRPC](https://trpc.io/docs) | Checked: not a swap for OpenAPI, so not shown |
| Types are erased: they never change what the program does | [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/2/basic-types.html) | Checked |
| A ride app in a browser is real: the core of m.uber was about 50 KB | [Uber Engineering, 2017](https://www.uber.com/us/en/blog/m-uber/) | Checked; background only, not said |
| 180, 179, 20, 40 m, 153, 33,333 | Every figure in the table | Calculated |

## What the review of 1 December changed

| Point | What it is now |
|---|---|
| A lost first try and one bar of signal on rider 4821's phone break the shared clock and episode 1's race | The round rider is answered in 28 ms, as in every episode. One bar, the lost try and the resend belong to **another rider, one street on** (a plain marker, key `b20d`). Episode 1's second tap is that rider's as well now |
| An expired card is found out after the 202 | What takes a faint MATCHING back is a **401**, a sign-in that has run out, before anything was accepted. A card that fails later, in the queue, comes as news |
| TanStack Query does not resend a POST by itself | "The app sends it again. It carries the same key, so sending it twice is safe." The libraries look after the copy and its age |
| "The road on the map" does not say why the drawn car turns | It follows **the route to your pin**: that is why it turns, and why the real car is bound to follow |
| The phantom cabs are not the twist's bug | The line says so: "Whatever they were, she had booked none of them. The one you book is real, and a frontend still makes up most of what you see." Rule 2 in the series plan names the exception |
| tRPC breaks rule 7 | Dropped |
| Three triggers landed on an earlier word | The cause was the builder, which matched parts of words; it takes the whole word first now. All 308 triggers of the five boards were checked: those three were the only ones |
| Names in the subtitles | SWR, NaN and Vite were done with episode 1's; Rspack is added |

## Decisions for you

1. **Title and thumbnail**, above. The board carries title 1.
2. **The overlap** with the 608k video: keep the ghost chapter as it is (recommended, it is the title), or move the weight to the chapters that video does not have.
3. **Uber by name** in scenes 2 and 13, with its denial at the same size. Both are documented. Scene 2 can lose the name ("a ride company") at the cost of the proof.
4. **"Nan"**, said as a word in scene 9. It is the joke of the scene; the voice has to say it right.
5. **Browser or app.** The episode is the app in a browser, so that Vite, Next and React belong to it. Nothing on screen says which.

## Left out on purpose

Styling systems compared; testing in depth; server rendering in depth; native apps; state libraries compared; accessibility, which deserves its own video and not one sentence; Honda Point (1923) as the twist's true event, decided against on 1 December.

## Shorts

1. **Two cars** (scenes 1, 17): the red light, and the car that waits for the truth.
2. **A hundred seventy-nine** (scenes 15, 16): peel the map off.
3. **NaN minutes** (scene 9): one renamed field.
4. **The button answers first** (scene 7): the same tap twice.

## Description and tags (draft)

> On the phone the car has turned the corner; on the street it is still at a red light. Following one ride from the first white screen to the curb shows how a frontend works: bundlers (Vite, Rspack, webpack) and code splitting, placeholders, optimistic updates, TanStack Query and SWR, TypeScript and API contracts (OpenAPI, Protocol Buffers), React, Vue, Svelte and Angular, WebSocket and server-sent events, and dead reckoning. The app and its numbers are made up; the 2015 phantom-cab dispute, Facebook's unread count and Uber's polling figure are real. Logos belong to their companies.

Tags: frontend, frontend explained, frontend ecosystem, frontend roadmap, how frontend works, web development, react, vue, svelte, angular, vite, typescript, optimistic update, websocket, polling, dead reckoning, state management, next js, how uber works.

## Next

1. Episode 1 is out and its gate is passed ([series plan](../series-plan.md#order-and-gates)).
2. You agree the title, the first thirty seconds and this script, or rewrite it.
3. Voice; scene times then come from the clips.
4. Per scene: a staging plan on the real clock, the four plan reviewers, then staging.
5. **Pilot:** scenes 1 (two cars), 12 (one state) and 17 (red): the street with a phone over it, the inside of the phone, and the gap.
