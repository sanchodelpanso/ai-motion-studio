// What a language step puts round its picture (src/lesson/types.ts Step): speech bubbles whose words light as they are
// said (say, passSay); a conversation in turns that pauses on each of the learner's lines for them to hear it and say
// it (dialogue); a list of phrases to hear and to say, with a strip over the picture showing what plays and its
// waveform (phrases); the speech check (speak); and a ticket of what the learner has earned (ticket). Built for one
// step and dropped with it, as tools.ts is; voice.ts plays the lines. Nothing listens to the microphone: saying is a
// demo, and says so.
import { performance, setTimeout, clearTimeout, requestAnimationFrame, cancelAnimationFrame } from './clock.ts';
import { CARD_GEO, type Geo } from './chrome.ts';
import { esc, h } from './tools.ts';
import type { Lesson, Phrase, Said, State, Step } from './types.ts';
import type { Voice } from './voice.ts';

const PANEL = CARD_GEO.panel, NS = 'http://www.w3.org/2000/svg';

export const TALK_CSS = `
.say { position: absolute; z-index: 5; left: 0; top: 0; width: max-content; min-width: 240px; max-width: 460px; padding: 10px 14px 13px; border-radius: 16px; background: #fff; border: 1px solid var(--border); box-shadow: var(--e2); visibility: hidden; }
.say.placed { visibility: visible; }
.say::after { content: ''; position: absolute; left: var(--tail, 50%); bottom: -8px; width: 15px; height: 15px; margin-left: -7.5px; background: inherit; border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); border-bottom-right-radius: 3px; transform: rotate(45deg); }
.say.notail::after { display: none; }
.say::after { clip-path: polygon(100% 0, 100% 100%, 0 100%); }
.say.up::after { bottom: auto; top: -8px; transform: rotate(225deg); }
.say.side { max-width: 340px; }
.say.side::after { left: auto; right: -8px; bottom: auto; top: var(--tail-y, 50%); margin: -7.5px 0 0; transform: rotate(-45deg); }
.say .who { display: flex; align-items: center; gap: 8px; min-height: 30px; margin-bottom: 2px; }
.say .av { flex: none; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--teal-soft); color: var(--teal-strong); }
.say .av svg { width: 15px; height: 15px; }
.say .name { flex: 1; font: 600 12px/16px var(--font); letter-spacing: .05em; text-transform: uppercase; color: var(--ink2); white-space: nowrap; }
.mini { flex: none; height: 30px; min-width: 30px; padding: 0 8px; border-radius: 9px; border: 1px solid var(--border); background: var(--surface); color: var(--ink); display: inline-grid; place-items: center; cursor: pointer; font: 600 12px/1 var(--font); transition: background 150ms, border-color 150ms; }
.mini svg { width: 16px; height: 16px; }
.mini[aria-pressed="true"] { background: var(--teal-soft); border-color: var(--teal); }
.say .words { margin: 0; font: 600 18px/26px var(--font); color: var(--ink); }
.say .words[hidden] { display: none; }
.w { transition: opacity 120ms, color 120ms; }
.playing .w { opacity: .55; }
.playing .w.on { opacity: 1; }
.playing .w.now { color: var(--teal-strong); }
.say.you { background: var(--teal-strong); border-color: var(--teal-strong); color: #fff; }
.say.you .av { background: rgba(255, 255, 255, .18); color: #fff; }
.say.you .name { color: rgba(255, 255, 255, .82); }
.say.you .words { color: #fff; }
.say.you .playing .w.now, .say.you.playing .w.now { color: #FFD9A0; }
.say.you .mini { background: rgba(255, 255, 255, .12); border-color: rgba(255, 255, 255, .34); color: #fff; }
.say.you .mini[aria-pressed="true"] { background: rgba(255, 255, 255, .3); }
.say.hiddenwords { min-width: 0; width: 290px; }
/* an announcement's words, once shown, run wide and smaller: a subtitle across the board, not a box over its rows */
.say.pa:not(.hiddenwords) { max-width: 740px; }
.say.pa .words { font: 600 15px/21px var(--font); }
.say svg.wave { display: block; width: 100%; height: 30px; margin-top: 4px; }
svg.wave rect { fill: #C5CEDD; }
svg.wave rect.p { fill: var(--teal); }
svg.wave.you rect { fill: #F3C7A2; }
svg.wave.you rect.p, svg.wave.you.full rect { fill: var(--amber); }
svg.wave.full rect { fill: var(--teal); }

.say .mood { flex: none; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; }
.say .mood svg { width: 18px; height: 18px; }
.say .mood.warm { color: #1E8A5E; background: #E4F7EE; }
.say .mood.cool { color: #B45F06; background: #FFF1DC; }
.say .coach { margin: 8px 0 0; padding: 7px 10px; border-radius: 10px; display: flex; gap: 6px; align-items: flex-start; font: 600 13px/18px var(--font); }
.say .coach svg { flex: none; width: 14px; height: 14px; margin-top: 2px; }
.say .coach.ok { background: rgba(228, 247, 238, .95); color: #1E6B4A; }
.say .coach.warn { background: rgba(255, 241, 220, .97); color: #7A4300; }
.say.you .coach.ok { background: rgba(255, 255, 255, .18); color: #fff; }
.say.you .coach.warn { background: #FFF1DC; color: #7A4300; }
.say .typing { display: inline-flex; gap: 4px; padding: 8px 2px; }
.say .typing i { width: 7px; height: 7px; border-radius: 50%; background: var(--ink2); animation: typing 1s infinite; }
.say .typing i:nth-child(2) { animation-delay: .15s; } .say .typing i:nth-child(3) { animation-delay: .3s; }
@keyframes typing { 0%, 60%, 100% { opacity: .25; transform: translateY(0); } 30% { opacity: 1; transform: translateY(-3px); } }
.goals2 { position: absolute; z-index: 4; right: 16px; top: 78px; width: 268px; padding: 12px 14px 10px; border-radius: 16px; background: rgba(255, 255, 255, .78); -webkit-backdrop-filter: blur(20px) saturate(1.6); backdrop-filter: blur(20px) saturate(1.6); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .8), 0 18px 44px rgba(8, 12, 40, .28); }
.goals2 p { margin: 0; }
.goals2 .gl { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; font: 700 12px/16px var(--font); letter-spacing: .06em; text-transform: uppercase; color: var(--ink2); }
.goals2 .gl svg { width: 15px; height: 15px; color: var(--teal); }
.goals2 .gl .ai { margin-left: auto; padding: 2px 7px; border-radius: 6px; background: linear-gradient(135deg, #8A98FF, #4A5BD4); color: #fff; font-size: 10px; letter-spacing: .08em; }
.goals2 .gi { display: flex; align-items: flex-start; gap: 9px; padding: 5px 0; font: 600 14px/19px var(--font); color: var(--ink); transition: color 300ms; }
.goals2 .gi .box { flex: none; width: 20px; height: 20px; border-radius: 6px; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px rgba(22, 33, 62, .25); color: transparent; transition: background 300ms, box-shadow 300ms, color 300ms; }
.goals2 .gi .box svg { width: 12px; height: 12px; }
.goals2 .gi.done { color: var(--ink2); text-decoration: line-through; text-decoration-color: rgba(30, 138, 94, .6); }
.goals2 .gi.done .box { background: var(--mint); box-shadow: none; color: #fff; }
.live2 { display: grid; gap: 8px; }
.sugg { display: flex; flex-wrap: wrap; gap: 6px; }
.sug { flex: none; height: 30px; padding: 0 12px; border-radius: 9999px; border: 1px solid rgba(74, 91, 212, .3); background: rgba(232, 236, 252, .85); color: var(--teal-strong); font: 600 13px/1 var(--font); cursor: pointer; white-space: nowrap; transition: background 150ms; }
.sug:hover { background: #fff; }
.say-form { display: flex; gap: 8px; align-items: center; }
.say-form input { flex: 1; min-width: 0; height: 44px; padding: 0 14px; border-radius: 12px; border: 1px solid rgba(22, 33, 62, .16); background: rgba(255, 255, 255, .95); font: 500 15px/1 var(--font); color: var(--ink); outline: none; transition: border-color 150ms, box-shadow 150ms; }
.say-form input:focus { border-color: var(--teal); box-shadow: 0 0 0 3px rgba(98, 112, 240, .22); }
.say-form input:disabled { opacity: .6; }
.say-form .mini { width: 44px; height: 44px; border-radius: 12px; }
.say-form .primary { height: 44px; }

.turn { display: flex; align-items: center; gap: 10px; min-height: 44px; }
.turn .tstate { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; font: 500 14px/20px var(--font); color: var(--ink2); }
.turn .tstate b { font-weight: 700; color: var(--ink); }
.turn .tstate .av { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: var(--teal-soft); color: var(--teal-strong); }
.turn .tstate .av svg { width: 16px; height: 16px; }
.turn .tstate .av.done { background: var(--mint); color: #fff; }
.turn .secondary, .turn .primary { height: 40px; padding: 0 14px; font-size: 14px; }
.turn .opts { display: inline-flex; gap: 6px; margin-left: 2px; }
.turn .opt { height: 36px; padding: 0 14px; border-radius: 9999px; border: 1px solid var(--teal); background: var(--teal-soft); color: var(--teal-strong); font: 600 14px/1 var(--font); cursor: pointer; transition: background 150ms, color 150ms; }
.turn .opt:hover { background: var(--teal-strong); color: #fff; }
.turn [hidden] { display: none; }
.turn .secondary svg { width: 17px; height: 17px; }
.turn button:disabled { opacity: .4; cursor: default; transform: none; box-shadow: none; }
.mic.cue:not(:disabled) { border-color: var(--coral); box-shadow: 0 0 0 0 rgba(232, 111, 90, .5); animation: cue 1.4s ease-out infinite; }
.mic.on { background: var(--coral) !important; border-color: var(--coral) !important; color: #fff !important; animation: cue 1s ease-out infinite; }
.mic.ok { background: var(--mint-soft) !important; border-color: var(--mint) !important; color: var(--ink) !important; animation: none; }
@keyframes cue { 0% { box-shadow: 0 0 0 0 rgba(232, 111, 90, .45); } 100% { box-shadow: 0 0 0 10px rgba(232, 111, 90, 0); } }

.phrases { display: grid; gap: 6px; }
.ph { display: grid; grid-template-columns: 38px 1fr 34px; align-items: center; gap: 10px; min-height: 52px; padding: 6px 10px 6px 7px; border-radius: 12px; border: 1px solid var(--border); background: var(--surface); transition: border-color 150ms, background 150ms; }
.ph.now { border-color: var(--teal); background: var(--teal-soft); }
.ph .play { position: relative; width: 38px; height: 38px; padding: 0; border-radius: 50%; border: 0; background: var(--teal-strong); color: #fff; display: grid; place-items: center; cursor: pointer; }
.ph .play > svg:first-child { width: 15px; height: 15px; margin-left: 2px; }
.ph .play .ring { position: absolute; left: -4px; top: -4px; width: 46px; height: 46px; transform: rotate(-90deg); pointer-events: none; opacity: 0; }
.ph.playing .play .ring { opacity: 1; }
.ph .play .ring circle { fill: none; stroke: var(--teal); stroke-width: 3; stroke-linecap: round; stroke-dasharray: 135.1; stroke-dashoffset: 135.1; }
.ph .play .done { position: absolute; right: -4px; top: -4px; width: 17px; height: 17px; border-radius: 50%; background: var(--mint); color: #fff; display: none; place-items: center; box-shadow: 0 0 0 2px var(--surface); }
.ph .play .done svg { width: 11px; height: 11px; }
.ph.heard .play .done { display: grid; }
.ph .txt { min-width: 0; display: grid; gap: 1px; }
.ph .txt b { font: 600 15px/20px var(--font); color: var(--ink); }
.ph .txt .ipa { font: 500 13px/18px var(--font); color: var(--ink2); white-space: nowrap; }
.ph .txt s { font: 500 12.5px/16px var(--font); color: var(--ink2); text-decoration-color: var(--coral); text-decoration-thickness: 1.5px; }
.ph .mic { width: 34px; height: 34px; padding: 0; border-radius: 50%; border: 1px solid var(--border); background: var(--surface); color: var(--ink); display: grid; place-items: center; cursor: pointer; }
.ph .mic svg { width: 17px; height: 17px; }

.strip { position: absolute; z-index: 4; left: 16px; right: 16px; bottom: 16px; padding: 10px 16px 12px; border-radius: 14px; background: rgba(255, 255, 255, .95); border: 1px solid var(--border); box-shadow: var(--e1); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.split .strip { left: ${PANEL + 16}px; }
.strip .top { display: flex; align-items: center; gap: 8px; height: 30px; }
.strip .lab { flex: 1; font: 600 12px/16px var(--font); letter-spacing: .05em; text-transform: uppercase; color: var(--ink2); }
.strip .demo { height: 20px; padding: 0 7px; border-radius: 6px; background: var(--subtle); box-shadow: inset 0 0 0 1px var(--border); font: 700 10.5px/20px var(--font); letter-spacing: .06em; color: var(--ink2); }
.strip .demo[hidden] { display: none; }
.strip .line { margin: 2px 0 0; min-height: 30px; font: 700 22px/30px var(--font); color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.strip .line .ipa { margin-left: 8px; font: 500 16px/30px var(--font); color: var(--ink2); }
.strip .waves { display: grid; gap: 4px; margin: 6px 0 4px; }
.strip .wv { display: grid; grid-template-columns: 44px 1fr; align-items: center; gap: 8px; }
.strip .wv span { font: 600 11px/14px var(--font); letter-spacing: .04em; text-transform: uppercase; color: var(--ink2); }
.strip svg.wave { display: block; width: 100%; height: 34px; }
.strip .note { margin: 0; min-height: 20px; font: 500 14px/20px var(--font); color: var(--ink2); }
.strip .note b { color: var(--ink); font-weight: 600; }

.speak { display: grid; gap: 10px; }
.speak .target { margin: 0; padding: 10px 14px; border-radius: 14px; background: var(--subtle); font: 700 18px/26px var(--font); color: var(--ink); }
.speak .target .w.good { color: var(--mint); }
.speak .target .w.close { color: #C46A1E; text-decoration: underline wavy #EAA15F; text-underline-offset: 5px; }
.speak .row { display: flex; align-items: center; gap: 14px; }
.speak .rec { flex: none; width: 58px; height: 58px; padding: 0; border-radius: 50%; border: 0; background: var(--coral); color: #fff; display: grid; place-items: center; cursor: pointer; box-shadow: 0 8px 20px rgba(232, 111, 90, .32); transition: transform 150ms var(--lift); }
.speak .rec:hover { transform: translateY(-2px); }
.speak .rec svg { width: 28px; height: 28px; }
.speak .rec.on { animation: cue 1s ease-out infinite; }
.speak .col { flex: 1; display: grid; gap: 6px; justify-items: start; }
.speak .label { font: 600 14px/20px var(--font); color: var(--ink); }
.speak .col .secondary { height: 36px; padding: 0 12px; font-size: 14px; }
.speak .col .secondary svg { width: 16px; height: 16px; }
.speak .result { position: relative; display: grid; grid-template-columns: 54px 1fr; gap: 12px; align-items: center; min-height: 74px; padding: 9px 12px; border-radius: 14px; border: 1px dashed var(--border); }
.speak .result .demo { position: absolute; right: 8px; top: -9px; height: 18px; padding: 0 6px; border-radius: 6px; background: var(--surface); box-shadow: inset 0 0 0 1px var(--border); font: 700 10px/18px var(--font); letter-spacing: .06em; color: var(--ink2); }
.speak .result.on { border-style: solid; background: var(--surface); }
.speak .score { position: relative; width: 54px; height: 54px; }
.speak .score svg { width: 54px; height: 54px; transform: rotate(-90deg); }
.speak .score circle { fill: none; stroke-width: 6; }
.speak .score .bg { stroke: var(--subtle); }
.speak .score .fg { stroke: var(--mint); stroke-linecap: round; stroke-dasharray: 169.6; stroke-dashoffset: 169.6; transition: stroke-dashoffset 900ms var(--lift); }
.speak .score b { position: absolute; inset: 0; display: grid; place-items: center; font: 800 16px/1 var(--font); font-variant-numeric: tabular-nums; color: var(--ink); }
.speak .say-tip { margin: 0; font: 500 13.5px/19px var(--font); color: var(--ink2); }
.speak .say-tip strong { color: var(--ink); }
.speak .caption { margin: -4px 0 0; font: 500 12px/16px var(--font); color: var(--ink2); }

.ticket { position: absolute; z-index: 4; width: 412px; transform-origin: 100% 100%; display: grid; grid-template-columns: 1fr 74px; border-radius: 16px; background: #fff; box-shadow: var(--e2), 0 0 0 1px var(--border); overflow: hidden; transform: rotate(-2deg); }
.tk-main { padding: 0 0 14px; }
.tk-head { display: flex; align-items: center; justify-content: space-between; height: 40px; padding: 0 16px; background: var(--ink); color: #fff; font: 700 12.5px/1 var(--font); letter-spacing: .12em; text-transform: uppercase; }
.tk-head svg { width: 18px; height: 18px; color: var(--amber); }
.tk-route { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 10px; padding: 12px 16px 6px; }
.tk-route div { display: grid; }
.tk-route div:last-child { text-align: right; }
.tk-route b { font: 800 28px/30px var(--font); letter-spacing: .02em; color: var(--ink); }
.tk-route span { font: 500 12px/16px var(--font); color: var(--ink2); }
.tk-route i { height: 2px; background: repeating-linear-gradient(90deg, var(--border) 0 6px, transparent 6px 11px); position: relative; }
.tk-route i svg { position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; margin: -9px 0 0 -9px; color: var(--teal); transform: rotate(90deg); }
.tk-fields { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px 12px; padding: 6px 16px 0; }
.tk-fields div { display: grid; gap: 1px; }
.tk-fields span { font: 600 10.5px/14px var(--font); letter-spacing: .06em; text-transform: uppercase; color: var(--ink2); }
.tk-fields b { font: 700 16px/20px var(--font); color: var(--ink); font-variant-numeric: tabular-nums; white-space: nowrap; }
.tk-fields b s { font-weight: 500; color: var(--ink2); margin-right: 3px; text-decoration-color: var(--coral); text-decoration-thickness: 2px; }
.tk-fields b.new { color: var(--teal-strong); }
.tk-stub { border-left: 2px dashed var(--border); background: var(--subtle); display: grid; place-items: center; }
.tk-stub i { display: block; width: 34px; height: 150px; background: repeating-linear-gradient(0deg, var(--ink) 0 2px, transparent 2px 4px, var(--ink) 4px 5px, transparent 5px 8px, var(--ink) 8px 11px, transparent 11px 13px); opacity: .8; border-radius: 2px; }
.tk-stamp { position: absolute; left: 88px; top: 47px; padding: 5px 11px; border: 3px solid var(--coral); border-radius: 9px; color: var(--coral); font: 800 15px/18px var(--font); letter-spacing: .1em; text-transform: uppercase; transform: rotate(-10deg); background: rgba(255, 255, 255, .7); animation: stamp 420ms cubic-bezier(.3, 1.4, .6, 1) 900ms both; }
@keyframes stamp { from { opacity: 0; transform: rotate(-10deg) scale(1.9); } }
@media (prefers-reduced-motion: reduce) { .tk-stamp { animation: fade-in 200ms 300ms both; } .mic.cue, .mic.on, .speak .rec.on { animation: none; } }
:host([reduced-motion]) .tk-stamp { animation: fade-in 200ms 300ms both; }
:host([reduced-motion]) .mic.cue, :host([reduced-motion]) .mic.on, :host([reduced-motion]) .speak .rec.on { animation: none; }
`;

