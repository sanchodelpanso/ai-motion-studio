// Writes library/machines/token-engine.json: the token engine for the Engine chapter of Every AI Model, Explained V2
// (docs/machine-plan.md, M-13), in the machine format (src/machine/types.ts): its parts, what each stands on and
// stands for, its model and the facts and tests it is built on. src/machine/compile.ts makes it a prefab that sorts
// its parts for every camera; src/machine/audit.ts checks it.
// node scripts/machine-spike/token-engine.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT = `${ROOT}library/machines/token-engine.json`;
const r1 = v => Math.round(v * 10) / 10;

const facts = {
  texts: {
    sentence: { pieces: ['The', ' capital', ' of', ' France', ' is'] },
    tokenization: { pieces: ['token', 'ization'] },
    paragraph: { pieces: ['Every', ' engine', ' does', ' the', ' same', ' basic', ' job', '.', ' First', ' it', ' cuts', ' your', ' text', ' into', ' tokens', ',', ' which', ' are', ' whole', ' words', ' or', ' pieces', ' of', ' words', '.'] },
    leaky: { pieces: ['How', ' do', ' I', ' fix', ' a', ' le', 'aky', ' tap', '?'] },
  },
  // The six most likely next tokens, as the model scored them (shown without their leading space; "\n" as ↵).
  next: {
    first: [[' Paris', 0.5038], [' a', 0.0905], [' not', 0.0435], [' located', 0.0355], [' ______', 0.0345], [' Berlin', 0.0224]],
    then: [['.', 0.4163], [',', 0.4039], ['.\n', 0.0863], ['.\n\n', 0.0796], [' and', 0.008], ['\n', 0.0009]],
  },
  weights: { count: 33357390064, shown: '33,357,390,064' },
  leaky: { raw: ['How do I fix a leaky pipe?', 'How do I unblock a drain?'], chat: ['Turn off the water supply first.'] },
  rule: '1 token ≈ 4 characters ≈ ¾ word (English average)',
};
// The numbers are illustrative (an educational video, not a measurement): plausible, in agreement with the script,
// and the same from scene to scene, which is what the model is for.
const sources = {
  'texts.*': 'The script: the sentence is five tokens and "tokenization" is "token" + "ization".',
  'next.*': 'Illustrative: Paris clearly first, the rest small.',
  'weights.*': 'Illustrative: billions of numbers.',
  'leaky.*': "The script's raw and chat answers.",
  rule: 'OpenAI, as the scene cites it.',
};

