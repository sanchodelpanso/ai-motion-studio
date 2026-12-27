// An editorial lesson (Lesson.chrome "editorial"), version 4: an illustrated world filling a 16:9 card (1440 × 810),
// its interface floating on it as paper: pills along the top (the step, which opens a chapter menu; the route; a sage
// pill that opens the pass; sound), the boarding pass as a card on the right (the seat, three goals ticked as they
// are earned, the step's button), the agent's speech bubble over her, and the learner's card at the bottom left.
// Each step lays out one of a few kinds (Step.ed.kind) and runs its task: the queue, a phrase said, an announcement
// and the departures board, polite requests built, a request said and granted, a bag repacked, a reply chosen and
// said, questions asked aloud, the last call caught, the recap.
// Speaking comes first. The microphone records the learner on their own device (to hear back beside the model), and the
// recogniser their browser has (recognise.ts) checks what they said: the words it heard light green, the ones it missed
// terracotta, and a line hardly heard is said again (the third time the lesson goes on whatever was heard). Where there is
// no recogniser, or no microphone, the speaking parts are off: the lesson says so (a small card that names the browser to
// open it in), says the learner's lines itself and goes on.
// What the learner must do now is one colour and nothing else is: airport yellow (`ed-act`), the one button, the choices,
// the rows or the things to press; everything optional stays paper or navy. The
// agent is a rig on the stage (showcases/english/v4/airport.js): the step tells it her state as she speaks, listens,
// checks her screen, raises an eyebrow or nods.
import { performance, setTimeout, clearTimeout, requestAnimationFrame, cancelAnimationFrame } from './clock.ts';
import { checkSpeech, compare, onSpeech, recognise, retrySpeech, sentence, speechEngine, speechFailed, speechNow, systemEngine, type Compared, type Engine, type Speech, type SpeechPolicy } from './recognise.ts';
import { STAGE } from './size.ts';
import { esc, h } from './tools.ts';
import type { Ed, EdLine, EdPhrase, Lesson, State, Step } from './types.ts';
import type { Voice } from './voice.ts';

// paper grain over the whole card, and a stamp's worn ink
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .22  0 0 0 0 .18  0 0 0 0 .12  0 0 0 .9 -.28"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>')}")`;
const WORN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="80"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.05"/></filter><rect width="220" height="80" filter="url(#n)"/></svg>')}")`;

