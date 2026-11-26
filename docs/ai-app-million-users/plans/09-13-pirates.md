# Scenes 9–13 · the pirates chapter: staging plan v1 (2026-11-26, to the creator's sheets 09 and 10)

Take `pirates@desk`, take seconds 0–91.05 (0 = 141.63 s in the video). It starts on launch@desk's last frame: the
whole row seen front-on (camera yaw 0, pitch 38, 2.26 m), the Reddit card, "Monday morning! Link hits Reddit", 46 red
beads piled at the server's left side, the arrows between the pieces red, the note USERS 500 / SERVED 500/500 /
STATUS HEALTHY.

**The creator's pictures (they win):** docs/ai-app-million-users/targets/09-two-nightmares.png (four frames: NO LOCK ON
THE DOOR, PRIVATE PHOTOS LEAKED, 10,000 / HR BOT SPAM, AI BILL BLEEDING) and 10-who-are-you.png (THE GATE ON THE PATH,
OAUTH WITH GOOGLE, SESSION COOKIE CHECK, JSON WEB TOKEN). The final map,
44-45-observability-kubernetes-map.png, fixes where the gate stands for good: on the path between the phone and the
server.

## The desk (world mm, front-on: +x the frame's right, +z toward the viewer)

The launch row stays: phone (lying flat, 180 × 360) at x 0, API SERVER (three sand slabs) at 440, POSTGRESQL (three
terracotta discs) at 740, OBJECT STORAGE (concrete cup) at 1040, all at z 55 on thin pencil squares, printed names on
one line at z 212. New in this chapter:

- **AI MODEL**: the charcoal clay cube with a chip on top (the viewer met it in scene 5), 160 mm, on its own pencil
  square behind the gap between the server and Postgres, at x 700, z −300, its printed name under it. (The pictures
  show it next to the server with Postgres out of frame; the desk is one world, so it stands one lane back.)
- **The gate**: two terracotta clay arches, 148 wide, 150 high, 66 deep, their questions raised in dark clay on the
  round tops, WHO? at x 95 and ALLOWED? at x 250, z 55, each turned 40° so the viewer sees through the opening and the
  dashed path runs through both. The phone scoots 150 mm left (to x −150) as the first arch lands, to give them room.
- **The status note** keeps its place and size at the frame's top right. Rows: USERS, a second row whose name
  changes with the story (SERVED → AI BILL), STATUS with a clay drop.

## Beats