// ── The model: what is true, step by step ────────────────────────────────────────────────────────────────────
const N = 40, COLS = 6;
const step = `function step(s, ev, t, dt, f, rand) {
  const CUT = [-300, 0, 64], END = 372, GAP = 8, colX = c => 10 + c * 78;
  const width = p => 18 + Math.max(1, p.length) * 12.5;
  const shown = p => p.replace(/\\n/g, '↵').replace(/_{4,}/, '____').trim() || p;
  const place = (piece, from, conveyor, dur) => {
    const i = s.n; if (i >= ${N}) return;
    const w = width(piece);
    s.txt[i] = shown(piece); s.w[i] = w; s.x[i] = conveyor ? END - w / 2 : s.end + w / 2; if (!conveyor) s.end += w + GAP;
    s.born[i] = t; s.fx[i] = from[0]; s.fy[i] = from[1]; s.fz[i] = from[2]; s.conv[i] = conveyor; s.d[i] = dur; s.pick[i] = from === CUT ? 0 : 1;
    s.n = i + 1;
  };
  for (const e of ev) {
    const a = e.args;
    if (e.name === 'feed') { s.fedAt = t; s.queue = f.texts[a.text].pieces.slice(); s.rest = s.queue.join(''); s.nextCut = t + (a.wait ?? 0.45); s.gap = a.gap ?? 0.4; s.conveyor = a.conveyor ? 1 : 0; }
    if (e.name === 'lay') { for (const p of f.texts[a.text].pieces) { place(p, CUT, 0, 0.5); s.born[s.n - 1] = t - 1; s.tokens += 1; s.chars += p.length; } }
    if (e.name === 'slot') { s.slot = 1; s.slotW = width(a.piece ?? ' Paris'); s.slotX = s.end + s.slotW / 2; }
    if (e.name === 'clear') { s.n0 = s.n; s.gone = t; s.end = -252; s.tokens = 0; s.chars = 0; s.slot = 0; }
    if (e.name === 'score') {
      const L = f.next[a.list ?? 'first'];
      s.raw = L.map(c => c[0]); s.cand = L.map(c => shown(c[0])); s.goal = L.map(c => c[1]); s.scoreAt = t; if (s.shownAt < 0) s.shownAt = t;
      s.slot = 1; s.slotW = width(L[0][0]); s.slotX = s.end + s.slotW / 2;
    }
    if (e.name === 'pick') {
      const c = s.top, h = 12 + 420 * s.p[c];
      place(s.raw[c], [colX(c), -45, 80 + h], 0, 0.8);
      s.pickAt = t; s.slot = 0; s.tokens += 1;
    }
    if (e.name === 'unscore') { s.shownAt = -1; s.scoreAt = -1; s.goal = [0, 0, 0, 0, 0, 0]; }
    if (e.name === 'train') { s.trainTo = a.to ?? 1; s.trainRate = 1 / (a.dur ?? 6); }
    if (e.name === 'chat') { s.chatTo = a.to ?? 1; s.chatRate = 1 / (a.dur ?? 3); }
    if (e.name === 'ask') {
      const k = s.cardAt[0] > 90 ? 0 : 1, chat = s.chat >= 0.5;
      s.card[k] = chat ? f.leaky.chat : f.leaky.raw; s.cardTag[k] = chat ? 'CHAT MODEL' : 'RAW MODEL'; s.cardAt[k] = t;
    }
    if (e.name === 'unask') { s.cardAt = [99, 99]; s.card = [[], []]; }
  }
  // The cutter takes the next piece off the strip: a token, into the tray (or along it, a paragraph's worth).
  if (s.queue.length && t >= s.nextCut) {
    const p = s.queue.shift();
    s.rest = s.queue.join(''); s.cutAt = t; place(p, CUT, s.conveyor, s.conveyor ? 0.75 : 0.5);
    s.tokens += 1; s.chars += p.length; s.nextCut = t + s.gap;
  }
  // Training: moving toward its goal at its rate; the chips run and the documents flow while it does.
  const training = s.trainRate > 0 && Math.abs(s.train - s.trainTo) > 1e-6;
  if (training) s.train = s.trainTo > s.train ? Math.min(s.trainTo, s.train + s.trainRate * dt) : Math.max(s.trainTo, s.train - s.trainRate * dt);
  const tuning = s.chatRate > 0 && Math.abs(s.chat - s.chatTo) > 1e-6;
  if (tuning) s.chat = Math.min(s.chatTo, s.chat + s.chatRate * dt);
  const k = Math.min(1, dt * 5);
  s.chips += ((training || tuning ? 1 : 0) - s.chips) * k;
  s.docs += ((training || tuning ? 1 : 0) - s.docs) * k;
  s.qa = tuning ? 1 : training ? 0 : s.qa;
  // Every dial turns as training goes, each its own amount; tuning for chat moves every seventh a little.
  for (let i = 0; i < ${N}; i++) {
    const h = Math.sin((i + 1) * 12.9898) * 43758.5453, u = h - Math.floor(h), v = Math.sin((i + 1) * 78.233) * 12345.678 - Math.floor(Math.sin((i + 1) * 78.233) * 12345.678);
    s.dials[i] = u * 6.283 + s.train * (v - 0.5) * 12 + (i % 7 === 0 ? s.chat * 0.9 : 0);
  }
  // The scores: the real probabilities, reached as training does; noise while it runs, none once trained.
  const learnt = s.train * s.train * (3 - 2 * s.train);
  let top = 0;
  for (let c = 0; c < 6; c++) {
    const noise = training ? (rand() - 0.5) * 0.12 * (1 - s.train) : 0;
    const want = s.shownAt < 0 ? 0 : Math.max(0, s.goal[c] * learnt + noise);
    s.p[c] += (want - s.p[c]) * Math.min(1, dt * (training ? 14 : 7));
    if (!training && Math.abs(want - s.p[c]) < 2e-4) s.p[c] = want;
    if (s.p[c] > s.p[top]) top = c;
  }
  s.top = top;
  s.slotOn += ((s.slot ? 1 : 0) - s.slotOn) * Math.min(1, dt * 8);
  return s;
}`;
const zeros = n => Array(n).fill(0);
const model = {
  init: {
    n: 0, n0: 0, gone: -9, end: -252, txt: Array(N).fill(''), w: zeros(N), x: zeros(N), born: Array(N).fill(99), fx: zeros(N), fy: zeros(N), fz: zeros(N), conv: zeros(N), d: Array(N).fill(0.5), pick: zeros(N),
    queue: [], rest: '', fedAt: -9, nextCut: 0, gap: 0.4, conveyor: 0, cutAt: -9, tokens: 0, chars: 0,
    raw: Array(COLS).fill(''), cand: Array(COLS).fill(''), goal: zeros(COLS), p: zeros(COLS), scoreAt: -1, shownAt: -1, pickAt: -9, top: 0, slot: 0, slotOn: 0, slotX: 0, slotW: 0,
    train: 1, trainTo: 1, trainRate: 0, dials: zeros(N), chips: 0, docs: 0, qa: 0, chat: 0, chatTo: 0, chatRate: 0, card: [[], []], cardTag: ['', ''], cardAt: [99, 99],
  },
  states: { untrained: { train: 0, trainTo: 0 }, chat: { chat: 1, chatTo: 1 } },
  step, facts,
  held: ['n', 'n0', 'gone', 'end', 'txt', 'w', 'x', 'born', 'fx', 'fy', 'fz', 'conv', 'd', 'pick', 'queue', 'rest', 'fedAt', 'nextCut', 'gap', 'conveyor', 'cutAt', 'tokens', 'chars', 'raw', 'cand', 'goal', 'scoreAt', 'shownAt', 'pickAt', 'top', 'slot', 'slotX', 'slotW', 'trainTo', 'trainRate', 'qa', 'chatTo', 'chatRate', 'card', 'cardTag', 'cardAt'],
  rate: 60,
};