export const ED_CSS = `
.stage.editorial { --font: "Lesson Roboto Condensed", "Roboto Condensed", "Lesson DM Sans", -apple-system, system-ui, sans-serif; --cream: #F7F3EA; --ivory: #EFE8D8; --ink: #1B2A4A; --ink2: #44506A; --terra: #C86D51; --act: #FFCE1F; --act2: #FFDB57; --actedge: #E0A800; --sage: #6E9B7B; --sagebg: #A9C4AC; --sagepale: #D5E3D3; --line: #D9D0BC; --shadow: 0 1px 2px rgba(60, 40, 20, .1), 0 14px 34px rgba(60, 40, 20, .2); border: 0; border-radius: 18px; background: #E9DFC9; box-shadow: 0 24px 64px rgba(40, 34, 20, .22); color: var(--ink); overflow: clip; }
.stage.editorial > .head, .stage.editorial > .seam { display: none !important; }
/* clip, not hidden: a hidden box can still be scrolled (by a focus, by a click brought into view), and the picture with it */
.stage.editorial .view { border-radius: 18px; background: #E9DFC9; overflow: clip; }
.stage.editorial .pins line { stroke: var(--cream); stroke-width: 2; }
.stage.editorial .pin-dot { width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; background: var(--cream); box-shadow: 0 0 0 3px var(--ink), 0 2px 8px rgba(0, 0, 0, .3); }
.stage.editorial .pin-label { min-height: 38px; padding: 7px 16px; gap: 0; border: 0; border-radius: 19px; background: var(--cream); box-shadow: var(--shadow); font: 400 23px/26px var(--font); letter-spacing: 0; color: var(--ink); cursor: default; }
.stage.editorial .pin-label .i { display: none; }
.stage.editorial .pin-label:hover { transform: none; }
.stage.editorial :focus-visible { outline: 2.5px solid #5B7FA8; outline-offset: 2px; }
.stage.editorial [hidden] { display: none !important; }
.stage.editorial button { font-family: var(--font); }
.ed-grain { position: absolute; z-index: 30; inset: 0; pointer-events: none; background: ${GRAIN}; opacity: .15; mix-blend-mode: multiply; border-radius: 18px; }

.ed-top { position: absolute; z-index: 12; inset: 0; pointer-events: none; }
.ed-top > :not(.ed-grain) { pointer-events: auto; }
.ed-pill { position: absolute; top: 28px; height: 60px; padding: 0 26px; border: 0; border-radius: 30px; background: var(--cream); color: var(--ink); box-shadow: var(--shadow); display: inline-flex; align-items: center; gap: 12px; font: 400 27px/1 var(--font); white-space: nowrap; cursor: pointer; transition: transform 150ms, background 250ms; }
.ed-pill:hover { transform: translateY(-1px); }
.ed-pill svg { flex: none; width: 26px; height: 26px; }
.ed-pill.step { left: 32px; }
.ed-pill.step .chev { width: 16px; height: 16px; margin-left: 2px; opacity: .55; transition: transform 200ms; }
.ed-pill.step[aria-expanded="true"] .chev { transform: rotate(180deg); }
.ed-pill.route { left: 596px; padding: 0 30px; gap: 14px; font: 700 38px/1 var(--font); letter-spacing: .01em; }
.ed-pill.route svg { width: 34px; height: 34px; }
.ed-pill.chip { left: 880px; background: var(--sagebg); padding: 0 30px; }
.ed-pill.chip.new { animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }
.ed-pill.sound { right: 32px; width: 60px; padding: 0; justify-content: center; }
.ed-pill.sound svg { width: 28px; height: 28px; }
.ed-menu { position: absolute; z-index: 14; left: 32px; top: 98px; width: 372px; padding: 10px; border-radius: 20px; background: var(--cream); box-shadow: 0 2px 4px rgba(60, 40, 20, .12), 0 24px 60px rgba(60, 40, 20, .32); display: grid; gap: 2px; animation: ed-in 160ms ease-out both; }
.ed-menu button { display: grid; grid-template-columns: 34px 1fr 22px; align-items: center; gap: 8px; height: 42px; padding: 0 12px; border: 0; border-radius: 12px; background: none; color: var(--ink); font: 400 22px/1 var(--font); text-align: left; cursor: pointer; }
.ed-menu button .n { font-variant-numeric: tabular-nums; color: var(--ink2); font-weight: 400; }
.ed-menu button:hover:not(:disabled) { background: var(--ivory); }
.ed-menu button[aria-current] { background: var(--ink); color: #fff; }
.ed-menu button[aria-current] .n { color: #C9D2E4; }
.ed-menu button:disabled { opacity: .4; cursor: default; }
.ed-menu button svg { width: 18px; height: 18px; color: var(--sage); }

/* what the learner must do now, and nothing else: an airport sign's yellow, filled (a button, a choice) or drawn round (a row, a thing) */
.stage.editorial .ed-act:not(:disabled) { background: var(--act); color: var(--ink); border-color: var(--actedge); box-shadow: 0 0 0 1.5px var(--actedge) inset, 0 6px 16px rgba(120, 80, 0, .24); }
.stage.editorial .ed-act:not(:disabled):hover { background: var(--act2); }
.stage.editorial .ed-act.cue::after { border-color: var(--act); }
.ed-do { padding: 0 4px; margin: 0 -2px; border-radius: 4px; background: linear-gradient(transparent 56%, var(--act) 56%, var(--act) 94%, transparent 94%); font-weight: 600; }

/* the pass: a card on the right, notched where it tears */
.ed-pass { position: absolute; z-index: 6; right: 32px; top: 124px; width: 302px; padding: 24px 20px 24px; border-radius: 18px; background: var(--cream); color: var(--ink); box-shadow: var(--shadow); -webkit-mask: radial-gradient(circle 9px at 0 var(--tear, 218px), transparent 8.5px, #000 9px) 0 0 / 51% 100% no-repeat, radial-gradient(circle 9px at 100% var(--tear, 218px), transparent 8.5px, #000 9px) 100% 0 / 51% 100% no-repeat; mask: radial-gradient(circle 9px at 0 var(--tear, 218px), transparent 8.5px, #000 9px) 0 0 / 51% 100% no-repeat, radial-gradient(circle 9px at 100% var(--tear, 218px), transparent 8.5px, #000 9px) 100% 0 / 51% 100% no-repeat; }
.ed-passwrap { position: absolute; z-index: 6; right: 32px; top: 124px; width: 302px; filter: drop-shadow(0 1px 2px rgba(60, 40, 20, .1)) drop-shadow(0 14px 24px rgba(60, 40, 20, .2)); transition: opacity 240ms; }
.ed-passwrap .ed-pass { position: relative; right: auto; top: auto; box-shadow: none; }
.ed-pass .pp-head { display: flex; align-items: center; justify-content: space-between; height: 30px; }
.ed-pass.cleared .pp-head { opacity: .22; }
.ed-pass .pp-k { font: 600 21px/1 var(--font); letter-spacing: .02em; text-transform: uppercase; color: var(--ink); }
.ed-pass .pp-bar { width: 88px; height: 30px; background: repeating-linear-gradient(90deg, var(--ink) 0 2px, transparent 2px 4px, var(--ink) 4px 5px, transparent 5px 8px, var(--ink) 8px 11px, transparent 11px 13px, var(--ink) 13px 14px, transparent 14px 17px); }
.ed-pass .pp-route { position: relative; margin: 20px 0 0; display: flex; align-items: center; justify-content: center; gap: 12px; font: 700 52px/56px var(--font); letter-spacing: .005em; white-space: nowrap; }
.ed-pass .pp-route svg { width: 40px; height: 40px; }
.ed-pass .pp-seat { margin: 8px 0 0; min-height: 34px; display: grid; justify-items: center; gap: 4px; font: 400 26px/32px var(--font); text-align: center; }
.ed-pass .pp-seat .was.struck { position: relative; color: #8C8A82; }
.ed-pass .pp-seat .was.struck::after { content: ''; position: absolute; left: -6px; right: -6px; top: 52%; height: 2.5px; background: var(--terra); transform: rotate(-2.5deg); transform-origin: 0 50%; }
.ed-pass .pp-seat .was.struck.now::after { animation: ed-strike 420ms ease-out both; }
.ed-pass .pp-seat .arrow { width: 18px; height: 18px; color: var(--ink2); }
.ed-pass .pp-seat .got { padding: 2px 16px; border-radius: 9px; background: var(--sagebg); font-size: 25px; }
.ed-pass .pp-seat .got.now { animation: ed-print 900ms steps(9) both; }
.ed-pass .pp-flight { margin: 8px 0 0; text-align: center; font: 400 26px/30px var(--font); letter-spacing: .02em; }
.ed-pass .pp-flight small { display: block; white-space: nowrap; font: 400 18.5px/25px var(--font); letter-spacing: .05em; text-transform: uppercase; }
.ed-pass .pp-rule { margin: 20px -6px 20px; border-top: 1.5px solid var(--line); }
.ed-pass .pp-goals { margin: 16px 0 0; padding: 0; list-style: none; display: grid; gap: 14px; }
.ed-pass .pp-goals li { display: grid; grid-template-columns: 20px 1fr 22px; align-items: center; gap: 9px; min-height: 40px; margin: 0 -10px; padding: 0 9px; border-radius: 9px; font: 400 22px/28px var(--font); white-space: nowrap; transition: background 400ms; }
.ed-pass .pp-goals .box { width: 19px; height: 19px; border: 2px solid var(--ink); border-radius: 4px; display: grid; place-items: center; }
.ed-pass .pp-goals .box svg { width: 17px; height: 17px; color: #3F7A52; opacity: 0; transform: scale(.4); transition: opacity 200ms, transform 300ms cubic-bezier(.34, 1.56, .64, 1); stroke-width: 3; }
.ed-pass .pp-goals li.done .box svg { opacity: 1; transform: scale(1.25) translate(1px, -2px); }
.ed-pass .pp-goals li svg.gi { width: 22px; height: 22px; color: var(--ink); }
.ed-pass.all .pp-goals li { background: var(--sagebg); }
.ed-cta { margin-top: 30px; width: 100%; height: 56px; padding: 0 8px; border: 0; border-radius: 28px; background: var(--ink); color: #fff; font: 400 23.5px/1 var(--font); display: flex; align-items: center; justify-content: center; gap: 9px; cursor: pointer; box-shadow: 0 8px 18px rgba(27, 42, 74, .3); transition: transform 150ms, box-shadow 150ms, background 200ms, opacity 200ms; white-space: nowrap; }
.ed-cta svg { flex: none; width: 21px; height: 21px; }
.ed-cta:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 11px 22px rgba(27, 42, 74, .36); }
.ed-cta:disabled { opacity: .42; cursor: default; box-shadow: none; }
.ed-pass.tall .pp-seat { gap: 0; } .ed-pass.tall .pp-rule { margin: 14px -6px; } .ed-pass.tall .pp-goals { gap: 6px; margin-top: 10px; } .ed-pass.tall .ed-cta { margin-top: 16px; }
.ed-pass .pp-fine { margin: 9px 0 -8px; text-align: center; font: 400 17px/21px var(--font); color: var(--ink2); }
.ed-cta.ed-act:not(:disabled) { font-weight: 600; box-shadow: 0 0 0 1.5px var(--actedge) inset, 0 8px 18px rgba(120, 80, 0, .3); }
.ed-cta.ed-act.ready:not(:disabled)::after, .ed-done.ed-act.ready::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; animation: ed-glow 1.6s ease-out 3; }
@keyframes ed-glow { 0% { box-shadow: 0 0 0 0 rgba(255, 206, 31, .85); } 100% { box-shadow: 0 0 0 13px rgba(255, 206, 31, 0); } }
.ed-cta { position: relative; }
.ed-pass .pp-fine.big { margin: 12px 0 -6px; font: 500 20px/25px var(--font); color: var(--ink); }
.ed-cta.ready { animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }
.ed-cta.on { background: #33558A; opacity: 1; }
.ed-cta.on:disabled { opacity: 1; }
.ed-cta .ed-wave { height: 24px; }
.ed-cta .ed-wave i { background: #fff; }
.ed-stamp { position: absolute; z-index: 2; left: 50%; top: -36px; padding: 2px 11px; border: 3.5px solid #5C8B69; border-radius: 7px; background: rgba(247, 243, 234, .86); color: #5C8B69; font: 700 27px/31px var(--font); letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; transform: translateX(-50%) rotate(-5deg); -webkit-mask-image: ${WORN}; mask-image: ${WORN}; -webkit-mask-size: 220px 80px; mask-size: 220px 80px; pointer-events: none; }
.ed-stamp.new { animation: ed-stamp 420ms cubic-bezier(.3, 1.4, .55, 1) both; }

.ed-done { position: absolute; z-index: 7; right: 32px; bottom: 44px; height: 54px; padding: 0 26px; border: 0; border-radius: 27px; background: var(--cream); color: var(--ink); box-shadow: var(--shadow); font: 400 27px/1 var(--font); display: inline-flex; align-items: center; gap: 10px; cursor: pointer; transition: transform 150ms; }
.stage.editorial .ed-done.ed-act:not(:disabled) { font-weight: 600; }
.ed-done:hover { transform: translateY(-1px); }
.ed-done svg { width: 22px; height: 22px; }
.ed-done.ready { animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }

/* the agent's bubble */
.ed-bubble { position: absolute; z-index: 5; padding: 20px 24px 18px; border-radius: 18px; background: var(--cream); box-shadow: var(--shadow); }
.ed-bubble .tail { position: absolute; left: var(--tail, 60%); bottom: -15px; width: 30px; height: 16px; margin-left: -15px; background: var(--cream); clip-path: polygon(0 0, 100% 0, var(--tip, 60%) 100%); }
.ed-bubble.side .tail { left: auto; right: -15px; bottom: auto; top: var(--tailY, 50%); width: 16px; height: 30px; margin: -15px 0 0; clip-path: polygon(0 0, 100% var(--tip, 40%), 0 100%); }
.ed-line { margin: 0; font: 400 30px/38px var(--font); color: var(--ink); transition: opacity 140ms; }
.ed-line.swap { opacity: 0; }
.ed-line .w { transition: color 120ms; }
.ed-line.playing .w { color: #A4A9B4; }
.ed-line.playing .w.on { color: var(--ink); }
.ed-line .mark { text-decoration: underline 2.5px var(--sage); text-underline-offset: 7px; text-decoration-skip-ink: none; }
.ed-line .hl { background: var(--sagepale); border-radius: 5px; box-shadow: 0 0 0 3px var(--sagepale); }
.ed-line .warn, .ed-line .hl { white-space: nowrap; }
.ed-line .warn { background: #F3D2C4; border-radius: 5px; box-shadow: 0 0 0 3px #F3D2C4; }
.ed-line .gloss { background: #D6E3EE; border-radius: 5px; box-shadow: 0 0 0 3px #D6E3EE; cursor: help; }
.ed-gloss { position: absolute; bottom: calc(100% - 18px); padding: 5px 16px; border-radius: 16px; background: #D6E3EE; box-shadow: 0 6px 16px rgba(60, 40, 20, .2); font: 400 22px/26px var(--font); color: var(--ink); white-space: nowrap; opacity: 0; transition: opacity 250ms, translate 250ms; translate: 0 6px; pointer-events: none; }
.ed-gloss::after { content: ''; position: absolute; left: var(--nib, 50%); top: 100%; margin-left: -9px; border: 9px solid transparent; border-top: 10px solid #D6E3EE; border-bottom: 0; }
.ed-gloss.open { opacity: 1; translate: 0 0; }
.ed-who { margin: 8px 0 0; display: flex; align-items: center; justify-content: space-between; gap: 10px; font: 400 23px/28px var(--font); letter-spacing: .02em; text-transform: uppercase; color: var(--ink); }
.ed-rep { flex: none; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 8px; background: none; color: #6D7484; cursor: pointer; display: grid; place-items: center; }
.ed-rep svg { width: 26px; height: 26px; }
.ed-rep:hover { color: var(--ink); }
.ed-dots { display: inline-flex; gap: 5px; margin-left: 4px; vertical-align: middle; }
.ed-dots i { width: 7px; height: 7px; border-radius: 50%; background: #8A93A8; animation: ed-dot 1s infinite; }
.ed-dots i:nth-child(2) { animation-delay: .15s; } .ed-dots i:nth-child(3) { animation-delay: .3s; }

/* the learner's card */
.ed-card { position: absolute; z-index: 5; border-radius: 20px; background: var(--cream); color: var(--ink); box-shadow: var(--shadow); padding: 24px 30px 26px; }
.ed-label { margin: 0; display: flex; align-items: center; gap: 10px; min-height: 28px; font: 600 21px/26px var(--font); letter-spacing: .02em; text-transform: uppercase; color: var(--ink); }
.ed-label .count { margin-left: auto; font-weight: 500; color: var(--ink2); letter-spacing: .04em; }
.ed-h { margin: 0; display: flex; align-items: center; gap: 10px; font: 400 28px/34px var(--font); color: var(--ink); }
.ed-h svg { width: 24px; height: 24px; }
.ed-note { margin: 10px 0 0; font: 400 20px/27px var(--font); color: var(--ink2); }
.ed-note b, .ed-note strong { font-weight: 600; color: var(--ink); }
.ed-status { margin: 12px 0 0; display: flex; gap: 9px; align-items: flex-start; font: 400 21px/27px var(--font); color: #2F5A3C; }
.ed-status b, .ed-status strong { font-weight: 600; }
.ed-status.warn { color: #8A3A20; } .ed-status.heads { color: #7A5512; }
.ed-status svg { flex: none; width: 21px; height: 21px; margin-top: 2px; }
.ed-demo { margin-left: 4px; padding: 2px 7px; border-radius: 6px; background: rgba(27, 42, 74, .08); font: 600 11.5px/16px var(--font); letter-spacing: .08em; color: var(--ink2); vertical-align: 2px; }

/* a phrase to say: the voice's curve, the words, the stress over them */
.ed-curve { display: block; width: 100%; height: 50px; overflow: visible; }
.ed-curve path { fill: none; stroke: var(--sage); stroke-width: 5; stroke-linecap: round; opacity: .85; }
.ed-curve circle { fill: var(--ink); opacity: 0; transition: opacity 150ms; }
.ed-curve.playing circle { opacity: 1; }
.ed-say { margin: 30px 0 0; font: 400 50px/58px var(--font); letter-spacing: 0; color: var(--ink); white-space: nowrap; }
.ed-say.small { font-size: 36px; line-height: 46px; margin-top: 22px; }
.ed-say .pw { position: relative; display: inline-block; border-radius: 7px; cursor: pointer; transition: background 200ms, color 200ms, box-shadow 200ms; }
.ed-say .pw:hover { background: rgba(27, 42, 74, .06); }
.ed-say .pw.st { background: var(--sagepale); box-shadow: 0 0 0 4px var(--sagepale), 0 9px 0 -4px var(--sage); }
.ed-say .pw.st.navy { background: none; box-shadow: 0 9px 0 -4px var(--ink); }
.ed-say .pw.st::before { content: attr(data-stress); position: absolute; left: 50%; bottom: calc(100% + 1px); transform: translateX(-50%); font: 400 26px/28px var(--font); letter-spacing: 0; color: var(--ink); white-space: nowrap; }
.ed-say .pw.heard { color: #2F6B45; }
.ed-say .pw.missed { color: #A2492D; }
.ed-say .pw.lit { background: var(--sagebg); box-shadow: 0 0 0 4px var(--sagebg); }
.ed-card.phrase { padding-bottom: 74px; }
.ed-voices { position: absolute; left: 28px; bottom: -24px; display: flex; gap: 14px; }
.ed-vpill { height: 50px; padding: 0 22px; border: 0; border-radius: 25px; background: var(--cream); color: var(--ink); box-shadow: var(--shadow); font: 400 24px/1 var(--font); display: inline-flex; align-items: center; gap: 10px; cursor: pointer; white-space: nowrap; transition: transform 150ms, opacity 200ms; }
.ed-vpill svg { width: 24px; height: 24px; }
.ed-vpill:hover:not(:disabled) { transform: translateY(-1px); }
.ed-vpill:disabled { color: #9AA0AD; cursor: default; }
.ed-vpill.small { height: 42px; padding: 0 16px; font-size: 21px; box-shadow: inset 0 0 0 1.5px var(--line); }
.ed-vpill.small svg { width: 20px; height: 20px; }
.ed-vpill.amy { background: #D6E3EE; box-shadow: none; }
.ed-vpill.playing { background: var(--sagebg); }
.ed-wave { display: inline-flex; align-items: center; gap: 3px; height: 26px; }
.ed-wave i { width: 3.5px; height: 4px; border-radius: 2px; background: var(--ink); }

/* a register meter: direct … polite */
.ed-meter { display: flex; align-items: center; gap: 12px; font: 400 25px/30px var(--font); color: var(--ink); }
.ed-meter .rail { position: relative; width: 104px; height: 2px; background: var(--ink); }
.ed-meter .rail::before, .ed-meter .rail::after { content: ''; position: absolute; top: -6px; width: 2px; height: 14px; background: var(--ink); }
.ed-meter .rail::after { right: 0; }
.ed-meter .rail i { position: absolute; top: -7px; left: var(--at, 0%); width: 16px; height: 16px; margin-left: -8px; border-radius: 50%; background: var(--terra); box-shadow: 0 0 0 3px var(--cream); transition: left 700ms cubic-bezier(.34, 1.3, .64, 1), background 500ms; }
.ed-meter.polite .rail i { background: var(--sage); }
.ed-meter .box { width: 21px; height: 21px; border: 2px solid var(--ink); border-radius: 4px; display: grid; place-items: center; }
.ed-meter .box svg { width: 17px; height: 17px; opacity: 0; transition: opacity 250ms; }
.ed-meter.polite .box svg { opacity: 1; }

/* buttons in a card */
.ed-ctl { height: 40px; padding: 0 17px; border: 0; border-radius: 20px; background: var(--ivory); color: var(--ink); font: 500 21px/1 var(--font); display: inline-flex; align-items: center; gap: 8px; cursor: pointer; white-space: nowrap; transition: background 150ms, transform 150ms; }
.ed-ctl:hover:not(:disabled) { transform: translateY(-1px); }
.ed-ctl svg { width: 18px; height: 18px; }
.ed-ctl[aria-pressed="true"] { background: var(--sagebg); }
.ed-ctl.navy { background: var(--ink); color: #fff; }
.ed-ctl:disabled { opacity: .45; cursor: default; }
.ed-link { padding: 4px 0; border: 0; background: none; font: 400 21px/25px var(--font); color: #7C7462; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; white-space: nowrap; }
.ed-link:hover { color: var(--ink); }
.ed-mic { flex: none; position: relative; width: 50px; height: 50px; padding: 0; border: 0; border-radius: 50%; background: var(--ink); color: #fff; display: grid; place-items: center; cursor: pointer; box-shadow: 0 6px 16px rgba(27, 42, 74, .32); transition: transform 150ms, background 200ms; }
.ed-mic svg { width: 23px; height: 23px; }
.ed-mic:hover:not(:disabled) { transform: translateY(-1px); }
.ed-mic.cue::after, .ed-mic.on::after { content: ''; position: absolute; inset: -6px; border-radius: 50%; border: 2px solid rgba(27, 42, 74, .3); animation: ed-ring 1.8s ease-out infinite; }
.ed-mic.on { background: #33558A; }
.ed-mic.on::after { animation-duration: .9s; }
.ed-mic.ok { background: #4F8160; }
.ed-mic:disabled { opacity: .4; cursor: default; box-shadow: none; }
.ed-mic.wide { width: auto; padding: 0 24px 0 20px; border-radius: 25px; display: inline-flex; align-items: center; gap: 11px; font: 600 25px/1 var(--font); white-space: nowrap; }
.ed-mic.wide:disabled { opacity: 1; background: var(--ivory); color: var(--ink2); }
.ed-mic.wide.ok, .ed-mic.wide.ok:disabled { background: var(--sagebg); color: var(--ink); box-shadow: none; }
.ed-mic.wide.on, .ed-mic.wide.on:disabled { background: #33558A; color: #fff; }
.ed-mic.wide.cue::after, .ed-mic.wide.on::after { border-radius: 31px; }
.ed-mic.ok.ed-act:not(:disabled) { background: #4F8160; color: #fff; }
.ed-nextbtn { margin-left: auto; height: 50px; padding: 0 22px; border: 0; border-radius: 25px; background: #fff; color: var(--ink); box-shadow: inset 0 0 0 1.5px #C5BCA8; font: 500 25px/1 var(--font); display: inline-flex; align-items: center; gap: 10px; cursor: pointer; white-space: nowrap; transition: transform 150ms, background 200ms; }
.ed-nextbtn svg { width: 21px; height: 21px; }
.ed-nextbtn:hover { transform: translateY(-1px); }
.ed-nextbtn.ed-act { font-weight: 600; animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }
.ed-pips { display: inline-flex; gap: 7px; margin-left: 12px; }
.ed-pips i { width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--ink2); }
.ed-pips i.now { background: var(--ink); box-shadow: none; }
.ed-pips i.done { background: var(--sage); box-shadow: none; }

/* the board's rows to press, over the picture; the thing to do, hung under the board */
.ed-rows { position: absolute; z-index: 4; left: 0; top: 0; width: 0; height: 0; }
.ed-rowbtn { position: absolute; padding: 0; border: 0; border-radius: 9px; background: rgba(255, 206, 31, .1); box-shadow: inset 0 0 0 2.5px var(--act); cursor: pointer; transition: background 140ms, box-shadow 140ms; animation: ed-row 2.6s ease-in-out infinite; animation-delay: calc(var(--i) * 160ms); }
.ed-rowbtn:hover, .ed-rowbtn:focus-visible { background: rgba(255, 206, 31, .36); animation: none; }
.ed-rowbtn.wrong { background: rgba(200, 109, 81, .5); box-shadow: inset 0 0 0 2.5px #E58A68; animation: ed-shake 300ms ease-in-out; }
.ed-tap { position: absolute; transform: translate(-50%, 0); height: 42px; padding: 0 20px; border-radius: 10px; background: var(--ink); color: var(--act); filter: drop-shadow(0 8px 14px rgba(40, 30, 10, .35)); font: 600 24px/42px var(--font); white-space: nowrap; pointer-events: none; }
.ed-tap::before { content: ''; position: absolute; left: 50%; bottom: 100%; margin: 0 0 -1px -11px; border: 11px solid transparent; border-top: 0; border-bottom: 12px solid var(--ink); }
@keyframes ed-row { 0%, 70%, 100% { background: rgba(255, 206, 31, .08); } 25% { background: rgba(255, 206, 31, .3); } }
/* a thing of the picture to move */
.ed-spot { position: absolute; width: 38px; height: 38px; margin: -19px 0 0 -19px; padding: 0; border: 0; border-radius: 50%; background: var(--act); color: var(--ink); box-shadow: 0 0 0 1.5px var(--actedge) inset, 0 5px 12px rgba(60, 40, 0, .34); display: grid; place-items: center; cursor: pointer; animation: ed-bob 2.2s ease-in-out infinite; animation-delay: calc(var(--i) * 180ms); }
.ed-spot svg { width: 21px; height: 21px; }
.ed-spot:hover { background: var(--act2); }
@keyframes ed-bob { 0%, 60%, 100% { translate: 0 0; } 30% { translate: 0 -6px; } }
.ed-mic.ok:disabled { opacity: 1; }
.ed-mic.ed-askmic { width: 42px; height: 42px; justify-self: end; margin-right: 2px; }
.ed-mic.ed-askmic.extra:not(.on):not(.ok) { background: var(--ivory); color: var(--ink); box-shadow: none; }
.ed-mic.small { width: 40px; height: 40px; }
.ed-mic.small svg { width: 19px; height: 19px; }
.ed-microw { margin-top: 16px; display: flex; align-items: center; gap: 14px; min-height: 50px; font: 400 24px/30px var(--font); }
.ed-microw .ed-link { margin-left: auto; }

/* an announcement: its waveform to scrub, questions, its words */
.ed-pahead { display: flex; align-items: center; gap: 12px; }
.ed-pahead .ed-h { flex: 1; }
.ed-wavebar { position: relative; display: flex; align-items: center; gap: 2.5px; height: 44px; margin: 14px 0 6px; cursor: pointer; touch-action: none; }
.ed-wavebar i { flex: 1; min-height: 3px; border-radius: 2px; background: #C9CCD2; transition: background 100ms; pointer-events: none; }
.ed-wavebar i.p { background: var(--ink); }
.ed-wavebar .spk { flex: none; width: 24px; height: 24px; margin-right: 10px; color: var(--ink); }
.ed-script { margin: 8px 0 0; font: 400 29px/40px var(--font); color: var(--ink); }
.ed-script .w { transition: color 300ms, background 300ms; border-radius: 6px; }
.ed-script.veil .w { color: transparent; background: #E4DCC9; box-shadow: 0 0 0 1px var(--cream) inset; }
.ed-script .key { background: var(--sagebg); border-radius: 7px; box-shadow: 0 0 0 4px var(--sagebg); }
.ed-script .dim .w { color: #7F848F; }
.ed-drill { display: inline-flex; align-items: center; height: 40px; margin: 12px 0 0; border: 1.5px solid var(--ink); border-radius: 20px; overflow: hidden; background: var(--cream); padding: 0; cursor: pointer; font: 400 22px/1 var(--font); color: var(--ink); }
.ed-drill b { height: 100%; padding: 0 16px; background: var(--ink); color: #fff; font-weight: 500; display: inline-flex; align-items: center; }
.ed-drill span { padding: 0 16px; }
.ed-q { margin-top: 12px; display: grid; gap: 8px; }
.ed-q p { margin: 0; font: 500 24px/30px var(--font); color: var(--ink); }
.ed-q .opts { display: flex; gap: 10px; flex-wrap: wrap; }
.ed-opt { height: 44px; padding: 0 20px; border-radius: 22px; border: 1.5px solid #C5BCA8; background: #fff; color: var(--ink); font: 500 23px/1 var(--font); font-variant-numeric: tabular-nums; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: background 200ms, border-color 200ms, transform 150ms; }
.ed-opt:hover:not(:disabled) { border-color: var(--ink); transform: translateY(-1px); }
.ed-opt.right { background: var(--sagebg); border-color: var(--sage); }
.ed-opt.wrong { border-color: var(--terra); background: #F6DFD5; animation: ed-shake 300ms ease-in-out; }
.ed-opt svg { width: 18px; height: 18px; }
.ed-opt:disabled { cursor: default; }
.ed-opt:disabled:not(.right) { background: var(--ivory); }
.stage.editorial .ed-opt.wrong.ed-act { background: #F6DFD5; border-color: var(--terra); box-shadow: none; }
.ed-why { margin: 0; display: flex; gap: 8px; align-items: flex-start; font: 400 21px/26px var(--font); color: var(--ink2); }
.ed-why svg { flex: none; width: 19px; height: 19px; margin-top: 2px; }
.ed-why.warn { color: #8A3A20; }
.ed-pairs { margin-top: 12px; display: grid; gap: 8px; }
.ed-pair { display: flex; align-items: center; gap: 10px; }
.ed-pair .vs { text-align: center; font: 400 15px/1 var(--font); color: var(--ink2); }
.ed-pairbtn { height: 40px; padding: 0 18px 0 14px; border: 0; border-radius: 20px; background: var(--ivory); color: var(--ink); display: inline-flex; align-items: center; gap: 9px; cursor: pointer; font: 600 22px/1 var(--font); font-variant-numeric: tabular-nums; transition: background 200ms; }
.ed-pairbtn small { font: 400 21px/1 var(--font); color: var(--ink2); }
.ed-pairbtn svg { width: 17px; height: 17px; color: var(--ink2); }
.ed-pairbtn:hover { background: #E6DDC8; }
.ed-pairbtn.playing { background: var(--sagebg); }

/* polite requests built from tiles */
.ed-blunt { margin: 12px 0 0; display: flex; align-items: center; gap: 10px; font: 400 24px/30px var(--font); color: #6A6F7A; }
.ed-blunt .tag { flex: none; height: 26px; padding: 0 10px; border-radius: 6px; background: #F3D2C4; color: #8A3317; font: 600 16px/26px var(--font); letter-spacing: .04em; }
.ed-blunt s { text-decoration-color: rgba(200, 109, 81, .8); text-decoration-thickness: 2px; }
.ed-blunt .ed-ctl { margin-left: auto; }
.ed-build { margin: 12px 0 0; min-height: 62px; padding: 9px; border-radius: 12px; background: #fff; box-shadow: inset 0 0 0 1.5px var(--line); display: flex; flex-wrap: wrap; gap: 7px; align-content: flex-start; transition: background 250ms, box-shadow 250ms; }
.ed-build.empty { align-content: center; }
.ed-build.empty::before { content: attr(data-empty); align-self: center; padding-left: 8px; font: 400 23px/28px var(--font); color: #8C8F95; }
.ed-build.right { gap: 3px 0; padding: 12px 14px; background: var(--sagebg); box-shadow: none; }
.ed-build.wrong { box-shadow: inset 0 0 0 2px var(--terra); animation: ed-shake 300ms ease-in-out; }
.ed-pool { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 7px; min-height: 44px; }
.ed-tile { height: 44px; padding: 0 15px; border: 0; border-radius: 10px; background: #fff; color: var(--ink); font: 400 26px/1 var(--font); cursor: pointer; box-shadow: 0 1px 0 rgba(60, 40, 20, .16), inset 0 0 0 1px var(--line); transition: transform 140ms, background 200ms; }
.ed-tile:hover:not(:disabled) { transform: translateY(-1px); }
.ed-build .ed-tile { background: var(--ivory); }
.ed-build.right .ed-tile { position: relative; height: 42px; background: transparent; box-shadow: none; padding: 0 5px; font-size: 31px; }
.ed-build.right .ed-tile.br0 { margin-left: 8px; padding-left: 14px; }
.ed-build.right .ed-tile.br1 { margin-right: 4px; padding-right: 14px; }
.ed-build.right .br0::before, .ed-build.right .br1::after { content: ''; position: absolute; top: 2px; bottom: 2px; width: 9px; border: 3px solid var(--ink); }
.ed-build.right .br0::before { left: 0; border-right: 0; } .ed-build.right .br1::after { right: 0; border-left: 0; }
.ed-tile.heard { color: #0C3B25; } .ed-tile.missed { color: #A2492D; text-decoration: underline 2px; text-underline-offset: 5px; }
.ed-tile.lit { color: #0C3B25; background: var(--sagepale) !important; }
.ed-tile:disabled { cursor: default; }
.ed-pool .ed-tile { background: var(--act); box-shadow: 0 0 0 1.5px var(--actedge) inset, 0 2px 5px rgba(120, 80, 0, .2); }
.ed-pool .ed-tile:hover:not(:disabled) { background: var(--act2); }
.ed-build:not(.right):not(.wrong) { box-shadow: inset 0 0 0 2.5px var(--actedge); }
.stage.editorial .ed-build .ed-tile.out { background: var(--act); box-shadow: 0 0 0 1.5px var(--actedge) inset; }
.ed-build .ed-tile.out::after { content: '×'; margin-left: 9px; font-weight: 600; }
.ed-pool.full .ed-tile { background: var(--ivory); box-shadow: inset 0 0 0 1px var(--line); cursor: default; }

/* replies to choose and say */
.ed-replies { margin-top: 12px; display: grid; gap: 9px; }
.ed-reply { position: relative; display: grid; grid-template-columns: 1fr 42px; align-items: center; gap: 12px; min-height: 58px; padding: 9px 10px 9px 18px; border-radius: 13px; border: 0; background: #fff; box-shadow: inset 0 0 0 1.5px var(--line); text-align: left; font: 400 25px/31px var(--font); color: var(--ink); cursor: pointer; transition: background 200ms, box-shadow 200ms, opacity 200ms; }
.ed-reply:hover:not(:disabled) { box-shadow: inset 0 0 0 2px var(--ink); }
.ed-reply .m { width: 42px; height: 42px; border-radius: 50%; background: var(--ivory); color: var(--ink); display: grid; place-items: center; transition: background 150ms, color 150ms; }
.ed-reply:hover:not(:disabled) .m { background: var(--ink); color: #fff; }
.ed-reply .m svg { width: 20px; height: 20px; }
.ed-reply.on { background: #EEF2F8; box-shadow: inset 0 0 0 2px #33558A; }
.ed-reply.on .m { background: #33558A; color: #fff; animation: ed-ring2 .9s ease-out infinite; }
.ed-reply .lis { display: flex; align-items: center; gap: 9px; margin-top: 4px; font: 500 16.5px/20px var(--font); color: #33558A; }
.ed-reply .lis .ed-wave { height: 18px; }
.ed-reply .lis .ed-wave i { background: #33558A; }
.ed-reply.right { background: var(--sagebg); box-shadow: none; }
.ed-reply.right .m { background: #4F8160; color: #fff; }
.ed-reply.tried { opacity: .6; }
.ed-reply.tried > span:first-child { text-decoration: line-through 2px rgba(200, 109, 81, .7); }
.ed-reply:disabled { cursor: default; }
.ed-reply:not(:disabled):not(.right) { box-shadow: inset 0 0 0 3px var(--act), inset 0 0 0 4px var(--actedge); }
.ed-reply:not(:disabled):not(.right) .m { background: var(--act); box-shadow: inset 0 0 0 1.5px var(--actedge); }
.ed-reply:not(:disabled):not(.right):hover { background: #FFF6D2; }
.ed-reply:not(:disabled):not(.right):hover .m { color: var(--ink); }

/* the scales */
.ed-wrow { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; font: 400 25px/32px var(--font); font-variant-numeric: tabular-nums; white-space: nowrap; }
.ed-wrow b { font-weight: 600; font-size: 30px; }
.ed-over { height: 32px; padding: 0 12px; border-radius: 8px; background: #F3D2C4; color: #8A3317; font: 500 20px/32px var(--font); white-space: nowrap; transition: background 300ms, color 300ms; }
.ed-over.ok { background: var(--sagebg); color: #1E3326; }
.ed-wbar { position: relative; height: 10px; margin-top: 10px; border-radius: 5px; background: #DDD4C0; overflow: hidden; }
.ed-wbar i { position: absolute; top: 0; bottom: 0; left: 0; background: var(--ink); transition: width 500ms cubic-bezier(.4, 0, .2, 1); }
.ed-wbar i.over { background: var(--terra); transition: left 500ms cubic-bezier(.4, 0, .2, 1), width 500ms cubic-bezier(.4, 0, .2, 1); }
.ed-wbar b { position: absolute; top: -3px; bottom: -3px; width: 2.5px; background: var(--cream); }
.ed-repack .ed-wrow { margin-top: 2px; } .ed-repack .ed-wbar { margin-top: 5px; }
.ed-repack .ed-vocab { margin-top: 4px; gap: 6px; } .ed-repack .ed-vchip { height: 38px; padding: 0 13px 0 15px; font-size: 23px; }
.ed-vocab { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 8px; }
.ed-vchip { height: 42px; padding: 0 14px 0 17px; border: 0; border-radius: 21px; background: var(--ivory); color: #5A606D; font: 400 24px/1 var(--font); display: inline-flex; align-items: center; gap: 9px; cursor: pointer; transition: background 300ms, color 300ms, transform 150ms; }
.ed-vchip svg { width: 20px; height: 20px; }
.ed-vchip.on { background: var(--sagebg); color: var(--ink); }
.ed-vchip.on.over { background: #F0CDBD; }
.ed-vchip.pop { animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }
.ed-packed { margin: 12px 0 0; display: flex; flex-wrap: wrap; gap: 7px; min-height: 36px; align-items: center; font: 400 20px/25px var(--font); color: var(--ink2); }
.ed-packed button { height: 36px; padding: 0 9px 0 13px; border: 0; border-radius: 18px; background: var(--ivory); color: var(--ink); font: 400 20px/1 var(--font); display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
.ed-packed button svg { width: 17px; height: 17px; opacity: .8; }
.ed-packed button.hot { background: #F3D2C4; color: #8A3317; }
.ed-tags { position: absolute; z-index: 4; left: 0; top: 0; width: 0; height: 0; pointer-events: none; }
.ed-tag { position: absolute; left: -44px; top: 12px; width: 98px; padding: 20px 6px 9px; border-radius: 9px; background: #E3C79A; color: #A2492D; text-align: center; font: 500 21px/23px var(--font); transform: rotate(16deg); transform-origin: 50% 6px; box-shadow: 0 8px 18px rgba(60, 40, 20, .28); }
.ed-tag::before { content: ''; position: absolute; left: 50%; top: 8px; width: 9px; height: 9px; margin-left: -4.5px; border-radius: 50%; background: #7A5A30; }
.ed-tag b { display: block; font-size: 31px; line-height: 33px; font-weight: 600; }
.ed-tag.off b { text-decoration: line-through 3px var(--terra); }
.ed-tag.gone { animation: ed-fall 1000ms cubic-bezier(.5, 0, .75, 0) 500ms forwards; }
.ed-unit { display: inline-flex; margin-left: auto; padding: 3px; border-radius: 16px; background: var(--ivory); }
.ed-unit button { width: 40px; height: 30px; border: 0; border-radius: 13px; background: none; color: var(--ink2); text-transform: none; font: 500 19px/1 var(--font); cursor: pointer; }
.ed-unit button[aria-pressed="true"] { background: var(--ink); color: #fff; }
.ed-flag { position: absolute; z-index: 4; pointer-events: none; }
.ed-flag .ring { position: absolute; left: -44px; top: -44px; width: 88px; height: 88px; border-radius: 50%; border: 4px solid #E58A68; display: grid; place-items: center; animation: ed-pop 520ms cubic-bezier(.34, 1.56, .64, 1); }
.ed-flag .ring img { height: 66px; }
.ed-flag .lab { position: absolute; left: -110px; top: 52px; width: 220px; text-align: center; }
.ed-flag .lab span { display: inline-block; padding: 5px 14px; border-radius: 15px; background: #F0CDBD; color: #8A3317; font: 500 20px/24px var(--font); white-space: nowrap; box-shadow: 0 6px 14px rgba(60, 40, 20, .2); }
.ed-ghost { position: absolute; z-index: 20; pointer-events: none; filter: drop-shadow(0 14px 14px rgba(40, 30, 20, .35)); transition: transform 120ms; }
.ed-drop { position: absolute; z-index: 3; border: 3.5px dashed var(--act); border-radius: 26px; pointer-events: none; opacity: 0; transition: opacity 200ms; }
.ed-drop.on { opacity: .95; }
.ed-drop span { position: absolute; right: 12px; bottom: 12px; height: 34px; padding: 0 16px; border-radius: 17px; background: var(--act); font: 600 20px/34px var(--font); color: var(--ink); white-space: nowrap; box-shadow: 0 4px 12px rgba(0, 0, 0, .2); }

/* questions asked aloud; the concourse's map */
.ed-asks { margin-top: 12px; display: grid; gap: 9px; }
.ed-askrow { display: grid; grid-template-columns: 1fr 44px; align-items: center; gap: 12px; min-height: 54px; padding: 5px 8px 5px 18px; border-radius: 13px; background: #fff; box-shadow: inset 0 0 0 1.5px var(--line); font: 400 25px/30px var(--font); transition: background 200ms; }
.ed-askrow.turn { box-shadow: inset 0 0 0 3px var(--act), inset 0 0 0 4px var(--actedge); }
.ed-askrow.saying { box-shadow: inset 0 0 0 2px var(--ink); }
.ed-askrow.done { background: var(--sagebg); box-shadow: none; }
.ed-askrow .keys { display: flex; flex-wrap: wrap; gap: 6px; }
.ed-askrow .keys span { padding: 2px 11px; border-radius: 8px; background: var(--ivory); font-size: 19px; }
.ed-askrow small { display: block; font: 500 16.5px/19px var(--font); letter-spacing: .04em; text-transform: uppercase; color: var(--ink2); }
.ed-seg { display: inline-flex; padding: 3px; border-radius: 16px; background: var(--ivory); margin-left: auto; }
.ed-seg button { height: 30px; padding: 0 13px; border: 0; border-radius: 13px; background: none; color: var(--ink2); font: 500 19px/1 var(--font); cursor: pointer; text-transform: none; letter-spacing: 0; }
.ed-seg button[aria-pressed="true"] { background: var(--ink); color: #fff; }
.ed-own { margin-top: 10px; display: flex; gap: 9px; }
.ed-own input { flex: 1; min-width: 0; height: 44px; padding: 0 16px; border: 0; border-radius: 22px; background: #fff; box-shadow: inset 0 0 0 1.5px var(--line); font: 400 19px/1 var(--font); color: var(--ink); outline: none; }
.ed-own input:focus { box-shadow: inset 0 0 0 2px #5B7FA8; }
.ed-map { position: absolute; z-index: 4; padding: 10px 16px 14px; border-radius: 18px; background: var(--cream); box-shadow: var(--shadow); transform: rotate(-1.2deg); }
.ed-map svg { display: block; width: 100%; height: auto; margin-top: 4px; border-radius: 10px; font-family: var(--font); }
.ed-map .pin { opacity: 0; transition: opacity 300ms; }
.ed-map .pin.on { opacity: 1; animation: ed-drop 520ms cubic-bezier(.3, 1.5, .55, 1) both; }
.ed-you { margin-top: 10px; padding: 9px 18px 10px; border-radius: 14px; background: var(--ink); color: #fff; font: 400 23px/28px var(--font); }
.ed-you small { display: block; font: 500 13.5px/18px var(--font); letter-spacing: .05em; text-transform: uppercase; color: #B9C4DA; }
.ed-you .more { display: block; margin-top: 6px; padding-top: 6px; border-top: 1px solid rgba(255, 255, 255, .22); font-size: 17px; line-height: 22px; color: #DCE3F0; }

/* the passport and the printed pass on the near edge: over the learner's card on the steps it leaves room, else under it */
.ed-prop { position: absolute; left: 0; top: 0; z-index: 4; pointer-events: none; transform: translate(var(--px, 0px), var(--py, 0px)); transition: translate 500ms cubic-bezier(.4, 0, .2, 1), opacity 300ms; }
.ed-prop.over { z-index: 6; }
.ed-prop.down { translate: 0 64px; }
.ed-prop.tap > * { pointer-events: auto; cursor: pointer; }
.ed-prop .book { position: absolute; left: 348px; top: 697px; width: 270px; height: 303px; transform: rotate(5.7deg); filter: drop-shadow(0 10px 14px rgba(50, 20, 20, .28)); }
.ed-prop .book img { width: 100%; height: 100%; display: block; }
.ed-prop .book svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.ed-prop .slip { position: absolute; left: 578px; top: 722px; width: 190px; height: 104px; transform: rotate(27deg); border-radius: 9px; background: #F7F3EA; box-shadow: 0 8px 16px rgba(50, 30, 20, .24); padding: 11px 14px; color: #1B2A4A; font: 600 15px/18px var(--font); letter-spacing: .02em; }
.ed-prop .slip b { display: block; margin-top: 6px; font: 700 30px/34px var(--font); }
.ed-prop .slip i { position: absolute; right: 12px; top: 12px; bottom: 12px; width: 30px; background: repeating-linear-gradient(0deg, #1B2A4A 0 2px, transparent 2px 4px, #1B2A4A 4px 5px, transparent 5px 8px, #1B2A4A 8px 11px, transparent 11px 13px); }

/* the recap */
.ed-recaps { margin: 12px 0 0; padding: 0; list-style: none; display: grid; gap: 8px; counter-reset: n; }
.ed-recaps li { display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 10px; font: 400 27px/32px var(--font); counter-increment: n; }
.ed-recaps li > span::before { content: counter(n) '. '; }
.ed-recaps li > span { padding: 2px 8px; margin-left: -8px; border-radius: 8px; transition: background 250ms; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ed-recaps li.playing > span { background: var(--sagebg); }
.ed-recaps .hd { margin-left: 10px; padding: 1px 9px; border-radius: 9px; background: var(--sagebg); font: 600 18px/24px var(--font); }
.ed-recaps .hd.part { background: #F3D2C4; }
.ed-bars { display: inline-flex; align-items: flex-end; gap: 3px; height: 26px; margin-left: auto; }
.ed-bars i { width: 5px; border-radius: 2px; background: #B8C8B5; }
.ed-bars i.on { background: var(--sage); }
.ed-save { margin: 12px 0 0 auto; }
.ed-recapfoot { position: absolute; left: 28px; bottom: -24px; display: flex; gap: 14px; }
.ed-recapfoot .ed-vpill.go { background: var(--sagebg); }
.ed-sheet { position: absolute; z-index: 26; inset: 0; display: grid; place-items: center; background: rgba(40, 30, 20, .38); animation: ed-fade 200ms ease-out both; }
.ed-sheet .paper { position: relative; width: 760px; padding: 34px 40px 30px; border-radius: 22px; background: var(--cream); box-shadow: 0 30px 80px rgba(30, 20, 10, .45); animation: ed-in 260ms cubic-bezier(.2, .8, .2, 1) both; }
.ed-sheet .x { position: absolute; right: 18px; top: 18px; width: 40px; height: 40px; border: 0; border-radius: 50%; background: var(--ivory); color: var(--ink); font: 400 24px/1 var(--font); cursor: pointer; }
.ed-sheet h3 { margin: 0; display: flex; align-items: center; gap: 16px; font: 700 54px/60px var(--font); }
.ed-sheet h3 svg { width: 46px; height: 46px; }
.ed-sheet .grid { margin-top: 22px; display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: 6px 30px; padding-top: 20px; border-top: 2px dashed var(--line); }
.ed-sheet .grid small { display: block; font: 600 14.5px/20px var(--font); letter-spacing: .06em; text-transform: uppercase; color: var(--ink2); }
.ed-sheet .grid b { display: block; font: 500 30px/38px var(--font); }
.ed-sheet .grid b.todo { color: #A9A596; font-weight: 400; }
.ed-sheet .ed-stamp { left: auto; right: 90px; top: 26px; transform: rotate(-7deg); font-size: 30px; line-height: 38px; }
.ed-sheet .paper.end { width: 756px; padding: 44px 56px 40px; text-align: center; }
.ed-sheet .paper.end .ed-stamp { position: static; display: inline-block; left: auto; top: auto; transform: rotate(-3deg); padding: 8px 26px; border-width: 5px; border-radius: 12px; font-size: 62px; line-height: 68px; white-space: nowrap; }
.ed-sheet .paper.end p { margin: 26px 0 0; font: 400 27px/36px var(--font); color: var(--ink); }
.ed-sheet .paper.end .tally { margin-top: 26px; padding: 20px 0; border-top: 2px dashed var(--line); border-bottom: 2px dashed var(--line); display: flex; justify-content: center; gap: 64px; }
.ed-sheet .paper.end .tally b { display: block; font: 700 46px/52px var(--font); }
.ed-sheet .paper.end .tally small { display: block; font: 500 20px/26px var(--font); color: var(--ink2); }
.ed-sheet .paper.end .row { margin-top: 28px; display: flex; justify-content: center; gap: 16px; }
.ed-sheet .paper.end .row button { height: 56px; padding: 0 30px; border: 0; border-radius: 28px; background: #fff; color: var(--ink); box-shadow: inset 0 0 0 1.5px #C5BCA8; font: 500 26px/1 var(--font); display: inline-flex; align-items: center; gap: 10px; cursor: pointer; }
.ed-sheet .paper.end .row button.go { background: var(--ink); color: #fff; box-shadow: 0 8px 18px rgba(27, 42, 74, .3); }
.ed-sheet .paper.end .row svg { width: 23px; height: 23px; }

/* speaking is off here: what to open it in */
.ed-pop { position: absolute; z-index: 22; left: 32px; top: 104px; width: 540px; padding: 22px 24px 20px; border-radius: 20px; background: var(--cream); color: var(--ink); box-shadow: 0 2px 4px rgba(60, 40, 20, .12), 0 24px 60px rgba(60, 40, 20, .34); animation: ed-in 260ms cubic-bezier(.2, .8, .2, 1) both; }
.ed-pop h3 { margin: 0; display: flex; align-items: center; gap: 12px; font: 600 27px/33px var(--font); }
.ed-pop h3 svg { flex: none; width: 29px; height: 29px; }
.ed-pop p { margin: 10px 0 0; font: 400 21.5px/29px var(--font); color: var(--ink2); }
.ed-pop .row { margin-top: 16px; display: flex; gap: 10px; }
.ed-pop .row button { height: 44px; padding: 0 20px; border: 0; border-radius: 22px; background: var(--ivory); color: var(--ink); font: 500 22px/1 var(--font); cursor: pointer; white-space: nowrap; }
.ed-pop .row button:hover { background: #E6DDC8; }
.ed-pop .row button.go { background: var(--ink); color: #fff; }
.ed-pass .pp-fine.act { text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.ed-pass .pp-fine.act:hover { color: var(--ink); }
.ed-mic.wide[hidden] + .ed-nextbtn { margin-left: 0; }

.ed-in { animation: ed-in 220ms cubic-bezier(.2, .8, .2, 1) both; }
.ed-out { animation: ed-out 150ms ease-in both; pointer-events: none; }
@keyframes ed-in { from { opacity: 0; translate: 0 10px; } }
@keyframes ed-out { to { opacity: 0; translate: 0 -6px; } }
@keyframes ed-fade { from { opacity: 0; } }
@keyframes ed-ring { 0% { opacity: .9; transform: scale(.92); } 100% { opacity: 0; transform: scale(1.35); } }
@keyframes ed-ring2 { 0% { box-shadow: 0 0 0 0 rgba(51, 85, 138, .5); } 100% { box-shadow: 0 0 0 10px rgba(51, 85, 138, 0); } }
@keyframes ed-dot { 0%, 60%, 100% { opacity: .25; } 30% { opacity: 1; } }
@keyframes ed-pop { 0% { transform: scale(.85); } 60% { transform: scale(1.06); } 100% { transform: scale(1); } }
@keyframes ed-shake { 25% { translate: -5px 0; } 75% { translate: 5px 0; } }
@keyframes ed-stamp { 0% { opacity: 0; scale: 2.2; } 60% { opacity: 1; scale: .94; } 100% { opacity: 1; scale: 1; } }
@keyframes ed-strike { from { transform: rotate(-2.5deg) scaleX(0); } to { transform: rotate(-2.5deg) scaleX(1); } }
@keyframes ed-print { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0 0 0 0); } }
@keyframes ed-fall { 0% { transform: rotate(16deg); opacity: 1; } 100% { transform: translateY(300px) rotate(70deg); opacity: 0; } }
@keyframes ed-drop { 0% { transform: translateY(-26px); opacity: 0; } 100% { transform: translateY(0); opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .ed-rowbtn, .ed-spot { animation: none; } .ed-in, .ed-out, .ed-stamp.new, .ed-cta.ready, .ed-done.ready, .ed-pill.chip.new { animation-duration: 1ms; } .ed-mic.cue::after, .ed-mic.on::after, .ed-reply.on .m { animation: none; } }
:host([reduced-motion]) .ed-in, :host([reduced-motion]) .ed-out, :host([reduced-motion]) .ed-stamp.new { animation-duration: 1ms; }
`;

