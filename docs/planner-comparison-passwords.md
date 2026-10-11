# Planner comparison: How Passwords Are Actually Stored

Week 32 of the content plan, planned twice from the same 5-minute brief (`library/learning/briefs/passwords.json`), then reviewed by all seven specialists. Both plans used Claude Opus at medium effort.

- **Plan A** — the standard planner (`explanation-planning`).
- **Plan B** — the planner with the book built in (`explanation-planning-book`), including the two rules added after the DNS test: the opening says why it matters and what the viewer will be able to explain, and anything a later scene relies on is said when it happens.

Both are in the app as storyboards, with their reviews in the Plan tab: *What a Website Actually Stores When You Set a Password* (A) and *How a Site Checks a Password It Never Keeps* (B).

## Verdict

Plan B teaches better, but it ran 83 seconds over and some of its prediction moments are spoiled by the picture. Plan A is on length and correct, but mostly tells.

- **B makes the viewer think.** It has 3 real prediction moments; A has 1, and the reviewers found that one is a pause after a statement, with nothing asked.
- **B shows why the defences matter, with numbers.** Its "A second becomes years" scene works out what the salt and the slow hash do to a leak of a million users: about a second with a fast unsalted hash, about three years with salt and a slow hash. The Educator checked the arithmetic. A gives the two rates and stops.
- **B's two new rules worked.** Its opening asks both questions the video answers ("what does it keep?" and "what does the thief get?") and promises the viewer will answer them; the Opening reviewer no longer flags "no reason to care". It says how login works once a salt is added, which A leaves out and the Educator flagged.
- **B is too long.** 6:23 against 5:00, about 820 words against the brief's budget of about 610. In the DNS test it landed on length, so the book planner's length discipline is not reliable yet.
- **B's predictions leak.** Visuals' two "must" notes: Lee's identical hash is on screen from the leak scene onward, so "What will Lee's hash look like?" is already answered; likewise "Is Lee safe?". The planner asked the right questions but did not keep the answers hidden.

## Side by side

| | Plan A · standard | Plan B · book |
|---|---|---|
| Scenes | 18 | 19 |
| Length (target 5:00) | 4:56 | 6:23 |
| Words | 607 | 823 |
| Prediction moments | 1 (one asks nothing) | 3 |
| Opening asks the video's questions | Login only | Login and leak, with a promise |
| Login with a salt explained | No | Yes |
| Worked numbers for the defences | Rates only | Fast vs slow, per user and for a million users |
| Close re-asks the opening question | No | Rephrased |
| Changed case for the viewer to solve | No | No |
| Educator verdict | Ready | Ready |
| Reviewer notes / edit proposals | 34 / 11 | 38 / 9 |
| "Must" findings | 3 | 4 |
| Cost at API prices: plan + reviews | $0.29 + $1.71 | $0.39 + $1.88 |

## Where they differ most

**The opening**

> **A:** You type your password, and the site lets you in. So it checked your password against something. But a well-built site never keeps your password. So what is it checking against?

> **B:** You type your password, and a website says yes or no. To say yes, it must check what you typed against something it kept. So what does it keep? And if that database leaks, what does the thief get? By the end, you'll be able to answer both.

A also gives away the answer to the first misconception before raising it (the Educator flagged this).

**The salt at login**

> **A:** The site hashes the password together with the salt, and stores the salt next to the hash. *(Never says how a login is checked once there is a salt.)*

> **B:** At login, it takes the stored salt, adds it to what was typed, and hashes the two again.

**Why a slow hash matters**

> **A:** For an attacker, that is about ten guesses a second per core, instead of billions.

> **B:** A thousand guesses per user, at ten a second, is a hundred seconds per user. For a million users, that's about three years on one core, instead of about a second.

**The ending**

> **A:** … The slow hash makes every guess expensive. And a password on no list leaves that guessing nothing quick to find. *(Narration flagged the last sentence as unparseable when heard once; Closing as overclaiming.)*

