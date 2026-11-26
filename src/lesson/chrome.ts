// An immersive lesson's frame (Lesson.chrome "immersive"): the picture fills the whole card and everything floats on it
// as frosted glass (the header, the reading panel, the dock, the bubbles), with an indigo glow. And what plays round
// the learner's progress: the header's story clock counting down to the lesson's deadline, its points, its run of
// right answers and the ticket earned; points rising from where they were won; confetti; a picture flying from one
// place to another (a thing into the carry-on); a boarding pass printed and flown up to the header.
import { esc, h } from './tools.ts';
import type { Lesson } from './types.ts';

/** Where the picture is on the 960 × 600 card, and where a split step's panel ends on it (px). */
export interface Geo { x: number; y: number; w: number; h: number; panel: number; top: number }
export const CARD_GEO: Geo = { x: 24, y: 84, w: 912, h: 492, panel: 365, top: 0 };
export const IMMERSIVE_GEO: Geo = { x: 0, y: 0, w: 960, h: 600, panel: 380, top: 76 };
/** An editorial lesson's 960 × 540 card: the photo under its 68 px bar (editorial.ts). */
export const EDITORIAL_GEO: Geo = { x: 0, y: 68, w: 960, h: 472, panel: 0, top: 0 };
export const geoOf = (l: Pick<Lesson, 'chrome'>): Geo => l.chrome === 'immersive' ? IMMERSIVE_GEO : l.chrome === 'editorial' ? EDITORIAL_GEO : CARD_GEO;

