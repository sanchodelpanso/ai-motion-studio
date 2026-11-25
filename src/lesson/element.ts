// <lesson-player src="lessons/x.json">: one lesson on a page. Steps hold, the take plays between them, and the knobs
// are live within them: the learner's hand sets the channels it owns, the lesson's clock the rest. It draws only when
// something moves (a knob easing, the camera travelling, a model landing) and not at all while scrolled out of view.
// It reports what happens as `lesson-event`s (bubbling, through shadow roots): ready, step-started, input, attempt,
// step-passed, completed, hint, hotspot, cta, reset. Attributes: src; url-state (open where the address says:
// ?step=dial&aperture=f/11); fresh (ignore saved progress); reduced-motion (as if the system asked for less motion).
// For the studio's Lesson workspace: jump() opens any step in any state, where says where the learner is, and
// describeAt() names what is under a point.
import { Stage, type StageModule } from './stage.ts';
import { Sound } from './sound.ts';
import { STAGE, UI } from './ui.ts';
import type { Goal, Lesson, LessonEventDetail, LessonEventType, State, Step } from './types.ts';

/** cubic-bezier(x1, y1, x2, y2) as CSS has it: progress over time. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const fx = (t: number) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const fy = (t: number) => 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;
  return (x: number) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) { const v = fx(t); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return fy(t);
  };
}
// the design system's motion: a detent's snap and the blades' change are a small physical spring (180 ms); without
// motion, a plain ease out (120 ms) and dissolves in place of camera moves
const SPRING = bezier(.34, 1.56, .64, 1), EASE_OUT = bezier(0, 0, .2, 1);
const systemReduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Further than this (seconds of the take) from where the camera is, a step is reached by a dissolve, not a move. */
const FAR = 1.7;