// ── Parts ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Units are the machine's: x along the bed, y toward the viewer's left in the isometric view, z up; the bed's middle
// is on the ground at 0. A piece's place is from its part's point.
const box = (w, d, h) => ({ kind: 'box', w, d, h });
const cyl = (r, h) => ({ kind: 'cylinder', r, h, top: true });
const text = (str, size, o = {}) => ({ kind: 'text', text: str, size, weight: o.weight ?? 700, ...(o.font && { font: o.font }), align: o.align ?? 'center', baseline: 'middle' });
const words = (id, face, at, str, size, o = {}) => ({ id, group: o.group ?? 'controls', face, at, shape: text(str, size, o), style: { fill: o.fill ?? 'ink' }, ...(o.if && { if: o.if }), ...(o.opacity !== undefined && { opacity: o.opacity }), ...(o.repeat && { repeat: o.repeat }) });
/** A disc in the x–z plane (on a +y face), 12 points; its middle may be expressions. */
const disc = (cx, y, cz, r) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [`${cx} + ${r1(r * Math.cos(a))}`, y, `${cz} + ${r1(r * Math.sin(a))}`]; });
const rect3 = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];

// A token's progress from where it was made to its place: eased, or (along the conveyor) steady, so that tokens a
// cut apart stay apart.
const P = '(m.conv[i] ? seg(t, m.born[i], m.born[i] + m.d[i]) : eout(seg(t, m.born[i], m.born[i] + m.d[i])))';
const slugAt = [
  `lerp(m.fx[i], m.x[i], ${P})`,
  `lerp(m.fy[i], 70, ${P})`,
  `lerp(m.fz[i], 62, ${P}) + sin(${P}*PI)*(m.pick[i] ? 90 : 36) + (m.conv[i] ? 40*eout(seg(t, m.born[i] + m.d[i], m.born[i] + m.d[i] + 0.3)) : 0) + (i < m.n0 ? 70*eout(seg(t, m.gone, m.gone + 0.5)) : 0)`,
];
const slugOpacity = `(m.conv[i] ? 1 - seg(t, m.born[i] + m.d[i], m.born[i] + m.d[i] + 0.3) : 1) * (i < m.n0 ? 1 - seg(t, m.gone, m.gone + 0.45) : 1)`;
const colH = 'max(0.5, 12 + 420*m.p[c]) * eout(seg(t, m.shownAt, m.shownAt + 0.5))';
const top = 'm.top == c && m.p[c] > 0.15';
const stripLen = 'max(10, textw(m.rest, 24, 600, 1) + 16)';
const lift = '320*eio(lift)';