const ICON = {
  plane: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 11.2c.5.2.5 1.4 0 1.6-.9.3-2.4.5-3.6.5h-3.3l-4.4 6.9c-.2.3-.5.4-.8.4H8.2l2.4-7.3H6.4l-1.8 2.3c-.1.2-.4.3-.6.3H2.7l1.4-4-1.4-4H4c.2 0 .5.1.6.3l1.8 2.3h4.2L8.2 3.4h1.3c.3 0 .6.2.8.4l4.4 6.9H18c1.2 0 2.7.2 3.6.5z"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3"/></svg>',
  muted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 11.5v1M8 11v2M12 10.5v3M16 11v2M20 11.5v1" opacity=".55"/><path d="M5 19L19 5"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9.6v4.8c0 .3.3.6.6.6h2.8l3.9 3.4c.4.3 1 .1 1-.4V6c0-.5-.6-.7-1-.4L7.4 9H4.6c-.3 0-.6.3-.6.6z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.6 7a7.2 7.2 0 0 1 0 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  voice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 10v4M7.5 7.5v9M11 5v14M14.5 8.5v7M18 10v4"/></svg>',
  mic: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.2" width="6" height="10.3" rx="3" fill="currentColor"/><path d="M4.3 9.6a5.7 5.7 0 0 0 11.4 0M10 15.4v2.6"/></svg>',
  micOff: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.2" width="6" height="10.3" rx="3"/><path d="M4.3 9.6a5.7 5.7 0 0 0 11.4 0M10 15.3v2.5M3 3l14 14"/></svg>',
  check: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.4l3.9 3.9L16 6"/></svg>',
  warn: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10" cy="10" r="7.6"/><path d="M10 6v4.6M10 13.6v.2"/></svg>',
  next: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12M11 5l5 5-5 5"/></svg>',
  down: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6l5 5 5-5"/></svg>',
  play: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M6.5 4.6v10.8a.8.8 0 0 0 1.2.7l8.6-5.4a.8.8 0 0 0 0-1.4L7.7 3.9a.8.8 0 0 0-1.2.7z"/></svg>',
  again: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.8 8A6.2 6.2 0 1 0 16 11.6M16 4v4.2h-4.2"/></svg>',
  x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  save: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 3.5h9.5l2.5 2.5v10.5H4z"/><path d="M7 3.5v4h5v-4M7 16.5v-5h6v5"/></svg>',
  desk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5.2" r="2.2"/><path d="M8.5 13v-2a3.5 3.5 0 0 1 7 0v2M3.5 13h17M5.5 13v7M18.5 13v7M9 16.5h6"/></svg>',
  // the pass's goals
  window: '<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M4 15l4.5-4 3.5 3 3-2.5 5 4.5"/><circle cx="15.5" cy="8.5" r="1.3"/></svg>',
  scales: '<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a2.8 2.8 0 0 0 5 0zM19 7l-2.5 6a2.8 2.8 0 0 0 5 0z"/></svg>',
  door: '<svg class="gi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="6.5" y="3.5" width="11" height="17" rx="1.5"/><path d="M14 12h.01" stroke-width="2.6" stroke-linecap="round"/></svg>',
};

/** Shown words: a hyphen inside a word never breaks the line ("carry‑on"). */
const nb = (s: string) => s.replace(/(\w)-(\w)/g, '$1‑$2').replace(/(\w)'(\w)/g, '$1’$2');
const rich = (s: string) => esc(nb(s)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const norm = (s: string) => s.toLowerCase().replace(/‑/g, '-').replace(/[^\p{L}\p{N}]+/gu, '');
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** A line's words as spans, for lighting as they are said. */
function wordsOf(text: string, into: HTMLElement, cls = 'w'): HTMLSpanElement[] {
  into.replaceChildren();
  return text.split(/\s+/).filter(Boolean).map((w, i) => { const s = h('span', { class: cls }, esc(nb(w))); if (i) into.append(' '); into.append(s); return s; });
}
function light(spans: HTMLSpanElement[], times: [number, number][], t: number) {
  spans.forEach((s, i) => { const [a] = times[i] ?? [Infinity]; s.classList.toggle('on', t >= a - .04); });
}
/** Runs of words wrapped in a span of a class: each phrase found among the spans by its words (punctuation aside). */
function decorate(spans: HTMLSpanElement[], phrases: string[] | undefined, cls: string): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const ph of phrases ?? []) {
    const want = ph.split(/\s+/).map(norm).filter(Boolean);
    if (!want.length) continue;
    for (let i = 0; i + want.length <= spans.length; i++) {
      if (!want.every((w, k) => norm(spans[i + k].textContent ?? '') === w)) continue;
      if (spans[i].parentElement?.classList.contains(cls)) continue;
      const first = spans[i], last = spans[i + want.length - 1], wrap = h('span', { class: cls });
      first.before(wrap);
      let n: ChildNode | null = first;
      while (n) { const next: ChildNode | null = n === last ? null : n.nextSibling; wrap.append(n); n = next; }
      out.push(wrap);
      break;
    }
  }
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
export const politeRe = /\b(could|would|may|might)\s+(i|you|we)\b|\bwould it be possible\b|\bis it possible\b|\bplease\b|\bi'?d like\b|\bdo you mind\b|\bcan (i|you)\b|\bis there\b/i;
const bluntRe = /\b(i want|i need|give me|tell me)\b/i;
export const isPolite = (s: string) => politeRe.test(s) && !bluntRe.test(s.replace(/\bcould you tell me\b/i, ''));

// ---- the learner's voice: recorded on their own device, to hear back; its loudness as they speak ----
/** Recordings of this page's visit, by name (EdPhrase.rec): object URLs, never sent anywhere. */
const RECORDINGS = new Map<string, string>();
/** The microphone, asked for on the first press of a mic and kept for the visit; null where there is none or it was refused. */
let micStream: Promise<MediaStream | null> | null = null;
function microphone(): Promise<MediaStream | null> {
  if (micStream) return micStream;
  const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
  if (!md?.getUserMedia || typeof MediaRecorder !== 'function') return micStream = Promise.resolve(null);
  // (a question never answered counts as no microphone, in the end)
  return micStream = Promise.race([md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(() => null), new Promise<null>(r => setTimeout(() => r(null), navigator.webdriver ? 6000 : 90_000))]);
}
/** What a listening is given: how long (s) when nothing checks it, what there is to say (its words as shown), and whom to tell. */
interface Hear { seconds: number; rec?: string; alive(): boolean; level?(v: number, t: number): void; units?: string[]; policy: SpeechPolicy; words?(c: Compared): void }
/** What came of it: a recording kept; and, where the browser could check it, what it heard beside what there was to say. */
interface Heard { recorded: boolean; /** It could not listen at all. */ off?: boolean; check?: Compared & { engine: Engine['kind'] } }
/**
 * Listens to the learner: `level` is told the voice's loudness (0 … 1) each frame, heard or pretended; a recording is kept
 * under `rec`. With a recogniser it goes on until the line is heard, or the learner has stopped, or long enough; without
 * one, for `seconds`.
 */
async function hear(o: Hear): Promise<Heard> {
  let texts: string[] = [], best: Compared | null = null, whole = 0, over = false, error: string | undefined;
  const onText = (t: string[]) => {
    texts = t;
    const c = compare(o.units!, t);
    if (!best || c.share >= best.share) { best = c; o.words?.(c); }
    if (c.share >= 1 && !whole) whole = performance.now();
  };
  // Safari's is started in the press itself (it is refused later)
  const demo = speechNow()?.state === 'demo';
  let engine = o.units && !demo ? systemEngine(o.policy) : null, listening = engine ? recognise(engine, { onText }) : null;
  const stream = demo ? null : await microphone();
  if (!listening && o.units && stream && o.alive()) { engine = await speechEngine(o.policy); if (engine) listening = recognise(engine, { track: stream.getAudioTracks()[0], onText }); }
  if (!listening && !demo) { if (!stream) { speechFailed('mic'); micStream = null; } return { recorded: false, off: true }; }
  void listening?.ended.then(e => { over = true; error = e.error; });
  let recorded = false, an: AnalyserNode | null = null, ac: AudioContext | null = null, mr: MediaRecorder | null = null, loudest = 0, quietAt = 0;
  const chunks: Blob[] = [];
  if (stream && o.alive()) {
    try {
      mr = new MediaRecorder(stream); mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; mr.start();
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      ac = new AC(); an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(stream).connect(an);
    } catch { mr = null; an = null; }
  }
  const buf = an ? new Uint8Array(an.fftSize) : null, t0 = performance.now(), most = Math.max(o.seconds + 5, 9);
  await new Promise<void>(res => {
    const tick = (now: number) => {
      const t = (now - t0) / 1000, checked = !!listening && !(over && error);
      let v: number;
      if (an && buf) { an.getByteTimeDomainData(buf); let s = 0; for (const b of buf) s += (b - 128) * (b - 128); v = Math.min(1, Math.sqrt(s / buf.length) / 26); loudest = Math.max(loudest, v); if (v > .12) quietAt = t; }
      else v = Math.max(.1, (.35 + .65 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3 + 1))) * Math.min(1, t * 3, (o.seconds - t) * 3));
      o.level?.(v, t);
      // checked: the whole line heard (its last sound let finish), two seconds or so of quiet after some words, or long enough
      const done = checked ? (whole > 0 && now - whole > 450) || over || (texts.length > 0 && quietAt > 0 && t - quietAt > 1.8) || t > most : t >= o.seconds;
      if (!done && o.alive()) requestAnimationFrame(tick); else res();
    };
    requestAnimationFrame(tick);
  });
  if (mr) {
    await new Promise<void>(res => { mr!.onstop = () => res(); try { mr!.stop(); } catch { res(); } });
    // (a microphone the recogniser has taken for itself records silence: nothing to hear back)
    if (chunks.length && o.rec && loudest > .04) { const old = RECORDINGS.get(o.rec); if (old) URL.revokeObjectURL(old); RECORDINGS.set(o.rec, URL.createObjectURL(new Blob(chunks, { type: chunks[0].type }))); recorded = true; }
  }
  void ac?.close();
  if (listening) { listening.stop(); const e = await listening.ended; error = e.error; texts = e.texts.length ? e.texts : texts; }
  if (!engine) return { recorded };
  if (error && error !== 'no-speech' && error !== 'aborted' && !texts.length) return { recorded, off: speechNow()?.state === 'off' };
  const c = compare(o.units!, texts);
  return { recorded, check: { ...(best && (best as Compared).share > c.share ? best as Compared : c), engine: engine.kind } };
}
let playingRec: HTMLAudioElement | null = null;
function playRecording(rec: string, end?: () => void): boolean {
  const url = RECORDINGS.get(rec);
  if (!url) return false;
  playingRec?.pause();
  const a = playingRec = new Audio(url);
  a.onended = () => end?.(); a.onerror = () => end?.();
  void a.play().catch(() => end?.());
  return true;
}

