// The camera chrome (Lesson.chrome "camera"): a camera-first, dark interface, after the creator's two reference pictures
// of the aperture lesson (showcases/photography/refs-v2): matte charcoal hardware, shutter amber for what is live and
// what to press, a pass green, monospace telemetry, frosted dark glass over the picture so the photo breathes.
// Its CSS restyles the card chrome's own elements (ui.ts, tools.ts) under .stage.camera. CameraChrome adds what the card
// chrome has not: a reading card that folds to a pill, iris drawings at the scale's ends, a round shutter button on the
// picture's right edge, the viewfinder's telemetry and focus point (it confirms with a beep as the camera settles), a
// live histogram by the light meter, a picture-in-picture viewfinder beside the lens, a passed task that folds to a
// badge once the learner turns on (so it never contradicts the picture), and the capture's blackout and its print.
import { performance, setTimeout, clearTimeout, requestAnimationFrame } from './clock.ts';
import type { Lesson, Reticle, State, Step } from './types.ts';
import { CAM, STAGE } from './size.ts';

const AMBER = '#F8A933', GREEN = '#69A65F', RED = '#E5604F';

export const CAMERA_CSS = `
.stage.camera {
  --canvas: #0E1013; --surface: #14171B; --subtle: #1C2025; --border: rgba(255, 255, 255, .10); --ink: #EDEAE4; --ink2: #A3A9B0;
  --teal: ${AMBER}; --teal-strong: ${AMBER}; --teal-soft: rgba(248, 169, 51, .16); --blue: ${AMBER}; --amber: ${AMBER}; --coral: ${RED}; --mint: ${GREEN}; --mint-soft: rgba(105, 166, 95, .16);
  --e1: 0 10px 30px rgba(0, 0, 0, .35); --e2: 0 16px 40px rgba(0, 0, 0, .5);
  --glass: rgba(13, 15, 18, .74); --line: rgba(255, 255, 255, .09); --hair: rgba(255, 255, 255, .16);
  --font: "Lesson Inter", "Lesson DM Sans", Inter, -apple-system, system-ui, sans-serif;
  --mono: ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace;
  background: radial-gradient(120% 90% at 10% 0%, #191C21 0%, #111316 46%, #0C0E10 100%); border: 1px solid #23272D; border-radius: 22px;
  box-shadow: 0 30px 80px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .05);
}
.stage.camera :focus-visible { outline: 2px solid ${AMBER}; outline-offset: 2px; }
.stage.camera .seam { display: none; }
/* the header: the step's number in amber, its title in spaced monospace capitals, dark keys, a segmented progress */
.stage.camera .head { left: 24px; right: 24px; top: 18px; height: 48px; gap: 16px; }
.stage.camera .badge { width: 46px; height: 46px; background: ${AMBER}; color: #1B1307; font: 700 17px/46px var(--mono); box-shadow: 0 0 20px rgba(248, 169, 51, .35); }
.stage.camera .title:focus, .stage.camera .title:focus-visible { outline: none; }
.stage.camera .title { flex: 0 1 auto; max-width: 520px; font: 600 22px/30px var(--mono); letter-spacing: .1em; color: #EDEFF1; }
.stage.camera .icon { width: 46px; height: 46px; border-radius: 13px; border: 1px solid #2A2F36; background: #171A1F; color: #C9CDD2; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .04); }
.stage.camera .icon svg { width: 22px; height: 22px; }
.stage.camera .icon:hover:not(:disabled) { transform: translateY(-1px); border-color: #4A4236; box-shadow: 0 6px 16px rgba(0, 0, 0, .4); }
.stage.camera .icon:disabled { opacity: .35; }
.stage.camera .rail { flex: 1; margin: 0 4px 0 12px; gap: 5px; padding: 0 6px; height: 18px; align-items: center; border-radius: 9999px; }
.stage.camera .rail li { flex: 1; display: flex; }
.stage.camera .rail button { flex: 1; width: auto; height: 34px; border-radius: 6px; }
.stage.camera .rail button::after { width: 100%; height: 10px; border-radius: 5px; background: #3A3122; box-shadow: none; transition: background 280ms, box-shadow 280ms; }
.stage.camera .rail button:disabled::after { background: #2B2519; }
.stage.camera .rail button.done::after { background: ${AMBER}; box-shadow: 0 0 10px rgba(248, 169, 51, .3); }
.stage.camera .rail button.now::after { background: linear-gradient(90deg, #FFC766, ${AMBER}); box-shadow: 0 0 14px rgba(248, 169, 51, .7); }
.stage.camera .rail button.now.half::after { background: linear-gradient(90deg, ${AMBER} 0 50%, #3A3122 50% 100%); }
/* the picture: its own place right of the panel */
.stage.camera .view { background: #08090B; border-radius: 18px; box-shadow: 0 0 0 1px rgba(255, 255, 255, .08), 0 20px 50px rgba(0, 0, 0, .5); }
.stage.camera .nogl { background: #101215; }
.stage.camera .view.focusable canvas.gl { cursor: crosshair; }
/* pins and tips: dark glass, an amber point; a numbered hotspot pulses until it is opened */
.stage.camera .pins line { stroke: ${AMBER}; stroke-width: 1.5; stroke-dasharray: 3 3; }
.stage.camera .pin-dot { width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; background: ${AMBER}; box-shadow: 0 0 0 3px rgba(12, 14, 17, .7), 0 0 16px rgba(248, 169, 51, .8); }
.stage.camera .pin-dot::after { content: ''; position: absolute; inset: -9px; border-radius: 50%; border: 1.5px solid rgba(248, 169, 51, .7); animation: cam-pulse 1.8s ease-out infinite; }
.stage.camera .pin-dot.seen::after { animation: none; opacity: .35; }
@keyframes cam-pulse { 0% { transform: scale(.5); opacity: .9; } 100% { transform: scale(1.5); opacity: 0; } }
.stage.camera .pin-label { min-height: 38px; padding: 6px 15px 6px 7px; gap: 10px; border: 1px solid var(--hair); background: var(--glass); color: #F1EEE8; font: 600 15.5px/20px var(--font); box-shadow: 0 8px 22px rgba(0, 0, 0, .4); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
.stage.camera .pin-label .i { width: 26px; height: 26px; background: ${AMBER}; color: #1B1307; font: 700 14px/1 var(--mono); }
.stage.camera .pin-label.seen .i { background: ${GREEN}; color: #0F150E; }
.stage.camera .pin-label.open { border-color: ${AMBER}; box-shadow: 0 0 0 1px ${AMBER}, 0 8px 22px rgba(0, 0, 0, .4); }
.stage.camera .tip { width: 300px; padding: 14px 16px 15px; background: rgba(22, 25, 29, .94); border: 1px solid var(--hair); border-radius: 14px; color: #E4E1DB; font: 400 15.5px/23px var(--font); box-shadow: var(--e2); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
.stage.camera .tip .tt { display: flex; align-items: center; gap: 9px; margin-bottom: 6px; font: 700 13.5px/18px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #FFFFFF; }
.stage.camera .tip .tt i { flex: none; width: 24px; height: 24px; border-radius: 50%; background: ${AMBER}; color: #1B1307; font: 700 13px/24px var(--mono); font-style: normal; text-align: center; letter-spacing: 0; }
/* the reading panel: a card of its own left of the picture */
.stage.camera > .panel { position: absolute; z-index: 3; left: 24px; top: 84px; bottom: 24px; width: ${CAM.panel}px; padding: 26px 26px 104px; gap: 15px; border: 1px solid rgba(255, 255, 255, .09); border-radius: 18px; overflow: hidden;
  background: radial-gradient(130% 50% at 0% 0%, rgba(255, 150, 30, .13), rgba(0, 0, 0, 0) 62%), #14161A; box-shadow: 0 16px 40px rgba(0, 0, 0, .35); }
.stage.camera > .panel .card { position: static; width: auto; padding: 0; background: none; border: 0; border-radius: 0; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none; }
.stage.camera > .panel .card h3 { margin: 0 0 9px; font: 650 25px/31px var(--font); letter-spacing: -.01em; color: #FFB648; }
.stage.camera > .panel .card p { font: 400 16px/25px var(--font); color: #DAD6CE; }
.cam-also { margin: -4px 0 0; padding: 10px 13px; border-radius: 12px; background: rgba(255, 255, 255, .035); box-shadow: inset 0 0 0 1px var(--line); font: 400 15px/22px var(--font); color: #C9C5BD; }
.cam-also b { display: block; margin-bottom: 2px; font: 700 11.5px/16px var(--mono); letter-spacing: .12em; color: #8E949B; }
.stage.camera > .panel .card strong { color: #FFFFFF; font-weight: 650; }
.stage.camera > .panel.tight { gap: 12px; padding-top: 22px; }
.stage.camera > .panel.tight .card h3 { font-size: 23px; line-height: 29px; margin-bottom: 7px; }
.stage.camera > .panel.tight .card p { font-size: 15.5px; line-height: 23.5px; }
.stage.camera .kicker { margin: 6px 0 -5px; padding-top: 16px; border-top: 1px solid var(--line); font: 600 13px/18px var(--mono); letter-spacing: .14em; color: #8E949B; }
.stage.camera > .panel.tight .kicker { padding-top: 12px; margin-top: 2px; }
.stage.camera .prompt { font: 500 16.5px/25px var(--font); color: #EDEAE4; gap: 12px; }
.stage.camera .prompt .tick { width: 24px; height: 24px; margin-top: 1px; background: rgba(248, 169, 51, .14); color: ${AMBER}; }
.stage.camera .hint-toggle { color: #A3A9B0; font-size: 14px; }
.stage.camera .hint { background: rgba(255, 255, 255, .04); color: #C3C7CC; font-size: 15px; line-height: 22px; }
.stage.camera .status { font: 500 15.5px/23px var(--font); color: #EEF2EC; padding: 12px 14px; border-radius: 13px; }
.stage.camera .status .mark { width: 24px; height: 24px; }
.stage.camera .status.pass { background: rgba(105, 166, 95, .16); box-shadow: inset 0 0 0 1px rgba(105, 166, 95, .45); }
.stage.camera .status.retry { background: rgba(229, 96, 79, .14); box-shadow: inset 0 0 0 1px rgba(229, 96, 79, .5); color: #F6E4E0; }
.stage.camera .status.settled { align-self: flex-start; padding: 7px 14px 7px 9px; border-radius: 9999px; font: 600 14px/20px var(--font); }
.stage.camera .checklist { gap: 12px; }
.stage.camera .checklist li { color: #E6E3DD; font: 400 15.5px/23px var(--font); align-items: flex-start; }
.stage.camera .checklist .mark { margin-top: 1px; background: ${GREEN}; color: #0F150E; }
.stage.camera .checklist .mark.num { background: rgba(248, 169, 51, .14); color: ${AMBER}; }
.stage.camera .xp { display: none; }
/* buttons: shutter amber for the way on */
.stage.camera .primary { height: 56px; border-radius: 15px; background: linear-gradient(180deg, #FFBE52, #F5A21F); color: #1B1307; font: 650 18px/1 var(--font); box-shadow: 0 8px 24px rgba(248, 169, 51, .3), inset 0 1px 0 rgba(255, 255, 255, .35); }
.stage.camera .primary svg { width: 21px; height: 21px; }
.stage.camera .primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 12px 30px rgba(248, 169, 51, .44), inset 0 1px 0 rgba(255, 255, 255, .35); }
.stage.camera .primary:disabled { background: #1E2125; color: #646A71; box-shadow: inset 0 0 0 1px #2A2E34; }
.stage.camera .primary.ready { animation: cam-ready 900ms var(--lift) 1; }
@keyframes cam-ready { 30% { box-shadow: 0 0 0 8px rgba(248, 169, 51, .28); } }
.stage.camera .secondary { min-height: 48px; height: auto; padding: 8px 14px; border-radius: 14px; border: 1px solid #353A41; background: rgba(255, 255, 255, .03); color: #E8E5DF; font: 600 15.5px/1.25 var(--font); }
.stage.camera .secondary:hover { border-color: #5A4E3A; box-shadow: none; }
.stage.camera > .continue, .stage.camera > .actions { position: absolute; z-index: 4; left: 50px; bottom: 48px; width: ${CAM.panel - 52}px; }
.stage.camera > .actions { display: grid; gap: 10px; }
.stage.camera > .actions .again { color: #8E949B; font-size: 13.5px; }
.stage.camera > .actions .actions-row { flex-direction: column; align-items: stretch; gap: 6px; }
.stage.camera > .actions .actions-row .again { align-self: center; }
.stage.camera > .panel.end { padding-bottom: 196px; gap: 14px; }
.stage.camera > .panel.end .card h3 { font: 650 27px/33px var(--font); color: #F6F3ED; }
.stage.camera > .panel.end .checklist li { font: 400 15.5px/22.5px var(--font); }
/* the controls' strip under the picture */
.stage.camera > .dock { position: absolute; z-index: 3; left: var(--vx); top: calc(var(--vy) + var(--vh) + 12px); width: var(--vw); height: ${CAM.dock}px; bottom: auto; padding: 12px 34px 10px; gap: 2px; justify-content: center; border-radius: 18px; border: 1px solid rgba(255, 255, 255, .09); background: #121418; -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: 0 16px 40px rgba(0, 0, 0, .35); }
.stage.camera .chip { background: rgba(255, 255, 255, .06); box-shadow: inset 0 0 0 1px var(--line); color: #BFC4CA; font: 600 13px/26px var(--mono); }
.stage.camera .panel .chip { align-self: flex-start; margin-top: -4px; height: 28px; line-height: 28px; padding: 0 12px; }
/* the f-stop scale: nodes on a hairline, the stop under each, the chosen one ringed in amber */
.stage.camera .scale { grid-template-columns: 34px 1fr 34px; column-gap: 20px; }
.stage.camera .ends { height: 26px; font: 600 13px/18px var(--font); letter-spacing: .1em; color: #8F959C; }
.stage.camera .ends > span:not(.readout) { visibility: visible; }
.stage.camera .readout { gap: 9px; font: 650 18px/22px var(--mono); color: ${AMBER}; }
.stage.camera .readout .light { font: 500 16px/22px var(--mono); color: #D9B77C; letter-spacing: 0; }
.stage.camera .readout svg { width: 22px; height: 22px; }
.stage.camera .readout.tap { cursor: pointer; padding: 3px 12px 3px 8px; margin: -3px 0; border-radius: 9999px; box-shadow: inset 0 0 0 1px rgba(248, 169, 51, .35); transition: background 150ms, box-shadow 150ms; }
.stage.camera .readout.tap:hover { background: rgba(248, 169, 51, .1); }
.stage.camera .readout.tap.on { background: rgba(248, 169, 51, .14); box-shadow: inset 0 0 0 1.5px ${AMBER}; }
.stage.camera .readout .cal { width: 20px; height: 20px; margin-left: 2px; color: ${AMBER}; }
.stage.camera .scale > span[aria-hidden] svg.iris, .stage.camera .scale > span .cam-iris { width: 34px; height: 34px; }
.stage.camera .track { height: 38px; }
.stage.camera .groove { top: 17px; height: 4px; background: rgba(255, 255, 255, .12); box-shadow: none; }
.stage.camera .fill { top: 17px; height: 4px; background: linear-gradient(90deg, rgba(248, 169, 51, .5), ${AMBER}); box-shadow: none; }
.stage.camera .stop { top: 19px; width: 9px !important; height: 9px !important; background: #121417; box-shadow: 0 0 0 1.5px rgba(255, 255, 255, .34); }
.stage.camera .stop.lit { box-shadow: 0 0 0 1.5px rgba(248, 169, 51, .9); background: #3A2A10; }
.stage.camera .thumb { top: 19px; width: 26px; height: 26px; margin: -13px 0 0 -13px; background: #121417; box-shadow: 0 0 0 3px ${AMBER}, 0 0 18px rgba(248, 169, 51, .65); }
.stage.camera .scale.focus .thumb, .stage.camera .scale.hover .thumb { box-shadow: 0 0 0 3px ${AMBER}, 0 0 0 8px rgba(248, 169, 51, .22), 0 0 20px rgba(248, 169, 51, .7); }
.stage.camera .flag { background: ${AMBER}; color: #1B1307; font: 700 14px/18px var(--mono); bottom: 34px; }
.stage.camera .track input { height: 38px; }
.stage.camera .pills { height: 30px; }
.stage.camera .pill { height: 28px; min-width: 52px; padding: 0 9px; border: 1.5px solid transparent; background: none; color: #B4BAC1; font: 600 15.5px/25px var(--mono); }
.stage.camera .pill.wide, .stage.camera .pill.mid, .stage.camera .pill.f11, .stage.camera .pill.f16, .stage.camera .pill.f22 { background: none; border-color: transparent; }
.stage.camera .pill:hover { color: #FFFFFF; }
.stage.camera .pill.sel { border: 1.5px solid ${AMBER}; background: rgba(248, 169, 51, .1); color: ${AMBER}; line-height: 25px; box-shadow: 0 0 12px rgba(248, 169, 51, .25); }
/* the viewfinder: white corner marks, telemetry, a focus point */
.stage.camera .vf svg.marks path:not([stroke-linecap]) { stroke: rgba(255, 255, 255, .26); }
.stage.camera .vf svg.marks path[stroke-linecap] { stroke: rgba(255, 255, 255, .86); stroke-width: 2.5; }
.stage.camera .vf-badge { display: none; }
.cam-hud { position: absolute; z-index: 5; right: 62px; top: 32px; display: flex; align-items: center; gap: 10px; }
.cam-tele { display: flex; gap: 2px; padding: 4px; border-radius: 11px; background: rgba(10, 11, 13, .62); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1); }
.cam-tele button { height: 28px; padding: 0 9px; border: 0; border-radius: 7px; background: none; color: #ECE8E0; font: 600 14.5px/28px var(--mono); letter-spacing: .02em; cursor: pointer; white-space: nowrap; transition: background 140ms; text-decoration: underline dotted rgba(255, 255, 255, .38); text-underline-offset: 5px; }
.cam-tele .mode { text-decoration: none; }
.cam-tele button:hover, .cam-tele button.open { background: rgba(255, 255, 255, .1); }
.cam-tele .mode { padding: 0 9px; background: rgba(248, 169, 51, .2); color: ${AMBER}; font-weight: 700; }
.cam-tele .mode.can { box-shadow: inset 0 0 0 1.5px rgba(248, 169, 51, .75); }
.cam-tele .mode:hover, .cam-tele .mode.open { background: rgba(248, 169, 51, .32); }
.cam-tele .fs { color: ${AMBER}; }
.cam-tele .ev.plus { color: #FFD08A; } .cam-tele .ev.minus { color: #9DB3D6; } .cam-tele .ev.bad { color: #FF8A78; }
.cam-tip { position: absolute; z-index: 6; right: 62px; top: 78px; width: 330px; padding: 12px 15px 13px; border-radius: 13px; background: rgba(18, 20, 24, .94); border: 1px solid var(--hair); color: #E4E1DB; font: 400 15px/22px var(--font); box-shadow: var(--e2); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); }
.cam-tip b { display: block; margin-bottom: 3px; font: 700 12.5px/17px var(--mono); letter-spacing: .1em; text-transform: uppercase; color: ${AMBER}; }
.cam-tip[hidden] { display: none; }
.cam-switch { display: inline-flex; align-items: center; gap: 10px; height: 36px; padding: 0 7px 0 14px; border-radius: 11px; border: 0; background: rgba(10, 11, 13, .62); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1); color: #ECE8E0; font: 700 13px/1 var(--mono); letter-spacing: .12em; cursor: pointer; }
.cam-switch i { position: relative; width: 40px; height: 22px; border-radius: 11px; background: #2A2E34; transition: background 180ms; }
.cam-switch i::after { content: ''; position: absolute; left: 3px; top: 3px; width: 16px; height: 16px; border-radius: 50%; background: #C9CDD2; transition: transform 180ms var(--spring), background 180ms; }
.cam-switch[aria-pressed="true"] { box-shadow: inset 0 0 0 1.5px ${AMBER}, 0 0 16px rgba(248, 169, 51, .25); color: #FFFFFF; }
.cam-switch[aria-pressed="true"] i { background: ${AMBER}; }
.cam-switch[aria-pressed="true"] i::after { transform: translateX(18px); background: #FFFFFF; }
.cam-af { position: absolute; z-index: 2; width: 72px; height: 50px; margin: -25px 0 0 -36px; pointer-events: none; opacity: 0; transition: opacity 200ms, left 180ms var(--lift), top 180ms var(--lift); }
.cam-af.on { opacity: 1; }
.cam-af svg { width: 100%; height: 100%; overflow: visible; }
.cam-af path { fill: none; stroke: rgba(255, 255, 255, .9); stroke-width: 2.2; }
.cam-af.lock path { stroke: #7EE08B; filter: drop-shadow(0 0 4px rgba(126, 224, 139, .8)); }
.view.wiping .vf .reticle, .view.wiping .cam-af, .view.wiping .cam-taphint, .view.printing .cam-taphint { visibility: hidden; }
.cam-taphint { position: absolute; z-index: 2; left: 62px; bottom: 32px; display: inline-flex; align-items: center; gap: 8px; padding: 6px 13px 6px 10px; border-radius: 9999px; background: rgba(10, 11, 13, .6); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: #E9E5DD; font: 600 13.5px/18px var(--font); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1); pointer-events: none; transition: opacity 400ms; }
.cam-taphint svg { width: 18px; height: 18px; color: ${AMBER}; }
.cam-taphint.gone { opacity: 0; }
.stage.camera .reticle { width: 60px; height: 46px; margin: -23px 0 0 -30px; border: 0; border-radius: 0; box-shadow: none; background:
  linear-gradient(${AMBER}, ${AMBER}) 0 0 / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 0 0 / 2px 12px no-repeat,
  linear-gradient(${AMBER}, ${AMBER}) 100% 0 / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 100% 0 / 2px 12px no-repeat,
  linear-gradient(${AMBER}, ${AMBER}) 0 100% / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 0 100% / 2px 12px no-repeat,
  linear-gradient(${AMBER}, ${AMBER}) 100% 100% / 14px 2px no-repeat, linear-gradient(${AMBER}, ${AMBER}) 100% 100% / 2px 12px no-repeat; filter: drop-shadow(0 0 3px rgba(0, 0, 0, .6)); }
.stage.camera .reticle.good { background:
  linear-gradient(#7EE08B, #7EE08B) 0 0 / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 0 0 / 2px 12px no-repeat,
  linear-gradient(#7EE08B, #7EE08B) 100% 0 / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 100% 0 / 2px 12px no-repeat,
  linear-gradient(#7EE08B, #7EE08B) 0 100% / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 0 100% / 2px 12px no-repeat,
  linear-gradient(#7EE08B, #7EE08B) 100% 100% / 14px 2px no-repeat, linear-gradient(#7EE08B, #7EE08B) 100% 100% / 2px 12px no-repeat; }
.stage.camera .reticle span { top: 54px; padding: 5px 12px; background: rgba(10, 11, 13, .8); color: #EDEAE4; font: 600 14px/18px var(--font); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12); pointer-events: auto; cursor: zoom-in; transition: box-shadow 140ms; }
.stage.camera .reticle span:hover { box-shadow: inset 0 0 0 1.5px ${AMBER}; }
.stage.camera .reticle span::after { content: ''; display: inline-block; width: 13px; height: 13px; margin-left: 7px; vertical-align: -2px; opacity: .7; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14' fill='none' stroke='%23EDEAE4' stroke-width='1.6' stroke-linecap='round'%3E%3Ccircle cx='6' cy='6' r='4'/%3E%3Cpath d='M9.2 9.2L12.5 12.5'/%3E%3C/svg%3E") center / contain no-repeat; }
.stage.camera .reticle.up span { top: -34px; }
.stage.camera .reticle span b { color: #FFC56B; }
.stage.camera .reticle.good span b { color: #9BE6A4; }
/* the loupe: a dark-rimmed lens with amber focus brackets */
.stage.camera .loupe, .cam-peek { box-shadow: 0 0 0 2px rgba(255, 244, 225, .9), 0 0 22px rgba(255, 190, 110, .3), 0 18px 40px rgba(0, 0, 0, .55); background: #0B0C0E; }
.stage.camera .loupe::after { content: ''; position: absolute; inset: 0; border-radius: 50%; pointer-events: none; background:
  url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cg fill='none' stroke='%23F8A933' stroke-width='2.4' stroke-linecap='square'%3E%3Cpath d='M26 37V26h11M63 26h11v11M74 63v11H63M37 74H26V63'/%3E%3C/g%3E%3C/svg%3E") center / 100% 100% no-repeat,
  radial-gradient(circle, rgba(0, 0, 0, 0) 78%, rgba(0, 0, 0, .22) 100%); }
.stage.camera .loupe-tag { background: rgba(10, 11, 13, .8); color: #EDEAE4; font: 600 13.5px/18px var(--font); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12); }
.cam-peek { position: absolute; z-index: 5; width: 190px; height: 190px; margin: -95px 0 0 -95px; border-radius: 50%; overflow: hidden; pointer-events: none; animation: cam-peek-in 220ms var(--spring) both; }
.cam-peek canvas { display: block; width: 100%; height: 100%; }
.cam-peek span { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); padding: 2px 9px; border-radius: 9999px; background: rgba(10, 11, 13, .78); color: #F1EEE8; font: 700 12px/17px var(--mono); letter-spacing: .06em; }
.cam-peek.out { animation: cam-peek-out 200ms ease-in both; }
@keyframes cam-peek-in { from { transform: scale(.4); opacity: 0; } } @keyframes cam-peek-out { to { transform: scale(.6); opacity: 0; } }
/* the comparison's divider (a step's own, a reference wiped across a shot, the portfolio's) */
.stage.camera .compare .divider::before, .cam-wipe .divider::before { background: ${AMBER}; box-shadow: 0 0 12px rgba(0, 0, 0, .6); width: 3px; left: 20.5px; }
.stage.camera .compare .divider span, .cam-wipe .divider span { left: 4px; top: calc(50% - 30px); width: 36px; height: 60px; border-radius: 12px; background: linear-gradient(180deg, #FFBE52, #F5A21F); color: #1B1307; box-shadow: 0 8px 20px rgba(0, 0, 0, .5); display: grid; place-items: center; }
.stage.camera .compare .side, .cam-wipe .side { top: 18px; padding: 6px 14px; border-radius: 10px; background: rgba(10, 11, 13, .72); color: #FFFFFF; font: 650 15px/20px var(--mono); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .14); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
.cam-wipe { position: absolute; inset: 0; z-index: 3; }
.cam-wipe canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.cam-wipe .divider { position: absolute; top: 0; bottom: 0; width: 44px; margin-left: -22px; cursor: ew-resize; touch-action: none; }
.cam-wipe .divider::before { content: ''; position: absolute; top: 0; bottom: 0; }
.cam-wipe .divider span { position: absolute; }
.cam-wipe .divider svg { width: 20px; height: 20px; }
.cam-wipe .side { position: absolute; white-space: nowrap; }
.cam-wipe .side small { display: block; font: 500 12.5px/16px var(--font); letter-spacing: .02em; color: #D8D4CC; }
.cam-wipe.match .side { top: 66px; }
.stage.camera .compare .side { top: 30px; }
.cam-ghost { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.cam-ghost canvas { position: absolute; inset: 0; width: 100%; height: 100%; clip-path: inset(0 50% 0 0); }
.cam-ghost::before { content: ''; position: absolute; left: calc(50% - 1px); top: 0; bottom: 0; width: 2px; background: ${AMBER}; box-shadow: 0 0 10px rgba(0, 0, 0, .6); z-index: 1; }
.cam-ghost span { position: absolute; z-index: 1; bottom: 24px; padding: 5px 12px; border-radius: 9px; background: rgba(10, 11, 13, .74); color: #FFFFFF; font: 700 13px/18px var(--mono); letter-spacing: .1em; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .14); }
.cam-ghost span.l { right: calc(50% + 14px); } .cam-ghost span.r { left: calc(50% + 14px); }
.cam-wipe.fixed .divider { pointer-events: none; } .cam-wipe.fixed .divider span { display: none; }
.stage.camera > .panel.checks .kicker, .stage.camera > .panel.tight.also .kicker { display: none; }
.stage.camera > .panel.tight.also .cam-histo { height: 70px; }
.stage.camera > .panel.tight .cam-also { padding: 8px 12px; font-size: 14.5px; line-height: 21px; }
.stage.camera > .panel.checks .cam-histo { height: 70px; }
.stage.camera > .panel.checks .prompt { font-size: 15.5px; line-height: 23px; }
.stage.camera .ring-arrows .arc { stroke: ${AMBER}; stroke-width: 4; filter: drop-shadow(0 0 7px rgba(248, 169, 51, .6)); }
/* the light meter in the panel: the picture's histogram, the exposure, the scale of stops */
.stage.camera .panel .meter { display: grid; grid-template-columns: 1fr; gap: 9px; padding: 12px 14px 10px; border-radius: 14px; background: rgba(255, 255, 255, .03); box-shadow: inset 0 0 0 1px var(--line); }
.stage.camera .meter .ev { display: flex; align-items: baseline; gap: 12px; min-width: 0; }
.stage.camera .meter .ev b { font: 700 24px/28px var(--mono); color: ${AMBER}; white-space: nowrap; }
.stage.camera .meter .ev span { font: 600 12.5px/17px var(--mono); letter-spacing: .05em; color: #969CA3; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stage.camera .meter .scale-ev { height: 40px; margin: 0 6px; }
.stage.camera .meter .bar { top: 12px; height: 6px; background: linear-gradient(90deg, #FFE3B0, #6B5634 42%, #2A2D31 50%, #1A1C20 58%, #0B0C0E); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08); }
.stage.camera .meter .zone { position: absolute; top: 7px; height: 16px; border-radius: 4px; box-shadow: inset 0 0 0 1.5px rgba(105, 166, 95, .8); background: rgba(105, 166, 95, .12); }
.stage.camera .meter .tick { top: 22px; background: #5C6269; } .stage.camera .meter .tick.major { background: #9AA0A7; }
.stage.camera .meter .lab { top: 29px; font: 600 12px/12px var(--mono); color: #9AA0A7; }
.stage.camera .meter .needle { top: 0; border-top-color: ${AMBER}; filter: drop-shadow(0 0 4px rgba(248, 169, 51, .8)); }
.cam-histo { position: relative; height: 92px; border-radius: 10px; background: #0B0C0E; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .1); overflow: hidden; }
.cam-histo.tap { cursor: pointer; }
.cam-histo.tap:hover { box-shadow: inset 0 0 0 1.5px rgba(248, 169, 51, .6); }
.cam-histo canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.cam-histo .clip { position: absolute; top: 4px; bottom: 4px; width: 4px; border-radius: 2px; background: ${RED}; box-shadow: 0 0 10px rgba(229, 96, 79, .9); opacity: 0; transition: opacity 160ms; }
.cam-histo .clip.l { left: 3px; } .cam-histo .clip.r { right: 3px; }
.cam-histo .clip.on { opacity: 1; }
.cam-histo u { position: absolute; bottom: 4px; font: 600 10.5px/12px var(--mono); letter-spacing: .08em; color: #6F757C; text-decoration: none; }
.cam-histo u.d { left: 12px; } .cam-histo u.b { right: 12px; }
.cam-histo i { position: absolute; left: 14px; top: 6px; font: 700 11px/13px var(--mono); letter-spacing: .1em; color: #8A9097; font-style: normal; }
.cam-histo em { position: absolute; right: 9px; top: 6px; font: 600 11px/13px var(--mono); letter-spacing: .06em; color: ${AMBER}; font-style: normal; opacity: 0; transition: opacity 160ms; }
.cam-histo.zebra em { opacity: 1; }
/* a step's live checks: each a pill that turns green when it holds */
.cam-checks { display: grid; gap: 8px; }
.cam-check { display: flex; align-items: center; gap: 10px; min-height: 42px; padding: 8px 14px 8px 11px; border-radius: 9999px; background: rgba(229, 96, 79, .1); box-shadow: inset 0 0 0 1.5px rgba(229, 96, 79, .55); color: #F3DAD5; font: 500 15px/20px var(--font); transition: background 200ms, box-shadow 200ms, color 200ms; }
.cam-check svg { flex: none; width: 18px; height: 18px; color: ${RED}; }
.cam-check b { font-weight: 700; color: #FFFFFF; }
.cam-check.ok { background: rgba(105, 166, 95, .14); box-shadow: inset 0 0 0 1.5px rgba(126, 224, 139, .75), 0 0 16px rgba(105, 166, 95, .22); color: #DCEFD9; }
.cam-check.ok svg { color: #7EE08B; }
/* the shutter dial: how far a spinning thing turns while the shutter is open */
.cam-sweep { display: grid; grid-template-columns: 104px 1fr; align-items: center; gap: 16px; padding: 12px 14px; border-radius: 14px; background: rgba(255, 255, 255, .03); box-shadow: inset 0 0 0 1px var(--line); }
.cam-sweep svg { width: 104px; height: 104px; display: block; }
.cam-sweep .disc { fill: #0B0C0E; stroke: rgba(255, 255, 255, .16); stroke-width: 1.5; }
.cam-sweep .blade { fill: rgba(255, 255, 255, .1); stroke: rgba(255, 255, 255, .34); stroke-width: 1.2; stroke-linejoin: round; }
.cam-sweep .arc { fill: rgba(248, 169, 51, .5); stroke: ${AMBER}; stroke-width: 1.6; stroke-linejoin: round; transition: fill 160ms, stroke 160ms; }
.cam-sweep.ok .arc { fill: rgba(126, 224, 139, .55); stroke: #7EE08B; }
.cam-sweep .pin { fill: ${AMBER}; }
.cam-sweep b { display: block; font: 700 26px/30px var(--mono); color: ${AMBER}; transition: color 160ms; }
.cam-sweep.ok b { color: #7EE08B; }
.cam-sweep span { display: block; margin-top: 4px; font: 500 14.5px/20px var(--font); color: #B9BEC4; }
/* the reference to match, the filmstrip */
.cam-target { display: grid; gap: 9px; }
.cam-target .k, .cam-film .k { font: 700 14px/18px var(--mono); letter-spacing: .12em; color: ${AMBER}; }
.cam-film .k { color: #8E949B; font-size: 12.5px; }
.cam-film .k small { margin-left: 8px; font: 500 12.5px/16px var(--font); letter-spacing: 0; color: #777D84; }
.cam-target .frame { position: relative; border-radius: 12px; overflow: hidden; background: #08090B; box-shadow: 0 0 0 1px rgba(255, 255, 255, .14), 0 10px 26px rgba(0, 0, 0, .4); }
.cam-target canvas { display: block; width: 100%; height: auto; }
.cam-target p { margin: 0; font: 500 15.5px/22px var(--font); color: #DAD6CE; }
.cam-film { display: grid; gap: 8px; }
.cam-film .row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.cam-film button, .cam-film .slot { position: relative; aspect-ratio: 988 / 570; padding: 0; border-radius: 8px; border: 0; overflow: hidden; background: rgba(255, 255, 255, .03); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .12); }
.cam-film .slot { box-shadow: none; border: 1px dashed rgba(255, 255, 255, .16); }
.cam-film button { cursor: pointer; transition: transform 150ms var(--lift), box-shadow 150ms; }
.cam-film button:hover { transform: translateY(-2px); box-shadow: inset 0 0 0 1.5px ${AMBER}; }
.cam-film button.new { animation: cam-pop 520ms var(--spring) both; }
@keyframes cam-pop { from { transform: scale(.3); opacity: 0; } }
.cam-film canvas { display: block; width: 100%; height: 100%; }
.cam-film button span { position: absolute; left: 0; right: 0; bottom: 0; padding: 8px 4px 2px; background: linear-gradient(180deg, rgba(0, 0, 0, 0), rgba(0, 0, 0, .78)); color: #FFFFFF; font: 700 11.5px/14px var(--mono); text-align: center; }
/* a shot opened large over the picture, its settings under it */
.cam-viewer { position: absolute; inset: 0; z-index: 7; background: rgba(6, 7, 9, .9); display: grid; place-items: center; animation: fade-in 180ms both; }
.cam-viewer .sheet { width: 78%; }
.cam-viewer canvas { display: block; width: 100%; height: auto; border-radius: 10px; box-shadow: 0 0 0 1px rgba(255, 255, 255, .16), 0 24px 60px rgba(0, 0, 0, .6); }
.cam-viewer .exif { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; justify-content: center; }
.cam-viewer .exif span { padding: 5px 12px; border-radius: 8px; background: rgba(255, 255, 255, .07); color: #ECE8E0; font: 600 14.5px/20px var(--mono); }
.cam-viewer .exif span b { color: ${AMBER}; }
.cam-viewer .x { position: absolute; right: 18px; top: 18px; width: 40px; height: 40px; padding: 0; border-radius: 50%; border: 1px solid var(--hair); background: #1B1E22; color: #E8E5DF; display: grid; place-items: center; cursor: pointer; }
.cam-viewer .x svg { width: 16px; height: 16px; }
/* the portfolio: the keepers under the picture, two of them across a divider */
.stage.camera > .dock.cam-tray { flex-direction: row; align-items: center; gap: 22px; padding: 12px 22px; justify-content: flex-start; }
.cam-tray .k { flex: none; width: 108px; font: 700 15px/21px var(--mono); letter-spacing: .1em; color: #B9BEC5; }
.cam-tray .row { display: flex; gap: 12px; height: 94px; }
.cam-tray button { position: relative; height: 94px; aspect-ratio: 988 / 570; padding: 0; border: 0; border-radius: 10px; overflow: hidden; background: #08090B; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16); cursor: pointer; transition: transform 150ms var(--lift), box-shadow 150ms; }
.cam-tray button:hover { transform: translateY(-2px); }
.cam-tray button canvas { display: block; width: 100%; height: 100%; }
.cam-tray button[aria-pressed="true"] { box-shadow: 0 0 0 2.5px ${AMBER}, 0 0 20px rgba(248, 169, 51, .4); }
.cam-tray button .keep { position: absolute; left: 6px; top: 6px; padding: 2px 7px; border-radius: 5px; background: #2F8A3C; color: #FFFFFF; font: 800 10.5px/14px var(--mono); letter-spacing: .08em; }
.cam-tray button .side { position: absolute; right: 6px; top: 6px; width: 20px; height: 20px; border-radius: 50%; background: ${AMBER}; color: #1B1307; font: 800 11.5px/20px var(--mono); text-align: center; }
.cam-tray button .cap { position: absolute; left: 6px; bottom: 6px; padding: 2px 8px; border-radius: 9999px; background: rgba(10, 11, 13, .78); color: #FFFFFF; font: 700 12px/17px var(--mono); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16); }
.cam-tray .how { flex: 1; min-width: 0; max-width: 150px; font: 500 14px/20px var(--font); color: #8E949B; }
/* the lens's hotspots as chips in the strip, and a line where a strip has no control */
.stage.camera > .dock.cam-spots { flex-direction: row; align-items: center; gap: 10px; padding: 12px 22px; justify-content: flex-start; }
.cam-spots .k { flex: none; margin-right: 6px; font: 700 13px/18px var(--mono); letter-spacing: .12em; color: #8E949B; }
.cam-spots button { display: inline-flex; align-items: center; gap: 9px; height: 46px; padding: 0 15px 0 9px; border-radius: 9999px; border: 1px solid #2E3339; background: rgba(255, 255, 255, .03); color: #E8E5DF; font: 600 15.5px/1 var(--font); cursor: pointer; white-space: nowrap; transition: border-color 150ms, background 150ms, transform 150ms var(--lift); }
.cam-spots button:hover { border-color: #6A5A3C; transform: translateY(-1px); }
.cam-spots button i { width: 28px; height: 28px; border-radius: 50%; background: ${AMBER}; color: #1B1307; font: 700 14px/28px var(--mono); font-style: normal; text-align: center; }
.cam-spots button.seen i { background: ${GREEN}; color: #0F150E; }
.cam-spots button.open { border-color: ${AMBER}; background: rgba(248, 169, 51, .1); }
.cam-spots .cam-switch { margin-left: auto; height: 46px; border-radius: 9999px; padding: 0 12px 0 18px; background: rgba(255, 255, 255, .03); box-shadow: inset 0 0 0 1px #2E3339; -webkit-backdrop-filter: none; backdrop-filter: none; }
.cam-spots .cam-switch[aria-pressed="true"] { box-shadow: inset 0 0 0 1.5px ${AMBER}; }
/* the measure's label on the lens, the opening's note */
.cam-caliper { position: absolute; z-index: 4; display: inline-flex; align-items: center; gap: 8px; margin: -19px 0 0 14px; height: 38px; padding: 0 14px 0 10px; border-radius: 9999px; background: rgba(12, 14, 17, .8); box-shadow: inset 0 0 0 1.5px rgba(248, 169, 51, .8), 0 0 18px rgba(248, 169, 51, .3); color: #FFFFFF; font: 700 18px/1 var(--mono); pointer-events: none; white-space: nowrap; transition: opacity 200ms; }
.cam-caliper svg { width: 20px; height: 20px; color: ${AMBER}; }
.cam-note { position: absolute; z-index: 4; right: 20px; bottom: 18px; display: inline-flex; align-items: center; gap: 10px; height: 44px; padding: 0 18px 0 10px; border-radius: 9999px; background: rgba(12, 14, 17, .78); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .14); color: #F1EEE8; font: 600 16px/1 var(--mono); pointer-events: none; white-space: nowrap; }
.cam-note b { color: ${AMBER}; }
.cam-note .cam-iris { width: 28px; height: 28px; }
.cam-note .drag { display: inline-flex; align-items: center; gap: 6px; margin-left: 6px; padding-left: 14px; border-left: 1px solid rgba(255, 255, 255, .16); color: #A3A9B0; font: 500 14px/1 var(--font); }
.cam-note .drag svg { width: 22px; height: 14px; }
/* the ring's readout, the view buttons */
.stage.camera .ringctl { display: none; }
.stage.camera .views { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
.stage.camera .views button { height: 42px; border: 1px solid #30353C; background: rgba(255, 255, 255, .03); color: #E8E5DF; font-size: 14px; }
.stage.camera .views button[aria-pressed="true"] { background: rgba(248, 169, 51, .12); border-color: ${AMBER}; box-shadow: inset 0 0 0 1px ${AMBER}; color: ${AMBER}; }
.stage.camera .celebrate svg.ribbon { width: 52px; height: 63px; }
.stage.camera .celebrate .trophy { display: none; }
.stage.camera .celebrate { gap: 16px; }
.stage.camera .celebrate .progress { flex: 1; }
.stage.camera .progress .row { display: grid; gap: 2px; color: #A3A9B0; font: 500 15px/20px var(--font); }
.stage.camera .progress .row .pct { font: 700 30px/34px var(--font); color: #FFFFFF; }
.stage.camera .progress .track2 { display: none; }
/* the shutter: a round button on the picture's right edge, the capture's blackout and its print */
.cam-shutter { position: absolute; z-index: 6; right: 22px; top: 50%; width: 84px; height: 84px; margin-top: -58px; padding: 0; border: 0; border-radius: 50%; cursor: pointer; background: radial-gradient(circle at 50% 35%, #FFC866, ${AMBER} 68%, #E08C0C); color: #2A1B05; display: grid; place-items: center; box-shadow: 0 0 0 5px rgba(12, 14, 17, .7), 0 0 0 6.5px rgba(248, 169, 51, .7), 0 0 30px rgba(248, 169, 51, .4), 0 14px 34px rgba(0, 0, 0, .55), inset 0 2px 3px rgba(255, 255, 255, .5); transition: transform 120ms var(--lift), box-shadow 160ms; }
.cam-shutter svg { width: 40px; height: 40px; }
.cam-shutter:hover { box-shadow: 0 0 0 5px rgba(12, 14, 17, .7), 0 0 0 7px #FFD27F, 0 0 40px rgba(248, 169, 51, .6), 0 14px 34px rgba(0, 0, 0, .55), inset 0 2px 3px rgba(255, 255, 255, .5); }
.cam-shutter:active, .cam-shutter.press { transform: scale(.92); }
.cam-shutter.armed { animation: cam-armed 1.6s ease-in-out infinite; }
@keyframes cam-armed { 50% { box-shadow: 0 0 0 5px rgba(12, 14, 17, .7), 0 0 0 9px rgba(126, 224, 139, .85), 0 0 44px rgba(126, 224, 139, .5), 0 14px 34px rgba(0, 0, 0, .55), inset 0 2px 3px rgba(255, 255, 255, .5); } }
.cam-shutter-label { position: absolute; z-index: 6; right: 12px; top: 50%; width: 104px; margin-top: 36px; text-align: center; font: 700 14.5px/18px var(--mono); letter-spacing: .12em; color: #FFC766; text-shadow: 0 1px 4px rgba(0, 0, 0, .9); pointer-events: none; }
.stage.camera .flash { background: #000; }
.stage.camera .flash.go { animation: cam-blackout 340ms ease-out; }
@keyframes cam-blackout { 0%, 42% { opacity: 1; } 100% { opacity: 0; } }
.cam-print { position: absolute; z-index: 7; left: 22px; bottom: 22px; width: 268px; padding: 10px 10px 12px; border-radius: 5px; background: linear-gradient(180deg, #F7F4EC, #ECE7DC); box-shadow: 0 20px 44px rgba(0, 0, 0, .55), 0 2px 0 rgba(255, 255, 255, .6) inset; color: #1D1B17; transform-origin: 20% 100%; }
.cam-print canvas { display: block; width: 248px; height: 143px; border-radius: 2px; background: #111; }
.cam-print .exif { margin-top: 9px; font: 600 12px/15px var(--mono); letter-spacing: .02em; color: #4C4840; }
.cam-print .verdict { display: flex; align-items: center; gap: 8px; margin-top: 5px; font: 650 15px/20px var(--font); }
.cam-print .stamp { margin-left: auto; padding: 2px 8px; border-radius: 4px; border: 1.5px solid currentColor; font: 800 11px/14px var(--mono); letter-spacing: .12em; transform: rotate(-6deg); }
.cam-print.ok .stamp { color: #2F7A3A; } .cam-print.no .stamp { color: #B2402F; }
.cam-print.in { animation: cam-print-in 700ms cubic-bezier(.2, .9, .25, 1.15) both; }
.cam-print.out { animation: cam-print-out 260ms ease-in both; }
@keyframes cam-print-in { 0% { opacity: 0; translate: 220px -60px; rotate: 14deg; scale: .5; } 60% { opacity: 1; } 100% { opacity: 1; translate: 0 0; rotate: -3deg; scale: 1; } }
@keyframes cam-print-out { to { opacity: 0; translate: -40px 30px; scale: .7; } }
.cam-print .x { position: absolute; right: -10px; top: -10px; width: 28px; height: 28px; padding: 0; border-radius: 50%; border: 0; background: #1B1E22; color: #E8E5DF; display: grid; place-items: center; cursor: pointer; box-shadow: 0 4px 10px rgba(0, 0, 0, .5); }
.cam-print .x svg { width: 12px; height: 12px; }
/* the picture in picture: the live viewfinder beside the lens; pressed, it opens large */
.cam-pip { position: absolute; z-index: 4; left: 20px; top: 18px; width: 268px; padding: 10px; border-radius: 16px; border: 1px solid rgba(255, 255, 255, .14); background: rgba(12, 14, 17, .8); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); box-shadow: 0 16px 36px rgba(0, 0, 0, .5); cursor: zoom-in; text-align: left; transition: width 260ms var(--lift), box-shadow 200ms; }
.cam-pip:hover { box-shadow: 0 0 0 1.5px ${AMBER}, 0 16px 36px rgba(0, 0, 0, .5); }
.cam-pip.big { width: 470px; cursor: zoom-out; z-index: 6; }
.cam-pip .cap svg { width: 15px; height: 15px; margin-left: 8px; vertical-align: -2px; color: #8E949B; }
.cam-pip .cap { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; padding: 0 3px; font: 700 13px/17px var(--mono); letter-spacing: .1em; color: #B9BEC5; }
.cam-pip .cap b { color: ${AMBER}; font-size: 14.5px; letter-spacing: .02em; }
.cam-pip .cap .rec { display: inline-flex; align-items: center; gap: 7px; }
.cam-pip .cap .rec::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #E24B3E; box-shadow: 0 0 8px rgba(226, 75, 62, .9); }
.cam-pip .frame { position: relative; border-radius: 9px; overflow: hidden; background: #050607; aspect-ratio: 988 / 570; }
.cam-pip canvas { display: block; width: 100%; height: 100%; }
.cam-pip .frame::after { content: ''; position: absolute; inset: 9px; background:
  linear-gradient(#fff, #fff) 0 0 / 14px 1.5px no-repeat, linear-gradient(#fff, #fff) 0 0 / 1.5px 14px no-repeat,
  linear-gradient(#fff, #fff) 100% 0 / 14px 1.5px no-repeat, linear-gradient(#fff, #fff) 100% 0 / 1.5px 14px no-repeat,
  linear-gradient(#fff, #fff) 0 100% / 14px 1.5px no-repeat, linear-gradient(#fff, #fff) 0 100% / 1.5px 14px no-repeat,
  linear-gradient(#fff, #fff) 100% 100% / 14px 1.5px no-repeat, linear-gradient(#fff, #fff) 100% 100% / 1.5px 14px no-repeat; opacity: .8; }
@media (prefers-reduced-motion: reduce) { .cam-print.in, .cam-shutter.armed, .stage.camera .pin-dot::after { animation: none; } }
:host([reduced-motion]) .cam-print.in, :host([reduced-motion]) .cam-shutter.armed, :host([reduced-motion]) .stage.camera .pin-dot::after { animation: none; }
`;

