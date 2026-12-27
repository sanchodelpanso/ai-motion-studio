# Automate Your Email Replies with AI: script v1 (2026-12-07, revised 2026-12-17)

**The brief (map row 6, AI, P1):** a company that trains small businesses on AI wants a hands-on module on automating tasks. It is a screencast that builds the automation (a workflow tool plus an AI model) and tests it live. What to notice: practical, real-tool learning. The brief's other format, a simulator for practising prompts, is not part of this video (see [the plan](../PLAN.md), "Not in scope").

**Changed after your review (2026-12-17):**
- **Only QUESTION goes on to the drafter.** CHANGE, COMPLAINT and OTHER all get the label "Needs you". A list of house facts can't see which rooms are free, so a date change needs Ana. That matches S01: eleven routine questions, and three emails for her, one of them "Can we change dates?".
- **Both prompts get the sender and the subject** (`{{ email.from }}`, `{{ email.subject }}`), so "Hi Sam" in S08 has a source.
- **A missing fact is not answered with "I'll check".** Ana reads every draft anyway, so the draft marks the gap instead: `[CHECK: EV charger?]`. The email also gets the label "Needs you", which is the EV test in S09.
- **The Sort prompt says "no punctuation".** "QUESTION." with a full stop would slip past a route that matches the exact word. The narration says so in passing, as a practitioner's tip.

**Length:** 11 scenes, about 480 words. That is roughly 3:40 to 4:20, depending on how long the typing and the runs hold.

**The running example:** Saltmarsh, a six-room guesthouse by the sea (made up). Ana runs it. She is named and signs the emails, but is never shown. Fourteen emails come in before breakfast: eleven plain questions, and three that need her (a date change, a complaint, and a wedding party enquiry).

**The tools:** a node-based workflow tool (it works like n8n, Make or Zapier), an AI model, and the guesthouse's inbox. They are made-up and unbranded unless decision 1 says otherwise.

**The automation, as built by the end:**
1. New email (trigger)
2. AI · Sort: one word out of four
3. Route: QUESTION goes on; CHANGE, COMPLAINT and OTHER get the label "Needs you" and stop
4. AI · Draft reply, which reads the house facts
5. Create draft (Send off). It labels the draft "AI draft", and adds "Needs you" when the draft has a `[CHECK: …]` gap.

## What stays on screen all video

- **One canvas that grows left to right.** A new idea is a new block on the same canvas, never a new diagram.
- **The email as a small envelope chip.** In a run it travels the wires, and each block lights with a tick and its time as the chip passes.
- **The inbox counts:** unread, Draft ready, Needs you.
- **The accent is sea teal,** and the "Needs you" label is the one red. A `[CHECK: …]` gap in a draft is a red-outlined pill.

## The script

The pace is about 4 syllables a second. Times are estimates.

### Hook

**S01 · Fourteen before breakfast · 0:00–0:18**
> Fourteen emails before breakfast, and eleven of them ask something this guesthouse has answered a hundred times. What time is check-in? Can we bring the dog? Where do we park? By the end of this video, an AI drafts those eleven replies by itself, and leaves the other three for a person.

- The inbox at 07:40, 14 unread. Subjects you can read: "Check-in time?", "Bringing our dog", "Parking?", "Friday + a dog?", "Breakfast on Sunday", "Can we change dates?", "Cold shower in room 4", "Wedding party in June" …
- As each question is said, its row pulses.
- On "drafts", a flash-forward: 11 rows gain a teal "Draft ready" chip. The three that need Ana gain a red "Needs you" chip: the date change, the cold shower and the wedding party.

**S02 · Three blocks · 0:18–0:30**
> We'll build it in a workflow tool with an AI model, and test it live. It starts as three blocks: an email comes in, the AI reads it, a draft goes out.

- The chips clear, and the inbox slides aside. An empty canvas with a dot grid appears.
- Three dashed block outlines appear left to right, each with an icon: an envelope, a spark, and a pencil on an envelope. They are joined by dashed wires.

### Build

**S03 · The trigger · 0:30–0:52**
> Every automation starts with a trigger, the event that makes it run. Ours is a new email in the bookings inbox. Connect the account, then pull in one real email, so you can see exactly what the automation will see.

- The first outline becomes a real block, "New email". Its panel opens: Account bookings@saltmarsh, Folder Inbox, Only unread ✓.
- "Fetch test email". The email arrives as fields, and the camera comes in close on them:
  - from: Sam Okafor
  - subject: Friday + a dog?
  - body: "Hi! We won't get there before ten on Friday — is that OK? And can we bring Biscuit, our spaniel?"
- The field names `email.from`, `email.subject` and `email.body` show beside the values. The prompts use them later.

**S04 · Sort first · 0:52–1:22**
> Before anything writes a reply, sort the mail. Add an AI step with one job: read the email and answer with a single word, question, change, complaint or other, and nothing else, not even a full stop. One clean word is easy to check, and easy to route.

- A block "AI · Sort" wires on after the trigger. Its panel has a model field and a prompt box. The prompt types in, large:
  > Read this email to a small guesthouse.
  > Answer with exactly one word in capitals, no punctuation: QUESTION, CHANGE, COMPLAINT or OTHER.
  > Subject: {{ email.subject }}
  > Email: {{ email.body }}
- On "not even a full stop", "no punctuation" gets a teal marker stroke.
- "Test step". The output chip reads **QUESTION**, with nothing after it.

**S05 · Only questions get a reply · 1:22–1:48**
> Then split the path. Only plain questions carry on. Date changes, complaints and anything odd get a label, Needs you, and stop there. A list of facts can't see which rooms are free, and an AI shouldn't apologise for a cold shower on your behalf.

