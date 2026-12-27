// The explore mode's interface (Lesson.mode 'explore', showcases/logistics/PLAN.md): a piece to explore, not a lesson.
// Its controls (a timeline of stops with a play button; a row of chips), the counters over the picture, a pin's card, a
// journey's panel, and the camera's flight from one step's view to another's. Real HTML in the player's shadow root.
import { performance, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame } from './clock.ts';
import type { View3D } from '../mg/types.ts';
import type { Counter, Knob, Lesson, Pin, Step } from './types.ts';

export const EXPLORE_CSS = `
.stage.explore .rail, .stage.explore .badge { display: none; }
.stage.explore .icon[hidden] { display: none; }
.view.explore .dock { left: 20px; right: 20px; width: auto; flex-direction: row; align-items: center; gap: 20px; padding: 10px 16px; }
.view.explore .dock > * { min-width: 0; }

.timeline { flex: 1; display: grid; grid-template-columns: 40px 1fr; align-items: center; column-gap: 14px; }
.timeline .play { width: 40px; height: 40px; padding: 0; border: 0; border-radius: 50%; background: var(--teal-strong); color: #fff; display: grid; place-items: center; cursor: pointer; transition: transform 150ms var(--lift), box-shadow 150ms var(--lift); }
.timeline .play:hover { transform: translateY(-1px); box-shadow: 0 8px 18px color-mix(in srgb, var(--teal-strong) 30%, transparent); }
.timeline .play svg { width: 16px; height: 16px; }
.tl { position: relative; height: 44px; }
.tl-groove { position: absolute; left: 0; right: 0; top: 11px; height: 6px; border-radius: 9999px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); }
.tl-fill { position: absolute; left: 0; top: 11px; height: 6px; border-radius: 9999px; background: var(--teal); transition: width 200ms var(--lift); }
.tl-tick { position: absolute; top: 14px; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1.5px var(--border); }
.tl-tick.lit { box-shadow: 0 0 0 1.5px var(--teal); }
.tl-label { position: absolute; top: 26px; transform: translateX(-50%); font: 600 11px/14px var(--font); letter-spacing: .02em; color: var(--ink2); white-space: nowrap; }
.tl-label.sel { color: var(--ink); }
.tl-thumb { position: absolute; top: 14px; width: 20px; height: 20px; margin: -10px 0 0 -10px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px var(--teal), 0 2px 6px rgba(20, 40, 107, .2); transition: left 200ms var(--lift); pointer-events: none; }
.tl input { position: absolute; left: -10px; top: 0; width: calc(100% + 20px); height: 30px; margin: 0; opacity: 0; cursor: pointer; -webkit-appearance: none; appearance: none; background: transparent; }
.tl input::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 30px; }
.tl input::-moz-range-thumb { width: 20px; height: 30px; border: 0; }

.chips { flex: none; display: flex; gap: 6px; align-items: center; }
.chips .chips-label { margin-right: 4px; font: 600 11px/14px var(--font); letter-spacing: .04em; text-transform: uppercase; color: var(--ink2); }
.chips button { height: 32px; padding: 0 12px; border-radius: 9999px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); font: 600 13px/1 var(--font); cursor: pointer; transition: background 150ms, color 150ms, border-color 150ms; }
.chips button:hover { border-color: var(--teal); }
.chips button[aria-checked="true"] { background: var(--teal-strong); border-color: var(--teal-strong); color: #fff; }

.counters { position: absolute; z-index: 3; left: 20px; top: 20px; padding: 12px 14px 12px; border-radius: 12px; border: 1px solid var(--border); background: rgba(255, 255, 255, .96); box-shadow: var(--e1); display: grid; gap: 10px; }
.counters[hidden] { display: none; }
.counters .nums { display: flex; }
.counters .row { display: grid; padding: 0 14px; border-left: 1px solid var(--border); }
.counters .row:first-child { padding-left: 2px; border-left: 0; }
.counters .row:last-child { padding-right: 2px; }
.counters .num { font: 700 21px/26px var(--font); font-variant-numeric: tabular-nums; color: var(--ink); white-space: nowrap; }
.counters .lab { font: 500 12px/16px var(--font); color: var(--ink2); white-space: nowrap; }
.counters .extra:empty { display: none; }
.counters .extra { display: grid; gap: 6px; }
.counters .extra .chips { flex-wrap: wrap; }
.counters .extra .chips-label { width: 100%; margin: 0; text-transform: none; letter-spacing: 0; font: 600 12px/16px var(--font); color: var(--ink); }
.counters .extra .chips button { height: 28px; padding: 0 11px; font-size: 12.5px; }

.pin-label.place { min-height: 26px; padding: 3px 10px; gap: 0; font: 700 12px/16px var(--font); letter-spacing: .03em; }
.pin-label.place .i { display: none; }
.pin-label.place.quiet { cursor: default; }
.pin-label.amber { background: var(--amber); border-color: transparent; color: #14286B; }
.pin-label.amber .i { display: none; }
.stage.atlas .pin-label.amber { min-height: 24px; padding: 2px 11px; font: 600 11.5px/18px var(--font); letter-spacing: .02em; color: #1A1306; box-shadow: 0 4px 14px rgba(245, 158, 11, .35); }
.pin-label.shield { min-height: 0; width: 26px; height: 26px; padding: 0 0 4px; gap: 0; justify-content: center; border: 0; border-radius: 0; background: var(--teal); color: #fff; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; clip-path: polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%); font: 800 10.5px/1 var(--font); letter-spacing: 0; cursor: default; }
.pin-label.shield::before { display: none; }
.pin-label.shield:hover { transform: none; box-shadow: none; }
.pin-label.shield .i { display: none; }
.pincard .primary.amber { background: var(--amber); color: #14286B; }
.tip.pincard:not([hidden]) { width: 280px; padding: 14px 16px 16px; display: grid; gap: 10px; }
.pincard h3 { margin: 0; font: 700 16px/22px var(--font); color: var(--ink); }
.pincard p { margin: 0; font: 400 14px/20px var(--font); color: var(--ink2); }
.facts { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font: 500 13px/18px var(--font); }
.facts dt { color: var(--ink2); }
.facts dd { margin: 0; color: var(--ink); font-weight: 600; text-align: right; font-variant-numeric: tabular-nums; }
.pincard .primary { justify-self: stretch; height: 40px; }
.card .facts { margin-top: 8px; }

.journey { position: absolute; z-index: 3; right: 20px; bottom: 20px; width: 340px; padding: 14px 16px 16px; border-radius: 12px; border: 1px solid var(--border); background: rgba(255, 255, 255, .97); box-shadow: var(--e2); display: grid; gap: 10px; }
.journey h3 { margin: 0; font: 700 15.5px/21px var(--font); color: var(--ink); }
.journey .status { margin: -4px 0 2px; padding: 0; display: block; background: none; box-shadow: none; font: 500 13px/18px var(--font); color: var(--ink2); }
.journey .primary { height: 38px; width: 100%; font-size: 14px; }
.journey .back { justify-self: center; min-height: 26px; padding: 2px 6px; border: 0; background: none; cursor: pointer; font: 600 13px/16px var(--font); color: var(--ink); }
.journey .back:hover { text-decoration: underline; text-underline-offset: 3px; }

/* ---- the atlas chrome (Lesson.chrome 'atlas'; showcases/logistics/PLAN-v2.md): the picture fills the card, frosted glass
   over it, Swiss type, signal amber for what is active, emerald for what is live ---- */
.stage.atlas { --font: "Lesson Inter", Inter, -apple-system, system-ui, sans-serif; border: 0; border-radius: 20px; background: #0B1220; box-shadow: 0 30px 80px rgba(8, 12, 32, .35); }
.stage.atlas .view { left: 0; top: 0; width: 960px; height: 600px; border-radius: 20px; background: #0B1220; }
.stage.atlas .head { z-index: 7; left: 14px; right: 14px; top: 12px; height: 46px; padding: 0 13px 0 22px; gap: 4px; border-radius: 14px; background: rgba(255, 255, 255, .8); -webkit-backdrop-filter: blur(20px) saturate(1.4); backdrop-filter: blur(20px) saturate(1.4); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .85), 0 8px 26px rgba(11, 18, 32, .16); }
.stage.atlas .head > .title { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
.stage.atlas .head > .icon, .stage.atlas .head > .rail, .stage.atlas .head > .badge { display: none; }
.wordmark { flex: none; margin: 0; font: 700 16px/1 var(--font); letter-spacing: .1em; text-transform: uppercase; color: #0B1220; white-space: nowrap; }
.wordmark span { font-weight: 400; }
.nav { flex: 1; display: flex; justify-content: center; gap: 2px; }
.nav button { position: relative; height: 46px; padding: 0 14px; border: 0; background: none; font: 500 13.5px/1 var(--font); color: #3B4452; cursor: pointer; }
.nav button:hover:not(:disabled) { color: #0B1220; }
.nav button[aria-current="page"] { color: #0B1220; }
.nav button[aria-current="page"]::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 3px; border-radius: 3px 3px 0 0; background: #F59E0B; }
.nav button:disabled { cursor: default; color: #3B4452; }
.top-actions { flex: none; display: flex; gap: 8px; }
.top-actions button { height: 30px; padding: 0 15px; border-radius: 9999px; font: 500 12.5px/1 var(--font); cursor: pointer; transition: transform 150ms, box-shadow 150ms; }
.top-actions .dark { border: 0; background: #2B3442; color: #fff; }
.top-actions .outline { border: 1px solid rgba(11, 18, 32, .18); background: rgba(255, 255, 255, .35); color: #0B1220; }
.top-actions button:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(11, 18, 32, .18); }
.stage.atlas .counters { left: 14px; top: 70px; padding: 0; gap: 0; border: 0; border-radius: 12px; background: rgba(238, 241, 245, .6); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .6), 0 10px 30px rgba(11, 18, 32, .2); overflow: hidden; }
.stage.atlas .counters .nums { display: grid; grid-template-columns: 110px 136px 76px; padding: 11px 8px 10px; background: rgba(40, 50, 66, .84); }
.stage.atlas .counters .row { padding: 0 8px; border-left-color: rgba(255, 255, 255, .16); }
.stage.atlas .counters .num { font: 400 19px/23px var(--font); letter-spacing: -.01em; color: #fff; }
.stage.atlas .counters .lab { font: 400 10px/14px var(--font); color: rgba(255, 255, 255, .76); white-space: nowrap; }
.stage.atlas .counters .extra { padding: 8px 10px 9px; }
.stage.atlas .counters .extra .chips-label { display: none; }
.stage.atlas .chips button, .stage.atlas .counters .extra .chips button { height: 26px; padding: 0 12px; border: 1px solid rgba(11, 18, 32, .2); background: rgba(255, 255, 255, .14); color: #0B1220; font: 500 11.5px/1 var(--font); }
.stage.atlas .chips button[aria-checked="true"], .stage.atlas .counters .extra .chips button[aria-checked="true"] { background: #0B1220; border-color: #0B1220; color: #fff; }
.spark { display: inline-block; width: 30px; height: 10px; margin-left: 5px; vertical-align: -1px; overflow: visible; }
.spark path { fill: none; stroke: #10B981; stroke-width: 1.6; stroke-linejoin: round; stroke-linecap: round; }
.spark.none path { stroke: rgba(255, 255, 255, .35); }
.stage.atlas .dock { left: 52px; right: 52px; bottom: 16px; width: auto; padding: 8px 26px 6px 16px; border-radius: 14px; border: 1px solid rgba(255, 255, 255, .14); background: rgba(36, 46, 62, .82); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); box-shadow: 0 10px 30px rgba(11, 18, 32, .25); }
.stage.atlas .timeline { grid-template-columns: 30px 1fr; column-gap: 16px; }
.stage.atlas .timeline .play { width: 30px; height: 30px; background: rgba(255, 255, 255, .14); }
.stage.atlas .tl { height: 66px; }
.stage.atlas .tl input { top: 0; height: 66px; }
.stage.atlas .tl input::-webkit-slider-thumb { height: 66px; width: 24px; }
.stage.atlas .tl input::-moz-range-thumb { height: 66px; width: 24px; }
.tl-note { position: absolute; top: -3px; transform: translateX(-50%); padding: 1px 7px; border-radius: 8px; background: rgba(11, 18, 32, .55); font: 500 9.5px/14px var(--font); letter-spacing: .02em; color: #F7C07A; white-space: nowrap; pointer-events: none; }
.tl-chart { position: absolute; left: 0; right: 0; top: 0; width: 100%; height: 36px; overflow: visible; pointer-events: none; }
.tl-chart .area { fill: url(#tl-amber); }
.tl-chart .line { fill: none; stroke: #F2B45A; stroke-width: 2; vector-effect: non-scaling-stroke; filter: drop-shadow(0 0 3px rgba(242, 180, 90, .7)); }
.stage.atlas .tl-groove { top: 38px; height: 3px; border-radius: 2px; background: rgba(11, 18, 32, .6); box-shadow: none; }
.stage.atlas .tl-fill { top: 38px; height: 3px; border-radius: 2px; background: #E9A23B; }
.stage.atlas .tl-tick { display: none; }
.stage.atlas .tl-label { top: 48px; font: 400 12.5px/14px var(--font); letter-spacing: 0; color: rgba(255, 255, 255, .72); }
.stage.atlas .tl-label.sel { color: #fff; }
.stage.atlas .tl-thumb { top: 39.5px; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 2.5px; background: #D9AE6E; box-shadow: 0 0 0 1px rgba(255, 255, 255, .9), 0 1px 5px rgba(0, 0, 0, .35); }
.stage.atlas .pins svg, .stage.atlas .pin-dot { display: none; }
.stage.atlas .pin-label.place { min-height: 0; padding: 0; border: 0; background: none; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; font: 450 12.5px/16px var(--font); letter-spacing: 0; color: #1E2733; text-shadow: 0 0 2px rgba(244, 246, 249, .9), 0 0 6px rgba(244, 246, 249, .6); }
.stage.atlas .pin-label.place::before { display: none; }
.stage.atlas .pin-label.place:hover { transform: none; box-shadow: none; color: #000; }
.badge-card { position: absolute; left: 50%; bottom: calc(100% + 10px); display: grid; grid-template-columns: 40px auto; grid-template-rows: auto auto; column-gap: 11px; align-items: center; padding: 8px 16px 8px 8px; border-radius: 12px; background: rgba(255, 255, 255, .9); -webkit-backdrop-filter: blur(18px) saturate(1.3); backdrop-filter: blur(18px) saturate(1.3); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .7), 0 10px 26px rgba(11, 18, 32, .22); text-shadow: none; opacity: 0; transform: translate(-50%, 6px); transition: opacity 160ms, transform 160ms; pointer-events: none; }
.pin-label:hover .badge-card, .pin-label:focus-visible .badge-card, .pin-label.open .badge-card { opacity: 1; transform: translate(-50%, 0); }
.badge-card em { font-style: normal; color: #B45309; font-weight: 500; }
.pin-label.low .badge-card { bottom: auto; top: calc(100% + 10px); transform: translate(-50%, -6px); }
/* the badge open from the start sits up and to the left of its name (clear of the lanes below it), and gives way
   while another one is hovered */
.pin-label.open:not(.low) .badge-card { left: auto; right: -4px; transform: none; }
.pins:has(.pin-label:hover:not(.open)) .pin-label.open:not(:hover) .badge-card { opacity: 0; }
.pin-label.low:hover .badge-card, .pin-label.low:focus-visible .badge-card { transform: translate(-50%, 0); }
.stage.atlas .pin-label:hover, .stage.atlas .pin-label:focus-visible { z-index: 6; }
.badge-card img { grid-row: 1 / 3; width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
.badge-card b { font: 600 13px/17px var(--font); color: #0B1220; }
.badge-card > span { font: 400 12px/16px var(--font); color: #5B6573; }
.badge-card i { display: inline-block; width: 7px; height: 7px; margin: 0 4px 1px 6px; border-radius: 50%; background: #10B981; vertical-align: middle; }
`;

