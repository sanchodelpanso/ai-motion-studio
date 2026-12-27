// The workbench stage for "Schedule a Month of Content in 30 Minutes" (pilot: S01–S04). Every element's state is a
// pure function of t: seek(t) writes it, nothing animates by itself (no CSS transitions, timers or carried state).
// Copy and colours come from brand.json; every event is keyed to a spoken word in timeline.json (T / TE / S).
// Contract: pilot-brief.md. Camera: one transform on #world; zooms pivot on the point both shots share.

const W = 1920, H = 1080;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const win = (t, a, d) => clamp((t - a) / d);
const E = {
  out: p => 1 - (1 - p) ** 3,
  outQuint: p => 1 - (1 - p) ** 5,
  in: p => p ** 3,
  inOut: p => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  inOutQuart: p => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2),
};
/** A damped spring from 0 to 1 over p in [0, 1] (a small overshoot, settled at 1). */
const spring = (p, k = 5.2, w = 8.5) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-k * p) * Math.cos(w * p));
// One set of motion tokens for the whole film (seconds).
const M = { enter: 0.42, exit: 0.28, move: 1.3, dive: 1.4, pull: 1.5, stagger: 0.04, drop: 0.6 };

// ── time: words ──
let TL, BR;
const bare = w => w.toLowerCase().replace(/[^a-z0-9−]/g, '');
function word(scene, w, nth) {
  const s = TL.scenes.find(x => x.id === scene);
  if (!s) throw new Error(`timeline: no scene "${scene}"`);
  let n = 0;
  for (const it of s.words) if (bare(it[0]) === bare(w) && ++n === nth) return it;
  throw new Error(`timeline: "${w}" #${nth} is not said in ${scene}`);
}
const T = (scene, w, nth = 1) => word(scene, w, nth)[1];
const TE = (scene, w, nth = 1) => word(scene, w, nth)[2];
const S = scene => { const s = TL.scenes.find(x => x.id === scene); return { start: s.start, end: s.end }; };

// ── icons (Lucide paths, 24 × 24) ──
const ICON = {
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  spark: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  quote: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
};
const svg = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24">${ICON[name]}</svg>`;
const KIND_ICON = { hinge: 'alert', lamp: 'award', foam: 'layers', cardboard: 'quote' };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ── the world's layout (world px; each station authored 1:1 at 1440 × 810) ──
const FW = 1440, FH = 810, GAP = 300, FY = 300;
const FX = [0, 1, 2, 3].map(i => i * (FW + GAP));
const WORLD_W = FX[3] + FW, RAIL_Y = FY + FH / 2;
const SLOT = i => ({ x: FX[0] + 48 + i * 344, y: 511, w: 312, h: 452 });
const ROW = i => ({ x: FX[1] + 40, y: FY + 170 + i * 150, w: 300, h: 130 });
const SHOT = {
  desk: { x: WORLD_W / 2, y: 705, s: 1, ay: 540 },
  macro: { x: WORLD_W / 2, y: 690, s: (W - 2 * 64) / WORLD_W, ay: 600 },
  st1: { x: FX[0] + FW / 2, y: FY + FH / 2, s: 1.06, ay: 598 },
  // stations 1 and 2 together: the medium shot the inputs travel in (the full map would leave two thirds empty)
  st12: { x: (FX[0] + FX[1] + FW) / 2, y: 694, s: (W - 2 * 70) / (FX[1] + FW - FX[0]), ay: 600 },
};
// the founder's desk, in screen px at the desk shot (world = screen + DESK)
const DESK = { x: SHOT.desk.x - W / 2, y: SHOT.desk.y - H / 2 };
const D = { tabs: { x: 114, y: 404 }, draft: { x: 626, y: 432, w: 540, h: 400 }, cal: { x: 1238, y: 412, w: 568, h: 480 } };

const $ = (cls, parent, html = '', tag = 'div') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; parent.appendChild(e); return e; };
const place = (e, r) => { e.style.left = `${r.x}px`; e.style.top = `${r.y}px`; if (r.w != null) e.style.width = `${r.w}px`; if (r.h != null) e.style.height = `${r.h}px`; };
const op = (e, v) => { e.style.opacity = v <= 0.001 ? '0' : v >= 0.999 ? '1' : v.toFixed(3); e.style.visibility = v <= 0.001 ? 'hidden' : 'visible'; };

const world = document.getElementById('world');
const hud = document.getElementById('hud');
const stage = document.getElementById('stage');
const R = {}; // element refs
let K = {};   // key times
let EVENTS = [];