const ICON = {
  spark: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 1.8l1.7 5 5 1.7-5 1.7-1.7 5-1.7-5-5-1.7 5-1.7z"/><circle cx="16" cy="15.5" r="1.6"/><circle cx="4.2" cy="15" r="1.1"/></svg>',
  warm: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="7.4"/><path d="M6.8 11.6c.8 1.4 1.9 2 3.2 2s2.4-.6 3.2-2"/><circle cx="7.5" cy="8" r=".6" fill="currentColor"/><circle cx="12.5" cy="8" r=".6" fill="currentColor"/></svg>',
  cool: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="7.4"/><path d="M7 12.8h6"/><circle cx="7.5" cy="8" r=".6" fill="currentColor"/><circle cx="12.5" cy="8" r=".6" fill="currentColor"/></svg>',
  speaker: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8v4h3l4 3.5v-11L6 8H3z"/><path d="M13 7.5a3.5 3.5 0 0 1 0 5M15.2 5.3a6.6 6.6 0 0 1 0 9.4"/></svg>',
  play: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M6.5 4.6v10.8a.8.8 0 0 0 1.2.7l8.6-5.4a.8.8 0 0 0 0-1.4L7.7 3.9a.8.8 0 0 0-1.2.7z"/></svg>',
  mic: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="6" height="10" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"/></svg>',
  agent: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5V9.5a6 6 0 0 1 12 0v2"/><rect x="2.8" y="10.5" width="3.4" height="5" rx="1.5"/><rect x="13.8" y="10.5" width="3.4" height="5" rx="1.5"/><path d="M15.5 15.5c0 1.3-1.7 2-4.3 2"/></svg>',
  pa: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.2v3.6h2.6l7.4 3.7v-11L5.6 8.2H3z"/><path d="M6.4 12l1 4h2.1l-.8-3.3"/><path d="M15.6 8a2.6 2.6 0 0 1 0 4"/></svg>',
  you: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="7" r="3.2"/><path d="M3.8 17a6.2 6.2 0 0 1 12.4 0"/></svg>',
  check: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>',
  next: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12M11 5l5 5-5 5"/></svg>',
  again: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 10a5.8 5.8 0 1 0 1.9-4.3"/><path d="M5.6 2.8v3.3h3.3"/></svg>',
  plane: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 15.5v-1.8l-7.5-4.6V4a1.5 1.5 0 0 0-3 0v5.1L3 13.7v1.8l7.5-2.3v4.9l-2 1.5v1.4l3.5-1 3.5 1v-1.4l-2-1.5v-4.9z"/></svg>',
};

