// "I Took an AI Apart, One Piece at a Time": the storyboard, built from the script document and imported through the API.
//     node scripts/transformers-apart-board.mjs [--dry]     (--dry prints the timings and writes nothing)
//
// The narration and the `see` lines are read from docs/transformers-apart/script-v2.md (the scenes above its
// "Other hooks" heading), so the script is edited in ONE place. This file only adds what the board needs besides:
// chapters, short names, each scene's purpose and link.
// Re-running re-imports with estimated times and drops hand edits: once voiced, change narration by PATCH and
// POST /api/voice/generate {board, only: [clip ids]} instead.
// Every output and percentage in the script is real (Llama 3 8B on this Mac): docs/transformers-apart/results.md.
// The look is the schematic HTML stage (scripts/transformers-apart/stage/); `see` says what happens and what must be readable.
// The import keeps the board's `stage` field (the API does not take it: it is written into the board file after the PUT).
import { readFileSync } from 'node:fs';
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'transformers-apart';
const CHAPTERS = [
  ['hook', 'One part out', '#B5483A'], ['job', 'What it does', '#6F7780'], ['space', 'Words as places', '#46A074'], ['answer', 'The answer', '#6F7780'],
  ['attention', 'How attention works', '#4E7FBA'], ['attention-out', 'Attention taken out', '#4E7FBA'], ['order', 'Word order', '#EDB44F'], ['mlp', 'The MLP', '#46A074'],
  ['layers', 'The layers', '#5E6B7A'], ['learned', 'Where the numbers come from', '#8E8E93'], ['close', 'Back together', '#B5483A'],
];
const CHAPTER_OF = { Hook: 'hook', 'What it does': 'job', 'Words as places': 'space', 'The answer': 'answer', 'Attention: how it works': 'attention', 'Attention: taken out': 'attention-out', 'Word order': 'order', 'The MLP': 'mlp', 'The layers': 'layers', 'Where the numbers come from': 'learned', 'Back together': 'close' };
const CAM = ['The machine diagram: tokens, 32 layers, scoreboard, answer line', 'Front-on', 'Pans and zooms on the machine', 'Continues from the scene before'];
// short name, purpose, link to the next scene, hero?
const META = {
  'one-part-out': ['One part out', "The title's claim in the first 20 seconds: a real model answers Paris, one part is switched off, and it breaks. Then the promise.", 'First, what does it do at all?', true],
  'next-piece': ['Next piece', 'The whole job in plain words: predict the next piece, add it, repeat. A chat answer is that loop. Tokens and the dictionary.', 'What are we opening?'],
  'eight-billion-numbers': ['8 billion numbers', 'What the model is: a file of numbers, no rules, no facts list.', 'How does a word become numbers?'],
  'ten-tokens': ['Ten tokens', 'The sentence as the model gets it: pieces from a fixed dictionary, each only a number. "el" is planted.', 'What can a number say about a word?'],
  'place-in-space': ['A place in space', 'What a list of numbers means: a position. Near = used alike; directions carry meaning.', 'But the same word starts at the same place everywhere.', true],
  'same-tower': ['The same Tower', 'The problem the whole machine solves: every token has to be moved until it means what it means here. 32 layers, two parts.', 'And what comes out of the top?', true],
  'one-token-out': ['One token out', 'Scores, percentages, the pick, chance, the loop.', 'Now the parts, one at a time.'],
  'asking-around': ['A question, a label', 'Attention, step one: query and key, and how they are compared.', 'Scores become shares.', true],
  'taking-a-share': ['Taking a share', 'Attention, step two: percentages, values, the blend; why one round is not enough.', 'Who may look at whom?', true],
  'only-back': ['Only back', 'Never ahead; why the last token carries the answer; the cost of long texts; the context window.', 'One question is not enough.'],
  'thousand-heads': ['1,024 heads', 'The same thing 32 times side by side in every layer, each looking for something else.', 'Now we know what to expect without it.'],
  'attention-off': ['Attention off', 'The cut that confirms it: every token alone, so any sentence ending in "of" gets one answer.', 'A smaller cut shows what it carries.', true],
  'hide-eiffel': ['Hide Eiffel', 'One word hidden: the model names a wrong city as calmly as the right one. What a hallucination is.', 'One thing is still missing: order.', true],
  'order-off': ['Order off', 'Why order has to be added, how a turn does it, and what breaks without it.', 'Attention only moves what is there.'],
  'mlp-inside': ['Inside the MLP', 'Where a fact comes from: thousands of patterns, each adding its own list when it matches.', 'So we take them out.', true],
  'where-paris-lives': ['Where Paris lives', 'The blunt cut, then the precise one: the fact is added early, on the tokens of Eiffel Tower.', 'That leaves the layers.', true],
  'stop-early': ['Stop early', 'Reading the answer after each layer: nothing for half the machine, then Paris within four layers.', 'So which layers can go?'],
  'spare-parts': ['Spare parts', 'Any layer above the second can go, because each adds only a small push. The first two cannot.', 'Where do the numbers come from?', true],
  'guess-and-correct': ['Guess and correct', 'Training, step by step on our sentence: guess, loss, every number turned a hair, repeat.', 'It still only continues text.', true],
  'into-an-assistant': ['Into an assistant', 'From text predictor to chatbot: written answers and ranked answers.', 'Who drew the frame?'],
  'who-designed-it': ['Who designed it', 'What came before, who changed it (2014, 2017), and why it won: everything at once on a graphics chip.', 'So we put everything back.'],
  'back-together': ['Back together', 'The recap as one last trip of the same sentence, each part now understood.', 'And the chatbots you use?'],
  'the-close': ['One trip per token', 'The payoff: this is what runs when you send ChatGPT a question.', ''],
};

