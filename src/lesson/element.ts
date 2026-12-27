// <lesson-player src="lessons/x.json">: one lesson on a page. Steps hold, the take plays between them, and the knobs
// are live within them: the learner's hand sets the channels it owns, the lesson's clock the rest. It draws only when
// something moves (a knob easing, the camera travelling, a model landing) and not at all while scrolled out of view.
// It reports what happens as `lesson-event`s (bubbling, through shadow roots): ready, step-started, input, attempt,
// step-passed, completed, hint, hotspot, cta, reset. Attributes: src; url-state (open where the address says:
// ?step=dial&aperture=f/11); fresh (ignore saved progress); reduced-motion (as if the system asked for less motion).
// For the studio's Lesson workspace: jump() opens any step in any state, where says where the learner is, and
// describeAt() names what is under a point.
import { lessonClock, performance, setTimeout, setInterval, clearTimeout, clearInterval, requestAnimationFrame, cancelAnimationFrame } from './clock.ts';
import { flightPath } from './explore.ts';
import { Stage, type StageModule } from './stage.ts';
import { Sound } from './sound.ts';
import { STAGE, UI } from './ui.ts';
import { flyPicture, geoOf, printPass } from './chrome.ts';
import { Voice } from './voice.ts';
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
const SPRING = bezier(.34, 1.56, .64, 1), EASE_OUT = bezier(0, 0, .2, 1), EASE_IO = bezier(.55, 0, .25, 1);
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
  // (Inter too, from 300: the drafting skin's parts letter their drawings in it)
  const wait = Promise.all([...['400', '500', '600', '700'].flatMap(w => [document.fonts.load(`${w} 16px "Lesson Jakarta"`), document.fonts.load(`${w} 16px "Lesson DM Sans"`), document.fonts.load(`${w} 16px "Lesson Roboto Condensed"`)]), ...['300', '400', '500', '600', '700'].map(w => document.fonts.load(`${w} 16px "Lesson Inter"`)), document.fonts.load('700 16px "Lesson Serif"')]);
  await Promise.race([wait, new Promise(r => setTimeout(r, 1500))]);
}

/** The most pictures a second the player draws (a 120 Hz display asks for twice as many). */
const LIVE = 60;
/** How long after the last change a part may still be moving by itself (ms): the loops keep being drawn that long whatever shows. */
const SETTLING = 4000;

export class LessonPlayer extends HTMLElement {
  lesson: Lesson | null = null;
  state!: State;
  ui: UI | null = null;
  stage: Stage | null = null;
  readonly sound = new Sound();
  /** The lesson's spoken lines (Lesson.audio), when it has any. */
  voice: Voice | null = null;
  /** Every event sent, in order (what an LMS would have been told). */
  readonly log: LessonEventDetail[] = [];
  readonly stats = { frames: 0, evaluations: 0 };
  restoredFrom: 'fresh' | 'saved' | 'url' = 'fresh';

  private t = 0;
  private target = 0;
  /** How the step on screen came to be, to play it again: from which step, in what state, when (the lesson's clock). */
  private entry: { from: number; to: number; dir: number; restoring: boolean; state: State; at: number } | null = null;
  /** What turned a knob since, each at its time from the step's start: played again with it. */
  private moves: { at: number; knob: string; index: number; source: 'input' | 'set' }[] = [];
  /** Those still to come in a step being played again (timers of the lesson's clock). */
  private again: number[] = [];
  /** The step being played again (the studio's seek back): what it reports is not the learner's doing. */
  replaying = false;
  private speed = 1;
  private shown: Record<string, number> = {};
  private springs = new Map<string, { from: number; to: number; start: number; dur: number; ease: (x: number) => number }>();
  private dragging = new Set<string>();
  private queued = 0;
  /** When the picture was last drawn, and when anything but a loop last moved it or asked for it (the lesson's clock). */
  private drawnAt = -1e9;
  private stirred = 0;
  /** Every frame asked for is drawn (a recording, taken a frame at a time); else no more than LIVE a second. */
  everyFrame = false;
  /** Since when the player rests (rest()); null while it does not. */
  private restedAt: number | null = null;
  private loopsShow: { at: number; step: string; show: boolean } | null = null;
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
  /** The step's speech (its lines, its conversation, the first word to find) waits for the camera to arrive. */
  private talkDue = false;
  private findTimer = 0;
  private loading = false;
  private observers: { disconnect(): void }[] = [];
  /** The camera flying between two steps' views (an explore lesson's far steps), and the next frame waited for while only ambient moves run. */
  private flight: { start: number; dur: number; at(s: number): import('../mg/types.ts').View3D; up3d?: [number, number, number] } | null = null;
  private later = 0;
  /** The atlas chrome's turntable: the angle it is turned to (degrees), a drag or an eased turn under way, the view it turns, when it was last touched. */
  private orbit: Look = freshLook();
  /** The card takes its page's shape (Lesson.fill): its size now, and whether it is the narrow (phone) layout. */
  private card: [number, number] | null = null;
  private narrow = false;
  /** A step change made by the address (Back, Forward): not written to it again. */
  private fromHistory = false;
  /** A channel held while a callout is hovered (the atlas chrome's), let go to 0. */
  private hoverCh: [string, string, number] | null = null;
  /** Channels of the stage an editorial step sets itself (editorial.ts): the agent's state, the board, a display's unit. */
  private edSet = new Map<string, number>();
  /** The whole picture has been seen once (the loading screen is gone). */
  private shownOnce = false;
  /** The atlas chrome's guided tour: the stop it is at, since when (or how far in when paused). */
  private tourRun: { i: number; t0: number; el: number; paused: boolean; timer: number; spotT: number } | null = null;
  /** A flight's own length (s), when the step it leaves or reaches asks for one. */
  private flightOwn = 0;
  /** The move a tour stop plays (in place of its step's idle one), let go at the next stop. */
  private tourMove: string | null = null;

  connectedCallback() { if (!this.loading) { this.loading = true; this.load().catch(e => { console.error('[lesson]', e); this.textContent = `The lesson did not load: ${(e as Error).message}`; }); } }
  disconnectedCallback() { this.dispose(); }

  private get key() { return `lesson-player:${this.lesson?.id}`; }
  private reduced() { return this.hasAttribute('reduced-motion') || systemReduced(); }
  private index() { return Math.max(0, this.lesson!.steps.findIndex(s => s.id === this.state.step)); }
  private step(): Step { return this.lesson!.steps[this.index()]; }
  /** The furthest step the learner may open: the first whose task is not done yet. */
  private reach() { const s = this.lesson!.steps; if (this.explore || this.lesson!.free) return s.length - 1; for (let i = 0; i < s.length; i++) if (s[i].goal && !this.state.passed.includes(s[i].id)) return i; return s.length - 1; }
  private canNext() { if (this.explore) return this.trackNext() >= 0; const s = this.step(); return !!this.ui && this.ui.nextShown(this.index()) >= 0 && (!s.goal || this.state.passed.includes(s.id)); }
  /** An explore lesson (Lesson.mode): any step at any time, far ones flown to; the header goes home. */
  private get explore() { return this.lesson?.mode === 'explore'; }
  private homeIndex() { const L = this.lesson!; return Math.max(0, L.steps.findIndex(s => s.id === (L.home ?? L.steps[0].id))); }
  /** The step of the next stop of the journey this step is on (-1: none, or the last). */
  private trackNext(): number {
    const L = this.lesson!, step = this.step(), tr = step.track ? L.tracks?.[step.track] : undefined;
    const at = tr ? tr.stops.findIndex(x => x.step === step.id) : -1;
    return tr && at >= 0 && at < tr.stops.length - 1 ? L.steps.findIndex(s => s.id === tr.stops[at + 1].step) : -1;
  }

  /** The lesson handed over whole, with the address its paths are relative to, in place of fetching `src` (the studio). */
  given: { lesson: Lesson; base: string } | null = null;
  /** Where the lesson file was read from: the address its own addresses are relative to. */
  private src: URL | null = null;
  /**
   * Where a live conversation's lines go: the page's `talk-endpoint` attribute, else the lesson's own (Lesson.endpoints,
   * relative to its file: an export's server), else the studio's route for the board. None (null) when the lesson's is
   * `false`: an export with no backend, its conversations played from their written answers.
   */
  private talkUrl(): string | null {
    const L = this.lesson;
    if (!L) return null;
    const attr = this.getAttribute('talk-endpoint')?.trim();
    if (attr) return new URL(attr, document.baseURI).href;
    if (L.endpoints?.talk === false) return null;
    const base = this.src?.href ?? this.given?.base ?? location.href;
    return new URL(L.endpoints?.talk ?? `/api/storyboards/${encodeURIComponent(L.id)}/lesson/talk`, base).href;
  }

