// An editorial lesson (Lesson.chrome "editorial"): warm-ivory cards over full photographs, a 16:9 card. Its own top bar
// (the step, the flight path as the rail, the boarding countdown, the seat once it is the learner's) and a paper
// boarding pass that stays from step to step and fills in as the learner earns it (a seat changed, a time stamped,
// directions written in, CLEARED TO BOARD). Each step lays out one of a few editorial layouts (Step.ed.kind) and runs
// its task: a briefing, spotting and naming things, an announcement to catch, polite requests to build, a request to
// say, a bag to repack, a reply to choose and say, a live conversation, the recap. Speaking comes first: the
// microphone is the main control, typing and skipping are quieter. Saying is a demo (nothing is listened to); the
// live conversation is real (tools/lesson-talk.ts). No points, no streaks: what the learner earns is on the pass.
import { flyPicture } from './chrome.ts';
import { STAGE } from './size.ts';
import { esc, h } from './tools.ts';
import type { Ed, EdLine, Lesson, State, Step } from './types.ts';
import type { Voice } from './voice.ts';

/** The card is 960 × 540; the bar takes the top 68 px and the photo the rest. */
export const ED_SIZE = { w: 960, h: 540, bar: 68 };
export const ED_GEO = { x: 0, y: ED_SIZE.bar, w: 960, h: ED_SIZE.h - ED_SIZE.bar, panel: 0, top: 0 };