export interface EdHandlers {
  next(): void; reset(): void; cta(id: string): void; go(index: number): void; mute(): void;
  /** A choice judged by the player (a choice goal). */
  answer(option: string): void;
  knob(name: string, index: number): void;
  /** The step's own task done (a flow goal); a live talk's tasks done (a talk goal). */
  flowDone(): void; talked(): void;
  /** Facts the learner earned (a seat, a time, what they said, a tip), kept in their state. */
  facts(sets: Record<string, string>): void;
  /** A turn said aloud, counted for the recap. */
  said(): void;
  /** Whether a point of the picture is on a pin's things; the names of what a point of the picture is on. */
  hits(pin: string, x: number, y: number): boolean;
  pickAt(x: number, y: number): string[] | null;
  move(name: string): void;
  /** A channel of the stage set by the step (the agent's state, the board, the display's unit). */
  set(channel: string, value: number): void;
  chime(): void;
  /** A sound of the world: a ticket printing, split flaps turning, a stamp, a bag's thud and zip, the announcement's chime. */
  sfx(kind: 'print' | 'flap' | 'stamp' | 'thud' | 'zip' | 'toggle'): void;
  talkUrl(): string | null;
  muted(): boolean;
  redraw(): void;
}

// ---- the top pills ----
/** The pills along the top: the step (opening the chapter menu), the route, the sage pill (the flight, then the seat: it opens the pass), sound. */
export class TopBar {
  readonly root: HTMLElement;
  private readonly stepPill: HTMLButtonElement;
  private readonly stepText: HTMLElement;
  private readonly routePill: HTMLButtonElement;
  private readonly chip: HTMLButtonElement;
  private readonly sound: HTMLButtonElement;
  private menu: HTMLElement | null = null;
  private sheet: HTMLElement | null = null;
  private facts: Record<string, string> = {};
  private index = 0;
  private reach = 0;
  private state: State | null = null;

  constructor(private readonly lesson: Lesson, private readonly rail: number[], private readonly on: { go(i: number): void; mute(): void }) {
    const ed = lesson.editorial;
    this.root = h('div', { class: 'ed-top', role: 'banner' });
    this.stepPill = h('button', { class: 'ed-pill step', type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'data-say': 'the step pill' });
    this.stepText = h('span');
    this.stepPill.innerHTML = ICON.desk; this.stepPill.append(this.stepText); this.stepPill.insertAdjacentHTML('beforeend', ICON.chev);
    this.routePill = h('button', { class: 'ed-pill route', type: 'button', 'aria-haspopup': 'menu', 'data-say': 'the route pill', title: 'Chapters' }, `<span>${esc(ed?.route?.[0] ?? '')}</span>${ICON.plane}<span>${esc(ed?.route?.[1] ?? '')}</span>`);
    this.chip = h('button', { class: 'ed-pill chip', type: 'button', 'data-say': 'the seat pill', title: 'Your boarding pass' });
    this.sound = h('button', { class: 'ed-pill sound', type: 'button' });
    this.stepPill.onclick = () => this.toggleMenu(); this.routePill.onclick = () => this.toggleMenu();
    this.chip.onclick = () => this.openSheet();
    this.sound.onclick = () => on.mute();
    this.root.append(this.stepPill, this.routePill, this.chip, this.sound, h('div', { class: 'ed-grain', 'aria-hidden': 'true' }));
    // the pills' places follow the step pill's width (its words change)
    this.root.addEventListener('keydown', e => { if (e.key === 'Escape') { this.closeMenu(); this.closeSheet(); } });
  }

  /** Where the learner is: the pill's words, the sage pill, what the menu lets open. */
  nav(index: number, state: State, reach: number) {
    const step = this.lesson.steps[index], k = this.rail.indexOf(index);
    this.index = index; this.reach = this.lesson.free ? this.lesson.steps.length - 1 : reach; this.state = state;
    this.stepText.textContent = `${k >= 0 ? `Step ${String(k + 1).padStart(2, '0')} · ` : ''}${step.ed?.pill ?? step.title}`;
    this.closeMenu();
    this.chipText();
  }
  private chipText() {
    const step = this.lesson.steps[this.index], p = this.lesson.editorial?.pass, f = this.facts;
    this.chip.textContent = step?.ed?.chip ?? (f.seat ? `Seat ${f.seat}` : `Seat ${p?.seatWas ?? ''}`);
  }
  private toggleMenu() {
    if (this.menu) { this.closeMenu(); return; }
    const m = this.menu = h('div', { class: 'ed-menu', role: 'menu', 'aria-label': 'Chapters' });
    this.rail.forEach((i, k) => {
      const s = this.lesson.steps[i], done = s.goal ? this.state?.passed.includes(s.id) : i < this.index;
      const b = h('button', { type: 'button', role: 'menuitem', disabled: i > this.reach }, `<span class="n">${String(k + 1).padStart(2, '0')}</span><span>${esc(s.ed?.pill ?? s.title)}</span>${done ? ICON.check : '<span></span>'}`);
      if (i === this.index) b.setAttribute('aria-current', 'step');
      b.onclick = () => { this.closeMenu(); if (i !== this.index) this.on.go(i); };
      m.append(b);
    });
    this.root.append(m); this.stepPill.setAttribute('aria-expanded', 'true');
    setTimeout(() => { if (this.menu === m) document.addEventListener('pointerdown', this.away, { capture: true, once: true }); }, 0);
  }
  private away = (e: Event) => { const path = e.composedPath(); if (this.menu && !path.includes(this.menu) && !path.includes(this.stepPill) && !path.includes(this.routePill)) this.closeMenu(); else if (this.menu) document.addEventListener('pointerdown', this.away, { capture: true, once: true }); };
  private closeMenu() { this.menu?.remove(); this.menu = null; this.stepPill.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', this.away, { capture: true }); }

  /** The pass, large: everything on it so far (opened from the sage pill at any time). */
  private openSheet() {
    if (this.sheet) { this.closeSheet(); return; }
    const p = this.lesson.editorial?.pass, f = this.facts, ed = this.lesson.editorial;
    const cell = (k: string, v: string | undefined, todo: string) => `<div><small>${esc(k)}</small><b${v ? '' : ' class="todo"'}>${esc(v ?? todo)}</b></div>`;
    const s = this.sheet = h('div', { class: 'ed-sheet', role: 'dialog', 'aria-label': 'Your boarding pass' });
    s.innerHTML = `<div class="paper"><button class="x" type="button" aria-label="Close">×</button>${f.cleared ? `<span class="ed-stamp">${esc(p?.stamp ?? 'Cleared to board')}</span>` : ''}
      <p class="ed-label">Boarding pass · ${esc(p?.flight ?? '')}</p><h3><span>${esc(ed?.route?.[0] ?? '')}</span>${ICON.plane}<span>${esc(ed?.route?.[1] ?? '')}</span></h3>
      <div class="grid">${cell('Flight', p?.flight, '')}${cell('Seat', f.seat ? `${f.seat}${f.seatNote ? ` · ${f.seatNote}` : ''}` : p?.seatWas, '')}${cell('Boarding', f.boarding, 'Ask Amy')}${cell('Gate', f.gate ? `${f.gate}${f.directions ? ` · ${f.directions}` : ''}` : undefined, 'Ask Amy')}</div></div>`;
    s.onclick = e => { if (e.target === s || (e.target as HTMLElement).classList.contains('x')) this.closeSheet(); };
    this.root.append(s);
  }
  private closeSheet() { this.sheet?.remove(); this.sheet = null; }

  // (the countdown of version 3 is gone: the pills say where the learner is, the pass what they have)
  setClock() { /* no clock */ }
  /** What the learner has earned: the seat on the sage pill once it is theirs. */
  setTicket(facts: Record<string, string> | undefined) {
    const had = this.facts.seat;
    this.facts = { ...facts };
    this.chipText();
    if (this.facts.seat && !had && !this.lesson.steps[this.index]?.ed?.chip) { this.chip.classList.remove('new'); void this.chip.offsetWidth; this.chip.classList.add('new'); }
  }
  setScore() { /* no points in an editorial lesson */ }
  ticketBox(stage: HTMLElement): [number, number, number, number] {
    const r = this.chip.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = s.width / STAGE.w || 1;
    return [(r.left - s.left) / k, (r.top - s.top) / k, r.width / k, r.height / k];
  }
  setMuted(m: boolean) { this.sound.innerHTML = m ? ICON.muted : ICON.sound; this.sound.setAttribute('aria-label', m ? 'Turn sound on' : 'Mute sound'); this.sound.setAttribute('aria-pressed', String(m)); }
  dispose() { this.closeMenu(); this.closeSheet(); }
}

// ---- the boarding pass ----
type Cta = { label: string; icon?: keyof typeof ICON; enabled: boolean; /** The thing to do now. */ todo?: boolean; act: () => void } | null;
/** The pass: a card on the right for the whole lesson; its seat, its three goals and its button change in place. */
export class Pass {
  readonly root: HTMLElement;
  private readonly paper: HTMLElement;
  private readonly body: HTMLElement;
  private readonly btn: HTMLButtonElement;
  private readonly fine: HTMLElement;
  private shown: Record<string, string> = {};
  private facts: Record<string, string> = {};
  private act: (() => void) | null = null;
  /** Told when a goal is newly ticked, the seat newly printed, the stamp newly struck (for their sounds). */
  onChange: ((what: 'goal' | 'seat' | 'stamp') => void) | null = null;

  constructor(private readonly lesson: Lesson) {
    this.root = h('div', { class: 'ed-passwrap', 'data-say': 'the boarding pass' });
    this.paper = h('div', { class: 'ed-pass' });
    this.body = h('div');
    this.btn = h('button', { class: 'ed-cta', type: 'button', hidden: true });
    this.btn.onclick = () => this.act?.();
    this.fine = h('p', { class: 'pp-fine', hidden: true });
    this.paper.append(this.body, this.btn, this.fine); this.root.append(this.paper);
    this.render({}, false);
  }
  /** The pass as a step opens: what it shows already is not animated. */
  place(facts: Record<string, string>) { this.render(facts, false); }
  /** The facts now: what is new since the pass was last drawn is printed, ticked or stamped in. */
  update(facts: Record<string, string>) { this.render(facts, true); }
  /** The pass's button on this step (null: none). */
  cta(c: Cta, ready = false) {
    this.act = c?.act ?? null;
    this.btn.hidden = !c;
    if (!c) return;
    this.btn.classList.remove('on');
    this.btn.classList.toggle('ed-act', !!c.todo);
    this.btn.innerHTML = `<span>${esc(c.label)}</span>${c.icon ? ICON[c.icon] : ''}`;
    this.btn.style.fontSize = c.label.length > 20 ? '20.5px' : '';
    this.btn.disabled = !c.enabled;
    if (ready && c.enabled) { this.btn.classList.remove('ready'); void this.btn.offsetWidth; this.btn.classList.add('ready'); }
  }
  /** A word under the button (`big`: one to be read, not small print). */
  say(text: string, big = false, act: (() => void) | null = null) { this.fine.textContent = text; this.fine.hidden = !text; this.fine.classList.toggle('big', big); this.fine.classList.toggle('act', !!act); this.fine.onclick = act; this.fine.tabIndex = act ? 0 : -1; if (act) this.fine.setAttribute('role', 'button'); else this.fine.removeAttribute('role'); this.fine.onkeydown = act ? ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); act(); } } : null; }
  /** The button while it listens: bars for the voice. */
  listening(): HTMLElement[] {
    this.btn.disabled = true; this.btn.classList.add('on'); this.btn.classList.remove('ed-act', 'ready');
    this.btn.innerHTML = `<span>Listening…</span><span class="ed-wave" aria-hidden="true">${'<i></i>'.repeat(12)}</span>`;
    return [...this.btn.querySelectorAll<HTMLElement>('.ed-wave i')];
  }
  get button() { return this.btn; }

  private render(f: Record<string, string>, animate: boolean) {
    const ed = this.lesson.editorial, p = ed?.pass, old = this.shown, isNew = (k: string) => animate && !!f[k] && f[k] !== old[k];
    this.facts = { ...f };
    const seatNew = isNew('seat'), stampNew = isNew('cleared');
    let seat: string;
    if (f.cleared) seat = `<p class="pp-flight">${esc(p?.flight ?? '')} · ${esc((p?.to ?? '').toUpperCase())}<small>${f.gate ? `Gate ${esc(f.gate)} · ` : ''}Seat ${esc(f.seat ?? p?.seatWas ?? '')}${f.seatNote ? ` (${esc(f.seatNote)})` : ''}</small></p>`;
    else if (f.seat && (seatNew || f.seatFresh)) seat = `<div class="pp-seat"><span class="was struck${seatNew ? ' now' : ''}">Seat ${esc(p?.seatWas ?? '')}</span>${ICON.next.replace('<svg', '<svg class="arrow" style="transform: rotate(90deg)"')}<span class="got${seatNew ? ' now' : ''}">Seat ${esc(p?.seatNew ?? f.seat)}</span></div>`;
    else seat = `<div class="pp-seat"><span>Seat ${esc(f.seat ? p?.seatNew ?? f.seat : p?.seatWas ?? '')}</span></div>`;
    const goals = p?.goals ?? [], all = goals.length > 0 && goals.every(g => f[g.fact]);
    this.paper.classList.toggle('all', all); this.paper.classList.toggle('cleared', !!f.cleared); this.paper.classList.toggle('tall', seat.includes('struck'));
    this.body.innerHTML = `<div class="pp-head"><span class="pp-k">Boarding pass</span><span class="pp-bar" aria-hidden="true"></span></div>
      <p class="pp-route">${f.cleared ? `<span class="ed-stamp${stampNew ? ' new' : ''}">${esc(p?.stamp ?? 'Cleared to board')}</span>` : ''}<span>${esc(ed?.route?.[0] ?? '')}</span>${ICON.plane}<span>${esc(ed?.route?.[1] ?? '')}</span></p>${seat}
      <div class="pp-rule"></div><span class="pp-k">${goals.length === 3 ? 'Three learning goals' : 'Learning goals'}</span>
      <ul class="pp-goals">${goals.map(g => `<li class="${f[g.fact] ? 'done' : ''}"><span class="box">${ICON.check}</span><span>${esc(g.text)}</span>${ICON[(g.icon ?? 'door') as keyof typeof ICON] ?? ''}</li>`).join('')}</ul>`;
    // the tear's notches sit on the rule
    const rule = this.body.querySelector<HTMLElement>('.pp-rule');
    if (rule) requestAnimationFrame(() => { this.paper.style.setProperty('--tear', `${rule.offsetTop}px`); });
    this.root.setAttribute('aria-label', `Boarding pass ${ed?.route?.join(' to ') ?? ''}: seat ${f.seat ?? p?.seatWas ?? ''}; goals ${goals.map(g => `${g.text}: ${f[g.fact] ? 'done' : 'to do'}`).join('; ')}${f.cleared ? `. ${p?.stamp ?? 'Cleared to board'}` : ''}`);
    if (animate) { if (stampNew) this.onChange?.('stamp'); else if (seatNew) this.onChange?.('seat'); else if (goals.some(g => isNew(g.fact))) this.onChange?.('goal'); }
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
  /** The pins shown on the picture (a new one bursts into view). */
  pins(ids: string[], burst?: boolean): void;
  reduced(): boolean;
}

type Anchor = (on: string, name: string) => [number, number] | null;
type Box = { left?: number; top?: number; right?: number; bottom?: number; width?: number };
/**
 * The traveller's passport and printed pass on the near edge of the frame: the page's own, not the stage's, so it can lie
 * over a card. One for the whole lesson: it slides down where a card needs the room; the pointer moves it a little more
 * than the stage's nearest things.
 */
function nearProps(view: HTMLElement): HTMLElement {
  let el = view.querySelector<HTMLElement>(':scope > .ed-prop');
  if (el) return el;
  const src = (globalThis as { __ASSETS?: Record<string, { img: HTMLImageElement }> }).__ASSETS?.passport?.img.src ?? '';
  el = h('div', { class: 'ed-prop', 'aria-hidden': 'true' });
  // the cover's word and crest, on its own slant (the picture's is 16° clockwise)
  el.innerHTML = `<div class="slip" data-prop="boardingPass">BOARDING PASS<b>LHR LIS</b><span class="seat"></span><i></i></div><div class="book" data-prop="passport"><img src="${src}" alt="" draggable="false"><svg viewBox="0 0 270 303"><g transform="translate(146 128) rotate(16.2)" fill="#D9B872" stroke="#D9B872"><text x="0" y="-42" text-anchor="middle" font-size="25" font-weight="500" stroke="none" letter-spacing=".5" style="font-family: var(--font)">PASSPORT</text><circle r="24" fill="none" stroke-width="2.6" cy="22"/><ellipse rx="10" ry="24" fill="none" stroke-width="2" cy="22"/><path d="M-24 22h48" stroke-width="2"/></g></svg></div>`;
  view.append(el);
  const prop = el;
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const step = () => { x += (tx - x) * .08; y += (ty - y) * .08; prop.style.setProperty('--px', `${x.toFixed(2)}px`); prop.style.setProperty('--py', `${y.toFixed(2)}px`); raf = Math.abs(tx - x) + Math.abs(ty - y) > .05 && prop.isConnected ? requestAnimationFrame(step) : 0; };
  window.addEventListener('pointermove', e => { if (!prop.isConnected) return; tx = (e.clientX / Math.max(1, innerWidth) * 2 - 1) * -13; ty = (e.clientY / Math.max(1, innerHeight) * 2 - 1) * -4; if (!raf) raf = requestAnimationFrame(step); }, { passive: true });
  return el;
}
/** Which browser to speak in, from this one; or what to turn on in it. */
function speakIn(s: Speech): { title: string; text: string; copy: boolean; again?: boolean } {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch), rest = 'The speaking parts are off until then. Everything else works.';
  if (s.why === 'mic') return { title: 'Turn on your microphone', text: `This page can’t hear you. Allow the microphone for it, then try again. ${rest}`, copy: false, again: true };
  if (s.why === 'siri') return { title: 'Turn on Siri or Dictation', text: `Safari listens with them. Turn one on in Settings, then open this page again. ${rest}`, copy: false };
  const here = 'This browser can’t check what you say, so the speaking parts are off. Everything else works.';
  if (ios) return { title: 'Open it in Safari to speak', text: here, copy: true };
  if (/Android/.test(ua)) return { title: 'Speak on a computer or iPhone', text: `${here} Open it in Chrome on a computer, or in Safari on an iPhone.`, copy: true };
  if (/Chrome\//.test(ua) && !/Edg\/|OPR\/|Electron|Vivaldi/.test(ua) && /Google Inc/.test(navigator.vendor)) return { title: /Mac/.test(ua) ? 'Update Chrome, or use Safari, to speak' : 'Update Chrome to speak', text: here, copy: true };
  return { title: /Mac/.test(ua) ? 'Open it in Chrome or Safari to speak' : 'Open it in Chrome to speak', text: here, copy: true };
}
/** The small card that says speaking is off and where it works: once by itself on this browser, and whenever asked for. */
let popped = false;
function popSpeech(view: HTMLElement, s: Speech, policy: SpeechPolicy, asked: boolean) {
  const key = 'lesson-speech-said';
  if (!asked) {
    if (popped || policy === 'off') return;
    let said = false; try { said = s.why === 'browser' && !!localStorage.getItem(key); } catch { /* storage off */ }
    if (said) return;
  }
  popped = true;
  view.querySelector('.ed-pop')?.remove();
  const w = speakIn(s), el = h('div', { class: 'ed-pop', role: 'dialog', 'aria-label': w.title, 'aria-live': 'polite', 'data-say': 'the speaking card' }, `<h3>${ICON.micOff}<span>${esc(w.title)}</span></h3><p>${esc(w.text)}</p><div class="row"></div>`), row = el.querySelector('.row')!;
  const close = () => { el.remove(); try { if (s.why === 'browser') localStorage.setItem(key, '1'); } catch { /* storage off */ } };
  const button = (label: string, cls: string, f: (b: HTMLButtonElement) => void) => { const b = h('button', { class: cls, type: 'button' }, esc(label)); b.onclick = () => f(b); row.append(b); };
  if (w.again) button('Try again', 'go', () => { el.remove(); popped = false; void microphone().then(m => { if (m) void retrySpeech(policy); else { micStream = null; popSpeech(view, s, policy, true); } }); });
  if (w.copy) button('Copy link', 'go', b => { void navigator.clipboard?.writeText(location.href).then(() => { b.textContent = 'Copied'; }).catch(() => { b.textContent = location.href; }); });
  button(w.again ? 'Go on without' : 'OK', '', close);
  el.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
  view.append(el);
}
/** The learner's card: bottom left, as wide as the picture leaves. */
const CARD: Box = { left: 32, bottom: 58, width: 800 };

/** The pass's button where speaking is off. */
const OFF = 'Speaking is off';

/** One editorial step: its cards built when it shows, its task run once the camera has arrived, dropped with it. */
export class EdStep {
  private readonly cards: HTMLElement[] = [];
  private disposed = false;
  private began = false;
  private timers: number[] = [];
  private raf = 0;
  private readonly ed: Ed;
  private facts: Record<string, string>;
  private status: HTMLElement | null = null;
  private doneBtn: HTMLButtonElement | null = null;
  private amy: { root: HTMLElement; line: HTMLElement; rep: HTMLButtonElement; last: EdLine | null } | null = null;
  private rate = 1;
  private onPhoto: ((a: Anchor) => void)[] = [];
  private clicker: ((x: number, y: number) => boolean) | null = null;
  private hover: ((x: number, y: number) => boolean) | null = null;
  private afterPassed: (() => void) | null = null;
  private knobbed: ((k: Record<string, number>) => void) | null = null;
  private starts: (() => void)[] = [];
  private cleanup: (() => void)[] = [];
  /** The step's own button's work (a speak or act button), set by the kind. */
  private ctaAct: (() => void) | null = null;
  private ctaOn = true;
  private ctaLabel: string | null = null;

