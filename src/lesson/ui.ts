// The lesson's interface: real HTML over the 3D canvas, in a shadow root so the host page's styles never reach it.
// Laid out on a fixed 960 × 600 card (the design system's lesson stage) scaled to the width it is given, so text and
// the canvas line up at any size. Tokens and sizes: showcases/photography/design-system.md (Optical Daylight).
import { performance, setTimeout, clearTimeout, requestAnimationFrame } from './clock.ts';
import { CHROME_CSS, confetti, floatPoints, geoOf, Hud } from './chrome.ts';
import { GAMES_CSS, StepGames, type GameHandlers } from './games.ts';
import { StepTalk, TALK_CSS, type TalkHandlers } from './talk.ts';
import { StepTools, TOOLS_CSS, type ToolHandlers } from './tools.ts';
import { chipsOf, Counters, EXPLORE_CSS, factsHtml, HOME_SVG, journeyPanel, pinCardHtml, timelineOf, type ControlView } from './explore.ts';
import { ED_CSS, EdStep, Pass, TopBar, type EdHandlers } from './editorial.ts';
import { CAMERA_CSS, CameraChrome, type CameraHandlers } from './camera.ts';
import { Atlas, ATLAS_CSS, ATLAS_MORE_CSS, type AtlasHandlers } from './atlas.ts';
import type { Knob, Lesson, Pin, State, Step } from './types.ts';
import type { Voice } from './voice.ts';

import { cardSize, STAGE } from './size.ts';
import { DRAFTING_CSS } from './drafting.ts';
export { STAGE };

const CSS = `
:host { display: block; position: relative; width: 100%; aspect-ratio: 960 / 600; -webkit-font-smoothing: antialiased; }
* { box-sizing: border-box; }
.stage {
  --canvas: #E8EEF2; --surface: #FFFFFF; --subtle: #F4F7FA; --border: #D9E2EC; --ink: #1E293B; --ink2: #52606D;
  --teal: #3B9AA9; --teal-strong: #297B87; --teal-soft: #E3F4F6; --blue: #7E97BF; --amber: #EC9F5E; --coral: #E58074; --mint: #57B192; --mint-soft: #EAF7F2;
  --e1: 0 8px 24px rgba(30, 41, 59, .06); --e2: 0 12px 28px rgba(30, 41, 59, .12);
  --font: "Lesson Jakarta", Inter, -apple-system, system-ui, sans-serif;
  --lift: cubic-bezier(.2, .8, .2, 1); --spring: cubic-bezier(.34, 1.56, .64, 1);
  position: absolute; left: 0; top: 0; width: 960px; height: 600px; transform-origin: 0 0;
  background: var(--surface); border: 1px solid var(--border); border-radius: 20px; box-shadow: var(--e1); overflow: hidden;
  font-family: var(--font); color: var(--ink);
}
button { font-family: var(--font); }
:focus-visible { outline: 2px solid var(--teal); outline-offset: 2px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.head { position: absolute; left: 24px; right: 24px; top: 20px; height: 48px; display: flex; align-items: center; gap: 12px; }
.badge { flex: none; width: 32px; height: 32px; border-radius: 50%; background: var(--teal-strong); color: #fff; font: 700 14px/32px var(--font); text-align: center; font-variant-numeric: tabular-nums; }
.title { flex: 1; margin: 0; font: 700 20px/26px var(--font); letter-spacing: .03em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; outline: none; }
.icon { flex: none; width: 40px; height: 40px; padding: 0; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); display: grid; place-items: center; cursor: pointer; transition: transform 150ms var(--lift), box-shadow 150ms var(--lift), border-color 150ms; }
.icon:hover:not(:disabled) { transform: translateY(-2px); box-shadow: var(--e1); border-color: #C3CFDB; }
.icon:disabled { opacity: .38; cursor: default; }
.icon svg { width: 20px; height: 20px; }
.rail { display: flex; margin: 0 4px 0 8px; padding: 0; list-style: none; }
.rail button { width: 44px; height: 44px; padding: 0; border: 0; background: none; cursor: pointer; display: grid; place-items: center; border-radius: 10px; }
.rail button::after { content: ''; width: 36px; height: 8px; border-radius: 9999px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); transition: background 280ms; }
.rail button.done::after { background: var(--mint); box-shadow: none; }
.rail button.now::after { background: var(--teal); box-shadow: none; }
.rail button:disabled { cursor: default; }

.view { position: absolute; left: 24px; top: 84px; width: 912px; height: 492px; border-radius: 12px; overflow: hidden; background: var(--subtle); isolation: isolate; }
/* a split step's panel and the 3D canvas are clipped by the view's edge apiece: scaled, the edge's pixels show a trace of
   the photo through the panel. A frame in the panel's colour over that edge, outside the view's clip, hides it. */
.seam { position: absolute; z-index: 5; left: 22.5px; top: 82.5px; width: 366.5px; height: 495px; border: 3px solid var(--surface); border-right: 0; border-radius: 13.5px 0 0 13.5px; pointer-events: none; }
.seam[hidden] { display: none; }
.view canvas.gl { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; }
.view canvas.fade { position: absolute; left: 0; top: 0; width: 100%; height: 100%; pointer-events: none; opacity: 0; z-index: 1; }
.view canvas.fade.on { opacity: 1; }
.view canvas.fade.out { opacity: 0; transition: opacity 380ms ease; }
.nogl { position: absolute; inset: 0; z-index: 9; display: grid; place-items: center; padding: 48px; text-align: center; background: var(--subtle); font: 400 15px/23px var(--font); color: var(--ink2); }
.nogl strong { display: block; margin-bottom: 6px; font: 600 16px/22px var(--font); color: var(--ink); }

.pins { position: absolute; inset: 0; z-index: 4; pointer-events: none; }
.pins svg { position: absolute; left: 0; top: 0; width: 912px; height: 492px; overflow: visible; }
.pins line { stroke: var(--teal); stroke-width: 1.5; }
.taskrow .mini { margin-right: -2px; }
.view.tappable canvas.gl { cursor: pointer; }
.pin-dot { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px var(--teal), 0 2px 6px rgba(30, 41, 59, .25); }
.pin-label { position: absolute; pointer-events: auto; display: inline-flex; align-items: center; gap: 8px; min-height: 32px; padding: 6px 12px 6px 8px; border-radius: 9999px; border: 1px solid var(--border); background: rgba(255, 255, 255, .88); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); box-shadow: var(--e1); font: 600 13px/16px var(--font); letter-spacing: .01em; color: var(--ink); cursor: pointer; white-space: nowrap; transition: transform 150ms var(--lift), box-shadow 150ms var(--lift); }
.pin-label::before { content: ''; position: absolute; inset: -6px; }
.pin-label:hover { transform: translateY(-2px); box-shadow: var(--e2); }
.pin-label .i { width: 20px; height: 20px; border-radius: 50%; background: var(--teal-soft); color: var(--ink); display: grid; place-items: center; font: 700 12px/1 var(--font); }
.tip { position: absolute; z-index: 6; width: 264px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; box-shadow: var(--e2); padding: 12px 14px; font: 400 14px/20px var(--font); color: var(--ink); }
.tip[hidden] { display: none; }

.card { position: absolute; z-index: 3; left: 20px; top: 20px; width: 316px; background: var(--surface); border: 1px solid var(--border); border-left: 3px solid var(--blue); border-radius: 12px; box-shadow: var(--e1); padding: 14px 16px 15px; }
.card h3 { margin: 0 0 6px; font: 600 16px/22px var(--font); }
.card p { margin: 0; font: 400 15px/23px var(--font); color: var(--ink2); }
.card strong { font-weight: 600; color: var(--ink); }
.panel { position: absolute; z-index: 3; left: -1px; top: -1px; bottom: -1px; width: 366px; background: var(--surface); border-right: 1px solid var(--border); padding: 24px 24px 92px; display: flex; flex-direction: column; gap: 14px; }
.panel .card { position: static; width: auto; box-shadow: none; background: var(--subtle); border: 0; border-left: 3px solid var(--blue); }
.kicker { margin: 4px 0 -6px; font: 500 12px/16px var(--font); letter-spacing: .02em; text-transform: uppercase; color: var(--ink2); }
.prompt { margin: 0; display: flex; gap: 10px; align-items: flex-start; font: 600 15px/23px var(--font); color: var(--ink); }
.prompt .tick { flex: none; width: 22px; height: 22px; margin-top: 1px; border-radius: 50%; display: grid; place-items: center; background: var(--teal-soft); color: var(--teal); }
.prompt .tick svg { width: 14px; height: 14px; }
.hint-toggle { align-self: flex-start; min-height: 32px; padding: 4px 0; border: 0; background: none; cursor: pointer; font: 600 13px/16px var(--font); color: var(--ink2); text-decoration: underline; text-underline-offset: 3px; }
.hint { margin: -6px 0 0; padding: 10px 12px; border-radius: 12px; background: var(--subtle); font: 400 14px/21px var(--font); color: var(--ink2); }
.hint[hidden] { display: none; }
.status { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border-radius: 12px; font: 600 14px/20px var(--font); color: var(--ink); }
.status[hidden] { display: none; }
.status .mark { flex: none; width: 22px; height: 22px; margin-top: -1px; border-radius: 50%; display: grid; place-items: center; color: #fff; }
.status .mark svg { width: 13px; height: 13px; }
.status.pass { background: var(--mint-soft); box-shadow: inset 0 0 0 1px var(--mint); }
.status.pass .mark { background: var(--mint); }
.status.retry { background: #FCEFEC; box-shadow: inset 0 0 0 1px var(--coral); animation: shake 180ms ease-in-out; }
.status.retry .mark { background: var(--coral); }
.checklist { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
.checklist li { display: flex; gap: 10px; align-items: center; font: 500 15px/22px var(--font); }
.checklist .mark { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; background: var(--mint); color: #fff; }
.checklist .mark svg { width: 13px; height: 13px; }
.checklist .mark.num { background: var(--teal-soft); color: var(--teal-strong); font: 700 12px/1 var(--font); }
.xp { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 12px; border-radius: 9999px; background: #FDF1E6; box-shadow: inset 0 0 0 1px var(--amber); font: 700 14px/18px var(--font); font-variant-numeric: tabular-nums; }
.xp svg { width: 16px; height: 16px; color: var(--amber); }

.dock { position: absolute; z-index: 3; bottom: 16px; display: flex; flex-direction: column; gap: 4px; padding: 10px 20px 10px; border-radius: 12px; border: 1px solid var(--border); background: rgba(255, 255, 255, .92); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); box-shadow: var(--e1); }
.lab .dock { left: 106px; width: 700px; }
.split .dock { left: 389px; width: 499px; }
.taskrow { order: -1; display: flex; align-items: center; gap: 12px; min-height: 44px; padding-bottom: 8px; margin-bottom: 2px; border-bottom: 1px solid var(--border); }
.taskrow .prompt { flex: 1; }
.taskrow:only-child { padding-bottom: 0; margin-bottom: 0; border-bottom: 0; }
.taskrow.pass .tick { background: var(--mint); color: #fff; }
.taskrow.retry .tick { background: var(--coral); color: #fff; }
.chip { flex: none; height: 26px; padding: 0 10px; border-radius: 9999px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); font: 600 13px/26px var(--font); font-variant-numeric: tabular-nums; color: var(--ink2); }
.chip[hidden] { display: none; }
.primary, .secondary { flex: none; height: 44px; padding: 0 18px; border-radius: 12px; font: 600 15px/1 var(--font); cursor: pointer; display: inline-flex; gap: 8px; align-items: center; justify-content: center; transition: transform 150ms var(--lift), box-shadow 150ms var(--lift), background 150ms; }
.primary { border: 0; background: var(--teal-strong); color: #fff; }
.primary svg { width: 18px; height: 18px; }
.primary:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 10px 22px color-mix(in srgb, var(--teal-strong) 30%, transparent); }
.primary:disabled { background: var(--subtle); color: #7B8794; box-shadow: inset 0 0 0 1px var(--border); cursor: default; }
.primary.ready { animation: ready 900ms var(--lift) 1; }
.secondary { border: 1px solid var(--border); background: var(--surface); color: var(--ink); }
.secondary:hover { transform: translateY(-2px); box-shadow: var(--e1); }
.split .continue { position: absolute; z-index: 4; left: 24px; bottom: 24px; width: 317px; }
.actions { position: absolute; z-index: 4; left: 24px; bottom: 24px; width: 317px; display: grid; gap: 8px; }
.actions-row { display: flex; align-items: center; gap: 10px; }
.actions-row .secondary { flex: 1; }
.panel.end { padding-bottom: 132px; gap: 12px; }
.panel.end .card { padding: 2px 0 0; background: none; border-left: 0; }
.panel.end .card h3 { margin: 0; font: 700 18px/24px var(--font); }
.panel.end .checklist { gap: 8px; }
.panel.end .checklist li { align-items: flex-start; font: 500 14px/20px var(--font); }
.lab .card.right { left: auto; right: 20px; }
.actions .again { justify-self: center; min-height: 28px; padding: 2px 6px; border: 0; background: none; cursor: pointer; font: 600 13px/16px var(--font); color: var(--ink2); text-decoration: underline; text-underline-offset: 3px; }
.view.grabbing canvas.gl { cursor: grabbing; }
.view.grabbable canvas.gl { cursor: grab; }

.scale { display: grid; grid-template-columns: 30px 1fr 30px; column-gap: 14px; align-items: center; }
.ends { grid-column: 2; display: flex; justify-content: space-between; align-items: center; height: 22px; font: 500 12px/16px var(--font); letter-spacing: .02em; text-transform: uppercase; color: var(--ink2); }
.readout { display: inline-flex; align-items: center; gap: 6px; text-transform: none; letter-spacing: 0; font: 700 14px/18px var(--font); font-variant-numeric: tabular-nums; color: var(--ink); }
.readout .light { font: 500 12px/16px var(--font); color: var(--ink2); letter-spacing: .02em; }
.readout svg { width: 18px; height: 18px; }
.iris { width: 30px; height: 30px; display: block; }
.track { position: relative; height: 44px; }
.groove { position: absolute; left: 0; right: 0; top: 19px; height: 6px; border-radius: 9999px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); }
.fill { position: absolute; left: 0; top: 19px; height: 6px; border-radius: 9999px; background: var(--teal); transition: width 180ms var(--spring); }
.stop { position: absolute; top: 22px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1.5px #B6C2CF; transform: translate(-50%, -50%); transition: box-shadow 180ms; }
.stop.lit { box-shadow: 0 0 0 1.5px var(--teal); }
.thumb { position: absolute; top: 22px; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px var(--teal), 0 2px 6px rgba(30, 41, 59, .18); transition: left 180ms var(--spring), transform 150ms var(--lift), box-shadow 150ms; pointer-events: none; }
.scale.focus .thumb, .scale.hover .thumb { box-shadow: 0 0 0 2px var(--teal), 0 0 0 6px rgba(59, 154, 169, .25), 0 2px 6px rgba(30, 41, 59, .18); }
.scale.drag .thumb { transform: scale(1.12); }
.flag { position: absolute; left: 50%; bottom: 30px; transform: translateX(-50%); padding: 5px 8px; border-radius: 8px; background: var(--ink); color: #fff; font: 700 13px/16px var(--font); font-variant-numeric: tabular-nums; white-space: nowrap; opacity: 0; transition: opacity 150ms; }
.scale.drag .flag { opacity: 1; }
.split .ends > span:not(.readout) { visibility: hidden; }
.split .ends { justify-content: center; }
.track input { position: absolute; left: -11px; top: 0; width: calc(100% + 22px); height: 44px; margin: 0; opacity: 0; cursor: pointer; -webkit-appearance: none; appearance: none; background: transparent; }
.track input::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 44px; }
.track input::-moz-range-thumb { width: 22px; height: 44px; border: 0; }
.pills { grid-column: 2; position: relative; height: 26px; }
.pill { position: absolute; top: 0; transform: translateX(-50%); height: 24px; min-width: 40px; padding: 0 6px; border-radius: 9999px; border: 1px solid; font: 700 12.5px/22px var(--font); font-variant-numeric: tabular-nums; color: var(--ink); cursor: pointer; white-space: nowrap; transition: transform 150ms var(--lift); }
.pill:hover { transform: translate(-50%, -2px); }
.pill.wide { background: #EEF1F7; border-color: #B8C6DB; }
.pill.mid { background: #EAF5F0; border-color: #A9D5C3; }
.pill.f11 { background: #FDF1E6; border-color: #F3C79F; }
.pill.f16 { background: #FCEDE7; border-color: #F0B39C; }
.pill.f22 { background: #FCEBE9; border-color: #EFAAA2; }
.pill.sel { background: var(--teal-soft); border: 2px solid var(--teal); line-height: 20px; }

.in-r { animation: in-r 280ms ease-in-out both; } .in-l { animation: in-l 280ms ease-in-out both; }
.out-l { animation: out-l 280ms ease-in-out both; pointer-events: none; } .out-r { animation: out-r 280ms ease-in-out both; pointer-events: none; }
@keyframes in-r { from { opacity: 0; translate: 28px 0; } } @keyframes in-l { from { opacity: 0; translate: -28px 0; } }
@keyframes out-l { to { opacity: 0; translate: -28px 0; } } @keyframes out-r { to { opacity: 0; translate: 28px 0; } }
@keyframes shake { 25% { translate: -4px 0; } 75% { translate: 4px 0; } }
@keyframes ready { 30% { box-shadow: 0 0 0 6px rgba(59, 154, 169, .25); } }
@media (prefers-reduced-motion: reduce) {
  .in-r, .in-l { animation: fade-in 200ms both; } .out-l, .out-r { animation: fade-out 200ms both; }
  .status.retry { animation: none; } .thumb, .fill { transition: none; }
}
:host([reduced-motion]) .in-r, :host([reduced-motion]) .in-l { animation: fade-in 200ms both; }
:host([reduced-motion]) .out-l, :host([reduced-motion]) .out-r { animation: fade-out 200ms both; }
:host([reduced-motion]) .status.retry { animation: none; }
:host([reduced-motion]) .thumb, :host([reduced-motion]) .fill { transition: none; }
@keyframes fade-in { from { opacity: 0; } } @keyframes fade-out { to { opacity: 0; } }
${TOOLS_CSS}
${TALK_CSS}
${EXPLORE_CSS}
${CHROME_CSS}
${GAMES_CSS}
${ED_CSS}
${CAMERA_CSS}
${ATLAS_CSS}
${ATLAS_MORE_CSS}
${DRAFTING_CSS}`;

