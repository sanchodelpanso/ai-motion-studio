// The photography lesson's board, made once from the spike (showcases/spike): its three steps (the f-stop scale, set
// f/4, the summary) as a lesson board (showcases/PLAN.md), so the Lesson workspace opens on a lesson that plays. The
// ten-step lesson is built on this board from here on, in the app, never by running this again over it.
//   node --import tsx showcases/photography/make-board.ts
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LessonFile } from '../../src/lesson/build.ts';
import type { MotionDoc, Sequence } from '../../src/mg/types.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { projectDir, writeMotion } from '../../tools/motion/store.ts';
import { storyboardPath, updateStoryboard } from '../../tools/storyboard-store.ts';

const ID = 'demystifying-aperture', TAKE = 'scale@lesson';
const SPIKE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'spike');
if (existsSync(storyboardPath(ID)) || existsSync(projectDir(ID))) throw new Error(`${ID} is made already: change it in the app.`);

const spikeScene = JSON.parse(await readFile(path.join(SPIKE, 'scenes/lens.json'), 'utf8')) as { seq: Sequence; defs: Record<string, { type: string } & Record<string, unknown>> };
const spikeLesson = JSON.parse(await readFile(path.join(SPIKE, 'lessons/aperture.json'), 'utf8'));
const scene = (id: string, title: string, start: number, end: number, move: string, why: string) => ({
  id, title, short: title, start, end, category: 'step', chapter: 'lesson',
  camera: { shot: 'The lens on the studio floor', angle: 'Low, from the lens\'s front quarter', move, transition: 'Travels on from the step before' },
  narration: [{ id: 'p1', pause: why }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
});

const doc = {
  version: 1, id: ID, title: 'Demystifying Aperture', kind: 'lesson', kicker: 'Interactive lesson · photography',
  lede: 'The e-learning showcase: aperture learnt by turning a real lens (showcases/photography/lesson-blueprint.md).',
  duration: 4, legend: [], categories: { step: { label: 'Step', color: '#3B9AA9' } },
  chapters: [{ id: 'lesson', name: 'Lesson', title: 'Demystifying Aperture' }],
  scenes: [
    scene('scale', 'The f-stop scale', 0, 1.6, 'Opens wide and high, comes round to the lens\'s front', 'The learner drags the scale and watches the blades.'),
    scene('dial', 'Set the f-stop', 1.6, 2.8, 'Moves in, the lens right of centre for the reading panel', 'The learner sets f/4.'),
    scene('done', 'Summary', 2.8, 4, 'Steps back for the summary', 'The learner reads what they can do now.'),
  ],
} as unknown as StoryboardDoc;
await updateStoryboard(ID, () => doc);

const { type: _type, ...lens } = spikeScene.defs.lens;
const motion = {
  version: 1, look: { library: 'optical-daylight', version: 'v1', dim: '3d' },
  components: { lens: { ...lens, code: { file: 'parts/lens/lens.js' }, made: { by: 'hand', at: Date.now() } } },
  sequences: { [TAKE]: { ...spikeScene.seq, scene: 'scale', span: ['scale', 'dial', 'done'] } },
  play: { scale: TAKE, dial: TAKE, done: TAKE },
} as unknown as MotionDoc;
await mkdir(path.join(projectDir(ID), 'parts', 'lens'), { recursive: true });
await writeFile(path.join(projectDir(ID), 'parts', 'lens', 'lens.js'), await readFile(path.join(SPIKE, 'parts/lens.js'), 'utf8'));
await writeMotion(ID, motion);

// what the learner does: the spike's lesson without what the board now says (titles, rest times, the stage)
const lesson: LessonFile = {
  take: TAKE, knobs: spikeLesson.knobs, pins: spikeLesson.pins,
  steps: spikeLesson.steps.map(({ at: _at, title: _title, ...s }: Record<string, unknown>) => s) as LessonFile['steps'],
};
await writeFile(path.join(projectDir(ID), 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`made ${ID}: storyboards/${ID}.json and storyboards/motion/${ID}/`);
