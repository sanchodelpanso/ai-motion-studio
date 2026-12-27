# Taking an AI apart, one piece at a time (pitch, 2026-12-22)

**Status: pitch only.** The creator said yes to the angle on 2026-12-22. The beats below still need their yes before any script.

It is the second video under the remake strategy: Kind of Burgundy's hit topic (transformers), with a treatment none of the top videos use.

## Angle (one sentence)

We run a real AI on one sentence, then remove one part at a time, and what it writes after each cut shows what that part does.

## Why this topic

- **Demand is proven twice this month.**

| Views | Channel (subs) | Video | Uploaded |
|---|---|---|---|
| 910k | Kind of Burgundy (9.4k) | Transformers explained in 12 minutes | 2026-11-29 |
| 1.17M | Exploded Works (51.6k) | How AI Actually Works (3D Animation), 27:58 | 2026-12-15 |
| 12.0M | 3Blue1Brown | Transformers, the tech behind LLMs | 2024 |

- **People still leave confused.** The top comment on Exploded Works is "I still don't know how AI works" (183 likes). On Kind of Burgundy: "it confuses on the fifth minute, and at the end of the video, nothing can be understood."
- **Plain copies fail.** The other "transformers explained" uploads found from the last month have 3 to 309 views. So the title and the treatment must be ours.

## What the top videos do, and what we do instead

