// What a step may put round its picture besides the scale (src/lesson/types.ts Step): a loupe to drag over it, the
// picture at another stop split from the live one by a divider, a light meter, the readout of a ring turned on the part
// itself, a viewfinder (corner marks, thirds, the stop as a badge, reticles sharp or soft), buttons to other views, a
// Capture button and its flash, answer cards, and the ending's ribbon and progress. HTML over the canvas, in the lesson's
// shadow root, on the 960 × 600 card's own pixels (ui.ts STAGE); built for one step and dropped with it.
import { performance, requestAnimationFrame } from './clock.ts';
import type { Lesson, Reticle, Step } from './types.ts';
import { STAGE } from './size.ts';

export const TOOLS_CSS = `
.loupe { position: absolute; z-index: 5; border-radius: 50%; box-shadow: 0 0 0 3px #fff, 0 0 0 4px var(--border), var(--e2); cursor: grab; touch-action: none; overflow: hidden; background: var(--subtle); }
.loupe.drag { cursor: grabbing; }
.loupe canvas { display: block; width: 100%; height: 100%; border-radius: 50%; }
.loupe-tag { position: absolute; left: 50%; bottom: -30px; transform: translateX(-50%); padding: 3px 9px; border-radius: 9999px; background: var(--ink); color: #fff; font: 600 12px/16px var(--font); white-space: nowrap; pointer-events: none; }
.compare { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.compare canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.compare .divider { position: absolute; top: 0; bottom: 0; width: 44px; margin-left: -22px; cursor: ew-resize; pointer-events: auto; touch-action: none; }
.compare .divider::before { content: ''; position: absolute; top: 0; bottom: 0; left: 21px; width: 2px; background: #fff; box-shadow: 0 0 0 1px rgba(30, 41, 59, .18); }
.compare .divider span { position: absolute; left: 5px; top: calc(24% - 17px); width: 34px; height: 34px; border-radius: 50%; background: #fff; box-shadow: var(--e2); display: grid; place-items: center; color: var(--ink); }
.compare .divider svg { width: 18px; height: 18px; }
.compare .side { position: absolute; top: calc(24% - 13px); padding: 4px 10px; border-radius: 9999px; background: rgba(30, 41, 59, .78); color: #fff; font: 700 13px/18px var(--font); font-variant-numeric: tabular-nums; white-space: nowrap; }
.vf { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.vf svg.marks { position: absolute; inset: 0; width: 100%; height: 100%; }
.vf-badge { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px 0 8px; border-radius: 9999px; background: rgba(30, 41, 59, .78); color: #fff; font: 700 14px/30px var(--font); font-variant-numeric: tabular-nums; }
.vf-badge .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--coral); }
.reticle { position: absolute; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; border: 2.5px solid var(--coral); box-shadow: 0 0 0 1px rgba(255, 255, 255, .7), inset 0 0 0 1px rgba(255, 255, 255, .7); transition: border-color 180ms; }
.reticle::before, .reticle::after { content: ''; position: absolute; left: 50%; top: 50%; background: currentColor; }
.reticle.good { border-color: var(--mint); }
.reticle span { position: absolute; left: 50%; top: 52px; transform: translateX(-50%); padding: 3px 8px; border-radius: 9999px; background: rgba(30, 41, 59, .8); color: #fff; font: 600 12px/16px var(--font); white-space: nowrap; }
.reticle span b { font-weight: 700; color: #F6B4AA; }
.reticle.good span b { color: #A7E3CB; }
.ring-arrows { position: absolute; inset: 0; z-index: 2; width: 100%; height: 100%; pointer-events: none; transition: opacity 300ms; }
.ring-arrows.gone { opacity: 0; }
.ring-arrows .arc { fill: none; stroke: var(--teal); stroke-width: 3.5; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 1px 2px rgba(30, 41, 59, .25)); }
.flash { position: absolute; inset: 0; z-index: 8; background: #fff; opacity: 0; pointer-events: none; }
.flash.go { animation: flash 420ms ease-out; }
@keyframes flash { 0% { opacity: .95; } 100% { opacity: 0; } }
.meter { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 16px; padding: 2px 0 4px; }
.meter .ev { min-width: 118px; display: grid; gap: 2px; }
.meter .ev b { font: 700 24px/28px var(--font); font-variant-numeric: tabular-nums; color: var(--ink); }
.meter .ev span { font: 500 12px/16px var(--font); letter-spacing: .02em; text-transform: uppercase; color: var(--ink2); }
.meter .scale-ev { position: relative; height: 46px; }
.meter .bar { position: absolute; left: 0; right: 0; top: 14px; height: 8px; border-radius: 9999px; background: linear-gradient(90deg, #FFF4D6, var(--subtle) 50%, #C9D2DC); box-shadow: inset 0 0 0 1px var(--border); }
.meter .tick { position: absolute; top: 26px; width: 1.5px; height: 6px; margin-left: -.75px; background: #9AA5B1; }
.meter .tick.major { height: 9px; background: var(--ink2); }
.meter .lab { position: absolute; top: 34px; transform: translateX(-50%); font: 600 11px/12px var(--font); font-variant-numeric: tabular-nums; color: var(--ink2); }
.meter .needle { position: absolute; top: 4px; width: 0; height: 0; margin-left: -7px; border-left: 7px solid transparent; border-right: 7px solid transparent; border-top: 10px solid var(--ink); transition: left 180ms var(--spring); }
.ringctl { display: flex; align-items: center; gap: 14px; }
.ringctl .stopchip { position: relative; min-width: 84px; height: 44px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 14px; border-radius: 12px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); font: 700 18px/1 var(--font); font-variant-numeric: tabular-nums; }
.ringctl .stopchip svg { width: 22px; height: 22px; }
.ringctl input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
.ringctl .how { flex: 1; font: 500 13px/18px var(--font); color: var(--ink2); }
.ringctl .how kbd { display: inline-block; min-width: 20px; padding: 0 5px; border-radius: 5px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); font: 600 12px/18px var(--font); text-align: center; color: var(--ink); }
.views { display: flex; gap: 8px; }
.views button { flex: 1; height: 36px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); font: 600 13px/1 var(--font); cursor: pointer; transition: background 150ms, box-shadow 150ms; }
.views button[aria-pressed="true"] { background: var(--teal-soft); border-color: var(--teal); box-shadow: inset 0 0 0 1px var(--teal); }
.capture svg { width: 18px; height: 18px; }
.answers { display: grid; gap: 10px; }
.answers.row { grid-auto-flow: column; grid-auto-columns: 1fr; gap: 10px; padding: 2px 0 4px; }
.answers.row .answer { min-height: 48px; justify-content: center; }
.answer { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 8px 14px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); font: 600 16px/1.2 var(--font); text-align: left; cursor: pointer; transition: transform 150ms var(--lift), box-shadow 150ms var(--lift), border-color 150ms; }
.answer:hover:not(:disabled) { transform: translateY(-2px); box-shadow: var(--e1); border-color: #C3CFDB; }
.answer .letter { flex: none; width: 28px; height: 28px; border-radius: 8px; background: var(--subtle); display: grid; place-items: center; font: 700 13px/1 var(--font); color: var(--ink2); }
.answer .val { font-variant-numeric: tabular-nums; }
.answer.wrong { border-color: var(--coral); background: #FCEFEC; }
.answer.right { border-color: var(--mint); background: var(--mint-soft); }
.answer.right .letter { background: var(--mint); color: #fff; }
.answer.wrong .letter { background: var(--coral); color: #fff; }
.answer:disabled { cursor: default; }
.celebrate { display: flex; align-items: center; gap: 12px; }
.celebrate svg.ribbon { flex: none; width: 44px; height: 53px; }
.celebrate .trophy { flex: none; width: 40px; height: 40px; border-radius: 12px; background: #FDF1E6; display: grid; place-items: center; color: var(--amber); }
.celebrate .trophy svg { width: 26px; height: 26px; }
.celebrate .xp { align-self: center; }
.progress { display: grid; gap: 6px; }
.progress .row { display: flex; justify-content: space-between; font: 600 13px/16px var(--font); color: var(--ink2); font-variant-numeric: tabular-nums; }
.progress .track2 { height: 10px; border-radius: 9999px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); overflow: hidden; }
.progress .fill2 { height: 100%; width: 0; border-radius: 9999px; background: var(--mint); transition: width 1100ms var(--lift); }
.tryfirst { margin: 0; padding: 10px 12px; border-radius: 12px; background: var(--subtle); font: 500 14px/20px var(--font); color: var(--ink2); }
.pack { display: grid; gap: 8px; }
.pack .item { display: grid; grid-template-columns: 42px 1fr auto; align-items: center; gap: 12px; min-height: 54px; padding: 5px 10px 5px 6px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); text-align: left; cursor: pointer; font-family: var(--font); transition: transform 150ms var(--lift), box-shadow 150ms var(--lift), border-color 150ms, background 150ms; }
.pack .item:hover { transform: translateY(-2px); box-shadow: var(--e1); }
.pack .item img, .pack .item .noimg { width: 42px; height: 42px; object-fit: contain; border-radius: 9px; background: var(--subtle); }
.pack .nm { display: grid; gap: 1px; }
.pack .nm b { font: 600 15px/20px var(--font); }
.pack .nm small { font: 600 13px/16px var(--font); color: var(--ink2); font-variant-numeric: tabular-nums; }
.pack .where { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 9999px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); font: 600 12.5px/1 var(--font); color: var(--ink2); white-space: nowrap; transition: background 150ms, color 150ms; }
.pack .where svg { width: 13px; height: 13px; }
.pack-total { display: flex; align-items: baseline; gap: 8px; padding: 9px 12px; border-radius: 12px; background: var(--subtle); font: 600 13px/18px var(--font); color: var(--ink2); }
.pack-total b { font: 800 18px/22px var(--font); font-variant-numeric: tabular-nums; color: color-mix(in srgb, var(--coral) 72%, black); }
.pack-total.ok b { color: color-mix(in srgb, var(--mint) 70%, black); }
.pack-total .lim { margin-left: auto; }
.pack-total .fee, .pack-total .nofee { padding: 3px 8px; border-radius: 8px; background: #FDE3DD; color: #B3382B; font-weight: 800; white-space: nowrap; }
.pack-total .nofee { background: #DDF3E8; color: #1E7A53; }
.pack-total b { white-space: nowrap; }
.pack .item[aria-pressed="true"] { border-color: var(--teal); background: var(--teal-soft); }
.pack .item[aria-pressed="true"] .where { background: var(--teal-strong); color: #fff; box-shadow: none; }
@media (prefers-reduced-motion: reduce) { .meter .needle, .progress .fill2 { transition: none; } .flash.go { animation-duration: 160ms; } }
:host([reduced-motion]) .meter .needle, :host([reduced-motion]) .progress .fill2 { transition: none; }
:host([reduced-motion]) .flash.go { animation-duration: 160ms; }
`;