const parts = [
  // The base: the bed on its feet.
  { id: 'foot', group: 'base', tone: 'lo', on: 'ground', repeat: { count: 4, as: 'i' }, at: ['i % 2 ? 430 : -420', 'i < 2 ? -105 : 105', 0], shape: cyl(15, 14) },
  { id: 'bed', note: 'everything stands on it', group: 'base', tone: 'lo', on: 'foot', at: [5, 0, 14], shape: box(930, 270, 36), pieces: [
    { id: 'groove', group: 'base', face: '+z', shape: { kind: 'line', points: [[-449, -119, 36.4], [449, -119, 36.4], [449, 119, 36.4], [-449, 119, 36.4], [-449, -119, 36.4]] }, style: { stroke: 'muted', width: 1.4 } },
    { id: 'screw', group: 'base', face: '+z', repeat: { count: 4, as: 'i' }, at: ['i % 2 ? 453 : -453', 'i < 2 ? -124 : 124', 36.5], shape: { kind: 'ellipse', r: 5 }, style: { fill: 'muted', stroke: 'ink', width: 1 } },
  ] },
  // The model's name, standing at the back; it reads from behind too.
  { id: 'sign', group: 'controls', tone: 'hi', means: 'the model inside the app', on: 'bed', at: [-170, -112, 50], shape: box(190, 10, 72), pieces: [
    words('sign-model', '+y', [0, 5.6, 58], 'MODEL', 13, { font: 'mono', weight: 600, fill: 'muted' }),
    words('sign-name', '+y', [0, 5.6, 32], '=name', 40, { weight: 800 }),
    words('sign-back', '-y', [0, -5.6, 36], '=name', 40, { weight: 800 }),
  ] },
  // The weights: a cartridge of dials between two rails, linked to the columns; it lifts out as one object.
  { id: 'rail', group: 'structure', tone: 'mid', on: 'bed', repeat: { count: 2, as: 'i' }, at: ['i ? 436 : -26', -118, 50], shape: box(14, 44, 262) },
  { id: 'cartridge', group: 'mechanism', tone: 'mid', means: 'the weights', on: 'bed', through: ['rail'], at: [205, -118, `50 + ${lift}`], shape: box(440, 34, 240), pieces: [
    { id: 'dial', group: 'mechanism', face: '+y', repeat: { count: 40, as: 'i' }, at: ['-198 + (i % 10)*44', 17.4, '40 + floor(i/10)*42'], shape: { kind: 'poly', points: disc(0, 0, 0, 15) }, style: { fill: 'bg2', stroke: 'ink', width: 1.3 }, pieces: [
      { id: 'pointer', group: 'mechanism', face: '+y', shape: { kind: 'line', points: [[0, 0.2, 0], ['11*cos(m.dials[i])', 0.2, '11*sin(m.dials[i])']] }, style: { stroke: "=lit=='cartridge' ? 'accent' : 'ink'", width: 2.2, cap: 'round' } },
    ] },
    words('weights-label', '+y', [95, 17.6, 225], 'WEIGHTS', 13, { font: 'mono', weight: 600, group: 'mechanism' }),
    words('weights-count', '+y', [95, 17.6, 207], '=facts.weights.shown', 18, { font: 'mono', weight: 800, group: 'mechanism' }),
    // The hopper on top, and what falls into it while the model trains: documents, then question-and-answer cards.
    { id: 'hopper', group: 'mechanism', tone: 'mid', means: 'where training text goes in', at: [-145, 0, 240], shape: box(120, 78, 40), pieces: [
      { id: 'mouth', group: 'mechanism', face: '+z', mask: true, shape: { kind: 'poly', points: rect3(-50, 50, -32, 32, 40.4) }, style: { fill: 'ink' }, pieces: [
        { id: 'wall-back', group: 'mechanism', face: '+y', shape: { kind: 'poly', points: [[-50, -32, 40.4], [50, -32, 40.4], [50, -32, 6], [-50, -32, 6]] }, style: { fill: 'muted' } },
        { id: 'wall-front', group: 'mechanism', face: '-y', shape: { kind: 'poly', points: [[50, 32, 40.4], [-50, 32, 40.4], [-50, 32, 6], [50, 32, 6]] }, style: { fill: 'muted' } },
        { id: 'wall-left', group: 'mechanism', face: '+x', shape: { kind: 'poly', points: [[-50, 32, 40.4], [-50, -32, 40.4], [-50, -32, 6], [-50, 32, 6]] }, style: { fill: 'dim' } },
        { id: 'wall-right', group: 'mechanism', face: '-x', shape: { kind: 'poly', points: [[50, -32, 40.4], [50, 32, 40.4], [50, 32, 6], [50, -32, 6]] }, style: { fill: 'dim' } },
      ] },
      { id: 'doc', group: 'subject', means: 'what the model reads: documents, then question-and-answer pairs', if: 'm.docs > 0.01', repeat: { count: 3, as: 'i' }, at: ['(i - 1)*22', 0, '58 + 120*(1 - fract(t*0.75 + i/3))'], opacity: 'm.docs * seg(fract(t*0.75 + i/3), 0, 0.12) * (1 - seg(fract(t*0.75 + i/3), 0.8, 1))', pieces: [
        { id: 'sheet', group: 'subject', tone: 'hi', shape: box(44, 4, 56) },
        words('sheet-mark', '+y', [0, 2.6, 30], "=m.qa ? 'Q&A' : '≡'", 15, { font: 'mono', group: 'subject' }),
      ] },
    ] },
  ] },
  { id: 'rod', note: 'links a column to the dials', group: 'mechanism', tone: 'mid', on: 'cartridge', repeat: { count: 6, as: 'c' }, at: ['10 + c*78', -91, 66], shape: box(6, 20, 6) },
  // The scoring bank: one column per candidate token, as tall as its score, its word and score on the plate.
  { id: 'plate', group: 'structure', tone: 'mid', litAs: 'columns', on: 'bed', at: [205, -45, 50], shape: box(480, 70, 30), pieces: [
    words('candidate', '+y', ['-195 + c*78', 35.6, 21], '=m.cand[c]', 17, { font: 'mono', weight: 800, repeat: { count: 6, as: 'c' }, if: 'm.shownAt >= 0 && t >= m.shownAt', opacity: 'seg(t, m.shownAt, m.shownAt + 0.4)' }),
    words('score', '+y', ['-195 + c*78', 35.6, 6], "=fixed(m.p[c]*100, 1) + '%'", 15, { font: 'mono', weight: 700, repeat: { count: 6, as: 'c' }, if: 'm.shownAt >= 0 && t >= m.shownAt', opacity: 'seg(t, m.shownAt, m.shownAt + 0.4)' }),
  ] },
  { id: 'column', group: 'mechanism', tone: `=${top} ? 'lit' : 'hi'`, litAs: 'columns', means: 'one candidate’s score', on: 'plate', repeat: { count: 6, as: 'c' }, if: 'm.shownAt >= 0 && t >= m.shownAt', at: ['10 + c*78', -45, 80], shape: { kind: 'cylinder', r: 19, h: colH, top: true }, pieces: [
    { id: 'cap', group: 'subject', tone: `=${top} ? 'lit' : 'hi'`, means: 'the candidate token, picked when it scores highest', if: '!(m.top == c && m.pickAt >= m.scoreAt && t >= m.pickAt)', at: [0, 0, colH], shape: box('textw(m.cand[c], 15, 800, 1) + 14', 26, 16) },
  ] },
  // The intake and the cutter: the text comes in as a strip between two rollers and is cut into tokens.
  { id: 'intake', group: 'structure', tone: 'mid', on: 'bed', at: [-385, 0, 50], shape: box(150, 124, 10) },
  { id: 'roller', note: 'low pinch rollers, under the words on the strip', group: 'mechanism', tone: 'hi', on: 'intake', repeat: { count: 2, as: 'i' }, at: [-400, 'i ? 30 : -30', 60], shape: cyl(17, 18) },
  { id: 'post', group: 'structure', tone: 'mid', on: 'bed', repeat: { count: 2, as: 'i' }, at: [-300, 'i ? 60 : -60', 50], shape: box(16, 16, 132) },
  { id: 'beam', group: 'structure', tone: 'mid', on: 'post', at: [-300, 0, 182], shape: box(26, 140, 18) },
  { id: 'strip', group: 'subject', tone: 'hi', means: 'your text', on: 'intake', through: ['blade'], if: "m.rest != ''", at: [`-306 - ${stripLen}/2 - 260*(1 - eout(seg(t, m.fedAt, m.fedAt + 1.1)))`, 0, 60], shape: box(stripLen, 6, 44), pieces: [
    words('strip-text', '+y', [`${stripLen}/2 - 8`, 3.6, 30], '=m.rest', 24, { font: 'mono', weight: 600, align: 'right', group: 'subject' }),
  ] },
  { id: 'blade', note: 'drops at each token boundary', group: 'mechanism', tone: "=t - m.cutAt < 0.34 && t >= m.cutAt ? 'lit' : 'mid'", litAs: 'cutter', means: 'the tokenizer', on: 'beam', at: [-300, 0, '120 - 52*(seg(t, m.cutAt, m.cutAt + 0.08) - seg(t, m.cutAt + 0.1, m.cutAt + 0.34))'], shape: box(8, 92, 62) },
  // The tray: the text so far, token after token, ending in the slot the next token fills.
  { id: 'tray', group: 'structure', tone: 'mid', means: 'the text so far', on: 'bed', at: [60, 70, 50], shape: box(640, 64, 12), pieces: [
    { id: 'slot', group: 'controls', means: 'where the next token goes', face: '+z', if: 'm.slotOn > 0.02', opacity: 'm.slotOn*(0.75 + 0.25*sin(t*6))', shape: { kind: 'poly', points: [['m.slotX - 60 - m.slotW/2', -23, 12.5], ['m.slotX - 60 + m.slotW/2', -23, 12.5], ['m.slotX - 60 + m.slotW/2', 23, 12.5], ['m.slotX - 60 - m.slotW/2', 23, 12.5]] }, style: { fill: 'accent', alpha: 0.35, stroke: 'accent', width: 2.5, dash: [7, 5] } },
  ] },
  { id: 'stop', group: 'structure', tone: 'mid', on: 'bed', at: [386, 70, 50], shape: box(12, 64, 26) },
  { id: 'token', group: 'subject', tone: "=m.pick[i] ? 'lit' : 'hi'", means: 'a token', on: 'tray', repeat: { count: N, as: 'i' }, if: 'i < m.n && t >= m.born[i] && !(m.conv[i] && t > m.born[i] + m.d[i] + 0.3)', at: slugAt, opacity: slugOpacity, shape: box('m.w[i]', 46, 26), pieces: [
    words('token-text', 'camera', [0, 0, 27], '=m.txt[i]', 23, { font: 'mono', group: 'subject' }),
  ] },
  // The chips beside the machine, cabled to its bed: they run while it trains.
  { id: 'chip', group: 'subject', tone: "=m.chips > 0.5 ? 'lit' : 'mid'", litAs: 'chips', means: 'AI chips', on: 'ground', repeat: { count: 4, as: 'i' }, at: ['-360 + i*100', 206, 0], shape: box(72, 72, 12), pieces: [
    { id: 'die', group: 'subject', face: '+z', opacity: '0.55 + 0.45*m.chips*(0.5 + 0.5*sin(t*14 + i*1.7))', shape: { kind: 'poly', points: rect3(-18, 18, -18, 18, 12.4) }, style: { fill: "=m.chips > 0.5 ? 'accent' : 'ink'" } },
    { id: 'cable', group: 'structure', shape: { kind: 'line', points: [[0, -36, 6], [0, -71, 26]] }, style: { stroke: 'ink', width: 2 } },
  ] },
];

