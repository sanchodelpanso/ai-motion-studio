// "Schedule a Month of Content in 30 Minutes" (tutorial video A, agency showcase): the board, planned by hand on
// 2026-12-17 from showcases/videos/month-of-content/script-v4.md. The picture is NOT drawn on this board: it is the
// HTML/CSS stage in showcases/videos/month-of-content/stage/ (recorded by record.ts). The board carries the narration,
// the voice-over (VoxCPM2), word alignment and subtitles, and later the recording as a clip for in-app comments.
//     node scripts/month-of-content-board.mjs [--dry]
// Also writes stage/narration.json (scene ids, part ids, text), which stage/make-timeline.mjs turns into word times.
import { writeFileSync } from 'node:fs';
import { buildScenes, importBoard } from './hand-board.mjs';

const ID = 'month-of-content';
// Decision 5 (open): a designed "friendly coach" voice, cast by showcases/videos/month-of-content/cast-voice.py.
const VOICE = process.env.MOC_VOICE ?? 'c0ac7e07'; // coach-m-7, cast 2026-12-17 for the pilot
const CHAPTERS = [
  ['open', 'The problem and the result', '#141413'], ['ideas', '1 · Ideas', '#2C6BED'], ['calendar', '2 · Calendar', '#1E8E3E'],
  ['writing', '3 · Writing', '#C93B3B'], ['scheduling', '4 · Scheduling', '#2C4BFF'], ['reuse', 'Next month', '#68665F'],
];
const CAM = ['The HTML stage', 'Front-on', 'Camera on the stage', 'Continues'];
const scenes = [];
function S(id, title, short, chapter, o) { scenes.push({ id, title, short, chapter, camera: CAM, onScreen: [], assumes: [], establishes: [], keep: [], ...o }); }