const SVG = {
  back: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10H4M9 5l-5 5 5 5"/></svg>',
  next: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12M11 5l5 5-5 5"/></svg>',
  sound: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3.5v-11L6 8H3z"/><path d="M13 7.5a3.5 3.5 0 0 1 0 5M15.2 5.3a6.6 6.6 0 0 1 0 9.4"/></svg>',
  muted: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3.5v-11L6 8H3z"/><path d="M13.5 8l4 4M17.5 8l-4 4"/></svg>',
  check: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>',
  task: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="7" cy="7" r="2.2" fill="currentColor" stroke="none"/></svg>',
  undo: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 4.5l5 5M9.5 4.5l-5 5"/></svg>',
  star: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.5l1.9 4.1 4.5.5-3.4 3 1 4.4L8 11.3 4 13.5l1-4.4-3.4-3 4.5-.5z"/></svg>',
};

/** An iris as a small drawing: slate blades round an opening `open` (0 a pinhole … 1 wide) that shrinks as the f-number rises. */
export function irisSvg(open: number): string {
  const R = 11, r = 1.3 + 8.4 * Math.max(0, Math.min(1, open)), c = 12, pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) { const a = (i * 60 + 15) * Math.PI / 180; pts.push([c + r * Math.cos(a), c + r * Math.sin(a)]); }
  const seams = pts.map((p, i) => {
    const q = pts[(i + 1) % 6], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const ox = q[0] - c, oy = q[1] - c, b = ox * ux + oy * uy, t = -b + Math.sqrt(Math.max(0, b * b - (ox * ox + oy * oy - R * R)));
    return `M${p[0].toFixed(2)} ${p[1].toFixed(2)}L${(q[0] + ux * t).toFixed(2)} ${(q[1] + uy * t).toFixed(2)}`;
  }).join('');
  return `<svg viewBox="0 0 24 24" class="iris" aria-hidden="true"><circle cx="12" cy="12" r="${R}" fill="#454F5B"/><path d="${seams}" stroke="#7D8895" stroke-width=".9" fill="none"/><polygon points="${pts.map(p => p.map(v => v.toFixed(2)).join(',')).join(' ')}" fill="#F3FFFD"/><circle cx="12" cy="12" r="${R}" fill="none" stroke="#2B323B" stroke-width="1.2"/></svg>`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