async function loadAssets(assets: Record<string, string>, root: URL) {
  const g = globalThis as { __ASSETS?: Record<string, { img: HTMLImageElement; w: number; h: number }> };
  g.__ASSETS ??= {};
  await Promise.all(Object.entries(assets).map(async ([id, path]) => {
    const img = new Image(); img.src = new URL(path, root).href;
    try { await img.decode(); g.__ASSETS![id] = { img, w: img.naturalWidth, h: img.naturalHeight }; } catch { console.warn(`[lesson] picture "${id}" did not load (${img.src})`); }
  }));
}
/** The type the parts print with, loaded before they build (a canvas never draws again when a font arrives late). */
async function fontsReady() {
  if (!document.fonts?.load) return;
  const wait = Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 16px "Lesson Jakarta"`)));
  await Promise.race([wait, new Promise(r => setTimeout(r, 1500))]);
}

export class LessonPlayer extends HTMLElement {
  lesson: Lesson | null = null;
  state!: State;
  ui: UI | null = null;
  stage: Stage | null = null;
  readonly sound = new Sound();
  /** Every event sent, in order (what an LMS would have been told). */
  readonly log: LessonEventDetail[] = [];
  readonly stats = { frames: 0, evaluations: 0 };
  restoredFrom: 'fresh' | 'saved' | 'url' = 'fresh';

  private t = 0;
  private target = 0;
  private speed = 1;
  private shown: Record<string, number> = {};
  private springs = new Map<string, { from: number; to: number; start: number; dur: number; ease: (x: number) => number }>();
  private dragging = new Set<string>();
  private queued = 0;
  private last = 0;
  private pending = false;
  private onScreen = true;
  private dissolving = false;
  private holdTimer = 0;
  private lastAttempt: Record<string, number> = {};
  private wheelAcc = 0;
  private wheelAt = 0;
  private openPinId: string | null = null;
  private born = performance.now();
  private loading = false;
  private observers: { disconnect(): void }[] = [];

  connectedCallback() { if (!this.loading) { this.loading = true; this.load().catch(e => { console.error('[lesson]', e); this.textContent = `The lesson did not load: ${(e as Error).message}`; }); } }
  disconnectedCallback() { this.dispose(); }

  private get key() { return `lesson-player:${this.lesson?.id}`; }
  private reduced() { return this.hasAttribute('reduced-motion') || systemReduced(); }
  private index() { return Math.max(0, this.lesson!.steps.findIndex(s => s.id === this.state.step)); }
  private step(): Step { return this.lesson!.steps[this.index()]; }
  /** The furthest step the learner may open: the first whose task is not done yet. */
  private reach() { const s = this.lesson!.steps; for (let i = 0; i < s.length; i++) if (s[i].goal && !this.state.passed.includes(s[i].id)) return i; return s.length - 1; }
  private canNext() { const i = this.index(), s = this.step(); return i < this.lesson!.steps.length - 1 && (!s.goal || this.state.passed.includes(s.id)); }

  /** The lesson handed over whole, with the address its paths are relative to, in place of fetching `src` (the studio). */
  given: { lesson: Lesson; base: string } | null = null;

  private async load() {
    let src: URL, lesson: Lesson;
    if (this.given) { src = new URL(this.given.base); lesson = this.given.lesson; }
    else {
      src = new URL(this.getAttribute('src') ?? '', document.baseURI);
      const res = await fetch(src);
      if (!res.ok) throw new Error(`${src.pathname}: ${res.status}`);
      lesson = await res.json() as Lesson;
    }
    this.lesson = lesson;
    const root = new URL(lesson.root ?? './', src);
    const [mod] = await Promise.all([import(/* @vite-ignore */ new URL(lesson.stage.module, src).href) as Promise<{ default: StageModule }>, loadAssets(lesson.assets ?? {}, root), fontsReady()]);
    const ui = this.ui = new UI(this, lesson, {
      next: () => { if (this.canNext()) this.go(this.index() + 1, true); },
      back: () => this.go(this.index() - 1, true),
      go: i => this.go(i, true),
      mute: () => { this.sound.setMuted(!this.sound.muted); ui.setMuted(this.sound.muted); },
      reset: () => this.reset(),
      cta: id => this.emit('cta', { id }),
      knob: (name, i) => this.setKnob(name, i, 'input'),
      drag: (name, on) => { if (on) this.dragging.add(name); else { this.dragging.delete(name); this.armHold(); } },
      enter: () => { if (this.canNext()) this.go(this.index() + 1, true); },
      pin: id => this.openPin(id),
      click: (x, y) => this.clickView(x, y),
      wheel: (x, y, dy) => this.wheelView(x, y, dy),
      press: () => this.sound.unlock(),
      hint: () => this.emit('hint'),
    });
    ui.setMuted(this.sound.muted);
    this.state = this.restore();
    for (const [name, k] of Object.entries(lesson.knobs)) this.shown[name] = (this.state.knobs[name] ?? 0) / (k.stops.length - 1);
    try {
      this.stage = new Stage(ui.canvas, mod.default, lesson, root, () => this.invalidate());
    } catch (e) {
      console.warn('[lesson] no 3D:', e);
      ui.nav(this.index(), this.state, this.reach());
      ui.noWebGL();
      this.emit('ready', { webgl: false });
      return;
    }
    const resize = new ResizeObserver(() => this.fit()); resize.observe(this);
    const io = new IntersectionObserver(es => {
      const on = es[es.length - 1].isIntersecting, was = this.onScreen;
      this.onScreen = on;
      if (on && !was && this.pending) { this.pending = false; this.invalidate(); }
    });
    io.observe(this);
    this.observers.push(resize, io);
    this.fit();
    const i = this.index();
    if (this.restoredFrom === 'fresh') { this.t = 0; this.show(i, 1, false); this.moveTo(lesson.steps[i].at, false); }
    else { this.t = this.target = lesson.steps[i].at; this.show(i, 1, true); }
    this.emit('ready', { webgl: true, restored: this.restoredFrom });
    this.invalidate();
  }

  private fresh(): State {
    const L = this.lesson!;
    return { v: 1, step: L.steps[0].id, knobs: Object.fromEntries(Object.entries(L.knobs).map(([n, k]) => [n, Math.max(0, k.stops.indexOf(k.start ?? k.stops[0]))])), passed: [], visited: {}, attempts: {}, started: Date.now() };
  }
  private restore(): State {
    const L = this.lesson!;
    if (this.hasAttribute('url-state')) {
      const q = new URLSearchParams(location.search), id = q.get('step'), i = L.steps.findIndex(s => s.id === id);
      if (i >= 0) {
        const s = this.fresh(); s.step = id!;
        s.passed = L.steps.slice(0, i).filter(x => x.goal).map(x => x.id);
        for (const [n, k] of Object.entries(L.knobs)) { const j = k.stops.indexOf(q.get(n) ?? ''); if (j >= 0) s.knobs[n] = j; }
        this.restoredFrom = 'url';
        return s;
      }
    }
    if (!this.hasAttribute('fresh')) {
      try {
        const saved = JSON.parse(localStorage.getItem(this.key) ?? 'null') as State | null;
        if (saved?.v === 1 && L.steps.some(s => s.id === saved.step)) { this.restoredFrom = 'saved'; return saved; }
      } catch { /* storage off or spoilt */ }
    }
    this.restoredFrom = 'fresh';
    return this.fresh();
  }
  private save() { if (this.restoredFrom === 'url') return; try { localStorage.setItem(this.key, JSON.stringify(this.state)); } catch { /* storage off */ } }

  /** Start again: saved progress forgotten, back to the first step's opening. */
  reset() {
    if (!this.lesson) return;
    try { localStorage.removeItem(this.key); } catch { /* storage off */ }
    this.restoredFrom = 'fresh';
    this.state = this.fresh(); this.lastAttempt = {};
    for (const name of Object.keys(this.lesson.knobs)) this.setKnob(name, this.state.knobs[name], 'set');
    this.emit('reset');
    this.show(0, -1, false);
    this.moveTo(this.lesson.steps[0].at, true);
    this.ui?.focusControl();
  }

  private show(index: number, dir: number, restoring: boolean) {
    const L = this.lesson!, step = L.steps[index];
    this.state.step = step.id;
    clearTimeout(this.holdTimer);
    const passed = this.state.passed.includes(step.id);
    // a step's starting values, only while its task is open: going back to a step done keeps the learner's own
    if (!restoring && !passed && step.set) for (const [n, v] of Object.entries(step.set)) { const j = L.knobs[n]?.stops.indexOf(v) ?? -1; if (j >= 0) this.setKnob(n, j, 'set'); }
    this.ui!.show(step, index, dir, this.state, passed);
    this.ui!.nav(index, this.state, this.reach());
    if (!passed && step.goal?.kind === 'visited') { const n = (this.state.visited[step.id] ?? []).length; this.ui!.progress(`${n} of ${step.goal.count} stops`); }
    this.openPinId = null;
    this.save();
    this.emit('step-started', { index, title: step.title });
    this.ui!.announce(`Step ${index + 1} of ${L.steps.length}: ${step.title}. ${step.prompt ?? ''}`, true);
  }

  private go(index: number, focus: boolean) {
    const L = this.lesson!, from = this.index();
    if (index === from || index < 0 || index >= L.steps.length || index > this.reach()) return;
    this.show(index, index > from ? 1 : -1, false);
    this.moveTo(L.steps[index].at, true);
    if (focus) requestAnimationFrame(() => this.ui?.focusControl());
  }

  /**
   * The take's clock to `at`: played there (backwards too) when it is near; a move already going the same way speeds
   * up to arrive in about the time of one; far, or without motion, a dissolve.
   */
  private moveTo(at: number, allowDissolve: boolean) {
    const moving = this.t !== this.target, same = Math.sign(at - this.t) === Math.sign(this.target - this.t);
    if (this.reduced() || (allowDissolve && !(moving && same) && Math.abs(at - this.t) > FAR)) {
      this.ui!.freeze();
      this.t = this.target = at;
      this.dissolving = true;
    } else {
      this.target = at;
      this.speed = moving && same ? Math.max(1, Math.abs(at - this.t) / 1.2) : 1;
    }
    this.invalidate();
  }

  private setKnob(name: string, index: number, source: 'input' | 'set') {
    const k = this.lesson!.knobs[name], n = k.stops.length;
    index = Math.max(0, Math.min(n - 1, Math.round(index)));
    const prev = this.state.knobs[name] ?? 0;
    if (source === 'input' && index === prev) return;
    this.state.knobs[name] = index;
    const to = index / (n - 1), from = this.shown[name] ?? to;
    const less = this.reduced();
    this.springs.set(name, { from, to, start: performance.now(), dur: less ? 120 : 180, ease: less ? EASE_OUT : SPRING });
    this.ui?.setKnob(name, index);
    if (source === 'input') {
      this.sound.clicks(Math.abs(index - prev));
      this.emit('input', { knob: name, value: k.stops[index], from: k.stops[prev] });
      const zone = index <= 2 ? 'Wide opening, lots of light.' : index >= 6 ? 'Small opening, little light.' : 'A middle opening.';
      this.ui?.announce(`${k.label} set to ${k.stops[index]}. ${zone}`);
      this.onInput(name, index);
    }
    this.save();
    this.invalidate();
  }

  private onInput(name: string, index: number) {
    const step = this.step(), g = step.goal;
    if (!g || g.knob !== name || this.state.passed.includes(step.id)) return;
    this.ui!.prompt(step.prompt ?? '');
    if (g.kind === 'visited') {
      const v = this.state.visited[step.id] ??= [];
      if (!v.includes(index)) v.push(index);
      this.ui!.progress(`${Math.min(v.length, g.count)} of ${g.count} stops`);
      if (v.length >= g.count) this.pass(step);
    } else this.armHold();
  }
  /** An equals task is judged once the value has stayed put for its hold: passing through the answer does not count. */
  private armHold() {
    const step = this.step(), g = step.goal;
    if (g?.kind !== 'equals' || this.state.passed.includes(step.id)) return;
    clearTimeout(this.holdTimer);
    this.holdTimer = window.setTimeout(() => this.settle(step), (g.hold ?? .4) * 1000);
  }
  private settle(step: Step) {
    if (this.step() !== step || this.state.passed.includes(step.id)) return;
    const g = step.goal as Extract<Goal, { kind: 'equals' }>, k = this.lesson!.knobs[g.knob], i = this.state.knobs[g.knob], want = k.stops.indexOf(g.value);
    if (i === want) { this.pass(step); return; }
    // a wrong stop is an attempt only once the hand has let go, and only once for the same stop
    if (this.dragging.has(g.knob) || this.lastAttempt[step.id] === i) return;
    this.lastAttempt[step.id] = i;
    const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
    this.emit('attempt', { result: 'fail', value: k.stops[i], attempts: n });
    const msg = (i < want ? step.retry?.below : step.retry?.above) ?? step.retry?.other ?? 'Not quite. Try again.';
    this.ui!.passed(msg, true);
    this.ui!.announce(msg, true);
    this.save();
  }
  private pass(step: Step) {
    if (this.state.passed.includes(step.id)) return;
    clearTimeout(this.holdTimer);
    this.state.passed.push(step.id);
    const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
    if (step.goal?.kind === 'equals') this.emit('attempt', { result: 'pass', value: step.goal.value, attempts: n });
    this.emit('step-passed', { attempts: n });
    this.ui!.passed(step.passed ?? 'Done.', false);
    this.ui!.nav(this.index(), this.state, this.reach());
    this.sound.chime();
    this.ui!.announce(step.passed ?? 'Done.', true);
    const goals = this.lesson!.steps.filter(s => s.goal);
    if (!this.state.completed && goals.every(s => this.state.passed.includes(s.id))) {
      this.state.completed = Date.now();
      this.emit('completed', { score: 1, passed: goals.length, of: goals.length, attempts: Object.values(this.state.attempts).reduce((a, b) => a + b, 0), seconds: Math.round((this.state.completed - this.state.started) / 1000) });
    }
    this.save();
  }

  private openPin(id: string, at?: [number, number]) {
    const pin = this.lesson!.pins?.[id];
    if (!pin?.tip || !this.ui) return;
    if (this.openPinId === id && this.ui.tipOpen) { this.ui.hideTip(); this.openPinId = null; return; }
    const box = this.ui.pinBox(id), [x, y] = at ?? (box ? [box[0], box[1] + box[3] + 8] : [24, 24]);
    this.ui.showTip(pin.tip, x, y);
    this.openPinId = id;
    this.emit('hotspot', { pin: id });
  }
  private clickView(x: number, y: number) {
    for (const id of this.step().pins ?? []) {
      const pin = this.lesson!.pins?.[id];
      const path = pin ? this.stage?.pick(pin.on, x, y) : null;
      if (pin && path && (pin.hit ?? [pin.anchor]).some(n => path.includes(n))) { this.openPin(id, [x + 14, y + 14]); return; }
    }
    this.ui?.hideTip(); this.openPinId = null;
  }
  /** A wheel over the part a knob drives turns the knob a stop at a time; anywhere else the page scrolls as usual. */
  private wheelView(x: number, y: number, dy: number): boolean {
    const name = this.step().controls?.[0], k = name ? this.lesson!.knobs[name] : null;
    if (!name || !k || !this.stage?.pick(k.drives[0].split('.')[0], x, y)) return false;
    this.wheelAcc += dy;
    const now = performance.now();
    if (Math.abs(this.wheelAcc) < 24 || now - this.wheelAt < 90) return true;
    const d = Math.sign(this.wheelAcc); this.wheelAcc = 0; this.wheelAt = now;
    this.setKnob(name, this.state.knobs[name] + d, 'input');
    return true;
  }

  /** The stage scaled to the width it is given; the canvas drawn at the screen's own pixels (at most 2400 across). */
  private fit() {
    const w = this.clientWidth;
    if (!w || !this.ui) return;
    const s = w / STAGE.w;
    this.ui.setScale(s);
    if (!this.stage) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.min(2400, Math.round(STAGE.view.w * s * dpr)), ch = Math.round(cw * STAGE.view.h / STAGE.view.w), c = this.ui.canvas;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; this.stage.renderer.renderer.setSize(cw, ch, false); this.invalidate(); }
  }

  /** Draw on the next frame (once, however often asked); off screen, when it is next seen. */
  invalidate() {
    if (!this.stage || this.queued) return;
    if (!this.onScreen) { this.pending = true; return; }
    this.last = performance.now();
    this.queued = requestAnimationFrame(this.tick);
  }
  private tick = (now: number) => {
    this.queued = 0;
    if (!this.stage || !this.lesson) return;
    if (!this.onScreen) { this.pending = true; return; }
    const dt = Math.min(.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    let busy = false;
    if (this.t !== this.target) {
      const d = this.target - this.t, step = dt * this.speed;
      this.t = Math.abs(d) <= step ? this.target : this.t + Math.sign(d) * step;
      busy = this.t !== this.target;
    }
    for (const [name, s] of this.springs) {
      const k = Math.min(1, (now - s.start) / s.dur);
      this.shown[name] = s.from + (s.to - s.from) * s.ease(Math.max(0, k));
      if (k >= 1) { this.shown[name] = s.to; this.springs.delete(name); } else busy = true;
    }
    const owned: [string, string, number][] = [];
    for (const [name, k] of Object.entries(this.lesson.knobs)) for (const d of k.drives) { const [node, ch] = d.split('.'); owned.push([node, ch, this.shown[name] ?? 0]); }
    this.stage.draw(this.t, owned);
    this.stats.frames++;
    this.ui!.placePins(id => { const p = this.lesson!.pins?.[id]; return p ? this.stage!.anchor(p.on, p.anchor) : null; });
    if (this.dissolving) { this.dissolving = false; this.ui!.thaw(); }
    if (busy) this.queued = requestAnimationFrame(this.tick);
  };

  private emit(type: LessonEventType, extra: Record<string, unknown> = {}) {
    const d: LessonEventDetail = { type, lesson: this.lesson?.id ?? '', step: this.state?.step ?? '', at: Math.round(performance.now() - this.born), ...extra };
    this.log.push(d);
    this.dispatchEvent(new CustomEvent('lesson-event', { detail: d, bubbles: true, composed: true }));
  }

  /** Where the learner is: the step (its id, place and title) and each knob's stop. */
  get where(): { step: string; index: number; title: string; knobs: Record<string, string> } | null {
    const L = this.lesson;
    if (!L || !this.state) return null;
    const i = this.index(), s = L.steps[i];
    return { step: s.id, index: i, title: s.title, knobs: Object.fromEntries(Object.entries(L.knobs).map(([n, k]) => [n, k.stops[this.state.knobs[n] ?? 0]])) };
  }

  /**
   * A step opened as if the learner had done every task before it, with knobs at these stops (by name, as "f/11"): for
   * the studio, to open a step from its strip or a comment's state. The camera moves there, or dissolves when far.
   */
  jump(id: string, knobs: Record<string, string> = {}): boolean {
    const L = this.lesson;
    if (!L || !this.state || !this.ui) return false;
    const i = L.steps.findIndex(s => s.id === id);
    if (i < 0) return false;
    for (const s of L.steps.slice(0, i)) if (s.goal && !this.state.passed.includes(s.id)) this.state.passed.push(s.id);
    const from = this.index();
    if (i !== from) { this.show(i, i > from ? 1 : -1, false); if (this.stage) this.moveTo(L.steps[i].at, true); }
    for (const [n, v] of Object.entries(knobs)) { const j = L.knobs[n]?.stops.indexOf(v) ?? -1; if (j >= 0) this.setKnob(n, j, 'set'); }
    this.ui.nav(this.index(), this.state, this.reach());
    this.save();
    return true;
  }

  /**
   * What is under a point of the page (client px), for a comment: where it is on the lesson's 960 × 600 card, as
   * fractions, and what it is, in words ("the pill “f/4”", "the 3D picture: lens → blades").
   */
  describeAt(cx: number, cy: number): { x: number; y: number; on: string } | null {
    const ui = this.ui;
    if (!ui) return null;
    const r = ui.stage.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = (cx - r.left) / r.width, y = (cy - r.top) / r.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    let on = ui.describe(cx, cy);
    if (on === 'view') {
      const v = ui.canvas.getBoundingClientRect(), [FW, FH] = this.lesson!.stage.frame;
      const hit = this.stage?.pickAny((cx - v.left) / v.width * FW, (cy - v.top) / v.height * FH);
      on = hit ? `the 3D picture: ${[hit.node, ...hit.path.filter(p => p !== hit.node)].join(' → ')}` : 'the 3D picture, on nothing (the floor or the background)';
    }
    return { x, y, on };
  }

  /** For the spike's checks: what it is doing, and how long an evaluation of the take takes. */
  get debug() {
    return { t: this.t, target: this.target, state: this.state, stats: this.stats, sound: { ...this.sound.played, state: this.sound.state }, shown: { ...this.shown }, timeEvaluate: (n: number) => this.stage?.timeEvaluate(n) ?? -1, contextLost: () => this.stage?.renderer.renderer.getContext().isContextLost() ?? null };
  }

  private dispose() {
    cancelAnimationFrame(this.queued); this.queued = 0;
    clearTimeout(this.holdTimer);
    this.observers.forEach(o => o.disconnect()); this.observers = [];
    this.stage?.dispose(); this.sound.dispose();
  }
}
