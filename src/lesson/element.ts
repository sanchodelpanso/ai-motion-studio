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
/** A move's value at t: its keys [s, value], eased (smoothstep) from one to the next. */
function keysAt(keys: [number, number][], t: number): number {
  if (!keys.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i], [t0, v0] = keys[i - 1];
    if (t <= t1) { const u = (t - t0) / Math.max(1e-6, t1 - t0); return v0 + (v1 - v0) * u * u * (3 - 2 * u); }
  }
  return keys[keys.length - 1][1];
}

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
  /** Moves playing (Lesson.moves), by name: when each started, and when it began to let go (fading to nothing). */
  private playing = new Map<string, { start: number; fading?: number }>();
  /** Whether the learner has touched the step yet (its idle move plays until they do). */
  private touched = false;
  /** A ring held by the hand: its knob, the axis's place on the picture, which way round turns it, where it started. */
  private ring: { knob: string; cx: number; cy: number; sign: number; last: number; turned: number; from: number } | null = null;
  /** The camera rested at the last frame; a comparison is to be drawn again once it does. */
  private resting = false;
  private compareDue = false;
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
  private canNext() { const s = this.step(); return !!this.ui && this.ui.nextShown(this.index()) >= 0 && (!s.goal || this.state.passed.includes(s.id)); }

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
      next: () => { if (this.canNext()) this.go(ui.nextShown(this.index()), true); },
      back: () => { const i = ui.prevShown(this.index()); if (i >= 0) this.go(i, true); },
      go: i => this.go(i, true),
      open: id => { const i = lesson.steps.findIndex(s => s.id === id); if (i >= 0) this.go(i, true); },
      mute: () => { this.sound.setMuted(!this.sound.muted); ui.setMuted(this.sound.muted); },
      reset: () => this.reset(),
      cta: id => this.emit('cta', { id }),
      knob: (name, i) => this.setKnob(name, i, 'input'),
      drag: (name, on) => { if (on) this.dragging.add(name); else { this.dragging.delete(name); this.armHold(); } },
      enter: () => { if (this.canNext()) this.go(ui.nextShown(this.index()), true); },
      pin: id => this.openPin(id),
      click: (x, y) => this.clickView(x, y),
      wheel: (x, y, dy) => this.wheelView(x, y, dy),
      press: () => { this.sound.unlock(); this.touch(); },
      hint: () => this.emit('hint'),
      redraw: () => this.invalidate(),
      snapshot: (name, stop) => this.snapshot(name, stop),
      capture: () => this.capture(),
      answer: option => this.answer(option),
      view: id => this.showView(id),
      grab: (x, y) => this.grabRing(x, y),
      grabMove: (x, y) => this.turnRing(x, y),
      grabEnd: () => this.letGoRing(),
      grabbable: (x, y) => this.pointerOver(x, y),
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
    // a step's starting values, only while its task is open: going back to a step done keeps the learner's own (a list:
    // one of its values at random, as a quiz's hidden answer)
    if (!restoring && !passed && step.set) for (const [n, v] of Object.entries(step.set)) {
      const pick = Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v, j = L.knobs[n]?.stops.indexOf(pick) ?? -1;
      if (j >= 0) this.setKnob(n, j, 'set');
    }
    // the last step's moves let go; this one's start: on entry, and its idle one until the learner touches it
    for (const m of this.playing.values()) if (!m.fading) m.fading = performance.now();
    this.touched = false;
    this.play(step.enter ?? []);
    if (step.idle && !passed) this.play([step.idle]);
    this.ring = null;
    this.ui!.show(step, index, dir, this.state, passed);
    this.ui!.nav(index, this.state, this.reach());
    if (!passed && step.goal?.kind === 'visited') this.ui!.progress(this.visitedText(step));
    this.openPinId = null;
    this.compareDue = true;
    this.save();
    this.emit('step-started', { index, title: step.title });
    const shown = L.steps.filter(s => !s.hidden), at = shown.indexOf(step);
    this.ui!.announce(`${at >= 0 ? `Step ${at + 1} of ${shown.length}` : 'Sandbox'}: ${step.title}. ${step.prompt ?? ''}`, true);
  }

  /** A visited goal's progress: "2 of 3 stops", or which of the stops it names are reached ("1 of 2: f/1.4 ✓"). */
  private visitedText(step: Step): string {
    const g = step.goal as Extract<Goal, { kind: 'visited' }>, k = this.lesson!.knobs[g.knob], v = this.state.visited[step.id] ?? [];
    if (g.stops?.length) { const have = g.stops.filter(s => v.includes(k.stops.indexOf(s))); return `${have.length} of ${g.stops.length}${have.length ? `: ${have.join(', ')} ✓` : ''}`; }
    return `${Math.min(v.length, g.count ?? 3)} of ${g.count ?? 3} stops`;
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
      this.touch();
      this.sound.clicks(Math.abs(index - prev));
      this.emit('input', { knob: name, value: k.stops[index], from: k.stops[prev] });
      const zone = index <= 2 ? 'Wide opening, lots of light.' : index >= 6 ? 'Small opening, little light.' : 'A middle opening.';
      this.ui?.announce(`${k.label} set to ${k.stops[index]}. ${zone}`);
      this.onInput(name, index);
    }
    this.save();
    this.invalidate();
  }

  /** What a knob goal accepts, as the knob's stop indexes [lowest, highest]: one stop, or a range. */
  private wanted(g: Goal): [number, number] | null {
    if (g.kind !== 'equals' && g.kind !== 'range') return null;
    const k = this.lesson!.knobs[g.knob];
    if (!k) return null;
    if (g.kind === 'equals') { const w = k.stops.indexOf(g.value); return [w, w]; }
    const a = k.stops.indexOf(g.from), b = k.stops.indexOf(g.to);
    return [Math.min(a, b), Math.max(a, b)];
  }

  private onInput(name: string, index: number) {
    const step = this.step(), g = step.goal;
    if (!g || !('knob' in g) || g.knob !== name || this.state.passed.includes(step.id)) return;
    this.ui!.prompt(step.prompt ?? '');
    if (g.kind === 'visited') {
      const v = this.state.visited[step.id] ??= [], k = this.lesson!.knobs[g.knob];
      if (!v.includes(index)) v.push(index);
      this.ui!.progress(this.visitedText(step));
      if (g.stops?.length ? g.stops.every(s => v.includes(k.stops.indexOf(s))) : v.length >= (g.count ?? 3)) this.pass(step);
    } else if ((g.kind === 'equals' || g.kind === 'range') && !g.capture) this.armHold();
  }
  /** A knob's task is judged once the value has stayed put for its hold: passing through the answer does not count. */
  private armHold() {
    const step = this.step(), g = step.goal;
    if (!g || (g.kind !== 'equals' && g.kind !== 'range') || g.capture || this.state.passed.includes(step.id)) return;
    clearTimeout(this.holdTimer);
    this.holdTimer = window.setTimeout(() => this.settle(step, false), (g.hold ?? .4) * 1000);
  }
  /**
   * A knob's task judged: after its hold (a wrong stop is an attempt only once the hand has let go, and only once for
   * the same stop), or by Capture (every press is an attempt).
   */
  private settle(step: Step, captured: boolean) {
    if (this.step() !== step || this.state.passed.includes(step.id) || !step.goal) return;
    const g = step.goal, w = this.wanted(g);
    if (!w || !('knob' in g)) return;
    const k = this.lesson!.knobs[g.knob], i = this.state.knobs[g.knob];
    if (i >= w[0] && i <= w[1]) { this.pass(step); return; }
    if (!captured && (this.dragging.has(g.knob) || this.lastAttempt[step.id] === i)) return;
    this.lastAttempt[step.id] = i;
    const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
    this.emit('attempt', { result: 'fail', value: k.stops[i], attempts: n, ...(captured && { via: 'capture' }) });
    const msg = (i < w[0] ? step.retry?.below : step.retry?.above) ?? step.retry?.other ?? 'Not quite. Try again.';
    this.ui!.passed(msg, true);
    this.ui!.announce(msg, true);
    this.save();
  }
  /** Capture: the shutter (a flash, its sound), and a task that waits for it judged. */
  private capture() {
    const step = this.step(), g = step.goal;
    this.ui?.tools?.flash();
    this.sound.shutter();
    this.touch();
    if (g && (g.kind === 'equals' || g.kind === 'range') && g.capture) this.settle(step, true);
  }
  /** An answer card picked: right when it is the stop the picture was made at; each answer says why. */
  private answer(option: string) {
    const step = this.step(), g = step.goal;
    if (g?.kind !== 'choice' || this.state.passed.includes(step.id)) return;
    this.touch();
    const k = this.lesson!.knobs[g.knob], right = k?.stops[this.state.knobs[g.knob] ?? 0] === option, why = g.explain?.[option] ?? '';
    this.ui?.tools?.answered(option, right);
    if (right) { this.pass(step, `${step.passed ?? 'Correct!'} ${why}`.trim(), option); return; }
    const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
    this.emit('attempt', { result: 'fail', value: option, attempts: n });
    const msg = `${step.retry?.other ?? 'Not quite.'} ${why}`.trim();
    this.ui!.passed(msg, true);
    this.ui!.announce(msg, true);
    this.save();
  }
  private pass(step: Step, message?: string, value?: string) {
    if (this.state.passed.includes(step.id)) return;
    clearTimeout(this.holdTimer);
    this.state.passed.push(step.id);
    const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1, g = step.goal;
    const at = g && (g.kind === 'equals' || g.kind === 'range') ? this.lesson!.knobs[g.knob].stops[this.state.knobs[g.knob]] : value;
    if (at !== undefined) this.emit('attempt', { result: 'pass', value: at, attempts: n });
    this.emit('step-passed', { attempts: n });
    const said = message ?? step.passed ?? 'Done.';
    this.ui!.passed(said, false);
    this.ui!.nav(this.index(), this.state, this.reach());
    this.sound.chime();
    this.ui!.announce(said, true);
    this.touch();
    this.play(step.onPass ?? []);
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
    // a task to click a part is done by opening its pin too
    const step = this.step(), g = step.goal;
    if (g?.kind === 'clicked' && g.on === pin.on) this.pass(step);
  }
  private clickView(x: number, y: number) {
    const step = this.step(), g = step.goal;
    if (g?.kind === 'clicked' && !this.state.passed.includes(step.id) && this.stage?.pick(g.on, x, y)) {
      this.emit('hotspot', { part: g.on });
      this.pass(step);
    }
    for (const id of this.step().pins ?? []) {
      const pin = this.lesson!.pins?.[id];
      const path = pin ? this.stage?.pick(pin.on, x, y) : null;
      if (pin && path && (pin.hit ?? [pin.anchor]).some(n => path.includes(n))) { this.openPin(id, [x + 14, y + 14]); return; }
    }
    this.ui?.hideTip(); this.openPinId = null;
  }
  /** A wheel over the part a knob drives turns the knob a stop at a time; anywhere else the page scrolls as usual. */
  private wheelView(x: number, y: number, dy: number): boolean {
    const step = this.step(), name = step.ring?.knob ?? step.controls?.[0], k = name ? this.lesson!.knobs[name] : null;
    const node = step.ring?.on ?? k?.drives[0].split('.')[0];
    if (!name || !k || !node || !this.stage?.pick(node, x, y)) return false;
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
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; this.stage.renderer.renderer.setSize(cw, ch, false); this.compareDue = true; this.invalidate(); }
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
    const { owned, moving } = this.ownedNow(now);
    if (moving) busy = true;
    this.stage.draw(this.t, owned);
    this.stats.frames++;
    const ui = this.ui!, resting = this.t === this.target;
    ui.placePins(id => { const p = this.lesson!.pins?.[id]; return p ? this.stage!.anchor(p.on, p.anchor) : null; });
    ui.tools?.frame(ui.canvas, (on, name) => this.stage!.anchor(on, name), resting);
    if (this.dissolving) { this.dissolving = false; ui.thaw(); }
    // what is drawn from a still camera (a comparison's other picture) once it rests, or the canvas changed size
    if (resting && (!this.resting || this.compareDue)) { this.compareDue = false; ui.tools?.rested(); }
    this.resting = resting;
    if (busy) this.queued = requestAnimationFrame(this.tick);
  };

  /**
   * The channels the lesson drives, as they are now: each knob's (eased) and each move's (its keys at its time, a
   * letting-go one fading out over 0.4 s, those of one channel added up); `stops` puts knobs at other values (0 → 1).
   */
  private ownedNow(now: number, stops: Record<string, number> = {}): { owned: [string, string, number][]; moving: boolean } {
    const L = this.lesson!, owned: [string, string, number][] = [], sums = new Map<string, number>();
    for (const [name, k] of Object.entries(L.knobs)) for (const d of k.drives) { const [node, ch] = d.split('.'); owned.push([node, ch, stops[name] ?? this.shown[name] ?? 0]); }
    for (const m of Object.values(L.moves ?? {})) for (const d of m.drives) sums.set(d, 0);
    let moving = false;
    for (const [name, p] of this.playing) {
      const m = L.moves?.[name], end = m?.keys.at(-1)?.[0] ?? 0;
      let t = (now - p.start) / 1000;
      if (!m || (!m.loop && t >= end)) { this.playing.delete(name); continue; }
      if (m.loop && end > 0) t %= end;
      let v = keysAt(m.keys, t);
      if (p.fading !== undefined) { const f = 1 - (now - p.fading) / 400; if (f <= 0) { this.playing.delete(name); continue; } v *= f; }
      for (const d of m.drives) sums.set(d, (sums.get(d) ?? 0) + v);
      moving = true;
    }
    for (const [d, v] of sums) { const [node, ch] = d.split('.'); owned.push([node, ch, v]); }
    return { owned, moving };
  }

  /** Moves started by name (one playing starts again). */
  private play(names: string[]) {
    const now = performance.now();
    for (const n of names) if (this.lesson?.moves?.[n]) this.playing.set(n, { start: now });
    if (names.length) this.invalidate();
  }
  /** The learner touched the step (a press, a key, a knob): its idle move lets go. */
  private touch() {
    if (this.touched || !this.lesson || !this.state) return;
    this.touched = true;
    const idle = this.step().idle, m = idle ? this.playing.get(idle) : undefined;
    if (m && m.fading === undefined) { m.fading = performance.now(); this.invalidate(); }
  }
  /**
   * The pointer over the picture (-1, -1: gone): a step's hover move plays while it is over its node; true when what
   * is under it can be turned (a ring), for the cursor.
   */
  private pointerOver(x: number, y: number): boolean {
    if (!this.lesson || !this.state || !this.stage) return false;
    const step = this.step(), hov = step.hover;
    if (hov) {
      const over = x >= 0 && !!this.stage.pick(hov.on, x, y), p = this.playing.get(hov.move);
      if (over && (!p || p.fading !== undefined)) this.play([hov.move]);
      else if (!over && p && p.fading === undefined) { p.fading = performance.now(); this.invalidate(); }
    }
    return !!step.ring && x >= 0 && !!this.stage.pick(step.ring.on, x, y);
  }

  /** A press on a step's ring takes hold of it: turning round its axis turns its knob a stop each `deg`. */
  private grabRing(x: number, y: number): boolean {
    const r = this.step().ring, st = this.stage;
    if (!r || !st || !st.pick(r.on, x, y)) return false;
    const c = st.anchor(r.on, r.axis);
    if (!c) return false;
    this.touch();
    this.ring = { knob: r.knob, cx: c[0], cy: c[1], sign: st.turnSign(r.on, r.axis), last: Math.atan2(y - c[1], x - c[0]), turned: 0, from: this.state.knobs[r.knob] ?? 0 };
    this.dragging.add(r.knob);
    return true;
  }
  private turnRing(x: number, y: number) {
    const g = this.ring, r = this.step().ring;
    if (!g || !r) return;
    const a = Math.atan2(y - g.cy, x - g.cx);
    let d = a - g.last;
    if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
    g.last = a; g.turned += d;
    // the ring's numbers turn clockwise, as its face is seen, as the f-number rises (the lens part's own way round)
    const k = this.lesson!.knobs[g.knob], deg = (r.deg ?? 15) * Math.PI / 180;
    const to = Math.max(0, Math.min(k.stops.length - 1, Math.round(g.from - g.sign * g.turned / deg)));
    if (to !== this.state.knobs[g.knob]) this.setKnob(g.knob, to, 'input');
  }
  private letGoRing() {
    const g = this.ring;
    this.ring = null;
    if (g) { this.dragging.delete(g.knob); this.armHold(); }
  }

  /** The picture with a knob at another stop, copied, for a comparison (the live one is drawn again next). */
  private snapshot(name: string, stop: number): HTMLCanvasElement | null {
    const st = this.stage, k = this.lesson?.knobs[name], ui = this.ui;
    if (!st || !k || !ui) return null;
    st.draw(this.t, this.ownedNow(performance.now(), { [name]: stop / (k.stops.length - 1) }).owned);
    const c = document.createElement('canvas');
    c.width = ui.canvas.width; c.height = ui.canvas.height;
    c.getContext('2d')!.drawImage(ui.canvas, 0, 0);
    this.invalidate();
    return c;
  }
  /** The camera taken to another step's view, the step staying where it is (a sandbox's view buttons). */
  private showView(id: string) {
    const s = this.lesson?.steps.find(x => x.id === id);
    if (!s) return;
    this.touch();
    this.moveTo(s.at, true);
    this.emit('view', { view: id });
  }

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
    return { t: this.t, target: this.target, state: this.state, stats: this.stats, sound: { ...this.sound.played, state: this.sound.state }, shown: { ...this.shown }, playing: [...this.playing.keys()], timeEvaluate: (n: number) => this.stage?.timeEvaluate(n) ?? -1, contextLost: () => this.stage?.renderer.renderer.getContext().isContextLost() ?? null };
  }

  private dispose() {
    cancelAnimationFrame(this.queued); this.queued = 0;
    clearTimeout(this.holdTimer);
    this.observers.forEach(o => o.disconnect()); this.observers = [];
    this.stage?.dispose(); this.sound.dispose();
  }
}