// The app: a housing over the engine with the app's name; it lifts away (open). As a car (car) it rides on wheels,
// and see-through (ghost) it shows the engine inside, its name and wheels still solid.
const enclosure = [
  { id: 'housing', group: 'structure', means: 'the app', on: 'ground', if: 'open < 0.999', at: [5, 50, '40*car + 560*ein(open)'], opacity: '1 - seg(open, 0.35, 1)', pieces: [
    { id: 'shell', group: 'structure', tone: 'hi', litAs: 'app', opacity: '1 - 0.62*ghost', shape: box(990, 400, 362) },
    { id: 'windscreen', group: 'structure', face: '+x', if: 'car > 0.01', opacity: 'car*(1 - 0.4*ghost)', shape: { kind: 'poly', points: [[495.6, -150, 240], [495.6, 160, 240], [495.6, 160, 330], [495.6, -110, 330]] }, style: { fill: 'muted', alpha: 0.7 } },
    words('app-label', '+y', [0, 200.6, 252], 'APP', 18, { font: 'mono', weight: 600, fill: 'muted', group: 'structure' }),
    words('app-name', '+y', [0, 200.6, 208], '=app', 64, { weight: 800, group: 'structure' }),
    words('app-back', '-y', [0, -200.6, 208], '=app', 64, { weight: 800, group: 'structure' }),
    { id: 'wheel', group: 'structure', face: '+y', if: 'car > 0.01', opacity: 'car', repeat: { count: 2, as: 'i' }, at: ['i ? 325 : -335', 201, -30], shape: { kind: 'poly', points: disc(0, 0, 0, 58) }, style: { fill: 'ink' }, pieces: [
      { id: 'hub', group: 'structure', face: '+y', shape: { kind: 'poly', points: disc(0, 0.4, 0, 24) }, style: { fill: 'muted' } },
    ] },
  ] },
];

