// The visual review of a lesson (the Lesson workspace's Review panel; tools/lesson-review.ts runs it): each step is
// opened in the API's own browser as a learner meets it, photographed plain and in the Overlap view (lesson-overlap.ts)
// in the states worth seeing (as it opens, and with each knob it gives at its far stop), and a reviewer who sees those
// pictures and what the view measured says what is wrong on screen. Each fault becomes a comment on the lesson, pinned
// to its step, its knobs' stops and its spot, beside the creator's own and the invited reviewers' (the Comments panel:
// Hand to the agent, Reply, Resolve).
import type { ShotEngine } from './api.ts';

/** The name the review's comments carry. */
export const LESSON_REVIEWER = 'Visual review';
export interface LessonReviewRun { steps: string[]; engine: ShotEngine; model: string; effort?: string }
export interface LessonReviewIssue { severity: 'must' | 'should' | 'minor'; /** which of the step's states it shows in */ state: number; /** where, as fractions of the card */ x: number; y: number; on: string; problem: string; fix: string }
export interface LessonStepReview {
  step: string; at: number; engine: ShotEngine; model: string;
  summary: string; issues: LessonReviewIssue[];
  /** the states photographed: the knobs' stops in each, as the lesson had them */
  states: Record<string, string>[];
  /** what the Overlap view measured in each state, in words */
  measured: string[];
}
export interface LessonReviewJob { started: number; total: number; done: number; phase: string; updated: number; step?: string; failed: { step: string; error: string }[]; engine: ShotEngine; model: string }
export interface LessonReviewStatus { job: LessonReviewJob | null; last: LessonReviewJob | null; reviews: LessonStepReview[] }

/** The most a step's review may raise: the worst few, not a list of everything. */
export const LESSON_REVIEW_MOST = 6;

export function lessonReviewPrompt(o: { title: string; brand?: string; step: { index: number; of: number; title: string; words: string }; states: Record<string, string>[]; measured: string[]; size: [number, number]; rules?: string }): string {
  const stateLine = (k: Record<string, string>, i: number) => `State ${i}: ${Object.keys(k).length ? Object.entries(k).map(([n, v]) => `${n} at “${v}”`).join(', ') : 'as the step opens'}. Pictures ${i * 2 + 1} (as the learner sees it) and ${i * 2 + 2} (the same, greyed, with what the Overlap check marked: pink where something lies on or hides another, orange where the card's edge cuts a thing).\nMeasured: ${o.measured[i] || 'nothing measured.'}`;
  return `You are the visual reviewer of an interactive lesson, “${o.title}”${o.brand ? ` (${o.brand})` : ''}: a ${o.size[0]} × ${o.size[1]} px card on a web page, a 3D drawing with the lesson's own labels, handles and panels over it. You are looking at step ${o.step.index + 1} of ${o.step.of}, “${o.step.title}”, exactly as a learner has it on screen.

What the step puts on screen, in words: ${o.step.words || '(nothing given)'}

${o.states.map(stateLine).join('\n\n')}

Judge the picture by eye; the measures are evidence, not the verdict. Report what is broken or careless on screen, the worst first:
- Overlaps: words or a label lying on a drawn thing, words running across the edge of a thing or of a floor, a line through words, two labels or panels on each other, a thing that matters mostly hidden behind another. (Things standing partly behind each other in a row, as an isometric drawing has them, are not a fault unless what the step is about is hidden.)
- The edge: a thing or words cut by the card's edge, or pressed against it or against a panel with no air.
- Reading: words too small or too faint to read at this size, words on a busy part of the drawing, a label far from what it names or whose leader crosses other things.
- Composition: what the step is about is not the largest, clearest thing; a large part of the card left empty while the rest is crowded; the control the learner is asked to use is hard to find.
- A state that breaks: something that fits as the step opens and collides, leaves the card or loses its label when the knob is moved.
Do not report taste (a colour you would have chosen), what cannot be seen in these pictures, or the marks of the Overlap check themselves. If a measured overlap looks meant and reads well, leave it out. If the step is clean, say so and report nothing.
${o.rules ? `\nThe lesson's own design rules:\n${o.rules}\n` : ''}
Reply with one JSON object and nothing else:
{"summary": "<two sentences: how the step reads at a glance, and the worst thing wrong with it>", "issues": [{"severity": "must" | "should" | "minor", "state": <the state's number>, "x": <0-100, percent from the left of the card>, "y": <0-100, percent from the top>, "on": "<what is there, in a few words>", "problem": "<what is wrong, as seen>", "fix": "<what to change>"}]}
At most ${LESSON_REVIEW_MOST} issues. "must": it is broken (unreadable, collided, cut off). "should": it is careless and a viewer would notice. "minor": polish.`;
}

/** The reviewer's reply read strictly: a summary and issues with a place on the card. */
export function readLessonReview(raw: unknown, states: number): Pick<LessonStepReview, 'summary' | 'issues'> {
  const r = raw as { summary?: unknown; issues?: unknown };
  if (!r || typeof r !== 'object' || typeof r.summary !== 'string' || !r.summary.trim() || !Array.isArray(r.issues)) throw new Error('The reply needs a summary and a list of issues.');
  const pc = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : NaN);
  const issues = (r.issues as Record<string, unknown>[]).slice(0, LESSON_REVIEW_MOST).map((i, k) => {
    const x = pc(i?.x), y = pc(i?.y), state = typeof i?.state === 'number' && Number.isInteger(i.state) && i.state >= 0 && i.state < states ? i.state : 0;
    if (!i || !['must', 'should', 'minor'].includes(i.severity as string) || Number.isNaN(x) || Number.isNaN(y) || typeof i.problem !== 'string' || !i.problem.trim() || typeof i.fix !== 'string')
      throw new Error(`Issue ${k + 1} needs a severity (must, should or minor), x and y in percent of the card, a problem and a fix.`);
    return { severity: i.severity as LessonReviewIssue['severity'], state, x, y, on: typeof i.on === 'string' ? i.on.trim().slice(0, 120) : '', problem: i.problem.trim().slice(0, 600), fix: i.fix.trim().slice(0, 600) };
  });
  return { summary: r.summary.trim().slice(0, 900), issues };
}