> **B:** So how does a site check a password it doesn't keep? … The salt makes them guess for each user separately, and the slow hash makes every guess expensive. Unless your password is one everybody guesses first. *(Closing flagged the "Unless…" fragment as a weak last line.)*

## What the reviewers found that both share

- **No changed case.** Learning design's only "must" on both: every case is the same users under the same settings, so the viewer can repeat the rules without having applied them. Neither planner produced a case like "salted but fast" for the viewer to work out, even though the book planner is told to.
- **"The fix is called a salt"** arrives without saying what it fixes, flagged on both by Narration and Connections.
- **The voice** may misread SHA-256 and Argon2 in both.

## "Must" findings

**Plan A**
- **Learning design:** The viewer only ever sees the plan's own setup, so they can recall 'salt: one user at a time, slow hash: each guess expensive' without having used either on a configuration they have not seen.
- **Narration:** The listener never hears the word sunflower before scene 04, so 'the first' hash refers to nothing they heard. 'Sunflower with a capital S' sounds the same as sunflower.
- **Narration:** A predict pause follows a statement, not a question. With the picture hidden there is nothing to predict, and the key appears from nowhere.

**Plan B**
- **Learning design:** The viewer only ever sees salt and slow hash stacked on Sam and Lee, so they can repeat that 'salt means one user at a time, slow means every guess costs' but cannot tell what a site with only one of them would lose.
- **Visuals:** When asked "What will Lee's hash look like next to Sam's?", the viewer has already seen Lee · 0d10… in the leak and watched it looked up, so the prediction is answered before it is posed.
- **Visuals:** In the salt scene the viewer already sees letmein + m2Rk give e51b… matching Lee, so "Is Lee safe?" later has its answer on screen.
- **Narration:** 'compares it' reads as comparing what she typed with the stored hash, which is close to the 'site checks your password' misconception. The point is that two hashes are compared.

## What I would change next

1. **Make the book planner hold its length.** Have it count words against the brief's budget before it replies, and cut side scenes when over. B's fast-hash and arithmetic scenes compute the same "about a second" twice; merging them saves about 20 seconds.
2. **Add a rule for prediction moments:** the answer must not be on screen before the pause. That one rule covers B's two "must" notes.
3. **Make the changed case concrete in the book planner**, since neither plan produced one. For example: "near the end, ask the viewer to work out a case the video did not show (for passwords: a site with a salt but a fast hash)."

## How to review

Read the two scripts below in order, as a viewer would. Questions worth answering for yourself:

- Which one would you rather voice and animate?
- Is B's extra minute worth it, or should it be cut back to five?
- Do the prediction moments in B feel like the viewer's turn to think, or like interruptions?

## Plan A · standard planner — full script

*After this video you can explain how a site checks your login by hashing what you typed and comparing hashes, without ever storing your password, and say which attack a salt and a slow hash each make harder. It is for tech viewers who know some programming and have heard of breaches and hashing, but not what a site really keeps.*

**01 · What is it checking against?** (14.5 s)  
You type your password, and the site lets you in. So it checked your password against something. But a well-built site never keeps your password. So what is it checking against?

**02 · The locked-box guess** (21.5 s)  
The obvious guess: the site keeps your password locked away, encrypted, and unlocks it to compare. *[pause 2 s, predict: the database, password inside its lock, is copied out by a thief]* But anything the site can unlock, a thief who steals its data and key can unlock too. Good sites store something that cannot be unlocked at all.

**03 · A hash function** (15.5 s)  
That something is a hash. A hash function takes any input, one word or a whole file, and returns a short string of fixed length. The same input always gives exactly the same output.

**04 · One letter changes everything** (14.0 s)  
Change the input slightly, and the output changes completely. Sunflower with a capital S gives a hash that shares nothing with the first. *[pause 3 s, compare: the two hashes side by side]*

**05 · No way back** (21.0 s)  
You might expect to run the function backwards and get sunflower back. A cryptographic hash cannot be run backwards. Given only a hash, the one way to find the input is to guess a word, hash it, and compare. *[pause 3 s, observe: guesses are hashed one by one; most miss, one matches]*

