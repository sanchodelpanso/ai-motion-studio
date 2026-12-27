// The lesson played through by itself, as a learner would, for a video of its whole flow (lesson-record-page.ts):
// each step waited on until the camera has arrived and its lines are said, its task done with a hand (a pointer the
// recording draws, pressing the lesson's real controls with real input), then Continue. An explore piece plays its
// guided tour when it has one, else visits its steps in order. A task the autopilot does not know is held a moment and
// passed, and said in the notes, so a video always reaches the end.
import { STAGE } from './size.ts';
import type { LessonPlayer } from './element.ts';
import type { Goal, Lesson, State, Step } from './types.ts';

/** The pointer the recording moves: a place on the page (client px), pressed or not. */
export interface Hand {
  /** Moved to a place (a function: the place may move as it goes), eased, over a time its distance asks for. */
  move(to: () => [number, number] | null, ms?: number): Promise<void>;
  down(): Promise<void>;
  up(): Promise<void>;
  /** Moved while pressed, a frame at a time: `step` is called each frame with the time since the drag began and says where to (null: done). */
  drag(step: (ms: number) => [number, number] | null): Promise<void>;
  /** Out of the way (it fades as it rests). */
  rest(): void;
}
export interface AutoplayOptions {
  hand: Hand;
  /** Something worth saying about the run (a task played by itself). */
  note(text: string): void;
  /** The step it is on, as it changes. */
  onStep?(index: number, title: string): void;
  signal?: AbortSignal;
}

/** What the autopilot reads and calls inside the player (its own, not the page's). */
type Inner = {
  flight: unknown; dissolving: boolean; tourRun: unknown; explore: boolean;
  go(index: number, focus: boolean): void; pass(step: Step): void; setKnob(name: string, index: number, source: 'input' | 'set'): void;
  hits(pin: string, x: number, y: number): boolean;
};

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const frame = () => new Promise<void>(r => requestAnimationFrame(() => r()));
const visible = (e: Element | null | undefined): e is HTMLElement => {
  if (!(e instanceof HTMLElement) || e.closest('[hidden]') || !e.getClientRects().length) return false;
  const s = getComputedStyle(e);
  return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > .05;
};
const enabled = (e: Element | null | undefined): e is HTMLElement => visible(e) && !(e as HTMLButtonElement).disabled;
const centre = (e: Element): [number, number] => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
const text = (e: Element) => (e.textContent ?? '').replace(/\s+/g, ' ').trim();