// ── read the scenes from the script document ──
const md = readFileSync(new URL('../docs/transformers-apart/script-v2.md', import.meta.url), 'utf8').split('\n## Facts')[0];
const scenes = [];
let chapter = '', cur = null;
for (const line of md.split('\n')) {
  let m;
  if ((m = /^## (.+?) \(\d+:\d\d–\d+:\d\d\)$/.exec(line))) { chapter = CHAPTER_OF[m[1]]; if (!chapter) throw new Error(`no chapter for "${m[1]}"`); }
  else if ((m = /^### S\d+ `([\w-]+)` · (.+)$/.exec(line))) {
    const meta = META[m[1]]; if (!meta) throw new Error(`no META for ${m[1]}`);
    cur = { id: m[1], title: m[2], short: meta[0], chapter, ...(meta[3] && { hero: true }), camera: CAM, say: [], see: [], onScreen: [], purpose: meta[1], assumes: [], establishes: [], link: meta[2], keep: [] };
    scenes.push(cur);
  }
  else if (cur && (m = /^- say (\d+): (.+)$/.exec(line))) { if (+m[1] !== cur.say.filter(p => typeof p === 'string').length + 1) throw new Error(`${cur.id}: say ${m[1]} out of order`); cur.say.push(m[2]); }
  else if (cur && (m = /^- pause: ([\d.]+)$/.exec(line))) cur.say.push({ pause: 'the picture holds, with no words', seconds: +m[1] });
  else if (cur && (m = /^- see (\d+) · "([^"]+)": (.+)$/.exec(line))) cur.see.push([cur.say.map((p, i) => typeof p === 'string' ? i : -1).filter(i => i >= 0)[+m[1] - 1], m[3], m[2]]);   // the n-th spoken part, pauses not counted
  else if (cur && (m = /^- on screen: (.+)$/.exec(line))) cur.onScreen = m[1].split(' · ');
}
if (scenes.length !== Object.keys(META).length) throw new Error(`${scenes.length} scenes read, ${Object.keys(META).length} expected`);
for (const s of scenes) for (const p of s.say) if (typeof p === 'string' && p.length > 300) throw new Error(`${s.id}: a part is ${p.length} characters`);
scenes[0].camera = [CAM[0], CAM[1], CAM[2], 'Opens the video'];
scenes[0].keep = ['The same sentence, the same machine and the same scoreboard are on screen in every scene'];

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 172 });
const doc = {
  version: 1, id: ID,
  title: 'I Took an AI Apart, One Piece at a Time',
  kicker: 'A real model (Llama 3) finishes one sentence; we look at how each part works, then take it out and read what it writes',
  lede: 'Llama 3 finishes "The Eiffel Tower is in the city of" with Paris, 98% sure. How it gets there, one part at a time: tokens, positions in a space of meaning, attention, word order, the MLP, the layers and the training. After each explanation the part comes out, and what the model writes without it confirms what it was for.',
  source: 'Written by hand on 2026-12-22 from docs/transformers-apart/script-v2.md (pitch: summary.md, measurements: results.md). Second remake-strategy video. v2 explains every part before taking it out.',
  duration,
  legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: '26df0f64', speed: 1, numbers: true, source: 'narration', script: '' },
};

await importBoard(doc, CHAPTERS, words);