const GLASS = 'background: rgba(255, 255, 255, .74); -webkit-backdrop-filter: blur(22px) saturate(1.6); backdrop-filter: blur(22px) saturate(1.6); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .78), 0 22px 56px rgba(8, 12, 40, .3);';
export const CHROME_CSS = `
.stage.immersive { border: 0; border-radius: 22px; background: #0B1026; box-shadow: 0 30px 80px rgba(8, 12, 40, .35); }
.stage.immersive .view { left: 0; top: 0; width: 960px; height: 600px; border-radius: 22px; background: #0B1026; }
.stage.immersive .view::after { content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(180deg, rgba(8, 12, 36, .5) 0%, rgba(8, 12, 36, 0) 20%), radial-gradient(130% 95% at 55% 45%, transparent 62%, rgba(8, 12, 36, .26) 100%); }
.stage.immersive .seam { display: none !important; }
.stage.immersive .pins svg { width: 960px; height: 600px; }
.stage.immersive .head { z-index: 7; left: 14px; right: 14px; top: 12px; height: 52px; padding: 0 8px 0 10px; gap: 8px; border-radius: 18px; background: rgba(14, 20, 52, .44); -webkit-backdrop-filter: blur(16px) saturate(1.5); backdrop-filter: blur(16px) saturate(1.5); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16), 0 10px 30px rgba(6, 10, 30, .25); color: #fff; }
.stage.immersive .title { flex: 1 1 auto; min-width: 0; color: #fff; font-size: 14px; letter-spacing: .06em; text-shadow: 0 1px 8px rgba(6, 10, 30, .4); }
.stage.immersive .head > * { flex-shrink: 0; }
.stage.immersive .head > .title { flex-shrink: 1; }
.stage.immersive .badge { background: linear-gradient(135deg, #8A98FF, #4A5BD4); box-shadow: 0 0 0 3px rgba(138, 152, 255, .25), 0 6px 16px rgba(74, 91, 212, .55); }
.stage.immersive .icon { width: 36px; height: 36px; border-radius: 11px; background: rgba(255, 255, 255, .12); border-color: rgba(255, 255, 255, .22); color: #fff; }
.stage.immersive .icon:hover:not(:disabled) { background: rgba(255, 255, 255, .22); box-shadow: none; border-color: rgba(255, 255, 255, .35); }
.stage.immersive .rail { margin: 0 2px; }
.stage.immersive .rail button { width: 13px; }
.stage.immersive .rail button::after { width: 9px; height: 6px; background: rgba(255, 255, 255, .22); box-shadow: none; transition: background 280ms, width 280ms; }
.stage.immersive .rail button.done::after { background: #5BE3B0; box-shadow: 0 0 8px rgba(91, 227, 176, .7); }
.stage.immersive .rail button.now::after { width: 12px; background: #fff; box-shadow: 0 0 10px rgba(255, 255, 255, .85); }
.stage.immersive .panel { left: 14px; top: 76px; bottom: auto; max-height: 510px; width: 352px; border: 0; border-radius: 20px; padding: 20px; ${GLASS} }
.stage.immersive .panel.end { padding-bottom: 20px; }
.stage.immersive .panel > .continue, .stage.immersive .panel > .actions { position: static; left: auto; bottom: auto; width: auto; margin-top: 4px; }
.stage.immersive .panel .card { background: rgba(255, 255, 255, .58); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .85); border-left: 3px solid var(--teal); }
.stage.immersive .panel.end .card { background: none; box-shadow: none; border-left: 0; }
.stage.immersive .split .continue, .stage.immersive .actions { left: 34px; bottom: 32px; width: 312px; }
.stage.immersive .lab .dock { left: 50%; width: 730px; margin-left: -365px; bottom: 16px; border: 0; border-radius: 20px; ${GLASS} }
.stage.immersive .split .dock { left: 392px; width: 552px; bottom: 16px; border: 0; border-radius: 20px; ${GLASS} }
.stage.immersive .lab .card { top: 78px; left: 16px; border: 0; border-left: 3px solid var(--teal); border-radius: 16px; ${GLASS} }
.stage.immersive .lab .card.right { left: auto; right: 16px; }
.stage.immersive .primary { background: linear-gradient(180deg, #6573F2, #3A48C2); box-shadow: 0 8px 22px rgba(74, 91, 212, .42), inset 0 1px 0 rgba(255, 255, 255, .25); }
.stage.immersive .primary:hover:not(:disabled) { box-shadow: 0 12px 28px rgba(74, 91, 212, .55), inset 0 1px 0 rgba(255, 255, 255, .25); }
.stage.immersive .primary:disabled { background: rgba(255, 255, 255, .55); color: #7B8299; box-shadow: inset 0 0 0 1px rgba(22, 33, 62, .12); }
.stage.immersive .secondary { background: rgba(255, 255, 255, .62); border-color: rgba(22, 33, 62, .12); }
.stage.immersive .say { background: rgba(255, 255, 255, .88); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); border-color: rgba(255, 255, 255, .9); box-shadow: 0 16px 40px rgba(8, 12, 40, .3); }
.stage.immersive .say.you { background: linear-gradient(135deg, #6270F0, #3A48C2); border-color: transparent; }
.stage.immersive .strip, .stage.immersive .ticket, .stage.immersive .tip { border: 0; ${GLASS} }
.stage.immersive .split .strip { left: 396px; right: 16px; bottom: 16px; }
.stage.immersive .tk-stub { background: rgba(255, 255, 255, .4); }
.stage.immersive .pin-label { background: rgba(255, 255, 255, .82); border-color: rgba(255, 255, 255, .9); }

.hud { display: flex; align-items: center; gap: 6px; }
.hud[hidden], .hud-chip[hidden] { display: none; }
.hud-chip { height: 32px; padding: 0 9px; justify-content: center; border-radius: 10px; display: inline-flex; align-items: center; gap: 6px; background: rgba(255, 255, 255, .12); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .2); color: #fff; font: 700 13px/1 var(--font); font-variant-numeric: tabular-nums; white-space: nowrap; transition: background 300ms, box-shadow 300ms; }
.stage:not(.immersive) .hud-chip { background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); color: var(--ink); }
.hud-chip svg { width: 15px; height: 15px; flex: none; }
.hud-chip .lab2 { font-weight: 600; opacity: .8; }
.hud-chip.clock.soon { background: rgba(242, 163, 58, .28); box-shadow: inset 0 0 0 1px rgba(242, 163, 58, .7); }
.hud-chip.clock.now { background: rgba(232, 96, 76, .34); box-shadow: inset 0 0 0 1px rgba(232, 96, 76, .8); }
.hud-chip.xp svg { color: #FFC857; }
.hud-chip.streak svg { color: #FF8A5B; }
.hud-chip.pass svg { color: #8FE3C3; }
.hud-chip.pass span { max-width: 150px; overflow: hidden; text-overflow: ellipsis; }
.stage.immersive .hud-chip { font-size: 12.5px; }
.stage.immersive .hud-chip.clock { width: 140px; }
.stage.immersive .hud-chip.pass { width: 138px; }
.stage.immersive .hud-chip.streak { width: 50px; }
.stage.immersive .hud-chip.xp { width: 62px; }
.hud-chip.off { visibility: hidden; }
.hud-chip.bump { animation: hud-bump 520ms cubic-bezier(.34, 1.56, .64, 1); }
@keyframes hud-bump { 35% { transform: scale(1.18); background: rgba(255, 200, 87, .35); } }
.fx-points { position: absolute; z-index: 20; pointer-events: none; padding: 5px 11px; border-radius: 9999px; background: linear-gradient(135deg, #FFD36E, #F2A33A); color: #3A2400; font: 800 16px/1 var(--font); box-shadow: 0 0 0 2px rgba(255, 255, 255, .85), 0 6px 18px rgba(242, 163, 58, .55); transform: translate(-50%, -50%); animation: fx-rise 1100ms cubic-bezier(.2, .8, .2, 1) forwards; }
@keyframes fx-rise { 0% { opacity: 0; transform: translate(-50%, -30%) scale(.6); } 16% { opacity: 1; transform: translate(-50%, -70%) scale(1.15); } 70% { opacity: 1; transform: translate(-50%, -190%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -260%) scale(1); } }
.fx-canvas { position: absolute; inset: 0; z-index: 19; pointer-events: none; }
.fx-fly { position: absolute; z-index: 20; pointer-events: none; object-fit: contain; filter: drop-shadow(0 10px 18px rgba(8, 12, 40, .35)); }
.fx-pass { position: absolute; z-index: 21; width: 168px; height: 86px; border-radius: 12px; background: #fff; box-shadow: 0 18px 40px rgba(8, 12, 40, .35); overflow: hidden; pointer-events: none; transform-origin: 50% 0; }
.fx-pass .top { height: 24px; background: #16213E; color: #fff; font: 700 9px/24px var(--font); letter-spacing: .14em; padding: 0 10px; }
.fx-pass .route { display: flex; justify-content: space-between; padding: 8px 10px 0; font: 800 18px/1 var(--font); color: #16213E; }
.fx-pass .bars { position: absolute; right: 10px; bottom: 9px; width: 52px; height: 18px; background: repeating-linear-gradient(90deg, #16213E 0 2px, transparent 2px 4px, #16213E 4px 5px, transparent 5px 8px); opacity: .8; }
.pin-dot.burst { animation: burst 900ms ease-out; }
.pin-dot.burst::after { content: ''; position: absolute; inset: -6px; border-radius: 50%; box-shadow: 0 0 0 3px var(--teal); animation: burst-ring 900ms ease-out forwards; }
@keyframes burst { 30% { transform: scale(1.6); box-shadow: 0 0 0 2px var(--teal), 0 0 22px 6px rgba(138, 152, 255, .8); } }
@keyframes burst-ring { from { opacity: 1; transform: scale(.6); } to { opacity: 0; transform: scale(3.2); } }
@media (prefers-reduced-motion: reduce) { .fx-points { animation-duration: 600ms; } .hud-chip.bump, .pin-dot.burst, .pin-dot.burst::after { animation: none; } }
`;