// v4 (2026-12-17): the aim agreed with the creator. A module from a consultant's course for entrepreneurs; the student
// is a small business owner. The example is Okafor & Lind, an eight-person accounting firm (made up), planning February
// 2027 on LinkedIn and Facebook in four plain steps: ideas, calendar, writing, scheduling.
S('an-hour', 'An hour, then nothing', 'The problem', 'open', {
  hero: true,
  camera: ['The owner\'s desk as UI: a stopwatch, Chrome, the LinkedIn box, a calendar', 'Front-on', 'Slow push', 'Opens the video'],
  say: ['If you run a small business, social media gets whatever time is left. You spend an hour on one post, and then nothing goes out for weeks.'],
  see: [
    [0, 'A stopwatch races to 1h 05m beside one post with 3 likes.', 'hour'],
    [0, 'Chrome tabs pile up; the LinkedIn box types a line and deletes it.', 'post'],
    [0, 'January\'s empty weeks are stamped 0.', 'weeks'],
  ],
  onScreen: ['1h 05m', '3 likes', 'January'],
  purpose: 'The student\'s problem, felt: an hour for one post, then gaps.',
  establishes: ['The cost of posting one at a time'],
  link: "Here's the other way.",
});
S('a-month', 'A whole month in 30 minutes', 'The result', 'open', {
  camera: ['Buffer\'s February calendar', 'Front-on', 'Push in', 'The desk clears'],
  say: ["Here's the other way. In one sitting, you plan a whole month of posts, all 24 of them, and you schedule them, in under 30 minutes."],
  see: [
    [0, 'Buffer\'s February calendar fills: LinkedIn and Facebook posts snap onto every Tuesday, Wednesday and Thursday.', 'month'],
    [0, 'A counter climbs to 24.', '24'],
    [0, 'The title "Schedule a Month of Content in 30 Minutes" holds above it.', '30'],
  ],
  onScreen: ['Schedule a Month of Content in 30 Minutes', 'February 2027', '24'],
  purpose: 'The finished result first, with the title.',
  establishes: ['Buffer\'s February calendar, full'],
  link: 'We\'ll follow a small accounting firm.',
});
S('the-steps', 'The firm and the four steps', 'Four steps', 'open', {
  camera: ['The firm\'s LinkedIn page, then the step tracker', 'Front-on', 'Pull back', 'From the calendar'],
  say: ["We'll follow a small accounting firm as it plans its February, and it takes 4 steps: finding ideas, putting them on a calendar, writing the posts and scheduling them."],
  see: [
    [0, 'Okafor & Lind\'s LinkedIn page header: logo, "Accounting for small businesses", 8 employees.', 'firm'],
    [0, 'The four steps appear as a tracker, each block sized by its minutes: Ideas 8, Calendar 3, Writing 12, Scheduling 5.', 'steps'],
    [0, 'A 30:00 timer at 0:00.', 'scheduling'],
  ],
  onScreen: ['Okafor & Lind', 'Ideas 8', 'Calendar 3', 'Writing 12', 'Scheduling 5', '30:00'],
  purpose: 'The example and the map of the lesson.',
  establishes: ['Okafor & Lind', 'The step tracker and the timer'],
  link: 'Start with the ideas.',
  keep: ['The tracker and timer stay to the end'],
});
S('ideas', 'Your clients already wrote them', 'Ideas', 'ideas', {
  camera: ['Gmail\'s sent folder', 'Front-on', 'Dive into step 1', 'From the tracker'],
  say: ["Start with the ideas, and don't try to invent them. Open your sent emails and look for the questions clients asked you this month, because every answer you wrote back is already a post."],
  see: [
    [0, 'Gmail\'s sent folder: four client questions light up in the list.', 'questions'],
    [0, 'The four questions lift out and land as tip cards.', 'post'],
  ],
  onScreen: ['Can I deduct my home office?', 'Do my contractors need a 1099?', 'When is my first quarterly payment due?', 'Should I become an S-corp?'],
  purpose: 'Where ideas come from: real client questions.',
  establishes: ['Four tip cards'],
  link: 'Then add two other kinds.',
});
S('twelve', 'Twelve ideas', 'Twelve ideas', 'ideas', {
  camera: ['Three columns of cards', 'Front-on', 'Holds', 'Continues'],
  say: [
    'Then add 2 other kinds of post: a client story, like the café owner who had missed 9,000 dollars in deductions, and a reminder that a deadline is coming up.',
    'Take 4 of each, and you have 12 ideas.',
  ],
  see: [
    [0, 'A green story column fills; the $9,000 café card lands on its word.', 'story'],
    [0, 'An amber reminder column fills: 15 Mar, 15 Apr.', 'reminder'],
    [1, 'A counter reads 12; the timer reads 8:00.', '12'],
  ],
  onScreen: ['Tips', 'Stories', 'Reminders', '$9,000', '12', '8:00'],
  purpose: 'Three kinds of post, twelve ideas.',
  establishes: ['The twelve idea cards in three colours'],
  link: 'Next comes the calendar.',
});
S('calendar', 'One kind per day', 'Calendar', 'calendar', {
  camera: ['A Google Sheets calendar', 'Front-on', 'Push in', 'The cards fly'],
  say: ['Next comes the calendar, where each kind gets its own day: tips go out on Tuesdays, stories on Wednesdays and reminders on Thursdays.', 'That puts 12 ideas on 12 days, and February is planned.'],
  see: [
    [0, 'Blue tip cards land on every Tuesday.', 'Tuesdays'],
    [0, 'Green story cards land on every Wednesday.', 'Wednesdays'],
    [0, 'Amber reminder cards land on every Thursday.', 'Thursdays'],
    [1, 'The timer reads 11:00.', 'planned'],
  ],
  onScreen: ['February 2027', 'Tue · Wed · Thu', '11:00'],
  purpose: 'A rhythm makes the calendar decision trivial.',
  assumes: ['The twelve idea cards'], establishes: ['February planned'],
  link: 'Then comes the writing.',
});
S('writing', 'Twenty-four drafts', 'Writing', 'writing', {
  camera: ['ChatGPT', 'Front-on', 'Push in', 'From the calendar'],
  say: ['Then comes the writing, and ChatGPT does the first draft: paste in all 12 ideas with one saved prompt that asks for each idea twice, once as a LinkedIn post and once as a shorter Facebook post, and you get 24 drafts back in about a minute.'],
  see: [
    [0, 'The saved prompt and the twelve ideas are pasted into ChatGPT.', 'prompt'],
    [0, 'Each idea comes back as a LinkedIn post and a Facebook post.', 'twice'],
    [0, '24 drafts stack up.', '24'],
  ],
  onScreen: ['ChatGPT', '24 drafts'],
  purpose: 'The drafting is the fast part.',
  assumes: ['The twelve ideas'], establishes: ['24 drafts'],
  link: 'Each draft still needs you.',
});
S('fixes', 'Three fixes', 'Three fixes', 'writing', {
  hero: true,
  camera: ['One LinkedIn draft, full frame', 'Front-on', 'Push in', 'From the stack'],
  say: ['Each draft still needs you, but only for about 30 seconds: cut the hype it opens with, swap the vague claim for your real number, and add one detail that only you would know.'],
  see: [
    [0, '"🚀 Tax season is here!" is struck through and shoved off the card.', 'hype'],
    [0, '"helped a local business save big…" is struck; "Last month we found $9,000 in missed deductions for a café owner." writes in.', 'number'],
    [0, '"Most of it was one espresso machine, bought last spring." writes in.', 'know'],
    [0, 'The other drafts run through the same fixes; the timer reads 23:00.', 'know'],
  ],
  onScreen: ['$9,000', 'espresso machine', '23:00'],
  purpose: 'Why AI drafts sound fake, and the three fixes that make them yours.',
  assumes: ['The $9,000 story card'], establishes: [],
  link: 'The last step is scheduling.',
});
S('scheduling', 'Buffer fills the month', 'Scheduling', 'scheduling', {
  camera: ['Buffer', 'Front-on', 'Push in, then out to the month', 'From the draft'],
  say: ['The last step is scheduling, and in Buffer you set your posting times only once: Tuesday, Wednesday and Thursday at 9.', 'After that, you add each post to the queue in calendar order, and Buffer drops it into the next free slot.'],
  see: [
    [0, 'Buffer\'s posting schedule: Tue, Wed, Thu ticked at 9:00.', 'once'],
    [1, 'The composer with LinkedIn and Facebook selected; Add to Queue.', 'queue'],
    [1, 'Posts fly into February one slot after another; the counter reaches 24; the timer stops at 28:00.', 'slot'],
  ],
  onScreen: ['Posting schedule', '9:00 AM', 'Add to Queue', '24', '28:00'],
  purpose: 'The automatic part: set once, then the queue places every post.',
  assumes: ['24 drafts', 'February planned'], establishes: ['28:00'],
  link: "That's 28 minutes.",
});
S('next-month', 'Only the ideas are new', 'Next month', 'reuse', {
  hero: true,
  camera: ['The whole month, then the template', 'Front-on', 'Pull back', 'From Buffer'],
  say: ["That's 28 minutes, and February is done, with 24 posts that go out on their own.", 'Next month, the days, the prompt and the posting times are already set, so all you bring is new questions.', { pause: 'the template holds', seconds: 1.6 }],
  see: [
    [0, 'Buffer\'s February, full.', 'done'],
    [1, 'Calendar, Writing and Scheduling lock on the tracker; Ideas empties to four blank question cards.', 'set'],
    [1, 'The calendar folds into a one-page template: the course\'s download.', 'questions'],
  ],
  onScreen: ['28:00', '24 posts', 'Template'],
  purpose: 'The repeatable system, and the hand-off to a worksheet.',
  assumes: ['Everything'], establishes: [],
  link: '',
});