**06 · Sign-up** (10.5 s)  
When you sign up, the site hashes your password. It saves the hash in your account record, and throws the password away.

**07 · Checking a login** (14 s)  
At login, the site hashes whatever you typed. Then it compares that hash with the one it stored. They match, so you typed the same password, and you are in.

**08 · A wrong password** (12.5 s)  
Type one letter wrong, and the hash comes out completely different. No match, so the login fails. Nothing was decrypted, because there was nothing to decrypt.

**09 · The database leaks** (11.5 s)  
Now suppose the database leaks. The attacker gets usernames and hashes, but no passwords. They cannot reverse a hash, so they are left guessing.

**10 · Hash once, look up forever** (16 s)  
The same password always hashes the same way. So the attacker hashes a list of common passwords once and keeps the results. Then every leaked hash is just a lookup. *[pause 2 s, observe: leaked hashes are matched against the table]*

**11 · Same password, same hash** (10 s)  
And Ana and Ben both chose sunflower, so their stored hashes are identical. Crack one, and you have cracked both.

**12 · Adding a salt** (15.5 s)  
The fix is a salt: a random value the site makes for each user at sign-up. The site hashes the password together with the salt, and stores the salt next to the hash.

**13 · Same password, different hashes** (16.0 s)  
Ana and Ben still both use sunflower, but their salts differ, so their hashes differ. *[pause 2 s, compare: Ana's and Ben's salted hashes side by side]* And the precomputed table is useless, because none of it was made with these salts.

**14 · A salt is not a secret** (21.5 s)  
The salt is not secret; the attacker has it too. They can still guess Ana's password by hashing each guess with Ana's salt. But that work tests only Ana; for Ben, they start over with Ben's salt. A salt makes the attacker guess one user at a time.

**15 · Fast hashes** (13 s)  
How long a guess takes depends on the hash function. Fast hashes like SHA-256 are built for speed: one graphics card tries billions of guesses a second.

**16 · Slow on purpose** (24 s)  
Password-hashing functions like bcrypt and Argon2 are deliberately slow, and the slowness can be tuned. In our example, one hash takes about a tenth of a second. At login, you never notice. For an attacker, that is about ten guesses a second per core, instead of billions. *[pause 3 s, compare: the two rates side by side]*

**17 · Not a weak one** (21 s)  
So does this make any password safe? Not a weak one. Sunflower sits near the top of every guessing list, so even at ten guesses a second it falls in seconds. A salt and a slow hash buy time; they do not make a weak password strong.

**18 · What each layer does** (23.5 s)  
So the site never stores your password, only a salted, slow hash of it. At login, it hashes what you typed and compares. The salt makes attackers guess one user at a time. The slow hash makes every guess expensive. And a password on no list leaves that guessing nothing quick to find.

## Plan B · book planner — full script

*You will be able to explain how a site checks your login by hashing what you type and comparing hashes, and which attack a salt and a slow hash each make harder. For tech viewers who have heard of hashing and breaches but could not say what a site actually stores.*

**01 · Yes or no** (21.5 s)  
You type your password, and a website says yes or no. To say yes, it must check what you typed against something it kept. So what does it keep? And if that database leaks, what does the thief get? By the end, you'll be able to answer both.

**02 · Not a locked password** (24.5 s)  
A common guess is that the site keeps your password locked up, and unlocks it to check. But anything that can be unlocked can be unlocked by a thief who steals the key. A well-built site keeps no password at all. It keeps something made from the password, that can't be turned back into it.

**03 · A hash function** (18 s)  
That something comes from a hash function. A hash function takes any input, a word or a whole file, and turns it into an output of fixed length, called a hash. The same input always gives the same hash.

**04 · One character changes everything** (12.5 s)  
Change one character, and the hash changes completely. *[pause 2 s, compare: blue-otter-58 → a3f9… held beside blue-otter-59 → 4b8d…]* Nothing in the new hash hints that the inputs were nearly the same.