// Readouts that face the camera: the cutter's counter, and the answer cards beside the tray's end.
const displays = [
  { id: 'counter', note: "the cutter's counter: tokens and characters cut so far", at: [-300, 0, 200], if: 'readout > 0.01', opacity: 'readout', children: [{ space: 'plane', at: [0, -24], children: [
    { shape: { kind: 'rect', w: 330, h: 74, r: 4 }, at: [0, -37], style: { fill: 'bg2', stroke: 'ink', width: 2 } },
    { at: [0, -50], shape: { kind: 'text', text: "=str(m.tokens) + ' tokens · ' + str(m.chars) + ' characters'", size: 21, weight: 700, font: 'mono', align: 'center', baseline: 'middle' }, style: { fill: 'ink' } },
    { at: [0, -22], shape: { kind: 'text', text: "=m.tokens ? fixed(m.chars/m.tokens, 1) + ' characters per token' : ''", size: 17, weight: 600, font: 'mono', align: 'center', baseline: 'middle' }, style: { fill: 'muted' } },
    { shape: { kind: 'line', points: [[0, 0], [0, 24]] }, style: { stroke: 'ink', width: 2 } },
  ] }] },
  { id: 'cards', note: 'the answer cards, the first (raw) above the second (chat)', at: [392, 70, 88], repeat: { count: 2, as: 'k' }, if: 't >= m.cardAt[k]', children: [
    { space: 'plane', at: ['outDx', 'outDy + k*132'], children: [
      { note: 'card', shape: { kind: 'rect', w: 'max(textw(m.card[k][0], 24, 600, 0), textw(str(m.card[k][1]), 24, 600, 0)) + 48', h: "str(m.card[k][1]) != '' ? 118 : 84", align: 'top-left' }, style: { fill: 'bg2', stroke: 'ink', width: 2.5 }, anim: [{ pop: 'm.cardAt[k]', dur: 0.3 }] },
      { note: 'which model answered', at: [24, 20], shape: { kind: 'text', text: '=m.cardTag[k]', size: 15, weight: 700, font: 'mono', align: 'left', baseline: 'middle' }, style: { fill: "=k ? 'accent' : 'muted'" }, anim: [{ pop: 'm.cardAt[k]', dur: 0.3 }] },
      { note: 'line 1', at: [24, 52], shape: { kind: 'text', text: '=m.card[k][0]', size: 24, weight: 600, align: 'left', baseline: 'middle' }, style: { fill: 'ink' }, anim: [{ type: { at: 'm.cardAt[k] + 0.2', cps: 32, caret: false } }] },
      { note: 'line 2', at: [24, 86], if: "str(m.card[k][1]) != ''", shape: { kind: 'text', text: '=m.card[k][1]', size: 24, weight: 600, align: 'left', baseline: 'middle' }, style: { fill: 'ink' }, anim: [{ type: { at: 'm.cardAt[k] + 1.1', cps: 32, caret: false } }] },
    ] },
  ] },
];