export async function autoplay(player: LessonPlayer, o: AutoplayOptions): Promise<void> {
  const el = player, inner = player as unknown as Inner, L = el.lesson as Lesson, hand = o.hand;
  const root = () => el.ui!.host;
  const all = (sel: string) => [...root().querySelectorAll<HTMLElement>(sel)];
  const first = (sel: string, ok: (e: HTMLElement) => boolean = enabled) => all(sel).find(ok) ?? null;
  const stopped = () => { if (o.signal?.aborted) throw new DOMException('Stopped.', 'AbortError'); };
  const state = () => el.state as State;
  const step = () => L.steps.find(s => s.id === state().step)!;
  const passed = (s: Step) => !s.goal || state().passed.includes(s.id);

  /** Until a condition holds, a frame at a time (false when `most` ms went by first). */
  const until = async (f: () => boolean, most: number) => {
    const t0 = performance.now();
    while (!f()) { stopped(); if (performance.now() - t0 > most) return false; await frame(); }
    return true;
  };
  /** The camera arrived, nothing loading, no dissolve: the step is all there. */
  const arrived = () => { const d = el.debug; return d.t === d.target && !inner.flight && !inner.dissolving && !el.stage?.pending.size; };
  /** Arrived, and its lines said: quiet for `ms` together (lines in a row leave short gaps). */
  const settle = async (ms = 600, most = 40_000) => {
    const t0 = performance.now();
    let quiet = performance.now();
    while (performance.now() - t0 < most) {
      stopped();
      if (!arrived() || el.voice?.playing) quiet = performance.now();
      else if (performance.now() - quiet >= ms) return;
      await frame();
    }
  };
  const tap = async (target: () => [number, number] | null, hold = 110) => {
    await hand.move(target);
    await sleep(120);
    await hand.down(); await sleep(hold); await hand.up();
    await sleep(160);
  };
  const press = (e: HTMLElement) => tap(() => (e.isConnected ? centre(e) : null));

  /** A point of a part on the page: a step's pin's anchor on it, else the middle of where it is picked. */
  const canvasPoint = (x: number, y: number): [number, number] => {
    const r = el.ui!.canvas.getBoundingClientRect();
    return [r.left + x / STAGE.view.w * r.width, r.top + y / STAGE.view.h * r.height];
  };
  const anchorPoint = (on: string, name: string) => { const a = el.stage?.anchor(on, name); return a ? canvasPoint(a[0], a[1]) : null; };
  const pointOn = (node: string): [number, number] | null => {
    for (const id of step().pins ?? []) { const p = L.pins?.[id]; if (p?.on === node) { const a = anchorPoint(p.on, p.anchor); if (a) return a; } }
    const st = el.stage, W = STAGE.view.w, H = STAGE.view.h, hits: [number, number][] = [];
    if (!st) return null;
    for (let j = 1; j < 18; j++) for (let i = 1; i < 30; i++) { const x = W * i / 30, y = H * j / 18; if (st.pick(node, x, y)) hits.push([x, y]); }
    if (!hits.length) return null;
    const mx = hits.reduce((s, h) => s + h[0], 0) / hits.length, my = hits.reduce((s, h) => s + h[1], 0) / hits.length;
    const best = hits.reduce((b, h) => (Math.hypot(h[0] - mx, h[1] - my) < Math.hypot(b[0] - mx, b[1] - my) ? h : b));
    return canvasPoint(best[0], best[1]);
  };

  /**
   * A point on a pin's things that is on none of `others` (a pass lying on a passport): of those, the nearest its anchor.
   * Its anchor when nothing is found.
   */
  const pinPoint = (pin: string, others: string[]): [number, number] | null => {
    const p = L.pins?.[pin], a = p && el.stage?.anchor(p.on, p.anchor);
    if (!p) return null;
    const W = STAGE.view.w, H = STAGE.view.h;
    let best: [number, number] | null = null, d = Infinity;
    for (let j = 1; j < 40; j++) for (let i = 1; i < 64; i++) {
      const x = W * i / 64, y = H * j / 40;
      if (!inner.hits(pin, x, y) || others.some(o => o !== pin && inner.hits(o, x, y))) continue;
      const e = a ? Math.hypot(x - a[0], y - a[1]) : 0;
      if (e < d) { d = e; best = [x, y]; }
    }
    return best ? canvasPoint(best[0], best[1]) : a ? canvasPoint(a[0], a[1]) : null;
  };

  // ---- knobs, by the control the step shows for them
  const knobIndex = (name: string) => state().knobs[name] ?? 0;
  const stopIndex = (name: string, stop: string) => L.knobs[name]?.stops.indexOf(stop) ?? -1;
  /** The knob taken to a stop by hand: its scale dragged, its chip or timeline stop pressed, its ring turned. */
  const turnKnob = async (name: string, to: number) => {
    const k = L.knobs[name];
    if (!k || to < 0 || knobIndex(name) === to) return;
    const s = step();
    // a scale (its pills under it) or a timeline (its stops' labels): a native range under the drawing, dragged as it is
    const input = all('.scale input[type="range"], .timeline input[type="range"]').find(i => i.getAttribute('aria-label') === k.label && visible(i.closest('.scale, .timeline'))) as HTMLInputElement | undefined;
    if (input) {
      const scale = input.closest('.scale, .timeline')!, pills = [...scale.querySelectorAll<HTMLElement>('.pill, .tl-label')], thumb = scale.querySelector<HTMLElement>('.thumb, .tl-thumb');
      const r = () => input.getBoundingClientRect(), xOf = (i: number) => pills[i] ? centre(pills[i])[0] : r().left + r().width * i / Math.max(1, k.stops.length - 1);
      await hand.move(() => [thumb ? centre(thumb)[0] : xOf(knobIndex(name)), r().top + r().height / 2]);
      await sleep(100);
      await hand.down();
      const from = thumb ? centre(thumb)[0] : xOf(knobIndex(name)), dest = xOf(to), y = r().top + r().height / 2;
      // about a third of a second a stop, eased; then held still a moment, and nudged if the native range landed beside it
      const ms = Math.min(2600, 380 + 300 * Math.abs(to - knobIndex(name)));
      await hand.drag(t => { if (t > ms + 140) return null; const u = Math.min(1, t / ms), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; return [from + (dest - from) * e, y]; });
      for (let n = 0; n < 3 && knobIndex(name) !== to; n++) { const d = (to - knobIndex(name)) * 6; await hand.drag(t => (t > 200 ? null : [dest + d * Math.min(1, t / 200), y])); }
      await hand.up();
      if (knobIndex(name) !== to) inner.setKnob(name, to, 'input');
      return;
    }
    const chip = all('.chips button').find(b => text(b) === k.stops[to] && visible(b));
    if (chip) { await press(chip); return; }
    if (s.ring?.knob === name) { await turnRing(name, to); return; }
    // a knob dragged across its part (a camera lesson's iris, opened and closed by a drag over the lens)
    if (s.scrub?.knob === name) {
      const p0 = pointOn(s.scrub.on);
      if (p0) {
        const cv = el.ui!.canvas.getBoundingClientRect(), dx = (to - knobIndex(name)) * (s.scrub.px ?? 44) * cv.width / STAGE.view.w, ms = 380 + 260 * Math.abs(to - knobIndex(name));
        await hand.move(() => p0);
        await sleep(120);
        await hand.down();
        await hand.drag(t => { if (t > ms + 140) return null; const u = Math.min(1, t / ms), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; return [p0[0] + dx * e, p0[1]]; });
        await hand.up();
        if (knobIndex(name) !== to) inner.setKnob(name, to, 'input');
        return;
      }
    }
    // no control of its own on the picture: the hand points where the stop is set, and the knob turns as if it were
    o.note(`${s.title}: ${k.label} set to ${k.stops[to]} without a control to press`);
    inner.setKnob(name, to, 'input');
    await sleep(500);
  };
  /** A ring turned round its axis (drag), a stop at a time, until it shows `to`. */
  const turnRing = async (name: string, to: number) => {
    const s = step(), r = s.ring!, st = el.stage!;
    const c = anchorPoint(r.on, r.axis);
    if (!c) { inner.setKnob(name, to, 'input'); return; }
    // the grip: the rim's point, else the furthest point of the ring's part from its axis on the side nearest the top right
    let grip = r.rim ? anchorPoint(r.on, r.rim) : null;
    if (!grip) {
      const cv = el.ui!.canvas.getBoundingClientRect(), sx = STAGE.view.w / cv.width, sy = STAGE.view.h / cv.height;
      for (let rad = 220; rad > 18 && !grip; rad -= 6) for (const a of [-.7, -1.1, -.3, -1.5, .1]) {
        const x = c[0] + Math.cos(a) * rad, y = c[1] + Math.sin(a) * rad;
        if (st.pick(r.on, (x - cv.left) * sx, (y - cv.top) * sy)) { grip = [x, y]; break; }
      }
    }
    if (!grip) { inner.setKnob(name, to, 'input'); return; }
    const rad = Math.hypot(grip[0] - c[0], grip[1] - c[1]), a0 = Math.atan2(grip[1] - c[1], grip[0] - c[0]);
    await hand.move(() => grip);
    await sleep(120);
    await hand.down();
    let a = a0, dir = 1, last = knobIndex(name), flips = 0;
    const per = ((r.deg ?? 15) * Math.PI / 180) / 9;
    await hand.drag(() => {
      const now = knobIndex(name);
      if (now === to) return null;
      if (Math.abs(to - now) > Math.abs(to - last) && flips < 3) { dir = -dir; flips++; }
      last = now; a += dir * per;
      return [c[0] + Math.cos(a) * rad, c[1] + Math.sin(a) * rad];
    });
    await sleep(160);
    await hand.up();
    if (knobIndex(name) !== to) inner.setKnob(name, to, 'input');
  };

  // ---- a step's task
  const solveGoal = async (s: Step, g: Goal) => {
    switch (g.kind) {
      case 'clicked': {
        const p = () => pointOn(g.on);
        if (!p()) return false;
        await tap(p);
        return true;
      }
      case 'visited': {
        const k = L.knobs[g.knob], n = k.stops.length;
        if (g.stops?.length) { for (const st of g.stops) { if (passed(s)) break; await turnKnob(g.knob, stopIndex(g.knob, st)); await sleep(700); } }
        else {
          // one sweep to the far end from where it is, every stop on the way counted; back to the other end if that is not enough
          const at = knobIndex(g.knob), far = at <= (n - 1) / 2 ? n - 1 : 0;
          await turnKnob(g.knob, far);
          if (!(await until(() => passed(s), 1500))) await turnKnob(g.knob, far === 0 ? n - 1 : 0);
        }
        return true;
      }
      case 'equals': case 'range': {
        const k = L.knobs[g.knob], at = knobIndex(g.knob);
        let to: number;
        if (g.kind === 'equals') to = stopIndex(g.knob, g.value);
        else {
          // the end of the range further from where it starts: the plainest picture of the point
          const a = stopIndex(g.knob, g.from), b = stopIndex(g.knob, g.to);
          to = Math.abs(a - at) >= Math.abs(b - at) ? a : b;
        }
        if (to < 0 || !k) return false;
        await turnKnob(g.knob, to);
        if (g.capture) {
          await sleep(600);
          // a subject that must be sharp and is not: the picture tapped there (the camera focuses on it)
          if (s.tapFocus) {
            const soft = (s.viewfinder?.reticles ?? []).filter(r => (r.want ?? 'sharp') === 'sharp');
            const r = soft.length === 1 ? soft[0] : null, at = r && all('.reticle').some(e => !e.classList.contains('good') && text(e).startsWith(r.label)) ? el.stage?.anchor(r.on, r.anchor) : null;
            if (at) { await tap(() => canvasPoint(at[0], at[1])); await sleep(900); }
          }
          const shutter = first('.cam-shutter') ?? first('.capture');
          if (shutter) await press(shutter);
        }
        return true;
      }
      case 'choice': {
        const right = g.answer ?? (g.knob ? L.knobs[g.knob]?.stops[knobIndex(g.knob)] : undefined);
        const card = all('.answer').find(b => text(b.querySelector('.val') ?? b) === right && enabled(b));
        if (!card) return false;
        await sleep(900);
        await press(card);
        return true;
      }
      case 'find': {
        for (const it of g.items) {
          if (passed(s)) break;
          const at = pinPoint(it.pin, g.items.map(x => x.pin));
          if (!at) return false;
          await settle(400, 8000);
          await tap(() => at);
          await sleep(500);
        }
        return true;
      }
      default: return false;
    }
  };

  /**
   * An editorial step (editorial.ts), by its kind: what a learner would press next, found afresh each time (a press
   * changes the card), pressed once it is there. Waiting is part of it (a mic listening, Amy answering), so it gives up
   * only when nothing has been pressable for a long while.
   */
  const solveEd = async (s: Step) => {
    const e = s.ed!, g = s.goal;
    /** A point of the stage by its anchor, on the page. */
    const spot = (name: string) => () => { const p = el.stage?.anchor(L.stage.scene.seq.instances?.find(i => i.type !== 'camera')?.id ?? 'stage', name); return p ? canvasPoint(p[0], p[1]) : null; };
    const tried = new Set<string>();
    const next = (): HTMLElement | (() => [number, number] | null) | null => {
      // a mic listening (the learner "speaking"): what comes next shows once it is done
      if (all('.ed-mic.on, .ed-cta.on, .ed-reply.on').some(visible)) return null;
      const cta = first('.ed-cta:not(.ed-go)');
      if (e.kind === 'speak' || e.kind === 'request') return cta;
      if (e.kind === 'board' || e.kind === 'call') {
        const ask = first('.ed-q p', visible), q = e.questions?.find(x => x.q === (ask && text(ask)));
        if (q) return all('.ed-opt').find(x => text(x) === q.chips[q.answer] && enabled(x)) ?? null;
        if (e.row && ask && text(ask) === e.row.q.replace(/\*\*/g, '')) return spot(`row-${e.row.answer}`);
        return null;
      }
      if (e.kind === 'build') {
        const mic = first('.ed-mic.cue'), on = first('.ed-nextbtn.ed-act');
        if (mic ?? on) return mic ?? on;
        const line = first('.ed-build', visible);
        if (!line || line.classList.contains('right')) return null;
        const plain = (t: string) => t.replace(/\u2011/g, '-');
        const placed = [...line.querySelectorAll<HTMLElement>('.ed-tile')].map(x => plain(text(x))), pool = all('.ed-pool .ed-tile').filter(enabled);
        const sent = (e.sentences ?? []).find(x => x.tiles.length > placed.length && placed.every((t, i) => x.tiles[i] === t) && x.tiles.every(t => pool.some(b => plain(text(b)) === t) || placed.includes(t)));
        return (sent && pool.find(b => plain(text(b)) === sent.tiles[placed.length])) ?? null;
      }
      if (e.kind === 'repack') {
        // the request first (on the pass's button), then the things with no rule against them, each once
        if (cta) return cta;
        if (all('.ed-cta').some(b => /ask/i.test(text(b)) && visible(b))) return null;
        const it = (e.things ?? []).find(x => !x.flag && !tried.has(x.knob) && knobIndex(x.knob) === 0);
        if (!it) return null;
        tried.add(it.knob);
        return spot(`item-${it.knob}`);
      }
      if (e.kind === 'reply') {
        const right = g?.kind === 'choice' ? g.answer : undefined;
        return all('.ed-reply').find(x => enabled(x) && (!right || text(x).includes(right))) ?? null;
      }
      if (e.kind === 'ask') return first('.ed-askmic.cue') ?? null;
      return null;
    };
    let idle = performance.now();
    while (!passed(s)) {
      stopped();
      if (performance.now() - idle > 25_000) return false;
      await settle(500, 15_000);
      if (passed(s)) break;
      const it = next();
      if (!it) { await sleep(250); continue; }
      if (it instanceof HTMLElement) await press(it); else await tap(it);
      idle = performance.now();
      await sleep(500);
    }
    return true;
  };

  const solve = async (s: Step) => {
    const ok = s.ed && L.chrome === 'editorial' ? await solveEd(s) : s.goal ? await solveGoal(s, s.goal) : true;
    // a held goal (a knob let go, then held) judges itself a moment later
    if (await until(() => passed(s), ok ? 6000 : 2500)) return;
    o.note(`${s.title}: its task (${s.goal?.kind}) was passed for it: the autopilot could not do it`);
    inner.pass(s);
  };

  /** Continue: the step's way on, pressed; the next step opened for it when there is no button to press. */
  const onward = async (from: number) => {
    const b = first('.ed-go') ?? first('button.continue') ?? first('.taskrow button.primary') ?? all('button.primary').find(x => enabled(x) && /continue|start|next/i.test(text(x))) ?? null;
    if (b) await press(b);
    if (!(await until(() => L.steps.findIndex(x => x.id === state().step) !== from, 2500))) {
      const next = L.steps.findIndex((x, i) => i > from && !x.hidden);
      if (next >= 0) inner.go(next, true);
    }
  };

  const shown = () => { const i = L.steps.findIndex(x => x.id === state().step); o.onStep?.(i, L.steps[i]?.title ?? ''); return i; };

  // ---- the whole flow
  await settle(800);
  await sleep(900);
  if (inner.explore) {
    const tourAct = L.actions?.find(a => a.id === 'tour');
    const btn = tourAct && L.tour?.length ? all('button').find(b => text(b) === tourAct.label && enabled(b)) : undefined;
    if (btn) {
      shown();
      await press(btn);
      hand.rest();
      const most = (L.tour!.reduce((s, t) => s + t.hold, 0) + 90) * 1000;
      let at = -1;
      await until(() => { const i = L.steps.findIndex(x => x.id === state().step); if (i !== at) { at = i; shown(); } return !inner.tourRun; }, most);
      await settle(600, 10_000);
      await sleep(3500);
      return;
    }
    // no tour: each step in order, a while on each, its first control turned to the far end and back
    for (let i = 0; i < L.steps.length; i++) {
      const s = L.steps[i];
      if (s.hidden) continue;
      if (L.steps.findIndex(x => x.id === state().step) !== i) {
        const next = first('.journey .next') ?? first('button[aria-label="Next stop"]');
        if (next && i === shown() + 1) await press(next);
        if (L.steps.findIndex(x => x.id === state().step) !== i) inner.go(i, true);
      }
      shown();
      await settle(600);
      const c = (s.controls ?? []).find(n => (L.knobs[n]?.stops.length ?? 0) > 1);
      if (c) { const k = L.knobs[c], at = knobIndex(c); await sleep(700); await turnKnob(c, at < k.stops.length / 2 ? k.stops.length - 1 : 0); await sleep(900); await turnKnob(c, at); }
      hand.rest();
      await sleep(3000);
    }
    return;
  }
  for (let guard = 0; guard < L.steps.length * 2; guard++) {
    const i = shown(), s = L.steps[i], opened = performance.now();
    await settle();
    // the step's card and task read before the hand moves (as fast as a viewer reads: about three words a second)
    const words = [s.card?.title, s.card?.body, s.prompt].join(' ').replace(/\*\*/g, '').split(/\s+/).filter(Boolean).length;
    await sleep(Math.max(700, Math.min(8000, 1200 + words / 3.2 * 1000) - (performance.now() - opened)));
    if (s.goal && !passed(s)) await solve(s);
    // what it did, seen: the feedback, the picture changed, Continue lit
    await settle(700);
    await sleep(1800);
    const next = L.steps.findIndex((x, j) => j > i && !x.hidden);
    if (s.end || next < 0) break;
    await onward(i);
    hand.rest();
  }
  hand.rest();
  await sleep(3500);
}
