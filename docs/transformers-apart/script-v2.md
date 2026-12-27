# I Took an AI Apart, One Piece at a Time (script v2, 2026-12-22)

Replaces script-v1.md. The creator, after chapters 1–3 of v1 were built: "I feel it's lacking a lot of explanation, compare it with 2 videos on YouTube we found … regression from references." **Board: `transformers-apart`**, built by `scripts/transformers-apart-board.mjs`, which reads the scenes from this file.

## What was wrong with v1, against the two references

| What a viewer needs explained | Kind of Burgundy (12:06) | Exploded Works (first 10 min) | Ours, v1 | v2 |
|---|---|---|---|---|
| What the AI does at all: predict the next piece, add it, repeat; a chat answer is that loop | yes, first thing | yes | one sentence, after the layers | S02 |
| What the lists of numbers mean (a position in a space of meaning) | yes | yes, king − man + woman | "the model's own description" | S05 |
| Why the list has to change (the same word starts the same in every sentence) | yes, bank | yes, its | **missing** | S06 |
| How attention scores (question, label, match, percentages, what is handed over) | yes, in three steps | no | "scores how useful each one is" | S08, S09 |
| How the MLP adds a fact | one line | "a block of calculations" | "loads the tokens" | S15 |
| Scores, chance, why the same question gets two answers | no | yes, temperature | **missing** | S07 |
| Context window, why long chats forget | yes | yes | **missing** | S10 |
| How training corrects the numbers | two lines | a minute | "nudged a tiny bit" | S19 |
| From text predictor to assistant | no | yes | **missing** | S20 |
| Why it makes things up | no | yes | **missing** (and our Girona cut shows it happening) | S13 |
| What came before, and why this design won | yes, RNN and GPUs | no | one line of history | S21 |

v1 broke each part before the viewer knew what it was for, so the broken output taught nothing. **v2's order for every part: the problem it solves, how it works on our own sentence, then we pull it out and the break confirms it.** What neither reference has stays: real output of a real model for every cut.

Also answered from the references' comments: "still don't know how AI works" (197 likes), a visual of how training turns the numbers (37), credit to the eight authors (157) and to Bahdanau, "why would the proportion change?" (S08, S09), "how does it end up with a sensible answer?" (S15–S17).

**How to read the scenes**
- Each `say` is one narration part, under 300 characters, present tense, connected speech.
- Each `see` line names its part and the word the event lands on.
- On-screen text: the model's real output, numbers, token text, term names.

**The running example:** *The Eiffel Tower is in the city of*, from the first second to the last. The token explained in detail is "Tower".

**Two pictures come back all video:** the machine (ten tokens, 32 layers, scoreboard) and **the space** (every token a point; explaining a part = showing which way it moves the point).

---

## Hook (0:00–0:31)

### S01 `one-part-out` · The same eight words, one part missing
- say 1: This is a real AI, running on our own computer. We give it eight words, "The Eiffel Tower is in the city of", and it answers Paris, ninety-eight percent sure.
- say 2: Now we switch off one part inside it and give it the same eight words, and it answers "the, the, to the".
- say 3: So we take this AI apart. We look at how each part works, then we pull it out and see what breaks, and by the end you know what happens inside ChatGPT between your question and its answer.
- see 1 · "eight": The sentence is typed. The machine lights up from the bottom to the top.
- see 1 · "Paris": The scoreboard shows one tall bar: Paris 98%.
- see 2 · "switch": One band in every layer goes dark, all 32 at once.
- see 2 · "answers": The answer: "the. The to the. The to". The Paris bar is grey.
- see 3 · "part": The machine's parts light in turn, bottom to top.
- see 3 · "question": A chat question goes in at the bottom of the machine and an answer comes out at the top.
- on screen: Paris 98% · the. The to the. The to

## What it does (0:31–1:25)

