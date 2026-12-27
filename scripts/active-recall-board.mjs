// "Active Recall: Study Less, Remember More" (tutorial video D, agency showcase): the board, planned by hand on
// 2026-12-18 from showcases/videos/active-recall/script-v2.md (approved by the creator the same day). The look is not
// chosen yet (decision 6 in showcases/videos/PLAN.md): the board carries the narration, the voice-over (VoxCPM2), word
// alignment and subtitles first.
//     node scripts/active-recall-board.mjs [--dry]
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'active-recall';
// Decision 5: a designed "clear teacher" voice, cast by showcases/videos/active-recall/cast-voice.py.
// teacher-f-21 (e2c41c29) spoke the board at a median 4.88 syllables a second, too fast; f-slow-99 auditioned at 3.98.
const VOICE = process.env.AR_VOICE ?? 'd5c66dcd'; // teacher-f-slow-99, cast 2026-12-18
const CHAPTERS = [
  ['hook', 'Hook', '#141413'], ['why', 'Why it works', '#2C6BED'], ['proof', 'The proof', '#1E8E3E'],
  ['example', 'A real topic', '#C93B3B'], ['turn', 'Your turn', '#2C4BFF'],
];
const DESK = ['The desk, from above', 'Top-down', 'Slow drift', 'Continues'];
const DRAWERS = ['The wall of drawers in the dark', 'Front-on', 'Slow push', 'Dissolve from the desk'];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, camera: DESK, onScreen: [], assumes: [], establishes: [], keep: [], ...o }); }

// Hook
S('fourteen-vs-three', 'Fourteen readings against three', 'The paradox', 'hook', {
  hero: true,
  say: ["Students who read a text 14 times remembered less a week later than students who read it 3 times, and the ones who read it 14 times were more sure they'd remember it."],
  see: [
    [0, 'Two lanes, each a printed page "Sea otters"; tally counters run to 14 and 3, each tagged avg.', '14'],
    [0, 'A desk calendar flips seven days; the top pile of idea slips blows thin, the bottom one mostly stays.', 'week'],
    [0, 'Two dials labelled Confidence; the top needle sits higher (held 3 s).', 'sure'],
  ],
  onScreen: ['Sea otters', '14', '3', 'avg', 'Confidence'],
  purpose: 'The paradox: more reading, less remembered, more confidence.',
  establishes: ['The two lanes', 'The idea slips', 'The Confidence dials'],
  link: 'The three-times group did something else.',
});
S('what-they-did', 'What the other group did', 'Active recall', 'hook', {
  say: [
    'The three-times group read only in their first session, then spent the other three writing down everything they remembered, with the text out of sight.',
    "That's active recall. In the next five minutes you'll see why it works and the proof, walk through a real example, and try it yourself on this very video.",
  ],
  see: [
    [0, 'In the bottom lane the page flips face down; three blank sheets fill with pencil writing, the pencil moving by itself.', 'writing'],
    [1, 'The title stamps onto the desk: Active Recall: Study Less, Remember More (holds 3.5 s).', 'recall'],
    [1, 'Four objects slide in as their parts are named (a thread, a tray, a notebook, a pencil on a blank sheet) and rise into the lesson map, each with an empty tick box.', 'why'],
  ],
  onScreen: ['Active Recall: Study Less, Remember More', 'the lesson map (icons only)'],
  purpose: 'Name it after showing it, then the promise and the title, all by 0:30.',
  establishes: ['The lesson map: thread, tray, notebook, pencil on a blank sheet'],
  link: 'Why re-reading feels so good.',
  keep: ['The lesson map stays pinned top centre to the end'],
});