const SVG = {
  check: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>',
  arrows: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 6l-4 4 4 4M13 6l4 4-4 4"/></svg>',
  camera: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3 7.5h3l1.4-2h5.2l1.4 2h3v8H3z"/><circle cx="10" cy="11.3" r="2.8"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>',
  ribbon: '<svg class="ribbon" viewBox="0 0 58 70" aria-hidden="true"><path d="M17 40 9 68l11-6 7 8 4-26z" style="fill: var(--teal)"/><path d="M41 40l8 28-11-6-7 8-4-26z" style="fill: var(--teal-strong)"/><circle cx="29" cy="26" r="24" style="fill: var(--mint)"/><circle cx="29" cy="26" r="18" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/><path d="M20 26.5l6 6 12-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

export const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | undefined> = {}, html?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  if (html !== undefined) e.innerHTML = html;
  return e;
}
/** A pointer's drag on an element, in the view's own px (the card is scaled: the bounding box says by how much). */
function dragOn(el: HTMLElement, view: HTMLElement, move: (x: number, y: number) => void, done?: () => void) {
  el.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    el.setPointerCapture(e.pointerId); el.classList.add('drag');
    const at = (ev: PointerEvent) => { const r = view.getBoundingClientRect(); move((ev.clientX - r.left) / r.width * VIEW.w, (ev.clientY - r.top) / r.height * VIEW.h); };
    const up = () => { el.classList.remove('drag'); el.removeEventListener('pointermove', at); done?.(); };
    el.addEventListener('pointermove', at);
    el.addEventListener('pointerup', up, { once: true });
    el.addEventListener('pointercancel', up, { once: true });
  });
}
/** The picture's own px (the card's view, whatever its size: the player sets it as it is built). */
const VIEW = STAGE.view;