/** A waveform of bars (0 … 1 each), lit up to a fraction as it plays. */
interface Wave { svg: SVGSVGElement; set(u: number): void }
function wave(peaks: number[], height: number, cls = ''): Wave {
  const n = Math.max(1, peaks.length), svg = document.createElementNS(NS, 'svg') as SVGSVGElement;
  svg.setAttribute('viewBox', `0 0 ${n * 4} ${height}`); svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('class', `wave ${cls}`.trim()); svg.setAttribute('aria-hidden', 'true');
  const bars = peaks.map((p, i) => {
    const r = document.createElementNS(NS, 'rect'), bh = Math.max(2, p * height * .94);
    r.setAttribute('x', String(i * 4 + .7)); r.setAttribute('y', ((height - bh) / 2).toFixed(1)); r.setAttribute('width', '2.6'); r.setAttribute('height', bh.toFixed(1));
    svg.append(r); return r;
  });
  let last = -1;
  return { svg, set(u) { const k = Math.round(Math.max(0, Math.min(1, u)) * n); if (k === last) return; last = k; bars.forEach((b, i) => b.classList.toggle('p', i < k)); } };
}
/** A learner's try as a waveform (a demo: the model's, a little later, a little uneven). */
const tryPeaks = (model: number[]) => model.map((_, i) => { const p = model[Math.max(0, i - 2)] ?? 0, j = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1; return Math.max(.04, Math.min(1, p * (.72 + j * .5))); });
/** A word list as spans, for lighting as they are said. */
function wordsOf(text: string, into: HTMLElement): HTMLSpanElement[] {
  return text.split(/\s+/).filter(Boolean).map((w, i) => { const s = h('span', { class: 'w' }, esc(w)); if (i) into.append(' '); into.append(s); return s; });
}
/** Each word lit once it is reached, the one being said marked. */
function light(spans: HTMLSpanElement[], times: [number, number][], t: number) {
  spans.forEach((s, i) => { const [a, b] = times[i] ?? [Infinity, Infinity]; s.classList.toggle('on', t >= a - .03); s.classList.toggle('now', t >= a - .03 && t < b + .08); });
}
/** A short word or two without its full stop ("Boarding pass"); a sentence as it is. */
const shown = (text: string) => text.split(/\s+/).length <= 2 ? text.replace(/\.$/, '') : text;