// Why it works
S('re-reading-feels', 'Why re-reading feels so good', 'Recognition', 'why', {
  say: [
    'Re-reading feels like learning because every pass goes smoother than the last, the words look familiar, and soon most of the page is yellow.',
    "But that feeling is only recognition, and of course an answer looks right when it's sitting in front of you.",
  ],
  see: [
    [0, 'The Confidence dial from the opening creeps up with each pass.', 'smoother'],
    [0, 'A highlighter sweeps a page of notes line after line until most of it is yellow.', 'yellow'],
    [1, 'The yellow page glows; the dial sits high.', 'recognition'],
  ],
  onScreen: ['Confidence'],
  purpose: 'Why re-reading fools you: recognition feels like knowing.',
  assumes: ['The Confidence dials'],
  link: 'A test does not show the answer.',
});
S('what-a-test-asks', 'What a test asks for', 'The way back', 'why', {
  camera: DRAWERS,
  say: ["A test doesn't put the answer in front of you, though. It gives you a question and an empty line, so what you need is a way back to the answer from memory, and re-reading never practises that."],
  see: [
    [0, 'The highlighted page slides away; a test sheet lands: "How do sea otters keep warm?" and an empty line.', 'question'],
    [0, 'Dissolve into the wall of drawers in the dark; the same question card on the left.', 'memory'],
    [0, 'No thread: a small light searches the drawers and stops on wrong ones.', 'never'],
  ],
  onScreen: ['How do sea otters keep warm?'],
  purpose: 'What a test asks for: a way back to the answer.',
  establishes: ['The drawers', 'The question card'],
  link: 'Recall builds the way back.',
});
S('pulling-builds', 'Pulling builds the way back', 'The thread', 'why', {
  camera: DRAWERS,
  say: [
    'Recall does, because every time you pull something out of memory, the way back to it gets a little stronger and easier to find next time.',
    "So the struggle to remember isn't a sign that it's failing, it's the very part that's doing the work.",
  ],
  see: [
    [0, 'A thread runs from the card into the wall, strains and trembles; the drawer slides out: "the densest fur of any animal".', 'pull'],
    [0, 'The drawer closes; on the second pull the thread is a cord and the drawer comes faster, on the third a rope and it comes at once.', 'stronger'],
    [1, 'The lesson map ticks its first box.', 'work'],
  ],
  onScreen: ['the densest fur of any animal'],
  purpose: 'The mechanism: each pull strengthens the way back.',
  establishes: ['The thread: thread, cord, rope'],
  link: 'The study from the start.',
});

// The proof
S('the-study', 'The study', 'Roediger and Karpicke', 'proof', {
  say: [
    'The study from the start was run by Henry Roediger and Jeffrey Karpicke, with a short passage about sea otters.',
    'One group spent four five-minute sessions reading it, while the other read it in the first session and then spent three ten-minute sessions writing from memory, without checking.',
  ],
  see: [
    [0, 'The paper\'s first page, redrawn in code: Psychological Science, 2006, "Test-Enhanced Learning", Roediger and Karpicke, with a text-free otter photo card clipped on; a highlighter marks Experiment 2.', 'Roediger'],
    [1, 'Two rows of sheets: four printed pages stamped 5 min; one printed page stamped 5 min, then three blank sheets stamped 10 min that fill with handwriting.', 'sessions'],
    [1, 'A fine thread drops from the bottom edge of each recall sheet and hangs there.', 'memory'],
  ],
  onScreen: ['Psychological Science', '2006', 'Test-Enhanced Learning', 'Roediger', 'Karpicke', 'Experiment 2', '5 min', '10 min'],
  purpose: 'The real study, with its unequal session times said up front.',
  establishes: ['The two rows of sheets', 'Threads on the recall sheets'],
  link: 'Five minutes later.',
});
S('five-minutes-later', 'Five minutes later', '83 against 71', 'proof', {
  say: ['Tested five minutes after the last session, the readers came out ahead, with 83 percent of the ideas to 71, so re-reading does work, if the test is five minutes away.'],
  see: [
    [0, '"5 min later"; trays of 30 idea slips labelled Re-read and Recall; 25 and 21 slips light up. The recall sheets\' threads tie down the Recall tray\'s slips; the Re-read slips lie loose.', 'Tested'],
    [0, '83% and 71%.', '83'],
  ],
  onScreen: ['5 min later', 'Re-read', 'Recall', '83%', '71%'],
  purpose: 'The readers win at first.',
  establishes: ['The two trays of 30 slips, tied and loose'],
  link: 'A week later, though.',
});
S('a-week-later', 'A week later', '40 against 61', 'proof', {
  say: [
    "A week later, though, the readers were down to 40 percent, because they'd forgotten half of what they knew.",
    'The recall group still had 61, and had lost only about a seventh.',
  ],
  see: [
    [0, 'The trays slide right along the desk as the calendar flips seven days and a wind crosses, leaving chalk marks at the 5-minute counts. The loose slips blow out, 25 → 12: 40%.', 'week'],
    [1, 'The tied slips hold; only three on the thinnest threads go, 21 → 18: 61%, under "1 week later".', '61'],
    [1, 'A line joins each chalk mark to its new count, and the two lines cross.', 'seventh'],
  ],
  onScreen: ['1 week later', '40%', '61%'],
  purpose: 'The reversal, and the thread visibly holding.',
  assumes: ['The two trays'],
  link: 'So the recall group read less and kept more.',
});
S('less-reading', 'Less reading, more kept', '3 readings, not 14', 'proof', {
  say: ["So the recall group read the text 3 times to the readers' 14 and kept one and a half times as much, and yet it was the readers who'd rated themselves more likely to remember it."],
  see: [
    [0, 'The tally counters come back beside the trays: 14.2 and 3.4, on average.', 'read'],
    [0, 'The Confidence dials, marked 1 to 7, settle at 4.8 for Re-read and 4.0 for Recall.', 'rated'],
  ],
  onScreen: ['14.2', '3.4', 'avg', '4.8', '4.0'],
  purpose: 'Study less: a quarter of the reading, half as much again kept; the confidence trap.',
  assumes: ['The tally counters', 'The Confidence dials'],
  link: 'Was it just the extra time?',
});
S('same-time', 'Same time, same result', 'Equal time', 'proof', {
  say: [
    "The recall sessions did run longer, ten minutes against five, so was it just the extra time? It wasn't, because the same paper's first experiment gave everyone seven minutes to read the passage and then another seven, either re-reading it or writing it from memory.",
    'A week later, recall kept 56 percent and re-reading 42.',
    { pause: 'the trays hold, the loose slips rustling', seconds: 2.5 },
  ],
  see: [
    [0, 'The 5 min and 10 min stamps pulse once; the rows clear.', 'longer'],
    [0, 'Two new rows, each a printed page with a 7 min sand timer; then a second printed page on top and a blank recall sheet below, each with the same 7 min timer, side by side.', 'seven'],
    [1, 'The calendar flips seven days; trays: Recall 56% (17 tied slips) and Re-read 42% (13 loose), held at least 8 s.', '56'],
  ],
  onScreen: ['7 min', '1 week later', 'Recall 56%', 'Re-read 42%'],
  purpose: 'Answer the doubt: equal time, recall still wins.',
  link: 'The field agrees.',
});
S('rated-by-the-field', 'Rated by the field', 'The 2013 review', 'proof', {
  say: ['And when a 2013 review by Dunlosky and colleagues rated ten popular study methods, practice testing and spaced practice came out on top, while re-reading and highlighting landed near the bottom.'],
  see: [
    [0, 'A tag: Dunlosky et al., 2013. Ten technique cards drop onto a ladder with rungs High, Moderate and Low.', 'rated'],
    [0, 'Practice testing and spaced practice land on High.', 'top'],
    [0, 'Re-reading and highlighting land on Low; the other six are muted. The lesson map ticks its second box.', 'bottom'],
  ],
  onScreen: ['Dunlosky et al., 2013', 'High', 'Moderate', 'Low', 'Practice testing', 'Spaced practice', 'Re-reading', 'Highlighting'],
  purpose: 'The wider evidence, and spaced practice set up for step 3.',
  link: 'Now a real topic.',
});