const ICON = {
  clock: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10" cy="10" r="7.2"/><path d="M10 6v4.3l2.8 1.7"/></svg>',
  star: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.5l1.9 4.1 4.5.5-3.4 3 1 4.4L8 11.3 4 13.5l1-4.4-3.4-3 4.5-.5z"/></svg>',
  flame: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10.6 1.8c.4 2.7-1.1 4.2-2.6 5.7C6.6 8.9 5.2 10.4 5.2 12.7A4.8 4.8 0 0 0 10 17.5a4.8 4.8 0 0 0 4.8-4.8c0-2-1-3.4-1.9-4.6-.2 1.4-.9 2.3-1.9 2.7.6-2.7.3-5.6-.4-8z"/></svg>',
  ticket: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 6.5h14v2.2a1.8 1.8 0 0 0 0 3.6v2.2H3v-2.2a1.8 1.8 0 0 0 0-3.6z"/><path d="M12.5 6.5v8" stroke-dasharray="1.6 1.6"/></svg>',
};

const minutes = (t: string) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };

/** The header's chips: the story clock, the points, the run of right answers, the ticket once earned. */
export class Hud {
  readonly root: HTMLElement;
  private readonly clock: HTMLElement;
  private readonly xp: HTMLElement;
  private readonly streak: HTMLElement;
  private readonly ticket: HTMLElement;
  private shownMin: number | null = null;
  private shownScore = 0;
  private raf = 0;