const ICON = {
  check: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.4l2.6 2.6L11 4.4"/></svg>',
  cross: '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 4l6 6M10 4l-6 6"/></svg>',
  close: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3l6 6M9 3l-6 6"/></svg>',
  arrows: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 6l-4 4 4 4M13 6l4 4-4 4M3 10h14"/></svg>',
  aperture: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><circle cx="20" cy="20" r="14.5"/><path d="M20 5.5l7.2 12.6M32.6 12.8l-7.3 12.5M32.5 27.3H18M20 34.5l-7.2-12.6M7.4 27.2l7.3-12.5M7.5 12.7H22"/></svg>',
  caliper: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5v10M17 5v10M5.5 10h9M7.5 7.5L5 10l2.5 2.5M12.5 7.5L15 10l-2.5 2.5"/></svg>',
  tap: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6V2.5H6M14 2.5h3.5V6M17.5 14v3.5H14M6 17.5H2.5V14"/><circle cx="10" cy="10" r="2.2" fill="currentColor" stroke="none"/></svg>',
  drag: '<svg viewBox="0 0 22 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7h18M6 3L2 7l4 4M16 3l4 4-4 4"/></svg>',
};

/**
 * An iris of nine blades as a small drawing, for a dark ground: brushed blades round an opening `open` (0 a pinhole …
 * 1 wide), its nine-sided hole turning a little as it closes, as the lens's does.
 */