- A Route block splits the wire in two.
- The lower branch runs to "Add label: Needs you" (red), and ends in a stop mark.
- Four word chips sort themselves: QUESTION slides up, and CHANGE, COMPLAINT and OTHER slide down. The upper wire runs on to the next dashed outline.

**S06 · The house facts · 1:48–2:10**
> Now the reply. The AI knows nothing about this house unless you tell it, so give it the facts: check-in, the key box, dogs, parking, breakfast, cancelling. A plain list is enough.

- A document, "Saltmarsh · house facts". Its lines are read as values, not captions:
  - Check-in 3 pm to 8 pm. Check-out by 10 am.
  - Arriving after 8 pm: your key is in the box by the blue door. We text the code that morning.
  - Dogs welcome in rooms 2 and 5, £15 a night.
  - Free parking on Shore Road, two minutes' walk.
  - Breakfast 8 to 10, Sundays 9 to 11.
  - Free cancellation up to 7 days before arrival.
- The document shrinks to a chip and docks onto a new block, "AI · Draft reply".

**S07 · Three rules · 2:10–2:44**
> The second AI step writes the draft, with three rules. Answer only from the facts. If something isn't there, don't guess: leave a marked gap for Ana. And sign it from Ana, because she reads every draft before it goes. That's why the last block doesn't send anything. It saves a draft in the same thread, and a draft with a gap gets the Needs you label too.

- The draft prompt, large:
  > You reply to guests of Saltmarsh, a six-room guesthouse.
  > Use only the HOUSE FACTS. If something isn't in them, don't guess: write [CHECK: what to check] in its place. Never invent prices, times or rules.
  > Warm and short. Greet the guest by first name. Sign off: Ana, Saltmarsh.
  > HOUSE FACTS: {{ facts }}
  > FROM: {{ email.from }}
  > SUBJECT: {{ email.subject }}
  > EMAIL: {{ email.body }}
- Each rule gets a teal marker stroke as the voice reaches it.
- The last block, "Create draft reply". Its panel:
  - In thread ✓
  - Label "AI draft"
  - Also label "Needs you" if the text contains `[CHECK`
  - **Send: off**, which is ringed

### Test it live

**S08 · Arriving late, with a dog · 2:44–3:18**
> Time to test it live. The guest from before: arriving after ten on Friday, and can we bring Biscuit? Run it.
>
> Sorted as a question. And the draft answers both from the facts: the key box by the blue door, and the two rooms that take dogs.

- "Run test". The envelope chip travels the wire, and each block lights in turn with a tick and a time (0.4 s, 1.1 s, 2.3 s).
- The draft streams into the output panel:
  > Hi Sam, Friday after ten is no problem. After 8 pm your key is in the box by the blue door, and we'll text you the code that morning. Biscuit is very welcome too: rooms 2 and 5 take dogs, at £15 a night. See you Friday! Ana, Saltmarsh
- On "from the facts", thin teal lines join three phrases of the draft to their lines in the facts document. "Sam" joins to `email.from`.
- Hold 4 s on the joined draft.

**S09 · Try to break it · 3:18–3:48**
> Now try to break it. Ask about something that isn't in the facts, an electric car charger. It doesn't guess: it leaves a marked gap, and the email is flagged for Ana. Send a complaint: no draft at all, just the label.

- Two runs, one after the other, each on screen for at least 4 s:
  1. "Do you have a charger for an electric car?" → QUESTION → the draft reads "Hi Jo, thanks for asking! [CHECK: EV charger?] Ana, Saltmarsh". The gap is a red-outlined pill, and no line joins it to the facts. The email gets two labels: "AI draft" and "Needs you".
  2. "The shower in room 4 was cold all weekend." → COMPLAINT → the chip takes the lower branch and the red label is set. The draft blocks stay dark.

### Switch it on

**S10 · The next morning · 3:48–4:10**
> Switch it on. Tomorrow at eight, the routine replies are already waiting as drafts. Ana reads each one, fixes a word here and there, and sends. The emails that need her sit at the top.

- The Active toggle flips on.
- An overnight counter at the canvas edge runs from 0 to 14 runs as the clock goes from 22:00 to 07:55.
- The inbox at 08:00: 11 "Draft ready", and 3 "Needs you" pinned at the top.
- One draft opens: a word is changed, then Sent.

**S11 · The pattern · 4:10–4:25**
> Sort first. Answer only from your facts, and mark what's missing. Keep a person on the send button. Swap the facts, and the same blocks answer email for a dentist, a plumber or a bike shop.

- The canvas pulls back to the whole workflow. Rings light in turn on the three places the voice names: the Sort block, the facts chip with its `[CHECK` rule, and "Send: off".
- The facts chip flips through three other documents' titles: "Dentist · facts", "Plumber · facts", "Bike shop · facts". End on the whole canvas.

## Checks done on this draft

- The hook and the promise end at 0:30.
- **Routing:** only QUESTION reaches the drafter. The three emails for Ana are one each of CHANGE, COMPLAINT and OTHER. That gives the eleven and three in S01 and S10.
- **Sources:** every name and fact in a draft has a source on screen. "Sam" comes from `email.from`, and the key box, the rooms and the price come from the facts. The EV answer has no source, so it is a `[CHECK]` gap, not a sentence.
- **Output:** the Sort output is one word in capitals with no punctuation, and the route matches it exactly.
- **Set-up:** the test email in S03 is the one run in S08, so it is set up before it pays off.
- **No real names:** no real company, domain or person. "bookings@saltmarsh" has no domain on screen.
- **Questions:** the questions in S01 are the guests' questions, read off the inbox, not asked of the viewer.

## Open

- Real or made-up tools, and whether the model field shows a real model's name (decision 1).
- If you want the simulator later, its prompts and facts are already here.