export interface ToolHandlers {
  /** Draw again (the loupe moved, or a snapshot is wanted). */
  redraw(): void;
  /** The picture at a knob's stop, copied (null when it cannot be drawn now). */
  snapshot(knob: string, stop: number): HTMLCanvasElement | null;
  capture(): void;
  answer(option: string): void;
  view(step: string): void;
  knob(name: string, index: number): void;
  drag(name: string, on: boolean): void;
  /** A thing's picture flying between its place in the picture and its row (out: from the place to the row). */
  fly(img: string, row: HTMLElement, out: boolean): void;
  /** A camera lesson's (camera.ts): how sharp a reticle's point is in the picture as it is now (its own depth against the focus and the stop); null to go by the reticle's stops. */
  sharpness?(r: Reticle): 'sharp' | 'soft' | 'blurred' | null;
  /** A reticle's label pressed (a camera lesson looks closer at it). */
  reticle?(r: Reticle): void;
  /** A camera lesson's exposure now, in stops from balanced (0 while the camera compensates); null to go by the meter's knob. */
  ev?(): number | null;
}

/** The tools of one step: built when it shows, told of each frame and each change of a knob, dropped with it. */
export class StepTools {
  /** Elements over the picture (dropped with the step), and in the dock and the panel (dropped with those). */
  private over: HTMLElement[] = [];
  private loupe: { el: HTMLElement; canvas: HTMLCanvasElement; x: number; y: number; size: number; zoom: number } | null = null;
  private compare: { el: HTMLElement; canvas: HTMLCanvasElement | null; x: number; left: HTMLElement; right: HTMLElement; stop: number; at: string } | null = null;
  private placeCompare: () => void = () => undefined;
  private meter: { root: HTMLElement; needle: HTMLElement; ev: HTMLElement; word: HTMLElement; zero: number; n: number } | null = null;
  private ringChip: { value: HTMLElement; input: HTMLInputElement } | null = null;
  private badge: HTMLElement | null = null;
  private reticles: { r: Reticle; el: HTMLElement; word: HTMLElement }[] = [];
  private viewBtns: HTMLButtonElement[] = [];
  private answers = new Map<string, HTMLButtonElement>();
  private packEls = new Map<string, HTMLButtonElement>();
  private packTotal: HTMLElement | null = null;
  private flashEl: HTMLElement;
  private shownAfter = false;
  /** The curved arrows round a ring to turn, until it is first turned, and the stop it started at. */
  private arrows: { svg: SVGSVGElement; a: SVGPathElement; b: SVGPathElement; from: number } | null = null;