  private async load() {
    let src: URL, lesson: Lesson;
    if (this.given) { src = new URL(this.given.base); lesson = this.given.lesson; }
    else {
      src = new URL(this.getAttribute('src') ?? '', document.baseURI);
      const res = await fetch(src);
      if (!res.ok) throw new Error(`${src.pathname}: ${res.status}`);
      lesson = await res.json() as Lesson;
    }
    this.lesson = lesson; this.src = src;
    const root = new URL(lesson.root ?? './', src);
    // the lesson's folder as a full address from here on: a page elsewhere than the lesson file (an export's library
    // in a host's page) finds its pictures by it
    lesson.root = root.href;
    const voice = this.voice = lesson.audio && Object.keys(lesson.audio).length ? new Voice(lesson.audio, root, () => this.sound.muted) : null;
    const [mod] = await Promise.all([import(/* @vite-ignore */ new URL(lesson.stage.module, src).href) as Promise<{ default: StageModule }>, loadAssets(lesson.assets ?? {}, root), fontsReady(), voice?.load()]);
    if (lesson.ambience) this.sound.ambience(new URL(lesson.ambience.file, root).href, lesson.ambience.volume);
    const ui = this.ui = new UI(this, lesson, {
      next: () => { if (this.explore) { const i = this.trackNext(); if (i >= 0) this.go(i, true); return; } if (this.canNext()) this.go(ui.nextShown(this.index()), true); },
      back: () => { if (this.explore) { this.go(this.homeIndex(), true); return; } const i = ui.prevShown(this.index()); if (i >= 0) this.go(i, true); },
      go: i => this.go(i, true),
      open: id => { const i = lesson.steps.findIndex(s => s.id === id); if (i >= 0) this.go(i, true); },
      mute: () => { this.sound.setMuted(!this.sound.muted); this.voice?.setMuted(this.sound.muted); ui.setMuted(this.sound.muted); },
      reset: () => this.reset(),
      cta: id => this.cta(id),
      atlas: {
        open: id => { const i = lesson.steps.findIndex(s => s.id === id); if (i >= 0) this.go(i, true); },
        cta: (id, d) => this.cta(id, d),
        hover: ch => { this.hoverCh = ch ?? (this.hoverCh ? [this.hoverCh[0], this.hoverCh[1], 0] : null); this.invalidate(); },
        orbit: deg => this.orbitTo(deg),
        drawing: (node, name) => this.stage?.drawing(node, name) ?? null,
        tour: cmd => this.tourCmd(cmd),
        knob: (name, i) => { this.fromHere(name); this.setKnob(name, i, 'input'); },
        drag: (name, on) => { if (on) this.dragging.add(name); else { this.dragging.delete(name); this.armHold(); } },
      },
      knob: (name, i) => this.setKnob(name, i, 'input'),
      drag: (name, on) => { if (on) this.dragging.add(name); else { this.dragging.delete(name); this.armHold(); } },
      enter: () => { if (this.explore) return; if (this.canNext()) this.go(ui.nextShown(this.index()), true); },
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
      replay: () => this.sayFindWord(),
      heard: id => this.heard(id),
      spoke: () => { const s = this.step(); if (s.goal?.kind === 'speak') this.pass(s); },
      talked: () => { const s = this.step(); if (s.goal?.kind === 'dialogue' || s.goal?.kind === 'talk') this.pass(s); },
      turns: (done, of) => { const s = this.step(); if (s.goal?.kind === 'dialogue' && !this.state.passed.includes(s.id)) ui.progress(`${done} of ${of} said`); },
      move: name => this.play([name]),
      facts: sets => { this.state.facts = { ...this.state.facts, ...sets }; this.save(); this.ui?.factsChanged(this.state.facts); },
      // an editorial step's own task (editorial.ts): done, a turn said aloud, a point on a thing, a chime
      flowDone: () => { const s = this.step(); if (s.goal?.kind === 'flow') this.pass(s); },
      said: () => { this.state.spoken = (this.state.spoken ?? 0) + 1; this.save(); },
      hits: (pin, x, y) => this.hits(pin, x, y),
      pickAt: (x, y) => { const s = this.lesson?.stage.scene.seq.instances?.find(i => i.type !== 'camera'); return s ? this.stage?.pick(s.id, x, y) ?? null : null; },
      set: (channel, value) => { if (this.edSet.get(channel) === value) return; this.edSet.set(channel, value); this.invalidate(); },
      sfx: kind => this.sound.sfx(kind),
      chime: () => this.sound.chime(),
      award: (points, at) => this.award(points, at ?? null),
      miss: () => this.miss(),
      gamesDone: () => { const s = this.step(); if (s.goal?.kind === 'rounds' || s.goal?.kind === 'build') this.pass(s); },
      print: () => this.printPass(),
      talkUrl: () => this.talkUrl(),
      muted: () => this.sound.muted,
      fly: (img, row, out) => this.flyThing(img, row, out),
      // a camera lesson's (camera.ts): where a tap focuses, how far a point is, the focus now, a step's view as a photo
      depthAt: (x, y) => { const n = lesson.camera?.scene; return n ? this.stage?.depthAt(n, x, y)?.z ?? null : null; },
      depthOf: (node, a) => this.stage?.depthOf(node, a) ?? null,
      focusNow: () => { const f = lesson.camera?.focus?.split('.'); return f ? this.stage?.channel(f[0], f[1]) ?? 0 : 0; },
      shotAt: (id, knobs, focus) => this.shotAt(id, knobs, focus),
      saved: () => this.save(),
      beep: () => this.sound.beep(),
      sharpness: r => this.ui?.camera?.sharpness(r) ?? null,
      reticle: r => this.ui?.camera?.peek(r),
      ev: () => this.ui?.camera ? this.ui.camera.ev() : null,
    });
    ui.voice = voice;
    // a piece that starts quiet stays so until the visitor turns sound on (their choice is kept from then)
    if (lesson.sound === 'off') { let chosen = false; try { chosen = localStorage.getItem('lesson-player:muted') !== null; } catch { /* storage off */ } if (!chosen) this.sound.muted = true; }
    // (a drafting sheet whose title block has no sound switch has no sound: none kept on from a visit when it had one)
    if (lesson.skin === 'drafting' && lesson.sound === 'off' && !lesson.drafting?.sound) this.sound.muted = true;
    ui.setMuted(this.sound.muted);
    // a part may ask for a sound of the world (a module seating on its piers): only while this player is the page's
    (globalThis as { __lessonSound?: (kind: string) => void }).__lessonSound = kind => { if (kind === 'thud' && this.isConnected) this.sound.thud(); };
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
    window.addEventListener('popstate', this.onPop); document.addEventListener('keydown', this.onKey);
    this.observers.push({ disconnect: () => { window.removeEventListener('popstate', this.onPop); document.removeEventListener('keydown', this.onKey); } });
    const io = new IntersectionObserver(es => {
      const on = es[es.length - 1].isIntersecting, was = this.onScreen;
      this.onScreen = on;
      if (on && !was && this.pending) { this.pending = false; this.invalidate(); }
    });
    io.observe(this);
    this.observers.push(resize, io, { disconnect: lessonClock.listen(() => this.invalidate()) });
    this.fit();
    const i = this.index();
    if (this.restoredFrom === 'fresh') { this.t = 0; this.show(i, 1, false); this.moveTo(lesson.steps[i].at, false); }
    else { this.t = this.target = lesson.steps[i].at; this.show(i, 1, true); }
    this.play(lesson.ambient ?? []);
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
        this.credit(s, i);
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

  /**
   * A step's words with what they name filled in: "{total}", its total goal's sum now (for a step skipped over, the most
   * it may be); "{seat}" and the like, the facts the learner has earned.
   */
  private fill(step: Step, text: string, state = this.state, skipped = false): string {
    const g = step.goal;
    if (g?.kind === 'total') text = text.replace(/\{total\}/g, (skipped ? g.atMost : this.totalOf(g, state)).toFixed(1));
    text = text.replace(/\{(score|best)\}/g, (_m, k: 'score' | 'best') => String(state[k] ?? 0));
    return text.replace(/\{([a-zA-Z][\w-]*)\}/g, (m, k: string) => state.facts?.[k] ?? m);
  }
  /** A total goal's sum: its start, less each part whose knob is at its last stop. */
  private totalOf(g: Extract<Goal, { kind: 'total' }>, state = this.state): number {
    let v = g.start;
    for (const [k, w] of Object.entries(g.parts)) { const kn = this.lesson!.knobs[k]; if (kn && (state.knobs[k] ?? 0) === kn.stops.length - 1) v -= w; }
    return Math.round(v * 100) / 100;
  }
  /** The facts the steps before `upTo` earn, as if each was passed (a state opened part of the way in). */
  private credit(state: State, upTo: number) {
    for (const s of this.lesson!.steps.slice(0, upTo)) if (s.sets) { state.facts ??= {}; for (const [k, v] of Object.entries(s.sets)) state.facts[k] ??= this.fill(s, v, state, true); }
  }

  /** Start again: saved progress forgotten, back to the first step's opening. */
  reset() {
    if (!this.lesson) return;
    this.voice?.stop();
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
    if (!this.replaying) { this.entry = { from: this.index(), to: index, dir, restoring, state: structuredClone(this.state), at: performance.now() }; this.moves = []; this.forget(); }
    this.state.step = step.id;
    this.orbit = freshLook();
    // a form left open belongs to the view it was opened from
    this.ui?.atlas?.closeQuote();
    if (this.hoverCh) this.hoverCh = [this.hoverCh[0], this.hoverCh[1], 0];
    this.writeUrl(!restoring && !this.fromHistory);
    clearTimeout(this.holdTimer); clearTimeout(this.findTimer);
    this.voice?.stop();
    this.talkDue = true;
    const passed = this.state.passed.includes(step.id);
    // a step's starting values, only while its task is open: going back to a step done keeps the learner's own (a list:
    // one of its values at random, as a quiz's hidden answer)
    if (!restoring && !passed && step.set) for (const [n, v] of Object.entries(step.set)) {
      const pick = Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v, j = L.knobs[n]?.stops.indexOf(pick) ?? -1;
      if (j >= 0) this.setKnob(n, j, 'set');
    }
    // what a step always opens with: the camera's aids back at their starts, and the stops it holds (its mode, a measure shown)
    if (!restoring) for (const n of new Set([...(L.camera?.reset ?? []), ...Object.keys(step.hold ?? {})])) {
      const k = L.knobs[n], j = k ? Math.max(0, k.stops.indexOf(step.hold?.[n] ?? k.start ?? k.stops[0])) : -1;
      if (j >= 0 && this.state.knobs[n] !== j) this.setKnob(n, j, 'set');
    }
    // the last step's moves let go; this one's start: on entry, and its idle one until the learner touches it
    const always = new Set(L.ambient ?? []);
    for (const [n, m] of this.playing) if (!m.fading && !always.has(n)) m.fading = performance.now();
    this.touched = false;
    this.play(step.enter ?? []);
    if (step.idle && !passed) this.play([step.idle]);
    this.ring = null; this.scrub = null;
    // a card's words with what they name filled in (the score at the end)
    // (a score line only once there is a score: a step opened from the studio has none)
    const shownStep = step.card?.body?.includes('{') ? { ...step, card: { ...step.card, body: /\{(score|best)\}/.test(step.card.body) && !(this.state.score! > 0) ? '' : this.fill(step, step.card.body) } } : step;
    this.ui!.show(shownStep, index, dir, this.state, passed);
    this.ui!.setPins(this.pinsShown(step));
    // the header: the story's time, the ticket earned, the points; the ending's confetti
    this.ui!.hud.setClock(step.clock); this.ui!.hud.setTicket(this.state.facts); this.ui!.hud.setScore(this.state.score ?? 0, this.state.streak ?? 0);
    if (step.end && step.confetti) setTimeout(() => this.ui?.confetti(this.reduced()), 900);
    this.ui!.nav(index, this.state, this.reach());
    if (!passed && step.goal?.kind === 'visited') this.ui!.progress(this.visitedText(step));
    if (!passed && step.goal?.kind === 'find') { const it = this.findItem(step); if (it) { this.ui!.prompt(`Find the ${L.pins![it.pin].text}.`); this.ui!.progress(`${(this.state.found?.[step.id] ?? []).length} of ${step.goal.items.length}`); } }
    if (!passed && step.goal?.kind === 'total') this.ui!.progress(this.totalText(step.goal));
    this.openPinId = null;
    this.compareDue = true;
    this.save();
    this.emit('step-started', { index, title: step.title });
    const shown = L.steps.filter(s => !s.hidden), at = shown.indexOf(step);
    this.ui!.announce(this.explore ? `${step.title}. ${step.card?.title && step.card.title !== step.title ? step.card.title : ''}` : `${at >= 0 ? `Step ${at + 1} of ${shown.length}` : 'Sandbox'}: ${step.title}. ${step.prompt ?? ''}`, true);
  }

  private totalText(g: Extract<Goal, { kind: 'total' }>) { const u = g.unit ? ` ${g.unit}` : ''; return `${this.totalOf(g).toFixed(1)}${u} of ${g.atMost}${u}`; }
  /** The pins a step shows: all of them, except a find task's things until each is found. */
  private pinsShown(step: Step): string[] {
    const ids = step.pins ?? [], g = step.goal;
    if (g?.kind !== 'find' || this.state.passed.includes(step.id)) return ids;
    const found = this.state.found?.[step.id] ?? [];
    return ids.filter(id => !g.items.some(i => i.pin === id) || found.includes(id));
  }
  /** The thing a find task asks for now (null once all are found). */
  private findItem(step = this.step()) {
    const g = step.goal;
    if (g?.kind !== 'find') return null;
    const found = this.state.found?.[step.id] ?? [];
    return g.items.find(i => !found.includes(i.pin)) ?? null;
  }
  /** The word a find task asks for, said (again). */
  private sayFindWord() {
    const step = this.step(), it = this.findItem(step);
    if (it?.audio && !this.state.passed.includes(step.id)) this.voice?.play(it.audio);
  }
  /** Whether a point of the picture is on a pin's pieces. */
  private hits(pinId: string, x: number, y: number): boolean {
    const pin = this.lesson!.pins?.[pinId], path = pin ? this.stage?.pick(pin.on, x, y) : null;
    return !!pin && !!path && (pin.hit ?? [pin.anchor]).some(n => path.includes(n));
  }
  /** A thing found: the one asked for (its pin shown, its word said, the next asked for), or another (named, and the ask repeated). */
  private found(step: Step, pinId: string) {
    const L = this.lesson!, g = step.goal as Extract<Goal, { kind: 'find' }>, list = ((this.state.found ??= {})[step.id] ??= []);
    const want = this.findItem(step), pin = L.pins![pinId], item = g.items.find(i => i.pin === pinId)!;
    this.touch();
    clearTimeout(this.findTimer);
    if (list.includes(pinId)) { this.openPin(pinId); return; }
    if (want && want.pin !== pinId) {
      const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
      this.emit('attempt', { result: 'fail', value: pin.text, attempts: n });
      this.miss();
      if (item.audio) this.voice?.play(item.audio);
      const msg = `That's the ${pin.text}. Find the ${L.pins![want.pin].text}.`;
      this.ui!.passed(msg, true); this.ui!.announce(msg, true);
      this.save();
      return;
    }
    list.push(pinId);
    this.ui!.setPins(this.pinsShown(step), true);
    { const p = this.stage?.anchor(pin.on, pin.anchor); this.award(10, p ? this.ui!.cardAt(p) : null); }
    this.emit('hotspot', { pin: pinId, found: true });
    if (item.audio) this.voice?.play(item.audio);
    const next = this.findItem(step);
    if (!next) { this.pass(step); return; }
    this.sound.chime();
    this.ui!.prompt(`Find the ${L.pins![next.pin].text}.`);
    this.ui!.progress(`${list.length} of ${g.items.length}`);
    this.ui!.announce(`Found the ${pin.text}. Now find the ${L.pins![next.pin].text}.`, true);
    // the next word once this one has been said
    this.findTimer = setTimeout(() => this.sayFindWord(), ((item.audio && L.audio?.[item.audio]?.seconds) || .6) * 1000 + 500);
    this.save();
  }
  /** A phrase heard to its end: counted, and a listening task judged. */
  private heard(id: string) {
    const step = this.step(), g = step.goal, list = ((this.state.heard ??= {})[step.id] ??= []);
    if (!list.includes(id)) list.push(id);
    this.save();
    if (g?.kind !== 'listen' || this.state.passed.includes(step.id)) return;
    const have = (step.phrases ?? []).filter(p => list.includes(p.audio)).length;
    if (have >= (g.count ?? step.phrases?.length ?? 1)) this.pass(step);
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
    this.cross(from, index);
    if (focus) requestAnimationFrame(() => this.ui?.focusControl());
  }
  private cross(from: number, index: number) {
    const L = this.lesson!;
    // an explore lesson: a journey's next leg plays (the take moves the camera and the truck); anywhere else, the camera flies
    const travel = this.explore && !!L.steps[index].travel && L.steps[index].track === L.steps[from].track && this.trackNext() === index;
    // a place apart from the map (a studio) is reached by a dissolve, never a flight across the world
    const dissolve = this.explore && !travel && (L.steps[index].arrive === 'dissolve' || L.steps[from].arrive === 'dissolve');
    // a lesson whose steps open in any order: what the steps before this one earn is the learner's, what it and those
    // after it earn is not yet (unless they have done them)
    if (L.free) {
      for (const s of L.steps.slice(index)) if (!this.state.passed.includes(s.id)) for (const k of Object.keys(s.sets ?? {})) if (this.state.facts) delete this.state.facts[k];
      this.credit(this.state, index);
      this.ui!.factsChanged(this.state.facts);
    }
    this.flightOwn = Math.max(L.steps[index].flight ?? 0, L.steps[from].flight ?? 0);
    this.show(index, index > from ? 1 : -1, false);
    if (dissolve) { this.flight = null; this.ui!.freeze(); this.t = this.target = L.steps[index].at; this.dissolving = true; this.invalidate(); }
    else if (this.explore && !travel) this.fly(L.steps[index].at); else this.moveTo(L.steps[index].at, !this.explore);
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

  /**
   * The camera flown to where a step rests: the world set at that step's moment at once, the camera from where it is now
   * to the step's view along a flight path (up and across when the places are far apart); without motion, a dissolve.
   */
  private fly(at: number) {
    const st = this.stage, from = st?.lastView, to = st?.viewAt(at);
    if (!st || !from || !to || this.reduced()) { this.flight = null; this.moveTo(at, true); return; }
    const same = from.view3d.every((v, i) => Math.abs(v - (to.view3d[i] ?? v)) < 1e-6);
    this.t = this.target = at;
    if (same) { this.flight = null; this.invalidate(); return; }
    const path = flightPath(from.view3d, to.view3d), [lo, hi] = this.lesson?.flight ?? [0, 99], dur = this.flightOwn || Math.max(lo, Math.min(hi, path.dur));
    this.flight = { start: performance.now(), dur: dur * 1000, at: path.at, up3d: to.up3d };
    this.emit('view', { flight: Math.round(dur * 10) / 10 });
    this.invalidate();
  }

  private setKnob(name: string, index: number, source: 'input' | 'set') {
    const k = this.lesson!.knobs[name], n = k.stops.length;
    index = Math.max(0, Math.min(n - 1, Math.round(index)));
    const prev = this.state.knobs[name] ?? 0;
    if (source === 'input' && index === prev) return;
    if (source === 'input' && !this.replaying) this.note(name, index, source);
    this.state.knobs[name] = index;
    const to = index / (n - 1), from = this.shown[name] ?? to;
    const less = this.reduced();
    // a detent's small spring; a thing carried across, eased over its own time
    this.springs.set(name, { from, to, start: performance.now(), dur: less ? 120 : k.ms ?? 180, ease: less ? EASE_OUT : k.ms ? EASE_IO : SPRING });
    this.ui?.setKnob(name, index);
    this.writeUrl(false);
    if (source === 'input') {
      this.touch();
      const kind = k.sound ?? (k.style === 'chips' ? 'toggle' : 'clicks');
      if (kind === 'toggle') this.sound.toggle(); else if (kind === 'tick') this.sound.ticks(Math.abs(index - prev)); else if (kind === 'clicks') this.sound.clicks(Math.abs(index - prev));
      this.emit('input', { knob: name, value: k.stops[index], from: k.stops[prev] });
      const note = k.notes?.[index];
      this.ui?.announce(`${k.label}: ${k.stops[index]}.${note ? ` ${note}.` : ''}`);
      this.ui?.camera?.input(this.state.passed.includes(this.step().id));
      this.onInput(name, index);
    }
    this.save();
    this.invalidate();
  }

  /** A knob whose handle stands where a play left it (Handle.now): taken up from there, so a press on the stop it was left at is a turn of it. */
  private fromHere(name: string) {
    const at = this.ui?.atlas?.stopOf(name), n = this.lesson!.knobs[name]?.stops.length ?? 0;
    if (at === undefined || n < 2 || at === this.state.knobs[name]) return;
    this.state.knobs[name] = at; this.shown[name] = at / (n - 1); this.springs.delete(name);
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
    if (g?.kind === 'total' && name in g.parts && !this.state.passed.includes(step.id)) { this.judgeTotal(step); return; }
    if (!g || !('knob' in g) || g.knob !== name || this.state.passed.includes(step.id)) return;
    this.ui!.prompt(step.prompt ?? '');
    if (g.kind === 'visited') {
      const v = this.state.visited[step.id] ??= [], k = this.lesson!.knobs[g.knob];
      if (!v.includes(index)) v.push(index);
      this.ui!.progress(this.visitedText(step));
      if (g.stops?.length ? g.stops.every(s => v.includes(k.stops.indexOf(s))) : v.length >= (g.count ?? 3)) this.pass(step);
    } else if ((g.kind === 'equals' || g.kind === 'range') && !g.capture) this.armHold();
  }
  /** A budget's task: its sum shown, and passed once it is within the limit when the thing moved has landed. */
  private judgeTotal(step: Step) {
    const g = step.goal as Extract<Goal, { kind: 'total' }>, wait = Math.max(...Object.keys(g.parts).map(k => this.lesson!.knobs[k]?.ms ?? 180));
    this.ui!.progress(this.totalText(g));
    clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => { if (this.step() === step && this.totalOf(g) <= g.atMost + 1e-9) this.pass(step); }, wait + 150);
  }
  /** A knob's task is judged once the value has stayed put for its hold: passing through the answer does not count. */
  private armHold() {
    const step = this.step(), g = step.goal;
    if (!g || (g.kind !== 'equals' && g.kind !== 'range') || g.capture || this.state.passed.includes(step.id)) return;
    clearTimeout(this.holdTimer);
    this.holdTimer = setTimeout(() => this.settle(step, false), (g.hold ?? .4) * 1000);
  }
  /**
   * A knob's task judged: after its hold (a wrong stop is an attempt only once the hand has let go, and only once for
   * the same stop), or by Capture (every press is an attempt).
   */
  private settle(step: Step, captured: boolean) {
    if (this.step() !== step || this.state.passed.includes(step.id) || !step.goal) return;
    const g = step.goal, w = this.wanted(g);
    if (!w || (g.kind !== 'equals' && g.kind !== 'range')) return;
    const k = this.lesson!.knobs[g.knob], i = this.state.knobs[g.knob];
    if (i >= w[0] && i <= w[1]) {
      // a camera lesson's capture is judged by the picture too: a check not holding, a subject the focus has left
      const why = captured ? this.ui?.camera?.veto() ?? null : null;
      if (!why) { this.pass(step); return; }
      const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
      this.emit('attempt', { result: 'fail', value: k.stops[i], attempts: n, via: 'capture', why });
      this.ui!.passed(why, true); this.ui!.announce(why, true); this.save();
      return;
    }
    if (!captured && (this.dragging.has(g.knob) || this.lastAttempt[step.id] === i)) return;
    this.lastAttempt[step.id] = i;
    const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
    this.emit('attempt', { result: 'fail', value: k.stops[i], attempts: n, ...(captured && { via: 'capture' }) });
    // (a camera lesson says what the picture shows is wrong: the check that fails, a subject the focus has left; then which way to turn)
    const way = (i < w[0] ? step.retry?.below : step.retry?.above) ?? step.retry?.other, seen = captured ? this.ui?.camera?.veto(false) ?? null : null;
    const msg = seen ? (step.checks && way ? `${seen} ${way}` : seen) : way ?? 'Not quite. Try again.';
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
    this.printShot(step);
  }
  /** A camera lesson's capture (camera.ts): the photo printed with its EXIF and a verdict, a keeper once the task is passed. */
  private printShot(step: Step) {
    const cam = this.ui?.camera, L = this.lesson!;
    if (!cam) return;
    const spec = L.camera ?? {}, name = spec.knob ?? Object.keys(L.knobs)[0], k = L.knobs[name];
    if (!k) return;
    const i = this.state.knobs[name] ?? 0, ok = this.state.passed.includes(step.id), pr = step.print;
    // (the photo as its settings draw it: the camera's aids, zebra stripes and the like, are not in it)
    const rec = cam.shotNow(step), shot = this.shotAt(step.id, rec.knobs, rec.focus);
    // cropped round what the verdict is about (the reticles' points), near the picture's own scale: shrunk whole, a soft
    // background would read as sharp in a print 200 px wide
    let crop: [number, number, number, number] | undefined;
    const pts = (step.viewfinder?.reticles ?? []).map(r => this.stage?.anchor(r.on, r.anchor)).filter((p): p is [number, number] => !!p);
    if (shot && pts.length) {
      const k = shot.width / STAGE.view.w, w = 360 * k, hh = w * 222 / 392;
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length * k, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length * k;
      crop = [Math.max(0, Math.min(shot.width - w, cx - w / 2)), Math.max(0, Math.min(shot.height - hh, cy - hh / 2)), w, hh];
    }
    void crop;
    cam.capture(shot, cam.exifLine(), ok ? pr?.ok ?? 'A keeper' : pr?.no ?? 'Not this one', ok);
  }
  /** An answer card picked: right when it is the stop the picture was made at; each answer says why. */
  private answer(option: string) {
    const step = this.step(), g = step.goal;
    if (g?.kind !== 'choice' || this.state.passed.includes(step.id)) return;
    this.touch();
    const k = g.knob ? this.lesson!.knobs[g.knob] : undefined, why = g.explain?.[option] ?? '';
    const right = g.answer !== undefined ? option === g.answer : !!k && k.stops[this.state.knobs[g.knob!] ?? 0] === option;
    this.ui?.tools?.answered(option, right);
    if (right) { this.pass(step, `${step.passed ?? 'Correct!'} ${why}`.trim(), option); return; }
    const n = this.state.attempts[step.id] = (this.state.attempts[step.id] ?? 0) + 1;
    this.emit('attempt', { result: 'fail', value: option, attempts: n });
    this.miss();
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
    // what the step earns, unless the learner already chose it (a seat picked in the conversation)
    if (step.sets) { this.state.facts ??= {}; for (const [k, v] of Object.entries(step.sets)) this.state.facts[k] ??= this.fill(step, v); }
    // the header's pass shows what changed (the gate); a printed pass fills it as it lands instead
    if (!step.passSay?.some(l => l.fx === 'print')) this.ui?.hud.setTicket(this.state.facts);
    this.emit('step-passed', { attempts: n, ...(step.sets && { facts: { ...this.state.facts } }) });
    const said = this.fill(step, message ?? step.passed ?? 'Done.');
    this.ui!.passed(said, false);
    this.ui!.nav(this.index(), this.state, this.reach());
    this.sound.chime();
    this.ui!.announce(said, true);
    this.touch();
    this.play(step.onPass ?? []);
    this.ui!.talk?.afterPass();
    this.ui!.factsChanged(this.state.facts);
    this.ui!.ed?.afterPass();
    // the step's points (half again on a first try), confetti where the step asks for it
    if (step.points) this.award(Math.round(step.points * (n === 1 ? 1.5 : 1)), this.ui!.stage.querySelector('.primary:not(:disabled)'));
    if (step.confetti && !step.end) this.ui!.confetti(this.reduced());
    const goals = this.lesson!.steps.filter(s => s.goal);
    if (!this.state.completed && goals.every(s => this.state.passed.includes(s.id))) {
      this.state.completed = Date.now();
      this.emit('completed', { score: 1, passed: goals.length, of: goals.length, attempts: Object.values(this.state.attempts).reduce((a, b) => a + b, 0), seconds: Math.round((this.state.completed - this.state.started) / 1000) });
    }
    this.save();
  }

  /** Points won, a right answer counted in the run of them; they rise from where they were won (an element, a point of the card). */
  private award(points: number, at: Element | [number, number] | null) {
    if (!points || !this.state || !this.ui) return;
    this.state.score = (this.state.score ?? 0) + points;
    this.state.streak = (this.state.streak ?? 0) + 1;
    this.state.best = Math.max(this.state.best ?? 0, this.state.streak);
    this.ui.points(`+${points}`, at);
    this.ui.hud.setScore(this.state.score, this.state.streak, true);
    this.save();
  }
  /** A wrong answer: the run of right answers ends. */
  private miss() { if (!this.state || !this.ui) return; this.state.streak = 0; this.ui.hud.setScore(this.state.score ?? 0, 0); this.save(); }
  /** A boarding pass printed where the speaker is and flown up to the header's ticket. */
  private printPass() {
    const ui = this.ui, step = this.step();
    if (!ui) return;
    // out of the speaker's printer when its part has one, else just below the speaker
    const sp = step.speaker, pr = sp && this.stage ? this.stage.anchor(sp.on, 'printer') : null, t = this.lesson!.steps.find(x => x.ticket)?.ticket;
    // where it comes out: the printer when it is in view and clear of a split step's panel, else below the speaker
    const usable = (q: [number, number] | null) => !!q && q[0] > (step.layout === 'split' ? geoOf(this.lesson!).panel + 90 : 90) && q[0] < STAGE.view.w - 90 && q[1] > 120 && q[1] < STAGE.view.h - 60;
    const sp2 = sp && this.stage ? this.stage.anchor(sp.on, sp.anchor) : null;
    // (low in the picture, at the counter: the speaker's words are higher up, beside or under the face)
    const at = usable(pr) ? ui.cardAt(pr!) : sp2 ? ui.cardAt([Math.max(sp2[0] - 140, (step.layout === 'split' ? geoOf(this.lesson!).panel : 0) + 120), STAGE.view.h - 92]) : ui.cardAt([STAGE.view.w / 2, STAGE.view.h / 2]);
    void printPass(ui.stage, at, ui.hud.ticketBox(ui.stage), [t?.from?.[0] ?? '', t?.to?.[0] ?? ''], this.reduced()).then(() => ui.hud.setTicket(this.state.facts));
  }
  /** A thing's picture flying between the picture (the pack's place in it) and its row: out of the place, or back into it. */
  private flyThing(img: string, row: HTMLElement, out: boolean) {
    const ui = this.ui, at = this.step().pack?.at, p = at && this.stage ? this.stage.anchor(at.on, at.anchor) : null;
    if (!ui || !p || !img) return;
    const [x, y] = ui.cardAt(p), place: [number, number, number, number] = [x - 40, y - 40, 80, 80], box = ui.cardBox(row.querySelector('img') ?? row);
    flyPicture(ui.stage, img, out ? place : box, out ? box : place, this.reduced());
  }

  private openPin(id: string, at?: [number, number]) {
    const pin = this.lesson!.pins?.[id];
    if (pin?.go) { const i = this.lesson!.steps.findIndex(s => s.id === pin.go); this.emit('hotspot', { pin: id }); if (i >= 0) this.go(i, true); return; }
    if (!(pin?.tip || pin?.card) || !this.ui) return;
    if (this.openPinId === id && this.ui.tipOpen) { this.ui.hideTip(); this.openPinId = null; this.ui.camera?.pinOpened(null); return; }
    const box = this.ui.pinBox(id), [x, y] = at ?? (box ? [box[0], box[1] + box[3] + 8] : [24, 24]);
    if (pin.card) this.ui.showCard(pin, x, y); else this.ui.showTip(pin.tip!, x, y, pin.n !== undefined ? { n: pin.n, title: pin.text } : undefined);
    this.openPinId = id;
    // what the pin shows when opened (a lens cut open to what is inside it)
    for (const [n, v] of Object.entries(pin.set ?? {})) { const j = this.lesson!.knobs[n]?.stops.indexOf(v) ?? -1; if (j >= 0) this.setKnob(n, j, 'input'); }
    this.ui.camera?.pinOpened(id);
    this.emit('hotspot', { pin: id });
    // a task to click a part is done by opening its pin too
    const step = this.step(), g = step.goal;
    if (g?.kind === 'clicked' && g.on === pin.on) this.pass(step);
  }
  private clickView(x: number, y: number) {
    // an editorial step's things (editorial.ts) take the click first
    if (this.ui?.ed?.click(x, y)) return;
    // a camera lesson's photo: a tap focuses there
    if (this.ui?.camera?.tap(x, y)) { this.touch(); this.emit('input', { focus: 'tap' }); return; }
    const step = this.step(), g = step.goal;
    // a thing to find: the one asked for, or another one (named)
    if (g?.kind === 'find' && !this.state.passed.includes(step.id)) {
      const it = g.items.find(i => this.hits(i.pin, x, y));
      if (it) { this.found(step, it.pin); return; }
    }
    // a piece that moves a thing (its knob to a stop, or to its other end)
    if (step.taps) {
      const path = this.stage?.pick(step.taps.on, x, y), key = path && Object.keys(step.taps.map).find(n => path.includes(n));
      if (key) {
        const m = step.taps.map[key], k = this.lesson!.knobs[m.knob];
        if (k) this.setKnob(m.knob, m.to !== undefined ? k.stops.indexOf(m.to) : (this.state.knobs[m.knob] ?? 0) > 0 ? 0 : k.stops.length - 1, 'input');
        return;
      }
    }
    if (g?.kind === 'clicked' && !this.state.passed.includes(step.id) && this.stage?.pick(g.on, x, y)) {
      this.emit('hotspot', { part: g.on });
      this.pass(step);
    }
    for (const id of this.step().pins ?? []) {
      const pin = this.lesson!.pins?.[id];
      const path = pin ? this.stage?.pick(pin.on, x, y) : null;
      if (pin && path && (pin.hit ?? [pin.anchor]).some(n => path.includes(n))) { this.openPin(id, [x + 14, y + 14]); return; }
    }
    this.ui?.hideTip(); this.openPinId = null; this.ui?.camera?.pinOpened(null);
  }
  /** A wheel over the part a knob drives turns the knob a stop at a time; anywhere else the page scrolls as usual. */
  private wheelView(x: number, y: number, dy: number): boolean {
    const zr = this.step().look?.zoom ?? this.step().orbit?.zoom;
    if (zr && this.explore && !this.flight) {
      const O = this.orbit;
      O.zoom = Math.max(zr[0], Math.min(zr[1], O.zoom * Math.exp(dy * .0012)));
      O.still = performance.now(); this.touch(); this.invalidate();
      return true;
    }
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
    if (this.lesson?.fill && (this.lesson.chrome === 'atlas' || this.lesson.chrome === 'immersive')) {
      // the card's height the lesson's (600), its width as the place is shaped; a tall narrow place: a narrow card
      const base = this.lesson.viewport?.[1] ?? 600, hh = this.clientHeight > 80 ? this.clientHeight : 0;
      if (!hh) this.style.height = `${Math.round(w * base / (this.lesson.viewport?.[0] ?? 960))}px`;
      const a = w / (hh || w * base / (this.lesson.viewport?.[0] ?? 960)), narrow = a < .9;
      // (a place taller than the lesson's shape keeps its width, more paper above and below, so the designed frame is never cut at the sides)
      const vw = this.lesson.viewport?.[0] ?? 960, W = narrow ? 440 : Math.round(Math.max(760, Math.min(1700, a < vw / base ? vw : base * a))), H = Math.round(W / a);
      if (!this.card || this.card[0] !== W || this.card[1] !== H) {
        this.card = [W, H]; this.narrow = narrow;
        this.ui.resize(W, H, narrow); this.stage?.resize(W, H);
        if (this.stage) this.stage.renderer.minAspect = narrow ? 0 : vw / base;
        this.compareDue = true;
      }
    }
    const s = w / STAGE.w;
    this.ui.setScale(s);
    if (!this.stage) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.min(2600, Math.round(STAGE.view.w * s * dpr)), ch = Math.round(cw * STAGE.view.h / STAGE.view.w), c = this.ui.canvas;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; this.stage.renderer.renderer.setSize(cw, ch, false); this.compareDue = true; this.invalidate(); }
  }

