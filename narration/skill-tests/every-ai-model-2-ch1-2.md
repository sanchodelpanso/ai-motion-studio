# Narration skill test: Every AI Model, Explained V2, chapters 1–2

Styles used: **Veritasium** for chapter 1 (a real event, then the question with its contradiction built in),
**Welch Labs** for chapter 2 (one running toy example, need before tool, name last). Scene ids, visuals and
order are unchanged; each scene stays close to its current word count.

## What the current draft does well, and what the skill flags

Already good: the opening is a real dated event with stakes, the question arrives at ~25 s, chapter 2 runs on
one toy example ("The capital of France is"), and weights are named after they are described.

Flagged by the checklist:
- **The question has no contradiction in it.** "How could a free model knock that much off?" is a how, but the
  viewer doesn't yet feel why it is strange. The strange part: cheaper AI should mean *more* AI on *more* chips.
- **The obvious answer is never killed.** A viewer assumes scandal or bad results; one clause removes that.
- **A scope promise stands in for the gap** ("By the end, you'll read any AI name…"). Cut; the question is the promise.
- **Chapter 2 opens on a definition** ("Every engine does the same basic job"), and tokens arrive before the
  viewer knows why they're needed.
- **The master question disappears for all of chapter 2.** Chips are mentioned once, without connecting them to Nvidia.
- **No plant for later.** The chips line is the natural plant: it is the key to the DeepSeek chapter.
- **No misconception is confronted in chapter 2.** "It looks the answer up" is the common wrong picture.
- **Chapter 2 ends on a flat summary**, with no gap opened into chapter 3.

## Chapter 1: The 590 billion dollar day

### nvidia-drop (0–20.3 s)
**Now:** On the 27th of January 2025, Nvidia lost about 590 billion dollars of market value in a single day. *[pause 1.5 s]* No company had ever lost that much on the US stock market in one day. The trigger was a free AI model from a Chinese lab most people had never heard of.

**Rewrite:** On the 27th of January 2025, Nvidia lost about 590 billion dollars of market value in a single day. *[pause 1.5 s]* No company had ever lost that much on the US stock market in one day. And the trigger wasn't a scandal or a bad quarter. It was a free AI model, from a Chinese lab most people had never heard of.

*Moves:* kill the obvious answer (one clause), keep the record as the comparison for the big number.

### the-question (20.3–35.1 s)
**Now:** Nvidia makes the chips that train most of the world's AI. So how could one free model knock that much off it? Answering that takes a map of who makes which model and how they're all related. By the end, you'll read any AI name you meet and know which one fits a job.

**Rewrite:** Nvidia sells the chips most of the world's AI is trained on. A free model should mean more AI, running on more of those chips. So why did it cost Nvidia 590 billion dollars? Answering that takes a map of the whole field, starting with what a model actually is.

*Moves:* question with the contradiction built in ("should mean more… so why"), restated number, scope promise cut.

## Chapter 2: What a model actually does

### app-not-model (35.1–51.6 s)
**Now:** Most people would say ChatGPT is the AI. Open it up, though, and there's a model inside doing the work, called GPT. The app is the harness built around it, and the model is the engine. One engine can sit inside several harnesses, and Microsoft's Copilot runs largely on GPT too.

**Rewrite:** If you've used both ChatGPT and Microsoft's Copilot, you may have noticed they feel related. They are. Open up either app, and the engine doing most of the work is the same: a model called GPT. The app is the harness, the model is the engine, and one engine can sit inside many harnesses.

*Moves:* open on something the viewer has noticed rather than a belief to correct; the misconception
(ChatGPT *is* the AI) is broken by the case, not stated and denied.

### tokens (51.6–64.1 s)
**Now:** Every engine does the same basic job. First it cuts your text into tokens, which are whole words or pieces of words. In English, a token averages about four characters, roughly three quarters of a word.

**Rewrite:** So what does the engine actually do? It only works with numbers, so first it chops your text into tokens, words or pieces of words, each turned into a number. A token is about three quarters of an English word.

*Moves:* need before tool (numbers only → so tokens), question as the pivot instead of a definition.

### next-token (64.1–76.8 s)
**Now:** Then it predicts the next token. Given 'The capital of France is', it scores every token it knows, and 'Paris' comes out on top. It adds 'Paris' and predicts again, one token at a time, until the answer is done.

**Rewrite:** Then it does one thing, over and over: guess the next token. Given 'The capital of France is', it scores every token it knows, and 'Paris' wins. It doesn't look the answer up anywhere. It adds 'Paris', and guesses again.

*Moves:* plant and break the wrong picture ("looks it up") in one line, on the toy example.

### weights (76.8–90.4 s)
**Now:** Those scores come from training. On thousands of AI chips, the model reads huge amounts of text and tunes billions of internal numbers, called weights, until its guesses get good. Whoever holds the weights can run the model.

**Rewrite:** Nobody wrote those scores. Training made them: on thousands of chips, mostly Nvidia's, the model reads mountains of text and nudges billions of internal numbers, its weights, until the guesses come out right. Whoever holds the weights can run the model.

*Moves:* reconnect to the master question (Nvidia's chips) and plant it for the DeepSeek chapter; the
weights line stays as the plant for rented vs owned.

### raw-to-chat (90.4–104.9 s)
**Now:** Fresh from that training, a model only continues text. Extra training on examples of helpful answers turns it into a chat model. Apps wrap that chat model in tools like web search, but the models inside almost all share one design.

**Rewrite:** Fresh from training, it won't even answer you. Ask how to fix a leaky tap, and it just carries on the page with more questions. More training on example conversations turns it into a chatbot. And inside almost every chatbot sits one design, from a single 2017 paper.

*Moves:* show, don't state (the leaky-tap case is spoken, not left to the visual); end on an open gap that
chapter 3 pays off.

## Timing

| Scene | Slot | Words now | Words rewrite | Est. at current pace |
|---|---|---|---|---|
| nvidia-drop | 20.3 s | 51 | 60 | +3.3 s |
| the-question | 14.8 s | 54 | 50 | −1.1 s |
| app-not-model | 16.5 s | 51 | 54 | +1.0 s |
| tokens | 12.5 s | 36 | 40 | +1.4 s |
| next-token | 12.7 s | 40 | 40 | 0 s |
| weights | 13.6 s | 38 | 41 | +1.1 s |
| raw-to-chat | 14.5 s | 41 | 48 | +2.5 s |
| **Total** | **104.9 s** | **311** | **333** | **≈ +8 s** |

Visual check needed: raw-to-chat's three-apps beat (8.0 s) now plays under "inside almost every chatbot";
the-question no longer has a line for the scope promise.
