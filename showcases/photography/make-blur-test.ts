// The blur test (decision 5): a small lesson board, aperture-blur-test, whose two steps put the same aperture scale on
// the two ways a lesson photo can be blurred, to judge in the Lesson workspace: the toy town in 3D with the look's live
// depth of field, and a generated photo of a toy town blurred per pixel by its depth map (photoprint.js). Made once.
//   node --import tsx showcases/photography/make-blur-test.ts   (after the photo and depth map are in its asset folder)
import { existsSync } from 'node:fs';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { LessonFile } from '../../src/lesson/build.ts';
import type { MotionDoc, Sequence } from '../../src/mg/types.ts';
import type { StoryboardDoc } from '../../src/storyboard/types.ts';
import { projectDir, readMotion, writeMotion } from '../../tools/motion/store.ts';
import { storyboardPath, updateStoryboard } from '../../tools/storyboard-store.ts';

const ID = 'aperture-blur-test', FROM = 'demystifying-aperture', TAKE = 'live@test';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..', '..');
const ASSETS = path.join(ROOT, 'scenes', 'assets', ID);
if (existsSync(storyboardPath(ID)) || existsSync(projectDir(ID))) throw new Error(`${ID} is made already.`);
for (const f of ['toytown.png', 'toytown-depth.png']) if (!existsSync(path.join(ASSETS, f))) throw new Error(`${path.join(ASSETS, f)} is missing.`);

const scene = (id: string, title: string, start: number, end: number) => ({
  id, title, short: title, start, end, category: 'step', chapter: 'lesson',
  camera: { shot: '', angle: '', move: '', transition: '' }, narration: [{ id: 'p1', pause: 'The creator turns the aperture.' }], visuals: [], motion: [], onScreen: [], composition: '', thumb: 1,
});
await updateStoryboard(ID, () => ({
  version: 1, id: ID, title: 'Aperture blur test', kind: 'lesson', kicker: 'Interactive lesson · test',
  lede: 'Decision 5 of the photography lesson: live 3D blur or a photo blurred by its depth map. Turn the aperture on each and compare.',
  duration: 2.4, legend: [], categories: { step: { label: 'Step', color: '#3B9AA9' } },
  chapters: [{ id: 'lesson', name: 'Lesson', title: 'Aperture blur test' }],
  scenes: [scene('live', 'Live 3D blur', 0, 1.2), scene('photo', 'Photo and depth map', 1.2, 2.4)],
}) as unknown as StoryboardDoc);

// the parts: the town and the optics as the lesson has them, and the photo print
const from = await readMotion(FROM) as MotionDoc;
for (const t of ['toytown', 'lensfx']) {
  await mkdir(path.join(projectDir(ID), 'parts', t), { recursive: true });
  await copyFile(path.join(projectDir(FROM), 'parts', t, `${t}.js`), path.join(projectDir(ID), 'parts', t, `${t}.js`));
}
await mkdir(path.join(projectDir(ID), 'parts', 'photoprint'), { recursive: true });
await copyFile(path.join(HERE, 'photoprint.js'), path.join(projectDir(ID), 'parts', 'photoprint', 'photoprint.js'));
// where the lesson's shallow-focus step looks from, and its focus: the last key of its camera's and its focus's clips
const lessonTake = from.sequences['scale@lesson'] as Sequence, lastKey = (id: string) => { const k = (lessonTake.clips.find(c => c.id === id) as unknown as { keys: [number, unknown][] }).keys; return k[k.length - 1][1]; };
const at0 = { x: 0, y: 0, z: 0 }, PRINT = { x: 0, y: 3000, z: -3000 };
// the print fills the picture's width: the camera straight in front of it, as far as a 30° lens needs for its 492 mm
// height, aimed 172 mm below its middle so the car (low in the photo) sits above the dock; the sky's top is cut instead
const printOrbit = [PRINT.x, PRINT.y - 172, PRINT.z, 0, 0, Math.round(246 / Math.tan(15 * Math.PI / 180) * 10) / 10, 30];
const ease = (id: string, target: string, channel: string, value: unknown, start: number, length: number) =>
  ({ id, target, verb: 'keys', channel, keys: [[0, null], [1, value, 'eio']], start: { at: start }, length, by: 'hand' });
const motion = {
  version: 1, look: { library: 'optical-daylight', version: 'v1', dim: '3d' },
  components: {
    toytown: from.components.toytown, lensfx: from.components.lensfx,
    photoprint: {
      about: 'A photo on a plane, blurred per pixel by its depth map as a lens at the aperture would blur it (assets photo and depth).', size: [912, 492], params: {},
      channels: { aperture: { kind: 'progress', default: 0, about: '0 → 1 is f/1.4 → f/22' }, focus: { kind: 'number', default: .75, about: 'the nearness kept sharp, 0 far … 1 near' } },
      code: { file: 'parts/photoprint/photoprint.js' }, made: { by: 'hand', at: Date.now() },
    },
  },
  sequences: {
    [TAKE]: {
      scene: 'live', span: ['live', 'photo'], length: 2.4, dim: '3d',
      instances: [
        { id: 'camera', type: 'camera', about: 'The toy town through the lens, then the photo print.', at: at0, params: { orbit: lastKey('cam-shallow') } },
        { id: 'fx', type: 'lensfx', about: 'The live depth of field.', at: at0, params: {} },
        { id: 'town', type: 'toytown', about: 'The toy town, where the lesson has it.', at: { x: 0, y: 0, z: 220 }, params: {} },
        { id: 'print', type: 'photoprint', about: 'The generated toy-town photo, blurred by its depth map.', at: PRINT, params: {} },
      ],
      clips: [
        { ...ease('photo-live', 'fx', 'photo', 1, 0, .4) },
        { ...ease('focus-live', 'fx', 'focus', lastKey('focus-shallow'), 0, .4) },
        { ...ease('cam-photo', 'camera', 'orbit', printOrbit, 1.2, 1.2) },
        { ...ease('photo-off', 'fx', 'photo', 0, 1.2, .3) },
      ],
    },
  },
  play: { live: TAKE, photo: TAKE },
} as unknown as MotionDoc;
await writeMotion(ID, motion);

const lesson: LessonFile = {
  take: TAKE, assets: { photo: 'toytown.png', depth: 'toytown-depth.png' },
  knobs: { aperture: { label: 'Aperture', stops: ['f/1.4', 'f/2', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11', 'f/16', 'f/22'], drives: ['fx.aperture', 'print.aperture'], start: 'f/1.4', ends: ['Large opening', 'Small opening'] } },
  steps: [
    { id: 'live', title: 'Live 3D blur', layout: 'lab', cardSide: 'right', card: { title: 'Live 3D blur', body: 'The toy town in 3D, blurred live by the look\'s depth of field: what the lesson uses now. Turn the aperture and compare with the photo.' }, prompt: 'Turn the aperture, then open the next step.', controls: ['aperture'], loupe: { at: [300, 160] } },
    { id: 'photo', title: 'Photo and depth map', layout: 'lab', cardSide: 'right', card: { title: 'Photo and depth map', body: 'A generated photo of a toy town, its depth estimated by Depth Anything, blurred per pixel the same way. Photographic, but the camera cannot move.' }, prompt: 'Turn the aperture and compare with the live 3D blur.', controls: ['aperture'], loupe: { at: [300, 160] }, end: true },
  ],
};
await writeFile(path.join(projectDir(ID), 'lesson.json'), `${JSON.stringify(lesson, null, 1)}\n`);
console.log(`made ${ID}`);