  constructor(private readonly view: HTMLElement, private readonly lesson: Lesson, readonly step: Step, private readonly on: ToolHandlers, private knobs: Record<string, number>, passed: boolean) {
    this.flashEl = h('div', { class: 'flash', 'aria-hidden': 'true' });
    this.over.push(this.flashEl);
    const vf = step.viewfinder;
    if (vf) {
      const box = h('div', { class: 'vf', 'aria-hidden': 'true' });
      // the marks frame the picture as it shows: right of a split step's panel, and inset enough to sit wholly under a
      // card's corner rather than peek out beside it
      const c = 26, w = VIEW.w, hh = VIEW.h, m = 26, l = step.layout === 'split' && lesson.chrome !== 'camera' ? 365 + m : m;
      const corners = `M${l} ${m + c}V${m}H${l + c}M${w - m - c} ${m}H${w - m}V${m + c}M${w - m} ${hh - m - c}V${hh - m}H${w - m - c}M${l + c} ${hh - m}H${l}V${hh - m - c}`;
      const grid = vf.grid ? `<path d="M${w / 3} 0V${hh}M${2 * w / 3} 0V${hh}M0 ${hh / 3}H${w}M0 ${2 * hh / 3}H${w}" stroke="rgba(255,255,255,.55)" stroke-width="1"/>` : '';
      box.innerHTML = `<svg class="marks" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none">${grid}<path d="${corners}" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="2.5" stroke-linecap="round"/></svg>`;
      if (vf.badge && vf.knob) { this.badge = h('div', { class: 'vf-badge' }); box.append(this.badge); }
      for (const r of vf.reticles ?? []) {
        const el = h('div', { class: `reticle${r.up ? ' up' : ''}` }), word = h('b');
        const tag = h('span'); tag.append(`${r.label}: `, word); el.append(tag);
        tag.addEventListener('click', e => { e.stopPropagation(); this.on.reticle?.(r); });
        el.style.display = 'none';
        box.append(el); this.reticles.push({ r, el, word });
      }
      this.over.push(box);
    }
    if (step.ring && !passed) {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = () => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('class', 'arc'); svg.append(p); return p; };
      svg.setAttribute('class', 'ring-arrows'); svg.setAttribute('viewBox', `0 0 ${VIEW.w} ${VIEW.h}`); svg.setAttribute('aria-hidden', 'true');
      this.arrows = { svg, a: path(), b: path(), from: knobs[step.ring.knob] ?? 0 };
      this.over.push(svg as unknown as HTMLElement);
    }
    this.view.append(...this.over);
    if (step.loupe && !(step.loupe.after && !passed)) this.makeLoupe();
    this.shownAfter = passed;
    this.knobsChanged(knobs);
  }

  /** The tools that wait for the task (a loupe or a comparison shown once it is passed). */
  passed() {
    if (this.shownAfter) return;
    this.shownAfter = true;
    if (this.step.loupe?.after && !this.loupe) { this.makeLoupe(); this.on.redraw(); }
    if (this.step.compare?.after) this.makeCompare();
  }
  /** A comparison not waiting for the task: made once the camera rests on the step. */
  rested() { if (this.step.compare && (!this.step.compare.after || this.shownAfter) && !this.compare) this.makeCompare(); else if (this.compare) this.refreshCompare(); }

  private makeLoupe() {
    const l = this.step.loupe!, size = l.size ?? 150, [x, y] = l.at ?? [VIEW.w * .7, VIEW.h * .42];
    const el = h('div', { class: 'loupe', role: 'img', 'aria-label': 'A loupe: drag it over the picture to see it closer' }), canvas = h('canvas');
    el.append(canvas, h('span', { class: 'loupe-tag' }, 'Drag the loupe'));
    el.style.width = el.style.height = `${size}px`;
    this.loupe = { el, canvas, x, y, size, zoom: l.zoom ?? 2.6 };
    this.placeLoupe();
    this.view.append(el);
    this.over.push(el);
    dragOn(el, this.view, (px, py) => { const lp = this.loupe!; lp.x = Math.max(lp.size / 2, Math.min(VIEW.w - lp.size / 2, px)); lp.y = Math.max(lp.size / 2, Math.min(VIEW.h - lp.size / 2, py)); this.placeLoupe(); this.on.redraw(); });
  }
  private placeLoupe() { const l = this.loupe!; l.el.style.left = `${l.x - l.size / 2}px`; l.el.style.top = `${l.y - l.size / 2}px`; }

  private makeCompare() {
    const c = this.step.compare!, k = this.lesson.knobs[c.knob], stop = k?.stops.indexOf(c.with) ?? -1;
    if (!k || stop < 0) return;
    const el = h('div', { class: 'compare' }), divider = h('div', { class: 'divider', role: 'slider', 'aria-label': `Compare with ${c.with}`, tabindex: '0', 'aria-valuemin': '0', 'aria-valuemax': '100' }, `<span>${SVG.arrows}</span>`);
    const left = h('div', { class: 'side l' }, esc(c.with)), right = h('div', { class: 'side r' });
    el.append(divider, left, right);
    // it starts right of the middle: a card at the top left covers the picture's left
    this.compare = { el, canvas: null, x: Math.round(VIEW.w * (c.x ?? .62)), left, right, stop, at: c.with };
    // the comparison's own labels say both stops: the badge would sit on its divider
    if (this.badge) this.badge.style.display = 'none';
    // the two sides' labels ride either side of the divider's handle, clear of a card at the top and the badge
    const place = () => {
      const cp = this.compare!;
      divider.style.left = `${cp.x}px`; divider.setAttribute('aria-valuenow', String(Math.round(cp.x / VIEW.w * 100)));
      left.style.right = `${VIEW.w - cp.x + 30}px`; right.style.left = `${cp.x + 30}px`;
      if (cp.canvas) cp.canvas.style.clipPath = `inset(0 ${VIEW.w - cp.x}px 0 0)`;
    };
    dragOn(divider, this.view, px => { this.compare!.x = Math.max(40, Math.min(VIEW.w - 40, px)); place(); });
    divider.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); this.compare!.x = Math.max(40, Math.min(VIEW.w - 40, this.compare!.x + (e.key === 'ArrowLeft' ? -40 : 40))); place(); } });
    this.placeCompare = place;
    this.view.append(el);
    this.over.push(el);
    this.refreshCompare();
    this.knobsChanged(this.knobs);
  }
  /** The comparison's other picture, drawn again (the camera rests, or the canvas changed size). */
  refreshCompare() {
    const cp = this.compare;
    if (!cp) return;
    const shot = this.on.snapshot(this.step.compare!.knob, cp.stop);
    cp.canvas?.remove();
    cp.canvas = shot;
    if (shot) { shot.setAttribute('aria-hidden', 'true'); cp.el.prepend(shot); }
    this.placeCompare();
  }

  /** The dock's widgets for the step, after the scale (or in its place): the meter, the ring's readout, the views. */
  dockWidgets(): HTMLElement[] {
    const out: HTMLElement[] = [], s = this.step;
    if (s.meter) {
      const k = this.lesson.knobs[s.meter.knob], zero = k?.stops.indexOf(s.meter.zero) ?? -1;
      if (k && zero >= 0) {
        // one EV a stop, + (more light) on the left as the wide stops are on the scale above it, − on the right
        const n = k.stops.length, root = h('div', { class: 'meter', role: 'meter', 'aria-label': 'Light meter', 'aria-valuemin': String(-(n - 1 - zero)), 'aria-valuemax': String(zero) });
        const ev = h('div', { class: 'ev' }), b = h('b'), word = h('span'); ev.append(b, word);
        const scale = h('div', { class: 'scale-ev' }); scale.append(h('div', { class: 'bar' }));
        for (let i = 0; i < n; i++) {
          const e = zero - i, pct = i / (n - 1) * 100;
          scale.append(h('span', { class: `tick${e % 2 === 0 ? ' major' : ''}`, style: `left:${pct}%` }));
          if (e % 2 === 0) scale.append(h('span', { class: 'lab', style: `left:${pct}%` }, e > 0 ? `+${e}` : e < 0 ? `−${-e}` : '0'));
        }
        const needle = h('span', { class: 'needle' }); scale.append(needle);
        root.append(ev, scale);
        this.meter = { root, needle, ev: b, word, zero, n };
        out.push(root);
      }
    }
    if (s.ring) {
      const k = this.lesson.knobs[s.ring.knob];
      if (k) {
        const root = h('div', { class: 'ringctl' }), chip = h('label', { class: 'stopchip' }), value = h('span');
        const input = h('input', { type: 'range', min: '0', max: String(k.stops.length - 1), step: '1', 'aria-label': `${k.label} ring` });
        chip.append(value, input);
        input.addEventListener('input', () => this.on.knob(s.ring!.knob, Number(input.value)));
        input.addEventListener('pointerdown', () => this.on.drag(s.ring!.knob, true));
        input.addEventListener('pointerup', () => this.on.drag(s.ring!.knob, false));
        input.addEventListener('keyup', () => this.on.drag(s.ring!.knob, false));
        root.append(chip, h('span', { class: 'how' }, 'Drag round the lens, scroll over it, or press <kbd>←</kbd>&#8239;<kbd>→</kbd>'));
        this.ringChip = { value, input };
        out.push(root);
      }
    }
    if (s.views?.length) {
      const row = h('div', { class: 'views', role: 'group', 'aria-label': 'Views' });
      // none pressed until one is chosen: the step opens on a view of its own
      for (const v of s.views) { const b = h('button', { type: 'button', 'aria-pressed': 'false' }, esc(v.label)); b.onclick = () => { this.viewBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); this.on.view(v.step); }; row.append(b); this.viewBtns.push(b); }
      out.push(row);
    }
    this.knobsChanged(this.knobs);
    return out;
  }

  /** The Capture button (the task row's, before Continue). */
  captureButton(): HTMLButtonElement {
    const b = h('button', { class: 'secondary capture', type: 'button' }, `${SVG.camera}<span>Capture</span>`);
    b.onclick = () => this.on.capture();
    return b;
  }
  /** The shutter's flash over the picture. */
  flash() { const f = this.flashEl; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

  /** Answer cards for a choice: in the panel, or in a row in a lab step's dock. */
  answerCards(): HTMLElement | null {
    const g = this.step.goal;
    if (g?.kind !== 'choice') return null;
    const box = h('div', { class: `answers${this.step.layout === 'lab' ? ' row' : ''}`, role: 'group', 'aria-label': 'Answers' });
    g.options.forEach((o, i) => {
      const b = h('button', { class: 'answer', type: 'button' }, `<span class="letter">${String.fromCharCode(65 + i)}</span><span class="val">${esc(o)}</span>`);
      b.onclick = () => this.on.answer(o);
      box.append(b); this.answers.set(o, b);
    });
    return box;
  }
  /** An answer judged: marked right or wrong; once right, the cards are done. */
  answered(option: string, right: boolean) {
    const b = this.answers.get(option);
    if (!b) return;
    b.classList.add(right ? 'right' : 'wrong');
    if (right) this.answers.forEach(x => { x.disabled = true; });
  }

  /**
   * Things to move from one place to another (Step.pack), in the panel: a row each, its picture, name and weight (the
   * total goal's part), and where it is; a tap moves it (its knob to the other end).
   */
  packList(): HTMLElement | null {
    const p = this.step.pack;
    if (!p) return null;
    const g = this.step.goal, unit = g?.kind === 'total' ? g.unit ?? '' : '';
    const box = h('div', { class: 'pack', role: 'group', 'aria-label': `${p.from} or ${p.to}` });
    for (const it of p.items) {
      const k = this.lesson.knobs[it.knob];
      if (!k) continue;
      const w = g?.kind === 'total' ? g.parts[it.knob] : undefined;
      const img = it.img ? (globalThis as { __ASSETS?: Record<string, { img: HTMLImageElement }> }).__ASSETS?.[it.img]?.img.src : undefined;
      const b = h('button', { class: 'item', type: 'button', 'aria-pressed': 'false' }, `${img ? `<img src="${esc(img)}" alt="">` : '<span class="noimg"></span>'}<span class="nm"><b>${esc(it.label)}</b>${w !== undefined ? `<small>${w} ${esc(unit)}</small>` : ''}</span><span class="where"></span>`);
      b.onclick = () => { const out = (this.knobs[it.knob] ?? 0) === 0; this.on.fly(img ?? '', b, out); this.on.knob(it.knob, out ? k.stops.length - 1 : 0); };
      box.append(b); this.packEls.set(it.knob, b);
    }
    if (g?.kind === 'total') { this.packTotal = h('div', { class: 'pack-total', role: 'status' }); box.append(this.packTotal); }
    this.knobsChanged(this.knobs);
    return box;
  }

  /** The ending's ribbon, trophy and progress, in the panel. */
  celebration(done: number, of: number): HTMLElement[] {
    const head = h('div', { class: 'celebrate' }, `${SVG.ribbon}<span class="trophy">${SVG.trophy}</span>`);
    const progress = h('div', { class: 'progress' });
    const row = h('div', { class: 'row' }, `<span>Lesson progress</span><span class="pct">0%</span>`), track = h('div', { class: 'track2' }), fill = h('div', { class: 'fill2' });
    track.append(fill); progress.append(row, track);
    const pct = row.querySelector('.pct')!, target = Math.round(done / Math.max(1, of) * 100);
    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = `${target}%`; }));
    const t0 = performance.now(), count = (now: number) => { const k = Math.min(1, (now - t0) / 1100); pct.textContent = `${Math.round(target * k)}%`; if (k < 1) requestAnimationFrame(count); };
    requestAnimationFrame(count);
    return [head, progress];
  }

  /** Every knob's stop now: the meter, the ring's readout, the badge, the reticles, the comparison's live side. */
  knobsChanged(knobs: Record<string, number>) {
    this.knobs = { ...knobs };
    const s = this.step;
    if (this.meter && s.meter) {
      const i = knobs[s.meter.knob] ?? 0, m = this.meter, e = this.on.ev?.() ?? m.zero - i, held = e === 0 && i !== m.zero;
      m.needle.style.left = `${(m.zero - e) / (m.n - 1) * 100}%`;
      // said against its own 0 (the scale above says the light against the widest stop: both are named)
      const zero = this.lesson.knobs[s.meter.knob].stops[m.zero];
      m.ev.textContent = `${e > 0 ? '+' : e < 0 ? '−' : ''}${Math.abs(e)} EV`;
      m.word.textContent = held ? 'Camera compensating' : e > 0 ? `${2 ** e}× too much light` : e < 0 ? `1/${2 ** -e} of the light needed` : `Balanced (${zero})`;
      m.root.setAttribute('aria-valuenow', String(e));
      m.root.setAttribute('aria-valuetext', `${m.ev.textContent}, ${m.word.textContent}`);
    }
    if (this.ringChip && s.ring) {
      const k = this.lesson.knobs[s.ring.knob], i = knobs[s.ring.knob] ?? 0;
      this.ringChip.input.value = String(i);
      this.ringChip.input.setAttribute('aria-valuetext', k.stops[i]);
      this.ringChip.value.textContent = k.stops[i];
    }
    const vf = s.viewfinder;
    if (this.badge && vf?.knob) { const k = this.lesson.knobs[vf.knob]; this.badge.innerHTML = `<span class="dot"></span>${esc(k.stops[knobs[vf.knob] ?? 0])}`; }
    if (vf?.knob) for (const { r, el, word } of this.reticles) {
      const k = this.lesson.knobs[vf.knob], i = knobs[vf.knob] ?? 0;
      const from = r.sharpFrom ? k.stops.indexOf(r.sharpFrom) : 0, to = r.sharpTo ? k.stops.indexOf(r.sharpTo) : k.stops.length - 1;
      // a camera lesson says how sharp the point really is (its depth, the focus, the stop); else by the reticle's stops
      const live = this.on.sharpness?.(r) ?? null, state = live ?? (i >= from && i <= to ? 'sharp' : 'soft'), want = r.want ?? 'sharp';
      const good = want === 'sharp' ? state === 'sharp' : want === 'blurred' ? state === 'blurred' : state !== 'sharp';
      el.classList.toggle('good', good);
      el.dataset.state = state;
      word.textContent = state;
    }
    if (this.compare && s.compare) { const k = this.lesson.knobs[s.compare.knob]; this.compare.right.textContent = `${k.stops[knobs[s.compare.knob] ?? 0]} now`; }
    for (const [knob, b] of this.packEls) {
      const moved = (knobs[knob] ?? 0) > 0, p = s.pack!;
      b.setAttribute('aria-pressed', String(moved));
      b.querySelector('.where')!.innerHTML = moved ? `${SVG.check}<span>${esc(p.to)}</span>` : `<span>${esc(p.from)}</span>${SVG.arrows.replace('M7 6l-4 4 4 4M13 6l4 4-4 4', 'M8 5l5 5-5 5')}`;
      b.setAttribute('aria-label', `${b.querySelector('b')?.textContent ?? knob}: in the ${moved ? p.to : p.from}. Tap to move it.`);
    }
    const g = s.goal;
    if (this.packTotal && g?.kind === 'total') {
      let v = g.start;
      for (const [k, w] of Object.entries(g.parts)) { const kn = this.lesson.knobs[k]; if (kn && (knobs[k] ?? 0) === kn.stops.length - 1) v -= w; }
      const u = g.unit ? ` ${g.unit}` : '', ok = v <= g.atMost + 1e-9;
      this.packTotal.classList.toggle('ok', ok);
      const fee = s.pack?.fee;
      this.packTotal.innerHTML = `<span>${esc(g.label ?? 'Total')}</span><b>${v.toFixed(1)}${esc(u)}</b><span class="lim">${ok ? `<span class="nofee">${fee ? 'No fee' : `Under ${g.atMost}${esc(u)}`}</span>` : fee ? `<span class="fee">+${esc(fee)} fee</span>` : `over ${g.atMost}${esc(u)}`}</span>`;
    }
    if (this.arrows && s.ring && (knobs[s.ring.knob] ?? 0) !== this.arrows.from) this.arrows.svg.classList.add('gone');
  }

  /** After each frame: the reticles where their points are, the loupe's picture from the canvas just drawn. */
  frame(canvas: HTMLCanvasElement, anchor: (on: string, name: string) => [number, number] | null, resting: boolean) {
    for (const { r, el } of this.reticles) {
      const p = anchor(r.on, r.anchor), shown = !!p && p[0] > 0 && p[0] < VIEW.w && p[1] > 0 && p[1] < VIEW.h && resting;
      el.style.display = shown ? '' : 'none';
      if (shown) { el.style.left = `${p![0]}px`; el.style.top = `${p![1]}px`; }
    }
    const l = this.loupe;
    if (l) {
      const k = canvas.width / VIEW.w, px = Math.round(l.size * k);
      if (l.canvas.width !== px) { l.canvas.width = px; l.canvas.height = px; }
      const src = l.size / l.zoom * k, ctx = l.canvas.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, l.x * k - src / 2, l.y * k - src / 2, src, src, 0, 0, px, px);
    }
    if (this.compare) this.compare.el.style.visibility = resting ? '' : 'hidden';
    // the arrows: two arcs round the part's axis, outside its rim, both turning clockwise as the picture shows it
    const r = this.step.ring, ar = this.arrows;
    if (r && ar) {
      const c = anchor(r.on, r.axis), rim = anchor(r.on, r.rim ?? 'ring'), shown = !!c && !!rim && resting;
      ar.svg.style.display = shown ? '' : 'none';
      if (shown) {
        const R = Math.hypot(rim![0] - c![0], rim![1] - c![1]) * 1.28 + 10, f = (n: number) => n.toFixed(1), arc = (a0: number, a1: number) => {
          const p = (a: number) => [c![0] + Math.cos(a) * R, c![1] + Math.sin(a) * R], [x0, y0] = p(a0), [x1, y1] = p(a1);
          // its head at the end, along the turn (clockwise on the picture, y down: the way forward at a1 is a1 + 90°)
          const t = a1 + Math.PI / 2, back = (side: number) => [x1 - Math.cos(t) * 12 + Math.cos(a1) * 6 * side, y1 - Math.sin(t) * 12 + Math.sin(a1) * 6 * side];
          const [bx1, by1] = back(1), [bx2, by2] = back(-1);
          return `M${f(x0)} ${f(y0)}A${f(R)} ${f(R)} 0 0 1 ${f(x1)} ${f(y1)}M${f(bx1)} ${f(by1)}L${f(x1)} ${f(y1)}L${f(bx2)} ${f(by2)}`;
        };
        ar.a.setAttribute('d', arc(-Math.PI * .42, -Math.PI * .08));
        ar.b.setAttribute('d', arc(Math.PI * .58, Math.PI * .92));
      }
    }
  }

  get hasCompare() { return !!this.compare; }
  /** Each reticle as it reads now: its label, its word, whether it is as the step wants it. */
  reticleStates(): { r: Reticle; state: string; good: boolean }[] { return this.reticles.map(({ r, el }) => ({ r, state: el.dataset.state ?? '', good: el.classList.contains('good') })); }
  /** Where a reticle is on the picture (its own px), or null while it is hidden. */
  reticleAt(r: Reticle): [number, number] | null { const e = this.reticles.find(x => x.r === r)?.el; return e && e.style.display !== 'none' ? [parseFloat(e.style.left), parseFloat(e.style.top)] : null; }
  get hasLoupe() { return !!this.loupe; }

  dispose() { this.over.forEach(e => e.remove()); }
}