export function camIris(open: number, size = 30): string {
  const o = Math.max(0, Math.min(1, open)), c = 16, R = 14.2, r = 1.6 + 10.2 * o, turn = (1 - o) * .35;
  const hole: string[] = [], seams: string[] = [];
  for (let i = 0; i < 9; i++) {
    const a = turn + i * 2 * Math.PI / 9, x = c + r * Math.cos(a), y = c + r * Math.sin(a);
    hole.push(`${x.toFixed(2)},${y.toFixed(2)}`);
    // each blade's edge runs on from its corner of the hole to the rim, tangent to the hole
    const t = a + Math.PI / 2 + .55, L = R * 1.2;
    seams.push(`M${x.toFixed(2)} ${y.toFixed(2)}L${(x + Math.cos(t) * L).toFixed(2)} ${(y + Math.sin(t) * L).toFixed(2)}`);
  }
  const id = `ci${Math.round(o * 1000)}`;
  return `<svg viewBox="0 0 32 32" class="cam-iris" width="${size}" height="${size}" aria-hidden="true"><defs><radialGradient id="${id}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#5A6069"/><stop offset="1" stop-color="#23272C"/></radialGradient><clipPath id="${id}c"><circle cx="${c}" cy="${c}" r="${R}"/></clipPath></defs><circle cx="${c}" cy="${c}" r="${R + 1.3}" fill="#0F1113" stroke="#8C9198" stroke-width="1"/><circle cx="${c}" cy="${c}" r="${R}" fill="url(#${id})"/><path d="${seams.join('')}" stroke="#14171A" stroke-width=".9" clip-path="url(#${id}c)"/><polygon points="${hole.join(' ')}" fill="#FFF3D9"/><circle cx="${c}" cy="${c}" r="${Math.max(.5, r * .55).toFixed(2)}" fill="#FFFFFF" opacity=".55"/></svg>`;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, html?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e;
};
const esc = (s: string) => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
const degText = (d: number) => `${d < 10 ? Math.round(d * 10) / 10 : Math.round(d)}°`;
const evText = (e: number) => `${e > 0 ? '+' : e < 0 ? '−' : ''}${Math.abs(e).toFixed(1)} EV`;