const { scenes: built, words, duration } = buildScenes(scenes, { wpm: 160 });
const doc = {
  version: 1, id: ID,
  title: 'Schedule a Month of Content in 30 Minutes',
  kicker: 'Tutorial video A (agency showcase): a module for a consultant\'s course on scaling a business',
  lede: 'A small accounting firm plans and schedules February in under 30 minutes: 12 ideas from client questions, stories and reminders, one kind per day on a calendar, 24 drafts from one ChatGPT prompt with three fixes each, and Buffer\'s queue.',
  source: 'Planned by hand on 2026-12-17 from showcases/videos/month-of-content/script-v4.md (the aim agreed with the creator).',
  duration,
  legend: [],
  categories: Object.fromEntries(CHAPTERS.map(([id, label, color]) => [id, { label, color }])),
  chapters: CHAPTERS.map(([id, name]) => ({ id, name, title: name })),
  scenes: built,
  voice: { engine: 'voicestudio', model: 'voxcpm2', voice: VOICE, speed: 1, numbers: true, source: 'narration', script: '' },
  // the whole video is drawn as an HTML stage; the app's frame plays it for these scenes
  stage: {
    scenes: built.map(s => s.id),
    // v4, all ten scenes. The earlier takes (rework, claude, gemini) were drawn to v2's voice and scenes; their folders stay.
    takes: [
      { id: 'v4', label: 'v4', src: '/showcases/videos/month-of-content/stage-v4/index.html' },
    ],
  },
};

writeFileSync(new URL('../showcases/videos/month-of-content/stage-v4/narration.json', import.meta.url),
  JSON.stringify({ board: ID, scenes: built.map(s => ({ id: s.id, title: s.title, parts: s.narration.filter(p => p.say).map(p => ({ id: p.id, say: p.say })) })) }, null, 1) + '\n');
await importBoard(doc, CHAPTERS, words);