// a stamp's ink, worn: a noise mask that eats a little of it
const WORN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="80"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.05"/></filter><rect width="220" height="80" filter="url(#n)"/></svg>')}")`;

export const ED_CSS = `
.stage.editorial { --font: "Lesson DM Sans", "DM Sans", -apple-system, system-ui, sans-serif; height: 540px; border: 0; border-radius: 16px; background: #F4F1E9; box-shadow: 0 24px 64px rgba(40, 34, 20, .22); color: #16242C; }
.stage.editorial > .head, .stage.editorial > .seam { display: none !important; }
.stage.editorial .view { left: 0; top: ${ED_SIZE.bar}px; width: 960px; height: ${ED_SIZE.h - ED_SIZE.bar}px; border-radius: 0 0 16px 16px; background: #D9D3C6; }
.stage.editorial .pins svg { width: 960px; height: ${ED_SIZE.h - ED_SIZE.bar}px; }
.stage.editorial .pins line { stroke: #F4F1E9; stroke-width: 1.5; }
.stage.editorial .pin-dot { width: 11px; height: 11px; margin: -5.5px 0 0 -5.5px; background: #F4F1E9; box-shadow: 0 0 0 2.5px #3E5961, 0 2px 8px rgba(0, 0, 0, .35); }
.stage.editorial .pin-label { min-height: 30px; padding: 5px 13px; gap: 0; border: 0; background: #F4F1E9; box-shadow: 0 1px 2px rgba(30, 26, 16, .12), 0 8px 22px rgba(30, 26, 16, .22); font: 500 15.5px/19px var(--font); letter-spacing: 0; color: #16242C; cursor: default; }
.stage.editorial .pin-label .i { display: none; }
.stage.editorial .pin-label:hover { transform: none; }
.stage.editorial .pin-label.wrongpin { background: #F6DCCF; }
.stage.editorial :focus-visible { outline: 2px solid #46616A; outline-offset: 2px; }
.stage.editorial [hidden] { display: none !important; }

.ed-bar { position: absolute; z-index: 9; left: 0; top: 0; width: 100%; height: ${ED_SIZE.bar}px; display: flex; align-items: center; gap: 14px; padding: 0 26px 0 42px; background: #F4F1E9; border-radius: 16px 16px 0 0; box-shadow: 0 1px 0 rgba(60, 50, 30, .07), 0 8px 22px rgba(60, 50, 30, .13); }
.ed-step { flex: none; height: 36px; padding: 0 19px; border-radius: 18px; background: #7E9AA0; color: #0E222C; font: 500 16.5px/36px var(--font); white-space: nowrap; }
.ed-route { position: absolute; left: 322px; top: 0; height: ${ED_SIZE.bar}px; display: flex; align-items: center; gap: 10px; font: 500 16.5px/1 var(--font); color: #1F3540; letter-spacing: .01em; }
.ed-track { --at: 10%; position: relative; flex: none; width: 190px; height: 30px; }
.ed-track::before, .ed-track .done { content: ''; position: absolute; left: 0; right: 0; top: 13.5px; height: 3px; background: radial-gradient(circle, currentColor 1.1px, transparent 1.45px) 0 50% / 6.6px 3px repeat-x; }
.ed-track::before { color: #BBBEB7; }
.ed-track .done { right: auto; width: var(--at); color: #3A4E56; transition: width 750ms cubic-bezier(.4, 0, .2, 1); }
.ed-plane { position: absolute; top: 2px; left: var(--at); width: 26px; height: 26px; margin-left: -13px; color: #22383F; transition: left 750ms cubic-bezier(.4, 0, .2, 1); pointer-events: none; }
.ed-stops { position: absolute; inset: 0 -8px; display: flex; justify-content: space-between; }
.ed-stops button { width: 16px; height: 30px; padding: 0; border: 0; background: none; cursor: pointer; }
.ed-stops button:disabled { cursor: default; }
.ed-pills { flex: none; margin-left: auto; display: flex; align-items: center; gap: 10px; }
.ed-clock { height: 36px; padding: 0 19px; border-radius: 18px; background: #DBC39A; color: #2A2418; font: 500 16.5px/36px var(--font); font-variant-numeric: tabular-nums; white-space: nowrap; transition: background 400ms; }
.ed-clock.now { background: #A8BCAA; color: #12251A; }
.ed-seat { height: 36px; padding: 0 15px; border-radius: 18px; background: #FBFAF6; box-shadow: inset 0 0 0 1px #DCD5C7; color: #1E2C34; font: 500 16px/36px var(--font); white-space: nowrap; }
.ed-seat[hidden] { display: none; }
.ed-seat.new { animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }
.ed-sound { flex: none; width: 38px; height: 38px; padding: 0; border: 0; border-radius: 19px; background: none; color: #1D333D; display: grid; place-items: center; cursor: pointer; }
.ed-sound svg { width: 25px; height: 25px; }

.ed-card { position: absolute; z-index: 4; border-radius: 14px; background: #FFFFFF; color: #16242C; box-shadow: 0 1px 2px rgba(40, 34, 20, .08), 0 14px 34px rgba(40, 34, 20, .2); padding: 16px 20px 18px; }
.ed-card.sand { background: #F1EADA; }
.ed-card.paper { background: #F2EDE1; }
.ed-label { margin: 0; display: flex; align-items: center; gap: 7px; min-height: 22px; font: 600 12.5px/17px var(--font); letter-spacing: .03em; text-transform: uppercase; color: #22343D; }
.ed-label b { font-weight: 600; }
.ed-label .rep { flex: none; width: 24px; height: 24px; margin: -1px 0; padding: 0; border: 0; border-radius: 6px; background: none; color: #9BA5A8; cursor: pointer; display: grid; place-items: center; }
.ed-label .rep svg { width: 18px; height: 18px; }
.ed-label .rep:hover { color: #46616A; }
.ed-label .count { margin-left: auto; color: #6D7A80; letter-spacing: .04em; }
.ed-line { margin: 8px 0 0; font: 400 21px/28px var(--font); color: #16242C; transition: opacity 140ms; }
.ed-line.swap { opacity: 0; }
.ed-line .w { transition: color 120ms; }
.ed-line.playing .w { color: #9EA8AC; }
.ed-line.playing .w.on { color: #16242C; }
.ed-line .mark { text-decoration: underline 2px #A9C2A6; text-underline-offset: 7px; text-decoration-skip-ink: none; }
.ed-line .hl, .ed-phrase .hl, .ed-coach .hl { background: #D3EDDB; border-radius: 4px; box-shadow: 0 0 0 2px #D3EDDB; }
.ed-line .warn { background: #F5D3C4; border-radius: 4px; box-shadow: 0 0 0 2px #F5D3C4; }
.ed-dots { display: inline-flex; gap: 4px; margin-left: 4px; vertical-align: middle; }
.ed-dots i { width: 6px; height: 6px; border-radius: 50%; background: #8A969B; animation: ed-dot 1s infinite; }
.ed-dots i:nth-child(2) { animation-delay: .15s; } .ed-dots i:nth-child(3) { animation-delay: .3s; }
.ed-line .filler { color: #16242C; animation: ed-think 1.4s ease-in-out infinite; }
@keyframes ed-think { 50% { opacity: .62; } }

.ed-face { position: absolute; z-index: 5; width: 84px; height: 84px; border-radius: 50%; background-color: #D9D3C6; background-repeat: no-repeat; box-shadow: 0 0 0 3px #FFFFFF, 0 10px 26px rgba(30, 26, 16, .3); }

.ed-phrase { margin: 13px 0 0; padding: 9px 13px 11px; border-radius: 8px; background: #BFCDBB; font: 400 21px/28px var(--font); color: #13222A; transition: background 300ms; }
.ed-phrase.big { font-size: 26px; line-height: 32px; }
.ed-phrase .ipa { margin-left: 8px; font-size: 16px; color: #3F5546; }
.ed-phrase input { width: 100%; height: 30px; padding: 0; border: 0; background: none; font: 400 20px/28px var(--font); color: #13222A; outline: none; }
.ed-phrase input::placeholder { color: #5E7062; }
.ed-microw { margin-top: 14px; display: flex; align-items: center; gap: 12px; min-height: 42px; }
.ed-mic { flex: none; position: relative; width: 42px; height: 42px; padding: 0; border: 0; border-radius: 50%; background: #102C43; color: #fff; display: grid; place-items: center; cursor: pointer; box-shadow: 0 6px 16px rgba(16, 44, 67, .32); transition: transform 150ms, box-shadow 150ms, background 200ms; }
.ed-mic svg { width: 19px; height: 19px; }
.ed-mic:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 9px 20px rgba(16, 44, 67, .38); }
.ed-mic.cue::after, .ed-mic.on::after { content: ''; position: absolute; inset: -5px; border-radius: 50%; border: 1.5px solid rgba(70, 97, 106, .3); animation: ed-ring 1.8s ease-out infinite; }
.ed-mic.on { background: #2B5367; }
.ed-mic.on::after { border-color: #7E9AA0; animation-duration: .9s; }
.ed-mic.ok { background: #557A5E; }
.ed-mic:disabled { opacity: .4; cursor: default; box-shadow: none; }
.ed-miclab { font: 400 17px/22px var(--font); color: #16242C; white-space: nowrap; }
.ed-wave { display: inline-flex; align-items: center; gap: 3px; height: 24px; }
.ed-wave i { width: 3px; height: 4px; border-radius: 2px; background: #46616A; }
.ed-link { margin-left: auto; padding: 4px 0; border: 0; background: none; font: 400 16px/20px var(--font); color: #857D69; text-decoration: underline; text-underline-offset: 4px; text-decoration-color: rgba(133, 125, 105, .55); cursor: pointer; white-space: nowrap; }
.ed-link:hover { color: #46616A; }
.ed-link[hidden] { display: none; }
.ed-demo { margin-left: 2px; padding: 1px 6px; border-radius: 5px; background: rgba(22, 36, 44, .07); font: 600 10px/16px var(--font); letter-spacing: .08em; color: #6D7A80; }

.ed-primary { flex: none; height: 40px; padding: 0 19px; border: 0; border-radius: 20px; background: #133245; color: #fff; font: 500 16px/1 var(--font); display: inline-flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; box-shadow: 0 6px 16px rgba(19, 50, 69, .28); transition: transform 150ms, box-shadow 150ms; }
.ed-primary svg { width: 17px; height: 17px; }
.ed-primary:hover { transform: translateY(-1px); box-shadow: 0 9px 20px rgba(19, 50, 69, .34); }
.ed-primary.ready { animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }
.ed-secondary { flex: none; height: 40px; padding: 0 17px; border-radius: 20px; border: 1.5px solid #1D384B; background: transparent; color: #16242C; font: 500 16px/1 var(--font); cursor: pointer; }
.ed-status { margin: 12px 0 0; display: flex; gap: 8px; align-items: flex-start; font: 400 15.5px/21px var(--font); color: #24402C; }
.ed-status b, .ed-status strong { font-weight: 600; }
.ed-status.warn { color: #7E3A20; }
.ed-status[hidden] { display: none; }
.ed-status svg { flex: none; width: 18px; height: 18px; margin-top: 1.5px; }
.ed-foot { margin-top: 14px; display: flex; align-items: center; gap: 12px; }
.ed-foot[hidden] { display: none; }

.ed-pass { position: absolute; z-index: 5; display: grid; grid-template-columns: 1fr 34px; border-radius: 12px; background: #F5F1E7; color: #16242C; box-shadow: 0 1px 2px rgba(40, 34, 20, .1), 0 16px 38px rgba(40, 34, 20, .24); transition: opacity 240ms, transform 240ms; }
.ed-pass[hidden] { display: none; }
.ed-pass.away { opacity: 0; transform: translateY(-8px); }
.ed-pass .pp-main { position: relative; min-width: 0; padding: 11px 12px 12px 15px; }
.ed-pass .pp-stub { position: relative; border-left: 2px dashed #BFB9A9; -webkit-mask: radial-gradient(circle at 100% 50%, transparent 3.6px, #000 4.2px) 0 0 / 100% 12px repeat-y; mask: radial-gradient(circle at 100% 50%, transparent 3.6px, #000 4.2px) 0 0 / 100% 12px repeat-y; }
.ed-pass .pp-stub::before, .ed-pass .pp-stub::after { content: ''; position: absolute; left: -8px; width: 14px; height: 14px; border-radius: 50%; background: rgba(80, 82, 74, .5); }
.ed-pass .pp-stub::before { top: -7px; } .ed-pass .pp-stub::after { bottom: -7px; }
.ed-pass .pp-title { margin: 0; font: 600 22.5px/27px var(--font); white-space: nowrap; }
.ed-pass .pp-grid { display: grid; grid-template-columns: 1fr auto; gap: 0 14px; margin-top: 6px; }
.ed-pass .pp-grid > div + div { padding-left: 13px; border-left: 1.5px dotted #B9B3A2; }
.ed-pass .pp-k { display: block; font: 500 11.5px/15px var(--font); letter-spacing: .04em; text-transform: uppercase; color: #36454C; white-space: nowrap; }
.ed-pass .pp-v { position: relative; display: block; min-height: 25px; font: 400 21px/25px var(--font); white-space: nowrap; }
.ed-pass .pp-v .sub { display: block; margin-top: 1px; font-size: 14px; line-height: 17px; color: #36454C; }
.ed-pass .pp-v.empty { color: #8D9294; letter-spacing: .18em; }
.ed-pass .pp-rule { margin: 8px 0 6px; border-top: 1.5px dotted #B9B3A2; }
.ed-pass .pp-prop { display: grid; grid-template-columns: auto 14px auto; align-items: center; gap: 5px; margin-top: 7px; font: 400 13.5px/18px var(--font); white-space: nowrap; }
.ed-pass .pp-prop svg { width: 16px; height: 16px; color: #9AA29F; }
.ed-pass .pp-prop .was { color: #36454C; }
.ed-pass .pp-prop .got { color: #16242C; }
.ed-pass .pp-prop.done .was span:last-child { text-decoration: line-through 1.5px #A7553A; color: #8C8F8D; }
.ed-pass .pp-prop.done .got { font-weight: 600; }
.ed-pass .pp-lock { display: inline-flex; align-items: center; margin-top: 3px; height: 27px; padding: 0 11px; border-radius: 8px; border: 1.5px dashed #BDB7A6; font: 400 16px/1 var(--font); color: #6F7577; white-space: nowrap; }
.ed-pass .pp-lock.small { height: 25px; padding: 0 9px; font-size: 14.5px; }
.ed-pass .pp-fill { animation: ed-write 700ms ease-out both; }
.ed-pass.hero .pp-main { padding: 18px 20px 20px 21px; }
.ed-pass.hero .pp-title { font-size: 25px; line-height: 30px; }
.ed-pass.hero .pp-v { font-size: 24px; line-height: 29px; }
.ed-pass .pp-v.wide { white-space: normal; font-size: 17px; line-height: 22px; }
.ed-pass.hero .pp-v.wide { white-space: nowrap; font-size: 19.5px; line-height: 26px; }
.ed-pass .pp-stamps { position: relative; height: 50px; margin-top: 6px; }
.ed-pass.hero .pp-grid { margin-top: 12px; }
.ed-stamp { position: absolute; z-index: 2; padding: 1px 9px; border: 2.5px solid #6D8A72; border-radius: 6px; color: #6D8A72; font: 600 22px/27px var(--font); letter-spacing: .03em; white-space: nowrap; transform: rotate(-5deg); mix-blend-mode: multiply; -webkit-mask-image: ${WORN}; mask-image: ${WORN}; -webkit-mask-size: 220px 80px; mask-size: 220px 80px; pointer-events: none; }
.ed-stamp.big { padding: 2px 12px; border-width: 3px; font-size: 20.5px; line-height: 28px; letter-spacing: .045em; text-transform: uppercase; transform: rotate(-7deg); }
.ed-stamp.new { animation: ed-stamp 520ms cubic-bezier(.3, 1.3, .55, 1) both; }

.ed-chips { position: absolute; z-index: 5; display: grid; gap: 10px; justify-items: start; }
.ed-outcome { display: inline-flex; align-items: center; gap: 9px; height: 36px; padding: 0 18px 0 14px; border-radius: 18px; background: #E2D2B6; box-shadow: 0 8px 22px rgba(40, 34, 20, .2); font: 400 17.5px/1 var(--font); color: #1B2328; white-space: nowrap; }
.ed-outcome svg { width: 18px; height: 18px; color: #30443A; }

.ed-items { margin: 10px 0 0; padding: 0; list-style: none; }
.ed-item { display: grid; grid-template-columns: 24px 1fr auto; align-items: center; gap: 8px; min-height: 42px; padding: 4px 0; border-bottom: 1px solid #DED6C5; transition: opacity 200ms; }
.ed-item.off { opacity: .45; }
.ed-item svg.ic { width: 24px; height: 24px; color: #2B3B43; }
.ed-item .nm { font: 400 15px/19px var(--font); color: #16242C; }
.ed-item .kg { display: block; font-size: 13px; line-height: 16px; color: #5B666B; white-space: nowrap; }
.ed-item .act { height: 28px; padding: 0 10px; border: 0; border-radius: 14px; background: #133245; color: #fff; font: 500 13px/1 var(--font); white-space: nowrap; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: background 200ms, color 200ms, transform 150ms; }
.ed-item .act:hover:not(:disabled) { transform: translateY(-1px); }
.ed-item .act.sand { background: #CEB180; color: #241C10; }
.ed-item .act.coral { background: #AE5238; color: #fff; }
.ed-item .act.done { background: #BFCDBB; color: #1E3326; }
.ed-item .act svg { width: 14px; height: 14px; }
.ed-item .act:disabled { cursor: default; }
.ed-item.blocked { margin: 4px -9px; padding: 6px 9px; border: 1.5px solid #C46A4E; border-radius: 10px; background: #F7E2D8; }
.ed-item.blocked + .ed-item { border-top: 0; }
.ed-spoken { margin: 12px 0 0; padding: 9px 12px 10px; border-radius: 8px; background: #BFCDBB; display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: start; font: 400 17px/23px var(--font); color: #13222A; }
.ed-spoken .q { color: #2F4636; }
.ed-spoken .ok svg { width: 20px; height: 20px; margin-top: 2px; color: #2E4A36; }
.ed-spoken .ed-mic { align-self: center; }
.ed-asklab { display: block; margin-top: 3px; font: 500 13px/18px var(--font); letter-spacing: .02em; color: #2F4636; }
.ed-weight { margin-top: 10px; }
.ed-weight .ed-wbar { margin-top: 8px; }
.ed-wbar { position: relative; height: 8px; border-radius: 4px; background: #D9D0BE; overflow: hidden; }
.ed-wbar i { position: absolute; top: 0; bottom: 0; left: 0; background: #1A3545; transition: width 500ms cubic-bezier(.4, 0, .2, 1); }
.ed-wbar i.over { background: #C0613F; transition: left 500ms cubic-bezier(.4, 0, .2, 1), width 500ms cubic-bezier(.4, 0, .2, 1); }
.ed-wbar b { position: absolute; top: -3px; bottom: -3px; width: 2px; background: #F2EDE1; }
.ed-wrow { display: flex; align-items: center; justify-content: space-between; gap: 8px; font: 400 15.5px/22px var(--font); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ed-wrow b { font-weight: 600; }
.ed-over { height: 26px; padding: 0 9px; border-radius: 6px; background: #F2CDB9; color: #8A3317; font: 500 13.5px/26px var(--font); white-space: nowrap; transition: background 300ms, color 300ms; }
.ed-over.ok { background: #BFCDBB; color: #1E3326; }

.ed-tags { position: absolute; z-index: 3; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
.ed-tags svg { position: absolute; left: -60px; top: -4px; overflow: visible; }
.ed-tag { position: absolute; top: 0; left: 0; width: 76px; padding: 14px 6px 8px; border-radius: 7px; text-align: center; font: 500 14px/17px var(--font); transform-origin: 50% 4px; box-shadow: 0 6px 16px rgba(0, 0, 0, .28); }
.ed-tag::before { content: ''; position: absolute; left: 50%; top: 5px; width: 6px; height: 6px; margin-left: -3px; border-radius: 50%; background: rgba(0, 0, 0, .28); }
.ed-tag.fee { background: #B4583D; color: #FFF6EF; font-size: 12.5px; line-height: 15px; }
.ed-tag.fee b { font-size: 20px; line-height: 22px; font-weight: 600; }
.ed-tag.lim { background: #F3EFE4; color: #2B3236; }
.ed-tag.fee.gone { animation: ed-fall 900ms cubic-bezier(.5, 0, .75, 0) forwards; }
.ed-outline { position: absolute; z-index: 3; pointer-events: none; }
.ed-outline svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.ed-outline span { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); height: 28px; padding: 0 12px; border-radius: 7px; background: #F3ECD9; font: 500 15px/28px var(--font); color: #2B2A22; box-shadow: 0 4px 12px rgba(0, 0, 0, .2); white-space: nowrap; }
.ed-outline.pulse svg { animation: ed-pulse 600ms ease-out; }

.ed-you { background: #192F44; color: #fff; }
.ed-you .ed-label { color: #C6D2D9; }
.ed-you .ed-line { color: #fff; }
.ed-you .av { margin-left: auto; width: 26px; height: 26px; border-radius: 50%; background: #E9E4D8; color: #2A3C47; display: grid; place-items: center; }
.ed-you .av svg { width: 16px; height: 16px; }
.ed-youstack { position: absolute; z-index: 4; display: flex; flex-direction: column; align-items: stretch; }
.ed-youstack > .ed-card { position: relative; }
.ed-youstack > .ed-badge { position: relative; align-self: flex-end; margin: -8px -4px 0 0; padding: 0 12px 0 10px; font-size: 14px; }
.ed-youstack .ed-you { padding: 13px 18px 15px; }
.ed-youstack .ed-you .ed-line { margin-top: 5px; font-size: 19px; line-height: 25px; }
.ed-coachnote { margin-top: 8px; padding: 8px 12px 9px; }
.ed-coachnote .ed-coach { font-size: 14.5px; line-height: 19px; }
.ed-coachnote .ed-coach.rule { margin-top: 3px; font-size: 13px; line-height: 17px; color: #5A5444; }
.ed-coachnote b { font-weight: 600; }
.ed-badge { position: absolute; z-index: 4; display: inline-flex; align-items: center; gap: 7px; height: 30px; padding: 0 14px 0 11px; border-radius: 15px; background: #BFCDBB; color: #1C2E22; font: 400 15px/1 var(--font); white-space: nowrap; box-shadow: 0 6px 16px rgba(30, 26, 16, .2); }
.ed-badge svg { width: 16px; height: 16px; }
.ed-badge.sand { background: #E8D9BC; color: #3A2C12; }
.ed-coach { margin: 0; font: 400 15.5px/21px var(--font); color: #2A2A22; }
.ed-bottom { position: absolute; z-index: 6; left: 0; right: 0; bottom: 0; height: 80px; display: flex; align-items: center; gap: 10px; padding: 0 28px 0 42px; background: #F2EDE3; border-radius: 0 0 16px 16px; box-shadow: 0 -8px 22px rgba(40, 34, 20, .14); }
.ed-kw { flex: none; height: 30px; padding: 0 13px; border: 0; border-radius: 15px; background: #E4DCCD; color: #2A2A24; font: 400 15px/1 var(--font); white-space: nowrap; cursor: pointer; transition: background 150ms; }
.ed-kw:hover { background: #D9CFBC; }
.ed-kw.used { background: #BFCDBB; }
.ed-ask { flex: 1 1 0; min-width: 0; height: auto; min-height: 36px; padding: 7px 14px; border-radius: 12px; font-size: 14.5px; line-height: 1.25; white-space: normal; text-wrap: balance; text-align: left; background: #FFFFFF; box-shadow: inset 0 0 0 1px #E2DBCD; }
.ed-ask:hover:not(:disabled) { background: #F7F4EE; }
.ed-ask:disabled { cursor: default; }
.ed-ask.used { background: #BFCDBB; box-shadow: none; }
.ed-form { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; margin-left: 10px; }
.ed-input { flex: 1; min-width: 0; height: 44px; padding: 0 13px; border: 0; border-radius: 10px; background: #FFFFFF; box-shadow: inset 0 0 0 1px #E2DBCD; font: 400 16.5px/1 var(--font); color: #16242C; outline: none; }
.ed-input:focus { box-shadow: inset 0 0 0 1.5px #7E9AA0; }
.ed-input:disabled { background: #F7F4EE; }
.ed-send { flex: none; height: 44px; padding: 0 18px; border: 0; border-radius: 22px; background: #709096; color: #fff; font: 500 17px/1 var(--font); display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
.ed-send svg { width: 17px; height: 17px; }
.ed-send:disabled { opacity: .5; cursor: default; }
.ed-bottom .ed-primary { height: 44px; border-radius: 22px; }
.ed-hint { position: absolute; z-index: 7; left: 42px; bottom: 90px; width: 330px; }

.ed-pa .wave { display: flex; align-items: center; gap: 2.5px; height: 46px; margin: 12px 0 4px; }
.ed-pa .wave i { flex: 1; min-height: 3px; border-radius: 2px; background: #C9CFCB; transition: background 120ms; }
.ed-pa .wave i.p { background: #46616A; }
.ed-pa .ctl { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.ed-ctl { height: 32px; padding: 0 13px; border: 0; border-radius: 16px; background: #E9E3D6; color: #1E2C34; font: 500 14.5px/1 var(--font); display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
.ed-ctl svg { width: 15px; height: 15px; }
.ed-ctl[aria-pressed="true"] { background: #BFCDBB; }
.ed-pa .script { margin: 10px 0 0; padding: 9px 12px; border-radius: 8px; background: #F4F1E9; font: 400 14.5px/20px var(--font); color: #3A474D; }
.ed-pa .script .hl { background: #D3EDDB; border-radius: 3px; box-shadow: 0 0 0 1.5px #D3EDDB; color: #16242C; }
.ed-qs { margin-top: 10px; display: grid; gap: 10px; }
.ed-q { display: grid; gap: 5px; }
.ed-pafacts { margin-top: 10px; display: flex; flex-wrap: wrap; gap: 6px; }
.ed-pafacts .ed-opt { height: 30px; padding: 0 11px; font-size: 14.5px; cursor: default; }
.ed-pa.caught .wave { height: 26px; margin: 8px 0 2px; }
.ed-pa.caught .wave i { transform: scaleY(.55); }
.ed-pa.caught .ctl { margin-top: 4px; }
.ed-pa.caught .script { margin-top: 8px; padding: 7px 10px; font-size: 14px; line-height: 19px; }
.ed-pa.caught .ed-status { margin-top: 8px; }
.ed-pa.caught .ed-foot { margin-top: 10px; }
.ed-q p { margin: 0; font: 500 15.5px/20px var(--font); color: #16242C; }
.ed-q .opts { display: flex; gap: 8px; flex-wrap: wrap; }
.ed-opt { height: 34px; padding: 0 14px; border-radius: 17px; border: 1.5px solid #C8C1B1; background: #FFFFFF; color: #16242C; font: 500 15.5px/1 var(--font); font-variant-numeric: tabular-nums; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: background 200ms, border-color 200ms, transform 150ms; }
.ed-opt:hover:not(:disabled) { border-color: #7E9AA0; transform: translateY(-1px); }
.ed-opt.right { background: #BFCDBB; border-color: #8FA98F; }
.ed-opt.wrong { border-color: #C46A4E; background: #F7E2D8; animation: ed-shake 300ms ease-in-out; }
.ed-opt svg { width: 15px; height: 15px; }
.ed-opt:disabled { cursor: default; }
.ed-q .why { margin: 0; display: flex; gap: 6px; align-items: flex-start; font: 400 14px/19px var(--font); color: #3C4A50; }
.ed-q .why svg { flex: none; width: 15px; height: 15px; margin-top: 2px; }
.ed-q .why.warn { color: #7E3A20; }

.ed-blunt { margin: 12px 0 0; display: flex; align-items: center; gap: 8px; font: 400 16.5px/22px var(--font); color: #5E676B; }
.ed-blunt .tag { flex: none; height: 22px; padding: 0 8px; border-radius: 5px; background: #F2CDB9; color: #8A3317; font: 600 11.5px/22px var(--font); letter-spacing: .06em; }
.ed-blunt s { text-decoration-color: rgba(174, 82, 56, .7); text-decoration-thickness: 1.5px; }
.ed-build { margin: 10px 0 0; min-height: 50px; padding: 7px; border-radius: 8px; background: #FFFFFF; box-shadow: inset 0 0 0 1.5px #D5CDBC; display: flex; flex-wrap: wrap; gap: 6px; align-content: flex-start; transition: background 250ms, box-shadow 250ms; }
.ed-build.empty::before { content: attr(data-empty); align-self: center; padding-left: 6px; font: 400 15px/20px var(--font); color: #8C8F8D; }
.ed-build.right { gap: 2px 0; padding: 8px 10px; background: #BFCDBB; box-shadow: none; }
.ed-build.right .ed-tile { height: 26px; padding: 0 2.5px; }
.ed-build.wrong { box-shadow: inset 0 0 0 1.5px #C46A4E; animation: ed-shake 300ms ease-in-out; }
.ed-pool { margin-top: 10px; display: flex; flex-wrap: wrap; gap: 6px; min-height: 36px; }
.ed-tile { height: 34px; padding: 0 11px; border: 0; border-radius: 8px; background: #FFFFFF; color: #16242C; font: 400 17px/1 var(--font); cursor: pointer; box-shadow: 0 1px 0 rgba(40, 34, 20, .16), inset 0 0 0 1px #DED6C6; transition: transform 140ms, background 200ms, color 200ms, opacity 200ms; }
.ed-tile:hover:not(:disabled) { transform: translateY(-1px); }
.ed-build .ed-tile { background: #F4F1E9; }
.ed-build.right .ed-tile { background: transparent; box-shadow: none; padding: 0 3px; }
.ed-tile.lit { color: #0C3B25; background: #D3EDDB !important; }
.ed-tile:disabled { cursor: default; }
.ed-use { margin: 10px 0 0; font: 400 14.5px/19px var(--font); color: #5A6468; }

.ed-replies { margin-top: 12px; display: grid; gap: 8px; }
.ed-reply { position: relative; display: grid; grid-template-columns: 1fr 34px; align-items: center; gap: 10px; min-height: 48px; padding: 7px 8px 7px 13px; border-radius: 10px; border: 0; background: #FFFFFF; box-shadow: inset 0 0 0 1px #DED6C5; text-align: left; font: 400 16.5px/21px var(--font); color: #16242C; cursor: pointer; transition: background 200ms, box-shadow 200ms, opacity 200ms; }
.ed-reply:hover:not(:disabled) { box-shadow: inset 0 0 0 1.5px #7E9AA0; }
.ed-reply .m { width: 34px; height: 34px; border-radius: 50%; background: #E3DED2; color: #102C43; display: grid; place-items: center; transition: background 150ms, color 150ms; }
.ed-reply:hover:not(:disabled) .m, .ed-reply.on .m { background: #102C43; color: #fff; }
.ed-reply .m svg { width: 16px; height: 16px; }
.ed-reply.on { background: #EEF2EC; box-shadow: inset 0 0 0 1.5px #46616A; }
.ed-reply .lis { display: flex; align-items: center; gap: 8px; margin-top: 4px; font: 500 13.5px/18px var(--font); color: #2F4A50; }
.ed-reply .lis .ed-wave { height: 18px; }
.ed-reply.on .m { background: #2B5367; animation: ed-ring2 .9s ease-out infinite; }
.ed-reply.right { background: #BFCDBB; box-shadow: none; }
.ed-reply.right .m { background: #557A5E; }
.ed-reply.tried { opacity: .55; }
.ed-reply.tried span:first-child { text-decoration: line-through 1.5px rgba(174, 82, 56, .6); }
.ed-reply:disabled { cursor: default; }

.ed-brief h3 { margin: 8px 0 0; font: 500 25px/31px var(--font); letter-spacing: -.005em; color: #13222A; }
.ed-brief p.body { margin: 8px 0 0; font: 400 16.5px/23px var(--font); color: #2B3A42; }
.ed-brief p.body strong { font-weight: 600; color: #13222A; }
.ed-goals { margin: 14px 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 12px 14px; }
.ed-goals li { display: grid; grid-template-columns: 32px 1fr; gap: 9px; align-items: start; }
.ed-goals .gi { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; background: #E9E3D5; color: #263840; }
.ed-goals .gi svg { width: 18px; height: 18px; }
.ed-goals b { display: block; font: 500 15.5px/19px var(--font); color: #16242C; }
.ed-goals span { display: block; margin-top: 1px; font: 400 13.5px/17px var(--font); color: #5B666B; }
.ed-meta { margin: 14px 0 0; font: 400 14px/18px var(--font); color: #5B666B; }

.ed-recap { padding: 18px 20px 18px; border-radius: 14px 14px 0 0; background: #F1EEE2; }
.ed-recap h3 { margin: 0; font: 600 18.5px/23px var(--font); letter-spacing: .03em; text-transform: uppercase; color: #13222A; }
.ed-recap .ed-label { margin-top: 11px; font-weight: 400; color: #22343D; }
.ed-keys { margin: 6px 0 0; padding: 0; list-style: none; display: grid; gap: 5px; }
.ed-keys li { display: grid; grid-template-columns: 22px 1fr; gap: 5px; font: 400 15px/19px var(--font); color: #16242C; }
.ed-keys svg { width: 18px; height: 18px; margin-top: 2px; color: #2E3E44; }
.ed-keys li.todo { color: #5E676B; }
.ed-keys li.todo svg { color: #9AA29F; }
.ed-keys small { display: block; font-size: 12.5px; line-height: 16px; color: #857D69; }

.ed-tip { margin: 11px 0 0; padding: 9px 12px 10px; border-radius: 9px; background: #E3CDAC; }
.ed-tip .ed-label { margin: 0; min-height: 0; font-size: 12px; font-weight: 400; letter-spacing: .04em; color: #2B2618; white-space: nowrap; }
.ed-tip p { margin: 3px 0 0; font: 400 15px/19px var(--font); color: #1E1A10; }
.ed-tip .hl { background: #CBE6D5; border-radius: 4px; box-shadow: 0 0 0 2px #CBE6D5; }
.ed-sum { margin: 9px 0 0; padding-top: 8px; border-top: 1.5px dashed #C9C2B1; font: 400 14.5px/19px var(--font); color: #2B3A42; text-align: center; }
.ed-recap .ed-foot { margin-top: 10px; justify-content: space-between; gap: 8px; }
.ed-recap .ed-secondary, .ed-recap .ed-primary { flex: 0 0 auto; height: 38px; padding: 0 14px; font-size: 15px; white-space: nowrap; }

.ed-in { animation: ed-in 200ms cubic-bezier(.2, .8, .2, 1) both; }
.ed-out { animation: ed-out 150ms ease-in both; pointer-events: none; }
@keyframes ed-in { from { opacity: 0; translate: 0 8px; } }
@keyframes ed-out { to { opacity: 0; translate: 0 -6px; } }
@keyframes ed-ring { 0% { opacity: .9; transform: scale(.92); } 100% { opacity: 0; transform: scale(1.35); } }
@keyframes ed-ring2 { 0% { box-shadow: 0 0 0 0 rgba(126, 154, 160, .6); } 100% { box-shadow: 0 0 0 9px rgba(126, 154, 160, 0); } }
@keyframes ed-dot { 0%, 60%, 100% { opacity: .25; } 30% { opacity: 1; } }
@keyframes ed-pop { 0% { transform: scale(.85); } 60% { transform: scale(1.06); } 100% { transform: scale(1); } }
@keyframes ed-shake { 25% { translate: -4px 0; } 75% { translate: 4px 0; } }
@keyframes ed-stamp { 0% { opacity: 0; scale: 1.9; } 55% { opacity: 1; scale: .95; } 100% { opacity: 1; scale: 1; } }
@keyframes ed-write { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes ed-fall { 0% { transform: rotate(var(--r)); opacity: 1; } 100% { transform: translateY(260px) rotate(calc(var(--r) + 40deg)); opacity: 0; } }
@keyframes ed-pulse { 50% { filter: drop-shadow(0 0 6px rgba(244, 241, 233, .95)); } }
@media (prefers-reduced-motion: reduce) { .ed-in, .ed-out, .ed-stamp.new, .ed-pass .pp-fill, .ed-seat.new, .ed-primary.ready { animation-duration: 1ms; } .ed-mic.cue::after, .ed-mic.on::after, .ed-reply.on .m { animation: none; } }
:host([reduced-motion]) .ed-in, :host([reduced-motion]) .ed-out, :host([reduced-motion]) .ed-stamp.new, :host([reduced-motion]) .ed-pass .pp-fill { animation-duration: 1ms; }
`;

const ICON = {
  plane: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 11.2c.5.2.5 1.4 0 1.6-.9.3-2.4.5-3.6.5h-3.3l-4.4 6.9c-.2.3-.5.4-.8.4H8.2l2.4-7.3H6.4l-1.8 2.3c-.1.2-.4.3-.6.3H2.7l1.4-4-1.4-4H4c.2 0 .5.1.6.3l1.8 2.3h4.2L8.2 3.4h1.3c.3 0 .6.2.8.4l4.4 6.9H18c1.2 0 2.7.2 3.6.5z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.5 9.2v5.6c0 .4.3.7.7.7h3.2l4.4 3.9c.4.4 1.2.1 1.2-.5V5.1c0-.6-.8-.9-1.2-.5L7.4 8.5H4.2c-.4 0-.7.3-.7.7z"/><path d="M15.6 8.4a5 5 0 0 1 0 7.2M18.2 5.8a8.6 8.6 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  muted: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.5 9.2v5.6c0 .4.3.7.7.7h3.2l4.4 3.9c.4.4 1.2.1 1.2-.5V5.1c0-.6-.8-.9-1.2-.5L7.4 8.5H4.2c-.4 0-.7.3-.7.7z"/><path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9.6v4.8c0 .3.3.6.6.6h2.8l3.9 3.4c.4.3 1 .1 1-.4V6c0-.5-.6-.7-1-.4L7.4 9H4.6c-.3 0-.6.3-.6.6z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.6 7a7.2 7.2 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  mic: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.2" width="6" height="10.3" rx="3" fill="currentColor"/><path d="M4.3 9.6a5.7 5.7 0 0 0 11.4 0M10 15.4v2.6"/></svg>',
  check: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.4l3.9 3.9L16 6"/></svg>',
  warn: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="7.6"/><path d="M10 6v4.6M10 13.6v.2"/></svg>',
  next: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12M11 5l5 5-5 5"/></svg>',
  arrow: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h13M12 6l4 4-4 4"/></svg>',
  play: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M6.5 4.6v10.8a.8.8 0 0 0 1.2.7l8.6-5.4a.8.8 0 0 0 0-1.4L7.7 3.9a.8.8 0 0 0-1.2.7z"/></svg>',
  you: '<svg viewBox="0 0 20 20" fill="currentColor"><circle cx="10" cy="7" r="3.6"/><path d="M3.4 17.4a6.6 6.6 0 0 1 13.2 0z"/></svg>',
  ring: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="6.2"/></svg>',
  target: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="6.6"/><circle cx="10" cy="10" r="2.2" fill="currentColor" stroke="none"/></svg>',
  undo: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h7.5a4 4 0 0 1 0 8H8"/><path d="M8 4.5L4.5 8 8 11.5"/></svg>',
  // things, as line drawings (the repack list, the briefing)
  shoe: '<svg class="ic" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M3.5 19.5v-7.2c0-.6.5-1 1.1-.9l3.4.7 2.3-3.4c.3-.4.8-.5 1.2-.2l2.1 1.5c1.8 1.3 3.9 2.2 6.1 2.6l2.6.5c1.2.2 2.2 1.3 2.2 2.6v2.3H3.5z"/><path d="M3.5 19.5v2h21.2v-2M12 11l1.6 1.6M14.5 12.4l1.4 1.4"/></svg>',
  book: '<svg class="ic" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M6 4.5h14.5v16H8a2 2 0 0 0-2 2z"/><path d="M6 22.5a2 2 0 0 0 2 2h12.5v-4M10 9h7M10 12.5h5"/></svg>',
  jacket: '<svg class="ic" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M10.5 4l3.5 3 3.5-3 4.5 2.2 2.2 9.3-2.7.8-1-4.3V24H7.5V11l-1 4.3-2.7-.8L6 5.9z"/><path d="M14 7v17M10.5 4l-1 5 2.6 1.6M17.5 4l1 5-2.6 1.6M16.5 15.5h2"/></svg>',
  bottle: '<svg class="ic" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M11.5 3.5h5v3h-5z"/><path d="M11.5 6.5c-1.8 1.3-3 3.3-3 5.6V23a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5V12.1c0-2.3-1.2-4.3-3-5.6"/><path d="M8.5 14h11M8.5 19.5h11"/></svg>',
  pass: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2.5 5.5h15v2.2a1.8 1.8 0 0 0 0 3.6v3.2h-15v-3.2a1.8 1.8 0 0 0 0-3.6z"/><path d="M12.5 5.5v9" stroke-dasharray="1.5 1.6"/></svg>',
  seat: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M6 3.5h4.5a1.5 1.5 0 0 1 1.5 1.6l-.6 6.4H6.6A1.6 1.6 0 0 1 5 10l-.5-5a1.4 1.4 0 0 1 1.5-1.5z"/><path d="M5.5 11.5l-.8 4.5M12 11.5h2.6a1.4 1.4 0 0 1 1.4 1.6l-.4 2.9M7 16h7"/></svg>',
  bag: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><rect x="4" y="6" width="12" height="10.5" rx="2"/><path d="M7.5 6V4.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V6M7 9v4.5M13 9v4.5M6 16.5v1M14 16.5v1"/></svg>',
  clock: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10" cy="10" r="7.2"/><path d="M10 6v4.3l2.8 1.7"/></svg>',
};

/** Shown words: a hyphen inside a word never breaks the line ("carry‑on"). */
const nb = (s: string) => s.replace(/(\w)-(\w)/g, '$1\u2011$2');
const rich = (s: string) => esc(nb(s)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const minutes = (t: string) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
const norm = (s: string) => s.toLowerCase().replace(/\u2011/g, '-').replace(/[^\p{L}\p{N}]+/gu, '');
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** A line's words as spans, for lighting as they are said. */
function wordsOf(text: string, into: HTMLElement): HTMLSpanElement[] {
  into.replaceChildren();
  return text.split(/\s+/).filter(Boolean).map((w, i) => { const s = h('span', { class: 'w' }, esc(nb(w))); if (i) into.append(' '); into.append(s); return s; });
}
/** The words said by `t` lit, the one being said marked. */
function light(spans: HTMLSpanElement[], times: [number, number][], t: number) {
  spans.forEach((s, i) => { const [a] = times[i] ?? [Infinity]; s.classList.toggle('on', t >= a - .04); });
}
/** Runs of words wrapped in a span of a class: each phrase found among the spans by its words (punctuation aside). */
function decorate(spans: HTMLSpanElement[], phrases: string[] | undefined, cls: string) {
  for (const ph of phrases ?? []) {
    const want = ph.split(/\s+/).map(norm).filter(Boolean);
    if (!want.length) continue;
    for (let i = 0; i + want.length <= spans.length; i++) {
      if (!want.every((w, k) => norm(spans[i + k].textContent ?? '') === w)) continue;
      const first = spans[i], last = spans[i + want.length - 1], wrap = h('span', { class: cls });
      first.before(wrap);
      let n: ChildNode | null = first;
      while (n) { const next: ChildNode | null = n === last ? null : n.nextSibling; wrap.append(n); n = next; }
      break;
    }
  }
}
/** A phrase's words in a piece of HTML-escaped text wrapped in a span (the first time each is found). */
function mark(text: string, phrases: string[] | undefined, cls: string) {
  let out = esc(text);
  for (const ph of phrases ?? []) { const e = esc(ph), at = out.indexOf(e); if (at >= 0) out = `${out.slice(0, at)}<span class="${cls}">${e}</span>${out.slice(at + e.length)}`; }
  return out;
}
/** What a live reply names that the pass cares about, lit: times, gates, the liquids rule. */
function liveMarks(text: string) {
  return esc(text)
    .replace(/\b(\d{1,2}:\d{2})\b/g, '<span class="hl">$1</span>')
    .replace(/\b([Gg]ate \d{1,3}[A-Z]?)\b/g, '<span class="hl">$1</span>')
    .replace(/\b(100 ?ml)\b/gi, '<span class="warn">$1</span>');
}
/** A polite request, by its words: the softeners the lesson teaches. */
export const politeRe = /\b(could|would|may|might)\s+(i|you|we)\b|\bwould it be possible\b|\bis it possible\b|\bplease\b|\bi'?d like\b|\bdo you mind\b|\bcan (i|you)\b/i;
const bluntRe = /\b(i want|i need|give me|tell me)\b/i;
/** Polite, as Step 4 teaches it: a softener, and no blunt frame ("I want a window seat, please" is still blunt). */
export const isPolite = (s: string) => politeRe.test(s) && !bluntRe.test(s.replace(/\bcould you tell me\b/i, ''));

export interface EdHandlers {
  next(): void; reset(): void; cta(id: string): void; go(index: number): void; mute(): void;
  /** A choice judged by the player (a choice goal). */
  answer(option: string): void;
  knob(name: string, index: number): void;
  /** The step's own task done (a flow goal); a live talk's tasks done (a talk goal). */
  flowDone(): void; talked(): void;
  /** Facts the learner earned (a seat, a time, what they said, a tip), kept in their state. */
  facts(sets: Record<string, string>): void;
  /** A turn said aloud (a demo), counted for the recap. */
  said(): void;
  /** Whether a point of the photo is on a pin's things. */
  hits(pin: string, x: number, y: number): boolean;
  move(name: string): void;
  chime(): void;
  talkUrl(): string | null;
  muted(): boolean;
  redraw(): void;
}

// ---- the top bar ----
/** The bar: the step pill, the flight path (the steps as stops along it, the plane where the learner is), the boarding countdown, the seat, the sound. */
export class TopBar {
  readonly root: HTMLElement;
  private readonly pill: HTMLElement;
  private readonly track: HTMLElement;
  private readonly stops: HTMLButtonElement[] = [];
  private readonly clock: HTMLElement;
  private readonly seat: HTMLElement;
  private readonly sound: HTMLButtonElement;
  private shownMin: number | null = null;
  private raf = 0;
  private boardingNow = false;
  private facts: Record<string, string> = {};

  constructor(private readonly lesson: Lesson, private readonly rail: number[], on: { go(i: number): void; mute(): void }) {
    const ed = lesson.editorial;
    this.root = h('div', { class: 'ed-bar', role: 'banner' });
    this.pill = h('div', { class: 'ed-step', 'data-say': 'the step pill' });
    const route = h('div', { class: 'ed-route', 'data-say': 'the flight path (the steps)' });
    this.track = h('div', { class: 'ed-track' }, `<span class="done"></span><span class="ed-plane" aria-hidden="true">${ICON.plane}</span>`);
    const stops = h('div', { class: 'ed-stops', role: 'list', 'aria-label': 'Steps' });
    rail.forEach((i, k) => {
      const s = lesson.steps[i], b = h('button', { type: 'button', role: 'listitem', 'aria-label': `Step ${k + 1}: ${s.title}`, title: `${String(k + 1).padStart(2, '0')} · ${s.title}` });
      b.onclick = () => on.go(i); stops.append(b); this.stops.push(b);
    });
    this.track.append(stops);
    route.append(h('span', {}, esc(ed?.route?.[0] ?? '')), this.track, h('span', {}, esc(ed?.route?.[1] ?? '')));
    this.clock = h('span', { class: 'ed-clock', role: 'timer', 'data-say': 'the boarding countdown', hidden: !lesson.deadline });
    this.seat = h('span', { class: 'ed-seat', hidden: true, 'data-say': 'the seat pill' });
    this.sound = h('button', { class: 'ed-sound', type: 'button' });
    this.sound.onclick = () => on.mute();
    const pills = h('div', { class: 'ed-pills' });
    pills.append(this.clock, this.seat, this.sound);
    this.root.append(this.pill, route, pills);
  }

  /** Where the learner is: the pill, the plane along the path, the stops they may open. */
  nav(index: number, state: State, reach: number) {
    const step = this.lesson.steps[index], k = this.rail.indexOf(index), n = this.rail.length;
    this.pill.textContent = `${k >= 0 ? `Step ${String(k + 1).padStart(2, '0')} · ` : ''}${step.ed?.pill ?? step.title}`;
    const at = n > 1 ? 10 + 85 * Math.max(0, k) / (n - 1) : 50;
    this.track.style.setProperty('--at', `${at}%`);
    this.stops.forEach((b, j) => {
      const i = this.rail[j];
      b.disabled = i > reach || i === index;
      if (i === index) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      if (state.passed.includes(this.lesson.steps[i].id)) b.dataset.done = ''; else delete b.dataset.done;
    });
  }

  /** The story's time now: the minutes left to boarding, counted down from what was shown; "Boarding Now" at it. */
  setClock(at: string | undefined) {
    const d = this.lesson.deadline;
    if (!d || !at) return;
    const left = minutes(d.at) - minutes(at), from = this.shownMin ?? left;
    this.shownMin = left;
    this.boardingNow = left <= 0;
    const show = (m: number) => {
      const n = Math.round(m);
      if (n <= 0) { const g = this.facts.gate; this.clock.textContent = `${g ? `Gate ${g} · ` : ''}${d.label} Now`; }
      else this.clock.textContent = `${d.label} in ${n} min`;
      this.clock.classList.toggle('now', n <= 0);
    };
    cancelAnimationFrame(this.raf);
    const t0 = performance.now(), tick = (now: number) => { const k = Math.min(1, (now - t0) / 800); show(from + (left - from) * k); if (k < 1) this.raf = requestAnimationFrame(tick); };
    if (from !== left) this.raf = requestAnimationFrame(tick); else show(left);
    this.seatShown();
  }
  /** What the learner has earned: the seat's pill once it is theirs. */
  setTicket(facts: Record<string, string> | undefined) {
    const had = this.facts.seat;
    this.facts = { ...facts };
    this.seatShown();
    if (this.facts.seat && !had) { this.seat.classList.remove('new'); void this.seat.offsetWidth; this.seat.classList.add('new'); }
    if (this.boardingNow && this.facts.gate && !this.clock.textContent?.startsWith('Gate')) this.setClock(this.lesson.deadline?.at);
  }
  private seatShown() {
    const s = this.facts.seat;
    this.seat.hidden = !s || this.boardingNow;
    this.seat.textContent = s ? `Seat ${s}` : '';
  }
  // (the immersive header's points: none here)
  setScore() { /* no points in an editorial lesson */ }
  ticketBox(stage: HTMLElement): [number, number, number, number] {
    const r = this.seat.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = s.width / STAGE.w || 1;
    return [(r.left - s.left) / k, (r.top - s.top) / k, r.width / k, r.height / k];
  }
  setMuted(m: boolean) { this.sound.innerHTML = m ? ICON.muted : ICON.sound; this.sound.setAttribute('aria-label', m ? 'Turn sound on' : 'Mute sound'); this.sound.setAttribute('aria-pressed', String(m)); }
  dispose() { cancelAnimationFrame(this.raf); }
}

// ---- the boarding pass ----
type PassMode = 'corner' | 'propose' | 'hero' | 'none';
/** The paper pass: one for the lesson, placed per step, its fields from the learner's facts; what changes is written in. */
export class Pass {
  readonly root: HTMLElement;
  private mode: PassMode = 'none';
  private shown: Record<string, string> = {};

  constructor(private readonly lesson: Lesson) {
    this.root = h('div', { class: 'ed-pass', hidden: true, role: 'img', 'data-say': 'the boarding pass' });
  }

  /** The pass for a step: where it is and what it shows (nothing new is animated: the step opens on it as it is). */
  /** On the live step, the fields still to ask for say so ("Ask Amy"). */
  private asking = false;
  place(mode: PassMode, facts: Record<string, string>, delay = 0, asking = false) {
    const was = this.mode;
    this.mode = mode; this.asking = asking;
    if (mode === 'none') { if (!this.root.hidden) { this.root.classList.add('away'); setTimeout(() => { if (this.mode === 'none') this.root.hidden = true; }, 240); } return; }
    this.root.classList.toggle('hero', mode === 'hero');
    const at = mode === 'hero' ? { left: 43, top: 37, width: 318 } : { left: 727, top: 37, width: 254 };
    Object.assign(this.root.style, { left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px` });
    this.render(facts, false);
    const moved = was === 'none' || (was === 'hero') !== (mode === 'hero');
    if (moved) {
      this.root.hidden = false; this.root.classList.remove('ed-in'); this.root.classList.add('away');
      setTimeout(() => { this.root.classList.remove('away'); }, 30 + delay);
    } else this.root.classList.remove('away');
  }
  /** The facts now: what is new since the pass was last drawn written in (a seat struck out, a time stamped). */
  update(facts: Record<string, string>) { if (this.mode !== 'none') this.render(facts, true); }

  private render(f: Record<string, string>, animate: boolean) {
    const ed = this.lesson.editorial?.pass, old = this.shown, isNew = (k: string) => animate && !!f[k] && f[k] !== old[k];
    const title = `<p class="pp-title">${esc(ed?.title ?? '')}</p>`;
    const val = (k: string, v: string | undefined, empty: string, extra = '') => v ? `<span class="pp-v${isNew(k) ? ' pp-fill' : ''}${extra}">${v}</span>` : `<span class="pp-v empty">${empty}</span>`;
    const seat = f.seat ? `${esc(f.seat)}${this.mode === 'hero' && f.seatNote ? `<span class="sub">(${esc(f.seatNote)})</span>` : ''}` : '';
    let body = '';
    if (this.mode === 'propose') {
      const done = !!f.seat;
      body = `<div class="pp-prop${done ? ' done' : ''}"><span class="was"><span>Current:</span><br><span>${esc(ed?.seatWas ?? '')}</span></span>${ICON.arrow}<span class="got"><span>${done ? 'Yours:' : 'Proposed:'}</span><br><span>${esc(ed?.seatNew ?? '')}</span></span></div>`
        + `<div class="pp-rule"></div><div class="pp-grid"><div><span class="pp-k">Boarding time</span>${val('boarding', f.boarding && esc(f.boarding), '. . -:-')}</div><div><span class="pp-k">Gate</span>${val('gate', f.gate && esc(f.gate), '. . -')}</div></div>`;
    } else {
      // the time: stamped when the learner asked for it, written once it is old news
      const time = f.boarding ? (this.mode === 'hero' ? esc(f.boarding) : '') : '';
      const gate = f.gate ? `Gate ${esc(f.gate)}${f.directions ? ` · ${esc(f.directions)}` : ''}` : '';
      const timeLock = !f.boarding && this.asking ? `<span class="pp-lock small">${esc(ed?.ask ?? 'Ask')}</span>` : '';
      body = `<div class="pp-grid"><div><span class="pp-k">Boarding time</span>${f.boarding && this.mode !== 'hero' ? `<span class="pp-v"><span class="ed-stamp${isNew('boarding') ? ' new' : ''}" style="position: relative; display: inline-block; font-size: 20px; line-height: 24px;">${esc(f.boarding)}</span></span>` : timeLock || val('boarding', time, '. . -:-')}</div><div><span class="pp-k">Seat</span>${val('seat', seat, '. . -')}</div></div>`
        + `<div class="pp-rule"></div><span class="pp-k">Gate &amp; directions</span>${gate ? `<span class="pp-v wide${isNew('gate') ? ' pp-fill' : ''}">${gate}</span>` : `<span class="pp-lock">${esc(ed?.lock ?? 'Ask to unlock')}</span>`}`;
    }
    const stamp = this.mode === 'hero' ? `<div class="pp-stamps">${f.cleared ? `<span class="ed-stamp big${isNew('cleared') || !animate ? ' new' : ''}" style="left: 14px; top: 10px; animation-delay: ${animate ? 0 : 650}ms">${esc(ed?.stamp ?? 'Cleared to board')}</span>` : ''}</div>` : '';
    this.root.innerHTML = `<div class="pp-main">${title}${body}${stamp}</div><div class="pp-stub"></div>`;
    this.root.setAttribute('aria-label', `Boarding pass, ${ed?.title ?? ''}: seat ${f.seat ?? 'not yet'}, boarding ${f.boarding ?? 'not yet'}, gate ${f.gate ?? 'not yet'}${f.cleared ? `. ${ed?.stamp ?? 'Cleared to board'}` : ''}`);
    this.shown = { ...f };
  }
}

// ---- a step ----
export interface EdCtx {
  view: HTMLElement;
  stage: HTMLElement;
  lesson: Lesson;
  voice: Voice | null;
  on: EdHandlers;
  pass: Pass;
  /** The pins shown on the photo (a new one bursts into view). */
  pins(ids: string[], burst?: boolean): void;
  reduced(): boolean;
}

type Anchor = (on: string, name: string) => [number, number] | null;

/** One editorial step: its cards built when it shows, its task run once the camera has arrived, dropped with it. */
export class EdStep {
  private readonly cards: HTMLElement[] = [];
  private disposed = false;
  private began = false;
  private timers: number[] = [];
  private raf = 0;
  private readonly ed: Ed;
  private facts: Record<string, string>;
  /** The step's main card, where its status and its way on go. */
  private main: HTMLElement | null = null;
  private status: HTMLElement | null = null;
  private foot: HTMLElement | null = null;
  private amy: { root: HTMLElement; line: HTMLElement; rep: HTMLButtonElement; last: EdLine | null } | null = null;
  private rate = 1;
  /** Things placed on the photo each frame: the scale's tags, the carry-on's outline. */
  private onPhoto: ((a: Anchor) => void)[] = [];
  /** A press on the photo, and what is under the pointer (a step that takes clicks on its things). */
  private clicker: ((x: number, y: number) => boolean) | null = null;
  private hover: ((x: number, y: number) => boolean) | null = null;
  private afterPassed: (() => void) | null = null;
  private knobbed: ((k: Record<string, number>) => void) | null = null;

  constructor(private readonly c: EdCtx, readonly step: Step, private readonly index: number, private readonly state: State, private passed: boolean, private readonly delay: number) {
    this.ed = step.ed!;
    this.facts = { ...state.facts };
    const k = this.ed.kind;
    if (k === 'brief') this.brief();
    else if (k === 'spot') this.spot();
    else if (k === 'pa') this.pa();
    else if (k === 'build') this.build();
    else if (k === 'request') this.request();
    else if (k === 'repack') this.repack();
    else if (k === 'reply') this.reply();
    else if (k === 'ask') this.ask();
    else if (k === 'recap') this.recap();
    const mode: PassMode = this.ed.pass ?? 'none';
    c.pass.place(mode, this.facts, delay + 120, this.ed.kind === 'ask');
    // the cards come in after the last step's have gone, one after another
    this.cards.forEach((el, i) => { el.classList.add('ed-in'); el.style.animationDelay = `${delay + i * 55}ms`; el.addEventListener('animationend', () => { el.classList.remove('ed-in'); el.style.animationDelay = ''; }, { once: true }); c.view.append(el); });
    if (passed) this.showPassed(step.passed ?? '', false);
  }

  // ---- what the player calls ----
  /** The camera has arrived: the step's speech and task begin. */
  begin() { if (this.began || this.disposed) return; this.began = true; this.starts.forEach(f => f()); }
  private starts: (() => void)[] = [];
  frame(anchor: Anchor) { for (const f of this.onPhoto) f(anchor); }
  click(x: number, y: number) { return !!this.clicker?.(x, y); }
  over(x: number, y: number): 'tap' | null { return this.hover?.(x, y) ? 'tap' : null; }
  knobs(k: Record<string, number>) { this.knobbed?.(k); }
  /** The player's feedback: passed (the step's own words), or a nudge to try again. */
  feedback(text: string | null, retry: boolean) {
    if (text === null) { if (this.status) this.status.hidden = true; return; }
    if (retry) { this.say(text, true); return; }
    this.passed = true;
    this.showPassed(text, true);
  }
  /** After the step is passed: what follows it (a line said, a tag falling). */
  afterPass() { const f = this.afterPassed; this.afterPassed = null; f?.(); }
  setFacts(f: Record<string, string>) { this.facts = { ...f }; }

  /** The cards go (quickly, before the next step's come in). */
  leave() {
    this.dispose();
    for (const el of this.cards) { el.classList.remove('ed-in'); el.style.animationDelay = ''; el.classList.add('ed-out'); setTimeout(() => el.remove(), 160); }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.timers.forEach(t => clearTimeout(t)); this.timers = [];
    cancelAnimationFrame(this.raf);
    this.c.voice?.stop();
    try { window.speechSynthesis?.cancel(); } catch { /* none */ }
  }

  // ---- shared pieces ----
  private later(ms: number, f: () => void) { this.timers.push(window.setTimeout(() => { if (!this.disposed) f(); }, ms)); }
  private add<T extends HTMLElement>(el: T, box: { left?: number; top?: number; right?: number; bottom?: number; width?: number }): T {
    for (const [k, v] of Object.entries(box)) if (v !== undefined) el.style.setProperty(k, `${v}px`);
    this.cards.push(el);
    return el;
  }
  private card(cls: string, say: string, box: Parameters<EdStep['add']>[1]) { return this.add(h('div', { class: `ed-card ${cls}`, 'data-say': say }), box); }

  /** Amy's card: who speaks, her line lit as she says it (marks underlined, highlights), a button to hear it again. */
  private amyCard(box: Parameters<EdStep['add']>[1], face = false) {
    const who = this.c.lesson.editorial?.agent ?? 'Amy · Check-in agent';
    const root = this.card('ed-amy', 'Amy\'s card', box);
    const rep = h('button', { class: 'rep', type: 'button', 'aria-label': 'Hear it again', title: 'Hear it again' }, ICON.speaker);
    const label = h('p', { class: 'ed-label' }, `<span>${esc(who)}</span>`); label.append(rep);
    const line = h('p', { class: 'ed-line', 'aria-live': 'polite' });
    root.append(label, line);
    this.amy = { root, line, rep, last: null };
    rep.onclick = () => { if (this.amy?.last) void this.sayLine(this.amy.last); };
    if (face) {
      const f = this.c.lesson.editorial?.face, a = (globalThis as { __ASSETS?: Record<string, { img: HTMLImageElement; w: number; h: number }> }).__ASSETS?.[f?.asset ?? 'agent'];
      const el = this.add(h('div', { class: 'ed-face', 'aria-hidden': 'true' }), { left: (box.left ?? 0) - 96, top: (box.top ?? 0) + 14 });
      if (f && a) { const s = 84 / (f.r * 2); el.style.backgroundImage = `url("${a.img.src}")`; el.style.backgroundSize = `${a.w * s}px ${a.h * s}px`; el.style.backgroundPosition = `${-(f.x - f.r) * s}px ${-(f.y - f.r) * s}px`; }
    }
    return this.amy;
  }
  /** A line of Amy's in her card, said, its words lit; resolves when it is over (at once when the step has gone). */
  private sayLine(l: EdLine): Promise<void> {
    const a = this.amy, v = this.c.voice, text = this.c.lesson.audio?.[l.audio]?.text ?? '';
    if (!a || !text) return Promise.resolve();
    a.last = l;
    a.line.classList.add('swap');
    return new Promise(res => {
      this.later(a.line.textContent ? 130 : 0, () => {
        const spans = wordsOf(text, a.line), times = v?.wordTimes(l.audio) ?? [];
        decorate(spans, l.mark, 'mark'); decorate(spans, l.hl, 'hl'); decorate(spans, l.warn, 'warn');
        a.line.classList.remove('swap');
        if (!v) { res(); return; }
        a.line.classList.add('playing');
        v.play(l.audio, { rate: this.rate, tick: t => light(spans, times, t), end: () => { a.line.classList.remove('playing'); res(); } });
      });
    });
  }
  /** Amy's card with words of its own (a live reply, a filler while she thinks), said by the browser's voice. */
  private liveLine(text: string, filler = false) {
    const a = this.amy;
    if (!a) return;
    a.last = null;
    a.line.classList.remove('playing');
    if (filler) { a.line.innerHTML = `<span class="filler">${esc(text)}…</span>`; return; }
    a.line.innerHTML = liveMarks(text);
    a.rep.onclick = () => this.speakLive(text);
    this.speakLive(text);
  }
  private speakLive(text: string) {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth || this.c.on.muted()) return;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text), voices = synth.getVoices();
      const pref = ['Kate', 'Serena', 'Martha', 'Stephanie', 'Google UK English Female', 'Libby', 'Sonia'];
      u.voice = voices.find(x => x.lang.startsWith('en-GB') && pref.some(p => x.name.includes(p))) ?? voices.find(x => x.lang.startsWith('en-GB')) ?? null;
      u.lang = 'en-GB'; u.rate = this.rate < 1 ? .85 : 1;
      synth.speak(u);
    } catch { /* no voice here */ }
  }
  /** A model line said (the learner's, a phrase): its words lit in an element's tiles or spans. */
  private model(id: string, spans?: HTMLElement[]): Promise<void> {
    const v = this.c.voice;
    if (!v || !this.c.lesson.audio?.[id]) return Promise.resolve();
    const times = v.wordTimes(id);
    return new Promise(res => v.play(id, { tick: t => spans?.forEach((s, i) => { const w = times[i]; s.classList.toggle('lit', !!w && t >= w[0] - .03 && t < w[1] + .12); }), end: () => { spans?.forEach(s => s.classList.remove('lit')); res(); } }));
  }

  /** The microphone (a demo): it listens for a moment, bars moving as a voice would, then says it heard. */
  private mic(label: string, opts: { cue?: boolean } = {}) {
    const btn = h('button', { class: `ed-mic${opts.cue ? ' cue' : ''}`, type: 'button', 'aria-label': `${label} (a demo: nothing is recorded)`, title: 'Speak (a demo: nothing is recorded)' }, ICON.mic);
    const lab = h('span', { class: 'ed-miclab' }, esc(label));
    return { btn, lab, label };
  }
  private listen(m: { btn: HTMLButtonElement; lab: HTMLElement; label: string }, seconds: number): Promise<void> {
    m.btn.classList.remove('cue', 'ok'); m.btn.classList.add('on'); m.btn.disabled = true;
    this.c.voice?.stop();
    const wave = h('span', { class: 'ed-wave', 'aria-hidden': 'true' }, '<i></i>'.repeat(14)), bars = [...wave.children] as HTMLElement[];
    m.lab.replaceChildren('Listening… ', wave);
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      bars.forEach((b, i) => { const v = Math.max(.12, Math.min(1, (.35 + .65 * Math.abs(Math.sin(i * .8 + t * 9) * Math.sin(i * .3 - t * 5))) * Math.min(1, t * 3, (seconds - t) * 3))); b.style.height = `${(v * 22).toFixed(1)}px`; });
      if (t < seconds && !this.disposed) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
    return new Promise(res => this.later(seconds * 1000, () => {
      m.btn.classList.remove('on'); m.btn.classList.add('ok'); m.btn.innerHTML = ICON.check;
      m.lab.innerHTML = 'Got it <span class="ed-demo" title="Speech is not analysed in this demo">DEMO</span>';
      this.c.on.said();
      res();
    }));
  }
  private resetMic(m: { btn: HTMLButtonElement; lab: HTMLElement; label: string }, cue = true) {
    m.btn.className = `ed-mic${cue ? ' cue' : ''}`; m.btn.innerHTML = ICON.mic; m.btn.disabled = false; m.lab.textContent = m.label;
  }

  /** A status line in the main card (a nudge: warm sand; done: sage). */
  private say(text: string, warn: boolean) {
    if (!this.status) return;
    this.status.hidden = false;
    this.status.className = `ed-status${warn ? ' warn' : ''}`;
    this.status.innerHTML = `${warn ? ICON.warn : ICON.check}<span>${rich(text)}</span>`;
  }
  /** Passed: its words in the main card, and the way on. */
  private showPassed(text: string, now: boolean) {
    if (text) this.say(text, false);
    if (!this.foot || this.step.end) return;
    this.foot.hidden = false;
    const b = this.foot.querySelector<HTMLButtonElement>('.ed-go');
    if (b && now) { b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
  }
  /** The main card's status line and its way on (shown once the task is done; at once for a step with none). */
  private tail(card: HTMLElement, label = 'Continue') {
    this.main = card;
    this.status = h('p', { class: 'ed-status', role: 'status', hidden: true });
    this.foot = h('div', { class: 'ed-foot', hidden: !!this.step.goal });
    const go = h('button', { class: 'ed-primary ed-go', type: 'button' }, `<span>${esc(label)}</span>${ICON.next}`);
    go.onclick = () => this.c.on.next();
    this.foot.append(go);
    card.append(this.status, this.foot);
  }

  // ---- 01 the briefing ----
  private brief() {
    const e = this.ed, card = this.card('ed-brief', 'the briefing', { left: 44, top: 37, width: 392 });
    card.innerHTML = `<p class="ed-label">${esc(e.kicker ?? '')}</p><h3>${esc(e.title ?? '')}</h3><p class="body">${rich(e.body ?? '')}</p>`;
    const ul = h('ul', { class: 'ed-goals' });
    for (const g of e.goals ?? []) ul.append(h('li', {}, `<span class="gi">${ICON[(g.icon ?? 'pass') as keyof typeof ICON] ?? ICON.pass}</span><span><b>${esc(g.text)}</b>${g.note ? `<span>${esc(g.note)}</span>` : ''}</span>`));
    card.append(ul);
    if (e.meta) card.append(h('p', { class: 'ed-meta' }, esc(e.meta)));
    this.tail(card, e.button ?? 'Start');
  }

  // ---- 02 spot and name: Amy asks for a thing, the learner taps it on the photo, then says its name ----
  private spot() {
    const e = this.ed, items = e.items ?? [], pins = this.c.lesson.pins ?? {};
    this.amyCard({ left: 44, top: 37, width: 320 });
    const task = this.card('sand ed-task', 'the task card', { left: 596, top: 37, width: 320 });
    const label = h('p', { class: 'ed-label' }), body = h('div');
    task.append(label, body);
    this.tail(task);
    const found = new Set<string>(this.passed ? items.map(i => i.pin) : []);
    let at = this.passed ? items.length : 0, phase: 'ask' | 'say' | 'done' = this.passed ? 'done' : 'ask';
    const count = () => `<span>Spot &amp; name</span><span class="count">${Math.min(at + 1, items.length)} of ${items.length}</span>`;
    const asking = () => {
      phase = 'ask';
      label.innerHTML = count();
      body.innerHTML = `<p class="ed-status" style="margin-top: 10px; color: #3C4A50">${ICON.target}<span>Tap what Amy asks for, on the counter or at your feet.</span></p>`;
      void this.sayLine(typeof items[at].ask === 'string' ? { audio: items[at].ask as string } : items[at].ask as EdLine);
    };
    const named = (i: number) => {
      const it = items[i], p = pins[it.pin];
      phase = 'say';
      found.add(it.pin); this.c.pins([...found], true); this.c.on.chime();
      label.innerHTML = count();
      const m = this.mic('Say the word', { cue: true });
      body.innerHTML = `<div class="ed-phrase big"><span>${esc(nb(p?.text ?? it.pin))}</span>${it.ipa ? `<span class="ipa">${esc(it.ipa)}</span>` : ''}</div>${it.note ? `<p class="ed-use" style="margin-top: 6px">${rich(it.note)}</p>` : ''}`;
      const hear = h('button', { class: 'ed-ctl', type: 'button', style: 'margin-left: 0' }, `${ICON.speaker}<span>Hear it</span>`);
      const skip = h('button', { class: 'ed-link', type: 'button' }, 'Skip');
      const row = h('div', { class: 'ed-microw' }); row.append(m.btn, m.lab, skip);
      const ctl = h('div', { style: 'margin-top: 10px' }); ctl.append(hear);
      body.append(ctl, row);
      hear.onclick = () => void this.model(it.word);
      const on = () => { at++; if (at >= items.length) { phase = 'done'; label.innerHTML = '<span>Spot &amp; name</span><span class="count">Done</span>'; body.replaceChildren(); this.c.on.flowDone(); } else asking(); };
      m.btn.onclick = () => { skip.hidden = true; void this.listen(m, 1.3).then(() => this.later(500, on)); };
      skip.onclick = () => on();
      void this.model(it.word);
    };
    let wrongTimer = 0;
    this.clicker = (x, y) => {
      if (phase !== 'ask') return false;
      const hit = items.find(it => this.c.on.hits(it.pin, x, y));
      if (!hit) return false;
      if (hit === items[at]) { named(at); return true; }
      // another thing: named, and the ask said again
      const want = pins[items[at].pin]?.text ?? '', got = pins[hit.pin]?.text ?? '';
      this.c.pins([...found, hit.pin], false);
      clearTimeout(wrongTimer); wrongTimer = window.setTimeout(() => { if (!this.disposed && phase === 'ask') this.c.pins([...found]); }, 1600);
      this.timers.push(wrongTimer);
      body.innerHTML = `<p class="ed-status warn" style="margin-top: 10px">${ICON.warn}<span>That's the <b>${esc(got)}</b>. Amy asked for the <b>${esc(want)}</b>.</span></p>`;
      void this.model(hit.word);
      return true;
    };
    this.hover = (x, y) => phase === 'ask' && items.some(it => this.c.on.hits(it.pin, x, y));
    if (this.passed) { label.innerHTML = '<span>Spot &amp; name</span><span class="count">Done</span>'; this.c.pins([...found]); void Promise.resolve().then(() => { if (this.amy) this.amy.line.textContent = this.c.lesson.audio?.[(items.at(-1)?.ask as string) ?? '']?.text ?? ''; }); }
    else { label.innerHTML = count(); this.c.pins([]); this.starts.push(asking); }
  }

  // ---- 03 / 09 an announcement: heard, its key facts caught; then its words shown, what mattered lit ----
  private pa() {
    const e = this.ed, qs = e.questions ?? [], id = e.audio ?? '';
    const card = this.card('ed-pa', 'the announcement card', { left: 572, top: 37, width: 344 });
    const wave = h('div', { class: 'wave', 'aria-hidden': 'true' }), peaks = this.c.voice?.peaks(id, 46) ?? [];
    const bars = peaks.map(p => { const b = h('i'); b.style.height = `${Math.round(6 + p * 40)}px`; wave.append(b); return b; });
    const play = h('button', { class: 'ed-ctl', type: 'button' }, `${ICON.play}<span>Play again</span>`);
    const slow = h('button', { class: 'ed-ctl', type: 'button', 'aria-pressed': 'false' }, 'Slow');
    const ctl = h('div', { class: 'ctl' }); ctl.append(play, slow);
    card.append(h('p', { class: 'ed-label' }, `<span>${esc(e.label ?? 'Announcement')}</span>`), wave, ctl);
    const list = h('div', { class: 'ed-qs' }), done = new Set<number>(this.passed ? qs.map((_, i) => i) : []);
    const facts = h('div', { class: 'ed-pafacts', hidden: true }), script = h('p', { class: 'script', hidden: true });
    // all caught: the questions fold into what was caught, and the words are shown
    const reveal = () => {
      list.hidden = true; card.classList.add('caught');
      facts.hidden = false;
      facts.innerHTML = qs.map(q => `<span class="ed-opt right">${ICON.check}<span>${esc(q.chips[q.answer])}</span></span>`).join('');
      script.hidden = false; script.innerHTML = mark(this.c.lesson.audio?.[id]?.text ?? '', e.hl, 'hl');
    };
    const cued = new Set<string>();
    const hear = () => {
      const v = this.c.voice;
      if (!v) return;
      const len = this.c.lesson.audio?.[id]?.seconds ?? 1, times = v.wordTimes(id), words = (this.c.lesson.audio?.[id]?.text ?? '').split(/\s+/);
      play.disabled = true;
      v.play(id, {
        rate: this.rate,
        tick: t => {
          const k = Math.round(t / len * bars.length); bars.forEach((b, i) => b.classList.toggle('p', i < k));
          // a cue: a move played as a word is said (the board flipping as the gate change is heard)
          for (const cu of e.cues ?? []) { const w = words.findIndex(x => norm(x) === norm(cu.word)); if (w >= 0 && times[w] && t >= times[w][0] && !cued.has(cu.word)) { cued.add(cu.word); this.c.on.move(cu.move); } }
        },
        end: () => { play.disabled = false; bars.forEach(b => b.classList.add('p')); },
      });
    };
    play.onclick = () => hear();
    slow.onclick = () => { this.rate = this.rate < 1 ? 1 : .8; slow.setAttribute('aria-pressed', String(this.rate < 1)); hear(); };
    const whys: HTMLElement[] = [];
    qs.forEach((q, qi) => {
      const row = h('div', { class: 'ed-q' }), opts = h('div', { class: 'opts', role: 'group', 'aria-label': q.q }), why = h('p', { class: 'why', hidden: true });
      row.append(h('p', {}, esc(q.q)), opts, why); whys.push(why);
      q.chips.forEach((ch, ci) => {
        const b = h('button', { class: 'ed-opt', type: 'button' }, `<span>${esc(ch)}</span>`);
        b.onclick = () => {
          // one explanation at a time: the latest answer's
          whys.forEach(w => { if (w !== why) w.hidden = true; });
          if (ci === q.answer) {
            b.classList.add('right'); b.insertAdjacentHTML('afterbegin', ICON.check);
            opts.querySelectorAll('button').forEach(x => { (x as HTMLButtonElement).disabled = true; x.classList.remove('wrong'); });
            why.hidden = false; why.className = 'why'; why.innerHTML = rich(q.explain ?? '');
            done.add(qi); this.c.on.chime();
            if (done.size === qs.length) this.later(900, () => { reveal(); this.c.on.flowDone(); });
          } else {
            b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
            why.hidden = false; why.className = 'why warn'; why.innerHTML = `${ICON.warn}<span>${rich(q.wrong ?? 'Not quite. Play it again and listen for it.')}</span>`;
          }
        };
        opts.append(b);
      });
      list.append(row);
    });
    card.append(list, facts, script);
    if (this.passed) reveal();
    this.tail(card);
    if (!this.passed) this.starts.push(hear);
  }

  // ---- 04 polite requests: the blunt way struck out, the polite one built from tiles, heard, then said ----
  private build() {
    const e = this.ed, all = e.sentences ?? [];
    const card = this.card('sand ed-task', 'the build card', { left: 44, top: 37, width: 360 });
    const label = h('p', { class: 'ed-label' }), body = h('div');
    card.append(label, body);
    this.tail(card);
    let at = 0;
    const show = () => {
      if (this.passed || at >= all.length) {
        label.innerHTML = `<span>${esc(e.title ?? 'Make it polite')}</span><span class="count">All ${all.length}</span>`;
        body.innerHTML = `<ul class="ed-keys" style="margin-top: 10px">${all.map(b => `<li>${ICON.check}<span>“${esc(b.tiles.join(' '))}”</span></li>`).join('')}</ul>${e.softer ? `<p class="ed-use">${rich(e.softer)}</p>` : ''}`;
        return;
      }
      const b = all[at];
      label.innerHTML = `<span>${esc(e.title ?? 'Make it polite')}</span><span class="count">${at + 1} of ${all.length}</span>`;
      body.innerHTML = `<p class="ed-blunt"><span class="tag">Blunt</span><s>${esc(b.from)}</s></p>`;
      const line = h('div', { class: 'ed-build empty', 'data-empty': 'Tap the words in order' }), pool = h('div', { class: 'ed-pool' }), say = h('p', { class: 'ed-status', hidden: true });
      // the tiles shuffled the same way each time for one sentence, so a retry finds them where they were
      const tiles = [...b.tiles.map((t, k) => ({ t, k })), ...(b.extra ?? []).map(t => ({ t, k: -1 }))];
      let seed = at * 7919 + 17;
      for (let i = tiles.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
      const placed: { k: number; el: HTMLButtonElement }[] = [];
      const check = () => {
        line.classList.toggle('empty', !placed.length);
        if (placed.length !== b.tiles.length) { say.hidden = true; return; }
        if (placed.every((p, i) => p.k === i)) { built(placed.map(p => p.el)); return; }
        line.classList.remove('wrong'); void line.offsetWidth; line.classList.add('wrong');
        const first = placed.findIndex((p, i) => p.k !== i);
        say.hidden = false; say.className = 'ed-status warn';
        say.innerHTML = `${ICON.warn}<span>${first === 0 ? `Start with “${esc(b.tiles[0])}”.` : `After “${esc(b.tiles[first - 1])}” comes another word.`}</span>`;
      };
      for (const tile of tiles) {
        const el = h('button', { class: 'ed-tile', type: 'button' }, esc(tile.t));
        el.onclick = () => {
          if (line.classList.contains('right')) return;
          const i = placed.findIndex(p => p.el === el);
          if (i >= 0) { placed.splice(i, 1); pool.append(el); } else { placed.push({ k: tile.k, el }); line.append(el); }
          check();
        };
        pool.append(el);
      }
      body.append(line, pool, say);
      const built = (els: HTMLButtonElement[]) => {
        line.classList.remove('wrong'); line.classList.add('right'); els.forEach(t => { t.disabled = true; });
        pool.remove();
        say.hidden = false; say.className = 'ed-status'; say.innerHTML = `${ICON.check}<span>${rich(b.note ?? 'Polite.')}</span>`;
        this.c.on.chime();
        const m = this.mic('Speak phrase'), next = h('button', { class: 'ed-link', type: 'button' }, at + 1 < all.length ? 'Next sentence' : 'Done');
        const row = h('div', { class: 'ed-microw' }); row.append(m.btn, m.lab, next);
        if (b.use) body.append(h('p', { class: 'ed-use' }, `You'll use it: ${esc(b.use)}`));
        body.append(row);
        m.btn.disabled = true; m.lab.textContent = 'Listen first…';
        const on = () => { at++; show(); if (at >= all.length) this.c.on.flowDone(); };
        next.onclick = on;
        m.btn.onclick = () => { next.hidden = true; void this.listen(m, 2).then(() => this.later(600, on)); };
        void this.model(b.audio, els).then(() => { if (!this.disposed && !m.btn.classList.contains('ok')) { m.btn.disabled = false; m.btn.classList.add('cue'); m.lab.textContent = m.label; } });
      };
    };
    show();
  }

  // ---- 05 a request said: Amy names the seat, the learner asks for the window, the pass changes ----
  private request() {
    const e = this.ed;
    this.amyCard({ left: 44, top: 37, width: 320 });
    const task = this.card('sand ed-task', 'the task card', { left: 44, bottom: 30, width: 320 });
    const phrase = this.c.lesson.audio?.[e.phrase ?? '']?.text ?? '';
    task.append(h('p', { class: 'ed-label' }, `<span>${esc(e.task ?? '')}</span>`));
    const box = h('div', { class: 'ed-phrase' }, mark(phrase, e.phraseHl, 'hl'));
    const m = this.mic('Speak phrase'), type = h('button', { class: 'ed-link', type: 'button' }, 'Type instead');
    const row = h('div', { class: 'ed-microw' }); row.append(m.btn, m.lab, type);
    task.append(box, row);
    this.tail(task);
    if (this.passed) { row.hidden = true; void Promise.resolve().then(() => { if (this.amy && e.reply) this.amy.line.textContent = this.c.lesson.audio?.[e.reply.audio]?.text ?? ''; }); return; }
    const granted = async (said: string, blunt: boolean) => {
      row.hidden = true;
      this.c.on.facts({ 'said-window': said, ...(blunt ? { 'tip-said': said, 'tip-better': phrase } : {}) });
      const reply = blunt ? e.brisk ?? e.reply : e.reply;
      if (reply) await this.sayLine(reply);
      if (this.disposed) return;
      this.c.on.facts(e.sets ?? {});
      this.c.on.flowDone();
      if (blunt) this.say(`It worked, but it sounded blunt. Next time: “${phrase}”`, true);
    };
    m.btn.onclick = () => { type.hidden = true; void this.listen(m, 2.2).then(() => granted(phrase, false)); };
    type.onclick = () => {
      type.hidden = true; m.btn.hidden = true; m.lab.hidden = true;
      const form = h('form', { style: 'display: flex; gap: 10px; align-items: center' }), input = h('input', { type: 'text', placeholder: 'Type your request…', maxlength: '160', 'aria-label': 'Your request', autocomplete: 'off' });
      const send = h('button', { class: 'ed-send', type: 'submit', style: 'height: 36px' }, `<span>Send</span>${ICON.next}`);
      box.replaceChildren(input); form.append(send); row.append(form);
      input.addEventListener('keydown', ev => ev.stopPropagation());
      input.focus();
      form.onsubmit = ev => {
        ev.preventDefault();
        const said = input.value.trim();
        if (!said) return;
        const window_ = /window/i.test(said);
        if (!window_) { this.say('Ask for the **window** seat.', true); return; }
        box.textContent = said;
        this.c.on.said();
        void granted(said, !isPolite(said));
      };
    };
    this.starts.push(() => { void this.sayLine(e.say?.[0] ?? { audio: '' }).then(() => { if (!this.disposed && !m.btn.classList.contains('on') && !m.btn.classList.contains('ok')) m.btn.classList.add('cue'); }); });
  }

  // ---- 06 the bag: over the limit; asked politely, things go to the carry-on (one is blocked) until it is under ----
  private repack() {
    const e = this.ed, g = this.step.goal, items = e.things ?? [];
    const total = (k: Record<string, number>) => { let v = e.weight ?? 0; for (const it of items) if (it.knob && (k[it.knob] ?? 0) > 0) v -= it.kg; return Math.round(v * 10) / 10; };
    const panel = this.card('paper ed-repack', 'the repack panel', { left: 44, top: 37, width: 336 });
    panel.append(h('p', { class: 'ed-label' }, `<b>${esc(e.title ?? '')}</b>`));
    const askText = this.c.lesson.audio?.[e.phrase ?? '']?.text ?? '';
    const ask = h('div', { class: 'ed-spoken' }), said = h('span');
    const m = this.mic('Speak phrase');
    m.lab.className = 'ed-asklab';
    ask.append(said, m.btn);
    const list = h('ul', { class: 'ed-items' }), weight = h('div', { class: 'ed-weight' });
    panel.append(ask, list, weight);
    this.tail(panel);
    let asked = this.passed || this.facts['said-move'] !== undefined;
    const showAsk = () => {
      if (asked) { said.innerHTML = `<span class="q">Spoken:</span> “${esc(this.facts['said-move'] ?? askText)}”`; m.btn.replaceWith(h('span', { class: 'ok' }, ICON.check)); }
      else said.innerHTML = `<span class="q">First, ask Amy:</span> “${mark(nb(askText), e.phraseHl?.map(nb), 'hl')}”`;
      list.querySelectorAll('.ed-item').forEach(li => li.classList.toggle('off', !asked));
    };
    const rows = new Map<string, { li: HTMLElement; act: HTMLButtonElement }>();
    let knobs: Record<string, number> = { ...this.state.knobs };
    const paint = () => {
      for (const it of items) {
        const r = rows.get(it.label)!, moved = !!it.knob && (knobs[it.knob] ?? 0) > 0;
        if (it.blocked && r.li.classList.contains('blocked')) continue;
        r.act.className = `act${moved ? ' done' : it.tone === 'sand' ? ' sand' : ''}`;
        r.act.innerHTML = moved ? `${ICON.check}<span>${esc(it.done ?? 'In carry-on')}</span>` : esc(it.action);
        r.act.disabled = !asked || (this.passed && !moved);
      }
      const v = total(knobs), lim = e.limit ?? 23, over = v - lim, max = (e.weight ?? lim) + .4;
      weight.innerHTML = `<div class="ed-wrow"><span>Weight: <b>${v.toFixed(1)}</b> / ${lim.toFixed(1)}&nbsp;kg</span><span class="ed-over${over <= 1e-9 ? ' ok' : ''}">${over > 1e-9 ? `${over.toFixed(1)} kg over limit` : 'Within the limit'}</span></div>`
        + `<div class="ed-wbar"><i style="width: ${Math.min(v, lim) / max * 100}%"></i><i class="over" style="left: ${lim / max * 100}%; width: ${Math.max(0, over) / max * 100}%"></i><b style="left: ${lim / max * 100}%"></b></div>`;
    };
    for (const it of items) {
      const li = h('li', { class: 'ed-item', 'data-say': `the item “${it.label}”` }), act = h('button', { class: 'act', type: 'button' });
      li.innerHTML = `${ICON[(it.icon ?? 'bag') as keyof typeof ICON] ?? ''}<span class="nm">${esc(it.label)}<span class="kg">${it.kg}&nbsp;kg</span></span>`;
      li.append(act); list.append(li); rows.set(it.label, { li, act });
      act.onclick = () => {
        if (!asked) return;
        if (it.blocked) {
          li.classList.add('blocked'); act.className = 'act coral'; act.textContent = it.blocked; act.disabled = true;
          if (it.say) void this.sayLine(it.say);
          return;
        }
        if (!it.knob) return;
        const k = this.c.lesson.knobs[it.knob], out = (knobs[it.knob] ?? 0) === 0;
        this.c.on.knob(it.knob, out ? k.stops.length - 1 : 0);
        if (out && it.img) this.fly(it.img, li);
      };
    }
    showAsk(); paint();
    this.knobbed = k => { knobs = { ...k }; paint(); };
    // the photo's marks: the tags under the display, the carry-on's outline
    const tags = this.add(h('div', { class: 'ed-tags', 'aria-hidden': 'true' }), {});
    tags.innerHTML = `<svg width="120" height="60"><path d="M60 4 L32 40 M60 4 L96 38" stroke="#D8D2C4" stroke-width="1.4" fill="none"/></svg><div class="ed-tag fee" style="--r: 26deg; left: -52px; top: 34px; transform: rotate(26deg)"><b>${esc(e.fee ?? '')}</b><br>Excess Fee</div><div class="ed-tag lim" style="left: 30px; top: 30px; transform: rotate(-28deg)">Limit:<br>${(e.limit ?? 23).toFixed(1)} kg</div>`;
    const fee = tags.querySelector<HTMLElement>('.ed-tag.fee')!;
    if (this.passed) fee.style.display = 'none';
    const outline = this.add(h('div', { class: 'ed-outline', 'aria-hidden': 'true' }), {});
    outline.innerHTML = `<svg><rect x="1" y="1" rx="18" ry="18" fill="none" stroke="#F7F3E8" stroke-width="2.2" stroke-dasharray="7 6" style="width: calc(100% - 2px); height: calc(100% - 2px)"/></svg><span>Carry-on</span>`;
    this.onPhoto.push(a => {
      const d = a('stage', e.hang ?? 'hang'), tl = a('stage', `${e.outline ?? 'carry'}TL`), br = a('stage', `${e.outline ?? 'carry'}BR`);
      if (d) { tags.style.transform = `translate(${Math.round(d[0])}px, ${Math.round(d[1])}px)`; tags.style.visibility = ''; } else tags.style.visibility = 'hidden';
      if (tl && br) { Object.assign(outline.style, { left: `${Math.round(tl[0])}px`, top: `${Math.round(tl[1])}px`, width: `${Math.round(br[0] - tl[0])}px`, height: `${Math.round(br[1] - tl[1])}px`, visibility: '' }); } else outline.style.visibility = 'hidden';
    });
    this.amyCard({ left: 712, top: 37, width: 230 }, true);
    m.btn.onclick = () => {
      void this.listen(m, 2.2).then(async () => {
        if (this.disposed) return;
        asked = true; this.facts['said-move'] = askText; this.c.on.facts({ 'said-move': askText });
        showAsk(); paint();
        if (e.ok) await this.sayLine(e.ok);
      });
    };
    // passed: the list folds into a line of what moved (the panel keeps room for its words and its way on)
    const fold = () => {
      const on = items.filter(it => it.knob && (knobs[it.knob] ?? 0) > 0), moved = on.filter(it => it.tone !== 'sand').map(it => it.label.toLowerCase()), worn = on.filter(it => it.tone === 'sand').map(it => it.label.toLowerCase());
      const said = [moved.length ? `${moved.join(' and ')} to the carry-on` : '', worn.length ? `${worn.join(' and ')} worn` : ''].filter(Boolean).join(', ') || 'repacked';
      list.replaceChildren(h('li', { class: 'ed-item' }, `${ICON.bag.replace('<svg', '<svg class="ic"')}<span class="nm">${esc(said[0].toUpperCase() + said.slice(1))}</span><span class="act done">${ICON.check}<span>Done</span></span>`));
    };
    if (this.passed) fold();
    this.afterPassed = () => {
      fold();
      fee.classList.add('gone');
      this.c.on.facts({ fee: 'saved' });
      if (e.under) this.later(300, () => void this.sayLine(e.under!));
    };
    if (!this.passed) this.starts.push(() => { void this.sayLine(e.say?.[0] ?? { audio: '' }).then(() => { if (!this.disposed && !asked) m.btn.classList.add('cue'); }); });
    else void Promise.resolve().then(() => { if (this.amy && e.under) this.amy.line.textContent = this.c.lesson.audio?.[e.under.audio]?.text ?? ''; });
    void g;
  }
  /** A thing's picture flying from the suitcase into the carry-on (its row lights). */
  private fly(img: string, row: HTMLElement) {
    const src = (globalThis as { __ASSETS?: Record<string, { img: HTMLImageElement }> }).__ASSETS?.[img]?.img.src, out = this.cards.find(c => c.classList.contains('ed-outline'));
    if (!src || !out) return;
    const k = this.c.stage.getBoundingClientRect().width / STAGE.w || 1, s = this.c.stage.getBoundingClientRect();
    const box = (el: Element): [number, number, number, number] => { const r = el.getBoundingClientRect(); return [(r.left - s.left) / k, (r.top - s.top) / k, r.width / k, r.height / k]; };
    const ic = row.querySelector('svg') ?? row, [ox, oy, ow, oh] = box(out);
    flyPicture(this.c.stage, src, box(ic), [ox + ow / 2 - 30, oy + oh / 2 - 30, 60, 60], this.c.reduced());
    this.later(700, () => { out.classList.remove('pulse'); void out.offsetWidth; out.classList.add('pulse'); });
  }

  // ---- 07 a reply: Amy asks the security question; the learner taps a reply and says it; Amy answers what was said ----
  private reply() {
    const e = this.ed, g = this.step.goal, replies = e.replies ?? [];
    this.amyCard({ left: 44, top: 37, width: 350 });
    const card = this.card('sand ed-task', 'the reply card', { left: 44, bottom: 22, width: 350 });
    card.append(h('p', { class: 'ed-label' }, `<span>${esc(e.task ?? 'Your answer · tap it, then say it')}</span>`));
    const list = h('div', { class: 'ed-replies', role: 'group', 'aria-label': 'Your answer' });
    card.append(list);
    this.tail(card);
    const right = g?.kind === 'choice' ? g.answer : undefined;
    let busy = false;
    for (const r of replies) {
      const b = h('button', { class: `ed-reply${this.passed && r.text === right ? ' right' : ''}`, type: 'button', disabled: this.passed, hidden: this.passed && r.text !== right }, `<span>${esc(r.text)}</span><span class="m">${ICON.mic}</span>`);
      b.onclick = () => {
        if (busy || this.passed) return;
        busy = true;
        list.querySelectorAll('button').forEach(x => { (x as HTMLButtonElement).disabled = true; });
        b.classList.add('on');
        const lis = h('span', { class: 'lis' }, `<span class="ed-wave" aria-hidden="true">${'<i></i>'.repeat(10)}</span><span>Listening… say it now</span>`);
        b.firstElementChild?.append(lis);
        const bars = [...lis.querySelectorAll<HTMLElement>('.ed-wave i')], t0 = performance.now();
        const tick = (now: number) => { const t = (now - t0) / 1000; bars.forEach((x, i) => { x.style.height = `${(4 + 14 * Math.abs(Math.sin(i * .9 + t * 8) * Math.sin(i * .35 - t * 4.5))).toFixed(1)}px`; }); if (b.classList.contains('on') && !this.disposed) this.raf = requestAnimationFrame(tick); };
        this.raf = requestAnimationFrame(tick);
        this.c.voice?.stop();
        this.later(1600, async () => {
          b.classList.remove('on'); lis.remove();
          this.c.on.said();
          const ok = r.text === right;
          if (r.react) await this.sayLine(r.react);
          if (this.disposed) return;
          if (ok) { b.classList.add('right'); list.querySelectorAll<HTMLElement>('.ed-reply').forEach(x => { if (x !== b) x.hidden = true; }); } else b.classList.add('tried');
          if (!ok && r.better && !this.facts['slip-said']) this.c.on.facts({ 'slip-said': r.text, 'slip-better': r.better });
          this.c.on.answer(r.text);
          busy = false;
          if (!ok) list.querySelectorAll<HTMLButtonElement>('.ed-reply:not(.tried)').forEach(x => { x.disabled = false; });
        });
      };
      list.append(b);
    }
    if (!this.passed) this.starts.push(() => void this.sayLine(e.say?.[0] ?? { audio: '' }));
    else void Promise.resolve().then(() => { const ok = replies.find(r => r.text === right); if (this.amy && ok?.react) this.amy.line.textContent = this.c.lesson.audio?.[ok.react.audio]?.text ?? ''; });
  }

  // ---- 08 ask Amy: a live conversation; keywords start a sentence, the pass fills in as she answers ----
  private ask() {
    const e = this.ed, t = this.step.talk!;
    this.amyCard({ left: 44, top: 37, width: 320 });
    // the learner's line, and under it the word on it (polite, or what is more natural): one stack, standing on the bar
    const stack = this.add(h('div', { class: 'ed-youstack', 'data-say': 'your line' }), { left: 652, bottom: 90, width: 286 });
    const you = h('div', { class: 'ed-card ed-you', hidden: true });
    const youLine = h('p', { class: 'ed-line' });
    you.append(h('p', { class: 'ed-label' }, `<span>You</span><span class="av">${ICON.you}</span>`), youLine);
    const badge = h('div', { class: 'ed-badge', hidden: true });
    const coach = h('div', { class: 'ed-card sand ed-coachnote', hidden: true, 'data-say': 'the coaching note' });
    stack.append(you, badge, coach);
    const bar = this.add(h('div', { class: 'ed-bottom', 'data-say': 'the input bar' }), {});
    const input = h('input', { class: 'ed-input', type: 'text', maxlength: '200', placeholder: `Ask ${(t.who ?? 'Amy').split(/[ ,·]/)[0]} something…`, 'aria-label': 'What you say', autocomplete: 'off', spellcheck: 'true' });
    const m = this.mic('Speak');
    const send = h('button', { class: 'ed-send', type: 'submit' }, `<span>Send</span>${ICON.next}`);
    const form = h('form', { class: 'ed-form' }); form.append(input, m.btn, send);
    // done: the step's words and its way on in Amy's card, as every step's are in its main card (the bar stays for more questions)
    this.tail(this.amy!.root);
    const hint = this.card('sand ed-hint', 'the phrase hint', { left: 42, bottom: 92, width: 340 });
    hint.hidden = true;
    // no backend (an export with live conversations off): the tasks' own lines to pick, her written answers to them
    const offline = !this.c.on.talkUrl(), asks = new Map<string, HTMLButtonElement>();
    if (offline) {
      for (const g of t.goals) {
        if (!g.model) continue;
        const b = h('button', { class: 'ed-kw ed-ask', type: 'button', title: 'Live chat is off in this copy: pick a question' }, esc(g.model));
        b.onclick = () => void sendLine(g.model!);
        asks.set(g.id, b); bar.append(b);
      }
    }
    for (const k of offline ? [] : e.keywords ?? []) {
      const b = h('button', { class: 'ed-kw', type: 'button' }, esc(k.label));
      b.onclick = () => {
        if (k.hint) { hint.hidden = !hint.hidden; hint.innerHTML = `<p class="ed-label">Phrase hint</p><p class="ed-coach" style="margin-top: 6px">${rich(k.hint)}</p>`; return; }
        input.value = k.insert ?? ''; input.focus(); input.setSelectionRange(input.value.length, input.value.length);
        b.classList.add('used');
      };
      bar.append(b);
    }
    if (!offline) bar.append(form);
    input.addEventListener('keydown', ev => ev.stopPropagation());
    const history: { who: 'you' | 'them'; text: string }[] = [];
    const met = new Set<string>(this.passed ? t.goals.map(x => x.id) : []);
    let busy = false, turns = 0;
    const asked = () => { for (const [id, b] of asks) { b.classList.toggle('used', met.has(id)); b.disabled = met.has(id) || busy; } };
    asked();
    const required = t.goals.filter(x => !x.bonus);
    /** Her written answer to a task's line (no backend): that task met. */
    const written = (said: string) => {
      const g = t.goals.find(x => x.model === said) ?? t.goals.find(x => !met.has(x.id));
      return { reply: g?.answer ?? 'Of course.', met: g ? [g.id] : [], correction: null, better: null };
    };
    const sendLine = async (text: string) => {
      const said = text.trim(), url = this.c.on.talkUrl();
      if (!said || busy || this.disposed || (!url && !offline)) return;
      busy = true; input.value = ''; send.disabled = true; turns++; asked();
      hint.hidden = true; coach.hidden = true; badge.hidden = true;
      you.hidden = false; youLine.textContent = said;
      const polite = isPolite(said);
      if (polite) { badge.hidden = false; badge.className = 'ed-badge'; badge.innerHTML = `${ICON.check}<span>${esc(e.politeBadge ?? 'Polite phrasing')}</span>`; }
      const fill = (e.fillers ?? ['Let me check'])[turns % (e.fillers?.length || 1)];
      this.liveLine(fill, true);
      try {
        type Answer = { reply?: string; correction?: string | null; better?: string | null; met?: string[]; done?: boolean; error?: string };
        let j: Answer;
        if (url) {
          const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ step: this.step.id, history, input: said }) });
          j = await res.json() as Answer;
          if (this.disposed) return;
          if (!res.ok || !j.reply) throw new Error(j.error ?? res.statusText);
        } else {
          await new Promise<void>(r => this.later(650, r));
          if (this.disposed) return;
          j = written(said);
        }
        const reply = j.reply ?? '';
        history.push({ who: 'you', text: said }, { who: 'them', text: reply });
        this.liveLine(reply);
        if (j.better || j.correction) {
          coach.hidden = false; badge.hidden = true;
          // what is new in the better line lit (the word the learner left out)
          const have = new Set(said.split(/\s+/).map(norm)), lit = (j.better ?? '').split(/\s+/).map(w => have.has(norm(w)) ? esc(w) : `<span class="hl">${esc(w)}</span>`).join(' ');
          coach.innerHTML = (j.better ? `<p class="ed-coach"><b>More natural:</b> “${lit}”</p>` : '') + (j.correction ? `<p class="ed-coach rule">${esc(j.correction)}</p>` : '');
          if (!this.facts['tip-said'] && j.better) { this.facts['tip-said'] = said; this.c.on.facts({ 'tip-said': said, 'tip-better': j.better }); }
        }
        // what she answered goes on the pass (the time stamped, the way to the gate written in)
        for (const id of j.met ?? []) {
          if (met.has(id)) continue;
          met.add(id);
          const goal = t.goals.find(x => x.id === id);
          if (goal?.sets) this.c.on.facts(goal.sets);
          if (!this.facts[`said-${id}`] || (polite && !isPolite(this.facts[`said-${id}`]))) { this.facts[`said-${id}`] = said; this.c.on.facts({ [`said-${id}`]: said }); }
        }
        if (!this.passed && required.every(x => met.has(x.id))) this.c.on.talked();
      } catch (err) {
        if (!this.disposed) this.liveLine(`Sorry, I didn't catch that. (${(err as Error).message})`);
      } finally {
        busy = false; asked();
        if (!this.disposed) {
          const over = turns >= (t.maxTurns ?? 8);
          send.disabled = over; input.disabled = over; m.btn.disabled = over;
          if (over) { input.placeholder = 'That\'s all for now.'; if (!this.passed) this.c.on.talked(); }
        }
      }
    };
    form.onsubmit = ev => { ev.preventDefault(); void sendLine(input.value); };
    m.btn.onclick = () => {
      // a demo: "heard" as the model line of the first task not done yet, then sent
      const next = t.goals.find(x => !met.has(x.id)) ?? t.goals[0], line = next?.model ?? '';
      void this.listen(m, 1.6).then(() => {
        this.resetMic(m, false);
        if (!line) return;
        input.value = line;
        this.later(450, () => void sendLine(line));
      });
    };
    if (this.passed) { void Promise.resolve().then(() => this.amy && (this.amy.line.textContent = this.c.lesson.audio?.[t.opening]?.text ?? '')); return; }
    this.starts.push(() => {
      if (this.c.lesson.audio?.[t.opening]) void this.sayLine({ audio: t.opening }).then(() => { if (!this.disposed && !turns) input.focus({ preventScroll: true }); });
      else this.liveLine(t.opening);
    });
  }

  // ---- 10 the recap: the pass stamped, what was won, the phrases used, a coaching tip ----
  private recap() {
    const e = this.ed, f = this.facts;
    const chips = this.add(h('div', { class: 'ed-chips' }), { left: 43, top: 330 });
    // under the pass, wherever its paper ends
    this.onPhoto.push(() => { const p = this.c.pass.root; if (!p.hidden && p.offsetHeight) chips.style.top = `${p.offsetTop + p.offsetHeight + 14}px`; });
    for (const o of e.outcomes ?? []) if (!o.fact || f[o.fact]) chips.append(h('span', { class: 'ed-outcome' }, `${ICON.check}<span>${esc(o.text)}</span>`));
    const card = this.card('ed-recap', 'the recap', { left: 622, top: 30, width: 318, bottom: -16 });
    card.style.paddingBottom = '28px';
    card.innerHTML = `<h3>${esc(e.title ?? 'Your lesson recap')}</h3><p class="ed-label">Key phrases used</p>`;
    const ul = h('ul', { class: 'ed-keys' });
    for (const p of e.phrases ?? []) {
      const said = (p.facts ?? []).map(k => f[k]).find(Boolean), ok = !!said && isPolite(said);
      ul.append(h('li', { class: ok ? '' : 'todo' }, `${ok ? ICON.check : ICON.ring}<span>“${esc(nb(ok ? said! : p.text))}”${ok ? '' : '<small>Practise this one</small>'}</span>`));
    }
    card.append(ul);
    // the tip: the learner's own slip (the live talk's, else a reply's), with what is new in the better one lit
    const own = f['tip-said'] ? ['tip-said', 'tip-better'] : f['slip-said'] ? ['slip-said', 'slip-better'] : null;
    const said = own ? f[own[0]] : e.tip?.said ?? '', better = own ? f[own[1]] ?? '' : e.tip?.better ?? '';
    if (said && better) {
      const have = new Set(said.split(/\s+/).map(norm));
      const lit = better.split(/\s+/).map(w => have.has(norm(w)) ? esc(nb(w)) : `<span class="hl">${esc(nb(w))}</span>`).join(' ');
      // the learner's own slip as they said it; with none, a common one, said to be that
      card.append(h('div', { class: 'ed-tip' }, own
        ? `<p class="ed-label">Coaching tip · Natural English</p><p>You said: “${esc(nb(said))}”</p><p>More natural: “${lit}”</p>`
        : `<p class="ed-label">Coaching tip · A common slip</p><p>Many learners say: “${esc(said)}”</p><p>More natural: “${lit}”</p>`));
    }
    const n = this.state.spoken ?? 0;
    card.append(h('p', { class: 'ed-sum' }, `${n > 0 ? `${n} spoken turn${n === 1 ? '' : 's'} · ` : ''}${esc(e.level ?? '')}`));
    const foot = h('div', { class: 'ed-foot' });
    const again = h('button', { class: 'ed-secondary', type: 'button' }, esc(e.again ?? 'Practice Again'));
    again.onclick = () => this.c.on.reset();
    foot.append(again);
    if (this.step.cta) { const nx = h('button', { class: 'ed-primary', type: 'button' }, `<span>${esc(this.step.cta.label)}</span>${ICON.next}`); nx.onclick = () => this.c.on.cta(this.step.cta!.id); foot.append(nx); }
    card.append(foot);
    // cleared: the stamp lands on the pass a moment after it shows
    if (!f.cleared) this.later(this.delay + 500, () => { this.c.on.facts({ cleared: 'yes' }); });
  }
}