/** What the camera chrome asks of the player. */
export interface CameraHandlers {
  knob(name: string, index: number): void;
  redraw(): void;
  pin(id: string): void;
  /** How far in front of the camera what a point of the picture shows is (null: nothing there, the sky). */
  depthAt?(x: number, y: number): number | null;
  /** How far in front of the camera a part's named point is. */
  depthOf?(on: string, anchor: string): number | null;
  /** The optics' focus as the picture has it now. */
  focusNow?(): number;
  /** A step's view as a photo: the knobs at these stops (the others at their starts), the focus where given. */
  shotAt?(step: string, knobs: Record<string, number>, focus?: number): HTMLCanvasElement | null;
  saved?(): void;
  beep?(): void;
  /** The step's reticles as they read now; where one is on the picture; all of them read again. */
  reticles?(): { r: Reticle; state: string; good: boolean }[];
  reticleAt?(r: Reticle): [number, number] | null;
  retick?(): void;
}

type Shot = NonNullable<State['shots']>[number];
const shotKey = (s: Shot) => `${s.step}|${Object.entries(s.knobs).sort().map(([k, v]) => `${k}${v}`).join(',')}|${s.focus ? Math.round(s.focus) : ''}`;

export class CameraChrome {
  private step: Step | null = null;
  private state: State | null = null;
  private knobs: Record<string, number> = {};
  private hud: HTMLElement | null = null;
  private tele: HTMLElement | null = null;
  private tip: HTMLElement | null = null;
  private tipKind = '';
  private tipTimer = 0;
  private switches: { knob: string; el: HTMLButtonElement }[] = [];
  private af: { el: HTMLElement; on: string; anchor: string } | null = null;
  private histo: { box: HTMLElement; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; l: HTMLElement; r: HTMLElement; small: HTMLCanvasElement; sctx: CanvasRenderingContext2D; at: number } | null = null;
  private pip: { root: HTMLElement; canvas: HTMLCanvasElement; stop: HTMLElement } | null = null;
  private print: HTMLElement | null = null;
  private shutter: HTMLButtonElement | null = null;
  private checks: { el: HTMLElement; text: HTMLElement; icon: HTMLElement }[] = [];
  private dial: HTMLElement | null = null;
  private caliper: { el: HTMLElement; text: HTMLElement; readout: HTMLElement | null } | null = null;
  private note: HTMLElement | null = null;
  private target: { canvas: HTMLCanvasElement; full: HTMLCanvasElement | null; ghost: HTMLCanvasElement | null } | null = null;
  private film: HTMLElement | null = null;
  private wipe: { el: HTMLElement; place(x: number): void; x: number } | null = null;
  private folio: { shots: Shot[]; pick: [number, number]; turn: number; a: HTMLCanvasElement; b: HTMLCanvasElement; tray: HTMLElement; sides: [HTMLElement, HTMLElement] } | null = null;
  private peekEl: { el: HTMLElement; canvas: HTMLCanvasElement; x: number; y: number; timer: number } | null = null;
  private viewer: HTMLElement | null = null;
  private hint: HTMLElement | null = null;
  private spots: Map<string, HTMLButtonElement> = new Map();
  private extra: HTMLElement[] = [];
  private lockTimer = 0;
  /** The focus the learner set by a tap: eased from where it was, the focus point where they tapped. */
  private focus: { from: number; to: number; t0: number; at: [number, number] } | null = null;
  /** The camera has come to rest on this step (depths are this view's). */
  private rested = false;
  /** Photos to draw once the camera rests, one a frame (each draws the stage elsewhere and back). */
  private jobs: (() => void)[] = [];
  /** Photos already drawn, small, by what made them. */
  private thumbs = new Map<string, HTMLCanvasElement>();
  /** The picture in picture is to be drawn again (a knob moved, the step opened). */
  pipDue = false;