**05 · No way back** (19.0 s)  
You might expect to run a hash backwards and get the password back. A cryptographic hash can't be run backwards. The only way to find an input for a hash is to guess inputs, hash each one, and look for a match.

**06 · Signing up** (14.0 s)  
Here is how a site uses one. Maya signs up with the password blue-otter-58. The site hashes it, stores the hash next to her name, and throws the password away.

**07 · Checking a login** (20.5 s)  
Later, Maya logs in, and types her password. The site hashes what she typed and compares it with the stored hash. Because the same input always gives the same hash, a match means she typed the same password. The site checked it without ever keeping it.

**08 · One wrong character** (13.5 s)  
Now she mistypes one character: blue-otter-59. What does the site see? *[pause 3 s, predict: the viewer predicts the outcome of the comparison]* A completely different hash. No match, so the login is refused.

**09 · The database leaks** (13.0 s)  
Now suppose the database leaks. The thief gets names and hashes, but no passwords. Because a hash can't be run backwards, the only way in is to guess.

**10 · Hashing a guess list once** (24.0 s)  
So is a leaked hash safe? Not if the password is a common one. An attacker takes a thousand common passwords and hashes each one, just once. Then every leaked hash is looked up in that list. Sam's password is letmein. Its hash is on the list, so Sam's password is found at once.

**11 · Same password, same hash** (17.5 s)  
Lee chose letmein too. What will Lee's hash look like next to Sam's? *[pause 3 s, predict: Sam's row held beside Lee's, Lee's hash still hidden]* Identical. So the same lookup cracks Lee, and anyone can see that Sam and Lee share a password.

**12 · A salt for each user** (23 s)  
The fix is called a salt. A salt is a random value the site makes for each user, and stores next to that user's hash. The site hashes the password together with the salt. At login, it takes the stored salt, adds it to what was typed, and hashes the two again.

**13 · Same password, different hashes** (12.5 s)  
Sam and Lee get different salts, so letmein gives them different hashes. The guess list was hashed without any salt, so none of its hashes match.

**14 · Not secret, just separate** (22.5 s)  
The salt isn't secret. The thief has it too. So the thief can still guess letmein for Lee: add Lee's salt, hash, compare. What the salt changes is that every guess now works for one user only. A thousand common passwords, against a million users, is now a billion hashes.

**15 · Fast hashes** (18 s)  
A billion sounds like a lot. With a fast hash, it isn't. Hashes like SHA-256 are built for speed. One graphics card can try billions of guesses a second. So that whole billion takes about a second, or less.

**16 · Slow on purpose** (23.5 s)  
So password sites use slow hashes instead, such as bcrypt, scrypt or Argon2. They are slow on purpose, and the site can tune how slow. In our example, one hash takes about a tenth of a second. Maya won't notice that at login. An attacker gets about ten guesses a second per core.

**17 · A second becomes years** (22.5 s)  
Back to the leak. A thousand guesses per user, at ten a second, is a hundred seconds per user. For a million users, that's about three years on one core, instead of about a second. These figures are illustrative: real costs depend on the function, its settings and the hardware.

**18 · A weak password still falls** (33.5 s)  
But the attacker doesn't need everyone. Take Lee alone, salted and slowly hashed. Letmein is near the top of every guessing list. Is Lee safe? *[pause 3 s, predict: Lee's row with salt m2Rk and hash e51b…, and the guess list beside it]* No. If letmein is among the first ten guesses, Lee's password falls in about a second. A salt and a slow hash buy time. They don't make a weak password strong. Maya's password isn't on those lists, so finding it would take far more guesses.

**19 · The answer** (29.5 s)  
So how does a site check a password it doesn't keep? It stores a salted, slow hash. At login it hashes what you typed with your salt, and compares. If that leaks, the thief can't reverse a hash, so they must guess. The salt makes them guess for each user separately, and the slow hash makes every guess expensive. Unless your password is one everybody guesses first.