  constructor(private readonly c: EdCtx, readonly step: Step, private readonly index: number, private readonly state: State, private passed: boolean, private readonly delay: number) {
    this.ed = step.ed!;
    this.facts = { ...state.facts };
    // the stage as the step opens: the agent's state, nothing lit or flipped that is not this step's
    c.on.set('amy', this.amyIndex(this.ed.amy ?? 'welcome'));
    for (const ch of this.ed.kind === 'board' || this.ed.kind === 'call' ? ['lit', 'boardStep'] : this.ed.kind === 'repack' ? ['unit', 'held'] : []) c.on.set(ch, 0);
    c.pass.place(this.facts);
    // the passport on the near edge: over the card where a phrase leaves it room, slid down and under it elsewhere
    const near = nearProps(c.view), phraseCard = this.ed.kind === 'speak' || this.ed.kind === 'request' || this.ed.kind === 'queue';
    near.classList.toggle('over', phraseCard); near.classList.toggle('down', !phraseCard); near.classList.toggle('tap', !!this.ed.props?.length);
    near.hidden = this.ed.kind === 'repack';
    this.slip();
    c.pass.onChange = what => { if (what === 'seat') c.on.sfx('print'); else if (what === 'stamp') c.on.sfx('stamp'); else c.on.chime(); };
    const k = this.ed.kind;
    if (this.ed.say?.length || k === 'ask' || k === 'reply' || k === 'request' || k === 'repack' || k === 'build' || k === 'speak' || k === 'queue') this.bubble();
    if (k === 'queue') this.queue();
    else if (k === 'speak') this.speak();
    else if (k === 'board') this.board();
    else if (k === 'build') this.build();
    else if (k === 'request') this.request();
    else if (k === 'repack') this.repack();
    else if (k === 'reply') this.reply();
    else if (k === 'ask') this.ask();
    else if (k === 'call') this.call();
    else if (k === 'recap') this.recap();
    this.wayOn();
    this.cleanup.push(onSpeech(() => this.speechChanged()));
    void checkSpeech(this.policy).then(() => this.speechChanged());
    this.paintCta(false);
    // the cards come in after the last step's have gone, one after another
    this.cards.forEach((el, i) => { el.classList.add('ed-in'); el.style.animationDelay = `${delay + i * 60}ms`; el.addEventListener('animationend', () => { el.classList.remove('ed-in'); el.style.animationDelay = ''; }, { once: true }); c.view.append(el); });
    if (passed) this.showPassed(step.passed ?? '', false);
  }

  // ---- what the player calls ----
  begin() { if (this.began || this.disposed) return; this.began = true; this.starts.forEach(f => f()); }
  frame(anchor: Anchor) { for (const f of this.onPhoto) f(anchor); }
  click(x: number, y: number) { return !!this.clicker?.(x, y); }
  over(x: number, y: number): 'tap' | null { return this.hover?.(x, y) ? 'tap' : null; }
  knobs(k: Record<string, number>) { this.knobbed?.(k); }
  /** The player's feedback: passed (the step's own words), or a nudge to try again. */
  feedback(text: string | null, retry: boolean) {
    if (text === null) { if (this.status) this.status.hidden = true; return; }
    if (retry) { this.note(text, true); return; }
    this.passed = true;
    this.showPassed(text, true);
  }
  afterPass() { const f = this.afterPassed; this.afterPassed = null; f?.(); }
  setFacts(f: Record<string, string>) { this.facts = { ...f }; this.slip(); }
  private slip() { const el = this.c.view.querySelector('.ed-prop .seat'), p = this.c.lesson.editorial?.pass; if (el) el.textContent = `${p?.flight ?? ''} · ${this.facts.seat ?? (p?.seatWas ?? '').split(' ')[0]}`; }
  leave() {
    if (this.facts.seatFresh) this.c.on.facts({ seatFresh: '' });
    this.dispose();
    for (const el of this.cards) { el.classList.remove('ed-in'); el.style.animationDelay = ''; el.classList.add('ed-out'); setTimeout(() => el.remove(), 160); }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.timers.forEach(t => clearTimeout(t)); this.timers = [];
    cancelAnimationFrame(this.raf);
    this.cleanup.forEach(f => f());
    this.c.voice?.stop(); playingRec?.pause();
    this.c.pass.cta(null);
    try { window.speechSynthesis?.cancel(); } catch { /* none */ }
  }

  // ---- shared pieces ----
  private later(ms: number, f: () => void) { this.timers.push(setTimeout(() => { if (!this.disposed) f(); }, ms)); }
  private wait(ms: number) { return new Promise<void>(r => this.later(ms, r)); }
  private add<T extends HTMLElement>(el: T, box: Box): T {
    for (const [k, v] of Object.entries(box)) if (v !== undefined) el.style.setProperty(k, `${v}px`);
    this.cards.push(el);
    return el;
  }
  private card(cls: string, say: string, box: Box = CARD) { return this.add(h('div', { class: `ed-card ${cls}`, 'data-say': say }), box); }
  private amyIndex(name: string) { const i = (this.c.lesson.editorial?.states ?? ['welcome', 'wave', 'listen', 'check', 'skeptic', 'nod', 'explain']).indexOf(name); return Math.max(0, i); }
  /** The agent's state on the stage. */
  private pose(name: string) { if (!this.disposed) this.c.on.set('amy', this.amyIndex(name)); }
  /** A channel of the stage eased from one value to another. */
  private tween(ch: string, from: number, to: number, ms: number, each?: (k: number) => void): Promise<void> {
    if (this.c.reduced()) { this.c.on.set(ch, to); return Promise.resolve(); }
    return new Promise(res => {
      const t0 = performance.now(), tick = (now: number) => {
        if (this.disposed) { res(); return; }
        const k = Math.min(1, (now - t0) / ms); this.c.on.set(ch, from + (to - from) * k); each?.(k);
        if (k < 1) requestAnimationFrame(tick); else res();
      };
      requestAnimationFrame(tick);
    });
  }
  /** A point of the stage on the card (px), by its anchor. */
  private at(a: Anchor, name: string) { return a('stage', name); }