// A real topic
S('close-the-book', 'Close the book', 'The heart', 'example', {
  say: [
    'So here are the three steps on a real topic, like how blood moves through the heart.',
    "You've read the chapter once, and now you close the book.",
  ],
  see: [
    [0, 'A textbook spread with a clear heart diagram: four chambers, arrows, labels in code.', 'heart'],
    [1, 'The highlighter rolls up to the page, stops at its edge and rolls away.', 'read'],
    [1, 'The book closes by itself.', 'close'],
  ],
  onScreen: ['the heart diagram\'s labels'],
  purpose: 'The example topic, and the highlighter refused without words.',
  establishes: ['The textbook'],
  link: 'The first step is a blank page.',
});
S('blank-page', 'The blank page', 'Step 1', 'example', {
  say: [
    'The first step is a blank page, where you give yourself three minutes to draw and write everything you can remember without peeking.',
    "Then you open the book and check it in a different colour, and whatever you add in red is exactly what you didn't know yet.",
  ],
  see: [
    [0, 'Step stamp 1 · Blank page and a three-minute timer. A pencil draws the four chambers and the path, with two short lines of notes; it swaps the right atrium and right ventricle labels and leaves out the lungs.', 'blank'],
    [1, 'The book opens beside it; a red pen adds "lungs" in the gap and circles the swapped pair: two red marks.', 'red'],
  ],
  onScreen: ['1 · Blank page', '3:00', 'lungs'],
  purpose: 'Step 1: recall on a blank page, then check in red.',
  establishes: ['Two red marks'],
  link: 'Each red mark becomes a question.',
});
S('gaps-become-questions', 'Gaps become questions', 'Step 2', 'example', {
  say: [
    'The second step turns each red mark into a question on your notes, with the answer folded under, so next time you have to pull it from memory instead of reading it again.',
    'Where does the blood go after the right ventricle? To the lungs.',
  ],
  see: [
    [0, 'Step stamp 2 · Q&A notes. The two red marks lift off and become two questions down the left half of a notes page; the answers fold under.', 'question'],
    [1, 'The flap lifts to show "lungs".', 'lungs'],
  ],
  onScreen: ['2 · Q&A notes', 'Where does the blood go after the right ventricle?', 'lungs'],
  purpose: 'Step 2: the gaps become questions with hidden answers.',
  assumes: ['Two red marks'], establishes: ['The folded question notes'],
  link: 'Come back to them.',
});
S('come-back', 'Come back to them', 'Step 3', 'example', {
  say: [
    'And the third step is to come back to those questions tomorrow, again in three days and again in a week, and each time you miss fewer and it takes less effort.',
    "If you'd rather not keep the dates yourself, a flashcard app like Anki will keep them for you.",
  ],
  see: [
    [0, 'Step stamp 3 · Spaced return. The same folded notes in three passes, dated +1 day, +3 days, +1 week; the misses go 2 → 1 → 0, and the thread in the corner thickens.', 'tomorrow'],
    [1, 'One question becomes an Anki review card, drawn as it looks: the question (3 s), then the answer with Again / Hard / Good / Easy and their next dates (3 s).', 'Anki'],
    [1, 'The lesson map ticks its third box.', 'them'],
  ],
  onScreen: ['3 · Spaced return', '+1 day', '+3 days', '+1 week', 'Anki: Again / Hard / Good / Easy'],
  purpose: 'Step 3: spaced returns, and a real tool that keeps the dates.',
  assumes: ['The folded question notes'],
  link: 'Your turn.',
});