const maps = [
  ['App', 'housing', "A shell with the app's name; it lifts away (open) to show the engine."],
  ['Model', 'sign', 'Everything under the housing; its plate says GPT.'],
  ['Your text', 'strip', 'Fed in between the rollers.'],
  ['Tokenizer', 'blade', 'Cuts the strip at token boundaries, in the middle of a word when it is two tokens.'],
  ['Token', 'token', 'A block with its text on top.'],
  ['The text so far', 'tray', 'The row the columns read.'],
  ['Scoring every token', 'column', 'One per candidate; its height is its score, its label the real probability.'],
  ['The next token', 'cap', "The tallest column's token flies into the slot."],
  ['One token at a time', 'slot', 'Opens at the end of the row, one token per prediction.'],
  ['Weights', 'cartridge', 'Dials linked by rods to the columns: the dials set the heights.'],
  ['Training', 'hopper', 'Documents fall in, the dials turn, the scores climb to their trained values.'],
  ['What it learns from', 'doc', 'Documents while it trains; question-and-answer cards while it is tuned for chat.'],
  ['AI chips', 'chip', 'Run while it trains.'],
  ['Whoever holds the weights', 'cartridge', 'Lifts out as one object (lift).'],
].map(([concept, part, how]) => ({ concept, part, how }));