  /** The agent's bubble: her line lit as she says it, who speaks, a button to hear it again; its tail follows her. */
  private bubble() {
    const who = this.c.lesson.editorial?.agent ?? 'Amy · Check-in agent', [left, top, width] = this.ed.bubble ?? [664, 128, 398];
    const root = this.add(h('div', { class: 'ed-bubble', 'data-say': 'Amy\'s bubble' }), { left, top, width });
    const line = h('p', { class: 'ed-line', 'aria-live': 'polite' });
    const rep = h('button', { class: 'ed-rep', type: 'button', 'aria-label': 'Hear it again', title: 'Hear it again' }, ICON.speaker);
    const label = h('p', { class: 'ed-who' }, `<span>${esc(width < 330 ? who.split(' · ')[0] : who)}</span>`); label.append(rep);
    root.hidden = true;
    root.append(line, label, h('i', { class: 'tail', 'aria-hidden': 'true' }));
    this.amy = { root, line, rep, last: null };
    rep.onclick = () => { if (this.amy?.last) void this.sayLine(this.amy.last); };
    // the tail points at her: under the bubble when she is below it, on its side when she is beside it
    this.onPhoto.push(a => {
      const p = this.at(a, 'amyFace');
      if (!p) return;
      const w = root.offsetWidth, hgt = root.offsetHeight, side = p[0] > left + w + 10 && p[1] < top + hgt + 30;
      root.classList.toggle('side', side);
      if (side) { root.style.setProperty('--tailY', `${clamp(p[1] - top, 24, hgt - 24)}px`); root.style.setProperty('--tip', `${clamp(50 + (p[1] - top - hgt / 2) / 3, 15, 85)}%`); }
      else { const x = clamp(p[0] - left, 44, w - 44); root.style.setProperty('--tail', `${x}px`); root.style.setProperty('--tip', `${clamp(50 + (p[0] - left - x), 0, 100)}%`); }
    });
    return this.amy;
  }
  /** A line of the agent's in her bubble, said, its words lit; resolves when it is over (at once when the step has gone). */
  private sayLine(l: EdLine, after: string | null = 'listen'): Promise<void> {
    const a = this.amy, v = this.c.voice, text = this.c.lesson.audio?.[l.audio]?.text ?? '';
    if (!a || !text) return Promise.resolve();
    a.last = l;
    a.root.hidden = false;
    a.line.classList.add('swap');
    this.pose(l.amy ?? 'welcome');
    return new Promise(res => {
      this.later(a.line.textContent ? 130 : 0, () => {
        const spans = wordsOf(text, a.line), times = v?.wordTimes(l.audio) ?? [];
        decorate(spans, l.mark, 'mark'); decorate(spans, l.hl, 'hl'); decorate(spans, l.warn, 'warn');
        const glosses = this.glosses(spans, l);
        a.line.classList.remove('swap');
        const end = () => { a.line.classList.remove('playing'); glosses.forEach(g => g.classList.add('open')); if (after) this.pose(after); res(); };
        if (!v) { end(); return; }
        a.line.classList.add('playing');
        v.play(l.audio, { rate: this.rate, tick: t => light(spans, times, t), end });
      });
    });
  }
  /** The bubble with a line already said (a step opened again). */
  private restLine(l: EdLine | undefined) {
    const a = this.amy, text = l ? this.c.lesson.audio?.[l.audio]?.text ?? '' : '';
    if (!a || !l || !text) return;
    a.last = l; a.root.hidden = false;
    const spans = wordsOf(text, a.line);
    decorate(spans, l.mark, 'mark'); decorate(spans, l.hl, 'hl'); decorate(spans, l.warn, 'warn');
    this.glosses(spans, l).forEach(g => g.classList.add('open'));
  }
  /** A line's glossed words: each lit, its note on the bubble's top edge over them (shown once the line is said; a press shows or hides it). */
  private glosses(spans: HTMLSpanElement[], l: EdLine): HTMLElement[] {
    const root = this.amy!.root;
    root.querySelectorAll('.ed-gloss').forEach(x => x.remove());
    return (l.gloss ?? []).flatMap(g => {
      const el = decorate(spans, [g.words], 'gloss')[0];
      if (!el) return [];
      const note = h('div', { class: 'ed-gloss', role: 'note' }, esc(g.text)); root.append(note);
      el.tabIndex = 0; el.onclick = () => note.classList.toggle('open');
      requestAnimationFrame(() => { const x = el.offsetLeft + el.offsetWidth / 2, w = note.offsetWidth, left = clamp(x - w / 2, 10, root.offsetWidth - w - 10); note.style.left = `${left}px`; note.style.setProperty('--nib', `${clamp(x - left, 20, w - 20)}px`); });
      return [note];
    });
  }
  /** Words of the agent's own in her bubble (a live reply, a filler while she thinks), said by the browser's voice. */
  private liveLine(text: string, filler = false) {
    const a = this.amy;
    if (!a) return;
    a.last = null; a.root.hidden = false;
    a.line.classList.remove('playing');
    if (filler) { a.line.innerHTML = `${esc(text)}<span class="ed-dots"><i></i><i></i><i></i></span>`; this.pose('check'); return; }
    a.line.innerHTML = liveMarks(text);
    a.rep.onclick = () => this.speakLive(text);
    this.pose('welcome');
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
      u.lang = 'en-GB';
      synth.speak(u);
    } catch { /* no voice here */ }
  }
  /** A model line said: its words lit in an element's tiles or spans. */
  private model(id: string, spans?: HTMLElement[], cls = 'lit', opts: { from?: number; to?: number; tick?: (t: number) => void } = {}): Promise<void> {
    const v = this.c.voice;
    if (!v || !this.c.lesson.audio?.[id]) return Promise.resolve();
    const times = v.wordTimes(id);
    return new Promise(res => v.play(id, { from: opts.from, to: opts.to, tick: t => { opts.tick?.(t); spans?.forEach((s, i) => { const w = times[i]; s.classList.toggle(cls, !!w && t >= w[0] - .03 && t < w[1] + .12); }); }, end: () => { spans?.forEach(s => s.classList.remove(cls)); res(); } }));
  }

  /** A status line in the step's card (a nudge: terracotta; done: sage). */
  private note(text: string, warn: boolean) {
    if (!this.status) return;
    this.status.hidden = !text;
    this.status.className = `ed-status${warn ? ' warn' : ''}`;
    this.status.innerHTML = `${warn ? ICON.warn : ICON.check}<span>${rich(text)}</span>`;
  }
  private statusIn(card: HTMLElement) { this.status = h('p', { class: 'ed-status', role: 'status', hidden: true }); card.append(this.status); return this.status; }

  // ---- the way on: the pass's button, and "Done" at the bottom right where that button is the step's own ----
  private wayOn() {
    const cta = this.ed.cta, kind = cta?.kind ?? 'next';
    if (kind !== 'next' || !cta) {
      const last = !!this.step.end;
      const b = this.doneBtn = this.add(h('button', { class: 'ed-done ed-go ed-act', type: 'button', hidden: !(this.passed || !this.step.goal) }, `<span>${last ? this.step.cta?.label ?? 'Done' : 'Continue'}</span>${ICON.next}`), {});
      b.onclick = () => { if (!last) { this.c.on.next(); return; } if (this.step.cta) this.c.on.cta(this.step.cta.id); this.finish(); };
    }
  }
  /** The last step's way on, pressed: the lesson is over, said so over the picture, with the way back in. */
  private finish() {
    const e = this.c.lesson.editorial?.end;
    if (!e || this.disposed) return;
    const steps = this.c.lesson.steps.filter(s => !s.hidden).length, goals = this.c.lesson.editorial?.pass?.goals ?? [], done = goals.filter(g => this.facts[g.fact]).length, n = this.state.spoken ?? 0;
    const s = h('div', { class: 'ed-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': e.title });
    s.innerHTML = `<div class="paper end"><span class="ed-stamp new">${esc(e.title)}</span>${e.text ? `<p>${rich(e.text)}</p>` : ''}
      <div class="tally"><div><b>${steps}</b><small>steps</small></div><div><b>${done} of ${goals.length}</b><small>goals</small></div>${n ? `<div><b>${n}</b><small>${n === 1 ? 'line said aloud' : 'lines said aloud'}</small></div>` : ''}</div><div class="row"></div></div>`;
    const row = s.querySelector('.row')!, close = () => { s.remove(); if (this.doneBtn) { this.doneBtn.hidden = false; this.doneBtn.focus(); } };
    const again = h('button', { class: 'go', type: 'button' }, `${ICON.again}<span>${esc(e.again ?? 'Start again')}</span>`), back = h('button', { type: 'button' }, `<span>${esc(e.back ?? 'Back to the recap')}</span>`);
    again.onclick = () => { s.remove(); this.c.on.reset(); };
    back.onclick = close; s.onclick = ev => { if (ev.target === s) close(); };
    s.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
    row.append(again, back);
    if (this.doneBtn) this.doneBtn.hidden = true;
    this.c.view.append(s); this.cleanup.push(() => s.remove());
    this.c.on.sfx('stamp'); this.later(260, () => this.c.on.chime());
    again.focus({ preventScroll: true });
  }
  /** The pass's button as things stand: the step's own work first (speak, act), then (or for a plain step) the way on. */
  private paintCta(ready: boolean) {
    const cta = this.ed.cta;
    this.c.pass.say('');
    if (!cta) { this.c.pass.cta(null); return; }
    const kind = cta.kind ?? 'next', open = this.passed || !this.step.goal;
    // a step that asks for a request first has it on the button until it is said
    if (kind === 'next' && !open && this.ctaLabel === OFF) { this.offCta(); return; }
    if (kind === 'next' && !open && this.ctaLabel) { this.fineShown = true; this.c.pass.say(this.checkedBy); this.c.pass.button.classList.remove('ed-go'); this.c.pass.cta({ label: this.ctaLabel, icon: 'mic', enabled: this.ctaOn && !!this.ctaAct, todo: true, act: () => this.ctaAct?.() }, ready); return; }
    this.fineShown = false;
    if (kind === 'next') { if (this.ed.fine) this.c.pass.say(this.ed.fine, true); this.c.pass.cta({ label: cta.label, icon: 'next', enabled: open, todo: true, act: () => this.c.on.next() }, ready); this.c.pass.button.classList.toggle('ed-go', true); return; }
    this.c.pass.button.classList.remove('ed-go');
    const label = this.ctaLabel ?? cta.label, speak = kind === 'speak' && !this.ctaLabel;
    if (this.ctaLabel === OFF) { this.offCta(); return; }
    this.fineShown = kind === 'speak' && (speak || !!this.ctaLabel?.startsWith('Say'));
    this.c.pass.say(this.fineShown ? this.checkedBy : '');
    this.c.pass.cta({ label, icon: speak || this.ctaLabel?.startsWith('Say') ? 'mic' : /download/i.test(label) ? 'down' : 'next', todo: !open, enabled: this.ctaOn && !!this.ctaAct, act: () => this.ctaAct?.() }, ready);
  }
  /** Speaking off, on the button, with the way to ask why. */
  private offCta() { this.fineShown = false; this.c.pass.button.classList.remove('ed-go'); this.c.pass.cta({ label: OFF, icon: 'micOff', enabled: false, act: () => {} }); const s = speechNow(); this.c.pass.say('Why?', false, s ? () => popSpeech(this.c.view, s, this.policy, true) : null); }
  private setCta(act: (() => void) | null, on = true, label: string | null = null, ready = false) { this.ctaAct = act; this.ctaOn = on; this.ctaLabel = label; this.paintCta(ready); }
  private showPassed(text: string, now: boolean) {
    if (text) this.note(text, false);
    if (this.doneBtn) { this.doneBtn.hidden = false; if (now) { this.doneBtn.classList.remove('ready'); void this.doneBtn.offsetWidth; this.doneBtn.classList.add('ready'); } }
    this.paintCta(now);
  }

  // ---- a phrase to say: the curve of the voice, the words with their stress, the learner's voice beside the model ----
  private phrase(card: HTMLElement, p: EdPhrase, small = false) {
    const text = this.c.lesson.audio?.[p.audio]?.text ?? '', v = this.c.voice, times = v?.wordTimes(p.audio) ?? [], len = this.c.lesson.audio?.[p.audio]?.seconds ?? 1;
    // the curve: through its heights, smoothly
    const pts = (p.curve?.length ? p.curve : [.5, .3, .6, .4, .5]).map((y, i, a) => [i / (a.length - 1) * 740, 44 - y * 38] as [number, number]);
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`; }
    const svg = h('div', {}, `<svg class="ed-curve" viewBox="0 0 740 50" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/><circle r="8" cx="0" cy="25"/></svg>`).firstElementChild as SVGSVGElement;
    const path = svg.querySelector('path')!, dot = svg.querySelector('circle')!, total = path.getTotalLength?.() ?? 740;
    const line = h('p', { class: `ed-say${small ? ' small' : ''}` }), spans = wordsOf(text, line, 'pw');
    for (const s of p.stress ?? []) { const el = spans.find(x => norm(x.textContent ?? '') === norm(s.word)); if (el) { el.classList.add('st'); if (s.tone) el.classList.add(s.tone); el.dataset.stress = s.mark; } }
    const mine = h('button', { class: 'ed-vpill', type: 'button', disabled: !(p.rec && RECORDINGS.has(p.rec)), title: 'Your recording, kept on this device only' }, `${ICON.voice}<span>Your voice</span>`);
    const amy = h('button', { class: 'ed-vpill', type: 'button' }, `${ICON.speaker}<span>Amy</span>`), amyLab = amy.querySelector('span')!;
    mine.hidden = this.off; this.onOff.push(() => { mine.hidden = this.off; });
    const pills = h('div', { class: 'ed-voices' }); pills.append(mine, amy);
    card.classList.add('phrase');
    card.append(svg, line, pills);
    // as large as fits the card in one line
    requestAnimationFrame(() => { const room = card.clientWidth - 60, have = line.scrollWidth; if (have > room && room > 0) line.style.fontSize = `${Math.floor(50 * room / have * 10) / 10}px`; });
    const along = (t: number) => { const pt = path.getPointAtLength?.(clamp(t / len, 0, 1) * total); if (pt) { dot.setAttribute('cx', String(pt.x)); dot.setAttribute('cy', String(pt.y)); } };
    const play = (from?: number, to?: number) => { svg.classList.add('playing'); amy.classList.add('playing'); return this.model(p.audio, spans, 'lit', { from, to, tick: along }).then(() => { svg.classList.remove('playing'); amy.classList.remove('playing'); }); };
    // a word tapped is heard alone, and the pill says which word it will say again
    let word = -1;
    spans.forEach((s, i) => { s.onclick = () => { word = i; amyLab.textContent = `“${(s.textContent ?? '').replace(/[.,!?]+$/, '')}”`; const w = times[i]; void play(w ? Math.max(0, w[0] - .06) : undefined, w ? w[1] + .1 : undefined); }; });
    amy.onclick = () => { if (word >= 0) { word = -1; amyLab.textContent = 'Amy'; } void play(); };
    mine.onclick = () => { if (!p.rec) return; this.c.voice?.stop(); mine.classList.add('playing'); if (!playRecording(p.rec, () => mine.classList.remove('playing'))) mine.classList.remove('playing'); };
    return { line, spans, play, mine, text };
  }
  private get policy(): SpeechPolicy { return this.c.lesson.editorial?.speech ?? 'device'; }
  /** How the learner's speech is checked here, in a few words (under the button they press to speak). */
  private get checkedBy() {
    const s = speechNow();
    return s?.state === 'ready' && s.engine ? { device: 'Checked on this device', system: 'Checked by Apple’s speech recognition', service: 'Checked by your browser’s speech service' }[s.engine.kind] : '';
  }
  /** Speaking is off here (no recogniser in this browser, no microphone): the lesson goes on without it. */
  private get off() { return speechNow()?.state === 'off'; }
  /** The learner's turn to speak, shown as things stand; told again when they change. */
  private turn: (() => void) | null = null;
  private speechChanged() {
    if (this.disposed) return;
    if (this.off) popSpeech(this.c.view, speechNow()!, this.policy, false);
    this.onOff.forEach(f => f());
    if (this.fineShown && !this.turn) this.c.pass.say(this.checkedBy);
    this.turn?.();
  }
  private onOff: (() => void)[] = [];
  /**
   * The pass's button on the learner's turn to speak: pressed to speak (`go`); off, or waiting for the recogniser, it
   * says so and (`on`) the story goes on without it, at once or when the learner says so.
   */
  private speakTurn(go: () => unknown, label: string | null, on: () => unknown) {
    const on1 = () => { this.turn = null; void on(); };
    this.turn = () => {
      const s = speechNow();
      if (s?.state === 'off') { this.setCta(null, false, OFF); on1(); }
      else if (s?.state === 'fetching') { this.setCta(null, false, 'One moment…'); this.c.pass.say('Getting speech recognition · Skip speaking', false, on1); }
      else this.setCta(() => { this.turn = null; void go(); }, true, label, true);
    };
    this.turn();
  }
  private fineShown = false;
  private tries = 0;
  /**
   * What a saying came to: the words missed named; a line hardly heard said again. The third time the lesson goes on,
   * whatever was heard (a recogniser mishears accents, rooms and microphones).
   */
  private judge(r: Heard, units: string[], need = .6): { ok: boolean; note: string; warn: boolean } {
    const c = r.check;
    if (!c) return { ok: true, note: '', warn: false };
    if (c.share >= need) {
      this.tries = 0;
      const missed = units.filter((_, k) => !c.hits[k]).map(w => w.replace(/[.,!?]+$/, ''));
      return missed.length ? { ok: true, note: `Heard ${c.heard} of ${c.of} words. Listen again to ${missed.slice(0, 3).map(w => `**${w}**`).join(', ')}.`, warn: true } : { ok: true, note: 'Every word heard.', warn: false };
    }
    if (++this.tries >= 3) { this.tries = 0; return { ok: true, note: 'Let’s go on. You can say it again any time.', warn: true }; }
    return { ok: false, note: c.text ? `I heard “${sentence(c.text)}” Say it again.` : 'I didn’t hear you. Say it again, a little louder.', warn: true };
  }
  /** The learner says a phrase: the pass's button listens, its words light as they are heard, the recording is kept. */
  private async listen(ph: { spans: HTMLElement[]; mine: HTMLButtonElement; text: string }, rec: string | undefined, seconds: number): Promise<{ r: Heard; ok: boolean; note: string; warn: boolean }> {
    this.c.voice?.stop();
    this.pose('listen');
    const bars = this.c.pass.listening(), n = ph.spans.length, units = ph.spans.map(s => s.textContent ?? '');
    if (this.status) this.status.hidden = true;
    ph.spans.forEach(s => s.classList.remove('heard', 'missed'));
    let voiced = 0, real = false;
    const r = await hear({
      seconds, rec, units, policy: this.policy, alive: () => !this.disposed,
      words: c => { real = true; ph.spans.forEach((s, i) => s.classList.toggle('heard', c.hits[i])); },
      level: (v, t) => {
        bars.forEach((b, i) => { b.style.height = `${(4 + 20 * v * (.45 + .55 * Math.abs(Math.sin(i * 1.3 + t * 11)))).toFixed(1)}px`; });
        // (a recording of the lesson pretends: the words light as a voice would go on)
        if (real || speechNow()?.state !== 'demo') return;
        if (v > .16) voiced += 1 / 60;
        const k = Math.floor(Math.max(voiced / (seconds * .62), (t - seconds * .35) / (seconds * .6)) * n);
        ph.spans.forEach((s, i) => s.classList.toggle('heard', i < k));
      },
    });
    const j = this.judge(r, units);
    if (this.disposed || r.off) return { r, ...j };
    ph.spans.forEach((s, i) => { s.classList.toggle('heard', r.check ? r.check.hits[i] : true); s.classList.toggle('missed', !!r.check && !r.check.hits[i]); });
    if (r.recorded) ph.mine.disabled = false;
    if (rec && r.check) this.c.on.facts({ [`heard-${rec}`]: `${r.check.heard}/${r.check.of}` });
    this.c.on.said();
    return { r, ...j };
  }
  /** A small microphone in a card: pressed, it listens. */
  private mic(label: string, small = false) {
    const btn = h('button', { class: `ed-mic${small ? ' small' : ''}`, type: 'button', 'aria-label': label, title: label }, ICON.mic);
    return btn;
  }
  private async micListen(btn: HTMLButtonElement, seconds: number, units: string[], rec?: string, words?: (c: Compared) => void): Promise<{ r: Heard; ok: boolean; note: string; warn: boolean }> {
    btn.classList.remove('cue', 'ok'); btn.classList.add('on'); btn.disabled = true;
    this.c.voice?.stop(); this.pose('listen');
    const r = await hear({ seconds, rec, units, policy: this.policy, alive: () => !this.disposed, words });
    const j = this.judge(r, units);
    if (this.disposed) return { r, ...j };
    btn.classList.remove('on');
    if (r.off) return { r, ...j };
    if (j.ok) { btn.classList.add('ok'); btn.innerHTML = ICON.check; } else { btn.disabled = false; btn.classList.add('cue'); }
    this.c.on.said();
    return { r, ...j };
  }
  /** Things of the picture that say their word when tapped (their pins shown for a moment). */
  private props() {
    const props = this.ed.props ?? [];
    if (!props.length) return;
    let timer = 0;
    const near = nearProps(this.c.view);
    near.onclick = ev => { const id = (ev.target as HTMLElement).closest<HTMLElement>('[data-prop]')?.dataset.prop, p = props.find(q => q.pin === id); if (p) void this.model(p.word); };
    this.cleanup.push(() => { near.onclick = null; });
    this.clicker = (x, y) => {
      const hit = props.find(p => this.c.lesson.pins?.[p.pin] && this.c.on.hits(p.pin, x, y));
      if (!hit) return false;
      this.c.pins([hit.pin], true);
      clearTimeout(timer); timer = setTimeout(() => { if (!this.disposed) this.c.pins([]); }, 2200); this.timers.push(timer);
      void this.model(hit.word);
      return true;
    };
    this.hover = (x, y) => props.some(p => this.c.lesson.pins?.[p.pin] && this.c.on.hits(p.pin, x, y));
    this.c.pins([]);
  }

  // ---- 01 the queue: next in line; the agent waves the learner forward ----
  private queue() {
    const say = this.ed.say?.[0];
    if (this.passed || !say) this.restLine(say);
    this.starts.push(() => { if (say) void this.sayLine(say, 'wave'); });
  }

  // ---- 02 a phrase said to the agent: her question, the learner's answer with its stress and its curve ----
  private speak() {
    const e = this.ed, p = e.phrase!, card = this.card('ed-task', 'the phrase card');
    const ph = this.phrase(card, p);
    this.statusIn(card);
    this.props();
    const len = this.c.lesson.audio?.[p.audio]?.seconds ?? 2.5;
    const go = async () => {
      const said = await this.listen(ph, p.rec, len * 1.25 + .9);
      if (this.disposed) return;
      if (said.r.off) { if (this.passed) this.setCta(null, false, OFF); else this.speakTurn(go, 'Say it again', on); return; }
      this.note(said.note, said.warn);
      if (!said.ok) { this.pose('explain'); this.speakTurn(go, 'Say it again', on); return; }
      if (this.passed) { this.pose('nod'); this.setCta(go, true, 'Say it again'); return; }
      this.setCta(null, false, 'Got it');
      await on();
    };
    // the line said (or let go by, where speaking is off): her answer, and the way on
    const on = async () => {
      this.c.on.facts({ [e.said ?? `said-${p.rec ?? 'it'}`]: ph.text });
      this.pose('nod');
      if (e.reply) await this.sayLine(e.reply, 'welcome');
      if (this.disposed) return;
      this.c.on.facts(e.sets ?? {});
      this.c.on.flowDone();
      if (this.off) this.setCta(null, false, OFF); else this.setCta(go, true, 'Say it again');
    };
    this.onOff.push(() => { if (this.off && this.ctaLabel === 'Say it again' && !this.turn) this.setCta(null, false, OFF); });
    if (this.passed) { this.restLine(e.reply ?? e.say?.[0]); ph.spans.forEach(s => s.classList.add('heard')); if (this.off) { this.ctaLabel = OFF; this.ctaAct = null; } else { this.ctaAct = go; this.ctaLabel = 'Say it again'; } return; }
    this.setCta(go, false);
    this.starts.push(() => { void this.sayLine(e.say?.[0] ?? { audio: '' }).then(() => this.wait(250)).then(() => ph.play()).then(() => { if (!this.disposed && !this.passed) this.speakTurn(go, null, on); }); });
  }

  // ---- 03 an announcement and the board: sounds to compare, the flight's row to find, its gate to catch ----
  private waveform(card: HTMLElement, id: string) {
    const v = this.c.voice, len = this.c.lesson.audio?.[id]?.seconds ?? 1;
    const wave = h('div', { class: 'ed-wavebar', role: 'slider', 'aria-label': 'The announcement: press or drag to hear from there', 'aria-valuemin': '0', 'aria-valuemax': String(Math.round(len)), tabindex: '0' }, ICON.speaker.replace('<svg', '<svg class="spk"'));
    const bars = (v?.peaks(id, 72) ?? []).map(p => { const b = h('i'); b.style.height = `${Math.round(5 + p * 39)}px`; wave.append(b); return b; });
    let onTick: ((t: number) => void) | null = null, onEnd: (() => void) | null = null;
    const play = (from = 0) => {
      if (!v) return;
      v.play(id, { rate: this.rate, from, tick: t => { const k = Math.round(t / len * bars.length); bars.forEach((b, i) => b.classList.toggle('p', i < k)); onTick?.(t); }, end: () => { bars.forEach(b => b.classList.add('p')); onEnd?.(); } });
    };
    // pressed or dragged: heard from there
    const seek = (ev: PointerEvent) => { const first = bars[0]?.getBoundingClientRect(), last = bars.at(-1)?.getBoundingClientRect(); if (!first || !last) return; play(clamp((ev.clientX - first.left) / Math.max(1, last.right - first.left), 0, .98) * len); };
    wave.onpointerdown = ev => { wave.setPointerCapture(ev.pointerId); seek(ev); };
    wave.onpointermove = ev => { if (wave.hasPointerCapture(ev.pointerId)) seek(ev); };
    wave.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); play(); } };
    return { wave, play, on: (tick: ((t: number) => void) | null, end: (() => void) | null) => { onTick = tick; onEnd = end; }, len };
  }
  private paHead(card: HTMLElement, title: string, w: { play(from?: number): void }) {
    const listen = h('button', { class: 'ed-ctl', type: 'button' }, `${ICON.play}<span>Listen</span>`), slow = h('button', { class: 'ed-ctl', type: 'button', 'aria-pressed': 'false' }, 'Slow');
    const head = h('div', { class: 'ed-pahead' }); head.append(h('p', { class: 'ed-h' }, `<span>${esc(title)}</span>`), slow, listen);
    listen.onclick = () => w.play();
    slow.onclick = () => { this.rate = this.rate < 1 ? 1 : .8; slow.setAttribute('aria-pressed', String(this.rate < 1)); w.play(); };
    card.append(head);
  }
  private board() {
    const e = this.ed, id = e.audio ?? '', card = this.card('ed-pa', 'the announcement card');
    card.style.padding = '16px 30px 20px';
    const w = this.waveform(card, id);
    this.paHead(card, e.label ?? 'Announcement', w);
    card.append(w.wave);
    // sounds to compare: each side said when pressed; a pair for each question (the flight, then the gate), both at the end
    let pairBox: HTMLElement | null = null;
    const pair = (k: number | null) => [...pairBox?.children ?? []].forEach((r, i) => { (r as HTMLElement).hidden = k !== null && i !== k; });
    if (e.pairs?.length) {
      card.append(h('p', { class: 'ed-label', style: 'margin-top: 6px' }, '<span>Hear the difference</span>'));
      const box = pairBox = h('div', { class: 'ed-pairs' });
      for (const p of e.pairs) {
        const row = h('div', { class: 'ed-pair' });
        const side = (s: { label: string; say: string; audio: string }) => { const b = h('button', { class: 'ed-pairbtn', type: 'button' }, `${ICON.play}<span>${esc(s.label)}</span><small>${esc(s.say)}</small>`); b.onclick = () => { box.querySelectorAll('.playing').forEach(x => x.classList.remove('playing')); b.classList.add('playing'); void this.model(s.audio).then(() => b.classList.remove('playing')); }; return b; };
        row.append(side(p.a), side(p.b)); box.append(row);
      }
      card.append(box);
    }
    const task = h('div', { class: 'ed-q' }); card.append(task);
    const status = this.statusIn(card);
    const row = e.row, q = e.questions?.[0];
    const finish = (now: boolean) => {
      task.hidden = true; pair(null); pairBox?.querySelectorAll('.playing').forEach(x => x.classList.remove('playing'));
      this.c.on.set('lit', 1);
      if (now) { this.c.on.sfx('flap'); void this.tween('boardStep', 0, 1, 1100).then(() => { if (!this.disposed) this.c.on.flowDone(); }); } else this.c.on.set('boardStep', 1);
    };
    const gate = () => {
      if (!q) { finish(true); return; }
      pair(1);
      task.replaceChildren(h('p', {}, esc(q.q)));
      const opts = h('div', { class: 'opts', role: 'group', 'aria-label': q.q }), why = h('p', { class: 'ed-why', hidden: true });
      q.chips.forEach((ch, ci) => {
        const b = h('button', { class: 'ed-opt ed-act', type: 'button' }, `<span>${esc(ch)}</span>`);
        b.onclick = () => {
          if (ci === q.answer) { b.classList.add('right'); opts.querySelectorAll('button').forEach(x => { (x as HTMLButtonElement).disabled = true; }); why.hidden = true; status.hidden = true; if (q.explain) this.note(q.explain, false); this.later(500, () => finish(true)); }
          else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); why.hidden = false; why.className = 'ed-why warn'; why.innerHTML = `${ICON.warn}<span>${rich(q.wrong ?? 'Not quite. Listen again.')}</span>`; }
        };
        opts.append(b);
      });
      task.append(opts, why);
    };
    if (this.passed) { finish(false); return; }
    pair(0);
    if (row) {
      task.append(h('p', {}, rich(row.q).replace(/<strong>/g, '<strong class="ed-do">')));
      let found = false;
      // the rows are buttons, drawn round in the colour of what to do, with what to do hung under the board
      const rows = this.add(h('div', { class: 'ed-rows', role: 'group', 'aria-label': row.q.replace(/\*\*/g, '') }), {}), flights = row.rows ?? [row.answer, ...Object.keys(row.wrong ?? {})];
      const choose = (hit: string) => {
        if (found) return;
        const b = btns.get(hit);
        if (hit === row.answer) { found = true; rows.remove(); this.c.on.set('lit', 1); this.c.on.chime(); status.hidden = true; if (row.explain) this.note(row.explain, false); this.later(700, gate); return; }
        if (b) { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); this.later(900, () => b.classList.remove('wrong')); }
        this.note(row.wrong?.[hit] ?? `That row is ${hit}. Listen again for the flight number.`, true);
      };
      const btns = new Map(flights.map((f, i) => { const b = h('button', { class: 'ed-rowbtn', type: 'button', 'aria-label': `Flight ${f}`, style: `--i: ${i}` }); b.onclick = () => choose(f); rows.append(b); return [f, b] as const; }));
      const tap = h('div', { class: 'ed-tap', 'aria-hidden': 'true' }, esc(row.tap ?? 'Tap the flight you heard')); rows.append(tap);
      this.onPhoto.push(a => {
        const ys = flights.map(f => this.at(a, `row-${f}`)?.[1]).filter((y): y is number => y !== undefined).sort((p, q) => p - q), rh = ys.length > 1 ? (ys[ys.length - 1] - ys[0]) / (ys.length - 1) : 30;
        for (const [f, b] of btns) { const l = this.at(a, `rowL-${f}`), r = this.at(a, `rowR-${f}`); if (l && r) Object.assign(b.style, { left: `${l[0].toFixed(1)}px`, top: `${(l[1] - rh / 2 + 1).toFixed(1)}px`, width: `${(r[0] - l[0]).toFixed(1)}px`, height: `${(rh - 2).toFixed(1)}px` }); }
        const bd = this.at(a, 'board');
        if (bd && ys.length) Object.assign(tap.style, { left: `${bd[0].toFixed(1)}px`, top: `${(ys[ys.length - 1] + rh * 1.62).toFixed(1)}px` });
      });
      this.clicker = (x, y) => {
        if (found) return false;
        const names = this.c.on.pickAt(x, y) ?? [], hit = names.find(n => n.startsWith('row-'))?.slice(4);
        if (!hit) return false;
        choose(hit);
        return true;
      };
      this.hover = (x, y) => !found && !!(this.c.on.pickAt(x, y) ?? []).some(n => n.startsWith('row-'));
    } else gate();
    this.starts.push(() => w.play());
  }

  // ---- 04 polite requests: the blunt way struck out (and tried on the agent), the polite one built from tiles, said ----
  private build() {
    const e = this.ed, all = e.sentences ?? [];
    const card = this.card('ed-task', 'the build card');
    const meter = h('div', { class: 'ed-meter', 'aria-hidden': 'true' }, `<span>Direct</span><span class="rail"><i></i></span><span class="box">${ICON.check}</span><span>Polite</span>`);
    const label = h('p', { class: 'ed-label' }), body = h('div');
    card.append(meter, label, body);
    label.style.marginTop = '14px';
    const status = this.statusIn(card);
    const setMeter = (k: number) => { meter.style.setProperty('--at', `${Math.round(k * 100)}%`); (meter.querySelector('.rail i') as HTMLElement).style.left = `${Math.round(k * 100)}%`; meter.classList.toggle('polite', k >= 1); };
    let at = 0;
    const show = () => {
      status.hidden = true;
      if (this.passed || at >= all.length) {
        setMeter(1);
        label.innerHTML = `<span>${esc(e.title ?? 'Make it polite')}</span><span class="count">${all.length} of ${all.length} said</span>`;
        body.innerHTML = `<div class="ed-recaps" style="font-size: 22px">${all.map(b => `<p class="ed-note" style="margin-top: 4px; font-size: 27px; line-height: 34px; color: var(--ink)">“${esc(nb(b.tiles.join(' ')))}”</p>`).join('')}</div>${e.softer ? `<p class="ed-note">${rich(e.softer)}</p>` : ''}`;
        return;
      }
      const b = all[at];
      setMeter(0);
      label.innerHTML = `<span>${esc(e.title ?? 'Make it polite')}</span><span class="count">Sentence ${at + 1} of ${all.length}</span><span class="ed-pips" style="margin-left: 4px" aria-hidden="true">${all.map((_, i) => `<i class="${i < at ? 'done' : i === at ? 'now' : ''}"></i>`).join('')}</span>`;
      body.innerHTML = `<p class="ed-blunt"><span class="tag">BLUNT</span><s>${esc(b.from)}</s></p>`;
      // the blunt way tried on her: her answer is polite, and cool
      if (e.blunt && at === 0) {
        const tryIt = h('button', { class: 'ed-ctl', type: 'button' }, `${ICON.play}<span>${esc(e.blunt.label)}</span>`);
        tryIt.onclick = async () => {
          tryIt.disabled = true;
          const again = () => { tryIt.disabled = false; };
          await this.model(e.blunt!.audio);
          if (this.disposed) return;
          await this.sayLine(e.blunt!.react, 'skeptic');
          if (this.disposed) return;
          this.note(e.blunt!.note, true); again();
          this.later(2600, () => this.pose('listen'));
        };
        body.querySelector('.ed-blunt')!.append(tryIt);
      }
      const line = h('div', { class: 'ed-build empty', 'data-empty': 'Tap the words in order' }), pool = h('div', { class: 'ed-pool' });
      // the tiles shuffled the same way each time for one sentence, so a retry finds them where they were
      const tiles = [...b.tiles.map((t, k) => ({ t, k })), ...(b.extra ?? []).map(t => ({ t, k: -1 }))];
      let seed = at * 7919 + 17;
      for (let i = tiles.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor(seed / 233280 * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
      const placed: { k: number; el: HTMLButtonElement }[] = [];
      const check = () => {
        line.classList.toggle('empty', !placed.length);
        line.classList.remove('wrong'); placed.forEach(p => p.el.classList.remove('out')); pool.classList.toggle('full', placed.length >= b.tiles.length);
        // the meter goes over as the sentence grows right
        let ok = 0; while (ok < placed.length && placed[ok].k === ok) ok++;
        setMeter(Math.min(.92, ok / b.tiles.length));
        if (placed.length !== b.tiles.length) { if (!status.classList.contains('keep')) status.hidden = true; return; }
        if (placed.every((p, i) => p.k === i)) { built(placed.map(p => p.el)); return; }
        line.classList.remove('wrong'); void line.offsetWidth; line.classList.add('wrong');
        const first = placed.findIndex((p, i) => p.k !== i);
        // the first one that is wrong is the one to press
        const bad = placed[first].el; bad.classList.add('out');
        this.note(`Take out **${bad.textContent}**: ${first === 0 ? `start with **${b.tiles[0]}**` : `after **${b.tiles[first - 1]}** comes another word`}.`, true);
      };
      for (const tile of tiles) {
        const el = h('button', { class: 'ed-tile', type: 'button' }, esc(nb(tile.t)));
        el.onclick = () => {
          if (line.classList.contains('right')) return;
          const i = placed.findIndex(p => p.el === el);
          if (i >= 0) { placed.splice(i, 1); pool.append(el); } else if (placed.length >= b.tiles.length) return; else { placed.push({ k: tile.k, el }); line.append(el); }
          el.classList.remove('out');
          check();
        };
        pool.append(el);
      }
      body.append(line, pool);
      const built = (els: HTMLButtonElement[]) => {
        line.classList.remove('wrong'); line.classList.add('right'); els.forEach(t => { t.disabled = true; });
        // the rule's words bracketed: a statement's order inside the question
        if (b.bracket) { els[b.bracket[0]]?.classList.add('br0'); els[b.bracket[1]]?.classList.add('br1'); }
        pool.remove(); setMeter(1);
        this.note(b.rule ?? b.note ?? 'Polite.', false);
        this.c.on.chime(); this.pose('nod'); this.later(1400, () => this.pose('listen'));
        // then said: one button to say it with, one to go on with, each the colour of what to do when it is its turn
        const m = this.mic('Say the sentence'), lab = h('span', {}, 'Listen first…'), next = h('button', { class: 'ed-nextbtn', type: 'button' }, `<span>${at + 1 < all.length ? 'Next sentence' : 'Finish'}</span>${ICON.next}`), row = h('div', { class: 'ed-microw' });
        m.classList.add('wide'); m.append(lab); row.append(m, next);
        body.append(row);
        m.disabled = true;
        next.onclick = () => { this.tries = 0; at++; show(); if (at >= all.length) this.c.on.flowDone(); };
        const units = b.tiles, mark = (c: Compared | undefined) => els.forEach((t, i) => { t.classList.toggle('heard', !!c?.hits[i]); t.classList.toggle('missed', !!c && !c.hits[i]); });
        m.onclick = async () => {
          m.classList.remove('ed-act'); next.classList.remove('ed-act'); lab.textContent = 'Listening…'; mark(undefined);
          const said = await this.micListen(m, Math.max(2.2, units.length * .34 + .8), units, undefined, c => els.forEach((t, i) => t.classList.toggle('heard', c.hits[i])));
          if (this.disposed) return;
          if (said.r.off) { paintSay(); return; }
          mark(said.r.check);
          if (said.note) this.note(said.note, said.warn);
          if (!said.ok) { m.classList.add('ed-act'); lab.textContent = 'Say it again'; m.append(lab); return; }
          lab.textContent = said.r.check ? `Heard ${said.r.check.heard} of ${said.r.check.of}` : 'Said'; m.append(lab);
          next.classList.add('ed-act');
          label.querySelector('.ed-pips .now')?.setAttribute('class', 'done');
        };
        // speaking off (or its recogniser still on its way): heard, and on to the next
        let heard = false;
        const paintSay = () => {
          if (m.classList.contains('ok')) return;
          const can = !this.off && speechNow()?.state !== 'fetching';
          m.hidden = !can;
          if (!heard) return;
          m.disabled = !can; m.classList.toggle('cue', can); m.classList.toggle('ed-act', can); lab.textContent = 'Say it'; m.replaceChildren(); m.innerHTML = ICON.mic; m.append(lab);
          next.classList.toggle('ed-act', !can);
        };
        paintSay(); this.onOff.push(paintSay);
        void this.model(b.audio, els).then(() => { if (this.disposed) return; heard = true; paintSay(); if (b.use) lab.title = `You’ll use it ${b.use}`; });
      };
    };
    show();
    const say = e.say?.[0];
    if (say) { if (this.passed) this.restLine(say); else this.starts.push(() => void this.sayLine(say)); }
  }

  // ---- 05 a request said: the agent names the seat, the learner asks for the window, the pass prints the new one ----
  private request() {
    const e = this.ed, p = e.phrase!, card = this.card('ed-task', 'the request card');
    const meter = h('div', { class: 'ed-meter polite', 'aria-hidden': 'true', style: '--at: 100%' }, `<span>Direct</span><span class="rail"><i style="left: 100%"></i></span><span class="box">${ICON.check}</span><span>Polite</span>`);
    card.append(meter);
    const ph = this.phrase(card, p);
    ph.line.style.marginTop = '34px';
    const type = h('button', { class: 'ed-link', type: 'button', style: 'position: absolute; right: 30px; top: 26px' }, 'Type instead');
    card.append(type);
    const status = this.statusIn(card);
    if (this.passed) { type.hidden = true; this.restLine(e.reply); ph.spans.forEach(s => s.classList.add('heard')); return; }
    const len = this.c.lesson.audio?.[p.audio]?.seconds ?? 2.4, model = ph.text;
    const granted = async (said: string, blunt: boolean) => {
      type.hidden = true;
      this.setCta(null, false, 'One moment…');
      this.c.on.facts({ [e.said ?? 'said-window']: said, ...(blunt ? { 'tip-said': said, 'tip-better': model } : {}) });
      const reply = blunt ? e.brisk ?? e.reply : e.reply;
      if (reply) await this.sayLine({ ...reply, amy: reply.amy ?? (blunt ? 'skeptic' : 'check') }, blunt ? 'welcome' : 'nod');
      if (this.disposed) return;
      this.later(1500, () => this.pose('welcome'));
      if (blunt) this.note(`It worked, but it sounded blunt. Next time: “${model}”`, true);
      // the pass's button is now hers to hand over: pressed, the new seat prints
      this.setCta(() => {
        this.setCta(null, false, 'Seat changed');
        this.c.on.facts({ ...(e.sets ?? {}), seatFresh: '1' });
        this.later(900, () => this.c.on.flowDone());
      }, true, e.cta?.then ?? null, true);
    };
    const speak = async () => {
      type.hidden = true;
      const said = await this.listen(ph, p.rec, len * 1.25 + .9), own = said.r.check?.text ?? '';
      if (this.disposed) return;
      if (said.r.off) { this.speakTurn(speak, 'Say it again', typed); return; }
      // their own words for it, where they could be heard: a window asked for another way is answered as it sounds
      if (said.r.check && said.r.check.share < .6 && /window/i.test(own)) { this.tries = 0; ph.spans.forEach(s => s.classList.remove('missed', 'heard')); if (p.rec) this.c.on.facts({ [`heard-${p.rec}`]: '' }); void granted(sentence(own), !isPolite(own)); return; }
      this.note(said.note, said.warn);
      if (!said.ok) { type.hidden = false; this.speakTurn(speak, 'Say it again', typed); return; }
      void granted(model, false);
    };
    this.setCta(speak, false, 'Say your request');
    // typed: always there, and all there is where speaking is off
    const typed = () => { if (!card.querySelector('form')) type.click(); };
    type.onclick = () => {
      type.hidden = true;
      const form = h('form', { class: 'ed-own' }), input = h('input', { type: 'text', placeholder: 'Type your request…', maxlength: '160', 'aria-label': 'Your request', autocomplete: 'off' });
      const send = h('button', { class: `ed-ctl ${this.off ? 'ed-act' : 'navy'}`, type: 'submit' }, `<span>Send</span>${ICON.next}`);
      form.append(input, send); status.before(form);
      input.addEventListener('keydown', ev => ev.stopPropagation());
      input.focus();
      form.onsubmit = ev => {
        ev.preventDefault();
        const said = input.value.trim();
        if (!said) return;
        if (!/window/i.test(said)) { this.note('Ask for the **window** seat.', true); return; }
        form.remove(); status.hidden = true;
        this.c.on.said();
        void granted(said, !isPolite(said));
      };
    };
    this.starts.push(() => { void this.sayLine(e.say?.[0] ?? { audio: '' }).then(() => this.wait(300)).then(() => ph.play()).then(() => { if (!this.disposed && !this.passed && !this.c.pass.button.classList.contains('on') && this.ctaLabel === 'Say your request' && !card.querySelector('form')) this.speakTurn(speak, null, typed); }); });
    // (the button reads "Speak…" from the step's own label once her line is said)
    void 0;
  }

  // ---- 06 the bag: over the limit; things dragged (or tapped) from the suitcase to the carry-on until it is within ----
  private repack() {
    const e = this.ed, items = e.things ?? [], lim = e.limit ?? 23;
    const total = (k: Record<string, number>) => { let v = e.weight ?? 0; for (const it of items) if ((k[it.knob] ?? 0) > 0) v -= it.kg; return Math.round(v * 10) / 10; };
    const card = this.card('ed-repack', 'the scale card', { left: 32, top: 112, width: 474 });
    card.style.padding = '12px 24px 16px';
    const weight = h('div'), vocab = h('div', { class: 'ed-vocab' }), packed = h('div', { class: 'ed-packed' });
    card.append(h('p', { class: 'ed-label' }, '<span>Scale readout</span>'), weight, h('p', { class: 'ed-label', style: 'margin-top: 8px' }, '<span>Target vocabulary</span>'), vocab);
    const hand = this.card('ed-repack', 'the carry-on card', { left: 32, bottom: 28, width: 336 });
    hand.style.padding = '14px 22px 16px';
    hand.append(h('p', { class: 'ed-label' }, '<span>Repack your bags</span>'), packed);
    this.statusIn(hand);
    const askText = e.phrase ? this.c.lesson.audio?.[e.phrase.audio]?.text ?? '' : '';
    let asked = this.passed || !askText || this.facts['said-move'] !== undefined || items.some(it => (this.state.knobs[it.knob] ?? 0) > 0);
    let knobs: Record<string, number> = { ...this.state.knobs }, unit = 0, wasOver = true, first = true;
    const chips = (e.vocab ?? []).map(vc => { const b = h('button', { class: 'ed-vchip', type: 'button' }, `<span>${esc(vc.text)}</span>${ICON.speaker}`); b.onclick = () => void this.model(vc.audio); vocab.append(b); return { vc, b }; });
    // the picture's marks: the fee's tag by the display, the unit's switch, the carry-on's outline while a thing is held, the bottle flagged
    const tags = this.add(h('div', { class: 'ed-tags', 'aria-hidden': 'true' }), {});
    tags.innerHTML = `<div class="ed-tag"><b>${esc(e.fee ?? '')}</b>Excess Fee</div>`;
    const fee = tags.firstElementChild as HTMLElement;
    const unitSw = h('div', { class: 'ed-unit', role: 'group', 'aria-label': 'Unit' });
    card.querySelector('.ed-label')!.append(unitSw);
    const ub = ['kg', 'lb'].map((u, i) => { const b = h('button', { type: 'button', 'aria-pressed': String(i === 0) }, u); b.onclick = () => { unit = i; this.c.on.set('unit', i); this.c.on.sfx('toggle'); ub.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); paint(); }; unitSw.append(b); return b; });
    const drop = this.add(h('div', { class: 'ed-drop', 'aria-hidden': 'true' }, '<span>Carry-on</span>'), {});
    const flag = this.add(h('div', { class: 'ed-flag', hidden: true }), {});
    // each thing that can go, with its own button
    const spots = this.add(h('div', { class: 'ed-rows', role: 'group', 'aria-label': 'Things to move to your carry-on' }), {});
    const spotOf = new Map(items.map((it, i) => { const b = h('button', { class: 'ed-spot', type: 'button', 'aria-label': `Move to your carry-on: ${it.label}`, title: it.label, style: `--i: ${i}` }, ICON.next); b.onclick = () => move(it); spots.append(b); return [it.knob, b] as const; }));
    const src = (id: string) => (globalThis as { __ASSETS?: Record<string, { img: HTMLImageElement }> }).__ASSETS?.[id]?.img.src ?? '';
    const paint = () => {
      const v = total(knobs), over = v - lim, max = (e.weight ?? lim) + .4, show = (kg: number) => unit ? `${(kg * 2.20462).toFixed(1)}&nbsp;lb` : `${kg.toFixed(1)}&nbsp;kg`, isOver = over > 1e-9;
      weight.innerHTML = `<div class="ed-wrow"><span><b>${show(v)}</b> / ${show(lim)}</span><span class="ed-over${isOver ? '' : ' ok'}">${isOver ? `${show(over)} over the limit` : 'Within the limit'}</span></div>`
        + `<div class="ed-wbar"><i style="width: ${Math.min(v, lim) / max * 100}%"></i><i class="over" style="left: ${lim / max * 100}%; width: ${Math.max(0, over) / max * 100}%"></i><b style="left: ${lim / max * 100}%"></b></div>`;
      for (const { vc, b } of chips) { const on = vc.when === (isOver ? 'over' : 'under'); b.classList.toggle('on', on); b.classList.toggle('over', on && isOver); if (on && !first && wasOver !== isOver) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }
      fee.classList.toggle('off', !isOver);
      wasOver = isOver; first = false;
      // what is in the carry-on, to take back; a thing flagged for later says so
      const moved = items.filter(it => (knobs[it.knob] ?? 0) > 0);
      packed.replaceChildren(...(moved.length ? [...(isOver && !this.passed ? [h('span', { style: 'flex-basis: 100%' }, rich(`Still **${show(over).replace('&nbsp;', ' ')}** over. Move something else.`))] : []), ...moved.map(it => { const b = h('button', { type: 'button', class: it.flag ? 'hot' : '', title: this.passed ? '' : 'Put it back' }, `<span>${esc(it.done ?? it.label)}${it.flag && !this.passed ? ' · take it out' : ''}</span>${this.passed ? '' : ICON.x}`); b.onclick = () => { if (!this.passed) this.c.on.knob(it.knob, 0); }; return b; })] : [asked ? h('span', {}, rich(`Get it to **${lim} kg**: drag things to your carry-on, or tap them.`)) : h('span', {}, `First, ask Amy:<br><b style="font: 400 23px/29px var(--font); color: var(--ink)">“${esc(nb(askText))}”</b>`)]));
      const fl = items.find(it => it.flag && (knobs[it.knob] ?? 0) > 0);
      flag.hidden = !fl || this.passed;
      for (const it of items) spotOf.get(it.knob)!.hidden = !asked || this.passed || (knobs[it.knob] ?? 0) > 0;
      drop.classList.toggle('on', asked && !this.passed);
      if (fl && !flag.dataset.for) { flag.dataset.for = fl.knob; flag.innerHTML = `<div class="ring"></div><div class="lab"><span>${esc(fl.flag ?? '')}</span></div>`; }
    };
    paint();
    if (this.passed) fee.style.display = 'none';
    this.onPhoto.push(a => {
      const d = this.at(a, 'hang'), hd = this.at(a, 'holdall'), bs = this.at(a, 'bottleSpot');
      if (d) tags.style.transform = `translate(${Math.round(d[0])}px, ${Math.round(d[1])}px)`;
      if (hd) Object.assign(drop.style, { left: `${Math.round(hd[0] - 148)}px`, top: `${Math.round(hd[1] - 6)}px`, width: '326px', height: '152px' });
      for (const it of items) { const p = this.at(a, `item-${it.knob}`); if (p) Object.assign(spotOf.get(it.knob)!.style, { left: `${Math.round(p[0])}px`, top: `${Math.round(p[1] - 78)}px` }); }
      if (bs) Object.assign(flag.style, { left: `${Math.round(bs[0])}px`, top: `${Math.round(bs[1])}px` });
    });
    const move = (it: (typeof items)[number]) => {
      if (!asked) { this.note('Ask Amy first.', true); return; }
      if (this.passed && (knobs[it.knob] ?? 0) > 0) return;
      this.c.on.knob(it.knob, 1);
      this.c.on.sfx(it.done ? 'zip' : 'thud');
      if (it.fact) this.c.on.facts(it.fact);
      if (it.say) void this.sayLine(it.say, 'skeptic');
    };
    this.knobbed = k => { const was = knobs; knobs = { ...k }; for (const it of items) if (it.fact && (was[it.knob] ?? 0) > 0 && !(k[it.knob] > 0)) this.c.on.facts(Object.fromEntries(Object.keys(it.fact).map(key => [key, '']))); paint(); };
    // a thing pressed on the picture: dragged to the carry-on, or just tapped
    const view = this.c.view, itemAt = (x: number, y: number) => { const names = this.c.on.pickAt(x, y) ?? []; return items.find(it => names.includes(it.knob) && !((knobs[it.knob] ?? 0) > 0)); };
    const local = (ev: PointerEvent): [number, number] => { const r = view.getBoundingClientRect(), k = r.width / STAGE.view.w || 1; return [(ev.clientX - r.left) / k, (ev.clientY - r.top) / k]; };
    let held: { it: (typeof items)[number]; ghost: HTMLImageElement; moved: boolean; x0: number; y0: number } | null = null;
    const down = (ev: PointerEvent) => {
      if ((ev.target as HTMLElement).closest('.ed-card, .ed-bubble, .ed-passwrap, .ed-unit, button')) return;
      const [x, y] = local(ev), it = itemAt(x, y);
      if (!it) return;
      const ghost = h('img', { class: 'ed-ghost', src: src(`item-${it.knob}`), alt: '', draggable: 'false' });
      ghost.style.height = '96px'; Object.assign(ghost.style, { left: `${x - 40}px`, top: `${y - 48}px` });
      held = { it, ghost, moved: false, x0: x, y0: y };
      view.setPointerCapture(ev.pointerId);
    };
    const drag = (ev: PointerEvent) => {
      if (!held) return;
      const [x, y] = local(ev);
      if (!held.moved && Math.hypot(x - held.x0, y - held.y0) > 7) { held.moved = true; view.append(held.ghost); this.c.on.set('held', items.indexOf(held.it) + 1); drop.classList.add('on'); }
      if (held.moved) Object.assign(held.ghost.style, { left: `${x - 40}px`, top: `${y - 48}px` });
    };
    const up = (ev: PointerEvent) => {
      if (!held) return;
      const hd = held; held = null;
      const [x, y] = local(ev), names = this.c.on.pickAt(x, y) ?? [];
      hd.ghost.remove(); this.c.on.set('held', 0);
      // dropped on the carry-on, or tapped where it lay: it goes; let go anywhere else, it stays
      if (!hd.moved || names.includes('holdall')) move(hd.it);
    };
    view.addEventListener('pointerdown', down); view.addEventListener('pointermove', drag); view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    this.cleanup.push(() => { view.removeEventListener('pointerdown', down); view.removeEventListener('pointermove', drag); view.removeEventListener('pointerup', up); view.removeEventListener('pointercancel', up); this.c.on.set('held', 0); });
    this.hover = (x, y) => !!itemAt(x, y);
    // (the drag takes the press: a click is not a second move)
    this.clicker = () => false;
    this.afterPassed = () => {
      paint();
      fee.classList.add('gone');
      this.c.on.facts({ fee: 'saved' });
      if (e.under) this.later(350, () => void this.sayLine(e.under!, 'welcome'));
    };
    const askHer = async () => {
      const bars = this.c.pass.listening();
      this.c.voice?.stop(); this.pose('listen');
      const units = askText.split(/\s+/);
      const r = await hear({ seconds: (this.c.lesson.audio?.[e.phrase!.audio]?.seconds ?? 2.2) * 1.25 + .8, rec: e.phrase!.rec, units, policy: this.policy, alive: () => !this.disposed, level: (v, t) => bars.forEach((b, i) => { b.style.height = `${(4 + 20 * v * (.45 + .55 * Math.abs(Math.sin(i * 1.3 + t * 11)))).toFixed(1)}px`; }) });
      if (this.disposed) return;
      if (r.off) { this.speakTurn(askHer, 'Say it again', granted); return; }
      const j = this.judge(r, units, .5);
      this.c.on.said();
      if (!j.ok) { this.note(j.note, true); this.speakTurn(askHer, 'Say it again', granted); return; }
      await granted();
    };
    // asked (or let go by): she says yes, and the bags open
    const granted = async () => {
      this.c.on.facts({ 'said-move': askText });
      asked = true; this.setCta(null, false, null); if (this.status) this.status.hidden = true; paint();
      if (e.reply) await this.sayLine({ ...e.reply, amy: 'nod' }, 'welcome');
    };
    if (!this.passed) {
      if (!asked) { this.ctaAct = null; this.ctaOn = false; this.ctaLabel = 'Ask to repack'; }
      this.starts.push(() => { void this.sayLine(e.say?.[0] ?? { audio: '' }, 'explain').then(() => asked ? undefined : this.model(e.phrase!.audio)).then(() => { if (!this.disposed && !asked) this.speakTurn(askHer, 'Ask to repack', granted); }); });
    } else this.restLine(e.under);
  }

  // ---- 07 a reply: the agent asks the security question; the learner taps a reply and says it; she answers what was said ----
  private reply() {
    const e = this.ed, g = this.step.goal, replies = e.replies ?? [];
    const card = this.card('ed-task', 'the reply card');
    const head = h('p', { class: 'ed-label' }, `<span>${esc(this.passed ? 'Your answer' : e.task ?? 'Your answer · tap it, then say it')}</span>`);
    card.append(head);
    const list = h('div', { class: 'ed-replies', role: 'group', 'aria-label': 'Your answer' });
    card.append(list);
    this.statusIn(card);
    const right = g?.kind === 'choice' ? g.answer : undefined;
    let busy = false;
    for (const r of replies) {
      const b = h('button', { class: `ed-reply${this.passed && r.text === right ? ' right' : ''}`, type: 'button', disabled: this.passed, hidden: this.passed && r.text !== right }, `<span>${esc(r.text)}</span><span class="m">${this.passed ? ICON.check : ICON.mic}</span>`);
      b.onclick = async () => {
        if (busy || this.passed) return;
        busy = true;
        if (this.status) this.status.hidden = true;
        list.querySelectorAll('button').forEach(x => { (x as HTMLButtonElement).disabled = true; });
        const units = r.text.split(/\s+/), speaks = !this.off && speechNow()?.state !== 'fetching';
        if (speaks) b.classList.add('on');
        const lis = h('span', { class: 'lis' }, `<span class="ed-wave" aria-hidden="true">${'<i></i>'.repeat(10)}</span><span>Listening… say it now</span>`);
        if (speaks) b.firstElementChild?.append(lis);
        const bars = [...lis.querySelectorAll<HTMLElement>('.ed-wave i')];
        this.c.voice?.stop(); this.pose('listen');
        const ok = r.text === right;
        const said: Heard = !speaks ? { recorded: false, off: true } : await hear({ seconds: 2.4, rec: ok ? 'packed' : undefined, units, policy: this.policy, alive: () => !this.disposed, level: (v, t) => bars.forEach((x, i) => { x.style.height = `${(4 + 14 * v * (.4 + .6 * Math.abs(Math.sin(i * .9 + t * 8)))).toFixed(1)}px`; }) });
        if (this.disposed) return;
        b.classList.remove('on'); lis.remove();
        const j = said.off ? { ok: true, note: '' } : this.judge(said, units, .5);
        if (!said.off) this.c.on.said();
        if (!j.ok) { this.note(j.note, true); busy = false; list.querySelectorAll<HTMLButtonElement>('.ed-reply:not(.tried)').forEach(x => { x.disabled = false; }); return; }
        if (r.react) await this.sayLine({ ...r.react, amy: r.react.amy ?? (ok ? 'nod' : 'skeptic') }, ok ? 'welcome' : 'listen');
        if (this.disposed) return;
        if (ok) { b.classList.add('right'); b.querySelector('.m')!.innerHTML = ICON.check; head.innerHTML = '<span>Your answer</span>'; list.querySelectorAll<HTMLElement>('.ed-reply').forEach(x => { if (x !== b) x.hidden = true; }); } else b.classList.add('tried');
        if (!ok && r.better && !this.facts['slip-said']) this.c.on.facts({ 'slip-said': r.text, 'slip-better': r.better });
        // what she remembers from the scales: the bottle in the carry-on
        const cb = e.callback;
        if (ok && cb && this.facts[cb.fact] === cb.is) {
          await this.wait(350);
          await this.sayLine({ ...cb.line, amy: 'skeptic' }, 'welcome');
          if (this.disposed) return;
          this.c.on.facts(cb.sets ?? {});
          this.c.on.answer(r.text);
          this.note(cb.note, true); this.status?.classList.replace('warn', 'heads');
        } else {
          this.c.on.answer(r.text);
          if (r.why) this.note(r.why, !ok);
        }
        busy = false;
        if (!ok) list.querySelectorAll<HTMLButtonElement>('.ed-reply:not(.tried)').forEach(x => { x.disabled = false; });
      };
      list.append(b);
    }
    const paintOff = () => {
      if (this.passed || list.querySelector('.right')) return;
      const quiet = this.off || speechNow()?.state === 'fetching';
      head.innerHTML = `<span>${esc(quiet ? 'Choose the best answer' : e.task ?? 'Your answer · tap it, then say it')}</span>`;
      list.querySelectorAll('.ed-reply:not(.tried) .m').forEach(x => { x.innerHTML = quiet ? ICON.next : ICON.mic; });
    };
    paintOff(); this.onOff.push(paintOff);
    if (!this.passed) this.starts.push(() => void this.sayLine({ ...(e.say?.[0] ?? { audio: '' }), amy: e.say?.[0]?.amy ?? 'check' }, 'skeptic'));
    else this.restLine(replies.find(r => r.text === right)?.react);
  }

  // ---- 08 ask Amy: questions said aloud (guided, or recalled from keywords); the map fills in as she answers ----
  private ask() {
    const e = this.ed, t = this.step.talk!, asks = e.asks ?? [];
    const card = this.card('ed-task', 'the questions card', { ...CARD, width: 720 });
    const head = h('p', { class: 'ed-label' }, '<span>Ask Amy · say it aloud</span>'), quiet = () => this.off || speechNow()?.state === 'fetching';
    const seg = h('span', { class: 'ed-seg', role: 'group', 'aria-label': 'How much help' });
    let recall = false;
    const segs = ['Guided', 'Recall'].map((name, i) => { const b = h('button', { type: 'button', 'aria-pressed': String(i === 0), title: i ? 'Keywords only: build the question yourself' : 'The whole question to read' }, name); b.onclick = () => { recall = i === 1; segs.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); paint(); }; seg.append(b); return b; });
    head.append(seg);
    const list = h('div', { class: 'ed-asks' });
    card.append(head, list);
    // the map: the concourse past security, its pins dropped as she names the places
    const map = e.map, mapEl = map ? this.add(h('div', { class: 'ed-map', 'data-say': 'the concourse map' }), { left: 36, top: 108, width: 372 }) : null;
    const pinned = new Set<string>(this.passed ? (map?.places ?? []).map(p => p.id) : []);
    if (map && mapEl) {
      const P = (p: { at: [number, number] }) => [Math.round(p.at[0] * 336), Math.round(p.at[1] * 196)];
      mapEl.innerHTML = `<p class="ed-label"><span>${esc(map.title)}</span></p><svg viewBox="0 0 336 196" role="img" aria-label="${esc(map.title)}">
        <rect width="336" height="196" fill="#E3D8C1"/>
        <path d="M10 88H118V18H326V180H10z" fill="#FBF8F1" stroke="#1B2A4A" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M118 88v0M130 18v66M130 130v50" stroke="#1B2A4A" stroke-width="2.5"/><path d="M118 18v70" stroke="#FBF8F1" stroke-width="4"/><path d="M118 18v70" stroke="#1B2A4A" stroke-width="2.5"/>
        <g fill="#1B2A4A"><rect x="24" y="102" width="62" height="11" rx="2"/><rect x="122" y="86" width="16" height="7" rx="2"/><rect x="122" y="121" width="16" height="7" rx="2"/></g>
        <g fill="#CFC5AF">${[232, 256, 280].map(x => `<rect x="${x}" y="90" width="17" height="8" rx="2"/><rect x="${x}" y="102" width="17" height="8" rx="2"/>`).join('')}</g>
        <path d="M55 118V126Q55 132 61 132H92Q98 132 98 126V113Q98 107 104 107H118" fill="none" stroke="#C86D51" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>
        ${map.places.map(p => { const [x, y] = P(p); return `<path class="pin${pinned.has(p.id) ? ' on' : ''}" data-way="${esc(p.id)}" d="${p.id === 'security' ? '' : `M144 107H166L${x - 18} ${y}H${x - 12}`}" fill="none" stroke="#6E9B7B" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>`; }).join('')}
        <text x="18" y="164" font-size="16" font-weight="600" fill="#1B2A4A">You are here</text>
        ${map.places.map(p => { const [x, y] = P(p), sec = p.id === 'security'; return `<g class="pin${pinned.has(p.id) ? ' on' : ''}" data-pin="${esc(p.id)}"><circle cx="${x}" cy="${y}" r="8.5" fill="#6E9B7B" stroke="#FBF8F1" stroke-width="2.5"/><text x="${sec ? 138 : x + 15}" y="${sec ? 172 : y + 5.5}" font-size="17" font-weight="600" fill="#1B2A4A">${esc(p.label)}</text>${p.note ? `<text x="${x + 15}" y="${y + 23}" font-size="15" fill="#44506A">${esc(p.note)}</text>` : ''}</g>`; }).join('')}</svg>`;
    }
    const pin = (ids: string[] | undefined) => { for (const id of ids ?? []) { pinned.add(id); mapEl?.querySelectorAll(`[data-pin="${id}"], [data-way="${id}"]`).forEach(x => x.classList.add('on')); } };
    // the learner's own words, when they type a question of their own
    const you = h('div', { class: 'ed-you', hidden: true, 'data-say': 'your line' });
    const met = new Set<string>(this.passed ? t.goals.map(x => x.id) : []), required = t.goals.filter(x => !x.bonus);
    let busy = false, turns = 0, opened = this.passed;
    const rows = new Map<string, { row: HTMLElement; mic: HTMLButtonElement; text: HTMLElement }>();
    const paint = () => {
      // speaking off: each question is heard when pressed, and she answers it
      head.firstElementChild!.textContent = quiet() ? 'Ask Amy · tap a question' : 'Ask Amy · say it aloud';
      seg.hidden = quiet(); if (quiet()) recall = false;
      for (const a of asks) {
        const g = t.goals.find(x => x.id === a.id), r = rows.get(a.id);
        if (!g || !r) continue;
        const done = met.has(a.id);
        r.row.classList.toggle('done', done);
        r.text.innerHTML = `<small>${esc(g.text)}</small>${recall && !done ? `<span class="keys">${a.keys.map(k => `<span>${esc(k)}</span>`).join('')}</span>` : `<span>${esc(g.model ?? '')}</span>`}`;
        r.mic.disabled = done || busy;
        const turn = opened && !done && !busy;
        r.row.classList.toggle('turn', turn && !g.bonus); r.mic.classList.toggle('ed-act', turn && !g.bonus); r.mic.classList.toggle('extra', !!g.bonus);
        if (!done && !r.mic.classList.contains('on')) r.mic.innerHTML = quiet() ? ICON.speaker : ICON.mic;
        if (done) { r.mic.classList.remove('cue', 'on'); r.mic.classList.add('ok'); r.mic.innerHTML = ICON.check; }
      }
    };
    const answered = (id: string, said: string) => {
      const g = t.goals.find(x => x.id === id);
      if (!g || met.has(id)) return;
      met.add(id);
      if (g.sets) this.c.on.facts(g.sets);
      if (!this.facts[`said-${id}`]) this.c.on.facts({ [`said-${id}`]: said });
      pin(asks.find(a => a.id === id)?.pins);
      paint();
      if (!this.passed && required.every(x => met.has(x.id))) this.c.on.talked();
    };
    for (const a of asks) {
      const g = t.goals.find(x => x.id === a.id);
      if (!g) continue;
      const row = h('div', { class: 'ed-askrow', 'data-say': `the question “${g.text}”` }), text = h('div'), mic = this.mic(g.text);
      mic.classList.add('ed-askmic');
      row.append(text, mic); list.append(row); rows.set(a.id, { row, mic, text });
      if (a.audio) { text.style.cursor = 'pointer'; text.title = 'Hear it'; text.onclick = () => { if (!busy && !recall) void this.model(a.audio!); }; }
      mic.onclick = async () => {
        if (busy || met.has(a.id)) return;
        busy = true; paint();
        const said = g.model ?? '';
        if (quiet()) { mic.classList.remove('cue'); row.classList.add('saying'); this.pose('listen'); if (a.audio) await this.model(a.audio); if (this.disposed) return; }
        const j = quiet() ? { ok: true, note: '' } : await this.micListen(mic, Math.max(2.2, said.split(/\s+/).length * .34 + .8), recall ? a.keys : said.split(/\s+/));
        if (this.disposed) return;
        if (!j.ok) { busy = false; this.note(j.note, true); paint(); return; }
        if (this.status) this.status.hidden = true;
        row.classList.add('saying');
        if (a.answer) await this.sayLine(a.answer, 'welcome'); else this.liveLine(g.answer ?? 'Of course.');
        if (this.disposed) return;
        busy = false; row.classList.remove('saying');
        answered(a.id, said);
      };
    }
    paint(); this.onOff.push(paint);
    // in the learner's own words, where a live agent answers (tools/lesson-talk.ts)
    if (this.c.on.talkUrl()) {
      const form = h('form', { class: 'ed-own' }), input = h('input', { type: 'text', maxlength: '200', placeholder: 'Or ask in your own words…', 'aria-label': 'Your own question', autocomplete: 'off', spellcheck: 'true' });
      const send = h('button', { class: 'ed-ctl navy ed-send', type: 'submit' }, `<span>Send</span>${ICON.next}`);
      form.append(input, send); card.append(you, form);
      input.addEventListener('keydown', ev => ev.stopPropagation());
      const history: { who: 'you' | 'them'; text: string }[] = [];
      form.onsubmit = async ev => {
        ev.preventDefault();
        const said = input.value.trim(), url = this.c.on.talkUrl();
        if (!said || busy || !url) return;
        busy = true; input.value = ''; send.disabled = true; turns++; paint();
        you.hidden = false; you.innerHTML = `<small>You${isPolite(said) ? ' · polite phrasing' : ''}</small>${esc(said)}`;
        this.liveLine((e.fillers ?? ['Let me check'])[turns % (e.fillers?.length || 1)], true);
        try {
          type Answer = { reply?: string; correction?: string | null; better?: string | null; met?: string[]; error?: string };
          const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ step: this.step.id, history, input: said }) }), j = await res.json() as Answer;
          if (this.disposed) return;
          if (!res.ok || !j.reply) throw new Error(j.error ?? res.statusText);
          history.push({ who: 'you', text: said }, { who: 'them', text: j.reply });
          this.liveLine(j.reply);
          if (j.better) { you.insertAdjacentHTML('beforeend', `<span class="more">More natural: “${esc(j.better)}”</span>`); if (!this.facts['tip-said']) this.c.on.facts({ 'tip-said': said, 'tip-better': j.better }); }
          for (const id of j.met ?? []) answered(id, said);
        } catch (err) {
          if (!this.disposed) this.liveLine(`Sorry, I didn't catch that. (${(err as Error).message})`);
        } finally {
          busy = false; paint();
          if (!this.disposed) { const over = turns >= (t.maxTurns ?? 8); send.disabled = over; input.disabled = over; if (over && !this.passed) this.c.on.talked(); }
        }
      };
    }
    this.statusIn(card);
    const open = this.c.lesson.audio?.[t.opening] ? { audio: t.opening } : null;
    if (this.passed) { this.restLine(open ?? undefined); return; }
    this.starts.push(() => { if (open) void this.sayLine(open).then(() => { if (!this.disposed) { opened = true; paint(); rows.forEach((r, id) => { if (!r.mic.disabled && required.some(x => x.id === id)) r.mic.classList.add('cue'); }); } }); else { opened = true; paint(); this.liveLine(t.opening); } });
  }

  // ---- 09 the last call: heard over the hall, three things caught; then its words, what matters lit and the rest greyed ----
  private call() {
    const e = this.ed, qs = e.questions ?? [], id = e.audio ?? '', card = this.card('ed-pa', 'the announcement card');
    const w = this.waveform(card, id);
    this.paHead(card, e.label ?? 'Selective listening', w);
    card.append(w.wave);
    const text = this.c.lesson.audio?.[id]?.text ?? '', script = h('p', { class: 'ed-script veil' }), spans = wordsOf(text, script);
    const keys = decorate(spans, e.key, 'key'), dims = decorate(spans, e.dim, 'dim');
    keys.forEach(k => k.classList.remove('key')); dims.forEach(d => d.classList.remove('dim'));
    const task = h('div', { class: 'ed-q' });
    card.append(task, script);
    script.hidden = true;
    this.statusIn(card);
    const reveal = (now: boolean) => {
      task.hidden = true; script.hidden = false; script.classList.remove('veil');
      keys.forEach(k => k.classList.add('key')); dims.forEach(d => d.classList.add('dim'));
      if (e.drill && !card.querySelector('.ed-drill')) { const d = h('button', { class: 'ed-drill', type: 'button', title: 'Hear it' }, `<b>${esc(e.drill.label)}</b><span>${esc(e.drill.text)}</span>`); d.onclick = () => void this.model(e.drill!.audio); script.after(d); }
      // the board flips the other flight's gate: the change that was not the learner's
      if (now) { this.c.on.sfx('flap'); void this.tween('boardStep', 0, 1, 1200); } else this.c.on.set('boardStep', 1);
    };
    if (this.passed) { reveal(false); return; }
    let at = 0;
    const ask = () => {
      const q = qs[at];
      if (!q) { reveal(true); this.c.on.facts(e.sets ?? {}); this.c.on.flowDone(); return; }
      task.replaceChildren(h('p', {}, `${esc(q.q)}`));
      const opts = h('div', { class: 'opts', role: 'group', 'aria-label': q.q }), why = h('p', { class: 'ed-why', hidden: true });
      q.chips.forEach((ch, ci) => {
        const b = h('button', { class: 'ed-opt ed-act', type: 'button' }, `<span>${esc(ch)}</span>`);
        b.onclick = () => {
          if (ci === q.answer) {
            b.classList.add('right'); b.insertAdjacentHTML('afterbegin', ICON.check);
            opts.querySelectorAll('button').forEach(x => { (x as HTMLButtonElement).disabled = true; x.classList.remove('wrong'); });
            why.hidden = false; why.className = 'ed-why'; why.innerHTML = rich(q.explain ?? '');
            this.c.on.chime(); at++;
            this.later(1500, ask);
          } else { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); why.hidden = false; why.className = 'ed-why warn'; why.innerHTML = `${ICON.warn}<span>${rich(q.wrong ?? 'Not quite. Play it again and listen for it.')}</span>`; }
        };
        opts.append(b);
      });
      task.append(opts, why);
    };
    ask();
    this.starts.push(() => w.play());
  }

  // ---- 10 the recap: the pass stamped; the phrases said, each to hear in the learner's voice and the model's; phrases kept ----
  private recap() {
    const e = this.ed, f = this.facts, card = this.card('ed-recap', 'the recap', { ...CARD, bottom: 64 });
    const n = this.state.spoken ?? 0, bars = Math.min(6, Math.max(1, Math.round(n / 2)));
    const head = h('p', { class: 'ed-h' }, `<span>${esc(e.title ?? 'Spoken performance & retention recap')}</span>${ICON.speaker}<span class="ed-bars" title="${n} spoken turn${n === 1 ? '' : 's'}" aria-label="${n} spoken turns">${[10, 16, 22, 14, 19, 12].map((hh, i) => `<i class="${i < bars ? 'on' : ''}" style="height: ${hh}px"></i>`).join('')}</span>`);
    const ul = h('ul', { class: 'ed-recaps' });
    const spoken = head.querySelector<HTMLElement>('.ed-bars')!, paintBars = () => { spoken.hidden = this.off && !n; };
    paintBars(); this.onOff.push(paintBars);
    card.append(head, ul);
    for (const p of e.phrases ?? []) {
      const said = p.fact ? f[p.fact] : undefined, got = p.rec ? f[`heard-${p.rec}`] : undefined, li = h('li', {}, `<span>${esc(nb(said && isPolite(said) ? said : p.text))}${got ? `<b class="hd${got.split('/')[0] === got.split('/')[1] ? '' : ' part'}" title="Words heard">${esc(got)}</b>` : ''}</span>`);
      const mine = h('button', { class: 'ed-vpill small', type: 'button', disabled: !(p.rec && RECORDINGS.has(p.rec)), title: p.rec && RECORDINGS.has(p.rec) ? 'Your recording (this device only)' : 'No recording of this one: say it on its step with the microphone on' }, `<span>Your voice</span>${ICON.speaker}`);
      const amy = h('button', { class: 'ed-vpill small amy', type: 'button' }, `<span>Amy</span>${ICON.speaker}`);
      mine.onclick = () => { if (!p.rec) return; this.c.voice?.stop(); li.classList.add('playing'); if (!playRecording(p.rec, () => li.classList.remove('playing'))) li.classList.remove('playing'); };
      amy.onclick = () => { playingRec?.pause(); li.classList.add('playing'); void this.model(p.audio).then(() => li.classList.remove('playing')); };
      mine.hidden = this.off; this.onOff.push(() => { mine.hidden = this.off; });
      li.append(mine, amy); ul.append(li);
    }
    if (e.save) {
      const key = `lesson-saved:${this.c.lesson.title ?? 'lesson'}`;
      let saved = false; try { saved = !!localStorage.getItem(key); } catch { /* storage off */ }
      const b = h('button', { class: 'ed-ctl navy ed-save', type: 'button', 'aria-pressed': String(saved) }), paint = () => { b.innerHTML = saved ? `${ICON.check}<span>Saved for review</span>` : `<span>${esc(e.save!.label)}</span>${ICON.save}`; b.classList.toggle('navy', !saved); b.setAttribute('aria-pressed', String(saved)); };
      b.style.display = 'flex';
      b.onclick = () => { saved = !saved; try { if (saved) localStorage.setItem(key, JSON.stringify(e.save!.phrases)); else localStorage.removeItem(key); } catch { /* storage off */ } paint(); if (saved) this.c.on.chime(); };
      paint(); card.append(b);
    }
    const foot = h('div', { class: 'ed-recapfoot' });
    const again = h('button', { class: 'ed-vpill', type: 'button' }, `${ICON.mic}<span>${esc(e.again ?? 'Practise again')}</span>`);
    again.onclick = () => this.c.on.reset();
    foot.append(again); card.append(foot);
    // the pass's button: the pass as a picture to keep
    this.setCta(() => downloadPass(this.c.lesson, this.facts), true);
    // cleared: the stamp lands on the pass a moment after it shows
    if (!f.cleared) this.later(this.delay + 700, () => { this.c.on.facts({ cleared: 'yes' }); });
  }
}

