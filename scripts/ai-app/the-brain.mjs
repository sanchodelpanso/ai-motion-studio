// Scene 5, the-brain, in launch@desk (docs/ai-app-million-users/plans/05-the-brain.md, v2: v1 after review 1,
// renders/ai-app/reviews/05/merged.md). The sand clay cube drops onto plot 1 as the push begins; the ten waiting taps
// shrink away; BACKEND / FRAMEWORK written on the words. Four logo cards for the four options (FastAPI + Python,
// Node.js + Express, Go, Spring Boot). The cube glows on "brain". The phone swaps back to VibeLens, GENERATE fills,
// and the photo rides out on a bead (HTTP REQUEST) to wait on the cube. The steps written on their words, ticked when
// done: VALIDATE PHOTO, CALL AI MODEL (the photo goes to the charcoal AI MODEL block and comes back CYBERPUNK NOIR),
// SEND BACK (the card rides home; the phone's photo becomes it). Times on the take's clock.
import { W, ROT, AIM, GLB, clayParams, KP, K, DIAG } from './desk.mjs';
import { TOOLS, LOGO } from './kit.mjs';

export function build(X) {
  const { T, node, key, S1 } = X, A = 'the-brain', L = S1(A);
  const cam = (t, o, e) => key('camera', 'orbit', t, o, e);
  const WIDE = DIAG(), AI = AIM(300, 0, 70, 2500, 36);
  // ── the camera: scene 4's last frame held, a push as the cube drops; back wide before "phone"; to the AI block and
  // back with the photo ──
  cam(10.0, AIM(-330, 60, 80, 1700, 35), 'eio'); cam(17.8, AIM(-335, 60, 80, 1640, 35));
  cam(18.7, WIDE, 'eio'); cam(26.2, DIAG()); cam(26.9, AI, 'eio'); cam(28.0, AIM(305, 0, 70, 2480, 36)); cam(29.0, WIDE, 'eio'); cam(L, DIAG());
  const at = (u, v) => ({ x: W(u, v)[0], z: W(u, v)[2] });
  const note = (id, about, u, v, p, rot = ROT) => node({ id, type: 'note', about, at: { ...at(u, v), y: .4, rot }, params: p });
  const typed = (id, t0, t1, out) => { key(id, 'typed', 0, 0); key(id, 'typed', t0, 0); key(id, 'typed', t1, 1); if (out) { key(id, 'typed', out[0], 1); key(id, 'typed', out[1], 0); } };

  // ── beat 1: the cube drops onto plot 1; the plot's drawing fades under it; the ten taps shrink away ──
  node({ id: 'cube', type: 'block', about: 'The backend: a sand clay cube on plot 1, Backend cut into its top.', at: { ...at(-250, 0), y: 900, rot: ROT, a: 0 }, params: { w: 160, model: GLB('ai-backend'), modelW: 160 } });
  // (the creator's target frame THREE THINGS) it lands in scene 4, on "three things"
  const tC = +(T('friday-night', 'three') + .25).toFixed(3);
  key('cube', 'at.a', 0, 0); key('cube', 'at.a', tC - .01, 0); key('cube', 'at.a', tC, 1);
  key('cube', 'at.y', 0, 900); key('cube', 'at.y', tC, 900); key('cube', 'at.y', tC + .33, 0, 'ein'); key('cube', 'at.y', tC + .4, 5, 'eout'); key('cube', 'at.y', tC + .47, 0, 'ein');
  key('slot', 'draw', 8.6, 1); key('slot', 'draw', 9.0, 0, 'eio'); key('slot', 'open', 8.6, 1); key('slot', 'open', 9.0, 0);
  for (let i = 0; i < 10; i++) { const id = `tap-${i}`, t = +(8.95 + .07 * i + (i % 3 - 1) * .01).toFixed(3); key(id, 'at.sc', t, 1); key(id, 'at.sc', t + .25, .001, 'ein'); key(id, 'at.a', t + .26, 1); key(id, 'at.a', t + .27, 0); }
  // plots 2 and 3 step out of the close view and come back on the pull-back
  // (frames: back in the wide view they were cut by the frame's edge) they stay away until scene 6 needs them
  for (const id of ['slot-2', 'slot-3']) { key(id, 'draw', 8.4, 1); key(id, 'draw', 9.0, 0, 'eio'); }
  for (const id of ['n-slot', 'n-slot-2', 'n-slot-3']) { key(id, 'typed', 8.4, 1); key(id, 'typed', 8.8, 0); }
  // BACKEND / FRAMEWORK in printed caps behind-left, an ink arrow to the cube
  note('lbl-1', 'BACKEND, in printed caps: the cube\'s name.', -560, -60, { text: 'BACKEND\nFRAMEWORK', font: 'inter', px: 34 });
  note('lbl-2', 'FRAMEWORK, in printed caps under BACKEND.', -520, -30, { text: 'FRAMEWORK', font: 'inter', px: 34, w: 340, d: 60 });
  typed('lbl-1', T(A, 'backend') - .02, 10.0); key('lbl-2', 'at.a', 0, 0);
  // (frames: a standing name beside the cube hid behind it) the cube's own engraving names it; the floating name goes
  key('lbl-1', 'at.a', 0, 0); key('lbl-arrow', 'at.a', 0, 0);
  // (style-rules.md) the cube carries Backend cut into its top; the floating name says the voice's words, framework
  node({ id: 'lbl-arrow', type: 'ink', about: 'An ink arrow from the label to the cube.', at: { ...at(0, 0), y: 0, rot: ROT }, params: { pts: KP([[-420, -60], [-385, -40], [-370, -10]]), w: 2.4, y: .3 } });
  key('lbl-arrow', 'draw', 0, 0); key('lbl-arrow', 'draw', 9.7, 0); key('lbl-arrow', 'draw', 10.1, 1, 'eio');

  // ── beat 2: four cards for the four options of the sentence ──
  const CARDS = [['fastapi', -860, 11.16], ['node', -600, 12.8], ['express', -340, 13.43], ['go', -80, 14.18], ['springboot', 180, 14.57]];
  CARDS.forEach(([k, u, t], i) => {
    const tool = TOOLS.find(q => q.key === k), id = `fw-${k}`, [x, , z] = W(u, 235), [ox, , oz] = W(u + (i - 2) * 160, 1300), tl = +(16.2 + i * .12).toFixed(2);
    node({ id, type: 'toolcard', about: `${tool.name}'s card: one of the frameworks.`, at: { x, y: 60, z, rot: ROT, sc: .001, a: 0 }, params: { logo: LOGO(tool), name: tool.name, word: tool.word } });
    key(id, 'at.a', 0, 0); key(id, 'at.a', t - .01, 0); key(id, 'at.a', t, 1); key(id, 'at.sc', 0, .001); key(id, 'at.sc', t, .001); key(id, 'at.sc', t + .25, 1, 'eout');
    key(id, 'at.y', 0, 60); key(id, 'at.y', t, 60); key(id, 'at.y', t + .25, 0, 'eout');
    key(id, 'at.x', 0, x); key(id, 'at.x', tl, x); key(id, 'at.x', tl + .45, ox, 'ein'); key(id, 'at.z', 0, z); key(id, 'at.z', tl, z); key(id, 'at.z', tl + .45, oz, 'ein');
    key(id, 'at.a', tl + .46, 1); key(id, 'at.a', tl + .47, 0);
  });
  // the Python badge lands on FastAPI's card as "Python" is said
  const py = TOOLS.find(q => q.key === 'python'), [bx, , bz] = W(-780, 205);
  node({ id: 'fw-python', type: 'toolcard', about: 'Python\'s badge on the FastAPI card: FastAPI is written in Python.', at: { x: bx, y: 3, z: bz, rot: ROT + .12, sc: .001, a: 0 }, params: { logo: LOGO(py), name: 'Python' } });
  key('fw-python', 'at.a', 0, 0); key('fw-python', 'at.a', 11.89, 0); key('fw-python', 'at.a', 11.9, 1); key('fw-python', 'at.sc', 0, .001); key('fw-python', 'at.sc', 11.9, .001); key('fw-python', 'at.sc', T(A, 'python'), .5, 'eout');
  key('fw-python', 'at.a', 16.2, 1); key('fw-python', 'at.a', 16.21, 0);

  // ── beat 3: the glow on "brain"; one swell on "decides"; a lift at each tick ──
  const tBrain = T(A, 'brain'), tDec = T(A, 'decides');
  key('cube', 'glow', 0, 0); key('cube', 'glow', tBrain - .05, 0); key('cube', 'glow', tBrain + .45, .9, 'eout'); key('cube', 'glow', 17.6, .3, 'eio');
  key('cube', 'glow', tDec, .3); key('cube', 'glow', tDec + .4, 1, 'eout'); key('cube', 'glow', 24.4, .3, 'eio');
  for (const tk of [26.25, 28.45, 29.25]) { key('cube', 'glow', tk - .05, .3); key('cube', 'glow', tk + .15, .7, 'eout'); key('cube', 'glow', tk + .5, .3, 'eio'); }

  // ── beat 4: the phone back on VibeLens with the photo; GENERATE fills; the photo rides out (HTTP REQUEST) ──
  key('phone', 'chat', 18.4, 1); key('phone', 'chat', 18.7, 0, 'eio');
  key('phone', 'pick', 18.39, 2); key('phone', 'pick', 18.4, 0);
  key('phone', 'gen', 0, 0); key('phone', 'gen', T(A, 'taps'), 0); key('phone', 'gen', T(A, 'generate') + .05, 1, 'eout');
  node({ id: 'req', type: 'bead', about: 'A teal bead carrying the photo: the HTTP request.', at: { ...at(-1230, 40), y: 0, sc: .001, a: 0 }, params: { r: 20 } });
  node({ id: 'photo', type: 'pcard', about: 'The photo, riding on the request to the backend and on to the AI model.', at: { ...at(-1230, 40), y: 40, rot: ROT, sc: .001, a: 0 }, params: { photo: 'vibelens-photo', w: 70 } });
  const ride = (pts) => { // pts: [t, u, v, yBead, yCard, ease]
    for (const [t, u, v, yb, yc, e] of pts) { const [x, , z] = W(u, v); for (const id of ['req', 'photo']) { key(id, 'at.x', t, x, e); key(id, 'at.z', t, z, e); } key('req', 'at.y', t, yb, e); key('photo', 'at.y', t, yc, e); }
  };
  const tSend = T(A, 'sends');
  for (const id of ['req', 'photo']) { key(id, 'at.a', 0, 0); key(id, 'at.a', tSend - .01, 0); key(id, 'at.a', tSend, 1); key(id, 'at.sc', 0, .001); key(id, 'at.sc', tSend, .001); key(id, 'at.sc', tSend + .2, 1, 'eout'); }
  // out along the line to the cube; the card lifts onto the cube's top and waits there; the bead goes in
  ride([[0, -1230, 40, 0, 40], [tSend, -1230, 40, 0, 40], [tSend + .35, -1130, 140, 0, 40, 'eio'], [21.6, -420, 140, 0, 40, 'eio'], [22.0, -250, 0, 0, 152, 'eout']]);
  key('req', 'at.sc', 21.6, 1); key('req', 'at.sc', 22.0, .001, 'ein');
  // HTTP REQUEST (POST /generate) in the hand, on "request"
  note('http', 'A handwritten tag: HTTP REQUEST.', -640, 230, { text: 'HTTP REQUEST', font: 'pen', px: 40, w: 330, d: 66 }, ROT + .04);
  note('post', 'POST /generate, small, under HTTP REQUEST.', -640, 285, { text: 'POST /generate', px: 22, w: 260, d: 40 }, ROT + .04);
  typed('http', T(A, 'request'), T(A, 'request') + .45, [24.0, 24.3]); typed('post', T(A, 'request') + .35, T(A, 'request') + .75, [24.0, 24.3]);

  // ── beat 5: the steps on their words, ticked when done ──
  node({ id: 'steps', type: 'checks', about: 'The steps, written in ink on the words and ticked when done: VALIDATE PHOTO, CALL AI MODEL, SEND BACK.', at: { ...at(-520, -560), y: 0, rot: ROT }, params: { lines: ['VALIDATE PHOTO', 'CALL AI MODEL', 'SEND BACK'], px: 30, w: 400, d: 165 } });
  const tVal = T(A, 'validate'), tCall = T(A, 'call'), tBack = T(A, 'send');
  key('steps', 'n', 0, 0); key('steps', 'n', tVal, 0); key('steps', 'n', tVal + .5, 1); key('steps', 'n', tCall, 1); key('steps', 'n', tCall + .5, 2); key('steps', 'n', tBack, 2); key('steps', 'n', tBack + .45, 3);
  key('steps', 't', 0, 0); key('steps', 't', 26.25, 0); key('steps', 't', 26.45, 1); key('steps', 't', 28.45, 1); key('steps', 't', 28.65, 2); key('steps', 't', 29.25, 2); key('steps', 't', 29.45, 3);
  // "call": the AI MODEL block drops at the far right; a second dashed line from the cube to it; the photo goes in
  // and comes back CYBERPUNK NOIR
  node({ id: 'ai', type: 'clay', about: 'The AI image model: a charcoal clay block with a chip on top.', at: { ...at(900, -40), y: 800, rot: ROT, a: 0 }, params: clayParams('ai-gpu') });
  key('ai', 'at.a', 0, 0); key('ai', 'at.a', 26.69, 0); key('ai', 'at.a', 26.7, 1);
  key('ai', 'at.y', 0, 800); key('ai', 'at.y', 26.7, 800); key('ai', 'at.y', 27.05, 0, 'ein'); key('ai', 'at.y', 27.12, 5, 'eout'); key('ai', 'at.y', 27.2, 0, 'ein');
  note('ai-lbl', 'AI MODEL, in printed caps in front of the block.', 900, 260, { text: 'AI MODEL', font: 'inter', px: 34, w: 300, d: 60 });
  typed('ai-lbl', 27.1, 27.6);
  node({ id: 'to-ai', type: 'dashline', about: 'A dashed ink line from the backend to the AI model.', at: { ...at(-175, -30), y: 0, rot: ROT }, params: { len: 1000 * K, w: 2.4 } });
  key('to-ai', 'draw', 0, 0); key('to-ai', 'draw', tCall, 0); key('to-ai', 'draw', 27.1, 1, 'eio');
  ride([[26.7, -250, 0, 0, 152], [26.95, -150, -30, 0, 40, 'eio'], [27.35, 790, -30, 0, 40, 'eio'], [27.5, 860, -40, 0, 180, 'eout']]);
  key('photo', 'at.sc', 27.35, 1); key('photo', 'at.sc', 27.5, .001, 'ein');
  key('ai', 'busy', 0, 0); key('ai', 'busy', 27.35, 0); key('ai', 'busy', 27.5, 1); key('ai', 'busy', 27.7, .3); key('ai', 'busy', 27.8, 1); key('ai', 'busy', 28.0, 0);
  key('photo', 'noir', 0, 0); key('photo', 'noir', 27.69, 0); key('photo', 'noir', 27.7, 1);
  key('photo', 'at.sc', 27.7, .001); key('photo', 'at.sc', 27.85, 1, 'eout');
  ride([[27.85, 790, -30, 0, 40, 'eout'], [28.3, -230, 0, 0, 152, 'eio']]);
  // "send the result back": along the line to the phone; the phone's photo becomes it as it touches
  ride([[tBack, -250, 0, 0, 152], [tBack + .3, -400, 140, 0, 40, 'eio'], [29.1, -1130, 140, 0, 40, 'eio'], [29.2, -1230, 40, 0, 60, 'eout']]);
  key('photo', 'at.sc', 29.1, 1); key('photo', 'at.sc', 29.2, .001, 'ein'); key('photo', 'at.a', 29.21, 1); key('photo', 'at.a', 29.22, 0);
  key('req', 'at.sc', tBack, .001); key('req', 'at.sc', tBack + .2, 1, 'eout'); key('req', 'at.sc', 29.1, 1); key('req', 'at.sc', 29.2, .001); key('req', 'at.a', 29.21, 1); key('req', 'at.a', 29.22, 0);
  key('phone', 'pick', 29.19, 0); key('phone', 'pick', 29.2, 3);
  return 'Scene 5 (scripts/ai-app/the-brain.mjs, plan v2): the cube drops as BACKEND FRAMEWORK, four framework cards, the glow on "brain", GENERATE and the photo riding out (HTTP REQUEST), VALIDATE PHOTO / CALL AI MODEL / SEND BACK on their words, the photo to the AI MODEL block and back CYBERPUNK NOIR, home to the phone.';
}