  /** Draw on the next frame (once, however often asked); off screen, when it is next seen. */
  invalidate() {
    if (!this.stage || this.queued) return;
    if (!this.onScreen) { this.pending = true; return; }
    this.last = this.stirred = performance.now();
    this.queued = requestAnimationFrame(this.tick);
  }
  /** The loop's own next frame: what only loops, not asked for by anything that changed. */
  private loopOn = () => {
    this.later = 0;
    if (this.queued || !this.stage) return;
    if (!this.onScreen) { this.pending = true; return; }
    this.queued = requestAnimationFrame(this.tick);
  };
  /**
   * What only loops (traffic, a drift) held still while nobody looks (the studio: its window is not the one in use, or
   * nothing has been touched a while), from where it was when let go. Anything the learner does is drawn as ever.
   */
  rest(on: boolean) {
    if (on === (this.restedAt !== null)) return;
    if (on) { this.restedAt = performance.now(); clearTimeout(this.later); this.later = 0; return; }
    const held = performance.now() - this.restedAt!;
    this.restedAt = null;
    for (const [name, p] of this.playing) if (this.loops(name)) p.start += held;
    this.invalidate();
  }
  private loops(name: string) { return !!this.lesson?.moves?.[name]?.loop || !!this.lesson?.ambient?.includes(name); }
  /** Whether a loop that plays can change the picture from where the camera stands (looked at once a second). */
  private loopsSeen(now: number): boolean {
    const step = this.state!.step;
    if (this.loopsShow && this.loopsShow.step === step && now - this.loopsShow.at < 1000) return this.loopsShow.show;
    const show = [...this.playing.keys()].some(n => this.loops(n) && (this.lesson!.moves?.[n]?.drives ?? []).some(d => { const [node, ch] = d.split('.'); return this.stage!.shows(node, ch); }));
    this.loopsShow = { at: now, step, show };
    return show;
  }
  private tick = (now: number) => {
    this.queued = 0;
    if (!this.stage || !this.lesson) return;
    if (!this.onScreen) { this.pending = true; return; }
    // a 120 Hz display asks twice as often as anything here needs: the frame waits for the next one
    if (!this.everyFrame && lessonClock.running && now - this.drawnAt < 1000 / LIVE - 3 && now >= this.drawnAt) { this.queued = requestAnimationFrame(this.tick); return; }
    this.drawnAt = now;
    const dt = Math.min(.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    let busy = false, turning = false;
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
    const { owned, moving, ambient } = this.ownedNow(now);
    if (moving) busy = true;
    let view: { view3d: import('../mg/types.ts').View3D; up3d?: [number, number, number] } | undefined;
    if (this.flight) {
      const k = (now - this.flight.start) / this.flight.dur;
      if (k >= 1) { this.flight = null; busy = true; }
      else { view = { view3d: this.flight.at(EASE_IO(Math.max(0, k))), up3d: this.flight.up3d }; busy = true; }
    }
    // the atlas chrome's turntable: the step's view turned round its point (dragged, eased to a preset, slowly while idle)
    const ob = this.step().orbit, lk = this.step().look;
    if ((ob || lk) && !this.flight && this.t === this.target) {
      const O = this.orbit;
      if (O.ease) { const k = Math.min(1, (now - O.ease.start) / 900); O.yaw = O.ease.from + (O.ease.to - O.ease.from) * EASE_IO(k); if (k >= 1) O.ease = null; busy = true; }
      else if (ob && !O.drag && ob.idle && now - O.still > 3500 && !this.reduced() && this.restedAt === null) { O.phase = (O.phase ?? 0) + dt; O.yaw = (O.sway ?? 0) + ob.idle * Math.sin(O.phase * .32); turning = true; }
      O.base ??= this.stage.viewAt(this.step().at)?.view3d ?? null;
      if (O.base && (O.yaw || O.zoom !== 1 || O.pan[0] || O.pan[1])) view = { view3d: this.looked(O.base) };
    }
    this.stage.draw(this.t, owned, view, this.narrow ? v => this.narrowView(v) : undefined);
    this.redrawLive = () => this.stage?.draw(this.t, owned, view, this.narrow ? v => this.narrowView(v) : undefined);
    this.stats.frames++;
    const ui = this.ui!, resting = this.t === this.target && !this.flight, anchor = (on: string, name: string) => this.stage!.anchor(on, name);
    // (while the camera flies, a step's pins wait for it to land: the things they name are still far off)
    ui.placePins(id => { const p = this.lesson!.pins?.[id]; return p && !this.flight ? this.stage!.anchor(p.on, p.anchor) : null; });
    // a camera lesson's picture in picture (camera.ts): the take drawn at another step's view with the knobs as they are,
    // copied, and the live picture drawn again over it before the frame is shown
    const cam = ui.camera;
    if (cam?.pipDue && resting) {
      const pip = this.step().pip, ps = pip && this.lesson.steps.find(x => x.id === pip.step);
      if (ps) { this.stage.draw(ps.at, owned); cam.pipFrom(ui.canvas); this.stage.draw(this.t, owned, view); }
      if (!this.springs.size) cam.pipDue = false;
    }
    ui.tools?.frame(ui.canvas, anchor, resting);
    cam?.frame(ui.canvas, resting, anchor);
    ui.talk?.frame(anchor);
    ui.ed?.frame(anchor);
    ui.atlas?.frame(anchor, !!this.flight, STAGE.view.w, STAGE.view.h, Math.abs(this.orbit.yaw) > .5 || this.orbit.zoom !== 1);
    // what is still loading: the whole picture's first time (the map's terrain), then a step's own model
    if (ui.atlas) {
      const first = this.stage.loaded('terrain/');
      ui.atlas.loading(this.shownOnce ? null : first);
      if (first >= 1 && !this.shownOnce) { this.shownOnce = true; }
      const needs = this.step().needs, k = needs ? this.stage.loaded(needs) : 1;
      ui.atlas.note(needs && k < 1 && !this.flight ? `Loading ${this.step().title}… ${Math.round(k * 100)}%` : null);
    }
    // the step's speech once the camera has arrived (its bubbles placed by where things now are)
    if (resting && this.talkDue) { this.talkDue = false; ui.talk?.begin(); ui.games?.begin(); ui.ed?.begin(); this.sayFindWord(); if (cam && this.step().viewfinder) { this.sound.beep(); cam.focusLock(); } }
    if (this.dissolving) { this.dissolving = false; ui.thaw(); }
    // what is drawn from a still camera (a comparison's other picture) once it rests, or the canvas changed size
    if (resting && (!this.resting || this.compareDue)) { this.compareDue = false; ui.tools?.rested(); }
    this.resting = resting;
    // the lesson's clock held still (the studio's pause): what moves is where it was, drawn again when the clock goes on
    if (!lessonClock.running && !lessonClock.seeking) return;
    // (something drawn above may have asked for the next frame already: a second one beside it never ended, and a lesson
    // came to draw each frame two, three, four times over, one more a step opened)
    if (busy) { this.stirred = now; this.queued ||= requestAnimationFrame(this.tick); }
    // only loops move (traffic on a map, a drift): about 30 frames a second, while any of it shows; else a frame a second,
    // once what a part moves by itself after a change (a drop, a wash) has had time to end
    else if ((ambient || turning) && !this.later && this.restedAt === null) {
      const idle = !turning && now - this.stirred > SETTLING && !this.loopsSeen(now);
      this.later = setTimeout(this.loopOn, this.everyFrame ? 1 : idle ? 1000 : 26);
    }
  };

  /**
   * The channels the lesson drives, as they are now: each knob's (eased) and each move's (its keys at its time, a
   * letting-go one fading out over 0.4 s, those of one channel added up); `stops` puts knobs at other values (0 → 1).
   */
  private ownedNow(now: number, stops: Record<string, number> = {}, plain = false): { owned: [string, string, number][]; moving: boolean; ambient: boolean } {
    const at = this.restedAt ?? now;
    const L = this.lesson!, owned: [string, string, number][] = [], sums = new Map<string, number>();
    for (const [name, k] of Object.entries(L.knobs)) for (const d of k.drives) { const [node, ch] = d.split('.'); owned.push([node, ch, stops[name] ?? this.shown[name] ?? 0]); }
    for (const m of Object.values(L.moves ?? {})) for (const d of m.drives) sums.set(d, 0);
    let moving = false, ambient = false;
    const always = new Set(L.ambient ?? []);
    for (const [name, p] of this.playing) {
      const m = L.moves?.[name], end = m?.keys.at(-1)?.[0] ?? 0;
      let t = ((this.loops(name) ? at : now) - p.start) / 1000;
      // a move that holds stays at its last value until the step changes
      if (!m || (!m.loop && !m.hold && t >= end)) { this.playing.delete(name); continue; }
      const held = !!m.hold && !m.loop && t >= end && p.fading === undefined;
      if (m.loop && end > 0) t %= end;
      else if (m.hold) t = Math.min(t, end);
      let v = keysAt(m.keys, t);
      if (p.fading !== undefined) { const f = 1 - (now - p.fading) / 400; if (f <= 0) { this.playing.delete(name); continue; } v *= f; }
      for (const d of m.drives) sums.set(d, (sums.get(d) ?? 0) + v);
      if ((always.has(name) || m.loop) && p.fading === undefined) ambient = true; else if (!held) moving = true;
    }
    for (const [d, v] of sums) { const [node, ch] = d.split('.'); owned.push([node, ch, v]); }
    if (this.hoverCh) owned.push(this.hoverCh);
    // an editorial step's own (the agent's state, the board, a display's unit), on the lesson's stage
    if (this.edSet.size) { const node = L.stage.scene.seq.instances?.find(i => i.type !== 'camera')?.id; if (node) for (const [ch, v] of this.edSet) owned.push([node, ch, v]); }
    // a camera lesson's own (the focus a tap set), over the take's
    const co = plain ? null : this.ui?.camera?.owned(now);
    if (co) { owned.push(...co.owned); if (co.moving) moving = true; }
    return { owned, moving, ambient };
  }

  /** Moves started by name (one playing starts again); a looping one not where less motion is asked for. */
  private play(names: string[]) {
    const now = performance.now(), less = this.reduced();
    for (const n of names) { const m = this.lesson?.moves?.[n]; if (m && !(m.loop && less)) this.playing.set(n, { start: now }); }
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
  private pointerOver(x: number, y: number): 'grab' | 'tap' | null {
    if (!this.lesson || !this.state || !this.stage) return null;
    const step = this.step(), hov = step.hover;
    if (hov) {
      const over = x >= 0 && !!this.stage.pick(hov.on, x, y), p = this.playing.get(hov.move);
      if (over && (!p || p.fading !== undefined)) this.play([hov.move]);
      else if (!over && p && p.fading === undefined) { p.fading = performance.now(); this.invalidate(); }
    }
    if (x < 0) return null;
    if (this.ui?.ed?.over(x, y)) return 'tap';
    if (step.orbit || step.look) return 'grab';
    if (step.ring && this.stage.pick(step.ring.on, x, y)) return 'grab';
    if (step.scrub && this.stage.pick(step.scrub.on, x, y)) return 'grab';
    // what a click does something to: a thing to find, a piece that moves a thing, a pin's pieces
    const g = step.goal;
    if (g?.kind === 'find' && !this.state.passed.includes(step.id) && g.items.some(i => this.hits(i.pin, x, y))) return 'tap';
    if (step.taps) { const path = this.stage.pick(step.taps.on, x, y); if (path && Object.keys(step.taps.map).some(n => path.includes(n))) return 'tap'; }
    if ((step.pins ?? []).some(id => (this.lesson!.pins?.[id]?.tip || this.lesson!.pins?.[id]?.card || this.lesson!.pins?.[id]?.go) && this.pinsShown(step).includes(id) && this.hits(id, x, y))) return 'tap';
    return null;
  }

  /** A press on a step's ring takes hold of it: turning round its axis turns its knob a stop each `deg`. */
  private grabRing(x: number, y: number): boolean {
    if ((this.step().orbit || this.step().look) && this.stage && !this.flight) { this.orbit.drag = { x0: x, y0: y, yaw0: this.orbit.yaw, pan0: [...this.orbit.pan] }; this.orbit.ease = null; this.orbit.still = performance.now(); this.touch(); return true; }
    const r = this.step().ring, st = this.stage, sc = this.step().scrub;
    // a knob dragged across its part (an iris opened and closed by a drag over the lens)
    if (sc && st?.pick(sc.on, x, y) && this.lesson!.knobs[sc.knob]) { this.touch(); this.scrub = { knob: sc.knob, x0: x, from: this.state.knobs[sc.knob] ?? 0, px: sc.px ?? 44 }; this.dragging.add(sc.knob); return true; }
    if (!r || !st || !st.pick(r.on, x, y)) return false;
    const c = st.anchor(r.on, r.axis);
    if (!c) return false;
    this.touch();
    this.ring = { knob: r.knob, cx: c[0], cy: c[1], sign: st.turnSign(r.on, r.axis), last: Math.atan2(y - c[1], x - c[0]), turned: 0, from: this.state.knobs[r.knob] ?? 0 };
    this.dragging.add(r.knob);
    return true;
  }
  private turnRing(x: number, y: number) {
    if (this.orbit.drag) {
      const O = this.orbit, D = O.drag!, lk = this.step().look;
      if (lk?.pan && O.base) {
        // the ground follows the hand: across along the camera's right, up the picture along the ground away from it
        const b = O.base, dx = b[0] - b[3], dy = b[1] - b[4], dz = b[2] - b[5], d = Math.hypot(dx, dy, dz) * O.zoom, a = Math.atan2(dx, dz), pitch = Math.asin(Math.max(.2, Math.min(1, dy / (Math.hypot(dx, dy, dz) || 1))));
        const per = 2 * d * Math.tan(b[6] * Math.PI / 360) / STAGE.view.h, mx = (x - D.x0) * per, my = (y - D.y0) * per / Math.sin(pitch);
        let px = D.pan0[0] - Math.cos(a) * mx - Math.sin(a) * my, pz = D.pan0[1] + Math.sin(a) * mx - Math.cos(a) * my;
        const m = Math.hypot(px, pz); if (m > lk.pan) { px *= lk.pan / m; pz *= lk.pan / m; }
        O.pan = [px, pz];
      } else if (this.step().orbit || lk?.turn) {
        O.yaw = D.yaw0 - (x - D.x0) * .45;
        if (lk?.turn && !this.step().orbit) O.yaw = Math.max(-lk.turn, Math.min(lk.turn, O.yaw));
      }
      O.still = performance.now(); this.invalidate(); return;
    }
    if (this.scrub) {
      const s = this.scrub, k = this.lesson!.knobs[s.knob], to = Math.max(0, Math.min(k.stops.length - 1, Math.round(s.from + (x - s.x0) / s.px)));
      if (to !== this.state.knobs[s.knob]) this.setKnob(s.knob, to, 'input');
      return;
    }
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
    if (this.orbit.drag) { this.orbit.drag = null; this.orbit.still = performance.now(); this.orbit.sway = this.orbit.yaw; this.orbit.phase = 0; return; }
    if (this.scrub) { this.dragging.delete(this.scrub.knob); this.scrub = null; this.armHold(); return; }
    const g = this.ring;
    this.ring = null;
    if (g) { this.dragging.delete(g.knob); this.armHold(); }
  }

  /**
   * A step's view as a photo (a camera lesson's keepers and references, drawn again from their settings): the knobs at
   * these stops, the others at their starts (its aids off), the focus where given. The live picture is drawn again after.
   */
  private shotAt(stepId: string, knobs: Record<string, number>, focus?: number): HTMLCanvasElement | null {
    const st = this.stage, L = this.lesson, ui = this.ui, s = L?.steps.find(x => x.id === stepId);
    if (!st || !L || !ui || !s) return null;
    const stops: Record<string, number> = {};
    for (const [n, k] of Object.entries(L.knobs)) stops[n] = (knobs[n] ?? Math.max(0, k.stops.indexOf(k.start ?? k.stops[0]))) / Math.max(1, k.stops.length - 1);
    const { owned } = this.ownedNow(performance.now(), stops, true), f = L.camera?.focus?.split('.');
    if (focus && f) owned.push([f[0], f[1], focus]);
    st.draw(s.at, owned);
    const c = document.createElement('canvas');
    c.width = ui.canvas.width; c.height = ui.canvas.height;
    c.getContext('2d')!.drawImage(ui.canvas, 0, 0);
    if (this.redrawLive) this.redrawLive(); else this.invalidate();
    return c;
  }
  /** The live picture drawn again as the last frame drew it (after the stage was drawn elsewhere for a photo). */
  private redrawLive: (() => void) | null = null;
  /** A knob held by a drag across its part: where the drag began, the stop it began at, how far a stop is. */
  private scrub: { knob: string; x0: number; from: number; px: number } | null = null;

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
    this.credit(this.state, i);
    const from = this.index();
    if (i !== from) { this.show(i, i > from ? 1 : -1, false); if (this.stage) { if (this.explore) this.fly(L.steps[i].at); else this.moveTo(L.steps[i].at, true); } }
    for (const [n, v] of Object.entries(knobs)) { const j = L.knobs[n]?.stops.indexOf(v) ?? -1; if (j >= 0) { this.note(n, j, 'set'); this.setKnob(n, j, 'set'); } }
    this.ui.nav(this.index(), this.state, this.reach());
    this.save();
    return true;
  }

  private forget() { this.again.forEach(clearTimeout); this.again = []; }
  private note(knob: string, index: number, source: 'input' | 'set') {
    if (!this.entry) return;
    // a knob turned anew: what was still to come of the last playing is dropped
    this.forget();
    const at = performance.now() - this.entry.at;
    this.moves = [...this.moves.filter(m => m.at <= at), { at, knob, index, source }];
  }

  /** How long the step on screen has played (ms of the lesson's clock). */
  get elapsed(): number { return this.entry ? performance.now() - this.entry.at : 0; }

  /**
   * The step on screen at `ms` from its start, held there: played on to it, or for an earlier moment played again from
   * the step before it, with each knob turned again when it was (whether that is then sought or played to). For the
   * studio, which holds the lesson's clock (clock.ts); what a click other than on a knob did is not played again.
   */
  async seek(ms: number) {
    if (!this.entry || !this.stage || lessonClock.seeking) return;
    let at = this.elapsed;
    if (ms < at - 1) { lessonClock.pause(); this.rewind(); at = 0; }
    await lessonClock.skip(Math.max(0, ms - at));
  }

  /** The step on screen taken back to its start: stood on the step it came from, then gone to again. */
  private rewind() {
    const e = this.entry!, L = this.lesson!;
    this.replaying = true;
    try {
      cancelAnimationFrame(this.queued); this.queued = 0;
      clearTimeout(this.later); this.later = 0;
      this.tourStop(); this.forget();
      this.flight = null; this.dissolving = false; this.ring = null;
      this.springs.clear(); this.playing.clear();
      this.state = structuredClone(e.state);
      for (const [name, k] of Object.entries(L.knobs)) { const j = this.state.knobs[name] ?? 0; this.shown[name] = j / (k.stops.length - 1); this.ui!.setKnob(name, j); }
      const travels = e.from !== e.to, first = travels ? e.from : e.to;
      this.t = this.target = !travels && !e.restoring ? 0 : L.steps[first].at;
      if (travels) {
        this.show(first, 1, true);
        this.talkDue = false;
        // drawn once, so a flight leaves from where this step's camera stands
        this.stage!.draw(this.t, this.ownedNow(performance.now()).owned);
        this.cross(first, e.to);
      } else {
        this.show(e.to, e.dir, e.restoring);
        if (!e.restoring) this.moveTo(L.steps[e.to].at, false);
      }
      this.play(L.ambient ?? []);
      this.invalidate();
    } finally { this.replaying = false; }
    e.at = performance.now();
    this.again = this.moves.map(m => setTimeout(() => {
      const was = this.replaying;
      this.replaying = true;
      try { this.setKnob(m.knob, m.index, m.source); } finally { this.replaying = was; }
    }, m.at));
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
    return { t: this.t, target: this.target, state: this.state, stats: this.stats, sound: { ...this.sound.played, state: this.sound.state }, voice: { ...this.voice?.played, now: this.voice?.playing ?? null }, shown: { ...this.shown }, playing: [...this.playing.keys()], timeEvaluate: (n: number) => this.stage?.timeEvaluate(n) ?? -1, contextLost: () => this.stage?.renderer.renderer.getContext().isContextLost() ?? null };
  }

  /** The step's view as the visitor has turned, zoomed and panned it (round the turntable's point, else what it looks at). */
  private looked(base: import('../mg/types.ts').View3D): import('../mg/types.ts').View3D {
    const O = this.orbit, ob = this.step().orbit, p: [number, number, number] = ob?.pivot ?? [base[3], base[4], base[5]];
    let v = O.yaw ? turned(base, p, O.yaw) : base;
    const k = O.zoom * (1 + (ob?.dolly ?? 0) * Math.abs(Math.sin(O.yaw * Math.PI / 180)));
    if (k !== 1) v = scaledAbout(v, p, k);
    if (O.pan[0] || O.pan[1]) v = [v[0] + O.pan[0], v[1], v[2] + O.pan[1], v[3] + O.pan[0], v[4], v[5] + O.pan[1], v[6], v[7]] as import('../mg/types.ts').View3D;
    return v;
  }
  /**
   * A narrow card's view (a phone): stood back until it shows about as much across as the wide card does; with a drawer
   * (now a sheet at the foot) the subject brought back to the middle across and up into the top half.
   */
  private narrowView(v: import('../mg/types.ts').View3D): import('../mg/types.ts').View3D {
    const a = STAGE.view.w / STAGE.view.h, step = this.step(), sheet = !!(step.dossier || step.track);
    const ex = v[0] - v[3], ey = v[1] - v[4], ez = v[2] - v[5], d = Math.hypot(ex, ey, ez) || 1, yaw = Math.atan2(ex, ez), pitch = Math.asin(Math.max(.15, Math.min(1, ey / d)));
    const half = Math.tan(v[6] * Math.PI / 360), k = Math.max(1, (sheet ? 1.15 : .92) / a);
    let T: [number, number, number] = [v[3], v[4], v[5]];
    if (sheet) {
      // the wide card's shift of its aim to the right (the drawer's share of its width) taken back
      const s = .145 * 2 * d * half * 1.6;
      T = [T[0] - Math.cos(yaw) * s, T[1], T[2] + Math.sin(yaw) * s];
      // the aim brought toward the camera along the ground: the subject sits higher, above the sheet
      const up = .24 * 2 * d * k * half / Math.sin(pitch);
      T = [T[0] + Math.sin(yaw) * up, T[1], T[2] + Math.cos(yaw) * up];
    }
    return [T[0] + ex * k, T[1] + ey * k, T[2] + ez * k, T[0], T[1], T[2], v[6], v[7]] as import('../mg/types.ts').View3D;
  }

  // ---- the atlas chrome: calls to action, the quote form's context, the turntable, the tour, the address

  /** A button pressed: the atlas chrome opens its tour, its quote form or its spec sheet's; every press is an event. */
  private cta(id: string, detail: Record<string, unknown> = {}) {
    const atlas = this.ui?.atlas;
    // (any lesson's button may open a step: "go:sandbox")
    if (!atlas && id.startsWith('go:')) { const i = this.lesson!.steps.findIndex(s => s.id === id.slice(3)); if (i >= 0) this.go(i, true); }
    if (atlas) {
      if (id.startsWith('go:')) { const i = this.lesson!.steps.findIndex(s => s.id === id.slice(3)); if (i >= 0) { this.tourStop(); this.go(i, true); } }
      else if (id === 'tour' && this.lesson?.tour?.length) this.tourStart();
      else if (/^(quote|book|contact|schedule)/.test(id)) { this.tourStop(); atlas.quote(this.contextNow()); }
      else if (/^spec/.test(id) && id !== 'spec-sheet') atlas.quote(this.contextNow(), 'spec');
    }
    this.emit('cta', { id, ...detail });
  }
  /** What is on screen, for a quote: the step's own context, the cargo chosen, the story followed. */
  private contextNow(): Record<string, string> {
    const L = this.lesson!, step = this.step(), ctx: Record<string, string> = { ...(step.context ?? {}) };
    const cargo = L.knobs.cargo, ci = this.state.knobs.cargo ?? 0;
    if (cargo && ci > 0) ctx.cargo = cargo.stops[ci];
    // what the quote form takes from the knobs (a home's configuration), as named stops
    for (const [key, kn] of Object.entries(L.quote?.knobs ?? {})) { const k = L.knobs[kn]; if (k) ctx[key] = k.notes?.[this.state.knobs[kn] ?? 0] ?? k.stops[this.state.knobs[kn] ?? 0]; }
    const tr = step.track ? L.tracks?.[step.track] : undefined;
    if (tr) { ctx.story = tr.label ?? tr.title; if (tr.route) ctx.lane = tr.route; }
    return ctx;
  }
  /** The turntable eased to a preset angle (the nearer way round). */
  private orbitTo(deg: number) {
    const O = this.orbit;
    let to = deg;
    while (to - O.yaw > 180) to -= 360;
    while (to - O.yaw < -180) to += 360;
    O.ease = { from: O.yaw, to, start: performance.now() }; O.still = performance.now(); O.sway = to; O.phase = 0;
    this.invalidate();
  }
  private tourStart() {
    if (!this.lesson?.tour?.length || !this.ui?.atlas) return;
    this.tourStop();
    this.ui?.atlas?.closeQuote();
    this.tourRun = { i: -1, t0: 0, el: 0, paused: false, timer: setInterval(() => this.tourTick(), 120), spotT: 0 };
    this.tourNext();
  }
  private tourNext() {
    const L = this.lesson!, T = L.tour!, tr = this.tourRun;
    if (!tr) return;
    tr.i++;
    if (tr.i >= T.length) { this.tourStop(); return; }
    const it = T[tr.i];
    for (const [k, v] of Object.entries(it.set ?? {})) { const j = L.knobs[k]?.stops.indexOf(v) ?? -1; if (j >= 0) this.setKnob(k, j, 'set'); }
    const i = L.steps.findIndex(s => s.id === it.step);
    if (i >= 0 && i !== this.index()) this.go(i, false);
    if (this.tourMove) { this.playing.delete(this.tourMove); this.tourMove = null; }
    if (it.play && L.moves?.[it.play]) { const idle = L.steps[i]?.idle; if (idle) this.playing.delete(idle); this.play([it.play]); this.tourMove = it.play; }
    tr.t0 = performance.now(); tr.el = 0; tr.paused = false;
    clearTimeout(tr.spotT);
    if (it.spot) tr.spotT = setTimeout(() => this.ui?.atlas?.openSpot(it.spot!), 2600);
    if (it.quote) this.ui?.atlas?.quote(this.contextNow());
    this.emit('view', { tour: tr.i + 1, step: it.step });
    this.tourDraw();
  }
  private tourTick() {
    const tr = this.tourRun;
    if (!tr || tr.paused) return;
    if (performance.now() - tr.t0 >= this.lesson!.tour![tr.i].hold * 1000) this.tourNext(); else this.tourDraw();
  }
  private tourDraw() {
    const tr = this.tourRun, T = this.lesson?.tour;
    if (!tr || !T || tr.i < 0) return;
    const it = T[tr.i], el = tr.paused ? tr.el : performance.now() - tr.t0;
    this.ui?.atlas?.tourShow({ i: tr.i, n: T.length, title: it.title ?? this.lesson!.steps.find(s => s.id === it.step)?.title ?? '', text: it.text, paused: tr.paused, k: Math.min(1, el / (it.hold * 1000)) });
  }
  private tourCmd(cmd: 'pause' | 'resume' | 'stop') {
    const tr = this.tourRun;
    if (!tr) return;
    if (cmd === 'stop') { this.tourStop(); return; }
    if (cmd === 'pause' && !tr.paused) { tr.paused = true; tr.el = performance.now() - tr.t0; }
    if (cmd === 'resume' && tr.paused) { tr.paused = false; tr.t0 = performance.now() - tr.el; }
    this.tourDraw();
  }
  private tourStop() {
    const tr = this.tourRun;
    if (!tr) return;
    clearInterval(tr.timer); clearTimeout(tr.spotT);
    this.tourRun = null;
    this.ui?.atlas?.tourShow(null);
  }
  /** Where the visitor is, in the address (url-state): the step, and each knob away from its start (a link a sales rep can send). */
  private writeUrl(push = false) {
    if (!this.hasAttribute('url-state') || !this.lesson || !this.explore || !this.state) return;
    const q = new URLSearchParams(location.search);
    q.set('step', this.state.step);
    for (const [n, k] of Object.entries(this.lesson.knobs)) {
      const i = this.state.knobs[n] ?? 0, d = Math.max(0, k.stops.indexOf(k.start ?? k.stops[0]));
      if (i !== d) q.set(n, k.stops[i]); else q.delete(n);
    }
    const url = `${location.pathname}?${q}${location.hash}`;
    try { if (push && new URLSearchParams(location.search).get('step') !== this.state.step) history.pushState({ lessonStep: this.state.step }, '', url); else history.replaceState(history.state, '', url); } catch { /* a sandboxed page */ }
  }
  /** Back or Forward: the view the address now names, flown to. */
  private onPop = () => {
    if (!this.lesson || !this.hasAttribute('url-state')) return;
    const q = new URLSearchParams(location.search), id = q.get('step') ?? this.lesson.home ?? this.lesson.steps[0].id;
    const knobs: Record<string, string> = {};
    for (const [n, k] of Object.entries(this.lesson.knobs)) knobs[n] = q.get(n) ?? k.start ?? k.stops[0];
    this.tourStop();
    this.fromHistory = true;
    try { this.jump(id, knobs); } finally { this.fromHistory = false; }
  };
  /** Escape with nothing focused in the piece (a form just closed took the focus with it): as if pressed inside it. */
  private onKey = (e: KeyboardEvent) => {
    // ← and → walk the drafting skin's route, as its Back and Next do (not while typing; a handle or chips take them
    // themselves, and stop them or mark them used)
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && this.ui && !e.metaKey && !e.ctrlKey && !e.altKey && !e.defaultPrevented) {
      const a = document.activeElement, inner = this.shadowRoot?.activeElement;
      const free = (!a || a === document.body || a === document.documentElement || a === this) && !inner?.matches('input, textarea, select, [contenteditable]');
      if (free && this.ui.routeKey(e.key === 'ArrowRight' ? 1 : -1)) { this.tourCmd('pause'); e.preventDefault(); }
      return;
    }
    if (e.key !== 'Escape' || !this.ui?.atlas || !this.explore) return;
    const a = document.activeElement;
    if (a && a !== document.body && a !== document.documentElement) return;
    this.ui.hideTip();
    if (!this.ui.atlas.escape()) { const i = this.homeIndex(); if (i !== this.index()) { this.tourStop(); this.go(i, true); } }
  }