### S02 `next-piece` · One piece at a time
- say 1: What this AI does is simpler than it looks. It reads the text so far and predicts the next piece. Then it adds that piece to the text, reads the whole thing again, and predicts the one after it.
- say 2: ChatGPT works the same way. Your question is the text so far, and the answer is what gets added to it, one piece at a time, until the piece it picks is the one that means stop.
- say 3: So everything it writes, a poem, a recipe or a line of code, comes out of one prediction made over and over, and this video is about how that prediction gets so good.
- see 1 · "reads": The sentence runs into a closed box, the machine seen as one block.
- see 1 · "adds": "Paris" comes out and lands at the end of the sentence, and the longer sentence runs in again; then ",", "France".
- see 2 · "question": A chat: the question is one line of text, and the answer grows behind it piece by piece in the same line.
- see 2 · "stop": A last piece, a stop mark, ends it.
- see 3 · "poem": Three pages grow side by side, piece by piece, out of the same box.
- on screen: Paris · , · France

### S03 `eight-billion-numbers` · What is in the file
- say 1: The AI we open is Llama 3. Meta releases it in April 2024 for anyone to download, and that's why we can take it apart. The insides of ChatGPT and Gemini are secret, but they're built from the same handful of parts.
- say 2: What we download is eight billion numbers. Think of them as dials. The words go in as numbers, those get multiplied by the dials again and again, and a guess comes out. There are no grammar rules in there and no list of facts about Paris, only settings.
- see 1 · "Llama": The Meta logo and Llama 3 with its date.
- see 1 · "ChatGPT": The ChatGPT and Gemini marks on closed boxes beside it.
- see 2 · "eight": A counter to 8,030,000,000 over a wall of numbers.
- see 2 · "dials": The numbers turn into a field of dials, each set to its own angle.
- on screen: Meta Llama 3 · 8,030,000,000

## Words as places (1:25–3:35)

### S04 `ten-tokens` · Eight words, ten pieces
- say 1: Before the model can use our sentence, it's cut into pieces called tokens. The model has a fixed dictionary of 128,256 of them. Common words are in there whole, but Eiffel isn't, so it's put together from three pieces: "E", "iff" and "el".
- say 2: Keep an eye on "el", the last piece of Eiffel, because it matters later. And with that, our eight words are ten tokens.
- say 3: But a computer can't do anything with a word. In the dictionary, "Tower" is just entry number 22,703, and that number says nothing about towers.
- see 1 · "dictionary": A long list of tokens with their numbers rolls by.
- see 1 · "three": "Eiffel" breaks into "E", "iff", "el".
- see 2 · "el": The "el" chip is marked.
- see 2 · "ten": Ten chips, counted.
- see 3 · "entry": The chip "Tower" turns into its number, 22,703.
- on screen: 128,256 · the ten tokens · 22,703

### S05 `place-in-space` · Where a word sits
- say 1: So the model swaps every token for a list of 4,096 numbers, and that list works like a position. Two numbers put a city on a map, how far north and how far east. A token gets 4,096 of them, so it has a place in a space with 4,096 directions.
- say 2: In that space, tokens that are used in similar ways sit close together. Paris is near London and Rome, and tower is near castle and bridge.
- say 3: And the directions mean something too. In 2013, researchers at Google take the position of Paris, go back by France and forward by Italy, and they land right next to Rome.
- see 1 · "list": The number is swapped for a tall list of numbers.
- see 1 · "map": Two numbers place a dot on a flat map: Paris, 48.9 and 2.4.
- see 1 · "space": The map becomes a space of points.
- see 2 · "London": Clusters: cities together, buildings together.
- see 3 · "France": An arrow from France to Paris is picked up and set down on Italy. Its tip lands beside Rome.
- on screen: 4,096 · 48.9 · 2.4 · Paris − France + Italy

### S06 `same-tower` · The same list in every sentence
- say 1: But read only the word "Tower". It could be the one in Paris, the one that leans in Pisa, or the computer under your desk. And the model starts just as blind, because "Tower" gets the same 4,096 numbers in every sentence.
- say 2: This is the problem that the rest of the machine solves. It has to move that position, a little at a time, until it means the Eiffel Tower and nothing else. And it does that for all ten tokens at once.
- say 3: It happens thirty-two times over, and each round is called a layer. A layer does two things. First the tokens look at each other, and that's called attention. Then each token, on its own, goes through a part called the MLP, where the model adds what it knows.
- see 1 · "Paris": Three meanings around one dot: the Eiffel Tower, Pisa, a computer.
- see 1 · "same": Three sentences, one under another, each "Tower" with an identical list, all pointing at one dot.
- see 2 · "move": The dot travels in small steps from "any tower" to a place of its own.
- see 3 · "thirty-two": The ten lists enter the machine; 32 layers in frame.
- see 3 · "attention": One layer opens: lines between the columns in the lower band.
- see 3 · "MLP": Its upper band: a block over each column, no lines between them.
- on screen: 32 layers · attention · MLP