export interface TalkHandlers {
  /** A phrase heard to its end, by its line. */
  heard(id: string): void;
  /** The speech check tried. */
  spoke(): void;
  /** The conversation reached its end. */
  talked(): void;
  /** The learner's lines said so far in the conversation, of how many. */
  turns(done: number, of: number): void;
  /** A move to play (a line's). */
  move(name: string): void;
  /** A frame wanted (a bubble to place by where its speaker is). */
  redraw(): void;
  /** Facts the learner earned by a choice (a seat). */
  facts(sets: Record<string, string>): void;
  /** Points won at an element (a right choice, a task done in a live conversation); a miss ends the run of right answers. */
  award(points: number, at?: HTMLElement | null): void;
  miss(): void;
  /** A line's effect: a boarding pass printed where the speaker is and flown to the header. */
  print(): void;
  /** Where a live conversation's lines are sent (null: nowhere to send them). */
  talkUrl(): string | null;
  /** Whether the lesson's sound is off. */
  muted(): boolean;
}

type Bubble = { el: HTMLElement; line: Said; spans: HTMLSpanElement[]; times: [number, number][]; wave: Wave | null; words: HTMLElement };

/** The language tools of one step: built when it shows, begun once the camera rests, dropped with it. */
export class StepTalk {
  private over: HTMLElement[] = [];
  private bubble: Bubble | null = null;
  private rate = 1;
  private timer = 0;
  private began = false;
  private disposed = false;
  private revealed: boolean;
  /** The conversation: the line it is on, the learner's lines said, its row in the dock. */
  private turnAt = -1;
  private youDone = new Set<number>();
  /** The option chosen at each of the learner's turns that is a choice. */
  private chosen = new Map<number, number>();
  private turnRow: { state: HTMLElement; hear: HTMLButtonElement; mic: HTMLButtonElement; next: HTMLButtonElement } | null = null;
  private rows = new Map<string, { row: HTMLElement; ring: SVGCircleElement; mic: HTMLButtonElement }>();
  private strip: { el: HTMLElement; lab: HTMLElement; demo: HTMLElement; line: HTMLElement; waves: HTMLElement; note: HTMLElement; slow: HTMLButtonElement } | null = null;
  /** Bars that move while the learner is "heard" (the demo's listening). */
  private listening = 0;
  private speakBox: { rec: HTMLButtonElement; label: HTMLElement; result: HTMLElement; spans: HTMLSpanElement[]; fg: SVGCircleElement; num: HTMLElement; tip: HTMLElement } | null = null;
  /** A live conversation (Step.talk): what has been said, the tasks done, its row in the dock and its card of tasks. */
  private history: { who: 'you' | 'them'; text: string }[] = [];
  private met = new Set<string>();
  private live: { input: HTMLInputElement; send: HTMLButtonElement; goals: HTMLElement; form?: HTMLElement } | null = null;
  private busy = false;
  /** The live conversation's tasks are done: nothing more is sent. */
  private finished = false;
  /** The learner's own last line in a live conversation, beside the other side's bubble. */
  private youBubble: HTMLElement | null = null;

  constructor(private readonly view: HTMLElement, private readonly lesson: Lesson, readonly step: Step, private readonly on: TalkHandlers, private readonly voice: Voice | null, private readonly state: State, passed: boolean, private readonly geo: Geo = CARD_GEO) {
    this.revealed = passed;
    if (step.phrases?.length || step.speak) this.makeStrip();
    if (step.ticket) this.makeTicket();
    if (step.talk) { this.makeGoals(); try { window.speechSynthesis?.getVoices(); } catch { /* no speech here */ } }
  }

  private text(id: string) { return this.lesson.audio?.[id]?.text ?? ''; }

