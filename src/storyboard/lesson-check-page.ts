// A lesson alone on a page (lesson-check.html?board=<id>), for the tools that look at it without the studio round it:
// the lesson review (tools/lesson-review.ts) opens it in the API's own browser, sized to the lesson's card, goes to each
// step in the states it wants seen, and photographs it plain and in the Overlap view (lesson-overlap.ts), with what
// that view measured in words. The lesson is the board's, built from its files, played by the real player.
import '../lesson/main.ts';
import type { LessonPlayer } from '../lesson/main.ts';
import type { Lesson } from '../lesson/types.ts';
import { lessonOverlapText, paintLessonOverlap, type LessonOverlapReport } from './lesson-overlap.ts';

export interface LessonCheck {
  ready: boolean;
  error?: string;
  /** Each step, and the states of it worth seeing: as it opens, then with each knob it gives the learner at its far stop. */
  steps(): { id: string; index: number; title: string; hidden: boolean; words: string; states: Record<string, string>[] }[];
  /** The step opened with these knobs' stops and come to rest; where the learner is then (its knobs as they stand). */
  open(step: string, knobs: Record<string, string>): Promise<{ index: number; title: string; knobs: Record<string, string> }>;
  /** The Overlap view put over the lesson (greyed, marked) or taken off; what it measured, and that in words. */
  marks(on: boolean): { report: LessonOverlapReport; text: string } | null;
  /** What is under a point of the card (fractions of it), as a comment names it. */
  at(x: number, y: number): string;
}
declare global { interface Window { __lessonCheck?: LessonCheck } }

const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const check: LessonCheck = { ready: false, steps: () => [], open: () => Promise.reject(new Error('The lesson has not loaded.')), marks: () => null, at: () => '' };
window.__lessonCheck = check;

void (async () => {
  try {
    const board = new URLSearchParams(location.search).get('board') ?? '';
    const res = await fetch(`/api/storyboards/${encodeURIComponent(board)}/lesson`), body = await res.json() as Lesson & { error?: string; problems?: string[] };
    if (!res.ok) throw new Error(body.error ?? res.statusText);
    const { problems: _p, ...lesson } = body;
    const el = document.createElement('lesson-player') as LessonPlayer;
    el.given = { lesson: lesson as Lesson, base: location.href };
    document.getElementById('fit')!.append(el);
    const rest = async (most = 20_000) => {
      const t0 = performance.now();
      // at rest: no move of the step's playing, no flight, and what the stage asked for landed (a step's models load late)
      while (performance.now() - t0 < most) {
        const d = el.debug, flying = !!(el as unknown as { flight: unknown }).flight;
        if (el.where && d.t === d.target && !flying && !el.stage?.pending.size) break;
        await wait(120);
      }
      await wait(700);
    };
    const t0 = performance.now();
    while (!el.where && performance.now() - t0 < 60_000) await wait(100);
    if (!el.where) throw new Error('The lesson did not start.');
    await rest(40_000);
    const text = (s: string | undefined) => (s ?? '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
    /** The knobs a step gives the learner: its handles and its controls. */
    const knobsOf = (id: string) => { const s = lesson.steps.find(x => x.id === id); return [...new Set([...(s?.handles ?? []).map(h => h.knob), ...(s?.controls ?? [])])]; };
    check.steps = () => lesson.steps.map((s, index) => {
      const knobs = knobsOf(s.id).filter(k => (lesson.knobs?.[k]?.stops.length ?? 0) > 1).slice(0, 2);
      // each knob at the end away from where the step opens it (a step that opens at a knob's last stop shows its first),
      // so every state is one the learner can turn to
      const far = (k: string) => { const st = lesson.knobs![k].stops, set = s.set?.[k], at = typeof set === 'string' ? set : lesson.knobs![k].start ?? st[0]; return at === st.at(-1) ? st[0] : st.at(-1)!; };
      return {
        id: s.id, index, title: s.title ?? s.card?.title ?? s.id, hidden: !!s.hidden,
        words: [text(s.card?.title), text(s.card?.body), text(s.prompt), ...(s.callouts ?? []).map(c => `label “${text(c.text)}”`), ...(s.handles ?? []).map(h => `handle “${text(h.label ?? h.knob)}”`), ...(s.controls ?? []).map(c => `control “${text(lesson.knobs?.[c]?.label ?? c)}”`)].filter(Boolean).join(' · '),
        states: [{}, ...knobs.map(k => ({ [k]: far(k) }))],
      };
    });
    check.open = async (step, knobs) => {
      // every state from the step as a fresh learner opens it (each knob at its start, then the stops the step sets), so
      // one state's knob does not stay turned in the next, a knob the step leaves alone included
      const fresh = Object.fromEntries(Object.entries(lesson.knobs ?? {}).map(([n, k]) => [n, k.start ?? k.stops[0]]));
      const opens = { ...fresh, ...Object.fromEntries(Object.entries(lesson.steps.find(x => x.id === step)?.set ?? {}).flatMap(([n, v]) => (typeof v === 'string' ? [[n, v]] : []))) };
      if (!el.jump(step, opens)) throw new Error(`No step “${step}”.`);
      // a knob moved as a learner moves it: the step's idle move (a day that plays by itself until a control is touched) lets go
      const turn = (el as unknown as { setKnob(name: string, index: number, source: 'input'): void }).setKnob.bind(el);
      for (const [n, v] of Object.entries(knobs)) { const j = lesson.knobs?.[n]?.stops.indexOf(v) ?? -1; if (j >= 0) turn(n, j, 'input'); }
      await rest();
      if (Object.keys(knobs).length) await wait(900);
      const w = el.where!, own = knobsOf(step);
      return { index: w.index, title: w.title, knobs: Object.fromEntries(Object.entries(w.knobs).filter(([n]) => own.includes(n) || n in knobs)) };
    };
    const cv = document.getElementById('marks') as HTMLCanvasElement;
    check.marks = on => {
      document.body.classList.toggle('marked', on);
      const card = el.ui?.stage;
      if (!on || !card) return null;
      const r = card.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
      Object.assign(cv.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k);
      const c = cv.getContext('2d')!;
      c.setTransform(k, 0, 0, k, 0, 0);
      const report = paintLessonOverlap(c, el);
      return report ? { report, text: lessonOverlapText(report) } : null;
    };
    check.at = (x, y) => { const r = el.ui?.stage.getBoundingClientRect(); return (r && el.describeAt(r.left + x * r.width, r.top + y * r.height)?.on) || 'the lesson'; };
    check.ready = true;
  } catch (e) { check.error = (e as Error).message; }
})();