const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | undefined> = {}, html?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  if (html !== undefined) e.innerHTML = html;
  return e;
}
const PLAY = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4.5 2.8v10.4L13 8z"/></svg>';
const PAUSE = '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="3.5" y="2.8" width="3" height="10.4" rx="1"/><rect x="9.5" y="2.8" width="3" height="10.4" rx="1"/></svg>';
export const HOME_SVG = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 5.2l4.8-2 5.4 2 4.8-2v11.6l-4.8 2-5.4-2-4.8 2z"/><path d="M7.3 3.2v11.6M12.7 5.2v11.6"/></svg>';

export interface ControlHandlers { knob(name: string, index: number): void; drag(name: string, on: boolean): void }
export interface ControlView { root: HTMLElement; input: HTMLElement; set(i: number): void; dispose?(): void }

/** A timeline: the knob's stops along a track, a play button that steps through them, a native range for keys and drags. */
export function timelineOf(name: string, knob: Knob, value: number, on: ControlHandlers): ControlView {
  const n = knob.stops.length, pct = (i: number) => `${(i / (n - 1)) * 100}%`;
  const root = h('div', { class: 'timeline' }), play = h('button', { class: 'play', type: 'button', 'aria-label': `Play ${knob.label}` }, PLAY);
  const tl = h('div', { class: 'tl' }), fill = h('div', { class: 'tl-fill' });
  if (knob.chart?.length) tl.append(chartOf(knob.chart));
  for (const nt of knob.chartNotes ?? []) tl.append(h('span', { class: 'tl-note', style: `left:${pct(nt.at)}` }, esc(nt.text)));
  tl.append(h('div', { class: 'tl-groove' }), fill);
  const ticks = knob.stops.map((_, i) => { const t = h('span', { class: 'tl-tick', style: `left:${pct(i)}` }); tl.append(t); return t; });
  const labels = knob.stops.map((s, i) => { const l = h('span', { class: 'tl-label', style: `left:${pct(i)}` }, esc(s)); tl.append(l); return l; });
  const thumb = h('div', { class: 'tl-thumb' }); tl.append(thumb);
  const input = h('input', { type: 'range', min: '0', max: String(n - 1), step: '1', 'aria-label': knob.label });
  tl.append(input);
  root.append(play, tl);
  let timer = 0, at = value;
  const stop = () => { clearInterval(timer); timer = 0; play.innerHTML = PLAY; play.setAttribute('aria-label', `Play ${knob.label}`); };
  const set = (i: number) => {
    at = i; input.value = String(i); input.setAttribute('aria-valuetext', knob.notes?.[i] ?? knob.stops[i]);
    fill.style.width = pct(i); thumb.style.left = pct(i);
    ticks.forEach((t, k) => t.classList.toggle('lit', k <= i)); labels.forEach((l, k) => l.classList.toggle('sel', k === i));
  };
  play.onclick = () => {
    if (timer) { stop(); return; }
    if (at >= n - 1) on.knob(name, 0);
    play.innerHTML = PAUSE; play.setAttribute('aria-label', `Pause ${knob.label}`);
    timer = setInterval(() => { if (at >= n - 1) { stop(); return; } on.knob(name, at + 1); }, knob.playMs ?? 700);
  };
  input.addEventListener('input', () => { stop(); on.knob(name, Number(input.value)); });
  input.addEventListener('pointerdown', () => { stop(); on.drag(name, true); });
  const up = () => on.drag(name, false);
  input.addEventListener('pointerup', up); input.addEventListener('pointercancel', up);
  set(value);
  return { root, input, set, dispose: stop };
}