  constructor(private readonly stage: HTMLElement, private readonly view: HTMLElement, private readonly lesson: Lesson, private readonly on: CameraHandlers) {}

  private get spec(): NonNullable<Lesson['camera']> { return this.lesson.camera ?? {}; }
  private get knobName() { return this.spec.knob ?? Object.keys(this.lesson.knobs)[0]; }
  private get modeKnob() { const m = this.spec.mode; return m && this.lesson.knobs[m] ? m : null; }
  /** Manual: the shutter locked, so the picture's brightness follows the stops. */
  private get manual() { const m = this.modeKnob; return m ? (this.knobs[m] ?? 0) > 0 : !!this.step?.meter; }
  private get zero() { const k = this.lesson.knobs[this.knobName], z = k?.stops.indexOf(this.spec.zero ?? this.step?.meter?.zero ?? '') ?? -1; return z >= 0 ? z : 4; }
  /** The exposure now, in stops from balanced: 0 while the camera compensates (A). */
  ev(): number { return this.manual ? this.zero - (this.knobs[this.knobName] ?? 0) : 0; }
  private stopNow() { return this.lesson.knobs[this.knobName]?.stops[this.knobs[this.knobName] ?? 0] ?? ''; }
  private noteOf(i: number) { return (this.lesson.knobs[this.knobName]?.notes?.[i] ?? '').replace(/\s*opening$/, ''); }