/** Card copy: plain text, **key terms** in bold. */
const rich = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string | boolean | undefined> = {}, html?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
  if (html !== undefined) e.innerHTML = html;
  return e;
}
/** How much of f/1.4's light a stop lets in, as a fraction (each full stop halves it). */
const lightOf = (i: number) => i === 0 ? 'all the light' : `1/${2 ** i} of the light`;
const zoneOf = (stop: string) => ({ 'f/1.4': 'wide', 'f/2': 'wide', 'f/2.8': 'wide', 'f/4': 'mid', 'f/5.6': 'mid', 'f/8': 'mid', 'f/11': 'f11', 'f/16': 'f16', 'f/22': 'f22' } as Record<string, string>)[stop] ?? 'mid';
/** The opening's diameter as a fraction of f/1.4's, for drawings (1.4 / N). */
const openOf = (i: number, n: number) => Math.pow(2, -i / 2 * (8 / Math.max(1, n - 1)));

export interface UIHandlers extends ToolHandlers, TalkHandlers, GameHandlers, EdHandlers, Omit<CameraHandlers, 'knob' | 'redraw' | 'pin' | 'reticles' | 'reticleAt' | 'retick'> {
  /** The atlas chrome's handlers (atlas.ts). */
  atlas?: AtlasHandlers;
  next(): void; back(): void; go(index: number): void; mute(): void; reset(): void; cta(id: string): void;
  /** The task's word said again (a find step's). */
  replay(): void;
  knob(name: string, index: number): void; drag(name: string, on: boolean): void; enter(): void;
  pin(id: string): void; click(x: number, y: number): void; wheel(x: number, y: number, dy: number): boolean;
  press(): void; hint(): void;
  /** A step opened by its id (a hidden one too), from the last step's second button. */
  open(id: string): void;
  /** A press on the picture: true when it took hold of something to turn (a ring); then its moves, then its end. */
  grab(x: number, y: number): boolean; grabMove(x: number, y: number): void; grabEnd(): void;
  /** What is under the pointer: something to turn (a ring), to tap (a thing to find or move), or nothing (for the cursor). */
  grabbable(x: number, y: number): 'grab' | 'tap' | null;
}

type ScaleView = ControlView;

export class UI {
  readonly host: ShadowRoot;
  readonly stage: HTMLDivElement;
  readonly view: HTMLDivElement;
  readonly canvas: HTMLCanvasElement;
  private readonly fade: HTMLCanvasElement;
  private readonly pins: HTMLDivElement;
  private readonly pinSvg: SVGSVGElement;
  private readonly tip: HTMLDivElement;
  private readonly live: HTMLDivElement;
  private readonly badge: HTMLDivElement;
  private readonly title: HTMLHeadingElement;
  private readonly backBtn: HTMLButtonElement;
  private readonly nextBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;
  private readonly rail: HTMLOListElement;
  private readonly seam: HTMLDivElement;
  private layer: HTMLElement[] = [];
  private scales = new Map<string, ScaleView>();
  private statusEl: HTMLElement | null = null;
  private taskRow: HTMLElement | null = null;
  private continueBtn: HTMLButtonElement | null = null;
  private pinEls = new Map<string, { dot: HTMLElement; label: HTMLButtonElement; line: SVGLineElement; offset: [number, number]; centre?: boolean }>();
  private announceTimer = 0;
  /** The step's tools (tools.ts) and language tools (talk.ts), and the step shown, its reading panel and the knobs' stops as last shown. */
  tools: StepTools | null = null;
  /** The step's games (games.ts), and the header's chips: the story clock, points, the run of right answers, the ticket. */
  games: StepGames | null = null;
  hud!: Hud;
  talk: StepTalk | null = null;
  /** The lesson's spoken lines, once loaded. */
  voice: Voice | null = null;
  private current: Step | null = null;
  private panelEl: HTMLElement | null = null;
  private cardShown = false;
  private knobsNow: Record<string, number> = {};
  /** The steps in the rail, by their place in the lesson (hidden ones are not; nor a step's second half, Step.sub, which shares its place). */
  private railSteps: number[] = [];
  /** The steps walked through with Back and Next: every one not hidden. */
  private navSteps: number[] = [];
  /** The rail's step a step belongs to: itself, or the one it is the second half of. */
  private railOf(index: number) { let i = index; while (i > 0 && this.lesson.steps[i].sub) i--; return i; }
  private grabbing = false;
  private suppressClick = false;
  scale = 1;
  /** An explore lesson (Lesson.mode): no rail, a way home, counters, a journey's panel. */
  readonly explore: boolean;
  readonly counters: Counters | null = null;
  /** An editorial lesson (Lesson.chrome "editorial", editorial.ts): its bar, its boarding pass, the step shown. */
  readonly editorial: boolean;
  private bar: TopBar | null = null;
  private pass: Pass | null = null;
  ed: EdStep | null = null;
  /** A camera lesson (Lesson.chrome "camera", camera.ts): its dark chrome's own things. */
  camera: CameraChrome | null = null;
  /** An atlas lesson (Lesson.chrome "atlas", atlas.ts): its drawer, hotspots, callouts, stories, tour and quote form. */
  atlas: Atlas | null = null;