/** An area chart of values (one a stop) for a timeline's track: an amber line over a fading fill. */
function chartOf(v: number[]): SVGSVGElement {
  const max = Math.max(...v, 1e-9), min = Math.min(...v), n = v.length;
  // a smooth curve through the points (Catmull-Rom as cubic Béziers), using most of the band's height
  const pts = v.map((x, i) => [i / (n - 1) * 100, 33 - (x - min) / Math.max(1e-9, max - min) * 27 - 2]);
  let line = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    line += ` C${c1.map(q => q.toFixed(2)).join(' ')} ${c2.map(q => q.toFixed(2)).join(' ')} ${p2.map(q => q.toFixed(2)).join(' ')}`;
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'tl-chart'); svg.setAttribute('viewBox', '0 0 100 34'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<defs><linearGradient id="tl-amber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F59E0B" stop-opacity=".45"/><stop offset="1" stop-color="#F59E0B" stop-opacity=".06"/></linearGradient></defs><path class="area" d="${line} L100 34 L0 34 Z"/><path class="line" d="${line}"/>`;
  return svg;
}

/** A row of chips, one a stop, the knob's stop the one pressed. */
export function chipsOf(name: string, knob: Knob, value: number, on: ControlHandlers): ControlView {
  const root = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': knob.label });
  root.append(h('span', { class: 'chips-label', 'aria-hidden': 'true' }, esc(knob.label)));
  const buttons = knob.stops.map((s, i) => { const b = h('button', { type: 'button', role: 'radio' }, esc(s)); b.onclick = () => on.knob(name, i); root.append(b); return b; });
  const set = (i: number) => buttons.forEach((b, k) => { b.setAttribute('aria-checked', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
  root.addEventListener('keydown', e => {
    const i = buttons.findIndex(b => b.getAttribute('aria-checked') === 'true');
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const j = (i + d + buttons.length) % buttons.length; on.knob(name, j); buttons[j].focus();
  });
  set(value);
  return { root, input: buttons[0], set };
}

/** A counter's value at the knobs' stops: its table read row by row in the knobs' order (NaN where it has none). */
function valueOf(c: Counter, knobs: Record<string, number>): number {
  let v: unknown = c.values;
  for (const k of c.knobs) { if (!Array.isArray(v)) break; v = v[Math.max(0, Math.min(v.length - 1, knobs[k] ?? 0))]; }
  return typeof v === 'number' ? v : NaN;
}
function format(c: Counter, v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (c.millions) return `${(v / 1e6).toFixed(c.decimals ?? 1)}M${c.unit ? ` ${c.unit}` : ''}`;
  const s = v.toLocaleString('en-US', { minimumFractionDigits: c.decimals ?? 0, maximumFractionDigits: c.decimals ?? 0 });
  const pre = c.prefix ?? '';
  return c.unit === '%' ? `${pre}${s}%` : c.unit ? `${pre}${s}${c.tight ? '' : ' '}${c.unit}` : `${pre}${s}`;
}

/** The counters over the picture: the lesson's name, where the knobs stand, and each number, counting to its new value. */
export class Counters {
  readonly root: HTMLElement;
  private readonly when: HTMLElement;
  private readonly rows: { c: Counter; num: HTMLElement; shown: number; to: number; from: number; t0: number; spark?: SVGPathElement; lab?: HTMLElement }[] = [];
  private raf = 0;
  /** Where a filter (a knob shown at the counters) goes, under the numbers. */
  readonly extra: HTMLElement;
  constructor(private readonly lesson: Lesson) {
    this.root = h('div', { class: 'counters', role: 'status', 'aria-live': 'polite' });
    this.when = h('p', { class: 'sr' });
    const nums = h('div', { class: 'nums' });
    for (const c of lesson.counters ?? []) {
      const row = h('div', { class: 'row' }), num = h('span', { class: 'num' }, '0'), lab = h('span', { class: 'lab' }, `<span class="t">${esc(c.label)}</span>`);
      let spark: SVGPathElement | undefined;
      if (c.spark) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'spark'); svg.setAttribute('viewBox', '0 0 42 14'); svg.setAttribute('aria-hidden', 'true');
        spark = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.append(spark); lab.append(svg);
      }
      row.append(num, lab);
      nums.append(row);
      this.rows.push({ c, num, shown: 0, to: 0, from: 0, t0: 0, spark, lab: lab.firstElementChild as HTMLElement });
    }
    this.extra = h('div', { class: 'extra' });
    this.root.append(this.when, nums, this.extra);
  }
  /** The numbers at these knob stops, counted to (at once when `now`). */
  set(knobs: Record<string, number>, now = false) {
    const first = this.rows[0]?.c.knobs.map(k => { const kn = this.lesson.knobs[k]; return kn ? (kn.notes?.[knobs[k] ?? 0] ?? kn.stops[knobs[k] ?? 0]) : ''; }).filter(Boolean);
    this.when.textContent = first?.length ? first.join(' · ') : '';
    const t0 = performance.now();
    // a counter with no value there shows a dash at once, and counts from 0 when it has one again
    // (a unit that follows a knob: the sheet's units switched)
    for (const r of this.rows) if (r.c.unitBy) r.c = { ...r.c, unit: r.c.unitBy.units[knobs[r.c.unitBy.knob] ?? 0] ?? r.c.unit };
    for (const r of this.rows) { r.from = Number.isFinite(r.shown) ? r.shown : 0; r.to = valueOf(r.c, knobs); r.t0 = t0; if (now || !Number.isFinite(r.to)) { r.shown = r.from = Number.isFinite(r.to) ? r.to : 0; r.num.textContent = format(r.c, r.to); } }
    // a label that follows a knob
    for (const r of this.rows) if (r.c.labelBy && r.lab) r.lab.textContent = r.c.labelBy.labels[knobs[r.c.labelBy.knob] ?? 0] ?? r.c.label;
    // a spark: the counter over its first knob's stops, the others where they are; grey where it has no value now
    for (const r of this.rows) {
      if (!r.spark) continue;
      r.spark.parentElement?.classList.toggle('none', !Number.isFinite(valueOf(r.c, knobs)));
      const k0 = r.c.knobs[0], n = this.lesson.knobs[k0]?.stops.length ?? 0;
      const v = Array.from({ length: n }, (_, i) => valueOf(r.c, { ...knobs, [k0]: i })).filter(x => Number.isFinite(x));
      if (v.length < 2) { r.spark.setAttribute('d', ''); continue; }
      const lo = Math.min(...v), hi = Math.max(...v);
      r.spark.setAttribute('d', 'M' + v.map((x, i) => `${(i / (v.length - 1) * 40 + 1).toFixed(1)} ${(12 - (x - lo) / Math.max(1e-9, hi - lo) * 10).toFixed(1)}`).join(' L'));
    }
    if (!now && !this.raf) this.raf = requestAnimationFrame(this.tick);
  }
  private tick = (t: number) => {
    this.raf = 0;
    let busy = false;
    for (const r of this.rows) {
      if (!Number.isFinite(r.to)) continue;
      const k = Math.min(1, (t - r.t0) / 600), e = 1 - Math.pow(1 - k, 3);
      r.shown = r.from + (r.to - r.from) * e;
      r.num.textContent = format(r.c, r.shown);
      if (k < 1) busy = true;
    }
    if (busy) this.raf = requestAnimationFrame(this.tick);
  };
  dispose() { cancelAnimationFrame(this.raf); }
}

/** A pin's card: its title, its facts as rows, a line, and a button that opens a step. */
export function pinCardHtml(pin: Pin): string {
  const c = pin.card!;
  const rows = c.rows?.length ? `<dl class="facts">${c.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '';
  return `<h3>${esc(c.title)}</h3>${rows}${c.body ? `<p>${esc(c.body)}</p>` : ''}${c.button ? `<button class="primary go${c.button.tone === 'amber' ? ' amber' : ''}" type="button">${esc(c.button.label)}</button>` : ''}`;
}
/** A step's facts as rows, for its card. */
export const factsHtml = (rows: [string, string][]) => `<dl class="facts">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;

export interface JourneyHandlers { open(id: string): void; next(): void; cta(id: string): void }
/**
 * A journey's panel on one of its steps: the reference and title, its stops (those passed, this one, those to come; each
 * opens its step), and the way on: the next stop, or at the last one its sums, the call to action and the way home.
 */
export function journeyPanel(lesson: Lesson, step: Step, on: JourneyHandlers & { home(): void }): HTMLElement | null {
  const tr = step.track ? lesson.tracks?.[step.track] : undefined;
  if (!tr) return null;
  const root = h('div', { class: 'journey' }), now = tr.stops.findIndex(s => s.step === step.id), stop = tr.stops[now];
  if (!stop) return null;
  // the stop: where and when, what is happening there; at the end, the sums and what to do next
  root.append(h('h3', {}, esc(step.card?.title ?? `${stop.place} — ${stop.time}`)));
  const line = step.facts?.length ? step.facts.map(([k, v]) => k ? `${v} ${k}` : v).join(' · ') : stop.note;
  if (line) root.append(h('p', { class: 'status' }, esc(line)));
  if (now < tr.stops.length - 1) {
    const b = h('button', { class: 'primary', type: 'button' }, '<span>Next stop</span>');
    b.onclick = () => on.next(); root.append(b);
  } else {
    if (step.cta) { const b = h('button', { class: 'primary', type: 'button' }, esc(step.cta.label)); b.onclick = () => on.cta(step.cta!.id); root.append(b); }
    const back = h('button', { class: 'back', type: 'button' }, esc(step.secondary?.label ?? 'Back to the map'));
    back.onclick = () => (step.secondary?.go ? on.open(step.secondary.go) : on.home()); root.append(back);
  }
  return root;
}

/**
 * The camera's flight from one view to another (both orthographic at one angle, as a map's are): it pulls back until
 * both places fit when they are far apart, crosses, and comes down; it zooms evenly in doublings, pans while high and
 * zooms while over its place. `at(s)` for s 0 → 1 (eased by the caller); `dur` in seconds.
 */
export function flightPath(from: View3D, to: View3D): { dur: number; at(s: number): View3D } {
  const o0 = from[7] ?? 0, o1 = to[7] ?? 0, T0 = [from[3], from[4], from[5]], T1 = [to[3], to[4], to[5]];
  const off = [to[0] - to[3], to[1] - to[4], to[2] - to[5]];
  if (!(o0 > 0 || o1 > 0)) return perspectiveFlight(from, to);
  if (!(o0 > 0 && o1 > 0)) {
    const lerp = (a: number, b: number, s: number) => a + (b - a) * s;
    return { dur: 1.4, at: s => from.map((v, i) => i < 7 ? lerp(v, to[i], s) : to[i]) as View3D };
  }
  // how far apart the two places are across the picture (along the view, distance does not show)
  const L = Math.hypot(off[0], off[1], off[2]) || 1, dir = off.map(v => v / L), dd = T1.map((v, i) => v - T0[i]);
  const along = dd[0] * dir[0] + dd[1] * dir[1] + dd[2] * dir[2], D = Math.hypot(...dd.map((v, i) => v - dir[i] * along));
  const a = Math.log(o0), b = Math.log(o1), m = Math.log(Math.max(o0, o1, D * 1.15));
  const hump = m > Math.max(a, b) + .05, c = 2 * m - (a + b) / 2;
  const logo = (s: number) => hump ? (1 - s) * (1 - s) * a + 2 * s * (1 - s) * c + s * s * b : a + (b - a) * s;
  const smooth = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
  // pan while high: zooming in, across first; zooming out, up first; with a rise, across through the middle
  const w = (s: number) => hump ? smooth(s) : b < a ? smooth(s / .6) : smooth((s - .4) / .6);
  const doublings = (Math.abs(m - a) + Math.abs(m - b)) / Math.LN2;
  const dur = Math.max(1.1, Math.min(3.4, .9 + .3 * doublings + (D > 0 && !hump ? .2 : 0)));
  return {
    dur,
    at: s => {
      const k = w(s), T = T0.map((v, i) => v + (T1[i] - v) * k);
      return [T[0] + off[0], T[1] + off[1], T[2] + off[2], T[0], T[1], T[2], to[6], Math.exp(logo(s))] as View3D;
    },
  };
}

/** A perspective view as what it looks at, the side it looks from (yaw from +z toward +x), how far down, how far. */
function orbitOf(v: View3D) {
  const dx = v[0] - v[3], dy = v[1] - v[4], dz = v[2] - v[5], d = Math.hypot(dx, dy, dz) || 1;
  return { T: [v[3], v[4], v[5]], yaw: Math.atan2(dx, dz), pitch: Math.asin(Math.max(-1, Math.min(1, dy / d))), d };
}

/**
 * A perspective camera's flight (the atlas: the whole coast down to one building): it turns and tilts on the way,
 * zooms evenly in doublings of its distance (a dive of 50 times reads as steady, not as a fall at the end), pans while
 * high (zooming in, across first; out, up first), and rises first when the two places are further apart than either
 * view shows.
 */
function perspectiveFlight(from: View3D, to: View3D): { dur: number; at(s: number): View3D } {
  const a = orbitOf(from), b = orbitOf(to);
  let dyaw = b.yaw - a.yaw;
  while (dyaw > Math.PI) dyaw -= 2 * Math.PI;
  while (dyaw < -Math.PI) dyaw += 2 * Math.PI;
  const apart = Math.hypot(b.T[0] - a.T[0], b.T[2] - a.T[2]), half = Math.tan(((from[6] + to[6]) / 2) * Math.PI / 360) * 1.6;
  const la = Math.log(a.d), lb = Math.log(b.d), m = Math.max(la, lb, Math.log(Math.max(1e-6, apart * .85 / half)));
  const hump = m > Math.max(la, lb) + .05, c = 2 * m - (la + lb) / 2;
  const logd = (s: number) => hump ? (1 - s) * (1 - s) * la + 2 * s * (1 - s) * c + s * s * lb : la + (lb - la) * s;
  const smooth = (x: number) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };
  const w = (s: number) => hump ? smooth(s) : lb < la ? smooth(s / .7) : smooth((s - .3) / .7);
  const doublings = (Math.abs(m - la) + Math.abs(m - lb)) / Math.LN2;
  const dur = Math.max(1.1, Math.min(2.6, .95 + .2 * doublings + Math.abs(dyaw) * .2));
  return {
    dur,
    at: s => {
      const k = w(s), T = a.T.map((v, i) => v + (b.T[i] - v) * k), e = smooth(s);
      const yaw = a.yaw + dyaw * e, pitch = a.pitch + (b.pitch - a.pitch) * e, d = Math.exp(logd(s)), fov = from[6] + (to[6] - from[6]) * e;
      return [T[0] + Math.sin(yaw) * Math.cos(pitch) * d, T[1] + Math.sin(pitch) * d, T[2] + Math.cos(yaw) * Math.cos(pitch) * d, T[0], T[1], T[2], fov, 0] as View3D;
    },
  };
}