  /** A step shown (its panels already in the view): what the camera chrome adds to it. */
  show(step: Step, state: State, passed: boolean, layer: HTMLElement[]) {
    this.dispose();
    this.step = step; this.state = state; this.knobs = { ...state.knobs }; this.layer = layer; this.rested = false; this.focus = null;
    const v = STAGE.view;
    for (const [k, n] of [['vx', v.x], ['vy', v.y], ['vw', v.w], ['vh', v.h]] as const) this.stage.style.setProperty(`--${k}`, `${n}px`);
    // the reading panel, the strip of controls and the way on have their own places on the card, beside the picture
    for (const e of layer) if (e.matches('.panel, .dock, .continue, .actions')) this.stage.append(e);
    const panel = this.one('.panel'), before = () => panel?.querySelector('.hint-toggle, .status') ?? null;
    this.view.classList.toggle('focusable', !!step.tapFocus);
    if (panel && (step.meter || step.checks || step.target || step.film)) panel.classList.add('tight');
    if (panel && step.checks) panel.classList.add('checks');
    // a step with nothing to pass says so; a second line under the task: what to try next
    const kick = panel?.querySelector('.kicker'); if (kick && !step.goal) kick.textContent = 'Try this';
    if (step.also && panel) { panel.classList.add('also'); const a = el('p', 'cam-also', `<b>THEN EXPLORE</b>${esc(step.also)}`); panel.insertBefore(a, before()); }
    // the scale's ends: iris drawings, wide open on the left and closed down on the right
    this.all('.scale').forEach(s => {
      const ends = [...s.children].filter(c => c.tagName === 'SPAN' && c.querySelector('svg.iris'));
      if (ends[0]) ends[0].innerHTML = camIris(1, 34);
      if (ends[1]) ends[1].innerHTML = camIris(.06, 34);
    });
    // a capture step: the shutter on the picture's right edge, in place of the task row's button
    const capGoal = !!step.goal && (step.goal.kind === 'equals' || step.goal.kind === 'range') && !!step.goal.capture;
    if (capGoal) {
      const cap = this.one<HTMLButtonElement>('.capture');
      if (cap) cap.style.display = 'none';
      const b = this.shutter = el('button', 'cam-shutter', ICON.aperture) as HTMLButtonElement;
      b.type = 'button'; b.setAttribute('aria-label', 'Capture: press the shutter');
      b.onclick = () => { b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 140); this.onCapture?.(); };
      const label = el('span', 'cam-shutter-label', 'CAPTURE');
      this.view.append(b, label); this.extra.push(b, label);
    }
    // over the picture's top right: the step's switches (aids), and the viewfinder's telemetry
    const numbered = (step.pins ?? []).filter(id => this.lesson.pins?.[id]?.n !== undefined);
    const hud = this.hud = el('div', 'cam-hud'); this.view.append(hud); this.extra.push(hud);
    const mkSwitch = (sw: NonNullable<Step['switches']>[number]) => {
      const b = el('button', 'cam-switch', `<span>${esc(sw.label)}</span><i></i>`) as HTMLButtonElement;
      b.type = 'button';
      b.onclick = () => { const k = this.lesson.knobs[sw.knob]; if (k) this.on.knob(sw.knob, (this.knobs[sw.knob] ?? 0) > 0 ? 0 : k.stops.length - 1); };
      this.switches.push({ knob: sw.knob, el: b });
      return b;
    };
    if (!numbered.length) for (const sw of step.switches ?? []) hud.append(mkSwitch(sw));
    if (step.viewfinder) {
      this.tele = el('div', 'cam-tele'); this.tele.setAttribute('role', 'group'); this.tele.setAttribute('aria-label', 'Camera settings');
      hud.append(this.tele);
      this.tele.addEventListener('click', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-k]'); if (b) this.teleTap(b.dataset.k!); });
      this.tip = el('div', 'cam-tip'); this.tip.hidden = true; this.tip.setAttribute('role', 'status');
      this.view.append(this.tip); this.extra.push(this.tip);
      const e = el('div', 'cam-af', '<svg viewBox="0 0 72 50"><path d="M0 14V0h16M56 0h16v14M72 36v14H56M16 50H0V36"/></svg>');
      this.view.append(e); this.extra.push(e);
      this.af = { el: e, on: step.af?.on ?? '', anchor: step.af?.anchor ?? '' };
      if (step.tapFocus) { this.hint = el('div', 'cam-taphint', `${ICON.tap}<span>Click anything to focus on it</span>`); this.view.append(this.hint); this.extra.push(this.hint); }
    }
    // the reference to match, at the panel's head
    if (step.target && panel) {
      const box = el('div', 'cam-target'), frame = el('div', 'frame'), canvas = el('canvas');
      canvas.width = 660; canvas.height = Math.round(660 * v.h / v.w);
      frame.append(canvas); box.append(el('div', 'k', esc(step.target.label ?? 'TARGET REFERENCE')), frame);
      if (step.target.caption) box.append(el('p', undefined, esc(step.target.caption)));
      box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'The reference photo to match');
      panel.prepend(box);
      this.target = { canvas, full: null, ghost: null };
      // the reference laid over the left half of the live picture, at its own size (side by side, blur against blur)
      if (step.target.ghost) { const g = el('div', 'cam-ghost'), gc = this.target.ghost = el('canvas'); g.append(gc, el('span', 'l', 'TARGET'), el('span', 'r', 'LIVE')); g.style.display = 'none'; g.setAttribute('aria-hidden', 'true'); this.view.append(g); this.extra.push(g); }
      this.jobs.push(() => this.drawTarget());
    }
    // the step's live checks
    if (step.checks?.length && panel) {
      const box = el('div', 'cam-checks'); box.setAttribute('role', 'status');
      for (const _c of step.checks) { const row = el('div', 'cam-check'), icon = el('span'), text = el('span'); row.append(icon, text); box.append(row); this.checks.push({ el: row, text, icon }); }
      panel.insertBefore(box, before());
    }
    // the shutter dial
    if (step.sweep && panel) { this.dial = el('div', 'cam-sweep'); this.dial.setAttribute('role', 'img'); panel.insertBefore(this.dial, before()); }
    // the light meter in the panel: the picture's histogram over it, a balanced zone round its 0
    const meter = this.one('.meter');
    if (meter && panel) {
      panel.insertBefore(meter, before());
      const sc = meter.querySelector<HTMLElement>('.scale-ev'), labs = [...meter.querySelectorAll<HTMLElement>('.lab')], zeroLab = labs.find(l => l.textContent === '0');
      if (sc && zeroLab) { const z = el('span', 'zone'), n = this.lesson.knobs[this.knobName]?.stops.length ?? 9, w = 100 / (n - 1); z.style.left = `calc(${zeroLab.style.left} - ${w * (step.checks ? 1.5 : .5)}%)`; z.style.width = `${w * (step.checks ? 3 : 1)}%`; sc.prepend(z); }
      const box = el('div', 'cam-histo'), canvas = el('canvas'), l = el('span', 'clip l'), r = el('span', 'clip r');
      canvas.width = 640; canvas.height = 184;
      box.append(canvas, l, r, el('i', undefined, 'HISTOGRAM'), el('em', undefined, 'ZEBRA ON'), el('u', 'd', 'DARK'), el('u', 'b', 'BRIGHT'));
      box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'The picture\'s histogram: its tones from dark on the left to bright on the right');
      const zeb = step.switches?.find(s2 => /zebra/i.test(s2.knob));
      if (zeb) { box.classList.add('tap'); box.title = 'Show what is clipped'; box.onclick = () => this.on.knob(zeb.knob, (this.knobs[zeb.knob] ?? 0) > 0 ? 0 : 1); }
      meter.prepend(box);
      const small = el('canvas'); small.width = 160; small.height = 92;
      this.histo = { box, canvas, ctx: canvas.getContext('2d')!, l, r, small, sctx: small.getContext('2d', { willReadFrequently: true })!, at: 0 };
    }
    // the filmstrip: the keepers so far
    if (step.film && panel) { this.film = el('div', 'cam-film'); panel.insertBefore(this.film, before()); this.drawFilm(); }
    // the picture in picture: the photo through the lens, live, beside the lens itself; pressed, it opens large
    const pip = step.pip;
    if (pip) {
      const root = el('button', 'cam-pip'), frame = el('div', 'frame'), canvas = el('canvas'), stop = el('b');
      (root as HTMLButtonElement).type = 'button';
      root.setAttribute('aria-label', 'The viewfinder: the photo through the lens at the stop the ring is on. Press to enlarge.');
      frame.append(canvas);
      const cap2 = el('div', 'cap'); cap2.append(el('span', 'rec', `${esc(pip.label ?? 'VIEWFINDER')}<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h4v4M13.5 2.5l-4.5 4.5M6.5 13.5h-4v-4M2.5 13.5l4.5-4.5"/></svg>`), stop);
      root.append(cap2, frame);
      root.onclick = () => { root.classList.toggle('big'); this.pipDue = true; this.on.redraw(); };
      this.view.append(root); this.extra.push(root);
      this.pip = { root, canvas, stop };
      this.pipDue = true;
    }
    // the measure across the opening: its label on the lens, the dock's readout as its switch
    if (step.caliper) {
      const c = step.caliper, lab = el('div', 'cam-caliper', `${ICON.caliper}<span></span>`), readout = this.one('.readout');
      lab.style.display = 'none';
      this.view.append(lab); this.extra.push(lab);
      if (readout) {
        readout.classList.add('tap'); readout.setAttribute('role', 'button'); readout.setAttribute('tabindex', '0'); readout.title = 'Measure the opening';
        const toggle = () => this.on.knob(c.knob, (this.knobs[c.knob] ?? 0) > 0 ? 0 : 1);
        readout.onclick = toggle; readout.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } };
      }
      this.caliper = { el: lab, text: lab.lastElementChild as HTMLElement, readout };
    }
    // a knob dragged across a part: the stop's note over the picture
    if (step.scrub?.note) { this.note = el('div', 'cam-note'); this.view.append(this.note); this.extra.push(this.note); }
    // numbered hotspots: chips in the strip, with the step's switches
    if (numbered.length && !this.one('.dock')) {
      const dock = el('div', 'dock cam-spots');
      for (const id of numbered) {
        const pin = this.lesson.pins![id], b = el('button', undefined, `<i>${pin.n}</i><span>${esc(pin.text)}</span>`) as HTMLButtonElement;
        b.type = 'button'; b.onclick = () => this.on.pin(id);
        dock.append(b); this.spots.set(id, b);
      }
      for (const sw of step.switches ?? []) dock.append(mkSwitch(sw));
      this.stage.append(dock); this.extra.push(dock);
    }
    if (step.portfolio) this.makeFolio(step);
    // the ending's progress beside its ribbon; a sandbox's views in the panel, not under the scale
    const cel = this.one('.celebrate'), prog = this.one('.progress'); if (cel && prog) cel.append(prog);
    const views = this.one('.views'); if (views && panel) { const k = el('p', 'kicker', 'VIEWS'); panel.insertBefore(k, before()); panel.insertBefore(views, before()); }
    for (const [n, i] of Object.entries(this.knobs)) this.knob(n, i);
    queueMicrotask(() => this.markPins());
    // a step passed before and opened at a stop its task no longer holds: its success folds at once (it would say "f/4"
    // over a picture at f/1.4)
    if (passed) this.sync();
    this.on.redraw();
  }
  /** Capture pressed (the player's: the shutter's sound, the task judged, the print). */
  onCapture: (() => void) | null = null;

  /** Whether the knobs now still do what a knob goal asked (a stop, a range); true for any other goal. */
  private holds(step: Step, knobs: Record<string, number>): boolean {
    const g = step.goal;
    if (!g || (g.kind !== 'equals' && g.kind !== 'range')) return true;
    const k = this.lesson.knobs[g.knob], i = knobs[g.knob] ?? 0;
    if (!k) return true;
    if (g.kind === 'equals') return k.stops[i] === g.value;
    const a = k.stops.indexOf(g.from), b = k.stops.indexOf(g.to);
    return i >= Math.min(a, b) && i <= Math.max(a, b);
  }

  /** The step's own elements (its panels, dock and cards), not the last step's that are still sliding out. */
  private layer: HTMLElement[] = [];
  private all<T extends HTMLElement = HTMLElement>(sel: string): T[] { return this.layer.flatMap(e => [...(e.matches(sel) ? [e as T] : []), ...e.querySelectorAll<T>(sel)]); }
  private one<T extends HTMLElement = HTMLElement>(sel: string): T | null { return this.all<T>(sel)[0] ?? null; }

  /** A card that waited for the task, shown now. */
  cardShown(card: HTMLElement) { if (!this.layer.includes(card)) this.layer.push(card); }

  // ---- the telemetry: what each number is, said when it is pressed; the mode switched where the step allows

  private drawTele() {
    const step = this.step, t = this.tele;
    if (!t || !step) return;
    const sp = this.spec, i = this.knobs[this.knobName] ?? 0, m = this.manual, ev = this.ev();
    const shutter = m ? sp.locked ?? '1/250' : sp.shutter?.[i] ?? '1/250';
    t.innerHTML = `<button type="button" data-k="mode" class="mode${step.modes ? ' can' : ''}" aria-label="Exposure mode: ${m ? 'Manual' : 'Aperture priority'}">${m ? 'M' : 'A'}</button>`
      + `<button type="button" data-k="focal">${esc(sp.focal ?? '50mm')}</button><button type="button" data-k="stop" class="fs">${esc(this.stopNow())}</button><button type="button" data-k="shutter">${esc(shutter)}s</button>`
      + `<button type="button" data-k="iso">ISO ${sp.iso ?? 100}</button><button type="button" data-k="ev" class="ev${ev > 0 ? ' plus' : ev < 0 ? ' minus' : ''}${Math.abs(ev) >= 2 ? ' bad' : ''}">${evText(ev)}</button>`;
    if (this.tipKind) { t.querySelector(`[data-k="${this.tipKind}"]`)?.classList.add('open'); this.tipShow(this.tipKind, false); }
  }
  private teleTap(kind: string) {
    const step = this.step, mk = this.modeKnob;
    if (kind === 'mode' && step?.modes && mk) { this.tipKind = kind; this.on.knob(mk, this.manual ? 0 : 1); this.tipShow(kind, true); return; }
    if (this.tipKind === kind && this.tip && !this.tip.hidden) { this.tipHide(); return; }
    this.tipShow(kind, true);
  }
  private tipShow(kind: string, arm: boolean) {
    const tip = this.tip, sp = this.spec;
    if (!tip) return;
    const i = this.knobs[this.knobName] ?? 0, m = this.manual, stop = this.stopNow(), mm = this.noteOf(i), ev = this.ev(), locked = sp.locked ?? '1/250', sh = sp.shutter?.[i] ?? locked;
    const said: Record<string, [string, string]> = {
      mode: m ? ['M · Manual', `The shutter stays locked at ${locked}s, so the aperture alone changes the brightness.${this.step?.modes ? ' Press again for A.' : ''}`]
        : ['A · Aperture priority', `You choose the f-stop; the camera adjusts the shutter speed to hold the brightness steady.${this.step?.modes ? ' Press again for M.' : ''}`],
      focal: ['Focal length', `${sp.focal ?? '50mm'} is this lens. The f-number divides it: 50 ÷ ${stop.replace('f/', '')} = a ${mm} opening.`],
      stop: ['Aperture', `${stop}: a ${mm} opening. A smaller f-number is a wider hole.`],
      shutter: m ? ['Shutter speed · locked', `Held at ${locked}s in Manual, so it cannot make up for the aperture. It has its own lesson next.`]
        : ['Shutter speed · auto', `${sh}s: the camera chose it to balance ${stop}. Each stop you close down, it holds the shutter open twice as long.`],
      iso: ['ISO', `The sensor's sensitivity, fixed at ${sp.iso ?? 100} through this lesson so that only the aperture is at work.`],
      ev: m ? ['Exposure', ev === 0 ? `Balanced at ${stop}. Each full stop of aperture is 1 EV: double or half the light.` : `${evText(ev)}: ${2 ** Math.abs(ev)} times ${ev > 0 ? 'more' : 'less'} light than balanced. Each full stop is 1 EV.`]
        : ['Exposure', 'Holding at 0.0 EV: as you change the aperture, the camera changes the shutter speed the other way.'],
    };
    const [title, text] = said[kind] ?? ['', ''];
    if (!title) return;
    this.tipKind = kind;
    tip.innerHTML = `<b>${esc(title)}</b>${esc(text)}`; tip.hidden = false;
    this.tele?.querySelectorAll('button').forEach(b => b.classList.toggle('open', b.dataset.k === kind));
    if (arm) { clearTimeout(this.tipTimer); this.tipTimer = setTimeout(() => this.tipHide(), 7000); }
  }
  private tipHide() { clearTimeout(this.tipTimer); this.tipKind = ''; if (this.tip) this.tip.hidden = true; this.tele?.querySelectorAll('button').forEach(b => b.classList.remove('open')); }

  /** A knob's stop, known before the step's tools read it (the meter asks for the exposure in the mode it is now). */
  hold(name: string, index: number) { this.knobs[name] = index; }
  /** A knob's stop, shown: the telemetry, the switches, the measure, the checks, the picture in picture's stop. */
  knob(name: string, index: number) {
    this.knobs[name] = index;
    const step = this.step;
    if (!step) return;
    for (const s of this.switches) if (s.knob === name) s.el.setAttribute('aria-pressed', String(index > 0));
    if (this.histo && /zebra/i.test(name)) this.histo.box.classList.toggle('zebra', index > 0);
    if (this.target?.ghost && step.target?.ghost === name) this.target.ghost.parentElement!.style.display = index > 0 ? '' : 'none';
    const i = this.knobs[this.knobName] ?? 0;
    this.drawTele();
    if (this.caliper && step.caliper) {
      const on = (this.knobs[step.caliper.knob] ?? 0) > 0;
      this.caliper.text.textContent = this.noteOf(i);
      this.caliper.el.dataset.on = on ? '1' : '';
      const r = this.caliper.readout;
      if (r) { r.classList.toggle('on', on); r.setAttribute('aria-pressed', String(on)); if (!r.querySelector('.cal')) r.insertAdjacentHTML('beforeend', ICON.caliper.replace('<svg ', '<svg class="cal" ')); }
    }
    if (this.note) { const n = this.lesson.knobs[this.knobName]?.stops.length ?? 9; this.note.innerHTML = `${camIris(Math.pow(2, -i * 8 / Math.max(1, n - 1) / 2), 28)}<span>Opening <b>${esc(this.noteOf(i))}</b></span><span class="drag">${ICON.drag}drag across the lens</span>`; }
    if (this.pip) { this.pip.stop.textContent = this.stopNow(); this.pipDue = true; }
    this.drawChecks();
    if (name === this.knobName || name === this.modeKnob) this.sync();
  }

  /** The learner turned a knob themselves: a task passed before folds to a quiet badge (the picture may no longer show it). */
  input(stepPassed: boolean) {
    // a reference wiped over the last shot goes: the picture is live again for the next try
    if (this.wipe && !this.folio) { this.wipe.el.remove(); this.wipe = null; this.view.classList.remove('wiping'); }
    if (this.print) { const p = this.print; this.print = null; p.classList.add('out'); setTimeout(() => p.remove(), 260); this.view.classList.remove('printing'); }
    // a stop's or a range's success follows the knob both ways (sync); any other task's folds once the hand moves on
    if (!stepPassed || this.knobGoal()) return;
    this.settle(true);
  }
  private knobGoal() { const g = this.step?.goal; return !!g && (g.kind === 'equals' || g.kind === 'range'); }
  /** The success folded to a quiet "Step complete" (true), or its own words back (false). */
  private settle(on: boolean) {
    const st = this.one('.status.pass');
    if (!st) return;
    if (on && !st.classList.contains('settled')) st.dataset.said = st.innerHTML;
    if (on) { st.classList.add('settled'); st.innerHTML = `<span class="mark">${ICON.check}</span><span>${esc(this.targetText() ?? 'Step complete')}</span>`; }
    else if (st.classList.contains('settled') && st.dataset.said !== undefined) { st.classList.remove('settled'); st.innerHTML = st.dataset.said; }
  }
  /** "Step complete · now f/8": what a passed stop or range asked is no longer what the picture shows. */
  private targetText(): string | null {
    const g = this.step?.goal;
    if (!g || (g.kind !== 'equals' && g.kind !== 'range')) return null;
    return `Step complete · now ${this.stopNow()}`;
  }
  private sync() { if (this.step && this.knobGoal() && this.one('.status.pass')) this.settle(!this.holds(this.step, this.knobs)); }

  // ---- focus: a tap on the picture focuses there; how sharp a point is, from its depth, the focus and the stop

  private focusAt(now = performance.now()): number {
    const f = this.focus;
    if (!f) return this.on.focusNow?.() ?? 0;
    const k = Math.min(1, (now - f.t0) / 260), e = k * k * (3 - 2 * k);
    // eased as a lens focuses: evenly in 1 / distance, not in distance
    return 1 / (1 / f.from + (1 / f.to - 1 / f.from) * e);
  }
  /** The channels the camera chrome holds over the take's: the focus the learner tapped for. */
  owned(now: number): { owned: [string, string, number][]; moving: boolean } | null {
    const f = this.focus, at = this.spec.focus;
    if (!f || !at) return null;
    const [node, ch] = at.split('.');
    return { owned: [[node, ch, this.focusAt(now)]], moving: now - f.t0 < 260 };
  }
  /** A tap on the picture: the camera focuses on what is there. True when it took the tap. */
  tap(x: number, y: number): boolean {
    const step = this.step;
    if (!step?.tapFocus || !this.rested || !this.af) return false;
    const z = this.on.depthAt?.(x, y), from = this.focusAt() || 300;
    // (a tap beside a subject's own mark takes it, as a camera's focus does: two brackets never cross its label)
    const near = this.on.reticles?.().map(q => this.on.reticleAt?.(q.r)).find(p => p && Math.hypot(p[0] - x, p[1] - y) < 90);
    if (near) [x, y] = near;
    this.focus = { from, to: Math.max(40, z ?? 60000), t0: performance.now(), at: [x, y] };
    this.hint?.classList.add('gone');
    this.on.beep?.();
    const e = this.af.el;
    e.classList.remove('lock'); e.classList.add('on'); e.style.display = ''; e.style.left = `${x}px`; e.style.top = `${y}px`;
    clearTimeout(this.lockTimer);
    this.lockTimer = setTimeout(() => { e.classList.add('lock'); this.on.retick?.(); this.drawChecks(); this.lockTimer = setTimeout(() => e.classList.remove('lock'), 900); }, 270);
    this.on.redraw();
    return true;
  }
  /** How sharp a reticle's point is in the picture now: its circle of confusion against what still reads sharp. */
  sharpness(r: Reticle): 'sharp' | 'soft' | 'blurred' | null {
    const sp = this.spec, z = this.on.depthOf?.(r.on, r.anchor);
    if (z == null || !(z > 0) || !this.rested || !this.step?.viewfinder) return null;
    const k = this.lesson.knobs[this.knobName], i = this.knobs[this.knobName] ?? 0, f = this.focus ? this.focus.to : this.on.focusNow?.() ?? 0;
    if (!k || !(f > 0)) return null;
    const blur = Math.pow(2, -i * 8 / Math.max(1, k.stops.length - 1) / 2);
    const c = (sp.coc ?? .024) * blur * Math.max(Math.abs(1 - f / z) - (sp.band ?? .09), 0);
    return c <= (sp.sharp ?? .0025) ? 'sharp' : c >= (sp.blurred ?? .006) ? 'blurred' : 'soft';
  }
  /** A reticle's label pressed: a loupe over its point for a moment, twice as large. */
  peek(r: Reticle) {
    const at = this.on.reticleAt?.(r);
    if (!at) return;
    if (this.peekEl) { clearTimeout(this.peekEl.timer); this.peekEl.el.remove(); }
    const box = el('div', 'cam-peek'), canvas = el('canvas');
    box.append(canvas, el('span', undefined, '2×'));
    box.style.left = `${at[0]}px`; box.style.top = `${at[1]}px`;
    this.view.append(box); this.extra.push(box);
    const p = this.peekEl = { el: box, canvas, x: at[0], y: at[1], timer: setTimeout(() => { box.classList.add('out'); setTimeout(() => { box.remove(); if (this.peekEl === p) this.peekEl = null; }, 200); }, 2800) };
    this.on.redraw();
  }

  // ---- the step's checks, and what a capture is judged by besides its stop

  private checkStates(): { ok: boolean; text: string; miss?: string }[] {
    const rs = this.on.reticles?.() ?? [], ev = this.ev();
    return (this.step?.checks ?? []).map(c => {
      let ok = true, why = c.no;
      if (c.reticles) ok = c.reticles.every(l => rs.find(x => x.r.label === l)?.good ?? true);
      if (c.ev) { ok = ev >= c.ev[0] && ev <= c.ev[1]; if (!ok) why = (ev > c.ev[1] ? c.over : c.under) ?? c.no; }
      if (c.sweep && this.step?.sweep) ok = this.turned() <= this.step.sweep.max + .01;
      const fill = (t: string) => t.replace(/\{ev\}/g, evText(ev)).replace(/\{shutter\}/g, `${this.shutterNow()} s`).replace(/\{deg\}/g, degText(this.turned()));
      return { ok, text: fill(ok ? c.ok : why), ...(!ok && c.miss && { miss: fill(c.miss) }) };
    });
  }
  private shutterNow() { const sp = this.spec, locked = sp.locked ?? '1/250'; return this.manual ? locked : sp.shutter?.[this.knobs[this.knobName] ?? 0] ?? locked; }
  /** How far the step's spinning thing turns while the shutter is open (degrees). */
  private turned(): number {
    const [a, b] = this.shutterNow().split('/').map(Number);
    return (this.step?.sweep?.turns ?? 0) * 360 * (b ? a / b : a);
  }
  private drawDial() {
    const d = this.dial, sw = this.step?.sweep;
    if (!d || !sw) return;
    const deg = this.turned(), n = sw.blades ?? 4, ok = deg <= sw.max + .01, P = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(2)} ${(-Math.cos(a) * r).toFixed(2)}`, t = Math.min(359.9, deg) * Math.PI / 180;
    const blades = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return `<path class="blade" d="M0 0L${P(a, 41)}L${P(a + .62, 33)}Z"/>`; }).join('');
    d.classList.toggle('ok', ok);
    d.innerHTML = `<svg viewBox="-52 -52 104 104"><circle class="disc" r="49"/>${blades}<path class="arc" d="M0 0L${P(0, 41)}A41 41 0 ${t > Math.PI ? 1 : 0} 1 ${P(t, 41)}Z"/><circle class="pin" r="4"/></svg>`
      + `<div><b>${degText(deg)}</b><span>${esc(sw.name ?? 'It')} turns this far in ${esc(this.shutterNow())} s, while the shutter is open.</span></div>`;
    d.setAttribute('aria-label', `${sw.name ?? 'It'} turns ${degText(deg)} while the shutter is open for ${this.shutterNow()} of a second.`);
  }
  private drawChecks() {
    this.drawDial();
    const st = this.checkStates();
    st.forEach((c, i) => {
      const row = this.checks[i], src = this.step!.checks![i];
      if (!row) return;
      row.el.classList.toggle('ok', c.ok); row.icon.innerHTML = c.ok ? ICON.check : ICON.cross;
      row.text.innerHTML = `<b>${esc(src.label)}:</b> ${esc(c.text.charAt(0).toUpperCase() + c.text.slice(1))}`;
    });
    if (this.shutter && this.step?.checks) this.shutter.classList.toggle('armed', st.length > 0 && st.every(c => c.ok));
  }
  /** Why a capture at a stop its task accepts still fails (a check not holding, a reticle not as wanted); null when nothing does. */
  veto(inRange = true): string | null {
    const s = this.step;
    if (!s) return null;
    if (s.checks) {
      // "Light is fine, but cabins not sharp yet."
      const st = this.checkStates(), bad = st.filter(c => !c.ok).map(c => c.text), fine = st.map((c, i) => c.ok ? s.checks![i].label : '').filter(Boolean);
      if (!bad.length) return null;
      // (checks with a sentence of their own say it, one after another)
      const said = st.filter(c => !c.ok).map(c => c.miss);
      if (said.every(Boolean)) return said.join(' ');
      const list = bad.join(' and ');
      return fine.length ? `${fine.join(' and ')} is fine, but ${list}.` : `Not yet: ${list}.`;
    }
    const rs = this.on.reticles?.() ?? [], subject = rs.find(x => x.r.anchor === s.af?.anchor);
    // the subject the camera was focused on has gone soft: the focus was moved off it
    if (subject && !subject.good && (subject.r.want ?? 'sharp') === 'sharp') return `${subject.r.label} is ${subject.state}: click it to put the focus back on it.`;
    // (at a stop the task does not take, the step's own words say which way to turn)
    if (!inRange) return null;
    for (const { r, state, good } of rs) {
      if (good) continue;
      return (r.want ?? 'sharp') === 'sharp' ? `${r.label}: ${state}. Check where the focus is${subject ? `: click the ${subject.r.label.toLowerCase()} to refocus` : ''}.` : `${r.label}: still ${state === 'sharp' ? 'sharp' : 'too clear'}. Check where the focus is.`;
    }
    return null;
  }
  /** The settings a print carries: the lens, the stop, the shutter as the mode has it, the ISO. */
  exifLine(): string {
    const sp = this.spec, i = this.knobs[this.knobName] ?? 0;
    return `${sp.focal ?? '50mm'} · ${this.stopNow()} · ${this.manual ? sp.locked ?? '1/250' : sp.shutter?.[i] ?? '1/250'}s · ISO ${sp.iso ?? 100}`;
  }

  // ---- photos: the keepers (drawn again from their settings), the filmstrip, the reference, the portfolio

  /** The photo the camera would take now, as its settings: the stop, the mode, the focus the learner set. */
  shotNow(step: Step): Shot {
    const knobs: Record<string, number> = { [this.knobName]: this.knobs[this.knobName] ?? 0 };
    if (this.modeKnob) knobs[this.modeKnob] = this.manual ? 1 : 0;
    return { step: step.id, knobs, ...(this.focus && { focus: this.focus.to }), ok: true };
  }
  /** A photo's small picture: at once when it was drawn before, else empty and drawn once the camera rests. */
  private thumbOf(shot: Shot): HTMLCanvasElement {
    const key = shotKey(shot), had = this.thumbs.get(key), c = el('canvas'), v = STAGE.view;
    c.width = 480; c.height = Math.round(480 * v.h / v.w);
    const put = (src: HTMLCanvasElement) => { const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); };
    if (had) put(had);
    else this.jobs.push(() => { const full = this.on.shotAt?.(shot.step, shot.knobs, shot.focus); if (full) { this.keep(shot, full); put(full); } });
    return c;
  }
  private keep(shot: Shot, full: HTMLCanvasElement) {
    const c = el('canvas'); c.width = 480; c.height = Math.round(480 * full.height / full.width);
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(full, 0, 0, c.width, c.height);
    this.thumbs.set(shotKey(shot), c);
  }
  /** The keepers, one a step (its latest), in the lesson's order. */
  private keepers(): Shot[] {
    const order = this.lesson.steps.map(s => s.id), by = new Map<string, Shot>();
    for (const s of this.state?.shots ?? []) if (s.ok && order.includes(s.step)) by.set(s.step, s);
    return [...by.values()].sort((a, b) => order.indexOf(a.step) - order.indexOf(b.step));
  }
  private exifOf(shot: Shot): { stop: string; mm: string; shutter: string; ev: number; mode: string } {
    const sp = this.spec, k = this.lesson.knobs[this.knobName], i = shot.knobs[this.knobName] ?? 0, m = this.modeKnob ? (shot.knobs[this.modeKnob] ?? 0) > 0 : false;
    return { stop: k?.stops[i] ?? '', mm: this.noteOf(i), shutter: m ? sp.locked ?? '1/250' : sp.shutter?.[i] ?? '1/250', ev: m ? this.zero - i : 0, mode: m ? 'M' : 'A' };
  }
  private drawFilm(fresh?: string) {
    const f = this.film;
    if (!f) return;
    const shots = this.keepers(), row = el('div', 'row');
    f.replaceChildren(el('div', 'k', `FILMSTRIP${shots.length ? '<small>click a shot for its settings</small>' : ''}`), row);
    const slots = this.lesson.steps.filter(x => x.goal?.kind === 'range' && x.goal.capture).length;
    for (let i = 0; i < Math.max(slots, shots.length); i++) {
      const s = shots[i];
      if (!s) { row.append(el('div', 'slot')); continue; }
      const ex = this.exifOf(s), b = el('button', s.step === fresh ? 'new' : '') as HTMLButtonElement;
      b.type = 'button'; b.setAttribute('aria-label', `Your photo at ${ex.stop}: open it`);
      b.append(this.thumbOf(s), el('span', undefined, esc(ex.stop)));
      b.onclick = () => this.openShot(s);
      row.append(b);
    }
    if (this.jobs.length) this.on.redraw();
  }
  /** A keeper opened large over the picture, its settings under it. */
  private openShot(shot: Shot) {
    this.viewer?.remove();
    const box = this.viewer = el('div', 'cam-viewer'), sheet = el('div', 'sheet'), v = STAGE.view, c = el('canvas'), ex = this.exifOf(shot);
    c.width = Math.round(v.w * 2); c.height = Math.round(v.h * 2);
    const put = (src: HTMLCanvasElement) => { const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); };
    const small = this.thumbs.get(shotKey(shot)); if (small) put(small);
    this.jobs.push(() => { const full = this.on.shotAt?.(shot.step, shot.knobs, shot.focus); if (full && this.viewer === box) put(full); });
    const x = el('button', 'x', ICON.close) as HTMLButtonElement; x.type = 'button'; x.setAttribute('aria-label', 'Close the photo');
    const close = () => { box.remove(); if (this.viewer === box) this.viewer = null; };
    x.onclick = e => { e.stopPropagation(); close(); }; box.onclick = e => { if (e.target === box) close(); };
    sheet.append(c, el('div', 'exif', `<span><b>${esc(ex.stop)}</b></span><span>${esc(ex.mm)} opening</span><span>${esc(ex.mode)} · ${esc(ex.shutter)}s</span><span>ISO ${this.spec.iso ?? 100}</span><span>${evText(ex.ev)}</span>`));
    box.append(sheet, x); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', `Your photo at ${ex.stop}`);
    this.view.append(box); this.extra.push(box);
    this.on.redraw();
  }
  private drawTarget() {
    const t = this.target, step = this.step, k = this.lesson.knobs[this.knobName];
    if (!t || !step?.target || !k) return;
    const knobs: Record<string, number> = { [this.knobName]: Math.max(0, k.stops.indexOf(step.target.stop)) };
    if (this.modeKnob) knobs[this.modeKnob] = this.manual ? 1 : 0;
    const full = this.on.shotAt?.(step.id, knobs);
    if (!full) return;
    t.full = full;
    const x = t.canvas.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(full, 0, 0, t.canvas.width, t.canvas.height);
    if (t.ghost) { t.ghost.width = full.width; t.ghost.height = full.height; t.ghost.getContext('2d')!.drawImage(full, 0, 0); }
  }
  /** A divider across the picture between two photos (the left one clipped at it): dragged, or by ← →. */
  private makeWipe(left: HTMLCanvasElement, right: HTMLCanvasElement | null, cls: string): { el: HTMLElement; place(x: number): void; x: number; sides: [HTMLElement, HTMLElement] } {
    const W = STAGE.view.w, box = el('div', `cam-wipe ${cls}`), divider = el('div', 'divider', `<span>${ICON.arrows}</span>`), l = el('div', 'side l'), r = el('div', 'side r');
    divider.setAttribute('role', 'slider'); divider.setAttribute('tabindex', '0'); divider.setAttribute('aria-label', 'Compare the two photos'); divider.setAttribute('aria-valuemin', '0'); divider.setAttribute('aria-valuemax', '100');
    if (right) box.append(right);
    box.append(left, divider, l, r);
    const w = { el: box, x: W / 2, sides: [l, r] as [HTMLElement, HTMLElement], place: (x: number) => {
      w.x = Math.max(30, Math.min(W - 30, x));
      divider.style.left = `${w.x}px`; divider.setAttribute('aria-valuenow', String(Math.round(w.x / W * 100)));
      left.style.clipPath = `inset(0 ${W - w.x}px 0 0)`;
      l.style.right = `${W - w.x + 34}px`; r.style.left = `${w.x + 34}px`;
    } };
    divider.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); divider.setPointerCapture(e.pointerId);
      const move = (ev: PointerEvent) => { const b = this.view.getBoundingClientRect(); w.place((ev.clientX - b.left) / b.width * W); };
      const up = () => divider.removeEventListener('pointermove', move);
      divider.addEventListener('pointermove', move); divider.addEventListener('pointerup', up, { once: true }); divider.addEventListener('pointercancel', up, { once: true });
    });
    divider.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); w.place(w.x + (e.key === 'ArrowLeft' ? -40 : 40)); } });
    w.place(W / 2);
    return w;
  }

  /**
   * A capture: the blackout is the tools' flash. A keeper joins the filmstrip; the print of the photo pops out with its
   * EXIF and a verdict; where the step has a reference to match, the reference is wiped across the shot instead.
   */
  capture(shot: HTMLCanvasElement | null, exif: string, verdict: string, ok: boolean, crop?: [number, number, number, number]) {
    const step = this.step;
    if (!step) return;
    this.print?.remove(); this.print = null;
    if (ok && this.state) {
      const rec = this.shotNow(step);
      this.state.shots = [...(this.state.shots ?? []).filter(s => s.step !== step.id), rec];
      if (shot) this.keep(rec, shot);
      this.on.saved?.();
      this.drawFilm(step.id);
    }
    if (step.target && this.target?.full && shot) {
      // the reference slid across the shot and back to the middle, then left to drag
      this.wipe?.el.remove();
      const ref = el('canvas'); ref.width = this.target.full.width; ref.height = this.target.full.height; ref.getContext('2d')!.drawImage(this.target.full, 0, 0);
      const w = this.makeWipe(ref, null, 'match'), k = this.lesson.knobs[this.knobName], W = STAGE.view.w;
      const want = k.stops.indexOf(step.target.stop), d = (this.knobs[this.knobName] ?? 0) - want;
      // (its stop is said only once it is matched: a miss says which way and how far in words, so the next try is still read from the blur)
      w.sides[0].innerHTML = ok ? `Reference<small>${esc(step.target!.stop)}, revealed</small>` : 'Reference<small>settings hidden</small>';
      w.sides[1].innerHTML = `Your shot · ${esc(this.stopNow())}<small>${d === 0 ? 'The same stop' : ok ? 'Within a stop: a match' : `Background ${Math.abs(d) > 2 ? 'much' : 'a little'} ${d > 0 ? 'sharper' : 'blurrier'} than the reference`}</small>`;
      this.view.append(w.el); this.extra.push(w.el); this.wipe = w; this.view.classList.add('wiping');
      const t0 = performance.now(), run = (now: number) => {
        if (this.wipe !== w) return;
        const u = Math.min(1, (now - t0) / 1900), x = u < .45 ? .08 + (.92 - .08) * (u / .45) : .92 - (.92 - .36) * ((u - .45) / .55);
        w.place(W * (.5 + (x - .5) * 1)); if (u < 1) requestAnimationFrame(run);
      };
      w.place(W * .08); requestAnimationFrame(run);
      return;
    }
    const p = this.print = el('div', `cam-print ${ok ? 'ok' : 'no'}`);
    p.setAttribute('role', 'status');
    const c = el('canvas');
    if (shot) { c.width = 496; c.height = 286; const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high'; const dr = c.width / c.height; let [sx, sy, sw, sh] = crop ?? [0, 0, shot.width, shot.height]; if (sw / sh > dr) { const w2 = sh * dr; sx += (sw - w2) / 2; sw = w2; } else { const h2 = sw / dr; sy += (sh - h2) / 2; sh = h2; } ctx.drawImage(shot, sx, sy, sw, sh, 0, 0, c.width, c.height); }
    const x = el('button', 'x', ICON.close) as HTMLButtonElement; x.type = 'button'; x.setAttribute('aria-label', 'Put the print away');
    const away = () => { if (this.print === p) { this.print = null; this.view.classList.remove('printing'); } p.classList.add('out'); setTimeout(() => p.remove(), 260); };
    x.onclick = e => { e.stopPropagation(); away(); };
    p.append(c, el('div', 'exif', esc(exif)), el('div', 'verdict', `<span>${esc(verdict)}</span><span class="stamp">${ok ? 'KEEPER' : 'RETAKE'}</span>`), x);
    this.view.append(p); this.extra.push(p); this.view.classList.add('printing');
    requestAnimationFrame(() => p.classList.add('in'));
    if (ok) setTimeout(() => { if (this.print === p) away(); }, 4200);
  }

  /** The portfolio: the keepers in a tray under the picture, two of them across a divider over it. */
  private makeFolio(step: Step) {
    const k = this.lesson.knobs[this.knobName], pf = step.portfolio!, shots = this.keepers();
    // a step never captured (the lesson opened part of the way in) gets the shot its task asks for
    for (const f of pf.fill ?? []) if (!shots.some(s => s.step === f.step)) {
      const fs = this.lesson.steps.find(s => s.id === f.step), mk = this.modeKnob, knobs: Record<string, number> = { [this.knobName]: Math.max(0, k.stops.indexOf(f.stop)) };
      if (mk) knobs[mk] = Math.max(0, this.lesson.knobs[mk].stops.indexOf(fs?.hold?.[mk] ?? ''));
      shots.push({ step: f.step, knobs, ok: true, ...(f.focus && { focus: f.focus }) });
    }
    const order = this.lesson.steps.map(s => s.id);
    shots.sort((a, b) => order.indexOf(a.step) - order.indexOf(b.step));
    if (shots.length < 2) return;
    const v = STAGE.view, mk = () => { const c = el('canvas'); c.width = Math.round(v.w * 2); c.height = Math.round(v.h * 2); return c; };
    const a = mk(), b = mk(), w = this.makeWipe(a, b, 'folio');
    this.view.append(w.el); this.extra.push(w.el); this.wipe = w;
    const tray = el('div', 'dock cam-tray');
    this.stage.append(tray); this.extra.push(tray);
    this.folio = { shots, pick: [0, 1], turn: 0, a, b, tray, sides: w.sides };
    this.drawFolio();
  }
  private drawFolio() {
    const f = this.folio;
    if (!f) return;
    const labels = this.step?.portfolio?.labels ?? {}, views = this.step?.portfolio?.views ?? {}, [ia, ib] = [...f.pick].sort((x, y) => x - y);
    // two photos of one view are wiped across each other; of different views, each stands whole in its half (its middle
    // half shown), the divider still between them
    const va = views[f.shots[ia].step], side = !!va && !!views[f.shots[ib].step] && va !== views[f.shots[ib].step];
    const put = (c: HTMLCanvasElement, s: Shot, shift: number) => {
      const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high';
      const draw = (src: HTMLCanvasElement) => { x.fillStyle = '#08090B'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, shift * c.width, 0, c.width, c.height); };
      const small = this.thumbs.get(shotKey(s)); if (small) draw(small);
      this.jobs.push(() => { const full = this.on.shotAt?.(s.step, s.knobs, s.focus); if (full && this.folio === f) { draw(full); if (!this.thumbs.has(shotKey(s))) this.keep(s, full); } });
    };
    put(f.a, f.shots[ia], side ? -.25 : 0); put(f.b, f.shots[ib], side ? .25 : 0);
    this.wipe?.el.classList.toggle('fixed', side);
    if (side) this.wipe?.place(STAGE.view.w / 2);
    [ia, ib].forEach((i, n) => { const ex = this.exifOf(f.shots[i]); f.sides[n].innerHTML = `${esc(ex.stop)}<small>${esc(labels[f.shots[i].step] ?? `${ex.mm} opening`)}</small>`; });
    const row = el('div', 'row');
    f.shots.forEach((s, i) => {
      const ex = this.exifOf(s), b = el('button') as HTMLButtonElement, side = i === ia ? 'L' : i === ib ? 'R' : '';
      b.type = 'button'; b.setAttribute('aria-pressed', String(!!side)); b.setAttribute('aria-label', `Your photo at ${ex.stop}${labels[s.step] ? `, ${labels[s.step]}` : ''}: compare it`);
      b.append(this.thumbOf(s), el('span', 'keep', 'KEEPER'), el('span', 'cap', `${esc(ex.stop)} · ⌀ ${esc(ex.mm)}`));
      if (side) b.append(el('span', 'side', side));
      b.onclick = () => { if (f.pick.includes(i)) return; f.pick[f.turn] = i; f.turn = 1 - f.turn; this.drawFolio(); };
      row.append(b);
    });
    f.tray.replaceChildren(el('div', 'k', 'CAPTURED PHOTOS'), row, el('div', 'how', side ? 'Two different views: side by side.' : 'Pick any two, then drag the divider.'));
    this.on.redraw();
  }

  // ---- the lens's hotspots

  /** A hotspot opened or closed: ticked once seen, lit while open. */
  pinOpened(id: string | null) {
    const step = this.step, st = this.state;
    if (!step || !st) return;
    if (id && this.lesson.pins?.[id]?.n !== undefined) { const seen = ((st.seen ??= {})[step.id] ??= []); if (!seen.includes(id)) { seen.push(id); this.on.saved?.(); } }
    this.openPin = id;
    this.markPins();
  }
  private openPin: string | null = null;
  private markPins() {
    const seen = this.state?.seen?.[this.step?.id ?? ''] ?? [];
    this.view.querySelectorAll<HTMLElement>('[data-pin]').forEach(e => { const id = e.dataset.pin!; e.classList.toggle('seen', seen.includes(id)); e.classList.toggle('open', id === this.openPin); });
    for (const [id, b] of this.spots) { b.classList.toggle('seen', seen.includes(id)); b.classList.toggle('open', id === this.openPin); }
  }

  /** After each frame: the focus point and labels placed, the histogram read from the picture just drawn, photos owed drawn. */
  frame(canvas: HTMLCanvasElement, resting: boolean, anchor: (on: string, name: string) => [number, number] | null) {
    if (resting && !this.rested) { this.rested = true; this.on.retick?.(); this.drawChecks(); }
    if (this.af) {
      const p = !resting ? null : this.focus ? this.focus.at : this.af.on ? anchor(this.af.on, this.af.anchor) : null;
      this.af.el.style.display = p ? '' : 'none';
      if (p) { this.af.el.style.left = `${p[0]}px`; this.af.el.style.top = `${p[1]}px`; }
    }
    if (this.caliper && this.step?.caliper) {
      const c = this.step.caliper, p = resting && this.caliper.el.dataset.on ? anchor(c.on, c.anchor) : null;
      this.caliper.el.style.display = p ? '' : 'none';
      if (p) { this.caliper.el.style.left = `${p[0]}px`; this.caliper.el.style.top = `${p[1]}px`; }
    }
    const pk = this.peekEl;
    if (pk) {
      const k = canvas.width / STAGE.view.w, px = Math.round(190 * k), src = 190 / 2 * k, ctx = pk.canvas.getContext('2d')!;
      if (pk.canvas.width !== px) { pk.canvas.width = px; pk.canvas.height = px; }
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(canvas, pk.x * k - src / 2, pk.y * k - src / 2, src, src, 0, 0, px, px);
    }
    const h = this.histo;
    if (h && resting) {
      const now = performance.now();
      if (now - h.at >= 60) {
        h.at = now;
        const { small, sctx } = h, W = small.width, H = small.height;
        sctx.drawImage(canvas, 0, 0, W, H);
        const px = sctx.getImageData(0, 0, W, H).data, bins = new Float32Array(64);
        for (let i = 0; i < px.length; i += 4) bins[Math.min(63, (px[i] * .2126 + px[i + 1] * .7152 + px[i + 2] * .0722) / 4 | 0)]++;
        const n = W * H, ctx = h.ctx, cw = h.canvas.width, ch = h.canvas.height;
        let peak = 0; for (let i = 1; i < 63; i++) peak = Math.max(peak, bins[i]);
        ctx.clearRect(0, 0, cw, ch);
        const grad = ctx.createLinearGradient(0, ch, 0, 0); grad.addColorStop(0, 'rgba(248, 169, 51, .22)'); grad.addColorStop(1, 'rgba(255, 226, 170, .95)');
        ctx.beginPath(); ctx.moveTo(0, ch);
        for (let i = 0; i < 64; i++) { const v = Math.min(1, bins[i] / Math.max(1, peak)); ctx.lineTo(i / 63 * cw, ch - 8 - v * (ch - 52)); }
        ctx.lineTo(cw, ch); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
        ctx.strokeStyle = 'rgba(255, 232, 190, .95)'; ctx.lineWidth = 2; ctx.stroke();
        // tones piled against either wall: highlights blown, or shadows crushed
        h.r.classList.toggle('on', (bins[63] + bins[62]) / n > .035);
        h.l.classList.toggle('on', (bins[0] + bins[1]) / n > .2);
      }
    }
    // a photo owed (a thumbnail, the reference, the portfolio's): one a frame, the live picture drawn again after it
    if (resting && this.jobs.length) { const job = this.jobs.shift()!; try { job(); } catch (e) { console.warn('[lesson] a photo was not drawn:', e); } this.on.redraw(); }
  }

  /** The camera came to rest on a photo: the focus point confirms (the beep is the player's). */
  focusLock() {
    if (!this.af || !this.af.on) return;
    const e = this.af.el;
    e.classList.add('on', 'lock');
    clearTimeout(this.lockTimer);
    this.lockTimer = setTimeout(() => e.classList.remove('lock'), 800);
  }

  /** The picture in picture's canvas, sized for the picture drawn into it, or null when the step has none. */
  pipCanvas(): HTMLCanvasElement | null { return this.pip?.canvas ?? null; }
  /** The picture in picture drawn from a canvas just rendered. */
  pipFrom(src: HTMLCanvasElement) {
    const c = this.pip?.canvas;
    if (!c) return;
    const w = this.pip!.root.classList.contains('big') ? 1280 : 516, h = Math.round(w * src.height / src.width);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const ctx = c.getContext('2d')!; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, w, h);
  }

  dispose() {
    clearTimeout(this.lockTimer); clearTimeout(this.tipTimer);
    if (this.peekEl) clearTimeout(this.peekEl.timer);
    this.extra.forEach(e => e.remove()); this.extra = [];
    this.hud = null; this.tele = null; this.tip = null; this.tipKind = ''; this.switches = []; this.af = null; this.histo = null; this.pip = null; this.print = null; this.shutter = null; this.pipDue = false;
    this.view.classList.remove('wiping', 'printing');
    this.checks = []; this.dial = null; this.caliper = null; this.note = null; this.target = null; this.film = null; this.wipe = null; this.folio = null; this.peekEl = null; this.viewer = null; this.hint = null; this.spots.clear(); this.jobs = []; this.openPin = null;
  }
}