  /** The step's speech starts: its lines said, or its conversation begun (once the camera has arrived). */
  begin() {
    if (this.began || this.disposed) return;
    this.began = true;
    if (this.step.dialogue?.length) this.playTurn(0);
    else if (this.step.say?.length) this.sayAll(this.step.say);
    else if (this.step.talk) this.opening();
  }
  /**
   * The task is passed: a listening task's words shown, and the lines that follow it said: the step's own lines go no
   * further, and the one being said is let finish first.
   */
  afterPass() {
    if (this.disposed) return;
    this.revealed = true;
    if (this.bubble?.line.hidden) this.reveal();
    const after = this.step.passSay;
    if (!after?.length) return;
    this.seq++;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.sayAll(after), ((this.voice?.remaining() ?? 0) + .45) * 1000);
  }

  // ---- bubbles ----
  /** Which run of lines is the one going on (a newer one stops an older one going further). */
  private seq = 0;
  private sayAll(lines: Said[]) {
    const run = ++this.seq;
    const go = (i: number) => {
      if (this.disposed || run !== this.seq || i >= lines.length) return;
      const line = lines[i];
      if (line.move) this.on.move(line.move);
      this.showBubble(line);
      if (line.fx === 'print') this.on.print();
      this.speak(line, () => { this.timer = setTimeout(() => go(i + 1), 380); });
    };
    go(0);
  }
  /** A line said in its bubble, its words lit as they come. */
  private speak(line: Said, end?: () => void) {
    const b = this.bubble;
    if (!this.voice || !b) { end?.(); return; }
    b.el.classList.add('playing');
    this.voice.play(line.audio, {
      rate: this.rate,
      tick: (t, len) => { light(b.spans, b.times, t); b.wave?.set(t / len); },
      end: () => { b.el.classList.remove('playing'); end?.(); },
    });
  }
  private showBubble(line: Said) {
    this.bubble?.el.remove();
    const kind = line.you ? 'you' : /announce/i.test(line.who) ? 'pa' : 'agent';
    const el = h('div', { class: `say${line.you ? ' you' : ''}${kind === 'pa' ? ' pa' : ''}`, role: 'group', 'aria-label': `${line.who} says` });
    const face = line.you ? '' : line.mood === 'warm' ? `<span class="mood warm" title="Warm">${ICON.warm}</span>` : line.mood === 'cool' ? `<span class="mood cool" title="Cooler">${ICON.cool}</span>` : '';
    const head = h('div', { class: 'who' }, `<span class="av">${ICON[kind]}</span><span class="name">${esc(line.who)}</span>${face}`);
    const replay = h('button', { class: 'mini', type: 'button', 'aria-label': 'Hear it again', title: 'Hear it again' }, ICON.speaker);
    const slow = h('button', { class: 'mini', type: 'button', 'aria-pressed': String(this.rate < 1), title: 'Say it slower' }, 'Slow');
    replay.onclick = () => this.replay();
    slow.onclick = () => { this.rate = this.rate < 1 ? 1 : .75; slow.setAttribute('aria-pressed', String(this.rate < 1)); this.replay(); };
    head.append(replay, slow);
    const words = h('p', { class: 'words' });
    const spans = wordsOf(this.text(line.audio), words);
    el.append(head, words);
    // a coach's word on the learner's choice, under it
    if (line.note) el.append(h('p', { class: `coach ${line.mood === 'cool' || line.mood === 'neutral' ? 'warn' : 'ok'}` }, rich(line.note)));
    let wv: Wave | null = null;
    // a listening task's line: its waveform only (the task says to listen), its words once the task is done
    if (line.hidden && !this.revealed) {
      words.hidden = true;
      wv = wave(this.voice?.peaks(line.audio, 56) ?? [], 30);
      el.classList.add('hiddenwords');
      el.setAttribute('aria-label', `${line.who}: listen (its words show once you answer)`);
      el.append(wv.svg);
    }
    this.view.append(el); this.over.push(el);
    this.bubble = { el, line, spans, times: this.voice?.wordTimes(line.audio) ?? [], wave: wv, words };
    this.on.redraw();
  }
  /** The bubble's line again (in a conversation, its turn played again). */
  private replay() {
    const b = this.bubble;
    if (!b) return;
    clearTimeout(this.timer);
    if (this.step.dialogue?.length && this.turnAt >= 0 && this.step.dialogue[this.turnAt] === b.line) { this.playTurn(this.turnAt); return; }
    this.speak(b.line);
  }
  private reveal() {
    const b = this.bubble;
    if (!b) return;
    b.words.hidden = false;
    b.el.classList.remove('hiddenwords'); b.el.setAttribute('aria-label', `${b.line.who} says`);
    b.wave?.svg.remove(); b.wave = null;
    b.spans.forEach(s => s.classList.add('on'));
  }

  // ---- the conversation ----
  /** The conversation's row in the dock: who speaks, and the learner's buttons. */
  dockWidgets(): HTMLElement[] {
    if (this.step.talk) return [this.liveRow()];
    if (!this.step.dialogue?.length) return [];
    const root = h('div', { class: 'turn' }), state = h('div', { class: 'tstate', 'aria-live': 'polite' });
    const hear = h('button', { class: 'secondary', type: 'button' }, `${ICON.speaker}<span>Hear it</span>`);
    const mic = h('button', { class: 'secondary mic', type: 'button', title: 'Say it aloud (a demo: nothing is recorded)' }, `${ICON.mic}<span>Say it</span>`);
    const next = h('button', { class: 'primary', type: 'button' }, `<span>Next</span>${ICON.next}`);
    hear.onclick = () => this.playTurn(this.turnAt >= this.step.dialogue!.length ? 0 : this.turnAt);
    mic.onclick = () => this.sayIt(mic, () => this.playTurn(this.turnAt + 1));
    next.onclick = () => this.playTurn(this.turnAt + 1);
    root.append(state, hear, mic, next);
    this.turnRow = { state, hear, mic, next };
    this.setTurn('wait');
    return [root];
  }
  private setTurn(mode: 'wait' | 'them' | 'model' | 'you' | 'done' | 'choose', line?: Said) {
    const r = this.turnRow;
    if (!r) return;
    // a choice's options take the place of hearing and saying, in the same row
    r.hear.hidden = r.mic.hidden = mode === 'choose';
    const av = (k: 'agent' | 'you' | 'pa', cls = '') => `<span class="av ${cls}">${ICON[k]}</span>`;
    r.mic.classList.remove('cue', 'on', 'ok');
    (r.mic.lastElementChild as HTMLElement).textContent = 'Say it';
    (r.hear.lastElementChild as HTMLElement).textContent = 'Hear it';
    r.hear.disabled = mode === 'wait'; r.mic.disabled = mode !== 'model' && mode !== 'you'; r.next.disabled = mode === 'wait' || mode === 'done' || mode === 'choose';
    (r.next.firstElementChild as HTMLElement).textContent = mode === 'them' ? 'Skip' : 'Next';
    if (mode === 'wait') r.state.innerHTML = `${av('agent')}<span>The conversation starts in a moment…</span>`;
    else if (mode === 'them') r.state.innerHTML = `${av('agent')}<span><b>${esc(line!.who)}</b> is speaking. Listen.</span>`;
    else if (mode === 'model') r.state.innerHTML = `${av('you')}<span><b>Your turn.</b> Listen to how it's said…</span>`;
    else if (mode === 'you') { r.state.innerHTML = `${av('you')}<span><b>Your turn.</b> Now say it aloud.</span>`; r.mic.classList.add('cue'); }
    else if (mode === 'choose') {
      r.state.innerHTML = `${av('you')}<span><b>Your turn.</b> Choose:</span>`;
      const opts = h('span', { class: 'opts', role: 'group', 'aria-label': 'Your answer' });
      line!.choose!.forEach((o, k) => { const b = h('button', { class: 'opt', type: 'button' }, esc(o.label)); b.onclick = () => this.choose(this.turnAt, k); opts.append(b); });
      r.state.append(opts);
    }
    else { r.state.innerHTML = `${av('you', 'done')}<span><b>Well done!</b> You\'ve said every line.</span>`; (r.hear.lastElementChild as HTMLElement).textContent = 'Hear it all again'; }
    r.mic.style.visibility = mode === 'done' ? 'hidden' : '';
    r.next.style.visibility = mode === 'done' || mode === 'choose' ? 'hidden' : '';
  }
  /** Line i of the conversation: the other side's said and then the next; the learner's heard and then waited on. */
  private playTurn(i: number) {
    const d = this.step.dialogue!;
    if (this.disposed) return;
    clearTimeout(this.timer); this.stopListening();
    this.turnAt = i;
    const you = d.filter(l => l.you).length;
    if (i >= d.length) {
      this.voice?.stop();
      this.setTurn('done');
      this.on.turns(you, you);
      this.on.talked();
      return;
    }
    const line = this.lineAt(i);
    // a choice not made yet: the question stays in its bubble, the options wait
    if (!line) { this.voice?.stop(); this.setTurn('choose', d[i]); this.on.turns(d.slice(0, i).filter((l, k) => l.you && this.youDone.has(k)).length, you); return; }
    if (line.move) this.on.move(line.move);
    this.showBubble(line);
    this.setTurn(line.you ? 'model' : 'them', line);
    this.on.turns(d.slice(0, i).filter((l, k) => l.you && this.youDone.has(k)).length, you);
    this.speak(line, () => {
      if (this.turnAt !== i) return;
      if (line.you) { this.youDone.add(i); this.setTurn('you', line); this.on.turns(d.slice(0, i + 1).filter((l, k) => l.you && this.youDone.has(k)).length, you); }
      else this.timer = setTimeout(() => this.playTurn(i + 1), 500);
    });
  }

  /** The line a turn says: a choice's chosen option; the other side's reply to a choice just made; null while a choice waits. */
  private lineAt(i: number): Said | null {
    const d = this.step.dialogue!, l = d[i];
    if (l.you && l.choose?.length) { const k = this.chosen.get(i), o = k === undefined ? null : l.choose[k]; return o ? { ...l, audio: o.audio, note: o.note, mood: o.mood ?? 'warm' } : null; }
    const prev = d[i - 1], k = prev?.choose?.length ? this.chosen.get(i - 1) : undefined, o = k !== undefined ? prev!.choose![k] : undefined;
    return o?.reply ? { ...l, audio: o.reply, mood: o.mood ?? l.mood } : l;
  }
  /** An option chosen at a turn: its facts kept, its line heard, then said. */
  private choose(i: number, k: number) {
    const o = this.step.dialogue?.[i]?.choose?.[k];
    if (!o) return;
    this.chosen.set(i, k);
    if (o.sets) this.on.facts(o.sets);
    // a polite answer earns its points; a curt or rude one ends the run of right answers
    const btn = this.turnRow?.state.querySelectorAll<HTMLElement>('.opt')[k] ?? null;
    if (o.points) this.on.award(o.points, btn); else this.on.miss();
    this.playTurn(i);
  }

  // ---- saying (a demo) ----
  /** A press to say something: the button listens for a moment (a demo), then says it was heard. */
  private sayIt(btn: HTMLButtonElement, then?: () => void, seconds = 1.6) {
    this.voice?.stop();
    clearTimeout(this.timer);
    btn.classList.remove('cue', 'ok'); btn.classList.add('on');
    const label = btn.querySelector('span'), was = label?.textContent;
    if (label) label.textContent = 'Listening…';
    this.listenBars(seconds);
    this.timer = setTimeout(() => {
      btn.classList.remove('on'); btn.classList.add('ok');
      if (label) label.textContent = 'Got it';
      this.timer = setTimeout(() => { if (label && was) label.textContent = was; then?.(); }, 700);
    }, seconds * 1000);
  }
  /** The strip's bars moving as a voice would (a demo of listening), for a while. */
  private listenBars(seconds: number) {
    const s = this.strip;
    if (!s) return;
    this.stopListening();
    s.lab.textContent = 'Listening… say it now'; s.demo.hidden = false;
    const w = wave(Array.from({ length: 64 }, () => .1), 34, 'you full');
    s.waves.replaceChildren(this.wvRow('You', w));
    const rects = [...w.svg.querySelectorAll('rect')], t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      if (t > seconds) { this.listening = 0; return; }
      rects.forEach((r, i) => { const v = Math.max(.06, Math.min(1, (.35 + .65 * Math.abs(Math.sin(i * .7 + t * 9) * Math.sin(i * .23 - t * 5))) * Math.min(1, t * 3, (seconds - t) * 3))), hh = v * 32; r.setAttribute('height', hh.toFixed(1)); r.setAttribute('y', ((34 - hh) / 2).toFixed(1)); });
      this.listening = requestAnimationFrame(tick);
    };
    this.listening = requestAnimationFrame(tick);
  }
  private stopListening() { cancelAnimationFrame(this.listening); this.listening = 0; }
  private wvRow(label: string, w: Wave) { const r = h('div', { class: 'wv' }); r.append(h('span', {}, esc(label)), w.svg); return r; }

  // ---- phrases ----
  /** The panel's own widgets: the list of phrases, the speech check. */
  panelWidgets(): HTMLElement[] {
    const out: HTMLElement[] = [];
    if (this.step.phrases?.length) out.push(this.phraseList());
    if (this.step.speak) out.push(this.speakWidget());
    return out;
  }
  private phraseList(): HTMLElement {
    const list = h('div', { class: 'phrases', role: 'list' }), heard = this.state.heard?.[this.step.id] ?? [];
    for (const p of this.step.phrases!) {
      const text = this.text(p.audio);
      if (!text) continue;
      const row = h('div', { class: `ph${heard.includes(p.audio) ? ' heard' : ''}`, role: 'listitem' });
      const play = h('button', { class: 'play', type: 'button', 'aria-label': `Hear “${shown(text)}”` }, `${ICON.play}<svg class="ring" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="21.5"/></svg><span class="done">${ICON.check}</span>`);
      const txt = h('div', { class: 'txt' }, `${p.instead ? `<s>${esc(p.instead)}</s>` : ''}<span><b>${esc(shown(text))}</b>${p.ipa ? ` <span class="ipa">${esc(p.ipa)}</span>` : ''}</span>`);
      const mic = h('button', { class: 'mic', type: 'button', 'aria-label': `Say “${shown(text)}” (a demo)`, title: 'Say it aloud (a demo: nothing is recorded)' }, ICON.mic);
      play.onclick = () => this.playPhrase(p);
      mic.onclick = () => { this.pick(p); this.sayIt(mic, () => this.tried(p)); };
      row.append(play, txt, mic);
      list.append(row);
      this.rows.set(p.audio, { row, ring: play.querySelector('circle')!, mic });
    }
    return list;
  }
  /** A phrase made the one the strip shows (its words, sounds, note and waveform), unplayed. */
  private pick(p: Phrase): { spans: HTMLSpanElement[]; times: [number, number][]; model: Wave } | null {
    const s = this.strip, text = this.text(p.audio);
    if (!s || !text) return null;
    this.rows.forEach((r, id) => r.row.classList.toggle('now', id === p.audio));
    s.line.replaceChildren();
    const spans = wordsOf(shown(text), s.line);
    if (p.ipa) s.line.append(h('span', { class: 'ipa' }, esc(p.ipa)));
    s.note.innerHTML = p.note ? rich(p.note) : '';
    const model = wave(this.voice?.peaks(p.audio, 64) ?? [], 34);
    s.waves.replaceChildren(this.wvRow('Model', model));
    s.lab.textContent = 'Native speaker'; s.demo.hidden = true;
    return { spans, times: this.voice?.wordTimes(p.audio) ?? [], model };
  }
  private playPhrase(p: Phrase) {
    this.stopListening();
    const picked = this.pick(p), r = this.rows.get(p.audio);
    if (!picked || !this.voice) return;
    const C = 2 * Math.PI * 21.5;
    // one ring turns at a time: one cut short by this one is put back
    this.rows.forEach(x => { x.row.classList.remove('playing'); x.ring.style.strokeDashoffset = String(C); });
    r?.row.classList.add('playing');
    this.strip!.line.classList.add('playing');
    // heard once it is nine tenths through: a phrase the next one cuts at its last syllable still counts
    let counted = false;
    const heard = () => { if (counted) return; counted = true; r?.row.classList.add('heard'); this.on.heard(p.audio); };
    this.voice.play(p.audio, {
      rate: this.rate,
      tick: (t, len) => { light(picked.spans, picked.times, t); picked.model.set(t / len); if (r) r.ring.style.strokeDashoffset = String(C * (1 - t / len)); if (t / len >= .9) heard(); },
      end: () => {
        this.strip?.line.classList.remove('playing');
        if (r) { r.ring.style.strokeDashoffset = String(C); r.row.classList.remove('playing'); }
        heard();
      },
    });
  }
  /** After a phrase is said (a demo): the try beside the model, and a word that it was clear. */
  private tried(p: Phrase) {
    const s = this.strip;
    if (!s) return;
    const peaks = this.voice?.peaks(p.audio, 64) ?? [], model = wave(peaks, 34, 'full'), mine = wave(tryPeaks(peaks), 34, 'you full');
    s.waves.replaceChildren(this.wvRow('Model', model), this.wvRow('You', mine));
    s.lab.textContent = 'Your try'; s.demo.hidden = false;
    s.note.innerHTML = '<b>Sample feedback (demo).</b> Compare your try with the model.';
  }
  private makeStrip() {
    const el = h('div', { class: 'strip' });
    const top = h('div', { class: 'top' }), lab = h('span', { class: 'lab' }, 'Tap ▶ to hear a native speaker'), demo = h('span', { class: 'demo', hidden: true, title: 'Speech is not analysed in this demo' }, 'DEMO');
    const slow = h('button', { class: 'mini', type: 'button', 'aria-pressed': 'false', title: 'Play slower' }, 'Slow');
    slow.onclick = () => { this.rate = this.rate < 1 ? 1 : .75; slow.setAttribute('aria-pressed', String(this.rate < 1)); };
    top.append(lab, demo, slow);
    const line = h('p', { class: 'line' }), waves = h('div', { class: 'waves' }), note = h('p', { class: 'note' });
    el.append(top, line, waves, note);
    this.view.append(el); this.over.push(el);
    this.strip = { el, lab, demo, line, waves, note, slow };
    const first = this.step.phrases?.[0] ?? (this.step.speak && { audio: this.step.speak.audio });
    if (first) { this.pick(first); this.strip.lab.textContent = this.step.speak ? 'Native speaker' : 'Tap ▶ to hear a native speaker'; }
  }

  // ---- the speech check (a demo) ----
  private speakWidget(): HTMLElement {
    const s = this.step.speak!, box = h('div', { class: 'speak' });
    const target = h('p', { class: 'target' }), spans = wordsOf(this.text(s.audio), target);
    const row = h('div', { class: 'row' });
    const rec = h('button', { class: 'rec', type: 'button', 'aria-label': 'Record yourself (a demo)' }, ICON.mic);
    const col = h('div', { class: 'col' }), label = h('span', { class: 'label' }, 'Press the microphone and say it');
    const hear = h('button', { class: 'secondary', type: 'button' }, `${ICON.speaker}<span>Hear the model</span>`);
    hear.onclick = () => this.playModel();
    col.append(label, hear); row.append(rec, col);
    const result = h('div', { class: 'result', 'aria-live': 'polite' });
    result.innerHTML = `<div class="score"><svg viewBox="0 0 62 62" aria-hidden="true"><circle class="bg" cx="31" cy="31" r="27"/><circle class="fg" cx="31" cy="31" r="27"/></svg><b>–</b></div><p class="say-tip">Your score and a tip show here.</p>`;
    result.append(h('span', { class: 'demo', title: 'A demo: in the full course a speech engine scores this' }, 'DEMO'));
    box.append(target, row, result);
    this.speakBox = { rec, label, result, spans, fg: result.querySelector('.fg')!, num: result.querySelector('.score b')!, tip: result.querySelector('.say-tip')! };
    rec.onclick = () => this.record();
    return box;
  }
  private playModel() {
    const s = this.step.speak!, picked = this.pick({ audio: s.audio });
    if (!picked || !this.voice) return;
    this.strip!.line.classList.add('playing');
    this.voice.play(s.audio, { rate: this.rate, tick: (t, len) => { light(picked.spans, picked.times, t); picked.model.set(t / len); }, end: () => this.strip?.line.classList.remove('playing') });
  }
  private record() {
    const b = this.speakBox, s = this.step.speak!;
    if (!b || b.rec.classList.contains('on')) return;
    this.voice?.stop(); clearTimeout(this.timer);
    const len = (this.lesson.audio?.[s.audio]?.seconds ?? 2) + 1;
    b.rec.classList.add('on'); b.label.textContent = 'Listening… say it now';
    b.spans.forEach(x => x.classList.remove('good', 'close'));
    b.result.classList.remove('on'); b.num.textContent = '–'; b.fg.style.strokeDashoffset = '169.6';
    b.tip.textContent = 'Your score and a tip show here.';
    this.listenBars(len);
    this.timer = setTimeout(() => {
      b.rec.classList.remove('on'); b.label.textContent = 'Press to try again';
      const close = new Set(s.close ?? []);
      b.spans.forEach((x, i) => x.classList.add(close.has(i) ? 'close' : 'good'));
      b.result.classList.add('on');
      const C = 2 * Math.PI * 27; b.fg.style.strokeDashoffset = String(C * (1 - s.score / 100));
      const t0 = performance.now(), count = (now: number) => { const k = Math.min(1, (now - t0) / 900); b.num.textContent = String(Math.round(s.score * (1 - Math.pow(1 - k, 3)))); if (k < 1 && !this.disposed) requestAnimationFrame(count); };
      requestAnimationFrame(count);
      b.tip.innerHTML = s.tip ? rich(s.tip) : '<strong>Great!</strong> Clear and natural.';
      const st = this.strip;
      if (st) {
        const peaks = this.voice?.peaks(s.audio, 64) ?? [];
        st.waves.replaceChildren(this.wvRow('Model', wave(peaks, 34, 'full')), this.wvRow('You', wave(tryPeaks(peaks), 34, 'you full')));
        st.lab.textContent = 'Your try against the model'; st.demo.hidden = false;
        st.note.innerHTML = s.tip ? rich(s.tip) : '';
      }
      this.on.spoke();
    }, len * 1000);
  }

  // ---- the ticket ----
  private makeTicket() {
    const t = this.step.ticket!, facts = this.state.facts ?? {};
    const el = h('div', { class: 'ticket', role: 'img' });
    const fields = t.fields.map(f => {
      const v = f.value ?? facts[f.fact ?? ''] ?? '—', changed = !!f.was && v !== f.was && v !== '—';
      return `<div><span>${esc(f.label)}</span><b class="${changed ? 'new' : ''}">${changed ? `<s>${esc(f.was!)}</s>` : ''}${esc(v)}</b></div>`;
    }).join('');
    const end = (p?: [string, string]) => p ? `<div><b>${esc(p[0])}</b><span>${esc(p[1])}</span></div>` : '<div></div>';
    el.innerHTML = `<div class="tk-main"><div class="tk-head"><span>${esc(t.title)}</span>${ICON.plane}</div><div class="tk-route">${end(t.from)}<i>${ICON.plane}</i>${end(t.to)}</div><div class="tk-fields">${fields}</div></div><div class="tk-stub"><i></i></div>${t.stamp ? `<div class="tk-stamp">${esc(t.stamp)}</div>` : ''}`;
    el.setAttribute('aria-label', `${t.title}: ${t.fields.map(f => `${f.label} ${f.value ?? facts[f.fact ?? ''] ?? 'not yet'}`).join(', ')}${t.stamp ? `. ${t.stamp}` : ''}`);
    // over the picture, right of a split step's panel, low: what the photo shows stays above it
    const g = this.geo, left = this.step.layout === 'split' ? g.panel + (g.w - g.panel - 412) / 2 : (g.w - 412) / 2;
    // an immersive frame shows it a little smaller, low in the picture's right corner, so the photo shows above it
    const k = g.panel > CARD_GEO.panel ? .86 : 1;
    el.style.left = `${Math.round(k < 1 ? g.w - 412 - 26 : left)}px`;
    if (k < 1) el.style.transform = `rotate(-2deg) scale(${k})`;
    this.view.append(el); this.over.push(el);
    el.style.top = `${Math.round(g.h - (el.offsetHeight || 210) - (k < 1 ? 26 : 30))}px`;
  }

  /** After each frame: the bubble placed by its speaker (or the learner's own, low on the right). */
  frame(anchor: (on: string, name: string) => [number, number] | null) {
    const g = this.geo, top = g.top + 14, minX = this.step.layout === 'split' ? g.panel + 16 : 16;
    const dock = this.view.querySelector<HTMLElement>('.dock'), floor = dock && this.step.layout === 'lab' ? dock.offsetTop - 14 : g.h - 16;
    // the learner's own bubble in a live conversation: low on the right, over the dock
    const yb = this.youBubble;
    if (yb) { yb.style.transform = `translate(${Math.round(g.w - yb.offsetWidth - 24)}px, ${Math.round(floor - yb.offsetHeight - 10)}px)`; yb.style.setProperty('--tail', `${Math.round(yb.offsetWidth - 44)}px`); yb.classList.add('placed'); }
    const b = this.bubble;
    if (!b) return;
    // measured at its own width (a side placement narrows it again below)
    b.el.style.maxWidth = '';
    const w = b.el.offsetWidth, hh = b.el.offsetHeight, roof = yb ? Math.min(floor, floor - yb.offsetHeight - 24) : floor;
    let x: number, y: number, tail: number | null = null;
    if (b.line.you) { x = g.w - w - 24; y = floor - hh - 10; tail = w - 44; }
    else {
      const sp = this.step.speaker, p = sp ? anchor(sp.on, sp.anchor) : null, below = sp?.below ? anchor(sp.on, sp.below) : null;
      const room = p ? p[0] - 20 - minX : 0;
      b.el.classList.remove('side', 'up');
      if (p && sp?.side === 'left' && room >= 250 && p[1] > top) {
        // beside the speaker, on the left, its tail pointing at her: a bubble over a face would hide it
        b.el.style.maxWidth = `${Math.min(380, room)}px`;
        const w2 = b.el.offsetWidth, h2 = b.el.offsetHeight;
        x = p[0] - w2 - 20; y = Math.max(top, Math.min(roof - h2, p[1] - h2 / 2));
        b.el.classList.add('side'); b.el.style.setProperty('--tail-y', `${Math.round(Math.max(18, Math.min(h2 - 18, p[1] - y)))}px`);
        tail = 0;
      } else if (below && below[1] > top && below[1] < roof - 40) {
        // no room beside the face: under the chin, its tail pointing up at her
        x = Math.max(minX, Math.min(g.w - w - 16, below[0] - w / 2)); y = Math.min(roof - hh, below[1] + 12);
        b.el.classList.add('up'); tail = Math.max(22, Math.min(w - 22, below[0] - x));
      } else if (p && sp?.side === 'on') {
        // on a point of the picture (an empty strip of a screen, the base of the scales), no tail
        x = Math.max(minX, Math.min(g.w - w - 16, p[0] - w / 2)); y = Math.max(top, Math.min(roof - hh, p[1] - hh / 2));
      } else if (p && p[0] > minX && p[0] < g.w && p[1] > top && p[1] < g.h) {
        x = Math.max(minX, Math.min(g.w - w - 16, p[0] - w / 2)); y = Math.max(top, Math.min(roof - hh, p[1] - hh - 16));
        if (p[1] - (y + hh) > 2 && p[1] - (y + hh) < 70) tail = Math.max(22, Math.min(w - 22, p[0] - x));
      } else { x = (minX + g.w - 16 - w) / 2; y = top + 4; }
    }
    b.el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    b.el.classList.toggle('notail', tail === null);
    if (tail !== null) b.el.style.setProperty('--tail', `${Math.round(tail)}px`);
    b.el.classList.add('placed');
  }

  // ---- a live conversation (Step.talk): the learner types, Claude plays the other side (tools/lesson-talk.ts) ----
  /** The tasks as a card on the picture, ticked as they are done. */
  private makeGoals() {
    const t = this.step.talk!, el = h('div', { class: 'goals2', role: 'list', 'aria-label': 'Your tasks' });
    el.append(h('p', { class: 'gl' }, `${ICON.spark}<span>Your tasks</span><span class="ai" title="Claude Haiku plays ${esc(t.who)}">Live AI</span>`));
    for (const g of t.goals) el.append(h('p', { class: 'gi', role: 'listitem', 'data-id': g.id }, `<span class="box">${ICON.check}</span><span>${esc(g.text)}</span>`));
    this.view.append(el); this.over.push(el);
    this.live = { input: null as unknown as HTMLInputElement, send: null as unknown as HTMLButtonElement, goals: el };
  }
  /** The dock's row for typing: suggestions to start from, the line, the microphone (a demo), Send. */
  private liveRow(): HTMLElement {
    const t = this.step.talk!, root = h('div', { class: 'live2' }), chips = h('div', { class: 'sugg', role: 'group', 'aria-label': 'Ideas' });
    const form = h('form', { class: 'say-form' });
    const input = h('input', { type: 'text', maxlength: '240', placeholder: `Type what you'd say to ${t.who.split(',')[0]}…`, 'aria-label': 'What you say', autocomplete: 'off', spellcheck: 'true' });
    const mic = h('button', { class: 'mini mic', type: 'button', title: 'Speak (a demo: it writes a suggestion for you)', 'aria-label': 'Speak (demo)' }, ICON.mic);
    const send = h('button', { class: 'primary', type: 'submit' }, `<span>Send</span>${ICON.next}`);
    // no backend (an export with live conversations off): the tasks' own lines to pick, the answers written in the lesson
    if (!this.on.talkUrl()) {
      for (const g of t.goals) if (g.model) { const b = h('button', { class: 'sug', type: 'button', 'data-id': g.id }, esc(g.model)); b.onclick = () => void this.send(g.model!); chips.append(b); }
      input.disabled = true; input.placeholder = 'Live chat is off in this copy: pick a line above';
      mic.hidden = true; send.hidden = true;
    }
    // a suggestion that ends in “…” is a start to finish in one's own words: it fills in its start only
    else for (const sug of t.suggestions ?? []) { const b = h('button', { class: 'sug', type: 'button' }, esc(sug)); b.onclick = () => { input.value = /…\??$/.test(sug) ? `${sug.replace(/…\??$/, '')} ` : sug; input.focus(); }; chips.append(b); }
    mic.onclick = () => { const next = (t.suggestions ?? []).find(x => !/…\??$/.test(x) && !this.history.some(hh => hh.text === x)); this.sayIt(mic, () => { if (next) { input.value = next; input.focus(); } }, 1.2); };
    // what is typed is the learner's: no key of the lesson or the page acts on it
    input.addEventListener('keydown', e => e.stopPropagation());
    form.onsubmit = e => { e.preventDefault(); void this.send(input.value); };
    form.append(input, mic, send);
    root.append(chips, form);
    if (this.live) { this.live.input = input; this.live.send = send; this.live.form = form; }
    return root;
  }
  /** The character's first line: a recorded one when the lesson has it, else said by the browser's voice. */
  private opening() {
    const t = this.step.talk!;
    if (this.lesson.audio?.[t.opening]) { const line: Said = { audio: t.opening, who: t.who, mood: 'warm' }; this.showBubble(line); this.speak(line); this.history = []; return; }
    this.liveBubble(t.opening, t.who, 'warm');
  }
  /** The other side's bubble with words of its own (not a recorded line), said by the browser's voice as they light. */
  private liveBubble(text: string, who: string, mood: 'warm' | 'neutral' | 'cool', typing = false) {
    this.bubble?.el.remove();
    const face = mood === 'warm' ? `<span class="mood warm">${ICON.warm}</span>` : mood === 'cool' ? `<span class="mood cool">${ICON.cool}</span>` : '';
    const el = h('div', { class: 'say live', role: 'group', 'aria-label': `${who} says` });
    const head = h('div', { class: 'who' }, `<span class="av">${ICON.agent}</span><span class="name">${esc(who)}</span>${face}`);
    const replay = h('button', { class: 'mini', type: 'button', title: 'Hear it again', 'aria-label': 'Hear it again' }, ICON.speaker);
    head.append(replay);
    const words = h('p', { class: 'words' });
    if (typing) words.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    const spans = typing ? [] : wordsOf(text, words);
    el.append(head, words);
    this.view.append(el); this.over.push(el);
    this.bubble = { el, line: { audio: '', who }, spans, times: [], wave: null, words };
    replay.onclick = () => this.speakLive(text, spans, el);
    if (!typing) this.speakLive(text, spans, el);
    this.on.redraw();
  }
  /** The learner's typed line in its bubble, with the coach's word on it once there is one. */
  private youLine(text: string) {
    this.youBubble?.remove();
    const el = h('div', { class: 'say you live' }, `<div class="who"><span class="av">${ICON.you}</span><span class="name">You</span></div><p class="words">${esc(text)}</p>`);
    this.view.append(el); this.over.push(el); this.youBubble = el;
    this.on.redraw();
  }
  private coachOn(correction: string | null, better: string | null) {
    const yb = this.youBubble;
    if (!yb) return;
    yb.querySelector('.coach')?.remove();
    const ok = !correction && !better;
    // the better sentence once: not again after a correction that already quotes it
    const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();
    const quoted = !!correction && !!better && norm(correction).includes(norm(better));
    yb.append(h('p', { class: `coach ${ok ? 'ok' : 'warn'}` }, ok ? `${ICON.check}<span>Natural English.</span>` : `<span>${correction ? esc(correction) : ''}${better && !quoted ? `${correction ? ' ' : ''}Try: “${esc(better)}”` : ''}</span>`));
    this.on.redraw();
  }
  /** A line sent: the other side typing, then its answer said, the coach's word, the tasks ticked. */
  private async send(text: string) {
    const t = this.step.talk!, said = text.trim(), url = this.on.talkUrl(), live = this.live;
    if (!said || this.busy || this.disposed || !live) return;
    this.busy = true; live.input.value = ''; live.send.disabled = true;
    this.youLine(said);
    this.liveBubble('', t.who, 'neutral', true);
    try {
      type Answer = { reply?: string; mood?: 'warm' | 'neutral' | 'cool'; correction?: string | null; better?: string | null; met?: string[]; done?: boolean; error?: string };
      let j: Answer;
      if (url) {
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ step: this.step.id, history: this.history, input: said }) });
        j = await res.json() as Answer;
        if (this.disposed) return;
        if (!res.ok || !j.reply) throw new Error(j.error ?? res.statusText);
      } else {
        // no backend: the answer written for the task picked
        await new Promise(r => { this.timer = setTimeout(r, 650); });
        if (this.disposed) return;
        const g = t.goals.find(x => x.model === said) ?? t.goals.find(x => !this.met.has(x.id));
        j = { reply: g?.answer ?? 'Of course.', mood: 'warm', met: g ? [g.id] : [] };
        live.form?.parentElement?.querySelector<HTMLButtonElement>(`.sug[data-id="${CSS.escape(g?.id ?? '')}"]`)?.setAttribute('disabled', '');
      }
      const reply = j.reply ?? '';
      this.history.push({ who: 'you', text: said }, { who: 'them', text: reply });
      this.coachOn(j.correction ?? null, j.better ?? null);
      if (!j.correction && !j.better) this.on.award(5, this.youBubble); else this.on.miss();
      this.liveBubble(reply, t.who, j.mood ?? 'neutral');
      for (const id of j.met ?? []) if (!this.met.has(id)) { this.met.add(id); const el = live.goals.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`); el?.classList.add('done'); this.on.award(15, el); }
      if (j.done || t.goals.every(g => this.met.has(g.id))) { this.finished = true; live.input.disabled = true; live.input.placeholder = 'All done: well done!'; this.on.talked(); }
    } catch (e) {
      if (!this.disposed) this.liveBubble(`Sorry, I didn't catch that. (${(e as Error).message})`, t.who, 'neutral');
    } finally { this.busy = false; if (live.send) live.send.disabled = this.finished; live.form?.querySelectorAll<HTMLButtonElement>('.mini').forEach(m => { m.disabled = this.finished; }); }
  }
  /** Words said by the browser's own voice (a British one where it has one), lit as they are said; silent, lit on a clock. */
  private speakLive(text: string, spans: HTMLSpanElement[], el: HTMLElement) {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    el.classList.add('playing');
    const done = () => { el.classList.remove('playing'); spans.forEach(s => s.classList.add('on')); };
    const words = text.split(/\s+/).filter(Boolean), starts: number[] = [];
    let at = 0; for (const w of words) { at = text.indexOf(w, at); starts.push(at); at += w.length; }
    const litTo = (k: number) => spans.forEach((s, i) => { s.classList.toggle('on', i <= k); s.classList.toggle('now', i === k); });
    if (!synth || this.on.muted()) {
      let k = 0; const step = () => { if (this.disposed || k >= spans.length) { done(); return; } litTo(k++); this.timer = setTimeout(step, 230 + words[k - 1].length * 28); };
      step(); return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text), voices = synth.getVoices();
    const pref = ['Kate', 'Serena', 'Martha', 'Stephanie', 'Google UK English Female', 'Libby', 'Sonia', 'Daniel'];
    u.voice = voices.find(v => v.lang.startsWith('en-GB') && pref.some(p => v.name.includes(p))) ?? voices.find(v => v.lang.startsWith('en-GB')) ?? voices.find(v => v.lang.startsWith('en')) ?? null;
    u.lang = 'en-GB'; u.rate = this.rate < 1 ? .85 : 1;
    u.onboundary = e => { let k = 0; while (k + 1 < starts.length && starts[k + 1] <= e.charIndex) k++; litTo(k); };
    u.onend = done; u.onerror = done;
    synth.speak(u);
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.timer); this.stopListening();
    this.voice?.stop();
    if (this.step.talk) try { window.speechSynthesis?.cancel(); } catch { /* none */ }
    this.over.forEach(e => e.remove()); this.over = [];
  }
}

/** Copy with **key terms** in bold. */
const rich = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