/** The finished pass drawn as a picture and handed to the browser to save. */
function downloadPass(lesson: Lesson, f: Record<string, string>) {
  const ed = lesson.editorial, p = ed?.pass, W = 1600, H = 720, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d')!, font = (wt: number, px: number) => `${wt} ${px}px "Lesson Roboto Condensed", "Lesson DM Sans", sans-serif`, ink = '#1B2A4A', sage = '#6E9B7B';
  x.fillStyle = '#E9DFC9'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#F7F3EA'; x.beginPath(); x.roundRect(60, 60, W - 120, H - 120, 36); x.fill();
  // the tear: notches and a dashed line
  x.fillStyle = '#E9DFC9'; for (const yy of [60, H - 60]) { x.beginPath(); x.arc(1130, yy, 22, 0, Math.PI * 2); x.fill(); }
  x.strokeStyle = '#D9D0BC'; x.lineWidth = 3; x.setLineDash([10, 10]); x.beginPath(); x.moveTo(1130, 92); x.lineTo(1130, H - 92); x.stroke(); x.setLineDash([]);
  x.fillStyle = ink; x.textBaseline = 'alphabetic';
  x.font = font(600, 30); x.fillText('BOARDING PASS', 120, 150);
  x.font = font(700, 120); x.fillText(ed?.route?.[0] ?? '', 116, 290); { const a = x.measureText(ed?.route?.[0] ?? '').width + 150; x.save(); x.translate(a, 206); x.scale(3.7, 3.7); x.fill(new Path2D(/d="([^"]+)"/.exec(ICON.plane)![1])); x.restore(); x.fillText(ed?.route?.[1] ?? '', a + 124, 290); }
  const cells: [string, string][] = [['FLIGHT', p?.flight ?? ''], ['TO', p?.to ?? ''], ['SEAT', `${f.seat ?? p?.seatWas ?? ''}${f.seatNote ? ` · ${f.seatNote}` : ''}`], ['BOARDING', f.boarding ?? '10:10'], ['GATE', f.gate ?? '14']];
  const cols = [120, 320, 500, 760, 950];
  cells.forEach(([k, v], i) => { const cx = cols[i]; x.font = font(600, 22); x.fillStyle = '#44506A'; x.fillText(k, cx, 400); x.font = font(500, 42); x.fillStyle = ink; x.fillText(v, cx, 452); });
  x.font = font(400, 28); x.fillStyle = '#44506A'; x.fillText(`${lesson.title ?? 'Lesson'} · completed`, 120, 560);
  (p?.goals ?? []).forEach((g, i) => { x.font = font(500, 26); x.fillStyle = ink; x.fillText(`✓  ${g.text}`, 120 + i * 330, 610); });
  // the stub: the route again, a barcode
  x.font = font(700, 56); x.fillStyle = ink; x.fillText(`${ed?.route?.[0] ?? ''} – ${ed?.route?.[1] ?? ''}`, 1180, 190);
  x.font = font(500, 30); x.fillText(`${p?.flight ?? ''} · Seat ${f.seat ?? ''}`, 1180, 240);
  for (let i = 0, bx = 1180; bx < 1480; i++) { const bw = [5, 2, 8, 3, 4, 2, 6][i % 7]; x.fillRect(bx, 300, bw, 240); bx += bw + 5; }
  // the stamp
  x.save(); x.translate(906, 150); x.rotate(-.08); x.strokeStyle = sage; x.fillStyle = sage; x.lineWidth = 6; x.globalAlpha = .92;
  x.font = font(700, 44); const label = (p?.stamp ?? 'Cleared to board').toUpperCase(), tw = x.measureText(label).width;
  x.beginPath(); x.roundRect(-tw / 2 - 20, -48, tw + 40, 74, 12); x.stroke(); x.textAlign = 'center'; x.fillText(label, 0, 5); x.restore();
  c.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `boarding-pass-${(ed?.route ?? []).join('-').toLowerCase() || 'lesson'}.png`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}