| Take s | Voice | What is seen (what moves) | Meant as |
|---|---|---|---|
| **Scene 9** | | | |
| 0–2.6 | "Suddenly, two nightmares hit at once." | The Reddit card and "Monday morning!" slide off the top; the red arrows fade; the piled red beads sink into the server one after another (a ripple) and the server's slots flicker green: they were served. The note's second row turns from SERVED 500/500 to AI BILL $12. The camera eases in on the row. | The spike was real users; the app survived it. Now the bill is on the note before it matters. |
| 2.8–6.8 | "First, someone realizes your endpoint has no lock on the door." | A dashed pencil path draws from the phone to the server. On "endpoint" a white paper bubble lands above the path, typed in code type: `GET /photos?user_id=107`. On "no lock" a small red open padlock is drawn on the path at the server's door with the pen note "No lock" and a curved arrow. The note's status: red drop, EXPOSED. | The request anyone can send; nothing checks it. |
| 7.0–12.0 | "They change a user ID in the URL and start downloading other people's private photos." | On "change" the 107 in the bubble ticks to 108 and a red marker ring is drawn round it. On "start" a terracotta bead leaves the phone along the path, pen note "Unauthorized request" with an arrow to it; it passes through the server and on to the cup (round Postgres's square, a red dashed arc). On "other people's private photos" three small portrait prints pop out of the cup one after another and fly back along the arc to land fanned beside the phone; a paper bubble "PRIVATE PHOTOS · 200 OK" with a red underline lands under the arc. Status: DATA LEAK. | Someone else's photos served to the wrong person, and the server says OK. |
| 12.3–18.8 | "Second, a script kiddie writes a ten-line bot that spams your "Generate Filter" button ten thousand times an hour." | The first nightmare's pieces clear (bubbles, notes, the prints slide off left). On "writes a ten-line bot" a code bubble lands above the phone: `for i in range(10000):` / `  post("/generate")`, pen note BOT SCRIPT with an arrow. The AI MODEL cube rises on its square, name printed. On "spams" red beads pour from the phone into the server in a stream and out of its back toward AI MODEL; the phone's Generate pill fills again and again. On "ten thousand" a paper strip lands by the stream: 10,000 / HR, underlined red. The note: AI BILL $12 → $480, status BOT FLOOD. The camera has moved to hold phone, server and AI MODEL. | Every bot request is a paid AI render. |
| 19.1–25.3 | "Every AI image costs you real money to compute, and within forty minutes, your credit card is bleeding." | The camera pushes to the server and AI MODEL. The beads jam in a thick line between them; the cube's chip glows red. On "real money" a white card lands right of the cube: AI BILL $2,840, the number counting up in red. On "forty minutes" a second card: a red line chart climbing, 40 MINS. The note's AI BILL counts with it; status CRITICAL. | The cost is the damage. |
| **Scene 10** | | | |
| 25.4–29.2 | "You just unlocked Authentication, Authorization, and Rate Limiting." | The red beads stop and shrink away, the two cards slide off right, the chip cools. The camera travels back left to the path (phone, server, the first half of the row). On "Authentication" the WHO? arch drops onto the path with a thud (pen "click"), the phone scoots left; on "Authorization" the ALLOWED? arch drops beside it, touching it ("click"); on "Rate Limiting" a dashed pencil circle is drawn on ALLOWED?'s right leg where a dial will clip. A small paper tag under each as named: Authentication, Authorization, Rate limiting. | Three tools, unlocked by the attack; the third arrives in scene 13. |
| 29.6–32.0 | "People lump these together, so let's split them cleanly." | The two arches stand pressed together; on "split" they slide apart to their places and the dashed path between them redraws. The tags follow their arches. | Two separate questions. |
| 32.4–35.0 | "Authentication answers: who are you?" | The camera moves in on the phone and WHO?. The Authorization and Rate limiting tags fade to pencil grey. On "who" the WHO? arch glows warm from inside and a teal bead from the phone stops under it. | The first gate asks for identity. |
| 35.2–41.0 | "You let users sign in with OAuth, "Continue with Google," so you aren't storing risky passwords yourself." | Pen note "OAuth" with two arrows (to the phone, to the arch). On "Continue" the phone's screen shows a white Continue with Google button (the real G), which fills with a ripple; a circled OK is stamped beside the phone; the bead turns sage and passes through the arch. On "passwords" a small typed strip by the server, `password: ••••••••`, is struck through in red. | Google vouches for the user; no passwords kept. |
| 41.3–44.9 | "Once verified, your server hands them proof of identity:" | The camera pulls back to the row (phone, gate, server, Postgres, cup). The sage bead reaches the server; the server hops and a small paper tag flies from it back to the phone. | Proof travels back to the user. |
| 45.1–50.6 | "either a Session Cookie, like a coat-check ticket the server looks up in a database," | That tag lands large in front of the gate: a luggage tag on a string, "Session Cookie", a numbered box No. 27. On "looks up" a dashed arrow draws from the tag round to Postgres, pen note "database lookup" above Postgres with an arrow, and Postgres hops; a small counter card under it: LOOKUPS 1, 2, 3. | A cookie is only a number; the server must look it up every time. |
| 50.9–52.7 | "or a JWT, a JSON Web Token." | The camera drops low and close to the paper in front of the gate: a fabric wristband unrolls flat there: a black end JWT, then HEADER / PAYLOAD / SIGNATURE on cream cloth, a metal clasp. | The other kind of proof. |
| **Scene 11** | | | |
| 52.8–58.4 | "Think of a JWT like a tamper-proof festival wristband signed with a secret stamp." | Close on the wristband, a slow push. On "signed" a charcoal rubber stamp comes down by itself on the SIGNATURE part, presses, and lifts on "stamp": a red-brown seal stays on the cloth. | The signature is what makes it trustworthy. |
| 58.5–61.8 | "Every time the user sends a request, they flash that wristband," | The camera returns to the path. Teal beads leave the phone one after another, each wearing a small sage band; the WHO? arch blinks warm as each passes without stopping. Pen note "carried by the request" with an arrow to a bead. | The proof rides on every request. |
| 61.8–66.8 | "and your server instantly knows who they are without checking the database every time." | The server's slots flick green as each bead arrives. On "without" the dashed arrow to Postgres is rubbed out, the Session Cookie tag slides off, and the counter card under Postgres rolls to LOOKUPS 0. | No database trip per request. |
| **Scene 12** | | | |
| 66.9–69.9 | "Authorization answers: what are you allowed to touch?" | The camera centres the ALLOWED? arch; on "allowed" it glows warm; its tag Authorization darkens again. | The second gate. |
| 70.1–74.2 | "Just because you are logged in as Alex doesn't mean you can delete Jordan's photos." | The camera widens to the row. On "Alex" a banded bead leaves the phone with a small name flag ALEX; it passes WHO? (a blink). On "delete" a typed strip appears riding with it: DELETE jordan/photo_7. On "Jordan's" a portrait print with the name strip JORDAN stands out of the cup. The bead stops under ALLOWED?. | Logged in is not the same as allowed. |
| 74.4–77.9 | "Your backend checks ownership before handing anything back." | On "checks" a small card lands above the arch: owner JORDAN ≠ ALEX; the bead turns red, is thrown back a little and crumbles to nothing; a red strip 403 FORBIDDEN lands on the path. The print sinks back into the cup. Then a second red bead tagged user_id=108 (the thief from scene 9) hits the same arch and crumbles: a second 403. | Both the delete and the earlier theft now stop here. |
| **Scene 13** | | | |
| 78.0–84.6 | "And right beside that bouncer, you add a Rate Limiter: "Free accounts get five AI renders per hour."" | The 403 pieces clear. On "Rate Limiter" a small clay dial drops onto the pencil circle on ALLOWED?'s right leg (thud), its tag Rate limiting darkens. A paper strip lands under it: FREE · 5 AI RENDERS / HOUR. Five banded teal beads pass the gate one by one; the dial's needle steps 1 to 5 with them. | A count per user. |
| 84.8–88.6 | "The bots slam into a wall of four-twenty-nine "Too Many Requests" errors." | The camera is back wide on the left half. A red flood pours from the phone, hits the gate and bounces back in a spray; small paper chips stamped 429 fly off; a red strip lands above: 429 TOO MANY REQUESTS. Nothing red passes the gate; AI MODEL stays dark. | The flood no longer reaches the paid model. |
| 89.0–91.0 | "Your wallet stops burning." | The note's AI BILL rolls down $2,840 → $12; the status drop turns sage: SECURED. The red pieces clear. The frame that is left: phone, gate with its dial, server, Postgres, cup, AI MODEL behind. | The chapter's problem is closed. |

## Notes for the reviewers

- No headings, no people, no hands; words lie on the paper; pen notes two to four words with an arrow; every piece
  named when it enters (AI MODEL, WHO?, ALLOWED?, the dial's 5 / HOUR).
- Leftovers: each beat's bubbles, notes and cards leave before the next beat's arrive (times above).
- Open choices I made alone: AI MODEL one lane back (not beside the server); the phone scoots left for the gate; the
  third word "Rate Limiting" is only a pencil circle until scene 13.