function build() {
  const pal = BR.palette;
  for (const [k, v] of Object.entries(pal)) document.documentElement.style.setProperty(`--${k}`, v);

  // rails behind the stations
  const rails = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  rails.setAttribute('class', 'rails abs'); rails.setAttribute('viewBox', `-200 0 ${WORLD_W + 400} 1400`);
  Object.assign(rails.style, { left: '-200px', top: '0px', width: `${WORLD_W + 400}px`, height: '1400px' });
  rails.innerHTML = `<path d="M-120 ${RAIL_Y} H${WORLD_W + 120}" stroke="${pal.grid}" stroke-width="10"/>
    <path class="lit" d="M-120 ${RAIL_Y} H${WORLD_W + 120}" stroke="${pal.accent}" stroke-width="10" pathLength="1" stroke-dasharray="1 1"/>
    ${[0, 1, 2].map(i => `<g class="chev" transform="translate(${FX[i] + FW + GAP / 2 - 45} ${RAIL_Y - 45}) scale(3.75)"><circle cx="12" cy="12" r="11" fill="${pal.ground}" stroke="none"/><path d="m10 17 5-5-5-5" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}`;
  world.appendChild(rails); R.rails = rails;

  // station heads, feet and frames
  R.heads = BR.stations.map((s, i) => { const e = $('shead', world, `<span class="n">${s.num}</span><span class="nm">${esc(s.name)}</span><span class="mins mono">${s.minutes} min</span>`); place(e, { x: FX[i] + 8, y: 146, w: FW - 16 }); return e; });
  // what each station turns out: 4 moments → 12 angles → 24 drafts → 24 posts (from the inputs, angles and channels)
  const outs = [BR.inputs.length, BR.inputs.length * BR.angles.length, BR.inputs.length * BR.angles.length * BR.brand.channels.length, BR.promise.posts];
  R.feet = BR.stations.map((s, i) => {
    const e = $('sfoot mono', world, `<span>${esc(s.verb)}</span><span class="out"><b>${outs[i]}</b> ${esc(s.unit)}</span>`);
    place(e, { x: FX[i] + 8, y: FY + FH + 56, w: FW - 16 });
    return { e, out: e.querySelector('.out'), n: e.querySelector('.out b'), total: outs[i] };
  });
  R.frames = BR.stations.map((s, i) => {
    const f = $('frame card', world, `<div class="bar mono ftxt"><span><b>${s.num}</b> · ${esc(s.name)}</span><span>${esc(s.verb)} · ${s.minutes} min</span></div>`);
    place(f, { x: FX[i], y: FY }); return f;
  });
  R.fbar = $('bar fbar mono ftxt', R.frames[0], `<span>${esc(BR.brand.name)} · ${esc(BR.brand.what)}</span>
    <span class="count">${BR.inputs.map(() => '<i class="pip"></i>').join('')}<span class="lab"><b>0</b> / ${BR.inputs.length} inputs</span></span>`);
  R.pips = [...R.fbar.querySelectorAll('.pip')]; R.countN = R.fbar.querySelector('.count b'); R.count = R.fbar.querySelector('.count');
  // station 1: the slots and the blank prompt (positions in world px, children of the world so cards can travel)
  R.slots = BR.inputs.map((inp, i) => { const e = $('slot mono', world, `<span class="ftxt" style="display:contents">${svg(KIND_ICON[inp.id])}<span>${esc(inp.kind)}</span></span>`); place(e, SLOT(i)); return e; });
  R.prompt = $('prompt card', world, `<span class="label mono">AI prompt</span>${svg('spark', 'spark')}<span class="ptext">${esc(BR.blankPrompt)}<i class="strike"></i></span>`);
  place(R.prompt, { x: FX[0] + FW / 2 - 520, y: FY + FH / 2 - 66 + 20 });
  R.strike = R.prompt.querySelector('.strike');
  R.done = $('done', world, `${svg('check')}<span>${BR.inputs.length} inputs</span>`);
  // station 2: the 3 × 4 matrix with its row slots
  const cw = (FW - 380 - 40 - 32) / 3;
  BR.angles.forEach((a, c) => { const e = $('colh', world, `<span class="ftxt">${esc(a)}</span>`); place(e, { x: FX[1] + 380 + c * (cw + 16) + 4, y: FY + 108 }); (R.colh ??= []).push(e); });
  R.cells = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const e = $('cell', world, `<i class="sk" style="left:22px;top:32px;width:${48 + ((r * 3 + c) * 17) % 30}%"></i><i class="sk lite" style="left:22px;top:72px;width:${70 + ((r * 5 + c * 3) * 7) % 20}%"></i>`);
    place(e, { x: FX[1] + 380 + c * (cw + 16), y: ROW(r).y, w: cw, h: ROW(r).h }); R.cells.push(e);
  }
  R.rowslots = BR.inputs.map((inp, i) => { const e = $('rowslot card', world, `<img src="${inp.photo}" alt=""><span class="ftxt">${esc(inp.kind)}</span>`); place(e, ROW(i)); return e; });
  R.rowghost = BR.inputs.map((_, i) => { const e = $('ghost', world); place(e, ROW(i)); return e; });
  // station 3: two channels, a stack of empty drafts
  R.s3 = [];
  BR.brand.channels.forEach((ch, c) => {
    const x = FX[2] + 48 + c * 684;
    const h = $('colh', world, `<span class="ftxt" style="display:flex;align-items:center;gap:12px"><span class="dot" style="background:${c ? BR.palette.instagram : BR.palette.linkedin}"></span>${esc(ch)}</span>`); place(h, { x, y: FY + 108 }); R.s3.push(h);
    const col = c ? BR.palette.instagram : BR.palette.linkedin;
    for (let r = 0; r < 3; r++) {
      const g = $('ghost', world, `<i class="abs" style="left:28px;top:30px;width:26px;height:26px;border-radius:50%;background:${col}"></i>
        <i class="sk" style="left:72px;top:34px;width:${c ? 38 : 52}%"></i>
        <i class="sk lite" style="left:28px;top:84px;width:${c ? 62 : 86}%"></i><i class="sk lite" style="left:28px;top:122px;width:${c ? 48 : 70}%"></i>
        ${c ? '<i class="sk pic" style="right:24px;top:24px;width:128px;height:128px"></i>' : ''}`);
      place(g, { x, y: FY + 170 + r * 196, w: 660, h: 176 }); R.s3.push(g);
    }
  });
  // station 4: February, two lanes a day
  R.s4 = [];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], dw = (FW - 64 - 6 * 12) / 7;
  days.forEach((d, c) => { const e = $('mono', world, `<span class="ftxt">${d}</span>`); e.classList.add('abs'); Object.assign(e.style, { fontSize: '20px', color: BR.palette.slate }); place(e, { x: FX[3] + 32 + c * (dw + 12) + 6, y: FY + 92 }); R.s4.push(e); });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    const li = BR.month.linkedin.includes(days[c]), ig = BR.month.instagram.includes(days[c]);
    const e = $('cell', world, `<span class="mono ftxt" style="position:absolute;left:14px;top:10px;font-size:20px;color:${BR.palette.slate}">${r * 7 + c + 1}</span>
      ${li ? `<i class="abs" style="left:14px;right:14px;top:56px;height:28px;border-radius:8px;background:${BR.palette.linkedin}26;border:var(--bw,2px) dashed ${BR.palette.linkedin}66"></i>` : ''}
      ${ig ? `<i class="abs" style="left:14px;right:14px;top:96px;height:28px;border-radius:8px;background:${BR.palette.instagram}26;border:var(--bw,2px) dashed ${BR.palette.instagram}66"></i>` : ''}`);
    place(e, { x: FX[3] + 32 + c * (dw + 12), y: FY + 130 + r * 164, w: dw, h: 150 }); R.s4.push(e);
  }

  // S01: tabs, the blank draft, January
  R.tabs = BR.before.tabs.map((title, k) => { const e = $('tab card', world, `${svg('globe', 'globe')}<span class="t">${esc(title)}</span>${svg('x', 'x')}`); return e; });
  R.tabcount = $('tabcount mono', world, '');
  place(R.tabcount, { x: D.tabs.x + DESK.x + 4, y: D.tabs.y + DESK.y - 42 });
  R.draft = $('draft card', world, `<div class="head"><span class="dot" style="background:${BR.palette.linkedin}"></span>${esc(BR.before.draft.title)}<span class="pill mono">Draft</span></div>
    <div class="rule"></div><div class="body"><i class="caret"></i>${esc(BR.before.draft.placeholder)}</div><div class="foot mono">0 words · opened 3 h ago</div>`);
  R.caret = R.draft.querySelector('.caret');
  const cal = BR.before.calendar, first = days.indexOf(cal.firstWeekday.slice(0, 3));
  const weekOf = d => Math.floor((d - 1 + first) / 7);
  let grid = days.map(d => `<div class="wd mono">${d[0]}</div>`).join('') + '<div class="wd mono" style="text-align:right">Posts</div>';
  const nWeeks = weekOf(cal.days) + 1, dead = new Set(cal.deadWeeks.map(([a]) => weekOf(Number(a.slice(8)))));
  for (let w = 0; w < nWeeks; w++) {
    for (let c = 0; c < 7; c++) { const d = w * 7 + c - first + 1; grid += d >= 1 && d <= cal.days ? `<div class="d" data-w="${w}">${d}${cal.posted.includes(d) ? '<i class="pdot"></i>' : ''}</div>` : '<div></div>'; }
    const n = cal.posted.filter(d => weekOf(d) === w).length;
    grid += `<div class="wk mono" data-w="${w}">${n} post${n === 1 ? '' : 's'}</div>`;
  }
  R.cal = $('cal card', world, `<div class="head"><b>${esc(cal.month)}</b><span class="mono">LinkedIn</span></div><div class="grid">${grid}</div>`);
  R.dead = [...dead].map(w => { const e = $('dead', R.cal); e.dataset.w = w; return e; });
  R.deadWeeks = dead;

  // S03/S04: the four input cards (in the world, so they can travel)
  R.inputs = BR.inputs.map((inp, i) => {
    let note = esc(inp.note);
    inp.details.forEach((d, j) => { note = note.replace(esc(d.text), `<span class="hl" data-j="${j}">${esc(d.text)}</span>`); });
    const e = $('input card', world, `<div class="chips abs" style="left:0;right:0;top:0;display:flex;justify-content:center;gap:10px">${inp.details.map(d => `<span class="chip" style="position:relative">${esc(d.chip)}</span>`).join('')}</div>
      <img src="${inp.photo}" alt="${esc(inp.photoAlt)}"><div class="meta mono"><b>${esc(inp.kind)}</b><span>${esc(inp.date)}</span></div><div class="note">${note}</div>`);
    e.querySelector('.chips').style.top = '-26px';
    place(e, SLOT(i));
    return e;
  });

  // HUD: the time chip, title, promise, readout and the 30:00 track
  R.chip = $('timechip abs', hud, `<i class="bg card" style="position:absolute;inset:0;border-radius:28px"></i>${svg('clock', 'clock')}<span class="spent">0h 00m</span><span class="result">${svg('arrow', 'arrow')}<span class="dot" style="background:${BR.palette.linkedin}"></span><b>${esc(BR.before.timeChip.result)}</b></span>`);
  for (const c of R.chip.children) if (!c.classList.contains('bg')) c.style.position = 'relative';
  R.kick = $('chipkick mono', R.chip, `<i class="dot" style="background:${BR.palette.ink}"></i>${esc(BR.brand.name)} · ${esc(BR.before.calendar.month)}`);
  R.title = $('title', hud, esc(BR.title));
  R.promise = $('promise card', hud, `<span>${BR.promise.inputs} real moments</span>${svg('arrow')}<span>${BR.promise.posts} posts</span><i class="sep"></i><span class="soft">${BR.promise.minutes} min</span>`);
  R.readout = $('readout', hud, `<span class="cur">00:00</span><span class="of"> / ${esc(BR.track.length)}</span>`);
  R.track = $('track', hud);
  const total = BR.stations.reduce((a, s) => a + s.minutes, 0), gap = 8, usable = 1792 - gap * 3;
  let x = 0;
  R.segs = BR.stations.map((s, i) => {
    const w = usable * s.minutes / total;
    const seg = $('seg', R.track, '<i></i>'); seg.style.left = `${x}px`; seg.style.width = `${w}px`;
    const lab = $('seglab mono', R.track, `${s.num} ${esc(s.name)}`); lab.style.left = `${x}px`;
    const mk = $('segmark mono', R.track, esc(s.trackEnd)); mk.style.left = `${x}px`; mk.style.width = `${w}px`;
    x += w + gap;
    return { seg, fill: seg.firstChild, lab, mk, w };
  });
}

function measure() {
  // after fonts load: widths the motion depends on
  const c = R.chip, spent = c.querySelector('.spent'), result = c.querySelector('.result');
  K.chipW1 = c.offsetWidth; K.chipH = c.offsetHeight;
  K.chipW0 = K.chipW1 - result.offsetWidth - 28;
  K.spentDX = spent.offsetLeft + spent.offsetWidth / 2; K.spentDY = spent.offsetTop + spent.offsetHeight / 2;
  const cur = R.readout.querySelector('.cur').getBoundingClientRect();
  K.curX = cur.left + cur.width / 2; K.curY = cur.top + cur.height / 2;
  K.spentScale = 30 / 124;
  K.titleW = R.title.offsetWidth;
  K.promiseW = R.promise.offsetWidth;
  K.strikeW = R.prompt.querySelector('.ptext').offsetWidth + 12;
  K.doneW = R.done.offsetWidth; K.doneH = R.done.offsetHeight;
  // the dead weeks' hatching sits over their row
  for (const d of R.dead) {
    const cells = [...R.cal.querySelectorAll(`.d[data-w="${d.dataset.w}"]`)];
    const a = cells[0], b = cells[cells.length - 1];
    Object.assign(d.style, { left: `${a.offsetLeft - 4}px`, top: `${a.offsetTop - 3}px`, width: `${b.offsetLeft + b.offsetWidth - a.offsetLeft + 8}px`, height: `${a.offsetHeight + 6}px`,
      background: `repeating-linear-gradient(135deg, ${BR.palette.grid} 0 2px, transparent 2px 10px), rgba(229,227,220,.45)` });
  }
}

function keys() {
  K.post = T('one-post', 'post');
  K.first = Math.min(T('one-post', 'month'), T('one-post', 'tabs'), T('one-post', 'blank')); K.minutesEnd = TE('one-post', 'minutes');
  K.tabs = T('one-post', 'tabs'); K.blank = T('one-post', 'blank'); K.month = T('one-post', 'month'); K.weeks = T('one-post', 'weeks');
  K.fold = T('four-in', 'system'); K.title = T('four-in', '4'); K.p24 = T('four-in', '24'); K.t30 = T('four-in', '30');
  K.stations = T('four-in', 'stations');
  K.dive = T('capture', 'station'); K.pBlank = T('capture', 'blank'); K.things = T('capture', 'things');
  K.cards = ['hinge', 'lamp', 'foam', 'opinion'].map(w => T('capture', w));
  K.something = T('real-detail', 'something'); K.pull = T('real-detail', 'detail');
  K.travel = i => K.pull + 0.55 + i * 0.14;
  K.arrive = K.travel(BR.inputs.length - 1) + 1.25;
  K.end = Math.max(S('real-detail').end, K.arrive + 1.6);
  // the order the real details light in: every input's details, left to right
  K.details = BR.inputs.flatMap((inp, i) => inp.details.map((d, j) => ({ i, j })));
  K.these = T('real-detail', 'these') ?? K.something - 0.5;
  K.hl = n => K.these + n * 0.4;
  EVENTS = [
    { t: 0, kind: 'tick', label: 'time chip rolls' }, { t: K.post, kind: 'snap', label: '→ 1 post' },
    { t: K.tabs, kind: 'tick', label: 'tabs pile in' }, { t: K.month, kind: 'tick', label: 'January' },
    { t: K.blank, kind: 'type', label: 'caret' }, { t: K.weeks, kind: 'tick', label: 'dead weeks' },
    { t: K.fold, kind: 'whoosh', label: 'the fold' }, { t: K.title, kind: 'snap', label: 'title locks' },
    { t: K.p24, kind: 'tick', label: 'promise' }, { t: K.t30, kind: 'snap', label: '30:00 track locks' },
    ...BR.stations.map((s, i) => ({ t: K.stations + i * 0.25, kind: 'tick', label: `station ${s.num} lights` })),
    { t: K.dive, kind: 'whoosh', label: 'dive into station 1' }, { t: K.pBlank, kind: 'tick', label: 'prompt struck' },
    ...K.cards.map((t, i) => ({ t, kind: 'tick', label: `${BR.inputs[i].id} drops in` })),
    ...K.details.map((d, n) => ({ t: K.hl(n), kind: 'tick', label: `detail ${BR.inputs[d.i].details[d.j].chip}` })),
    { t: K.pull, kind: 'whoosh', label: 'pull back' },
    ...BR.inputs.map((inp, i) => ({ t: K.travel(i) + 1.25, kind: 'snap', label: `${inp.id} reaches station 2` })),
  ].sort((a, b) => a.t - b.t);
}

// ── camera ──
function zoomMix(a, b, p) {
  const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), p)), ay = lerp(a.ay, b.ay, p);
  if (Math.abs(a.s - b.s) < 1e-3) return { s, x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p), ay };
  // the world point both shots show at the same screen point stays put: a pure zoom about it
  const Fx = (a.x * a.s - b.x * b.s) / (a.s - b.s), Sx = W / 2 + (Fx - a.x) * a.s;
  const Fy = (b.ay - a.ay + a.y * a.s - b.y * b.s) / (a.s - b.s), Sy = a.ay + (Fy - a.y) * a.s;
  return { s, x: Fx - (Sx - W / 2) / s, y: Fy - (Sy - ay) / s, ay };
}
const deskAt = t => ({ ...SHOT.desk, s: 1 + 0.05 * clamp(t / K.fold) });
const macroAt = t => ({ ...SHOT.macro, x: SHOT.macro.x + 22 * Math.sin(t * 0.23), s: SHOT.macro.s * (1 + 0.008 * Math.sin(t * 0.31)) });
const st12At = t => ({ ...SHOT.st12, x: SHOT.st12.x + 14 * Math.sin(t * 0.27), s: SHOT.st12.s * (1 + 0.006 * Math.sin(t * 0.33)) });
const st1At = t => ({ ...SHOT.st1, s: SHOT.st1.s * (1 + 0.02 * win(t, K.dive + M.dive, K.pull - K.dive - M.dive)) });
function camAt(t) {
  if (t < K.fold) return deskAt(t);
  if (t < K.fold + M.move) return zoomMix(deskAt(K.fold), macroAt(K.fold + M.move), E.inOut(win(t, K.fold, M.move)));
  if (t < K.dive) return macroAt(t);
  if (t < K.dive + M.dive) return zoomMix(macroAt(K.dive), st1At(K.dive + M.dive), E.inOutQuart(win(t, K.dive, M.dive)));
  if (t < K.pull) return st1At(t);
  if (t < K.pull + M.pull) return zoomMix(st1At(K.pull), st12At(K.pull + M.pull), E.inOutQuart(win(t, K.pull, M.pull)));
  return st12At(t);
}
const toScreen = (c, x, y) => ({ x: W / 2 + (x - c.x) * c.s, y: c.ay + (y - c.y) * c.s });

// ── seek ──
function seek(t) {
  const c = camAt(t), pal = BR.palette;
  const tx = W / 2 - c.x * c.s, ty = c.ay - c.y * c.s;
  world.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${c.s.toFixed(5)})`;
  const st = stage.style;
  st.setProperty('--g1', `${(40 * c.s).toFixed(3)}px`); st.setProperty('--g2', `${(200 * c.s).toFixed(3)}px`);
  st.setProperty('--gx', `${tx.toFixed(2)}px`); st.setProperty('--gy', `${ty.toFixed(2)}px`);
  st.setProperty('--a1', (0.045 * clamp((40 * c.s - 9) / 14)).toFixed(4)); st.setProperty('--a2', (0.07).toFixed(3));

  const fold = win(t, K.fold, M.move), foldE = E.inOut(fold);

  // ── S01: the time chip (screen space, pushed with the desk camera until the fold) ──
  {
    const roll = E.out(win(t, 0.05, K.minutesEnd - 0.05)), mins = Math.round(190 * roll);
    R.chip.querySelector('.spent').textContent = `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
    const res = E.out(win(t, K.post, M.enter)), w = lerp(K.chipW0, K.chipW1, res);
    const resEl = R.chip.querySelector('.result');
    op(resEl, res); resEl.style.transform = `translateX(${lerp(-24, 0, res)}px)`;
    const settle = E.inOut(win(t, K.first - 0.35, 0.7));
    const cy = lerp(H / 2, 262, settle);
    const s0 = deskAt(Math.min(t, K.fold)).s * lerp(1.45, 1, settle);
    const deskX = W / 2, deskY = H / 2 + (cy - H / 2) * s0;
    // the fold: the spent time flies to the readout and becomes it
    const fx = lerp(deskX - w / 2 * s0 + K.spentDX * s0, K.curX, foldE), fy = lerp(deskY - K.chipH / 2 * s0 + K.spentDY * s0, K.curY, foldE);
    const fs = lerp(s0, K.spentScale, foldE);
    R.chip.style.width = `${w}px`;
    R.chip.style.transformOrigin = '0 0';
    R.chip.style.transform = `translate(${(fx - K.spentDX * fs).toFixed(2)}px, ${(fy - K.spentDY * fs).toFixed(2)}px) scale(${fs.toFixed(4)})`;
    op(R.chip.querySelector('.bg'), 1 - E.out(win(fold, 0, 0.45)));
    for (const sel of ['.clock', '.result']) if (fold > 0) op(R.chip.querySelector(sel), Math.min(sel === '.result' ? res : 1, 1 - win(fold, 0, 0.35)));
    op(R.chip, 1 - win(fold, 0.78, 0.22));
    op(R.chip.querySelector('.clock'), fold > 0 ? 1 - win(fold, 0, 0.35) : 1);
    op(R.kick, E.out(win(t, 0.15, M.enter)) * (1 - win(fold, 0, 0.3)));
  }
  // tabs pile in, staggered; at the fold they shrink into station 1's four slots
  R.tabs.forEach((e, k) => {
    const a = K.tabs + k * M.stagger, p = E.out(win(t, a, M.enter));
    const rot = (((k * 37) % 7) - 3) * 0.55, jx = ((k * 53) % 5) * 9;
    const home = { x: D.tabs.x + DESK.x + jx, y: D.tabs.y + DESK.y + k * 46 };
    const j = Math.floor(k * BR.inputs.length / R.tabs.length), s = SLOT(j);
    const fp = E.inOut(win(t, K.fold + k * 0.015, M.move * 0.85));
    const x = lerp(home.x + lerp(-36, 0, p), s.x + s.w / 2 - 220, fp), y = lerp(home.y, s.y + s.h / 2 - 29, fp);
    place(e, { x, y });
    e.style.transform = `rotate(${lerp(rot, 0, fp)}deg) scale(${lerp(1, 0.62, fp)})`;
    e.style.transformOrigin = '50% 50%';
    op(e, p * (1 - win(fp, 0.72, 0.28)));
    e.style.zIndex = 20 + k;
  });
  const tabsShown = R.tabs.filter((_, k) => t >= K.tabs + k * M.stagger).length;
  R.tabcount.textContent = `${tabsShown} tabs open`;
  op(R.tabcount, E.out(win(t, K.tabs, M.enter)) * (1 - win(fold, 0, 0.3)));
  // the blank draft and January, which become stations 3 and 4
  const morph = (e, from, to, appear, inner) => {
    const p = E.out(win(t, appear, M.enter));
    const r = { x: lerp(from.x + DESK.x, to.x, foldE), y: lerp(from.y + DESK.y + lerp(24, 0, p), to.y, foldE), w: lerp(from.w, to.w, foldE), h: lerp(from.h, to.h, foldE) };
    place(e, r); e.style.borderRadius = `${lerp(14, 28, foldE)}px`;
    op(e, p * (1 - win(fold, 0.82, 0.18)));
    for (const ch of e.children) if (inner(ch)) op(ch, 1 - win(fold, 0, 0.3));
  };
  morph(R.draft, D.draft, { x: FX[2], y: FY, w: FW, h: FH }, K.blank, () => true);
  R.caret.style.opacity = Math.floor((t - K.blank) / 0.53) % 2 === 0 ? '1' : '0.05';
  morph(R.cal, D.cal, { x: FX[3], y: FY, w: FW, h: FH }, K.month, ch => !ch.classList.contains('dead'));
  R.dead.forEach((d, n) => {
    const p = E.out(win(t, K.weeks + n * 0.22, M.enter));
    d.style.clipPath = `inset(0 ${((1 - p) * 100).toFixed(2)}% 0 0)`;
    op(d, 1 - win(fold, 0, 0.3));
  });
  for (const wk of R.cal.querySelectorAll('.wk')) if (R.deadWeeks.has(Number(wk.dataset.w))) wk.style.color = t >= K.weeks ? pal.ink : pal.slate;
  for (const d of R.cal.querySelectorAll('.d')) if (R.deadWeeks.has(Number(d.dataset.w))) d.style.color = t >= K.weeks ? pal.muted : pal.ink;

  // ── S02: the stations appear; title, promise, track; rails light ──
  R.frames.forEach((f, i) => op(f, i === 0 ? win(fold, 0.3, 0.35) : i === 1 ? win(fold, 0.25, 0.35) : win(fold, 0.8, 0.2)));
  // dashed lines keep about 1 px on screen at every zoom
  world.style.setProperty('--bw', `${Math.max(2, 1.15 / c.s).toFixed(2)}px`);
  const atMacro = clamp((0.72 - c.s) / 0.14);
  world.style.setProperty('--ftxt', (1 - clamp((0.8 - c.s) / 0.18)).toFixed(3));
  R.heads.forEach((h, i) => {
    const lit = E.out(win(t, K.stations + i * 0.25, M.enter));
    op(h, win(fold, 0.55, 0.3) * atMacro);
    h.querySelector('.n').style.color = lit > 0.5 ? pal.accent : pal.muted;
    h.querySelector('.nm').style.color = lit > 0.5 ? pal.ink : pal.slate;
  });
  R.feet.forEach((f, i) => {
    const lit = win(t, K.stations + i * 0.25, 0.7);
    op(f.e, win(fold, 0.55, 0.3) * lerp(0.6, 1, E.out(lit)) * atMacro);
    op(f.out, E.out(win(lit, 0, 0.4)));
    f.n.textContent = String(Math.round(f.total * E.out(lit)));
  });
  const railP = E.inOut(win(t, K.stations, 0.25 * 3 + 0.6));
  R.rails.querySelector('.lit').setAttribute('stroke-dashoffset', String(1 - railP));
  op(R.rails, win(fold, 0.6, 0.4));
  R.rails.querySelectorAll('.chev').forEach((g, i) => { g.setAttribute('stroke', E.out(win(t, K.stations + (i + 0.6) * 0.25, M.enter)) > 0.5 ? pal.accent : pal.muted); g.style.opacity = atMacro.toFixed(3); });
  // station 1's slots (dimmed while the prompt is up), station 2's matrix, stations 3 and 4
  const promptIn = E.out(win(t, K.dive + 0.45, M.enter)), promptOut = E.in(win(t, K.things, M.exit));
  R.slots.forEach((e, i) => {
    const back = E.out(win(t, K.things + 0.15 + i * 0.06, M.enter));
    const away = E.inOut(win(t, K.dive, 0.4));
    op(e, win(fold, 0.5, 0.3) * lerp(1, back, away) * (1 - win(t, K.cards[i], 0.25)));
    e.style.transform = `translateY(${(lerp(0, 1 - back, away) * 14).toFixed(2)}px)`;
  });
  for (const e of [...R.cells, ...R.colh]) op(e, win(fold, 0.35, 0.35));
  for (const e of [...R.s3, ...R.s4]) op(e, win(fold, 0.72, 0.25));
  // title: locks on "4", tucks top-left on "stations"
  {
    const p = E.out(win(t, K.title, M.enter + 0.1)), tuck = E.inOut(win(t, K.stations, 0.8));
    const x0 = W / 2 - K.titleW / 2, y0 = 196, k = lerp(1, 30 / 64, tuck);
    R.title.style.transform = `translate(${lerp(x0, 64, tuck).toFixed(2)}px, ${(lerp(y0 + lerp(18, 0, p), 22, tuck)).toFixed(2)}px) scale(${k.toFixed(4)})`;
    op(R.title, p);
    const pp = E.out(win(t, K.p24, M.enter)), pout = win(t, K.dive, M.exit);
    place(R.promise, { x: W / 2 - K.promiseW / 2, y: 846 + lerp(16, 0, pp) - pout * 12 });
    op(R.promise, pp * (1 - pout));
  }
  // the readout (the chip lands as it) and the 30:00 track
  {
    op(R.readout, win(fold, 0.75, 0.25));
    op(R.readout.querySelector('.of'), E.out(win(t, K.t30, M.enter)));
    const work = 300 * clamp((t - K.dive) / (K.arrive - K.dive));
    R.readout.querySelector('.cur').textContent = `${String(Math.floor(work / 60)).padStart(2, '0')}:${String(Math.floor(work % 60)).padStart(2, '0')}`;
    R.segs.forEach((s, i) => {
      const p = E.outQuint(win(t, K.t30 + i * 0.08, 0.6));
      s.seg.style.transformOrigin = '0 50%'; s.seg.style.transform = `scaleX(${p.toFixed(4)})`;
      op(s.seg, p > 0 ? 1 : 0);
      op(s.lab, E.out(win(t, K.t30 + 0.2 + i * 0.08, M.enter))); op(s.mk, E.out(win(t, K.t30 + 0.3 + i * 0.08, M.enter)));
      const fill = i === 0 ? clamp((t - K.dive) / (K.arrive - K.dive)) : 0;
      s.fill.style.width = `${(fill * 100).toFixed(2)}%`;
      const active = i === 0 ? t >= K.dive && t < K.arrive : i === 1 ? t >= K.arrive : false;
      s.lab.style.color = active ? pal.accent : t >= K.dive && i === 0 ? pal.ink : pal.slate;
      s.lab.style.fontWeight = active ? '600' : '400';
    });
  }

  // ── S03: the blank prompt, struck; the four inputs drop in ──
  {
    place(R.prompt, { x: FX[0] + FW / 2 - 520, y: FY + FH / 2 - 66 + 20 + lerp(20, 0, promptIn) - promptOut * 24 });
    op(R.prompt, promptIn * (1 - promptOut));
    R.strike.style.width = `${(K.strikeW * E.inOut(win(t, K.pBlank, 0.45))).toFixed(1)}px`;
    R.prompt.querySelector('.ptext').style.color = t >= K.pBlank + 0.3 ? pal.muted : pal.slate;
  }
  R.inputs.forEach((e, i) => {
    const a = K.cards[i], p = win(t, a, M.drop), sp = spring(p);
    const home = SLOT(i);
    // S04: the real details light, each with its chip
    e.querySelectorAll('.hl').forEach(hl => {
      const n = K.details.findIndex(d => d.i === i && d.j === Number(hl.dataset.j)), q = E.out(win(t, K.hl(n), 0.4));
      hl.style.backgroundSize = `${(q * 100).toFixed(2)}% 0.5em`; hl.style.backgroundPosition = '0 88%';
    });
    e.querySelectorAll('.chip').forEach((ch, j) => {
      const n = K.details.findIndex(d => d.i === i && d.j === j), q = win(t, K.hl(n) + 0.08, 0.5);
      ch.style.transform = `translateY(${lerp(10, 0, E.out(q)).toFixed(2)}px) scale(${lerp(0.6, 1, spring(q)).toFixed(4)})`;
      op(ch, E.out(win(q, 0, 0.4)));
    });
    // S04: off along the rail into station 2's row slot
    const tv = E.inOut(win(t, K.travel(i), 1.25)), to = ROW(i);
    const P0 = { x: home.x + home.w / 2, y: home.y + home.h / 2 }, P3 = { x: to.x + to.w / 2, y: to.y + to.h / 2 };
    const C1 = { x: FX[0] + FW + 40, y: lerp(P0.y, RAIL_Y, 0.85) }, C2 = { x: FX[1] - 80, y: lerp(RAIL_Y, P3.y, 0.7) };
    const u = tv, v = 1 - u;
    const bx = v ** 3 * P0.x + 3 * v * v * u * C1.x + 3 * v * u * u * C2.x + u ** 3 * P3.x;
    const by = v ** 3 * P0.y + 3 * v * v * u * C1.y + 3 * v * u * u * C2.y + u ** 3 * P3.y;
    const sc = lerp(1, 0.27, E.out(tv)) * lerp(0.97, 1, sp);
    place(e, { x: bx - home.w / 2, y: by - home.h / 2 - (1 - sp) * 56 });
    e.style.transform = `scale(${sc.toFixed(4)})`;
    e.style.zIndex = 40 + i;
    op(e, E.out(win(p, 0, 0.35)) * (1 - win(tv, 0.86, 0.14)));
    op(R.rowslots[i], win(tv, 0.82, 0.18));
    op(R.rowghost[i], win(fold, 0.35, 0.35) * (1 - win(tv, 0.82, 0.18)));
  });
  // station 1's counter: a pip per input that has landed
  {
    const n = K.cards.filter(a => t >= a + M.drop * 0.45).length;
    R.countN.textContent = String(n);
    R.pips.forEach((pp, i) => { pp.style.background = i < n ? pal.accent : pal.hairline; });
    R.count.style.color = n === BR.inputs.length ? pal.accent : pal.slate;
  }
  // station 1 after the inputs leave
  place(R.done, { x: FX[0] + FW / 2 - K.doneW / 2, y: FY + FH / 2 - K.doneH / 2 + 20 });
  op(R.done, E.out(win(t, K.travel(BR.inputs.length - 1) + 0.6, M.enter)));
}

// ── boot ──
async function load() {
  const get = f => fetch(f, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
  [BR, TL] = await Promise.all([get('brand.json'), get('timeline.json')]);
  build();
  keys();
  await Promise.all([
    document.fonts.load('600 64px Inter'), document.fonts.load('400 24px Inter'),
    document.fonts.load('600 30px "JetBrains Mono"'), document.fonts.load('400 18px "JetBrains Mono"'), document.fonts.load('500 18px "JetBrains Mono"'),
  ]);
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  measure();
  seek(0);
}
const ready = load();
window.__stage = {
  get duration() { return K.end ?? 0; },
  ready,
  seek: t => seek(Math.max(0, t)),
  events: () => EVENTS.slice(),
};
ready.then(() => {
  const q = new URLSearchParams(location.search);
  if (q.has('t')) seek(Number(q.get('t')));
  if (q.has('play')) { const t0 = performance.now() - Number(q.get('t') ?? 0) * 1000; const loop = () => { seek((performance.now() - t0) / 1000 % K.end); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}).catch(e => { document.body.innerHTML = `<pre style="padding:40px;font:20px monospace;color:#C93B3B">${esc(e.stack || e)}</pre>`; console.error(e); });