  constructor(host: HTMLElement, private readonly lesson: Lesson, private readonly on: UIHandlers) {
    this.host = host.attachShadow({ mode: 'open' });
    const style = h('style'); style.textContent = CSS; this.host.append(style);
    this.explore = lesson.mode === 'explore';
    this.stage = h('div', { class: `stage${this.explore ? ' explore' : ''}`, part: 'stage' });
    // the lesson's own design system over the default tokens
    for (const [k, v] of Object.entries(lesson.theme ?? {})) if (/^[a-z0-9-]+$/.test(k)) this.stage.style.setProperty(`--${k}`, v);
    // an immersive lesson: the picture fills the card and everything floats on it (chrome.ts). The picture's place on
    // the card is this lesson's (STAGE.view is shared: one player on a page at a time, each setting it as it is built)
    // The card's size is the lesson's (Lesson.viewport, size.ts), else its chrome's own: an editorial lesson's is 16:9.
    const [W, H] = cardSize(lesson), g = geoOf(lesson);
    Object.assign(STAGE, { w: W, h: H }); Object.assign(STAGE.view, { x: g.x, y: g.y, w: g.w, h: g.h });
    { if (lesson.chrome === 'immersive') this.stage.classList.add('immersive'); if (lesson.chrome === 'atlas') this.stage.classList.add('atlas'); if (lesson.skin === 'drafting') this.stage.classList.add('drafting'); }
    this.editorial = lesson.chrome === 'editorial';
    host.style.aspectRatio = `${W} / ${H}`;
    Object.assign(this.stage.style, { width: `${W}px`, height: `${H}px` });
    if (this.editorial) this.stage.classList.add('editorial');
    const head = h('div', { class: 'head' });
    this.badge = h('div', { class: 'badge', 'aria-hidden': 'true' });
    this.title = h('h2', { class: 'title', tabindex: '-1' });
    this.backBtn = this.explore ? h('button', { class: 'icon home', type: 'button', 'aria-label': 'Back to the map', title: 'Back to the map' }, HOME_SVG) : h('button', { class: 'icon', type: 'button', 'aria-label': 'Previous step' }, SVG.back);
    this.nextBtn = h('button', { class: 'icon', type: 'button', 'aria-label': this.explore ? 'Next stop' : 'Next step', ...(this.explore && { title: 'Next stop' }) }, SVG.next);
    this.rail = h('ol', { class: 'rail', 'aria-label': 'Steps' });
    lesson.steps.forEach((s, i) => {
      if (s.hidden) return;
      this.navSteps.push(i);
      if (s.sub && this.railSteps.length) return;
      this.railSteps.push(i);
      const li = h('li'), b = h('button', { type: 'button', 'aria-label': `Step ${this.railSteps.length}: ${s.title}` });
      b.onclick = () => on.go(i); li.append(b); this.rail.append(li);
    });
    this.muteBtn = h('button', { class: 'icon', type: 'button' });
    this.backBtn.onclick = () => on.back(); this.nextBtn.onclick = () => on.next(); this.muteBtn.onclick = () => on.mute();
    head.append(this.badge, this.title, this.backBtn, this.nextBtn, this.rail, this.muteBtn);
    // the atlas chrome's top bar: the wordmark (its first word bold), the tabs, the buttons
    if (lesson.chrome === 'atlas') {
      const [w0, ...wr] = (lesson.brand ?? lesson.title).split(' ');
      const mark = h('p', { class: 'wordmark' }, `${esc(w0)}${wr.length ? ` <span>${esc(wr.join(' '))}</span>` : ''}`);
      const nav = h('nav', { class: 'nav', 'aria-label': 'Sections' });
      for (const t of lesson.nav ?? []) {
        // (a label that starts with a number, "02 Build", shows it apart: the drafting skin's sheet index)
        const i = t.go ? lesson.steps.findIndex(s => s.id === t.go) : -1, nm = /^(\d\d)\s+(.*)$/.exec(t.label), b = h('button', { type: 'button', ...(i < 0 && { disabled: true }), ...(nm && { 'aria-label': `Sheet ${nm[1]}: ${nm[2]}` }) }, nm ? `<b>${esc(nm[1])}</b><span>${esc(nm[2])}</span>` : esc(t.label));
        if (i >= 0) b.onclick = () => on.go(i);
        b.dataset.go = t.go ?? ''; b.dataset.match = t.match ?? ''; nav.append(b); this.navBtns.push(b);
      }
      const acts = h('div', { class: 'top-actions' });
      for (const a of lesson.actions ?? []) { const b = h('button', { type: 'button', class: a.tone ?? 'outline' }, esc(a.label)); b.onclick = () => on.cta(a.id); acts.append(b); }
      head.prepend(mark); head.append(...(lesson.skin === 'drafting' ? [] : [nav]), acts);
      // the drafting skin's route: every way to go in one bar at the sheet's top left (back, the chapters, next, and the
      // chapter's parts under them); the title block in the corner keeps only the modes
      if (lesson.skin === 'drafting') {
        const route = this.route = h('div', { class: 'route' });
        this.routeBack = h('button', { type: 'button', class: 'rback' }, '<span aria-hidden="true">←</span>');
        this.routeNext = h('button', { type: 'button', class: 'rnext' }, '<em>Next</em><b></b><span aria-hidden="true">→</span>');
        this.routeParts = h('div', { class: 'parts', role: 'group', 'aria-label': 'Parts of this chapter' });
        this.routeBack.onclick = () => { const t = this.routeAt.back; if (t) on.open(t); };
        this.routeNext.onclick = () => { const t = this.routeAt.next; if (t) on.open(t.id); };
        nav.setAttribute('aria-label', 'Chapters');
        route.append(this.routeBack, nav, this.routeNext, this.routeParts);
      }
      if (lesson.drafting?.tagline) mark.after(h('p', { class: 'tagline' }, esc(lesson.drafting.tagline)));
      // the drafting title block's foot: the drawing's stamp (a knob of two stops: the blueprint) and the sound switch
      if (lesson.skin === 'drafting' && (lesson.drafting?.stamp || lesson.drafting?.sound || lesson.drafting?.units)) {
        const foot = h('div', { class: 'tb-foot' }), st = lesson.drafting.stamp;
        if (st && lesson.knobs[st.knob]) {
          const b = this.stampBtn = h('button', { type: 'button', class: 'tb-stamp', 'aria-pressed': 'false', title: 'Blueprint' }, esc(st.text));
          b.onclick = () => { const k = this.knobsNow[st.knob] ?? 0; on.knob(st.knob, k > 0 ? 0 : lesson.knobs[st.knob].stops.length - 1); };
          foot.append(b);
        } else foot.append(h('span'));
        // the units switch stands where the sound's did: both systems named, the one in use marked
        const uk = lesson.drafting.units;
        if (uk && lesson.knobs[uk]) {
          const seg = h('div', { class: 'tb-units', role: 'radiogroup', 'aria-label': lesson.knobs[uk].label });
          lesson.knobs[uk].stops.forEach((s, i) => { const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(i === 0) }, esc(s)); b.onclick = () => on.knob(uk, i); seg.append(b); this.unitBtns.push(b); });
          foot.append(seg);
        } else if (lesson.drafting.sound) { const b = this.soundBtn = h('button', { type: 'button', class: 'tb-sound', 'aria-pressed': 'false' }); b.onclick = () => on.mute(); foot.append(b); }
        head.append(foot);
      }
    }
    this.hud = new Hud(lesson); head.insertBefore(this.hud.root, this.muteBtn);
    if (this.editorial) { this.bar = new TopBar(lesson, this.railSteps, { go: i => on.go(i), mute: () => on.mute() }); this.hud = this.bar as unknown as Hud; this.pass = new Pass(lesson); }
    this.view = h('div', { class: 'view' });
    this.canvas = h('canvas', { class: 'gl', 'aria-hidden': 'true' });
    this.fade = h('canvas', { class: 'fade', 'aria-hidden': 'true' });
    this.pins = h('div', { class: 'pins' });
    this.pinSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.pins.append(this.pinSvg);
    // the picture's place on the card, whatever the chrome's stylesheet says for its own size
    Object.assign(this.view.style, { left: `${g.x}px`, top: `${g.y}px`, width: `${g.w}px`, height: `${g.h}px` });
    Object.assign(this.pinSvg.style, { width: `${g.w}px`, height: `${g.h}px` });
    this.tip = h('div', { class: 'tip', role: 'status', hidden: true });
    this.view.append(this.canvas, this.fade, this.pins, this.tip);
    if (lesson.counters?.length) { this.counters = new Counters(lesson); this.counters.root.hidden = true; this.view.append(this.counters.root); }
    this.live = h('div', { class: 'sr', 'aria-live': 'polite' });
    this.seam = h('div', { class: 'seam', 'aria-hidden': 'true', hidden: true });
    // (the seam hides the picture's edge behind a split step's panel: as tall as the picture on a card with a header)
    if (!['immersive', 'atlas', 'editorial'].includes(lesson.chrome ?? 'card')) this.seam.style.height = `${g.h + 3}px`;
    this.stage.append(head, this.view, this.seam, this.live);
    if (this.route) this.stage.append(this.route);
    if (this.bar && this.pass) { this.stage.append(this.bar.root); this.view.append(this.pass.root); }
    this.host.append(this.stage);
    if (lesson.chrome === 'camera') {
      this.stage.classList.add('camera');
      this.camera = new CameraChrome(this.stage, this.view, lesson, { ...on, knob: (n, i) => on.knob(n, i), redraw: () => on.redraw(), pin: id => on.pin(id), reticles: () => this.tools?.reticleStates() ?? [], reticleAt: r => this.tools?.reticleAt(r) ?? null, retick: () => this.tools?.knobsChanged(this.knobsNow) });
      this.camera.onCapture = () => on.capture();
    }
    if (lesson.chrome === 'atlas' && on.atlas) { this.atlas = new Atlas(this.stage, this.view, lesson, on.atlas, new URL(lesson.root, location.href)); this.view.insertBefore(this.atlas.layer, this.pins); }
    // presses and keys anywhere unlock the sound; on the picture, a press may hit a hotspot and a wheel turn a knob
    this.stage.addEventListener('pointerdown', () => on.press(), { capture: true });
    this.stage.addEventListener('keydown', e => { on.press(); if (e.key === 'Escape') { this.hideTip(); if (this.atlas && !this.atlas.escape() && this.explore) on.back(); } }, { capture: true });
    // a press that takes hold of something to turn (a ring) drags it; a press that never moved is still a click
    this.canvas.addEventListener('pointerdown', e => {
      const [x0, y0] = this.local(e);
      if (!on.grab(x0, y0)) return;
      e.preventDefault();
      this.canvas.setPointerCapture(e.pointerId); this.grabbing = true; this.view.classList.add('grabbing');
      let moved = 0;
      const move = (ev: PointerEvent) => { const [x, y] = this.local(ev); moved = Math.max(moved, Math.hypot(x - x0, y - y0)); on.grabMove(x, y); };
      const up = () => {
        this.grabbing = false; this.view.classList.remove('grabbing');
        this.canvas.removeEventListener('pointermove', move); this.canvas.removeEventListener('pointerup', up); this.canvas.removeEventListener('pointercancel', up);
        this.suppressClick = moved > 4;
        on.grabEnd();
      };
      this.canvas.addEventListener('pointermove', move);
      this.canvas.addEventListener('pointerup', up); this.canvas.addEventListener('pointercancel', up);
    });
    this.canvas.addEventListener('pointermove', e => { if (this.grabbing || e.buttons) return; const [x, y] = this.local(e), k = on.grabbable(x, y); this.view.classList.toggle('grabbable', k === 'grab'); this.view.classList.toggle('tappable', k === 'tap'); });
    this.canvas.addEventListener('pointerleave', () => { this.view.classList.remove('grabbable', 'tappable'); on.grabbable(-1, -1); });
    this.canvas.addEventListener('click', e => { if (this.suppressClick) { this.suppressClick = false; return; } const [x, y] = this.local(e); on.click(x, y); });
    this.canvas.addEventListener('wheel', e => { const [x, y] = this.local(e); if (on.wheel(x, y, e.deltaY)) e.preventDefault(); }, { passive: false });
  }

  /** The next and the previous step the rail shows after and before `index` (-1: none). */
  nextShown(index: number) { return this.navSteps.find(i => i > index) ?? -1; }
  prevShown(index: number) { for (let k = this.navSteps.length - 1; k >= 0; k--) if (this.navSteps[k] < index) return this.navSteps[k]; return -1; }

  /** A pointer's place on the canvas in frame px (the view's own 912 × 492). */
  private local(e: MouseEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * STAGE.view.w, (e.clientY - r.top) / r.height * STAGE.view.h];
  }

  setScale(s: number) { this.scale = s; this.stage.style.transform = `scale(${s})`; }
  /** The card's new size (a card that takes its page's shape, Lesson.fill): the picture fills it; narrow, the phone layout. */
  resize(W: number, H: number, narrow: boolean) {
    Object.assign(STAGE, { w: W, h: H }); Object.assign(STAGE.view, { x: 0, y: 0, w: W, h: H });
    Object.assign(this.stage.style, { width: `${W}px`, height: `${H}px` });
    Object.assign(this.view.style, { left: '0px', top: '0px', width: `${W}px`, height: `${H}px` });
    Object.assign(this.pinSvg.style, { width: `${W}px`, height: `${H}px` });
    // (the host keeps the lesson's own shape for a place that gives it only a width, as the studio's Lesson tab and the
    // review page do; a page that gives it a height as well, the exported window, shapes it, and the ratio gives way. Cleared,
    // the :host rule's 960 × 600 took over and the card came out taller than the place made for it)
    // (not 'fill': that is a slider's bar, whose rule put the whole card 19 px down)
    this.stage.classList.add('fills'); this.stage.classList.toggle('narrow', narrow);
  }

  setMuted(m: boolean) { if (this.soundBtn) { this.soundBtn.innerHTML = `Sound: <b>${m ? 'Off' : 'On'}</b>`; this.soundBtn.setAttribute('aria-pressed', String(!m)); this.soundBtn.setAttribute('aria-label', m ? 'Sound is off: turn it on' : 'Sound is on: turn it off'); } this.bar?.setMuted(m); this.muteBtn.innerHTML = m ? SVG.muted : SVG.sound; this.muteBtn.setAttribute('aria-label', m ? 'Turn sound on' : 'Mute sound'); this.muteBtn.setAttribute('aria-pressed', String(m)); }

  /** The header and rail for where the learner is. */
  nav(index: number, state: State, reach: number) {
    if (this.bar) { this.bar.nav(index, state, reach); return; }
    if (this.explore) {
      const step = this.lesson.steps[index], home = this.lesson.home ?? this.lesson.steps[0].id, tr = step.track ? this.lesson.tracks?.[step.track] : undefined;
      this.title.textContent = step.title;
      this.backBtn.hidden = step.id === home;
      const at = tr ? tr.stops.findIndex(x => x.step === step.id) : -1;
      this.nextBtn.hidden = !tr; this.nextBtn.disabled = !tr || at < 0 || at >= tr.stops.length - 1;
      return;
    }
    const step = this.lesson.steps[index], mine = this.railOf(index), shown = this.railSteps.indexOf(mine), next = this.nextShown(index);
    this.badge.textContent = shown >= 0 ? String(shown + 1).padStart(2, '0') : '✦';
    this.title.textContent = step.title;
    this.backBtn.disabled = this.prevShown(index) < 0;
    this.nextBtn.disabled = next < 0 || next > reach;
    [...this.rail.querySelectorAll('button')].forEach((b, k) => {
      const i = this.railSteps[k], s = this.lesson.steps[i];
      // a step of two halves is done once both are; on its first half its place in the rail is half lit
      const halves = [s]; for (let j = i + 1; j < this.lesson.steps.length && this.lesson.steps[j].sub; j++) halves.push(this.lesson.steps[j]);
      const done = halves.every(x => state.passed.includes(x.id) || (!x.goal && this.lesson.steps.indexOf(x) < index));
      b.className = i === mine ? `now${halves.length > 1 && index === i ? ' half' : ''}` : done ? 'done' : '';
      b.disabled = i > reach;
      if (i === mine) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
  }

  /** A step's panels, sliding in (dir 1: from the right) as the last step's slide out. */
  private cardOf(step: Step) {
    const body = step.card!.body ? `<p>${rich(step.card!.body)}</p>` : '', facts = step.facts?.length ? factsHtml(step.facts) : '';
    return h('div', { class: `card${step.cardSide === 'right' ? ' right' : ''}` }, `<h3>${esc(step.card!.title)}</h3>${facts}${body}`);
  }

  /** The atlas chrome's tabs. */
  private readonly navBtns: HTMLButtonElement[] = [];
  /** The drafting skin's route bar: back, the chapter tabs, next, the chapter's parts; and where back and next go now. */
  private route: HTMLElement | null = null;
  private routeBack: HTMLButtonElement | null = null;
  private routeNext: HTMLButtonElement | null = null;
  private routeParts: HTMLElement | null = null;
  private routeAt: { back?: string; next?: { id: string } } = {};
  /** A part a switcher offers under the knobs now (Step.switcher's items[].when). */
  private partShown(it: { when?: { knob: string; stops: string[] } }, kn: Record<string, number>) {
    return !it.when || it.when.stops.includes(this.lesson.knobs[it.when.knob]?.stops[kn[it.when.knob] ?? 0] ?? '');
  }
  /**
   * The route in order: each chapter (Lesson.nav) opened out into the parts its own step's switcher lists, as the knobs
   * leave them; a chapter's first part goes by the chapter's name ("02 Build"), the others by their own ("03 Services").
   */
  private routeOrder(kn: Record<string, number>) {
    const out: { id: string; label: string }[] = [];
    for (const t of this.lesson.nav ?? []) {
      const s = this.lesson.steps.find(x => x.id === t.go); if (!s) continue;
      const parts = (s.switcher?.items ?? []).filter(it => this.partShown(it, kn));
      if (!parts.length) { out.push({ id: s.id, label: t.label }); continue; }
      parts.forEach((it, k) => { if (!out.some(o => o.id === it.go)) out.push({ id: it.go, label: k === 0 ? t.label : it.label }); });
    }
    return out;
  }
  /** The route bar for the step shown and the knobs now: the parts' row, where back and next go, next's words. */
  private fillRoute() {
    const step = this.current, route = this.route;
    if (!step || !route || !this.routeBack || !this.routeNext || !this.routeParts) return;
    const kn = this.knobsNow, order = this.routeOrder(kn), at = order.findIndex(o => o.id === step.id);
    route.hidden = !!step.opening;
    const parts = (step.switcher?.items ?? []).filter(it => this.partShown(it, kn));
    this.routeParts.replaceChildren(...parts.map(it => {
      const b = h('button', { type: 'button', 'aria-pressed': String(it.go === step.id) }, esc(it.label));
      b.onclick = () => { if (it.go !== step.id) this.on.open(it.go); };
      return b;
    }));
    this.routeParts.hidden = !parts.length;
    route.classList.toggle('with-parts', parts.length > 0);
    // back: the step before on the route (from the first, the cover)
    const cover = this.lesson.steps.find(s => s.opening), back = at > 0 ? order[at - 1] : at === 0 && cover ? { id: cover.id, label: 'The cover' } : null;
    this.routeAt = { back: back?.id };
    this.routeBack.disabled = !back;
    const bl = back ? `Back: ${back.label}` : 'Back';
    this.routeBack.title = bl; this.routeBack.setAttribute('aria-label', bl);
    // next: the step after; from the last (the whole sheet), round to the first again: always a place, never a form
    const last = at >= 0 && at === order.length - 1, next = at >= 0 ? order[last ? 0 : at + 1] : null;
    this.routeAt.next = next ? { id: next.id } : undefined;
    this.routeNext.disabled = !next;
    const kick = last ? 'Start again' : 'Next', nl = next?.label ?? '';
    this.routeNext.querySelector('em')!.textContent = kick;
    this.routeNext.querySelector('b')!.textContent = nl;
    this.routeNext.setAttribute('aria-label', nl ? `${kick}: ${nl}` : kick);
  }
  /** Back and next along the route from the keys (← →); false when the route bar has nowhere to go. */
  routeKey(dir: 1 | -1): boolean {
    if (!this.route || this.route.hidden) return false;
    const b = dir > 0 ? this.routeNext : this.routeBack;
    if (!b || b.disabled) return false;
    b.click(); return true;
  }
  /** The drafting title block's stamp (the blueprint's switch) and sound switch. */
  private stampBtn: HTMLButtonElement | null = null;
  private soundBtn: HTMLButtonElement | null = null;
  /** The title block's units switch, a button a stop. */
  private readonly unitBtns: HTMLButtonElement[] = [];
  private units(index: number) { this.unitBtns.forEach((b, i) => b.setAttribute('aria-checked', String(i === index))); }
  /** The sheet as a blueprint: Prussian blue, white linework (the stamp's knob at its far stop). */
  private blueprint(on: boolean) { this.stage.classList.toggle('blueprint', on); this.stampBtn?.setAttribute('aria-pressed', String(on)); }

  show(step: Step, index: number, dir: number, state: State, passed: boolean) {
    if (this.editorial) { this.showEd(step, index, state, passed); return; }
    // the top bar's tab of this step (or of the home step, for steps no tab opens) marked as the page
    if (this.navBtns.length) { const mine = this.navBtns.find(b => b.dataset.go === step.id || (!!b.dataset.match && step.id.startsWith(b.dataset.match))), here = mine ? mine.dataset.go! : (this.lesson.home ?? ''); this.navBtns.forEach(b => b.toggleAttribute('aria-current', b.dataset.go === here)); this.navBtns.forEach(b => { if (b.dataset.go === here) b.setAttribute('aria-current', 'page'); }); }
    const old = this.layer;
    old.forEach(e => { e.classList.add(dir >= 0 ? 'out-l' : 'out-r'); setTimeout(() => e.remove(), 300); });
    this.tools?.dispose(); this.talk?.dispose(); this.games?.dispose();
    this.view.classList.toggle('lab', step.layout === 'lab');
    this.view.classList.toggle('split', step.layout === 'split');
    this.seam.hidden = step.layout !== 'split';
    this.view.classList.remove('tappable');
    this.scales.forEach(c => c.dispose?.()); this.scales.clear(); this.statusEl = null; this.taskRow = null; this.continueBtn = null; this.panelEl = null;
    this.current = step; this.knobsNow = { ...state.knobs };
    this.fillRoute();
    { const st = this.lesson.drafting?.stamp; if (this.stampBtn && st) this.blueprint((state.knobs[st.knob] ?? 0) > 0); const nk = this.lesson.drafting?.night; if (nk) this.stage.classList.toggle('night', (state.knobs[nk] ?? 0) > 0); const uk = this.lesson.drafting?.units; if (uk) this.units(state.knobs[uk] ?? 0); }
    this.view.classList.toggle('explore', this.explore);
    if (this.counters) { this.counters.extra.replaceChildren(); this.counters.root.hidden = !step.counters; this.counters.set(state.knobs, true); }
    const tools = this.tools = new StepTools(this.view, this.lesson, step, this.on, state.knobs, passed);
    const talk = this.talk = new StepTalk(this.view, this.lesson, step, this.on, this.voice, state, passed, geoOf(this.lesson));
    const games = this.games = new StepGames(this.lesson, step, this.on, this.voice, passed, state, this.view);
    const add: HTMLElement[] = [], lab = step.layout === 'lab';
    // a card that explains what the task shows waits for it to be done
    this.cardShown = !!step.card && !(step.reveal === 'after' && !passed);
    const card = this.cardShown ? this.cardOf(step) : null;
    const answers = tools.answerCards(), next = this.nextShown(index);
    const controls = step.controls ?? [], widgets = [...tools.dockWidgets(), ...talk.dockWidgets(), ...(lab && answers ? [answers] : [])];
    const capture = !!step.goal && (step.goal.kind === 'equals' || step.goal.kind === 'range') && !!step.goal.capture;
    let dock: HTMLElement | null = null;
    // a lab step's task and its way on sit in a dock below the picture, controls or not
    // (an atlas step without its counters shows chips in a glass card at the top left, as a filter of what is shown)
    const chipcard = h('div', { class: 'chipcard' }), carded = (k: Knob) => !!this.atlas && k.style === 'chips' && !step.counters;
    const docked = controls.filter(n => !(this.explore && this.lesson.knobs[n]?.at === 'counters' && this.counters && step.counters) && !carded(this.lesson.knobs[n]));
    if (docked.length || widgets.length || capture || (lab && !this.explore && (!!step.goal || next >= 0)) || controls.some(n => carded(this.lesson.knobs[n]))) dock = h('div', { class: 'dock' });
    // (chips that go in the counters' card are made even when nothing goes in a dock)
    for (const name of controls) { const k = this.lesson.knobs[name], v = state.knobs[name] ?? 0, s = k.style === 'timeline' ? timelineOf(name, k, v, this.on) : k.style === 'chips' ? chipsOf(name, k, v, this.on) : this.scaleOf(name, k, v); this.scales.set(name, s); if (this.explore && k.at === 'counters' && this.counters && step.counters) this.counters.extra.append(s.root); else if (carded(k)) chipcard.append(s.root); else dock?.append(s.root); }
    dock?.append(...widgets);
    const status = (cls: string, text: string) => h('div', { class: `status ${cls}`, role: 'status' }, `<span class="mark">${cls === 'pass' ? SVG.check : SVG.undo}</span><span>${esc(text)}</span>`);
    if (lab && this.explore) {
      if (card && !step.track) add.push(card);
      if (this.atlas) { add.push(...this.atlas.panels(step, state.knobs)); if (chipcard.childElementCount) add.push(chipcard); }
      const journey = this.atlas ? null : journeyPanel(this.lesson, step, { open: id => this.on.open(id), next: () => this.on.next(), cta: id => this.on.cta(id), home: () => this.on.open(this.lesson.home ?? this.lesson.steps[0].id) });
      if (journey) add.push(journey);
      if (dock && dock.childElementCount) add.push(dock);
    } else if (lab) {
      if (card) add.push(card);
      if (dock) {
        const row = this.taskRow = h('div', { class: 'taskrow' });
        row.append(h('p', { class: 'prompt' }, `<span class="tick">${SVG.task}</span><span class="text">${esc(step.prompt ?? '')}</span>`));
        if (step.goal?.kind === 'find') { const b = h('button', { class: 'mini', type: 'button', 'aria-label': 'Hear the word again', title: 'Hear the word again' }, SVG.sound); b.onclick = () => this.on.replay(); row.append(b); }
        row.append(h('span', { class: 'chip', hidden: true }));
        if (capture) row.append(tools.captureButton());
        if (!step.end && next >= 0) row.append(this.continueBtn = this.continueOf());
        dock.append(row);
        add.push(dock);
      }
    } else {
      const panel = this.panelEl = h('div', { class: `panel${step.end ? ' end' : ''}` });
      const xp = step.xp ? h('span', { class: 'xp' }, `${SVG.star}<span>+${step.xp} XP</span>`) : null;
      if (step.celebrate) {
        const shown = this.railSteps.indexOf(this.railOf(index)), [head, progress] = tools.celebration(shown >= 0 ? shown + 1 : this.railSteps.length, this.railSteps.length);
        if (xp) { head.append(xp); this.countUp(xp.lastElementChild as HTMLElement, step.xp!); }
        panel.append(head, progress);
      }
      if (card) panel.append(card);
      if (step.checklist) {
        const ul = h('ul', { class: 'checklist' });
        // ticked at the end (what was learnt); numbered before it (what is to come)
        step.checklist.forEach((c, i) => ul.append(h('li', {}, `<span class="mark${step.end ? '' : ' num'}">${step.end ? SVG.check : i + 1}</span><span>${rich(c)}</span>`)));
        panel.append(ul);
      }
      if (xp && !step.celebrate) panel.append(xp);
      if (step.prompt) {
        panel.append(h('p', { class: 'kicker' }, step.goal?.kind === 'choice' ? 'Quick check' : 'Your task'));
        panel.append(h('p', { class: 'prompt' }, `<span class="tick">${SVG.task}</span><span class="text">${esc(step.prompt)}</span>`));
        // (a camera lesson's panel shows the task's count: "2 of 4 stops")
        if (this.camera) panel.append(h('span', { class: 'chip', hidden: true }));
      }
      panel.append(...talk.panelWidgets(), ...games.panelWidgets());
      const pack = tools.packList();
      if (pack) panel.append(pack);
      if (answers) panel.append(answers);
      if (step.hint) {
        const t = h('button', { class: 'hint-toggle', type: 'button', 'aria-expanded': 'false' }, 'Need a hint?');
        const p = h('p', { class: 'hint', hidden: true }, esc(step.hint));
        t.onclick = () => { const open = p.hidden; p.hidden = !open; t.setAttribute('aria-expanded', String(open)); if (open) this.on.hint(); };
        panel.append(t, p);
      }
      if (step.goal) { this.statusEl = status('info', ''); this.statusEl.hidden = true; panel.append(this.statusEl); }
      add.push(panel);
      if (dock) add.push(dock);
      if (step.end) {
        const actions = h('div', { class: 'actions' }), row = h('div', { class: 'actions-row' });
        if (step.cta) { const b = h('button', { class: 'primary', type: 'button' }, `<span>${esc(step.cta.label)}</span>${SVG.next}`); b.onclick = () => this.on.cta(step.cta!.id); actions.append(b); }
        if (step.secondary) { const b = h('button', { class: 'secondary', type: 'button' }, esc(step.secondary.label)); b.onclick = () => step.secondary!.go ? this.on.open(step.secondary!.go) : this.on.cta(step.secondary!.id ?? ''); row.append(b); }
        const again = h('button', { class: step.secondary ? 'again' : 'secondary', type: 'button' }, 'Start again'); again.onclick = () => this.on.reset(); row.append(again);
        actions.append(row);
        // an immersive panel is as tall as what it holds: its way on goes at its foot
        if (this.stage.classList.contains('immersive')) panel.append(actions); else add.push(actions);
      } else if (next >= 0) { this.continueBtn = this.continueOf(); this.continueBtn.classList.add('continue'); if (this.stage.classList.contains('immersive')) panel.append(this.continueBtn); else add.push(this.continueBtn); }
    }
    // a step with no task is open to go on from the start
    if (!step.goal && this.continueBtn) this.continueBtn.disabled = false;
    add.forEach(e => { e.classList.add(dir >= 0 ? 'in-r' : 'in-l'); e.addEventListener('animationend', () => e.classList.remove('in-r', 'in-l'), { once: true }); this.view.append(e); });
    this.layer = add;
    this.hideTip();
    this.setPins(step.pins ?? []);
    this.passed(passed ? step.passed ?? '' : null, false);
    // the pins and tip stay over the panels
    this.view.append(this.pins, this.tip);
    this.camera?.show(step, state, passed, add);
  }

  /** An editorial step: the last one's cards go, then this one's come in (editorial.ts). */
  private showEd(step: Step, index: number, state: State, passed: boolean) {
    const old = this.ed;
    old?.leave();
    this.hideTip();
    this.current = step; this.knobsNow = { ...state.knobs };
    this.view.classList.remove('tappable');
    const host = this.host.host as HTMLElement, on = this.on;
    this.ed = step.ed ? new EdStep({
      view: this.view, stage: this.stage, lesson: this.lesson, voice: this.voice, on, pass: this.pass!,
      pins: (ids, burst) => this.setPins(ids, burst),
      reduced: () => host.hasAttribute('reduced-motion') || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches),
    }, step, index, state, passed, old ? 150 : 40) : null;
    this.view.append(this.pins, this.tip);
  }
  /** What the learner has earned changed: the bar's seat, the pass, the step's own copy. */
  factsChanged(facts: Record<string, string> | undefined) { const f = facts ?? {}; this.bar?.setTicket(f); this.pass?.update(f); this.ed?.setFacts(f); }

  /** A number counted up from 0 in its element ("+100 XP"). */
  private countUp(el: HTMLElement, to: number) {
    const t0 = performance.now(), tick = (now: number) => { const k = Math.min(1, (now - t0) / 1100); el.textContent = `+${Math.round(to * (1 - Math.pow(1 - k, 3)))} XP`; if (k < 1) requestAnimationFrame(tick); };
    el.textContent = '+0 XP';
    requestAnimationFrame(tick);
  }

  /** A card that waited for the task, shown now that it is done. */
  private revealCard() {
    const step = this.current;
    if (!step?.card || this.cardShown) return;
    this.cardShown = true;
    const card = this.cardOf(step);
    card.classList.add('in-r'); card.addEventListener('animationend', () => card.classList.remove('in-r'), { once: true });
    if (step.layout === 'split' && this.panelEl) this.panelEl.prepend(card);
    else { this.view.append(card); this.layer.push(card); this.view.append(this.pins, this.tip); }
    this.camera?.cardShown(card);
  }

  private continueOf() {
    const b = h('button', { class: 'primary', type: 'button', disabled: true }, `<span>Continue</span>${SVG.next}`);
    b.onclick = () => this.on.next();
    return b;
  }

  /** The f-stop scale: a native range (keys, screen readers) over a drawn track, its stops sized by their openings. */
  private scaleOf(name: string, knob: Knob, value: number): ScaleView {
    const n = knob.stops.length, root = h('div', { class: 'scale' }), pct = (i: number) => `${(i / (n - 1)) * 100}%`;
    const ends = h('div', { class: 'ends' }, `<span>${esc(knob.ends?.[0] ?? '')}</span><span class="readout"></span><span>${esc(knob.ends?.[1] ?? '')}</span>`);
    root.append(h('span'), ends, h('span'));
    root.append(h('span', { 'aria-hidden': 'true' }, irisSvg(1)));
    const track = h('div', { class: 'track' });
    track.append(h('div', { class: 'groove' }));
    const fill = h('div', { class: 'fill' }); track.append(fill);
    const stops = knob.stops.map((_, i) => { const d = 6 + 10 * openOf(i, n); const s = h('span', { class: 'stop', style: `left:${pct(i)};width:${d}px;height:${d}px` }); track.append(s); return s; });
    const thumb = h('div', { class: 'thumb' }, '<span class="flag"></span>'); track.append(thumb);
    const input = h('input', { type: 'range', min: '0', max: String(n - 1), step: '1', 'aria-label': knob.label });
    track.append(input);
    root.append(track, h('span', { 'aria-hidden': 'true' }, irisSvg(.08)));
    const pills = h('div', { class: 'pills', 'aria-hidden': 'true' });
    const pillEls = knob.stops.map((s, i) => { const p = h('button', { class: `pill ${zoneOf(s)}`, type: 'button', tabindex: '-1', style: `left:${pct(i)}` }, esc(s)); p.onclick = () => { this.on.knob(name, i); input.focus({ preventScroll: true }); }; pills.append(p); return p; });
    root.append(h('span'), pills, h('span'));
    const readout = ends.querySelector('.readout')!;
    const note = (i: number) => knob.notes?.[i] ?? lightOf(i);
    const set = (i: number) => {
      input.value = String(i);
      input.setAttribute('aria-valuetext', `${knob.stops[i]}, ${note(i)}`);
      thumb.style.left = pct(i); fill.style.width = pct(i);
      (thumb.firstElementChild as HTMLElement).textContent = knob.stops[i];
      stops.forEach((s, k) => s.classList.toggle('lit', k <= i));
      pillEls.forEach((p, k) => p.classList.toggle('sel', k === i));
      readout.innerHTML = `${irisSvg(openOf(i, n))}<span>${esc(knob.stops[i])}</span><span class="light">· ${esc(note(i))}</span>`;
    };
    set(value);
    input.addEventListener('input', () => this.on.knob(name, Number(input.value)));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') this.on.enter(); });
    input.addEventListener('focus', () => root.classList.toggle('focus', input.matches(':focus-visible')));
    input.addEventListener('blur', () => root.classList.remove('focus'));
    input.addEventListener('keyup', () => root.classList.add('focus'));
    input.addEventListener('pointerenter', () => root.classList.add('hover'));
    input.addEventListener('pointerleave', () => root.classList.remove('hover'));
    input.addEventListener('pointerdown', () => { root.classList.add('drag'); this.on.drag(name, true); });
    const up = () => { if (root.classList.contains('drag')) { root.classList.remove('drag'); this.on.drag(name, false); } };
    input.addEventListener('pointerup', up); input.addEventListener('pointercancel', up); input.addEventListener('lostpointercapture', up);
    return { root, input, set };
  }

  setKnob(name: string, index: number) {
    this.scales.get(name)?.set(index);
    this.knobsNow[name] = index;
    // (the route follows the knobs its parts depend on: a home without a kitchen module has no kitchen to go to)
    if (this.route && this.lesson.steps.some(st => st.switcher?.items.some(it => it.when?.knob === name))) this.fillRoute();
    if (this.stampBtn && this.lesson.drafting?.stamp?.knob === name) this.blueprint(index > 0);
    if (this.lesson.drafting?.night === name) this.stage.classList.toggle('night', index > 0);
    if (this.lesson.drafting?.units === name) this.units(index);
    this.ed?.knobs(this.knobsNow);
    if (this.counters && !this.counters.root.hidden) this.counters.set(this.knobsNow);
    this.camera?.hold(name, index);
    this.tools?.knobsChanged(this.knobsNow);
    this.camera?.knob(name, index);
    this.atlas?.knobs(this.knobsNow);
  }
  focusControl() { const first = this.scales.values().next().value as ScaleView | undefined; (first?.input ?? this.title).focus({ preventScroll: true }); }

  /** The task's progress, as a count ("2 of 3 stops"). */
  progress(text: string | null) { if (this.editorial) return; const chip = (this.taskRow ?? (this.camera ? this.panelEl : null))?.querySelector('.chip') as HTMLElement | null; if (chip) { chip.hidden = !text; chip.textContent = text ?? ''; } }

  /** Feedback on the task: passed (mint), a nudge to retry (coral), or none. */
  passed(text: string | null, retry: boolean) {
    if (this.editorial) { this.ed?.feedback(text, retry); return; }
    if (this.taskRow) {
      const p = this.taskRow.querySelector('.prompt .text')!, tick = this.taskRow.querySelector('.tick')!;
      this.taskRow.classList.toggle('pass', !!text && !retry);
      this.taskRow.classList.toggle('retry', !!text && retry);
      if (text) { p.textContent = text; tick.innerHTML = retry ? SVG.undo : SVG.check; if (!retry) this.progress(null); }
    }
    if (this.statusEl) {
      this.statusEl.hidden = !text;
      if (text) {
        this.statusEl.className = `status ${retry ? 'retry' : 'pass'}`;
        this.statusEl.innerHTML = `<span class="mark">${retry ? SVG.undo : SVG.check}</span><span>${esc(text)}</span>`;
      }
    }
    if (this.continueBtn && text && !retry) { const was = this.continueBtn.disabled; this.continueBtn.disabled = false; if (was) this.continueBtn.classList.add('ready'); }
    if (text !== null && !retry) { this.revealCard(); this.tools?.passed(); }
  }
  /** The prompt as written again (a retry's nudge cleared by the next move). */
  prompt(text: string) {
    if (this.editorial) return;
    if (this.taskRow && !this.taskRow.classList.contains('pass')) { this.taskRow.classList.remove('retry'); this.taskRow.querySelector('.prompt .text')!.textContent = text; this.taskRow.querySelector('.tick')!.innerHTML = SVG.task; }
    if (this.statusEl && this.statusEl.classList.contains('retry')) this.statusEl.hidden = true;
  }

  /** The pins shown: a step's (a find step's only once found). */
  setPins(ids: string[], burst = false) {
    // a pin new to the step since the last call bursts into view (a thing just found)
    const had = new Set(this.pinEls.keys());
    this.pinEls.forEach(p => { p.dot.remove(); p.label.remove(); p.line.remove(); });
    this.pinEls.clear();
    for (const id of ids) {
      const pin = this.lesson.pins?.[id]; if (!pin || (this.atlas && Atlas.owns(pin))) continue;
      const dot = h('span', { class: `pin-dot${burst && !had.has(id) ? ' burst' : ''}` });
      const quiet = pin.look === 'place' && !pin.card && !pin.tip;
      const label = h('button', { class: `pin-label${pin.look ? ` ${pin.look}` : ''}${quiet ? ' quiet' : ''}${pin.badge?.open && (!this.explore || this.current?.id === (this.lesson.home ?? this.lesson.steps[0].id)) ? ' open' : ''}`, type: 'button', 'aria-label': pin.card ? `${pin.text}: open its card` : pin.tip ? `${pin.text}: what is it?` : pin.text }, `<span class="i" aria-hidden="true">${pin.n ?? 'i'}</span><span>${esc(pin.text)}</span>`);
      // (a camera lesson marks its hotspots seen and open by these)
      dot.dataset.pin = label.dataset.pin = id;
      // a preview badge over the label on hover (the atlas chrome): a round photo, a name, a line with a live dot
      if (pin.badge) { const b = pin.badge, src = new URL(b.photo, new URL(this.lesson.root, location.href)).href; label.insertAdjacentHTML('beforeend', `<span class="badge-card" aria-hidden="true"><img src="${esc(src)}" alt=""><b>${esc(b.title)}</b><span>${esc(b.line ?? '')}${b.status ? ` <i></i>${esc(b.status)}` : ''}</span></span>`); }
      label.onclick = (e) => { e.stopPropagation(); this.on.pin(id); };
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      this.pinSvg.append(line); this.pins.append(dot, label);
      dot.style.display = label.style.display = 'none';
      if (pin.look === 'shield') { dot.style.visibility = 'hidden'; line.setAttribute('stroke-opacity', '0'); }
      this.pinEls.set(id, { dot, label, line, offset: pin.offset ?? [-150, -60], centre: pin.look === 'shield' });
    }
  }
  /** Each pin where its point is now (frame px), its label at its offset, kept inside the picture; hidden when off it. */
  placePins(at: (id: string) => [number, number] | null) {
    // a label stays on the picture: clear of a split step's reading panel; and none whose point is under a panel of
    // an explore lesson's (the counters, the dock, a stop's card), which would cover it half
    const minX = this.view.classList.contains('split') && !this.camera ? 365 + 12 : 12;
    // (a drawer or form on the right covers everything right of its edge: a name beyond it would be pushed onto it)
    const under = this.explore ? [...this.view.querySelectorAll<HTMLElement>('.counters:not([hidden]), .dock, .journey, .card, .drawer, .stories, .switcher, .waypoints, .chipcard, .backchip, .quote-form')].map(e => e.matches('.drawer, .quote-form') ? (this.stage.classList.contains('narrow') ? [-1e4, e.offsetTop - 6, 1e4, 1e4] : [e.offsetLeft - 6, -1e4, 1e4, 1e4]) : [e.offsetLeft - 6, e.offsetTop - 6, e.offsetLeft + e.offsetWidth + 6, e.offsetTop + e.offsetHeight + 6]) : [];
    // (and none under the drafting skin's route bar)
    if (this.route && !this.route.hidden) { const r = this.route; under.push([r.offsetLeft - 6, r.offsetTop - 6, r.offsetLeft + r.offsetWidth + 6, r.offsetTop + r.offsetHeight + 6]); }
    for (const [id, p] of this.pinEls) {
      const pt = at(id), shown = !!pt && pt[0] > 0 && pt[0] < STAGE.view.w && pt[1] > (this.explore && this.stage.classList.contains('atlas') ? (this.stage.classList.contains('narrow') ? 100 : 66) : 0) && pt[1] < STAGE.view.h && !under.some(([l, t, r, b]) => pt[0] > l && pt[0] < r && pt[1] > t && pt[1] < b);
      p.dot.style.display = p.label.style.display = shown ? '' : 'none';
      p.line.setAttribute('visibility', shown ? 'visible' : 'hidden');
      if (!shown) continue;
      const [x, y] = pt!, w = p.label.offsetWidth || 160, lh = p.label.offsetHeight || 32;
      const lx = p.centre ? x - w / 2 : Math.max(minX, Math.min(STAGE.view.w - w - 12, x + p.offset[0] - (p.offset[0] < 0 ? w : 0))), ly = p.centre ? y - lh / 2 : Math.max(12, Math.min(STAGE.view.h - lh - 12, y + p.offset[1] - lh / 2));
      p.dot.style.left = `${x}px`; p.dot.style.top = `${y}px`;
      p.label.style.left = `${lx}px`; p.label.style.top = `${ly}px`;
      // a label high in the picture opens its preview badge downward (above, the top bar would cover it)
      p.label.classList.toggle('low', ly < 170);
      const ex = p.offset[0] < 0 ? lx + w : lx, ey = ly + lh / 2;
      p.line.setAttribute('x1', String(x)); p.line.setAttribute('y1', String(y)); p.line.setAttribute('x2', String(ex)); p.line.setAttribute('y2', String(ey));
    }
  }
  /** Points rising from an element of the lesson (the middle of the picture when none). */
  points(text: string, at?: Element | [number, number] | null) {
    const s = this.stage.getBoundingClientRect(), k = s.width / 960 || 1;
    let x = STAGE.view.x + STAGE.view.w / 2, y = STAGE.view.y + STAGE.view.h / 2;
    if (Array.isArray(at)) { [x, y] = at; at = null; }
    if (at) { const r = at.getBoundingClientRect(); if (r.width) { x = (r.left + r.width / 2 - s.left) / k; y = (r.top + Math.min(r.height / 2, 24) - s.top) / k; } }
    floatPoints(this.stage, x, y, text);
  }
  confetti(reduced: boolean) { confetti(this.stage, reduced); }
  /** A point of the picture (frame px) on the card (px). */
  cardAt(p: [number, number]): [number, number] { return [STAGE.view.x + p[0], STAGE.view.y + p[1]]; }
  /** Where an element is on the card (px). */
  cardBox(el: Element): [number, number, number, number] {
    const s = this.stage.getBoundingClientRect(), k = s.width / 960 || 1, r = el.getBoundingClientRect();
    return [(r.left - s.left) / k, (r.top - s.top) / k, r.width / k, r.height / k];
  }

  /** Where a pin's label is (frame px), for its tip to open beside it. */
  pinBox(id: string): [number, number, number, number] | null { const p = this.pinEls.get(id); if (!p || p.label.style.display === 'none') return null; return [p.label.offsetLeft, p.label.offsetTop, p.label.offsetWidth, p.label.offsetHeight]; }

  /** A pin's card (an explore lesson's): its facts and its button, opening a step. */
  showCard(pin: Pin, x: number, y: number) {
    this.tip.className = 'tip pincard'; this.tip.innerHTML = pinCardHtml(pin); this.tip.hidden = false;
    const go = this.tip.querySelector<HTMLButtonElement>('.go');
    if (go && pin.card?.button) { const to = pin.card.button.go; go.onclick = e => { e.stopPropagation(); this.hideTip(); this.on.open(to); }; }
    const w = 280, hh = this.tip.offsetHeight || 160;
    this.tip.style.left = `${Math.max(12, Math.min(STAGE.view.w - w - 12, x))}px`;
    this.tip.style.top = `${Math.max(12, Math.min(STAGE.view.h - hh - 12, y))}px`;
  }
  showTip(text: string, x: number, y: number, head?: { n?: number; title: string }) {
    this.tip.className = 'tip'; this.tip.textContent = text; this.tip.hidden = false;
    // a numbered hotspot's tip is headed by its number and name
    if (head) this.tip.innerHTML = `<div class="tt">${head.n !== undefined ? `<i>${head.n}</i>` : ''}<span>${esc(head.title)}</span></div>${esc(text)}`;
    const w = this.camera ? 300 : 264, hh = this.tip.offsetHeight || 80;
    this.tip.style.left = `${Math.max(12, Math.min(STAGE.view.w - w - 12, x))}px`;
    this.tip.style.top = `${Math.max(12, Math.min(STAGE.view.h - hh - 12, y))}px`;
  }
  hideTip() { this.tip.hidden = true; }
  get tipOpen() { return !this.tip.hidden; }

  /** The picture as it is now laid over the canvas, to dissolve from once the canvas shows where it is going. */
  freeze() {
    const f = this.fade; f.width = this.canvas.width; f.height = this.canvas.height;
    f.getContext('2d')!.drawImage(this.canvas, 0, 0);
    f.classList.remove('out'); f.classList.add('on');
  }
  thaw() { const f = this.fade; requestAnimationFrame(() => { f.classList.add('out'); f.classList.remove('on'); }); }

  announce(text: string, now = false) {
    clearTimeout(this.announceTimer);
    const say = () => { this.live.textContent = ''; requestAnimationFrame(() => { this.live.textContent = text; }); };
    if (now) say(); else this.announceTimer = setTimeout(say, 350);
  }

  /**
   * What a point of the page (client px) is on, in words, for a comment ("the pill “f/4”", "the “Continue” button");
   * "view" when it is the 3D picture itself, for the stage to say what in it.
   */
  describe(cx: number, cy: number): string {
    const top = this.host.elementsFromPoint(cx, cy).find(e => this.host.contains(e)) as HTMLElement | undefined;
    if (!top) return 'the lesson';
    const quote = (s: string | null | undefined, n = 52) => { const t = (s ?? '').replace(/\s+/g, ' ').trim(); return `“${t.length > n ? `${t.slice(0, n - 1)}…` : t}”`; };
    const at = (sel: string) => top.closest<HTMLElement>(sel);
    const named: [string, (e: HTMLElement) => string][] = [
      // an editorial lesson's parts say what they are (data-say), the item or card's words quoted
      ['.ed-item', e => e.dataset.say ?? 'an item'],
      ['.ed-opt, .ed-reply, .ed-kw, .ed-tile, .ed-mic, .ed-link, .ed-primary, .ed-secondary, .ed-send, .ed-ctl', e => `the ${quote(e.textContent?.trim() || e.getAttribute('aria-label'))} button (${e.closest<HTMLElement>('[data-say]')?.dataset.say ?? 'editorial'})`],
      ['[data-say]', e => `${e.dataset.say} ${quote(e.textContent, 70)}`],
      ['.counters', e => `the counters ${quote(e.textContent, 80)}`],
      ['.timeline .play', () => 'the timeline\'s play button'],
      ['.timeline', e => `the timeline ${quote(e.querySelector('.tl-label.sel')?.textContent)}`],
      ['.chips button', e => `the chip ${quote(e.textContent)}`],
      ['.journey li', e => `the journey's stop ${quote(e.querySelector('.place')?.textContent)}`],
      ['.journey', e => `the journey panel ${quote(e.querySelector('h3')?.textContent)}`],
      ['.pincard', e => `the card ${quote(e.querySelector('h3')?.textContent)}`],
      ['.say .mini', e => `the speech bubble's ${quote(e.getAttribute('title') ?? e.textContent)} button`],
      ['.say', e => `the speech bubble ${quote(e.querySelector('.words')?.textContent)} (${e.querySelector('.name')?.textContent ?? ''})`],
      ['.turn', e => `the conversation's row ${quote(e.querySelector('.tstate')?.textContent)}`],
      ['.ph', e => `the phrase ${quote(e.querySelector('b')?.textContent)}`],
      ['.strip', e => `the voice strip ${quote(e.querySelector('.line')?.textContent)}`],
      ['.speak .rec', () => 'the record button'],
      ['.speak .result', e => `the speech check's result ${quote(e.textContent)}`],
      ['.speak', () => 'the speech check'],
      ['.ticket', () => 'the boarding pass'],
      ['.pack .item', e => `the item ${quote(e.querySelector('b')?.textContent)}`],
      ['.loupe', () => 'the loupe'],
      ['.compare .divider', () => 'the comparison\'s divider'],
      ['.compare .side', e => `the comparison's label ${quote(e.textContent)}`],
      ['.vf-badge', e => `the f-stop badge ${quote(e.textContent)}`],
      ['.reticle', e => `the reticle ${quote(e.textContent)}`],
      ['.meter', e => `the light meter ${quote(e.querySelector('.ev')?.textContent)}`],
      ['.ringctl', e => `the ring's readout ${quote(e.querySelector('.stopchip')?.textContent)}`],
      ['.views button', e => `the view button ${quote(e.textContent)}`],
      ['.answer', e => `the answer card ${quote(e.textContent)}`],
      ['.capture', () => 'the Capture button'],
      ['.celebrate', () => 'the ribbon and trophy'],
      ['.progress', () => 'the progress bar'],
      ['.pill', e => `the pill ${quote(e.textContent)}`],
      ['.pin-label', e => `the pin ${quote(e.textContent)}`],
      ['.tip', e => `the pin's tip ${quote(e.textContent)}`],
      ['.status', e => `the feedback ${quote(e.textContent)}`],
      ['.hint-toggle', () => 'the “Need a hint?” link'],
      ['.hint', e => `the hint ${quote(e.textContent)}`],
      ['.chip', e => `the progress chip ${quote(e.textContent)}`],
      ['.prompt', e => `the task ${quote(e.textContent)}`],
      ['.kicker', e => `the label ${quote(e.textContent)}`],
      ['.checklist li', e => `the checklist line ${quote(e.textContent)}`],
      ['.xp', e => `the XP badge ${quote(e.textContent)}`],
      ['.card', e => `the card ${quote(e.querySelector('h3')?.textContent)}`],
      ['.readout', e => `the scale's readout ${quote(e.textContent)}`],
      ['.ends', () => 'the scale\'s end labels'],
      ['.track', () => 'the scale\'s track'],
      ['.scale', () => 'the scale'],
      ['.rail button', e => `the rail's ${quote(e.getAttribute('aria-label'))}`],
      ['button', e => `the ${quote(e.textContent?.trim() || e.getAttribute('aria-label'))} button`],
      ['.dock', () => 'the controls dock'],
      ['.panel', () => 'the reading panel'],
      ['.badge', () => 'the step number'],
      ['.title', e => `the title ${quote(e.textContent)}`],
      ['.head', () => 'the header'],
      ['.nogl', () => 'the no-3D message'],
      ['.view', () => 'view'],
    ];
    for (const [sel, say] of named) { const e = at(sel); if (e) return say(e); }
    return 'the card\'s edge';
  }

  noWebGL() {
    this.view.append(h('div', { class: 'nogl' }, '<div><strong>This lesson needs 3D graphics</strong>Your browser has WebGL turned off or unavailable. Try a recent Chrome, Safari, Firefox or Edge, or turn on hardware acceleration in its settings.</div>'));
  }
}