| They | We |
|---|---|
| Explain each part with invented examples and invented percentages (3Blue1Brown says so on screen; Kind of Burgundy's "75% animal, 17% street" is made up) | Every output on screen comes from a real model: Meta's Llama 3 (8 billion numbers, 32 layers), run on our own computer |
| Describe what a part does | Remove the part and show what the model writes without it |
| A new example for each idea (bank, animal, Eiffel) | One sentence from the first second to the last |
| Kind of Burgundy: "it" changes meaning when a later word changes | Correct it: these models only look back. In our test the attention from "it" was identical in both sentences. The later word is the one that looks back |
| Exploded Works: chips, data centers, training, hallucinations (28 min) | Only the model itself, about 10 minutes |

## What exists that is close

- **Welch Labs, "The Dark Matter of AI"** (328k): walks one phrase through a real model (Gemma), then moves to research on features. No removing of parts.
- **Runtime Explained, "I Switched Off GPT-2's Attention Heads"** (563 views, 2026-12-02, 4.7k subs): the same idea for attention heads only, as a coding lab.
- **Cloud Codes, "They Removed Quarter of an AI's Brain"** (5.9k views, 2026-11-05): a news video about a layer-pruning study.
- **Agentic Stew, "Inside a Real LLM, Layer by Layer"** (92 views): a real small model, layer by layer, cuts one link.

So the idea has been touched by tiny channels and never as the full explainer. Searches cover about 10 results a phrase, so there may be others.

## The experiment (real results)

Model: Llama 3 8B, on this Mac. Sentence: "The Eiffel Tower is in the city of". Each row is what the model writes next.

| What we remove | What it writes |
|---|---|
| Nothing | "Paris, France. It is one of the most" (Paris: 98%) |
| All attention | "the. The to the. The to" |
| Word order | "the States States States States in the States" |
| All MLP blocks | "202202202202" |
| The view of the word "Eiffel" for every later word | "Girona, Spain. It is" |
| The last 8 layers | "Paris France.googleapisusercontent" |
| The last 16 layers | "aleighsburgaddonserter" |
| Layers 9–16 | "Paris, France, and is one of" (still right) |
| Layers 17–24 | "Eiff-3d[FF-Am" |
| Any single layer from 3 to 30 | Paris, 87–99% |
| Layer 1 or layer 2 alone | Paris: 0% |
| Half of the attention heads (16 of 32 in every layer) | "Paris, the city, the city," |
| All but 8 heads | "the . (“" |

The answer forming, layer by layer: Paris is not in the top guesses until layer 18 (2%), then 16% (20), 71% (21), 86% (22), 98% (32).

The same cuts on three other sentences ("The opposite of hot is", "Two plus two equals", "Once upon a time, there was a") break in the same way. Raw output: results.md. Scripts: scripts/transformers-apart/.

## Beats (about 10 minutes)

Fixed shape: one sentence, one machine, one cut per beat. Each beat is: cut, broken output, why it broke, the part put back.

1. **Hook (to 0:40).** A real AI finishes "The Eiffel Tower is in the city of" with Paris. One part comes out and it writes "the. The to the." Promise: we remove every part in turn, and by the end you know what each one does.
2. **The machine, whole.** The sentence becomes 11 tokens. Each token becomes 4,096 numbers. They pass through 32 layers, and every layer has two parts: attention and an MLP block. At the top, all 128,256 tokens get a score, and Paris wins. One pass writes one token.
3. **Cut 1: attention.** "the. The to the." Without attention every token is alone: the last word "of" knows nothing about a tower. Attention is each token looking back at the earlier ones. Only back, never forward.
4. **Cut 2: one link.** We hide the word "Eiffel" from every later word. It writes "Girona, Spain". It still knows a tower stands in a city. It lost which tower. Attention is the wiring that carries information from one word to another.
5. **Cut 3: word order.** "States States States". Attention by itself sees a bag of words. "Dog bites man" and "Man bites dog" hold the same words. Order is an extra signal added to every token.
6. **Cut 4: the MLP blocks.** "202202202". Attention only moves what is already in the sentence, and "Paris" is not in the sentence. The MLP blocks hold what the model knows. They are 81% of every layer's numbers.
7. **Cut 5: layers.** We stop the model early and read its guess. Gibberish for 17 layers, then Paris appears at layer 18 and wins by layer 21. Then the surprise: take out any one middle layer and nothing happens. Take out eight in the right place and it still says Paris. Take out layer 1 and it is gone.
8. **Nobody wrote the parts.** All 8 billion numbers were learned by guessing the next token and being corrected. One line of history: the 2017 paper by eight Google researchers, built on Bahdanau's attention from 2014.
9. **Put it back together.** Each part returns in order as the recap: tokens, order, attention, MLP, 32 layers. The sentence completes again. ChatGPT, Claude and Gemini are this machine with more layers.

## Title options

- *I Took an AI Apart, One Piece at a Time*
- *What Happens If You Remove Parts of an AI?*
- *Transformers Explained by Breaking One*

## What we fix from the comments

| Comment | What we do |
|---|---|
| "confuses on the fifth minute" / "I still don't know how AI works" (183) | One sentence throughout, and each idea arrives as a visible break |
| "how comes 'tired' into play, if 'it' only listens to 'animal' or 'street'?" (two comments) | Beat 3 states the look-back rule and shows it |
| "Please give credits to…" the eight authors (151); Bahdanau invented attention earlier | Beat 8 |
| "I would like somebody to explain it with coding" / "the actual algorithms" | Every output is real, and the scripts can be published with the video |
| "Background music is highly annoying" (both videos) | Music low or none under explanation |
| "Did you make this yourself? Or via AI?" | Still an open risk for us: our narration is a cloned voice |

## Risks and limits

- **One model, a few sentences.** The script must say "this model, this sentence", and never "all AI".
- **Removing all MLP blocks breaks everything,** so we can't say the model "only forgets facts". Beat 6 says what the blocks hold and shows the break as it is.
- **The Eiffel sentence is also used by 3Blue1Brown and Kind of Burgundy.** A sentence of our own would look less like a copy. Each candidate needs a rerun of the cuts (about a minute).
- **The broken outputs are odd strings** ("202202", "googleapis"). They are real and funny, but the video must not pretend to explain why it is exactly those strings.
- **Our own correction of Kind of Burgundy** is stated as a fact about the models, without naming the channel.

## For the creator to decide

- **The beats:** yes, or changes.
- **The sentence:** the Eiffel Tower, or our own.
- **The look:** the AI music video's dark instrument screens on cream paper suit this well (real numbers, live readouts), and the stage and kit already exist. Or a new look.
- **Length and title.**

## Facts

Measured here (2026-12-22): every output and percentage above; 32 layers, 4,096 numbers per token, 32 heads, 128,256 tokens in the vocabulary, 8.03 billion numbers (from the model's own config).

To verify before a script:
- Llama 3's release date (April 2024) and what its licence asks of a video that shows its output.
- The model on this Mac is the "Instruct" version, used here without its chat format. Check that the base version gives the same picture, or say which one we use.
- The history line: the eight authors, the 2017 conference poster, Bahdanau 2014.
- That ChatGPT, Claude and Gemini are decoder-only transformers (their makers publish little).