// Your turn
S('your-turn', 'On this video', 'The exercise', 'turn', {
  say: [
    "Now it's your turn, and the topic is this video.",
    "Pause it here with a blank page and give yourself two minutes to write down what you remember, starting with why re-reading fools you, then the study's two groups and their numbers, and last the three steps you'd use on your own notes.",
    { pause: 'the countdown ring counts 5 to 1', seconds: 6 },
  ],
  see: [
    [0, 'The desk clears to one blank sheet and a pencil, with a two-minute timer.', 'video'],
    [1, 'Three numbered lines etch down the margin as each part is named, marked with a lesson-map icon: 1 a thread, 2 a tray, 3 a notebook.', 'starting'],
    [2, 'Each line writes its prompt (Why does re-reading feel like learning? · What did each group keep after a week? · What are the three steps?), then the countdown ring "Pause here · answers in 5…" drains with a soft tick each second.'],
  ],
  onScreen: ['2:00', 'Why does re-reading feel like learning?', 'What did each group keep after a week?', 'What are the three steps?', 'Pause here · answers in 5…'],
  purpose: 'The exercise: recall this lesson (decision 4, the one wait in the video).',
  link: 'Check it.',
});
S('check-it', 'Check it', 'The answer page', 'turn', {
  say: [
    'Now check your sheet against this page. Writing it from memory has already done the work, and the check just shows you which gaps to turn into questions.',
    { pause: 'the answer page holds while the red pen works down it', seconds: 3 },
  ],
  see: [
    [0, 'The answer page builds on the same three lines: the highlighter beside the thread, "Recognition, not recall"; the trays, Re-read 83% → 40% and Recall 71% → 61%; the three step icons, Blank page · Q&A notes · Spaced return.', 'check'],
    [0, 'A red pen works down the page, ticking lines 1 and 3 and circling a sample gap on line 2.', 'gaps'],
  ],
  onScreen: ['Recognition, not recall', 'Re-read 83% → 40%', 'Recall 71% → 61%', 'Blank page · Q&A notes · Spaced return'],
  purpose: 'The check, as the method itself prescribes.',
  link: 'Tonight.',
});
S('tonight', 'Tonight', 'Do it tonight', 'turn', {
  hero: true,
  say: [
    'Tonight, take one page of your own notes, turn it face down and write what you remember.',
    "Then check it and turn the gaps into questions for tomorrow, and that's how you study less and remember more.",
    { pause: 'the title card holds', seconds: 3 },
  ],
  see: [
    [0, 'A page of notes flips face down beside a blank sheet; the blank sheet fills.', 'face'],
    [1, 'A red pen marks two gaps; they become two questions on a folded notes page; a calendar circles "tomorrow".', 'tomorrow'],
    [2, 'The lesson map ticks its fourth box; the title card comes up after the last word.'],
  ],
  onScreen: ['tomorrow', 'Active Recall: Study Less, Remember More'],
  purpose: 'Transfer: the loop on the learner\'s own notes tonight.',
  link: '',
});

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 160 });
const doc = {
  version: 1, id: ID,
  title: 'Active Recall: Study Less, Remember More',
  kicker: 'Tutorial video D (agency showcase): a five-minute lesson for a learning platform',
  lede: 'Students who read a text 14 times remembered less a week later than students who read it 3 times. Why re-reading fools you, the 2006 study that shows it, three steps on a real topic (the heart), and the lesson recalled by the viewer.',
  source: 'Planned by hand on 2026-12-18 from showcases/videos/active-recall/script-v2.md (approved by the creator).',
  duration,
  legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: VOICE, speed: 1, numbers: true, source: 'narration', script: '' },
};

await importBoard(doc, CHAPTERS, words);