  constructor(private readonly lesson: Lesson) {
    const scored = lesson.steps.some(s => s.points || s.goal) && lesson.chrome === 'immersive';
    this.root = h('div', { class: 'hud', 'aria-live': 'polite' });
    this.clock = h('span', { class: 'hud-chip clock', hidden: !lesson.deadline });
    this.ticket = h('span', { class: 'hud-chip pass off', hidden: !scored, title: 'Your boarding pass' }, `${ICON.ticket}<span></span>`);
    this.streak = h('span', { class: 'hud-chip streak off', hidden: !scored, title: 'Right answers in a row' }, `${ICON.flame}<span></span>`);
    this.xp = h('span', { class: 'hud-chip xp', hidden: !scored, title: 'Points' }, `${ICON.star}<span>0</span>`);
    this.root.append(this.clock, this.ticket, this.streak, this.xp);
  }

  /** The story's time now: the minutes left to the deadline, counted down from what was shown. */
  setClock(at: string | undefined) {
    const d = this.lesson.deadline;
    if (!d || !at) return;
    const left = minutes(d.at) - minutes(at), from = this.shownMin ?? left;
    this.shownMin = left;
    const show = (m: number) => {
      const n = Math.round(m);
      this.clock.innerHTML = `${ICON.clock}<span class="lab2">${esc(d.label)}</span><span>${n <= 0 ? 'now' : `in ${n} min`}</span>`;
      this.clock.classList.toggle('soon', n <= 10 && n > 3); this.clock.classList.toggle('now', n <= 3);
    };
    cancelAnimationFrame(this.raf);
    const t0 = performance.now(), tick = (now: number) => { const k = Math.min(1, (now - t0) / 700); show(from + (left - from) * k); if (k < 1) this.raf = requestAnimationFrame(tick); };
    if (from !== left) { this.bump(this.clock); this.raf = requestAnimationFrame(tick); } else show(left);
  }

  /** The points and the run of right answers; `bump` when they just changed. */
  setScore(score: number, streak: number, bump = false) {
    const from = this.shownScore, span = this.xp.lastElementChild as HTMLElement, t0 = performance.now();
    this.shownScore = score;
    const tick = (now: number) => { const k = Math.min(1, (now - t0) / 600); span.textContent = String(Math.round(from + (score - from) * k)); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    this.streak.classList.toggle('off', streak < 2);
    (this.streak.lastElementChild as HTMLElement).textContent = `${streak}`;
    if (bump) { this.bump(this.xp); if (streak >= 2) this.bump(this.streak); }
  }

  /** The ticket earned (the facts it carries as its label), once there is one. */
  setTicket(facts: Record<string, string> | undefined) {
    const has = !!facts?.boarding;
    this.ticket.classList.toggle('off', !has);
    // short: the seat, and the gate once it is known
    if (has) (this.ticket.lastElementChild as HTMLElement).textContent = [facts!.seat && `${facts!.seat}`, facts!.gate && `Gate ${facts!.gate}`].filter(Boolean).join(' · ') || 'Pass';
  }
  /** Where the ticket chip is on the card (px), for a boarding pass to fly to. */
  ticketBox(stage: HTMLElement): [number, number, number, number] {
    const r = this.ticket.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = s.width / 960;
    return [(r.left - s.left) / k, (r.top - s.top) / k, r.width / k, r.height / k];
  }

  private bump(el: HTMLElement) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  dispose() { cancelAnimationFrame(this.raf); }
}

/** "+10" rising from a point of the card (px). */
export function floatPoints(stage: HTMLElement, x: number, y: number, text: string) {
  const el = h('div', { class: 'fx-points', 'aria-hidden': 'true' }, esc(text));
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  stage.append(el);
  setTimeout(() => el.remove(), 1200);
}

/** Confetti over the card for a moment. */
export function confetti(stage: HTMLElement, reduced: boolean) {
  if (reduced) return;
  const c = h('canvas', { class: 'fx-canvas', 'aria-hidden': 'true' }), dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = 960 * dpr; c.height = 600 * dpr; stage.append(c);
  const x = c.getContext('2d')!, colors = ['#6270F0', '#FFC857', '#5BE3B0', '#FF8A5B', '#FFFFFF', '#8A98FF'];
  const bits = Array.from({ length: 150 }, (_, i) => ({ x: 480 + (Math.random() - .5) * 260, y: 230 + Math.random() * 60, vx: (Math.random() - .5) * 14, vy: -8 - Math.random() * 9, r: Math.random() * 6.3, vr: (Math.random() - .5) * .4, w: 6 + Math.random() * 6, h: 3 + Math.random() * 4, c: colors[i % colors.length] }));
  const t0 = performance.now();
  const tick = (now: number) => {
    const t = (now - t0) / 1000;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, 960, 600);
    for (const b of bits) {
      b.vy += .38; b.vx *= .985; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.globalAlpha = Math.max(0, Math.min(1, 3 - t)); x.fillStyle = b.c; x.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.r * 2))); x.restore();
    }
    if (t < 3) requestAnimationFrame(tick); else c.remove();
  };
  requestAnimationFrame(tick);
}