## The answer (3:35–4:25)

### S07 `one-token-out` · A score for every token
- say 1: After the last layer, the model takes only one of the ten lists, the last one, for the word "of". By now it isn't about "of" anymore. It has become a description of what should come next.
- say 2: The model holds it against every token in the dictionary, all 128,256, and gives each one a score for how well it fits. Then the scores become percentages that add up to a hundred, and Paris gets ninety-eight.
- pause: 1
- say 3: A chatbot leaves a little room for chance here. A token with ten percent gets picked one time in ten, and that's why the same question can get you two different answers.
- say 4: So that's the whole trip, and now we open the parts one at a time. We start with attention, the part that we switch off in the opening.
- see 1 · "last": The last list lifts out of the top; the other nine dim.
- see 2 · "score": The scoreboard fills with a field of bars.
- see 2 · "Paris": One bar stands: Paris 98%.
- see 3 · "chance": Another prompt, its top tokens as slices of a wheel; two spins, two answers.
- see 4 · "attention": The switches appear beside the parts, all on; attention is marked.
- on screen: 128,256 · Paris 98%

## Attention: how it works (4:25–7:50)

### S08 `asking-around` · A question and a label
- say 1: Take the token "Tower". To become the Eiffel Tower, it needs the name that stands in front of it, and attention is how it finds it.
- say 2: Every token puts out a question. The one from "Tower" asks: which name comes right before me? Engineers call this the query.
- say 3: Every token also wears a label that says what it has to offer, and that's called the key. "el" says: I'm the end of a name. "The" says: I'm only an article.
- say 4: Then the model checks how well each label fits the question. "el" fits, and "The" hardly does.
- say 5: The check itself is plain arithmetic. A question and a label are both short lists of numbers. Multiply them, number by number, and add it all up, and if the two lists point the same way, the total is big.
- see 1 · "Tower": The Tower column steps forward, the earlier four beside it.
- see 2 · "question": A query card leaves Tower's list.
- see 3 · "label": A key card on each of "The", "E", "iff", "el".
- see 4 · "fits": Tower's card is held against each label: el lights, The stays dark.
- see 5 · "Multiply": Four numbers of the query against four of a key, the products, the sum: big for "el", near zero for "The".
- on screen: query · key · the products and the sums

### S09 `taking-a-share` · Percentages, then a blend
- say 1: So "Tower" has a score for every token before it, and the scores become percentages that add up to a hundred. In a real example from the first layer, seventy-five percent goes to "el".
- say 2: Now "el" hands something over. It's a third list, called the value, with the information that it passes on. "Tower" takes seventy-five percent of that one, a little from each of the others, and adds it all to its own numbers.
- say 3: And that moves it. A moment ago it could be any tower, and now its position leans toward a tower with a name.
- say 4: The name comes in pieces, though, so one round isn't enough. While "Tower" looks at "el", "el" is busy with "iff", the piece before it, and gives it ninety-eight percent. So in the next layer, when "Tower" looks at "el" again, there's more of the name to take.
- see 1 · "percentages": The score bars become shares of 100; el 75%.
- see 2 · "value": A value list leaves each token, cut to the size of its share, and they stack onto Tower's list.
- see 3 · "moves": In the space, the Tower dot moves toward the named towers.
- see 4 · "busy": el ← iff 98% in the first layer; one layer up, Tower ← el again, the value now richer.
- on screen: 75% · value · 98%