const tests = [
  { name: 'laid in at once, the sentence is in the tray already', drive: [[0, 'lay', { text: 'sentence' }]], duration: 1, expect: [{ t: 0.1, v: 'n', value: 5 }, { t: 0.1, v: 'tokens', value: 5 }] },
  { name: 'the scores land exactly on the facts', drive: [[0, 'score']], duration: 3, expect: [{ t: 2.9, v: 'p.1', value: 0.0905 }, { t: 2.9, v: 'p.2', value: 0.0435 }] },
  { name: 'the sentence is five tokens', drive: [[0, 'feed', { text: 'sentence' }]], duration: 4, expect: [{ t: 3.5, v: 'tokens', value: 5 }, { t: 3.5, v: 'chars', value: 24 }] },
  { name: '"tokenization" is two tokens', drive: [[0, 'feed', { text: 'tokenization' }]], duration: 2, expect: [{ t: 1.8, v: 'tokens', value: 2 }] },
  { name: 'the paragraph runs about four characters a token', drive: [[0, 'feed', { text: 'paragraph', gap: 0.12, conveyor: 1 }]], duration: 5, expect: [{ t: 4.8, v: 'tokens', value: 25 }, { t: 4.8, v: 'chars', value: 116 }] },
  { name: 'trained, Paris scores highest at its real probability', drive: [[0, 'score']], duration: 3, expect: [{ t: 2.9, v: 'top', value: 0 }, { t: 2.9, v: 'p.0', value: 0.5038, tol: 0.001 }, { t: 2.9, v: 'p.5', value: 0.0224, tol: 0.001 }] },
  { name: 'untrained, no candidate stands out', start: 'untrained', drive: [[0, 'score']], duration: 2, expect: [{ t: 1.9, v: 'p.0', value: 0, tol: 0.01 }] },
  { name: 'training raises Paris to its trained score', start: 'untrained', drive: [[0, 'score'], [0.5, 'train', { to: 1, dur: 5 }]], duration: 8, expect: [{ t: 7.9, v: 'p.0', value: 0.5038, tol: 0.002 }, { t: 7.9, v: 'top', value: 0 }] },
  { name: 'picking adds the winner and counts it', drive: [[0, 'feed', { text: 'sentence', gap: 0.3 }], [2.2, 'score'], [3.4, 'pick']], duration: 5, expect: [{ t: 4.9, v: 'tokens', value: 6 }, { t: 4.9, v: 'n', value: 6 }] },
];

const at = Date.now();
const machine = {
  id: 'token-engine', name: 'Token engine', at, current: 'v2',
  versions: [{
    id: 'v2', at, from: 'v1', ask: 'The machine format (phase 1): parts that stand on parts, marks and words on their faces, sorted for any camera.',
    explains: 'What a language model does inside an app: cuts text into tokens, scores every candidate for the next token with weights set by training, and adds the winner one token at a time.',
    board: 'every-ai-model-explained-2', chapter: 'engine',
    maps,
    params: { name: 'GPT', app: 'ChatGPT', open: 1, car: 0, ghost: 0, lift: 0, lit: '', engine: 1, readout: 0, outDx: 30, outDy: -150 },
    ports: { slot: ['m.slotX', 70, 62], intake: [-420, 0, 80], cartridge: [205, -118, 300], chips: [-210, 206, 12], sign: [-170, -106, 120], out: [392, 70, 88], top: [5, 50, 372] },
    view: { yaw: 45, pitch: 35.264 },
    // Pictures the spike's sheets made of it (scripts/machine-spike/sheets.ts), for the Machines page.
    sheets: { skins: 'renders/machine-spike/penil-drawing-v1/next-token.jpg', review: 'renders/machine-spike/two-ink-riso-v1/weights.jpg' },
    truth: { model, sources, tests },
    parts, enclosure, displays,
  }],
};
writeFileSync(OUT, JSON.stringify(machine, null, 1) + '\n');
console.log('wrote', OUT, JSON.stringify(machine).length, 'bytes');