  private dispose() {
    cancelAnimationFrame(this.queued); this.queued = 0;
    clearTimeout(this.holdTimer); clearTimeout(this.findTimer); clearTimeout(this.later);
    this.ui?.counters?.dispose();
    this.tourStop(); this.ui?.atlas?.dispose();
    this.observers.forEach(o => o.disconnect()); this.observers = [];
    this.ui?.talk?.dispose(); this.voice?.dispose();
    this.stage?.dispose(); this.sound.dispose();
  }
}

/** The free look of a step: turned (degrees), zoomed (a part of the distance), panned (km on the ground), a drag under way. */
interface Look { yaw: number; zoom: number; pan: [number, number]; drag: { x0: number; y0: number; yaw0: number; pan0: [number, number] } | null; ease: { from: number; to: number; start: number } | null; base: import('../mg/types.ts').View3D | null; still: number; sway?: number; phase?: number }
const freshLook = (): Look => ({ yaw: 0, zoom: 1, pan: [0, 0], drag: null, ease: null, base: null, still: performance.now() });
/** A view scaled round a point: eye and aim both (what is at the point stays where it is on the picture). */
function scaledAbout(v: import('../mg/types.ts').View3D, p: [number, number, number], k: number): import('../mg/types.ts').View3D {
  return [p[0] + (v[0] - p[0]) * k, p[1] + (v[1] - p[1]) * k, p[2] + (v[2] - p[2]) * k, p[0] + (v[3] - p[0]) * k, p[1] + (v[4] - p[1]) * k, p[2] + (v[5] - p[2]) * k, v[6], v[7]] as import('../mg/types.ts').View3D;
}

/** A view turned round the upright line through a point (degrees: a turntable's): its eye and what it looks at both. */
function turned(v: import('../mg/types.ts').View3D, p: [number, number, number], deg: number): import('../mg/types.ts').View3D {
  const a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
  const r = (x: number, z: number) => [p[0] + (x - p[0]) * c + (z - p[2]) * sn, p[2] - (x - p[0]) * sn + (z - p[2]) * c];
  const [ex, ez] = r(v[0], v[2]), [tx, tz] = r(v[3], v[5]);
  return [ex, v[1], ez, tx, v[4], tz, v[6], v[7]] as import('../mg/types.ts').View3D;
}