### S10 `only-back` · Never ahead
- say 1: There is one strict rule. A token can look back, but never ahead, because while the model is writing, the tokens ahead don't exist yet. So only the last token can see the whole sentence, and that's why the answer is read from the word "of".
- say 2: It's also why long chats are expensive. Every token looks at every token before it. Ten tokens make forty-five looks, and when the text gets twice as long, there are four times as many.
- say 3: At some point it has to stop. This model holds 8,192 tokens at once, and that limit is called the context window. Whatever no longer fits gets left out, and that's why a very long chat forgets how it started.
- see 1 · "ahead": A line from "Tower" to the right stops at once. Lines back are drawn.
- see 1 · "last": "of" has lines to all nine.
- see 2 · "forty-five": A triangle of cells, one per look: 45. It grows to twenty tokens: 190.
- see 3 · "window": A window over a long chat; the first messages slide out of it and go dark.
- on screen: 45 · 190 · 8,192 tokens

### S11 `thousand-heads` · Thirty-two at once
- say 1: One question per token isn't enough, though. "Tower" looks for its name, but a verb looks for who is acting, and a word like "it" looks for the thing it stands for. So every layer runs thirty-two of these searches side by side, and each one is called a head.
- say 2: Thirty-two heads in thirty-two layers make 1,024. Nobody tells them what to look for, but some of them end up with a clear job. Head two in the first layer is where "el" looks at "iff".
- say 3: And they share the work. We switch off a quarter of the heads in every layer, picked at random, and the first word is still Paris. We leave only eight out of thirty-two, and even that is gone.
- see 1 · "thirty-two": One attention band opens into 32 panels, each with its own pattern of lines.
- see 2 · "make": The whole machine as 32 × 32 cells, counted: 1,024.
- see 2 · "two": One cell, layer 1 head 2, opens: el ← iff 98%.
- see 3 · "quarter": A quarter of the cells go dark at random: "Paris". Then all but eight in each layer: "the . (".
- on screen: 32 heads · 32 layers · 1,024 · Paris · the . (

## Attention: taken out (7:50–9:10)

### S12 `attention-off` · Every token alone
- say 1: Now we take attention out completely. We switch it off in all thirty-two layers, and we leave everything else running.
- say 2: It answers "the, the, to the", and now any sentence that ends in the word "of" gets exactly this answer. "A cup of" gets it, and "the capital of" gets it too.
- pause: 1
- say 3: Because without attention, every token is alone. "Of" can't ask anyone about a tower, so for the model, the whole sentence is only the word "of".
- see 1 · "off": The attention band goes dark in all 32 layers.
- see 2 · "answers": "the. The to the. The to".
- see 2 · "cup": Two more sentences, the same answer behind each.
- see 3 · "alone": Every column in its own lane. The reach from "of" stops.
- on screen: the. The to the. The to (three times)

### S13 `hide-eiffel` · How it makes things up
- say 1: A smaller cut is even more interesting. We leave attention on, but we hide the three pieces of Eiffel, so that no later token can look at them.
- say 2: The model still reads "Tower", and it still reads "in the city of", so it still answers with a city. But now no city gets even two percent, and the one it writes is Girona, in Spain.
- pause: 1
- say 3: And look at how it writes it. "Girona, Spain. It is". It sounds exactly as sure as it does about Paris, because the text looks the same whether the winner has two percent or ninety-eight.
- say 4: That's a hallucination. We force it here by hiding a word, and in a real chat it's a fact that the model never learned well. Either way it has to pick a token, and you never see the percentage behind it.
- see 1 · "hide": The three chips go behind a screen. Every line that reached them is cut.
- see 2 · "percent": The Paris bar falls; a flat field, the best 1.6%.
- see 2 · "Girona": The answer line types "Girona, Spain. It is".
- see 3 · "same": Two answers under each other in the same type; their scores beside them: 98% and 1.6%.
- see 4 · "never": The scores are covered. Two chat bubbles that look the same.
- on screen: 1.6% · 98% · Girona, Spain. It is · Paris, France. It is

## Word order (9:10–9:55)

### S14 `order-off` · Near and far
- say 1: One thing is still missing. A question and a label don't say where a token stands. So "Tower" can find a name, but it can't tell if that name is right next to it or a whole page back.
- say 2: The fix is to stamp the place onto both of them. Llama turns every question and every label by an angle, a little more for each step along the line, so the further apart two tokens are, the more their angles differ.
- say 3: Now "Tower" can ask for the name right before it, and get that one and not another.
- say 4: We switch that off, and for attention all ten tokens stand in the same place. The words are all still there, and the model writes "the States, States, States".
- see 1 · "next": The same label twice, once beside Tower and once far back: the same score.
- see 2 · "angle": Each token gets a dial; the hand turns further at every step. The gap between two hands is the distance.
- see 3 · "before": The near label fits, the far one no longer does.
- see 4 · "off": All dials snap to one angle.
- see 4 · "writes": "the States States States States".
- on screen: the States States States States

## The MLP (9:55–11:40)

### S15 `mlp-inside` · Where a fact comes from
- say 1: The word Paris isn't in our sentence, so no token can hand it over. It has to come from the model itself, and most of what it knows sits in the second part of every layer, the MLP.
- say 2: The MLP takes one token at a time and checks it for things that it recognizes. It has 14,336 of these checks, and each one is looking for something, like a landmark, or a place in Europe, or the Eiffel Tower.
- say 3: And every check that finds what it's looking for adds a push of its own. So once "Tower" means the Eiffel Tower, a few of them answer, and together they push its position toward Paris.
- say 4: Nobody writes these checks, and in the real model one fact is spread over many of them. But this is where most of the model is. Seven out of every ten of its numbers are in here.
- see 1 · "sentence": The ten chips are searched one by one. None is Paris.
- see 2 · "checks": Tower's list goes into its block: a tall rack of checks with lamps, 14,336.
- see 3 · "finds": Three lamps light; each adds a push; in the space the dot moves toward Paris.
- see 4 · "Seven": The 8 billion numbers as ten blocks: seven MLP, the rest attention and the dictionary.
- on screen: 14,336 · landmark · in Europe · Eiffel Tower

### S16 `where-paris-lives` · Four tokens, eight layers
- say 1: If that's true, then taking the MLP out has to cost us the fact. We start with all of them, and the model writes "two oh two, two oh two, two oh two". That breaks far more than one fact, so we cut more carefully.
- say 2: We switch the MLP off in only the first eight layers, and only for the four tokens that spell Eiffel Tower. Everything else keeps running. And Paris drops from ninety-eight percent to one.
- pause: 1
- say 3: Then we put those back, and switch off the same four tokens in the last sixteen layers instead. Paris stays at ninety-eight.
- say 4: So we've found the place. In the early layers, right on the words Eiffel Tower, the model adds what it knows about the tower. From there, attention passes it on through the rest of the sentence, up to the word "of".
- see 1 · "all": Every MLP band goes dark. The answer: 202202202202.
- see 2 · "first": A small dark patch: 4 columns × 8 layers at the bottom left.
- see 2 · "drops": Paris 98% → 1%.
- see 3 · "instead": The patch moves up to layers 17–32. Paris 98%.
- see 4 · "adds": The low blocks over the four tokens light, then lines pass on to "is in the city of".
- on screen: 202202202202 · Paris 98% → 1% → 98%

## The layers (11:40–13:05)

### S17 `stop-early` · The answer arrives late
- say 1: We can even watch the answer arrive. Every layer only adds to the lists, so we can stop after any of them and ask what the model would say if that layer were the last.
- say 2: Halfway up, after layer sixteen, Paris isn't even in its top three. At layer eighteen it shows up with two percent, at layer twenty it has sixteen, and one layer later it has seventy-one.
- say 3: By the top it's ninety-eight. So the facts go in early, but they sit on the words Eiffel Tower, and it takes until the second half for them to reach "of" and turn into an answer.
- see 1 · "stop": A marker slides up the layers; the scoreboard follows it.
- see 2 · "sixteen": Layer 16: no Paris bar.
- see 2 · "eighteen": Paris 2%, then 16%, then 71%.
- see 3 · "ninety-eight": 98%; the curve of Paris over all 32 layers stays.
- on screen: layer 16 · 18 · 20 · 21 · 32 · Paris 2% · 16% · 71% · 98%

### S18 `spare-parts` · Which layers can go
- say 1: So let's pull out a whole layer. We remove layer twelve and let layer eleven feed straight into thirteen, and it still answers Paris, with ninety-five percent.
- say 2: We can remove any single layer above the second, and it still says Paris. We can even take out eight in a row, nine to sixteen, and it writes "Paris, France".
- say 3: That works because each layer only adds to the lists. Skip one, and everything that the earlier layers wrote is still there for the next.
- say 4: But pull out layer one or layer two, and Paris falls to zero. Everything above is built on what those two write, and no later layer does their job again.
- see 1 · "twelve": Layer 12 slides out; the gap closes. Paris 95%.
- see 2 · "any": The gap runs up the stack; the bar stays tall.
- see 2 · "eight": Layers 9–16 slide out: "Paris, France".
- see 3 · "adds": A list drawn as a stack of small additions; one is taken out and the rest stay.
- see 4 · "one": Layer 1 slides out: Paris 0%.
- on screen: 95% · Paris, France · 0%

## Where the numbers come from (13:05–15:15)

### S19 `guess-and-correct` · Fifteen trillion corrections
- say 1: All this time we use eight billion dials that happen to be set right. At the start they're random, and this same machine gives Paris the same chance as every other token, one in 128,256.
- say 2: Then the training begins. The model reads a piece of real text with the next token covered, and it guesses. Then the cover comes off, and the distance between the guess and the truth becomes one number, called the loss.
- say 3: And now comes the clever part. For every one of the eight billion dials, the machine works out which way to turn it, a hair up or a hair down, to make that loss a little smaller. It turns them all at once, and takes the next piece of text.
- say 4: It does this over fifteen trillion tokens. A person who reads day and night needs eighty-five thousand years for that. And because knowing where the tower stands makes the guesses better, the fact slowly settles into the dials.
- say 5: The questions, the labels, the heads and the checks in the MLP all come out of this. Nobody writes a single one of them.
- see 1 · "random": The field of dials, all at random angles; the scoreboard flat.
- see 2 · "covered": The sentence with its last token covered; the guess; the cover lifts: Paris. The gap is the loss.
- see 3 · "turn": Each dial gets a small arrow, up or down; all turn a hair; the Paris bar grows a little, the loss drops.
- see 4 · "fifteen": Text streams by, the loss curve falls, the counter runs to 15,000,000,000,000.
- see 5 · "questions": Query, key, head and checks stand in the machine again.
- on screen: 1 in 128,256 · loss · 15,000,000,000,000 tokens · 85,000 years

### S20 `into-an-assistant` · From text to answers
- say 1: At this point the model only continues text. OpenAI shows it with an early GPT-3. They ask it to explain the moon landing to a six-year-old, and it writes "Explain the theory of gravity to a six-year-old", because on a page of exercises, that's what comes next.
- say 2: So there's a second, much shorter training. People write good answers, and they rank the model's own answers from best to worst, and the same small turns of the dials push it toward the ones that people prefer. That's the step that makes it a chatbot.
- see 1 · "moon": The prompt; the raw model's continuation: more prompts.
- see 2 · "rank": Four answers get ranks; the dials turn.
- see 2 · "chatbot": The same prompt now gets an answer.
- on screen: the prompt and both real answers

### S21 `who-designed-it` · The layout
- say 1: What people do design is the layout, the layers with attention and an MLP in each. Before that, a model reads one word at a time and squeezes everything into one running summary. By the end of a long text the beginning has faded, and every word has to wait for the one before it.
- say 2: In 2014, Dzmitry Bahdanau and two colleagues let a model look straight back at any word, and they call it attention. In 2017, eight researchers at Google build a model around it that no longer reads word by word. They call it the transformer, and that's the T in ChatGPT.
- say 3: And since the words no longer wait for each other, a graphics chip can train on all of them at once. That's what lets people build these models a thousand times bigger, and with size they keep getting better.
- see 1 · "summary": A chain of boxes passing one small list along; its first entries fade.
- see 2 · "attention": Lines straight back to every word. The two papers' names, the eight authors.
- see 3 · "once": Tokens go through a chip one after another, then all at once.
- on screen: 2014 · 2017 · Attention Is All You Need · the eight authors

## Back together (15:15–16:10)

### S22 `back-together` · The sentence, one last time
- say 1: So now we put everything back and send the sentence through one last time. Eight words become ten tokens, and each token becomes a position in a space of meaning.
- say 2: In the early layers, attention joins the pieces of Eiffel to Tower, and the MLP recognizes it and adds what the model knows. Then attention passes that along, token by token, to the end of the sentence.
- say 3: And around layer twenty, the list for "of" turns into a description that fits one token out of 128,256 better than all the others. Paris, ninety-eight percent.
- see 1 · "back": Every part lights again.
- see 2 · "joins": E, iff, el, Tower linked in the low layers.
- see 2 · "recognizes": The checks over the four tokens light.
- see 2 · "passes": The path to "of".
- see 3 · "twenty": The curve climbs; the scoreboard: Paris 98%.
- on screen: Paris 98%

### S23 `the-close` · One trip per token
- say 1: That's what runs when you send ChatGPT a question. It's a bigger machine with the same parts, and it makes this whole trip once for every token of the answer.
- pause: 6
- see 1 · "question": The chat from S02 over the open machine; every token of the answer is one pulse.
- on screen: Paris, France. It is one of the most

---

## Facts

Measured on this Mac on 2026-12-22 (results.md): every output and percentage above that is about our sentence, including Tower → el 75% (layer 1, head 3), el → iff 98% (layer 1, head 2), Eiffel hidden: best token "G" 1.6% (the first piece of Girona), "Girona, Spain. It is"; 24 of 32 heads kept, picked at random: "Paris France.googleapis…"; 8 of 32 kept: "the . (". (Half kept went both ways in two random picks, so it is not claimed.)

From the model's config: 32 layers, 32 heads, 4,096 numbers a token, 14,336 checks (the MLP's inner width), 128,256 tokens, 8,192-token window, " Tower" = token 22,703.