/** A picture flying in an arc from one box of the card to another (px), then gone. */
export function flyPicture(stage: HTMLElement, src: string, from: [number, number, number, number], to: [number, number, number, number], reduced: boolean) {
  if (reduced || !src) return;
  const img = h('img', { class: 'fx-fly', src, alt: '' });
  const [fx, fy, fw, fh] = from, [tx, ty, tw, th] = to;
  img.style.left = `${fx}px`; img.style.top = `${fy}px`; img.style.width = `${fw}px`; img.style.height = `${fh}px`;
  stage.append(img);
  const dx = tx + tw / 2 - (fx + fw / 2), dy = ty + th / 2 - (fy + fh / 2), s = tw / fw, lift = -Math.max(60, Math.abs(dx) * .25);
  img.animate([
    { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * .5}px, ${dy * .5 + lift}px) scale(${(1 + s) / 2 * 1.08}) rotate(-8deg)`, opacity: 1, offset: .5 },
    { transform: `translate(${dx * .92}px, ${dy * .92}px) scale(${s * 1.1}) rotate(0deg)`, opacity: 1, offset: .88 },
    { transform: `translate(${dx}px, ${dy}px) scale(${s * .6}) rotate(0deg)`, opacity: 0 },
  ], { duration: 750, easing: 'cubic-bezier(.45, 0, .2, 1)' }).finished.then(() => img.remove(), () => img.remove());
}

/** A boarding pass printed at a point of the card (px), held, then flown to a box (the header's ticket chip). */
export function printPass(stage: HTMLElement, at: [number, number], to: [number, number, number, number], route: [string, string], reduced: boolean): Promise<void> {
  const el = h('div', { class: 'fx-pass', 'aria-hidden': 'true' }, `<div class="top">BOARDING PASS</div><div class="route"><span>${esc(route[0])}</span><span>✈</span><span>${esc(route[1])}</span></div><div class="bars"></div>`);
  el.style.left = `${at[0] - 84}px`; el.style.top = `${at[1] - 43}px`;
  stage.append(el);
  if (reduced) { setTimeout(() => el.remove(), 900); return new Promise(r => setTimeout(r, 900)); }
  const dx = to[0] + to[2] / 2 - at[0], dy = to[1] + to[3] / 2 - at[1];
  return el.animate([
    { transform: 'translateY(26px) scaleY(.05)', opacity: 0 },
    { transform: 'translateY(0) scaleY(1)', opacity: 1, offset: .25 },
    { transform: 'translateY(0) scale(1.04) rotate(-2deg)', opacity: 1, offset: .62 },
    { transform: `translate(${dx}px, ${dy}px) scale(.18) rotate(6deg)`, opacity: .25 },
  ], { duration: 2300, easing: 'cubic-bezier(.4, 0, .2, 1)' }).finished.then(() => { el.remove(); }, () => { el.remove(); });
}