Checked online on 2026-12-22:
- Paris − France + Italy = Rome: Mikolov et al., 2013, section 5 (arxiv.org/abs/1301.3781).
- Heads that find a verb's object and what "it" stands for: Clark et al., 2019, in BERT (arxiv.org/abs/1906.04341).
- The moon-landing example: OpenAI, Aligning language models to follow instructions, 2022 (openai.com/research/instruction-following).
- 2014 attention: Bahdanau, Cho, Bengio (arxiv.org/abs/1409.0473). 2017: Attention Is All You Need (arxiv.org/abs/1706.03762).
- Llama 3: 2024-04-18, over 15 trillion tokens (ai.meta.com/blog/meta-llama-3).

Worked out: 15 trillion tokens × 0.75 words ÷ 250 words a minute = 85,600 years. 10 tokens = 45 pairs, 20 = 190. "A thousand times bigger": the 2017 model has 0.2 billion numbers, GPT-3 (2020) has 175 billion (about 900 times); both are on screen in S21.

Simplified on purpose:
- The wording of queries, keys and checks ("I'm the end of a name") is ours; the real lists have no words.
- The four-number example in S08, the points of the space and the lamps are illustrations.
- The model also puts a start-of-text token in front of the ten; it is left out everywhere.
- The file is the Instruct version of Llama 3 8B, used without its chat format.

## What the three script readers changed (2026-12-22)

A first-time viewer, an ML engineer and an editor with both reference transcripts read the first draft of v2.
- One new idea a line in attention, order and the MLP; "E, iff, el" is said aloud before it is needed; tokens come right before the positions; Tower opens on a real confusion (Paris, Pisa, a computer).
- Wrong and corrected: "dog bites man" (a model that only looks back can tell those apart; what is missing is distance); "attention only moves what is in the sentence"; "throw the rest away"; "Girona 1.6%" (it is the piece "G"); causes given for layers 1 and 2.
- New: the cut for the heads (a quarter off: still Paris; only eight left: broken), dials as the word for the eight billion numbers, why the fact goes in early and the answer comes late (S17).
- Not taken: deleting the cut of every MLP (kept as one sentence, a promised part has to come out); a lawyers' story for hallucination (Exploded Works tells it).
